using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using KMY.Api.DTOs;

namespace KMY.Api.Services;

/// <summary>
/// Calendar service that reads earnings from the pre-built cache file
/// (/opt/kmy/quant/calendar_cache.json) updated every 2 weeks by cron.
/// Macro events from free APIs are fetched live and merged on top.
/// </summary>
public class CalendarService
{
    private readonly IMemoryCache _cache;
    private readonly IHttpClientFactory _http;
    private readonly ILogger<CalendarService> _log;
    private readonly string _fredKey;
    private readonly string _cacheFilePath;

    // ── Central bank schedules ────────────────────────────────────────────────
    private static readonly (string Date, string Title, string Country, string TimeUtc)[] CENTRAL_BANK_DATES =
    [
        // FOMC
        ("2025-01-29","FOMC Rate Decision","US","19:00"),
        ("2025-03-19","FOMC Rate Decision","US","19:00"),
        ("2025-05-07","FOMC Rate Decision","US","19:00"),
        ("2025-06-11","FOMC Rate Decision","US","19:00"),
        ("2025-07-30","FOMC Rate Decision","US","19:00"),
        ("2025-09-17","FOMC Rate Decision","US","19:00"),
        ("2025-10-29","FOMC Rate Decision","US","19:00"),
        ("2025-12-10","FOMC Rate Decision","US","19:00"),
        ("2026-01-28","FOMC Rate Decision","US","19:00"),
        ("2026-03-18","FOMC Rate Decision","US","19:00"),
        ("2026-04-29","FOMC Rate Decision","US","19:00"),
        ("2026-06-10","FOMC Rate Decision","US","19:00"),
        ("2026-07-29","FOMC Rate Decision","US","19:00"),
        ("2026-09-16","FOMC Rate Decision","US","19:00"),
        ("2026-10-28","FOMC Rate Decision","US","19:00"),
        ("2026-12-09","FOMC Rate Decision","US","19:00"),
        // ECB
        ("2025-01-30","ECB Rate Decision","DE","13:15"),
        ("2025-03-06","ECB Rate Decision","DE","13:15"),
        ("2025-04-17","ECB Rate Decision","DE","13:15"),
        ("2025-06-05","ECB Rate Decision","DE","13:15"),
        ("2025-07-24","ECB Rate Decision","DE","13:15"),
        ("2025-09-11","ECB Rate Decision","DE","13:15"),
        ("2025-10-30","ECB Rate Decision","DE","13:15"),
        ("2025-12-18","ECB Rate Decision","DE","13:15"),
        ("2026-01-29","ECB Rate Decision","DE","13:15"),
        ("2026-03-05","ECB Rate Decision","DE","13:15"),
        ("2026-04-16","ECB Rate Decision","DE","13:15"),
        ("2026-06-04","ECB Rate Decision","DE","13:15"),
        // BOE
        ("2025-02-06","Bank of England Rate Decision","GB","12:00"),
        ("2025-03-20","Bank of England Rate Decision","GB","12:00"),
        ("2025-05-08","Bank of England Rate Decision","GB","12:00"),
        ("2025-06-19","Bank of England Rate Decision","GB","12:00"),
        ("2025-08-07","Bank of England Rate Decision","GB","12:00"),
        ("2025-09-18","Bank of England Rate Decision","GB","12:00"),
        ("2025-11-06","Bank of England Rate Decision","GB","12:00"),
        ("2025-12-18","Bank of England Rate Decision","GB","12:00"),
        ("2026-02-05","Bank of England Rate Decision","GB","12:00"),
        ("2026-03-19","Bank of England Rate Decision","GB","12:00"),
        ("2026-05-07","Bank of England Rate Decision","GB","12:00"),
        ("2026-06-18","Bank of England Rate Decision","GB","12:00"),
        // BOJ
        ("2025-01-24","Bank of Japan Rate Decision","JP","03:00"),
        ("2025-03-19","Bank of Japan Rate Decision","JP","03:00"),
        ("2025-04-30","Bank of Japan Rate Decision","JP","03:00"),
        ("2025-06-17","Bank of Japan Rate Decision","JP","03:00"),
        ("2025-07-31","Bank of Japan Rate Decision","JP","03:00"),
        ("2025-09-22","Bank of Japan Rate Decision","JP","03:00"),
        ("2025-10-29","Bank of Japan Rate Decision","JP","03:00"),
        ("2025-12-19","Bank of Japan Rate Decision","JP","03:00"),
        ("2026-01-23","Bank of Japan Rate Decision","JP","03:00"),
        ("2026-03-18","Bank of Japan Rate Decision","JP","03:00"),
        // RBA
        ("2025-02-18","RBA Rate Decision","AU","03:30"),
        ("2025-04-01","RBA Rate Decision","AU","03:30"),
        ("2025-05-20","RBA Rate Decision","AU","03:30"),
        ("2025-07-08","RBA Rate Decision","AU","03:30"),
        ("2025-08-05","RBA Rate Decision","AU","03:30"),
        ("2025-09-23","RBA Rate Decision","AU","03:30"),
        ("2025-11-04","RBA Rate Decision","AU","03:30"),
        ("2025-12-09","RBA Rate Decision","AU","03:30"),
        ("2026-02-03","RBA Rate Decision","AU","03:30"),
        ("2026-03-31","RBA Rate Decision","AU","03:30"),
        // BOC
        ("2025-01-29","Bank of Canada Rate Decision","CA","15:00"),
        ("2025-03-12","Bank of Canada Rate Decision","CA","15:00"),
        ("2025-04-16","Bank of Canada Rate Decision","CA","15:00"),
        ("2025-06-04","Bank of Canada Rate Decision","CA","15:00"),
        ("2025-07-30","Bank of Canada Rate Decision","CA","15:00"),
        ("2025-09-17","Bank of Canada Rate Decision","CA","15:00"),
        ("2025-10-29","Bank of Canada Rate Decision","CA","15:00"),
        ("2025-12-10","Bank of Canada Rate Decision","CA","15:00"),
        ("2026-01-28","Bank of Canada Rate Decision","CA","15:00"),
        ("2026-03-04","Bank of Canada Rate Decision","CA","15:00"),
        // SNB
        ("2025-03-20","Swiss National Bank Rate Decision","CH","08:30"),
        ("2025-06-19","Swiss National Bank Rate Decision","CH","08:30"),
        ("2025-09-25","Swiss National Bank Rate Decision","CH","08:30"),
        ("2025-12-11","Swiss National Bank Rate Decision","CH","08:30"),
        ("2026-03-19","Swiss National Bank Rate Decision","CH","08:30"),
        ("2026-06-18","Swiss National Bank Rate Decision","CH","08:30"),
        // Riksbank
        ("2025-01-29","Riksbank Rate Decision","SE","08:30"),
        ("2025-03-20","Riksbank Rate Decision","SE","08:30"),
        ("2025-05-08","Riksbank Rate Decision","SE","08:30"),
        ("2025-06-19","Riksbank Rate Decision","SE","08:30"),
        ("2025-08-21","Riksbank Rate Decision","SE","08:30"),
        ("2025-11-06","Riksbank Rate Decision","SE","08:30"),
        ("2026-01-28","Riksbank Rate Decision","SE","08:30"),
        ("2026-03-19","Riksbank Rate Decision","SE","08:30"),
        // Norges Bank
        ("2025-01-29","Norges Bank Rate Decision","NO","09:00"),
        ("2025-03-27","Norges Bank Rate Decision","NO","09:00"),
        ("2025-05-07","Norges Bank Rate Decision","NO","09:00"),
        ("2025-06-18","Norges Bank Rate Decision","NO","09:00"),
        ("2025-08-13","Norges Bank Rate Decision","NO","09:00"),
        ("2025-09-17","Norges Bank Rate Decision","NO","09:00"),
        ("2025-11-06","Norges Bank Rate Decision","NO","09:00"),
        ("2025-12-17","Norges Bank Rate Decision","NO","09:00"),
        ("2026-01-28","Norges Bank Rate Decision","NO","09:00"),
        ("2026-03-25","Norges Bank Rate Decision","NO","09:00"),
    ];

