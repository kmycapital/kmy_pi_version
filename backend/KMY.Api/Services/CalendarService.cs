using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using KMY.Api.DTOs;

namespace KMY.Api.Services;

/// <summary>
/// Calendar service. Earnings come from the cache file written by
/// backend/quant/calendar_prefetch.py (run daily by kmy-calendar-prefetch.timer).
/// Central bank dates come from CentralBankSchedule; US macro from FRED.
///
/// To save compute, only a rolling window of months is served: the current month
/// plus/minus Calendar:WindowMonths (default 2). The window moves with today's date,
/// so the calendar never "ends".
/// </summary>
public class CalendarService
{
    private readonly IMemoryCache _cache;
    private readonly IHttpClientFactory _http;
    private readonly ILogger<CalendarService> _log;
    private readonly string _fredKey;
    private readonly string _cacheFilePath;
    private readonly int _windowMonths;

    // Central bank dates live in CentralBankSchedule.cs (confirmed + projected, never runs out).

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
        ILogger<CalendarService> log, IConfiguration cfg, IHostEnvironment env)
    {
        _cache        = cache;
        _http         = http;
        _log          = log;
        _fredKey      = cfg["FRED_API_KEY"] ?? Environment.GetEnvironmentVariable("FRED_API_KEY") ?? "";
        _cacheFilePath = AppPaths.ResolveFile(cfg, env, log, "Calendar:CacheFilePath", "calendar_cache.json", mustExist: false);
        _windowMonths  = int.TryParse(cfg["Calendar:WindowMonths"], out var w) && w >= 0 ? w : 2;
    }

    // ── Rolling window ────────────────────────────────────────────────────────
    public int WindowMonths => _windowMonths;

    /// <summary>First and last month (as yyyy-MM-01) currently served.</summary>
    public (DateOnly From, DateOnly To) Window()
    {
        var now   = DateTime.UtcNow;
        var first = new DateOnly(now.Year, now.Month, 1);
        return (first.AddMonths(-_windowMonths), first.AddMonths(_windowMonths));
    }

    public bool IsInWindow(int year, int month)
    {
        var (from, to) = Window();
        var m = new DateOnly(year, month, 1);
        return m >= from && m <= to;
    }

    public async Task<List<CalendarEventDto>> GetMonthEventsAsync(int year, int month, CancellationToken ct = default)
    {
        if (!IsInWindow(year, month)) return [];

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

        _cache.Set(cacheKey, all, new MemoryCacheEntryOptions { Size = 1, AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(2) });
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
    private static Task<List<CalendarEventDto>> FetchCentralBankDates(int year, int month)
    {
        var from = new DateOnly(year, month, 1);
        var to   = from.AddMonths(1).AddDays(-1);
        var events = CentralBankSchedule.Between(from, to)
            .Select(m =>
            {
                var date = m.Date.ToString("yyyy-MM-dd");
                var desc = m.Estimated
                    ? $"{m.Bank.Title} — policy rate decision and statement. Estimated date (projected from the bank's usual schedule); confirm on the central bank's website."
                    : $"{m.Bank.Title} — policy rate decision and statement.";
                return MakeMacroEvent(
                    $"cb_{m.Bank.Country}_{date}", date, $"{date}T{m.Bank.TimeUtc}:00Z",
                    m.Bank.Title, "Central Bank", "high", desc,
                    null, null, null, m.Bank.Country);
            })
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
