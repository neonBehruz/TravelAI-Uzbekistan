using System.Net;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SafarAi.Services.Hubs;

namespace SafarAi.Services.Business;

public record LiveNewsItemDto(
    string Id,
    string Title,
    string Summary,
    string Source,
    string Url,
    string PublishedAt,
    string Category,
    string? ImageUrl,
    DateTimeOffset? PublishedAtUtc = null
);

public record LiveNewsResponseDto(
    bool IsLive,
    bool IsStale,
    DateTime LastUpdatedUtc,
    string? ErrorMessage,
    List<LiveNewsItemDto> Items
);

public class LiveNewsService : BackgroundService
{
    private static readonly (string Name, string Url, string Category, int Limit)[] Feeds =
    [
        ("Kun.uz", "https://kun.uz/news/rss", "kunuz", 10),
        ("Gazeta.uz", "https://www.gazeta.uz/oz/rss/", "gazetauz", 10),
        ("Spot.uz", "https://www.spot.uz/oz/rss/", "spotuz", 8),
        ("BBC World", "https://feeds.bbci.co.uk/news/world/asia/rss.xml", "bbc", 8),
        ("Google News", "https://news.google.com/rss/search?q=Uzbekistan+tourism+OR+travel+OR+Samarkand&hl=en-US&gl=US&ceid=US:en", "travel", 10)
    ];

    private readonly IHubContext<SafarHub> _hubContext;
    private readonly ILogger<LiveNewsService> _logger;
    private readonly HttpClient _httpClient;
    private readonly SemaphoreSlim _lock = new(1, 1);

    private LiveNewsResponseDto? _cached;
    private DateTime _cachedAtUtc = DateTime.MinValue;
    private HashSet<string> _knownUrls = new(StringComparer.OrdinalIgnoreCase);

    public LiveNewsService(IHubContext<SafarHub> hubContext, ILogger<LiveNewsService> logger)
    {
        _hubContext = hubContext;
        _logger = logger;
        _httpClient = new HttpClient { Timeout = TimeSpan.FromSeconds(7) };
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (Windows NT 10.0; Win64; x64) SafarAi/2.0");
    }