    // FRED series
    private static readonly Dictionary<string, (string Label, string Category, string Impact, string TimeUtc)> FRED_SERIES = new()
    {
        ["CPIAUCSL"] = ("CPI (All Items)",       "Inflation",   "high", "13:30"),
        ["CPILFESL"] = ("Core CPI",              "Inflation",   "high", "13:30"),
        ["PCEPI"]    = ("PCE Price Index",        "Inflation",   "high", "13:30"),
        ["PAYEMS"]   = ("Non-Farm Payrolls",      "Employment",  "high", "13:30"),
        ["UNRATE"]   = ("Unemployment Rate",      "Employment",  "high", "13:30"),
        ["GDP"]      = ("GDP (Advance)",          "Growth",      "high", "13:30"),
        ["PPIACO"]   = ("PPI",                   "Inflation",   "med",  "13:30"),
        ["RSXFS"]    = ("Retail Sales",           "Consumption", "med",  "13:30"),
        ["INDPRO"]   = ("Industrial Production",  "Output",      "med",  "14:15"),
        ["UMCSENT"]  = ("UMich Sentiment",        "Sentiment",   "med",  "15:00"),
        ["HOUST"]    = ("Housing Starts",          "Housing",     "med",  "13:30"),
        ["DGORDER"]  = ("Durable Goods Orders",   "Manufacturing","med", "13:30"),
        ["ICSA"]     = ("Initial Jobless Claims", "Employment",  "med",  "13:30"),
    };

