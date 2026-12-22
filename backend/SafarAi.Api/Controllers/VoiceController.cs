using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace SafarAi.Api.Controllers;

public record TtsRequestDto(string Text, string? VoiceId = null);

[ApiController]
[Route("api/[controller]")]
public class VoiceController : ControllerBase
{
    public const string DefaultVoiceId = "JBFqnCBsd6RMkjVDRZzb";
    private readonly IConfiguration _config;
    private readonly ILogger<VoiceController> _logger;
    private static readonly HttpClient HttpClient = new() { Timeout = TimeSpan.FromSeconds(25) };

    public VoiceController(IConfiguration config, ILogger<VoiceController> logger)
    {
        _config = config;
        _logger = logger;
    }

    [HttpGet("config")]
    public IActionResult GetVoiceConfig()
    {
        var apiKey = _config["ElevenLabs:ApiKey"] ?? Environment.GetEnvironmentVariable("ELEVENLABS_API_KEY");
        var voiceId = _config["ElevenLabs:VoiceId"] ?? DefaultVoiceId;
        return Ok(new
        {
            provider = "ElevenLabs",
            voiceId,
            modelId = "eleven_multilingual_v2",
            configured = !string.IsNullOrWhiteSpace(apiKey)
        });
    }

    [HttpPost("tts")]
    public async Task<IActionResult> Synthesize([FromBody] TtsRequestDto request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Text))
            return BadRequest(new { error = "Text is required" });

        var apiKey = _config["ElevenLabs:ApiKey"] ?? Environment.GetEnvironmentVariable("ELEVENLABS_API_KEY");
        if (string.IsNullOrWhiteSpace(apiKey))
            return StatusCode(503, new { error = "ElevenLabs API key not configured", fallback = true });

        var voiceId = string.IsNullOrWhiteSpace(request.VoiceId)
            ? (_config["ElevenLabs:VoiceId"] ?? DefaultVoiceId)
            : request.VoiceId.Trim();

        var url = $"https://api.elevenlabs.io/v1/text-to-speech/{voiceId}";
        var payload = new
        {
            text = request.Text.Length > 2500 ? request.Text[..2500] : request.Text,
            model_id = "eleven_multilingual_v2",
            voice_settings = new
            {
                stability = 0.5,
                similarity_boost = 0.75
            }
        };

        try
        {
            using var msg = new HttpRequestMessage(HttpMethod.Post, url);
            msg.Headers.Add("xi-api-key", apiKey.Trim());
            msg.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("audio/mpeg"));
            msg.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

            using var resp = await HttpClient.SendAsync(msg, ct);
            if (!resp.IsSuccessStatusCode)
            {
                var err = await resp.Content.ReadAsStringAsync(ct);
                _logger.LogWarning("ElevenLabs TTS failed ({Status}): {Error}", resp.StatusCode, err);
                return StatusCode(502, new { error = "ElevenLabs TTS request failed", fallback = true });
            }

            var bytes = await resp.Content.ReadAsByteArrayAsync(ct);
            return File(bytes, "audio/mpeg");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "ElevenLabs TTS exception");
            return StatusCode(502, new { error = "ElevenLabs TTS exception", fallback = true });
        }
    }
}