    public async Task<LiveNewsResponseDto> GetNewsAsync(bool force = false, CancellationToken ct = default)
    {
        if (!force && _cached != null && DateTime.UtcNow - _cachedAtUtc < TimeSpan.FromSeconds(55))
        {
            return _cached;
        }

        return await FetchAndBroadcastAsync(broadcastOnlyOnNew: false, ct: ct);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await FetchAndBroadcastAsync(broadcastOnlyOnNew: false, ct: stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await Task.Delay(TimeSpan.FromSeconds(60), stoppingToken);
                await FetchAndBroadcastAsync(broadcastOnlyOnNew: true, ct: stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "LiveNewsService background poll error.");
            }
        }
    }

    private async Task<LiveNewsResponseDto> FetchAndBroadcastAsync(bool broadcastOnlyOnNew, CancellationToken ct)
    {
        await _lock.WaitAsync(ct);
        try
        {
            var tasks = Feeds.Select(async feed =>
            {
                try
                {
                    using var feedCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
                    feedCts.CancelAfter(TimeSpan.FromSeconds(6));
                    var xml = await _httpClient.GetStringAsync(feed.Url, feedCts.Token);
                    return (Items: ParseRss(xml, feed.Name, feed.Category, feed.Limit), Error: (string?)null);
                }
                catch (Exception ex)
                {
                    return (Items: new List<LiveNewsItemDto>(), Error: $"{feed.Name}: {ex.Message}");
                }
            });

            var results = await Task.WhenAll(tasks);
            var items = results
                .SelectMany(r => r.Items)
                .OrderByDescending(i => i.PublishedAtUtc ?? DateTimeOffset.MinValue)
                .ToList();
            var errors = results.Where(r => r.Error != null).Select(r => r.Error!).ToList();

            if (items.Count > 0)
            {
                var currentUrls = items.Select(i => i.Url).ToHashSet(StringComparer.OrdinalIgnoreCase);
                bool hasNewNews = _knownUrls.Count == 0 || currentUrls.Any(u => !_knownUrls.Contains(u));
                _knownUrls = currentUrls;

                var fresh = new LiveNewsResponseDto(
                    IsLive: true,
                    IsStale: false,
                    LastUpdatedUtc: DateTime.UtcNow,
                    ErrorMessage: errors.Count > 0 ? string.Join("; ", errors) : null,
                    Items: items
                );
                _cached = fresh;
                _cachedAtUtc = DateTime.UtcNow;

                if (hasNewNews || !broadcastOnlyOnNew)
                {
                    try
                    {
                        await _hubContext.Clients.All.SendAsync("NewsUpdated", fresh, ct);
                        if (hasNewNews)
                        {
                            _logger.LogInformation("📰 LiveNewsService: Pushed {Count} news items to SignalR clients.", items.Count);
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogDebug(ex, "SignalR NewsUpdated broadcast skipped.");
                    }
                }

                return fresh;
            }

            if (_cached != null)
            {
                return _cached with
                {
                    IsLive = false,
                    IsStale = true,
                    ErrorMessage = string.Join("; ", errors)
                };
            }

            return new LiveNewsResponseDto(
                IsLive: false,
                IsStale: false,
                LastUpdatedUtc: DateTime.UtcNow,
                ErrorMessage: errors.Count > 0 ? string.Join("; ", errors) : "Yangiliklar manbalari vaqtincha mavjud emas.",
                Items: new List<LiveNewsItemDto>()
            );
        }
        finally
        {
            _lock.Release();
        }
    }

    private static List<LiveNewsItemDto> ParseRss(string xml, string defaultSource, string category, int limit)
    {
        var result = new List<LiveNewsItemDto>();
        var doc = XDocument.Parse(xml);
        var items = doc.Descendants("item").Take(limit);
        int idx = 0;

        foreach (var item in items)
        {
            var title = WebUtility.HtmlDecode(item.Element("title")?.Value?.Trim() ?? "");
            var link = item.Element("link")?.Value?.Trim() ?? "";
            var pubDate = item.Element("pubDate")?.Value?.Trim() ?? "";
            var rawDesc = item.Element("description")?.Value ?? "";

            DateTimeOffset? parsedDate = DateTimeOffset.TryParse(pubDate, out var dt) ? dt : null;

            var imageUrl = item.Element("enclosure")?.Attribute("url")?.Value
                ?? item.Elements().FirstOrDefault(e => e.Name.LocalName == "thumbnail")?.Attribute("url")?.Value
                ?? item.Elements().FirstOrDefault(e => e.Name.LocalName == "content" && e.Attribute("url") != null)?.Attribute("url")?.Value;

            if (string.IsNullOrWhiteSpace(imageUrl))
            {
                var imgMatch = Regex.Match(rawDesc, @"<img[^>]+src=[""']([^""']+)[""']", RegexOptions.IgnoreCase);
                if (imgMatch.Success) imageUrl = imgMatch.Groups[1].Value;
            }

            var cleanDesc = Regex.Replace(WebUtility.HtmlDecode(rawDesc), "<[^>]+>", " ").Trim();
            cleanDesc = Regex.Replace(cleanDesc, @"\s+", " ");
            if (cleanDesc.Length > 240) cleanDesc = cleanDesc[..237] + "...";

            if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(link)) continue;

            idx++;
            result.Add(new LiveNewsItemDto(
                Id: $"{category}-{idx}-{Math.Abs(link.GetHashCode())}",
                Title: title,
                Summary: string.IsNullOrWhiteSpace(cleanDesc) ? title : cleanDesc,
                Source: item.Element("source")?.Value?.Trim() ?? defaultSource,
                Url: link,
                PublishedAt: pubDate,
                Category: category,
                ImageUrl: imageUrl,
                PublishedAtUtc: parsedDate
            ));
        }

        return result;
    }
}