    public CalendarService(
        IMemoryCache cache, IHttpClientFactory http,
        ILogger<CalendarService> log, IConfiguration cfg)
    {
        _cache        = cache;
        _http         = http;
        _log          = log;
        _fredKey      = cfg["FRED_API_KEY"] ?? Environment.GetEnvironmentVariable("FRED_API_KEY") ?? "";
        _cacheFilePath = cfg["Calendar:CacheFilePath"] ?? "/opt/kmy/quant/calendar_cache.json";
    }

    public async Task<List<CalendarEventDto>> GetMonthEventsAsync(int year, int month, CancellationToken ct = default)
    {
        var cacheKey = $"calendar:{year}:{month}";
        if (_cache.TryGetValue(cacheKey, out List<CalendarEventDto>? cached) && cached is not null)
            return cached;

        var tasks = new List<Task<List<CalendarEventDto>>>
        {
            Task.FromResult(ReadEarningsFromCache(year, month)),
            FetchCentralBankDates(year, month),
            FetchUsMacroAsync(year, month, ct),
        };

        var results = await Task.WhenAll(tasks);
        var all = results.SelectMany(r => r)
            .GroupBy(e => e.Id).Select(g => g.First()) // deduplicate
            .OrderBy(e => e.Date).ThenBy(e => e.TimeUtc ?? "").ToList();

        _cache.Set(cacheKey, all, TimeSpan.FromHours(2));
        return all;
    }

    public async Task<List<CalendarEventDto>> GetUpcomingAsync(int days = 14, CancellationToken ct = default)
    {
        var today = DateTime.UtcNow;
        var until = today.AddDays(days);
        var events = await GetMonthEventsAsync(today.Year, today.Month, ct);
        if (until.Month != today.Month)
        {
            var next = await GetMonthEventsAsync(until.Year, until.Month, ct);
            events = events.Concat(next).ToList();
        }
        var todayStr = today.ToString("yyyy-MM-dd");
        var untilStr = until.ToString("yyyy-MM-dd");
        return events.Where(e => string.Compare(e.Date, todayStr) >= 0 && string.Compare(e.Date, untilStr) <= 0)
                     .OrderBy(e => e.Date).ToList();
    }

