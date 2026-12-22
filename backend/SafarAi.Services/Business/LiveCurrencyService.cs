using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace SafarAi.Services.Business;

public record LiveUsdRateDto(
    string Code,
    decimal OfficialRate,
    decimal BestBuyRate,
    decimal BestSellRate,
    DateTime LastCheckedUtc,
    DateTime LastChangedUtc,
    string Source,
    bool IsLive,
    string? ErrorMessage = null
);

public record CurrencyRateItemDto(
    string Code,
    string Name,
    decimal Rate,
    decimal Diff,
    string Trend,
    string Date,
    bool IsLive
);

public record LiveCurrencyRatesDto(
    bool IsLive,
    string Source,
    DateTime LastCheckedUtc,
    DateTime? LastSuccessUtc,
    string? ErrorMessage,
    List<CurrencyRateItemDto> Rates
);

public class LiveCurrencyService : BackgroundService
{
    private const string CbuApiUrl = "https://cbu.uz/uz/arkhiv-kursov-valyut/json/";
    private const string BankUzUrl = "https://bank.uz/uz/currency/dollar-ssha-uz-aqsh-dollari";
    private static readonly string[] TargetCodes = ["USD", "EUR", "RUB", "CNY", "TRY", "GBP", "KZT"];

    private readonly ILogger<LiveCurrencyService> _logger;
    private readonly HttpClient _httpClient;
    private readonly object _lock = new();

    private LiveUsdRateDto _currentUsd = new(
        Code: "USD",
        OfficialRate: 0m,
        BestBuyRate: 0m,
        BestSellRate: 0m,
        LastCheckedUtc: DateTime.MinValue,
        LastChangedUtc: DateTime.MinValue,
        Source: CbuApiUrl,
        IsLive: false,
        ErrorMessage: "Valyuta kurslari hali yuklanmadi."
    );

    private LiveCurrencyRatesDto _currentRates = new(
        IsLive: false,
        Source: CbuApiUrl,
        LastCheckedUtc: DateTime.MinValue,
        LastSuccessUtc: null,
        ErrorMessage: "Valyuta kurslari hali yuklanmadi.",
        Rates: new List<CurrencyRateItemDto>()
    );

    public LiveCurrencyService(ILogger<LiveCurrencyService> logger)
    {
        _logger = logger;
        _httpClient = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (Windows NT 10.0; Win64; x64) SafarAi/2.0");
    }

    public LiveUsdRateDto GetCurrentUsdRate()
    {
        lock (_lock)
        {
            return _currentUsd;
        }
    }

    public LiveCurrencyRatesDto GetAllRates()
    {
        lock (_lock)
        {
            return _currentRates;
        }
    }

    public async Task<LiveCurrencyRatesDto> RefreshAsync(CancellationToken ct = default)
    {
        await FetchAndUpdateAsync(ct);
        return GetAllRates();
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await FetchAndUpdateAsync(stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await Task.Delay(TimeSpan.FromMinutes(5), stoppingToken);
                await FetchAndUpdateAsync(stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unexpected error in LiveCurrencyService loop.");
            }
        }
    }

    private async Task FetchAndUpdateAsync(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var ratesList = new List<CurrencyRateItemDto>();
        decimal? cbuUsd = null;
        string? cbuError = null;

        // 1. Primary: Official Central Bank of Uzbekistan JSON API
        try
        {
            var json = await _httpClient.GetStringAsync(CbuApiUrl, ct);
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.ValueKind == JsonValueKind.Array)
            {
                foreach (var el in doc.RootElement.EnumerateArray())
                {
                    var ccy = el.TryGetProperty("Ccy", out var cProp) ? cProp.GetString() : null;
                    if (ccy == null || !TargetCodes.Contains(ccy)) continue;

                    var rateStr = el.TryGetProperty("Rate", out var rProp) ? rProp.GetString() : null;
                    var diffStr = el.TryGetProperty("Diff", out var dProp) ? dProp.GetString() : "0";
                    var dateStr = el.TryGetProperty("Date", out var dtProp) ? dtProp.GetString() ?? "" : "";
                    var nameStr = el.TryGetProperty("CcyNm_UZ", out var nProp) ? nProp.GetString() ?? ccy : ccy;

                    if (decimal.TryParse(rateStr, NumberStyles.Any, CultureInfo.InvariantCulture, out var rateVal))
                    {
                        decimal.TryParse(diffStr, NumberStyles.Any, CultureInfo.InvariantCulture, out var diffVal);
                        var trend = diffVal > 0 ? "up" : diffVal < 0 ? "down" : "flat";
                        ratesList.Add(new CurrencyRateItemDto(ccy, nameStr, rateVal, diffVal, trend, dateStr, true));
                        if (ccy == "USD") cbuUsd = rateVal;
                    }
                }
            }
        }
        catch (Exception ex)
        {
            cbuError = ex.Message;
            _logger.LogWarning("Failed to fetch official rates from cbu.uz: {Message}", ex.Message);
        }

