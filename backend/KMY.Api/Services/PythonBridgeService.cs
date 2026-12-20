using System.Diagnostics;
using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using KMY.Api.DTOs;

namespace KMY.Api.Services;

/// <summary>Thrown when every Python worker slot is in use.</summary>
public class ServerBusyException : Exception
{
    public ServerBusyException() : base("Python engine busy") { }
}

public class PythonBridgeService
{
    // The Pi has 4 cores: at most 2 Python runs at once, a request waits up to 20s
    // for a slot, and any single run is killed after 90s.
    private static readonly SemaphoreSlim Slots = new(2, 2);
    private static readonly TimeSpan SlotWait = TimeSpan.FromSeconds(20);
    private static readonly TimeSpan RunTimeout = TimeSpan.FromSeconds(90);

    private readonly IMemoryCache _cache;
    private readonly ILogger<PythonBridgeService> _log;
    private readonly string _pythonPath;
    private readonly string _scriptPath;
    private readonly string _calendarScriptPath;

    public PythonBridgeService(IMemoryCache cache, ILogger<PythonBridgeService> log,
                               IConfiguration cfg, IHostEnvironment env)
    {
        _cache              = cache;
        _log                = log;
        // Paths come from appsettings.json if set and valid, otherwise from the repo layout
        // (backend/quant/*.py next to backend/KMY.Api). No more /opt/kmy/... defaults.
        _pythonPath         = AppPaths.ResolvePython(cfg, env, log);
        _scriptPath         = AppPaths.ResolveFile(cfg, env, log, "Python:ScriptPath",         "engine.py");
        _calendarScriptPath = AppPaths.ResolveFile(cfg, env, log, "Python:CalendarScriptPath", "calendar_engine.py");
        _log.LogInformation("Python: {Py} | engine: {Engine}", _pythonPath, _scriptPath);
    }

    // ── Terminal signals ──────────────────────────────────────────────────────
    public async Task<SignalResponse> RunSignalsAsync(SignalRequest req, CancellationToken ct = default)
    {
        var cacheKey = $"signals:{req.Ticker}:{req.StartDate}:{req.MomLookback}:{req.MomSkip}:{req.MaWindow}:{req.WMom:F2}:{req.WSi:F2}:{req.WEy:F2}:{req.WGp:F2}:{req.Threshold}:{req.IcWindow}";

        if (_cache.TryGetValue(cacheKey, out SignalResponse? cached) && cached is not null)
            return cached;

        var reqJson = JsonSerializer.Serialize(req, new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower });
        var result  = await RunPythonAsync(_scriptPath, reqJson, ct);

        var response = JsonSerializer.Deserialize<SignalResponse>(result,
            new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower })
            ?? throw new InvalidOperationException("Empty response from quant engine");

        _cache.Set(cacheKey, response, new MemoryCacheEntryOptions { Size = 1, AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(24) });
        return response;
    }

    // ── Calendar earnings ─────────────────────────────────────────────────────
    public async Task<List<CalendarEventDto>> RunCalendarAsync(int year, int month, CancellationToken ct = default)
    {
        var cacheKey = $"calendar_py:{year}:{month}";
        if (_cache.TryGetValue(cacheKey, out List<CalendarEventDto>? cached) && cached is not null)
            return cached;

        var reqJson = JsonSerializer.Serialize(new { year, month });
        var result  = await RunPythonAsync(_calendarScriptPath, reqJson, ct);

        var raw = JsonSerializer.Deserialize<List<JsonElement>>(result) ?? [];
        var events = raw.Select(e => new CalendarEventDto(
            Id:         e.TryGetProperty("id",          out var id)          ? id.GetString()!        : "",
            Date:       e.TryGetProperty("date",        out var d)           ? d.GetString()!         : "",
            Time:       e.TryGetProperty("time",        out var t)           ? t.GetString()!         : "TBD",
            TimeUtc:    e.TryGetProperty("time_utc",    out var tu)          ? tu.GetString()         : null,
            Type:       "earnings",
            Impact:     e.TryGetProperty("impact",      out var imp)         ? imp.GetString()!       : "med",
            Title:      e.TryGetProperty("title",       out var tit)         ? tit.GetString()!       : "",
            Country:    e.TryGetProperty("country",     out var co)          ? co.GetString()         : "US",
            Ticker:     e.TryGetProperty("ticker",      out var tk)          ? tk.GetString()         : null,
            Name:       e.TryGetProperty("name",        out var nm)          ? nm.GetString()         : null,
            Sector:     e.TryGetProperty("sector",      out var sec)         ? sec.GetString()        : null,
            Currency:   e.TryGetProperty("currency",    out var cur)         ? cur.GetString()        : "USD",
            EpsEst:     e.TryGetProperty("eps_est",     out var ee) && ee.ValueKind != JsonValueKind.Null ? ee.GetString() : null,
            EpsPrev:    null,
            RevEst:     e.TryGetProperty("rev_est",     out var re) && re.ValueKind != JsonValueKind.Null ? re.GetString() : null,
            Announced:  e.TryGetProperty("announced",   out var ann)         ? ann.GetBoolean()       : false,
            EpsActual:  null, RevActual: null, Beat: null,
            FilingUrl:  e.TryGetProperty("filing_url",  out var fu)          ? fu.GetString()         : null,
            StreamUrl:  null,
            Category:   null, Desc: null, Prev: null,
            Est:        e.TryGetProperty("est",         out var est) && est.ValueKind != JsonValueKind.Null ? est.GetString() : null,
            Actual:     null
        )).ToList();

        _cache.Set(cacheKey, events, new MemoryCacheEntryOptions { Size = 1, AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(6) });
        return events;
    }

    // ── Shared Python runner ──────────────────────────────────────────────────
    private async Task<string> RunPythonAsync(string scriptPath, string stdinData, CancellationToken ct)
    {
        if (!File.Exists(scriptPath))
            throw new InvalidOperationException($"Python script not found: {scriptPath}");

        if (!await Slots.WaitAsync(SlotWait, ct))
            throw new ServerBusyException();
        try
        {
            var psi = new ProcessStartInfo
            {
                FileName               = _pythonPath,
                RedirectStandardInput  = true,
                RedirectStandardOutput = true,
                RedirectStandardError  = true,
                UseShellExecute        = false,
                CreateNoWindow         = true,
            };
            psi.ArgumentList.Add(scriptPath);   // passed as one argument, never through a shell

            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(RunTimeout);

            using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start Python");
            try
            {
                await proc.StandardInput.WriteLineAsync(stdinData);
                proc.StandardInput.Close();

                // Read both streams concurrently so a chatty stderr can't block the process.
                var stdoutTask = proc.StandardOutput.ReadToEndAsync(timeout.Token);
                var stderrTask = proc.StandardError.ReadToEndAsync(timeout.Token);
                await proc.WaitForExitAsync(timeout.Token);
                var stdout = await stdoutTask;
                var stderr = await stderrTask;

                if (proc.ExitCode != 0)
                {
                    _log.LogError("Python error [{Script}]: {Err}", scriptPath, stderr);
                    var name = Path.GetFileNameWithoutExtension(scriptPath);
                    throw new InvalidOperationException($"{name} failed (exit {proc.ExitCode})");
                }
                return stdout;
            }
            catch (OperationCanceledException)
            {
                try { proc.Kill(entireProcessTree: true); } catch { /* already gone */ }
                if (!ct.IsCancellationRequested)
                    _log.LogWarning("Python run timed out after {Secs}s [{Script}]", RunTimeout.TotalSeconds, scriptPath);
                throw;
            }
        }
        finally
        {
            Slots.Release();
        }
    }
}