    // ── Read earnings from pre-built cache file ───────────────────────────────
    private List<CalendarEventDto> ReadEarningsFromCache(int year, int month)
    {
        var monthKey = $"{year}-{month:D2}";
        try
        {
            if (!File.Exists(_cacheFilePath))
            {
                _log.LogWarning("Calendar cache file not found at {Path}. Run calendar_prefetch.py to generate.", _cacheFilePath);
                return [];
            }

            var json   = File.ReadAllText(_cacheFilePath);
            var doc    = JsonDocument.Parse(json);

            if (!doc.RootElement.TryGetProperty(monthKey, out var monthData))
            {
                _log.LogInformation("No cached data for {Month}. Calendar prefetch may not have run yet.", monthKey);
                return [];
            }

            var events = new List<CalendarEventDto>();
            foreach (var e in monthData.EnumerateArray())
            {
                string GetStr(string key, string def = "") =>
                    e.TryGetProperty(key, out var v) && v.ValueKind != JsonValueKind.Null ? v.GetString() ?? def : def;
                bool? GetBool(string key) =>
                    e.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.True ? true :
                    e.TryGetProperty(key, out var v2) && v2.ValueKind == JsonValueKind.False ? false : null;

                events.Add(new CalendarEventDto(
                    Id:        GetStr("id"),
                    Date:      GetStr("date"),
                    Time:      GetStr("time", "TBD"),
                    TimeUtc:   GetStr("time_utc") is { Length: > 0 } tu ? tu : null,
                    Type:      "earnings",
                    Impact:    GetStr("impact", "med"),
                    Title:     GetStr("title"),
                    Country:   GetStr("country") is { Length: > 0 } co ? co : null,
                    Ticker:    GetStr("ticker") is { Length: > 0 } tk ? tk : null,
                    Name:      GetStr("name") is { Length: > 0 } nm ? nm : null,
                    Sector:    GetStr("sector") is { Length: > 0 } s  ? s  : null,
                    Currency:  GetStr("currency") is { Length: > 0 } c ? c  : null,
                    EpsEst:    GetStr("eps_est") is { Length: > 0 } ee ? ee : null,
                    EpsPrev:   null,
                    RevEst:    GetStr("rev_est") is { Length: > 0 } re ? re : null,
                    Announced: GetBool("announced"),
                    EpsActual: null, RevActual: null, Beat: null,
                    FilingUrl: GetStr("filing_url") is { Length: > 0 } fu ? fu : null,
                    StreamUrl: null,
                    Category: null, Desc: null, Prev: null,
                    Est:       GetStr("est") is { Length: > 0 } est ? est : null,
                    Actual:    null
                ));
            }

            _log.LogInformation("Loaded {Count} earnings events for {Month} from cache", events.Count, monthKey);
            return events;
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "Failed to read calendar cache for {Month}", monthKey);
            return [];
        }
    }

    // ── Central bank dates ────────────────────────────────────────────────────
    private Task<List<CalendarEventDto>> FetchCentralBankDates(int year, int month)
    {
        var prefix = $"{year}-{month:D2}";
        var events = CENTRAL_BANK_DATES
            .Where(d => d.Date.StartsWith(prefix))
            .Select(d => MakeMacroEvent(
                $"cb_{d.Country}_{d.Date}", d.Date, $"{d.Date}T{d.TimeUtc}:00Z",
                d.Title, "Central Bank", "high",
                $"{d.Title.Replace("🇺🇸 ","").Replace("🇪🇺 ","").Replace("🇬🇧 ","").Replace("🇯🇵 ","").Replace("🇦🇺 ","").Replace("🇨🇦 ","").Replace("🇨🇭 ","").Replace("🇸🇪 ","").Replace("🇳🇴 ","")} — policy rate decision and statement.",
                null, null, null, d.Country))
            .ToList();
        return Task.FromResult(events);
    }

    // ── FRED US macro ─────────────────────────────────────────────────────────
    private async Task<List<CalendarEventDto>> FetchUsMacroAsync(int year, int month, CancellationToken ct)
    {
        var events = new List<CalendarEventDto>();
        if (string.IsNullOrEmpty(_fredKey)) return events;

        var client    = _http.CreateClient();
        var startDate = $"{year}-{month:D2}-01";
        var endDate   = $"{year}-{month:D2}-{DateTime.DaysInMonth(year, month):D2}";

        foreach (var (seriesId, (label, category, impact, timeUtc)) in FRED_SERIES)
        {
            try
            {
                var url  = $"https://api.stlouisfed.org/fred/series/observations?series_id={seriesId}&observation_start={startDate}&observation_end={endDate}&api_key={_fredKey}&file_type=json";
                var resp = await client.GetStringAsync(url, ct);
                var doc  = JsonDocument.Parse(resp);
                var obs  = doc.RootElement.GetProperty("observations").EnumerateArray().ToList();
                if (!obs.Any()) continue;

                var latest  = obs.Last();
                var dateStr = latest.GetProperty("date").GetString() ?? "";
                var val     = latest.GetProperty("value").GetString();
                var actual  = val == "." ? null : val;
                string? prevVal = null;
                if (obs.Count >= 2) { var p = obs[^2].GetProperty("value").GetString(); prevVal = p == "." ? null : p; }

                events.Add(MakeMacroEvent(
                    $"fred_{seriesId}_{dateStr}", dateStr, $"{dateStr}T{timeUtc}:00Z",
                    label, category, impact, $"FRED series {seriesId}", prevVal, null, actual, "US"));
            }
            catch (Exception ex) { _log.LogWarning(ex, "FRED failed for {S}", seriesId); }
        }
        return events;
    }

    // ── Helper ────────────────────────────────────────────────────────────────
    private static CalendarEventDto MakeMacroEvent(
        string id, string date, string timeUtc, string title,
        string category, string impact, string desc,
        string? prev, string? est, string? actual, string country)
    {
        var timePart = timeUtc.Length >= 16 ? timeUtc.Substring(11, 5) : "00:00";
        var timeLabel = $"{timePart} UTC";
        return new CalendarEventDto(
            Id: id, Date: date, Time: timeLabel, TimeUtc: timeUtc,
            Type: "macro", Impact: impact, Title: title, Country: country,
            Ticker: null, Name: null, Sector: null, Currency: null,
            EpsEst: null, EpsPrev: null, RevEst: null,
            Announced: null, EpsActual: null, RevActual: null, Beat: null,
            FilingUrl: null, StreamUrl: null,
            Category: category, Desc: desc, Prev: prev, Est: est, Actual: actual
        );
    }
}
