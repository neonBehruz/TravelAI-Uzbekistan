using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SafarAi.Core.DTOs;
using SafarAi.Core.Entities;
using SafarAi.Core.Interfaces;
using SafarAi.Infrastructure.Data;

namespace SafarAi.Services.AI;

public class AiTranslationService : IAITranslationService
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IConfiguration _configuration;
    private static readonly HttpClient _httpClient = new() { Timeout = TimeSpan.FromSeconds(15) };

    private static readonly Dictionary<string, Dictionary<string, (string translation, string phonetic)>> PhraseBook = new(StringComparer.OrdinalIgnoreCase)
    {
        ["where is the nearest hotel"] = new()
        {
            ["uz"] = ("Eng yaqin mehmonxona qayerda?", "Eng yah-kin meh-mon-kho-na kah-yer-da?"),
            ["ru"] = ("Где находится ближайшая гостиница?", "Gde nakhoditsya blizhayshaya gostinitsa?"),
            ["en"] = ("Where is the nearest hotel?", "Where is the nearest hotel?"),
            ["tr"] = ("En yakın otel nerede?", "En ya-kın o-tel ne-re-de?"),
            ["de"] = ("Wo ist das nächste Hotel?", "Vo ist das nekh-ste ho-tel?"),
            ["fr"] = ("Où se trouve l'hôtel le plus proche ?", "Oo su troov lo-tel luh ploo prosh?"),
            ["es"] = ("¿Dónde está el hotel más cercano?", "Don-de es-ta el o-tel mas ser-ka-no?"),
            ["zh"] = ("最近的酒店在哪里？", "Zuìjìn de jiǔdiàn zài nǎlǐ?"),
            ["ja"] = ("一番近いホテルはどこですか？", "Ichiban chikai hoteru wa doko desu ka?"),
            ["ko"] = ("가장 가까운 호텔은 어디인가요?", "Gajang gakkaun hotereun eodiingayo?")
        },
        ["where is the nearest traditional restaurant"] = new()
        {
            ["uz"] = ("Eng yaqin milliy restoran qayerda?", "Eng yah-kin meel-leey res-to-ran kah-yer-da?"),
            ["ru"] = ("Гde находится ближайший национальный ресторан?", "Gde nakhoditsya blizhayshiy natsionalnyy restoran?"),
            ["en"] = ("Where is the nearest traditional restaurant?", "Where is the nearest traditional restaurant?"),
            ["tr"] = ("En yakın geleneksel restoran nerede?", "En ya-kın ge-le-nek-sel res-to-ran ne-re-de?"),
            ["de"] = ("Wo ist das nächste traditionelle Restaurant?", "Vo ist das nekh-ste tra-di-tsi-o-nel-le res-to-rahn?"),
            ["fr"] = ("Où se trouve le restaurant traditionnel le plus proche ?", "Oo su troov luh res-to-rahn tra-di-syo-nel?"),
            ["es"] = ("¿Dónde está el restaurante tradicional más cercano?", "Don-de es-ta el res-tau-ran-te tra-di-syo-nal?"),
            ["zh"] = ("最近的传统餐馆在哪里？", "Zuìjìn de chuántǒng cānguǎn zài nǎlǐ?"),
            ["ja"] = ("一番近い郷土料理レストランはどこですか？", "Ichiban chikai kyōdo ryōri resutoran wa doko desu ka?"),
            ["ko"] = ("가장 가까운 전통 식당은 어디인가요?", "Gajang gakkaun jeontong sikdangeun eodiingayo?")
        },
        ["how much is this"] = new()
        {
            ["uz"] = ("Bu qancha turadi?", "Boo kahn-cha too-rah-dee?"),
            ["ru"] = ("Сколько это стоит?", "Skol'ko eto stoit?"),
            ["en"] = ("How much does this cost?", "How much does this cost?"),
            ["tr"] = ("Bu ne kadar?", "Bu ne ka-dar?"),
            ["de"] = ("Wie viel kostet das?", "Vee feel kos-tet das?"),
            ["fr"] = ("Combien ça coûte ?", "Kom-byen sa koot?"),
            ["es"] = ("¿Cuánto cuesta esto?", "Kwan-to kwes-ta es-to?"),
            ["zh"] = ("这个多少钱？", "Zhège duōshǎo qián?"),
            ["ja"] = ("これはいくらですか？", "Kore wa ikura desu ka?"),
            ["ko"] = ("이것은 얼마인가요?", "Igeoseun eolmaingayo?")
        },
        ["thank you very much"] = new()
        {
            ["uz"] = ("Katta rahmat!", "Kaht-ta rahkh-maht!"),
            ["ru"] = ("Большое спасибо!", "Bol'shoye spasibo!"),
            ["en"] = ("Thank you very much!", "Thank you very much!"),
            ["tr"] = ("Çok teşekkür ederim!", "Chok te-shek-kyur e-de-rim!"),
            ["de"] = ("Vielen Dank!", "Fee-len dank!"),
            ["fr"] = ("Merci beaucoup !", "Mair-see boh-koo!"),
            ["es"] = ("¡Muchas gracias!", "Moo-chas grah-syas!"),
            ["zh"] = ("非常感谢！", "Fēicháng gǎnxiè!"),
            ["ja"] = ("どうもありがとうございます！", "Dōmo arigatō gozaimasu!"),
            ["ko"] = ("대단히 감사합니다!", "Daedanhi gamsahamnida!")
        },
        ["hello"] = new()
        {
            ["uz"] = ("Assalomu alaykum!", "Ahs-sah-lo-moo ah-lay-koom!"),
            ["ru"] = ("Здравствуйте!", "Zdrav-stvuy-te!"),
            ["en"] = ("Hello!", "Hello!"),
            ["tr"] = ("Merhaba!", "Mer-ha-ba!"),
            ["de"] = ("Hallo!", "Ha-lo!"),
            ["fr"] = ("Bonjour !", "Bon-zhoor!"),
            ["es"] = ("¡Hola!", "Oh-lah!"),
            ["zh"] = ("你好！", "Nǐ hǎo!"),
            ["ja"] = ("こんにちは！", "Konnichiwa!"),
            ["ko"] = ("안녕하세요!", "Annyeonghaseyo!")
        }
    };

    public AiTranslationService(ApplicationDbContext dbContext, IConfiguration configuration)
    {
        _dbContext = dbContext;
        _configuration = configuration;
    }

    public async Task<AiTranslationResponseDto> TranslateAsync(AiTranslationRequestDto request, Guid? userId = null)
    {
        var rawText = (request.Text ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(rawText))
        {
            throw new ArgumentException("Tarjima uchun matn kiritilmadi.");
        }

        var cleanText = rawText.ToLowerInvariant().TrimEnd('?', '.', '!', ',');
        var source = string.IsNullOrWhiteSpace(request.SourceLanguage) ? "auto" : request.SourceLanguage.Trim().ToLowerInvariant();
        var target = string.IsNullOrWhiteSpace(request.TargetLanguage) ? "uz" : request.TargetLanguage.Trim().ToLowerInvariant();
        var detectedSource = source;

        if (source != "auto" && source == target)
        {
            return new AiTranslationResponseDto(rawText, rawText, source, target, GeneratePhonetic(rawText, target));
        }

        string translatedText = string.Empty;
        string? phonetic = null;

        // 1. Direct phrasebook match
        if (PhraseBook.TryGetValue(cleanText, out var dict) && dict.TryGetValue(target, out var val))
        {
            translatedText = val.translation;
            phonetic = val.phonetic;
        }

        // 2. Fast MyMemory Neural Translation when explicit source != auto
        if (string.IsNullOrEmpty(translatedText) && source != "auto")
        {
            translatedText = await TryMyMemoryAsync(rawText, source, target) ?? string.Empty;
        }

        // 3. Gemini AI Neural Translation (handles auto-detect + nuanced Uzbek/Russian/English)
        if (string.IsNullOrEmpty(translatedText))
        {
            var geminiKey = _configuration["AiProvider:GeminiApiKey"]
                ?? _configuration["AiProvider:ApiKey"]
                ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");

            if (!string.IsNullOrWhiteSpace(geminiKey))
            {
                var gemResult = await TranslateWithGeminiAsync(geminiKey, rawText, source, target);
                if (gemResult != null)
                {
                    translatedText = gemResult.Value.Translated;
                    phonetic = gemResult.Value.Phonetic;
                    if (!string.IsNullOrWhiteSpace(gemResult.Value.DetectedSource))
                    {
                        detectedSource = gemResult.Value.DetectedSource;
                    }
                }
            }
        }

        // 4. MyMemory fallback for auto-detect if Gemini was unavailable
        if (string.IsNullOrEmpty(translatedText) && source == "auto")
        {
            var effectiveSource = GuessSourceLanguage(rawText, target);
            if (effectiveSource != target)
            {
                var mm = await TryMyMemoryAsync(rawText, effectiveSource, target);
                if (!string.IsNullOrEmpty(mm))
                {
                    translatedText = mm;
                    detectedSource = effectiveSource;
                }
            }
        }

        // Never return original untranslated text as a successful translation when languages differ
        if (string.IsNullOrWhiteSpace(translatedText) ||
            (detectedSource != target && string.Equals(translatedText.Trim(), rawText, StringComparison.OrdinalIgnoreCase)))
        {
            throw new InvalidOperationException("Tarjima xizmati hozircha javob bermadi. Iltimos, qayta urinib ko'ring.");
        }

        if (string.IsNullOrEmpty(phonetic))
        {
            phonetic = GeneratePhonetic(translatedText, target);
        }

        // Save translation history
        try
        {
            _dbContext.TranslationHistories.Add(new TranslationHistory
            {
                UserId = userId,
                SourceLanguage = detectedSource,
                TargetLanguage = request.TargetLanguage,
                OriginalText = rawText,
                TranslatedText = translatedText
            });
            await _dbContext.SaveChangesAsync();
        }
        catch
        {
            // Ignore logging error in demo mode
        }

        return new AiTranslationResponseDto(
            OriginalText: rawText,
            TranslatedText: translatedText,
            SourceLanguage: detectedSource,
            TargetLanguage: request.TargetLanguage,
            PhoneticPronunciation: phonetic
        );
    }

    private async Task<(string Translated, string? Phonetic, string? DetectedSource)?> TranslateWithGeminiAsync(
        string apiKey, string text, string source, string target)
    {
        var configuredModel = _configuration["AiProvider:ModelName"];
        if (string.IsNullOrWhiteSpace(configuredModel) || configuredModel.Contains("3.8"))
        {
            configuredModel = "gemini-flash-latest";
        }
        var models = new[] { configuredModel, "gemini-flash-latest", "gemini-flash-lite-latest" }
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(2);

        var sourceHint = source == "auto" ? "auto-detect the source language" : $"source language code '{source}'";
        var prompt =
            $"Translate the following text from {sourceHint} into target language code '{target}'. " +
            "Return ONLY valid JSON with keys: \"detectedSource\" (ISO 639-1 code like uz, ru, en, tr, etc.), " +
            "\"translatedText\" (accurate natural translation), and \"phonetic\" (short Latin phonetic pronunciation guide). " +
            "Do not include markdown code fences.\n\nText:\n" + text;

        var body = JsonSerializer.Serialize(new
        {
            contents = new[] { new { role = "user", parts = new[] { new { text = prompt } } } },
            generationConfig = new { temperature = 0.2, maxOutputTokens = 600, responseMimeType = "application/json" }
        });

        foreach (var model in models)
        {
            try
            {
                var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey.Trim()}";
                using var req = new HttpRequestMessage(HttpMethod.Post, url);
                req.Content = new StringContent(body, Encoding.UTF8, "application/json");
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
                var res = await _httpClient.SendAsync(req, cts.Token);
                if (!res.IsSuccessStatusCode) continue;

                var json = await res.Content.ReadAsStringAsync(cts.Token);
                using var doc = JsonDocument.Parse(json);
                var rawOut = doc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString()?.Trim();
                if (string.IsNullOrWhiteSpace(rawOut)) continue;

                rawOut = Regex.Replace(rawOut, @"^```(?:json)?\s*|\s*```$", "", RegexOptions.Multiline).Trim();
                using var parsed = JsonDocument.Parse(rawOut);
                var translated = parsed.RootElement.TryGetProperty("translatedText", out var tProp) ? tProp.GetString()?.Trim() : null;
                var phonetic = parsed.RootElement.TryGetProperty("phonetic", out var pProp) ? pProp.GetString()?.Trim() : null;
                var detected = parsed.RootElement.TryGetProperty("detectedSource", out var dProp) ? dProp.GetString()?.Trim().ToLowerInvariant() : null;

                if (!string.IsNullOrWhiteSpace(translated))
                {
                    return (translated, phonetic, detected);
                }
            }
            catch
            {
                // Try next model
            }
        }
        return null;
    }

    private static async Task<string?> TryMyMemoryAsync(string rawText, string source, string target)
    {
        try
        {
            var url = $"https://api.mymemory.translated.net/get?q={Uri.EscapeDataString(rawText)}&langpair={source}|{target}";
            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
            var response = await _httpClient.GetFromJsonAsync<MyMemoryResponse>(url, cts.Token);
            if (response?.ResponseData != null && !string.IsNullOrWhiteSpace(response.ResponseData.TranslatedText))
            {
                var candidate = System.Net.WebUtility.HtmlDecode(response.ResponseData.TranslatedText).Trim();
                if (!string.Equals(candidate, rawText, StringComparison.OrdinalIgnoreCase))
                {
                    return candidate;
                }
            }
        }
        catch
        {
            // Ignore and fall back
        }
        return null;
    }

    private static string GuessSourceLanguage(string text, string target)
    {
        if (Regex.IsMatch(text, @"\p{IsCyrillic}")) return "ru";
        if (Regex.IsMatch(text, @"(o['‘`]|g['‘`]|\b(qayerda|qancha|rahmat|salom|assalomu|yaxshi|kerak|bormi|nechpul|bozor|osh|uchun|bilan)\b)", RegexOptions.IgnoreCase))
            return "uz";
        return target == "en" ? "uz" : "en";
    }

    private static string GeneratePhonetic(string translated, string target)
    {
        if (target == "uz")
        {
            // Generate friendly phonetic pronunciation for foreigners
            var p = translated
                .Replace("sh", "sh")
                .Replace("ch", "ch")
                .Replace("o'", "o")
                .Replace("g'", "g")
                .Replace("q", "k")
                .Replace("x", "kh");
            return $"Pronounce: {p}";
        }
        return "Natural clear accent";
    }

    private class MyMemoryResponse
    {
        public ResponseDataObj? ResponseData { get; set; }
    }

    private class ResponseDataObj
    {
        public string? TranslatedText { get; set; }
    }
}

