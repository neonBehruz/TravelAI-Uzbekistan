using Microsoft.AspNetCore.Mvc;
using SafarAi.Services.Business;

namespace SafarAi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NewsController : ControllerBase
{
    private readonly LiveNewsService _liveNewsService;

    public NewsController(LiveNewsService liveNewsService)
    {
        _liveNewsService = liveNewsService;
    }

    [HttpGet]
    public async Task<ActionResult<LiveNewsResponseDto>> GetNews([FromQuery] bool force = false, CancellationToken ct = default)
    {
        var result = await _liveNewsService.GetNewsAsync(force, ct);
        if (!result.IsLive && !result.IsStale && result.Items.Count == 0)
        {
            return StatusCode(503, result);
        }
        return Ok(result);
    }
}
