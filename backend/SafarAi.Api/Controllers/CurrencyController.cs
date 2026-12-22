using Microsoft.AspNetCore.Mvc;
using SafarAi.Services.Business;

namespace SafarAi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CurrencyController : ControllerBase
{
    private readonly LiveCurrencyService _currencyService;

    public CurrencyController(LiveCurrencyService currencyService)
    {
        _currencyService = currencyService;
    }

    [HttpGet("usd")]
    public ActionResult<LiveUsdRateDto> GetUsdRate()
    {
        var rate = _currencyService.GetCurrentUsdRate();
        if (!rate.IsLive && rate.OfficialRate <= 0)
        {
            return StatusCode(503, rate);
        }
        return Ok(rate);
    }

    [HttpGet("rates")]
    public ActionResult<LiveCurrencyRatesDto> GetAllRates()
    {
        var rates = _currencyService.GetAllRates();
        if (!rates.IsLive && rates.Rates.Count == 0)
        {
            return StatusCode(503, rates);
        }
        return Ok(rates);
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<LiveCurrencyRatesDto>> RefreshRates(CancellationToken ct)
    {
        var rates = await _currencyService.RefreshAsync(ct);
        if (!rates.IsLive && rates.Rates.Count == 0)
        {
            return StatusCode(503, rates);
        }
        return Ok(rates);
    }
}