public class AiVoiceService : IAIVoiceService
{
    public Task<AiVoiceResponseDto> SynthesizeSpeechAsync(AiVoiceRequestDto request)
    {
        var response = new AiVoiceResponseDto(
            Text: request.Text,
            Language: request.Language,
            AudioUrl: "/audio/sample_voice.mp3",
            DurationSeconds: 4
        );
        return Task.FromResult(response);
    }
}

public class AiVisionService : IAIVisionService
{
    public Task<AiVisionScanResponseDto> RecognizeLandmarkAsync(AiVisionScanRequestDto request)
    {
        // If no image or request specifies unrecognized / random object
        bool isSampleMatched = !string.IsNullOrEmpty(request.ImageUrl) || (request.UserLatitude.HasValue && Math.Abs(request.UserLatitude.Value - 39.6547) < 0.05);

        if (!isSampleMatched && string.IsNullOrEmpty(request.ImageBase64))
        {
            var failedDto = new AiVisionScanResponseDto(
                IsRecognized: false,
                PlaceId: null,
                RecognizedName: "Aniqlanmadi",
                LocalName: "Aniqlanmadi",
                Category: "Noma'lum",
                Confidence: 0.15,
                ShortDescription: "Iltimos, aniqroq rasmga tushiring. Kadrda O'zbekistonning mashhur minorasi, madrasasi yoki tarixiy obidasi aniqlanmadi.",
                InterestingFacts: new List<string> { "Obidaning gumbazi yoki bosh fasadini kadr markaziga oling." },
                AudioGuideScript: "Obida aniqlanmadi. Iltimos, obidani yaqinroq va aniqroq qilib qayta rasmga oling.",
                ImageUrl: "",
                Latitude: 0,
                Longitude: 0
            );
            return Task.FromResult(failedDto);
        }

        var facts = new List<string>
        {
            "Sher-Dor Madrasah features roaring lion-tiger mosaics chasing stags toward a rising sun.",
            "Tilla-Kori Madrasah central dome contains 5 kg of pure gold leafing.",
            "Commissioned in 1619 by Yalangtush Bakhodur, ruler of Samarkand."
        };

        var dto = new AiVisionScanResponseDto(
            IsRecognized: true,
            PlaceId: Guid.Parse("4a8b2ede-21d3-48b4-a9ae-74289040d64f"),
            RecognizedName: "Registan Square (Sher-Dor Madrasah)",
            LocalName: "Registon Maydoni",
            Category: "Historical Landmark",
            Confidence: 0.988,
            ShortDescription: "The monumental heart of the Timurid Renaissance in ancient Samarkand.",
            InterestingFacts: facts,
            AudioGuideScript: "Welcome to Registan Square. Standing before you is the majestic Sher-Dor Madrasah with its iconic solar tigers.",
            ImageUrl: "https://images.unsplash.com/photo-1596484552834-6a58f850e0a1?auto=format&fit=crop&w=1200&q=80",
            Latitude: 39.6547,
            Longitude: 66.9758
        );
        return Task.FromResult(dto);
    }
}