        // Order rates consistently according to TargetCodes
        ratesList = ratesList
            .OrderBy(r => Array.IndexOf(TargetCodes, r.Code))
            .ToList();

        // 2. Optional: Bank.uz buy/sell spread for USD
        (decimal Official, decimal Buy, decimal Sell)? bankUsd = null;
        try
        {
            var html = await _httpClient.GetStringAsync(BankUzUrl, ct);
            bankUsd = ParseBankUzUsd(html);
        }
        catch (Exception ex)
        {
            _logger.LogDebug("Optional bank.uz spread fetch skipped: {Message}", ex.Message);
        }

        lock (_lock)
        {
            if (ratesList.Count > 0)
            {
                _currentRates = new LiveCurrencyRatesDto(
                    IsLive: true,
                    Source: CbuApiUrl,
                    LastCheckedUtc: now,
                    LastSuccessUtc: now,
                    ErrorMessage: null,
                    Rates: ratesList
                );
            }
            else
            {
                _currentRates = _currentRates with
                {
                    IsLive = false,
                    LastCheckedUtc = now,
                    ErrorMessage = cbuError ?? "Markaziy bank API ma'lumot qaytarmadi."
                };
            }

            if (cbuUsd.HasValue || bankUsd.HasValue)
            {
                var official = cbuUsd ?? bankUsd!.Value.Official;
                var buy = bankUsd?.Buy ?? Math.Round(official * 0.996m, 0);
                var sell = bankUsd?.Sell ?? Math.Round(official * 1.004m, 0);

                bool changed = official != _currentUsd.OfficialRate ||
                               buy != _currentUsd.BestBuyRate ||
                               sell != _currentUsd.BestSellRate;

                _currentUsd = new LiveUsdRateDto(
                    Code: "USD",
                    OfficialRate: official,
                    BestBuyRate: buy,
                    BestSellRate: sell,
                    LastCheckedUtc: now,
                    LastChangedUtc: changed ? now : _currentUsd.LastChangedUtc,
                    Source: cbuUsd.HasValue ? CbuApiUrl : BankUzUrl,
                    IsLive: true,
                    ErrorMessage: null
                );

                if (changed)
                {
                    _logger.LogInformation("Currency rates updated: USD Official={Official}, Buy={Buy}, Sell={Sell}", official, buy, sell);
                }
            }
            else
            {
                _currentUsd = _currentUsd with
                {
                    IsLive = false,
                    LastCheckedUtc = now,
                    ErrorMessage = cbuError ?? "Valyuta kursi vaqtincha mavjud emas."
                };
            }
        }
    }

    private static (decimal Official, decimal Buy, decimal Sell)? ParseBankUzUsd(string html)
    {
        var usdBlockMatch = Regex.Match(
            html,
            @"green-date"">\s*USD\s*</span>[\s\S]{0,600}?cours-active"">\s*<span[^>]*>\s*([\d\s.,]+)\s*so'm[\s\S]{0,400}?<span[^>]*>\s*([\d\s.,]+)\s*so'm[\s\S]{0,400}?<span[^>]*>\s*([\d\s.,]+)\s*so'm",
            RegexOptions.IgnoreCase
        );

        if (!usdBlockMatch.Success)
            return null;

        if (TryParseSom(usdBlockMatch.Groups[1].Value, out var official) &&
            TryParseSom(usdBlockMatch.Groups[2].Value, out var buy) &&
            TryParseSom(usdBlockMatch.Groups[3].Value, out var sell))
        {
            return (official, buy, sell);
        }

        return null;
    }

    private static bool TryParseSom(string raw, out decimal value)
    {
        var cleaned = Regex.Replace(raw, @"[^\d.,]", "").Replace(",", ".");
        return decimal.TryParse(cleaned, NumberStyles.Any, CultureInfo.InvariantCulture, out value);
    }
}
