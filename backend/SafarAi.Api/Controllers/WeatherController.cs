using System.Collections.Concurrent;
using Microsoft.AspNetCore.Mvc;

namespace SafarAi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WeatherController : ControllerBase
{
    private static readonly HttpClient HttpClient = new() { Timeout = TimeSpan.FromSeconds(10) };
    private static readonly ConcurrentDictionary<string, (string Json, DateTime FetchedAt)> Cache = new();

    [HttpGet]
    public async Task<IActionResult> GetWeather([FromQuery] double lat, [FromQuery] double lng, CancellationToken ct)
    {
        var key = $"{lat:F2},{lng:F2}";
        if (Cache.TryGetValue(key, out var cached) && (DateTime.UtcNow - cached.FetchedAt).TotalMinutes < 5)
        {
            return Content(cached.Json, "application/json");
        }

        try
        {
            var url = $"https://api.open-meteo.com/v1/forecast?latitude={lat.ToString(System.Globalization.CultureInfo.InvariantCulture)}&longitude={lng.ToString(System.Globalization.CultureInfo.InvariantCulture)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max&timezone=auto";
            var json = await HttpClient.GetStringAsync(url, ct);
            Cache[key] = (json, DateTime.UtcNow);
            return Content(json, "application/json");
        }
        catch (Exception ex)
        {
            if (Cache.TryGetValue(key, out var stale))
            {
                return Content(stale.Json, "application/json");
            }
            return StatusCode(502, new { error = ex.Message });
        }
    }
}
