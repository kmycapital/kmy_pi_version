using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using KMY.Api.DTOs;
using KMY.Api.Services;

namespace KMY.Api.Controllers;

[ApiController]
[Route("api/terminal")]
public class TerminalController : ControllerBase
{
    private readonly TerminalService _svc;
    private readonly ILogger<TerminalController> _log;
    private readonly IHttpClientFactory _http;

    public TerminalController(TerminalService svc, ILogger<TerminalController> log, IHttpClientFactory http)
    {
        _svc  = svc;
        _log  = log;
        _http = http;
    }

    /// <summary>
    /// Run full quant analysis for a ticker with given parameters.
    /// Cached 24h per unique parameter set.
    /// </summary>
    [HttpPost("signals")]
    [EnableRateLimiting("signals")]
    [ProducesResponseType<SignalResponse>(200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> GetSignals([FromBody] SignalRequest req, CancellationToken ct)
    {
        if (InputRules.CheckSignalRequest(req) is { } problem)
            return BadRequest(new { message = problem });

        try
        {
            var result = await _svc.GetSignalsAsync(req, ct);
            return Ok(result);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            return StatusCode(499);
        }
        catch (ServerBusyException)
        {
            return StatusCode(503, new { message = "The analysis engine is busy. Please try again in a minute." });
        }
        catch (Exception ex)
        {
            // Details go to the journal only; visitors get a generic message.
            _log.LogError(ex, "Signal calculation failed for {Ticker}", req.Ticker);
            return StatusCode(500, new { message = "Analysis failed. Check the ticker and try again." });
        }
    }

    /// <summary>
    /// Get live quote for a ticker (no caching — real-time price).
    /// </summary>
    [HttpGet("quote/{ticker}")]
    [EnableRateLimiting("quote")]
    [ProducesResponseType<QuoteDto>(200)]
    public async Task<IActionResult> GetQuote(string ticker, CancellationToken ct)
    {
        // Lightweight quote via Yahoo Finance summary endpoint
        // Called separately from signals for real-time price updates
        if (!InputRules.IsValidTicker(ticker))
            return BadRequest(new { message = "Invalid ticker" });

        try
        {
            var http = _http.CreateClient("yahoo");
            var url  = $"https://query1.finance.yahoo.com/v8/finance/chart/{Uri.EscapeDataString(ticker.ToUpperInvariant())}?interval=1d&range=2d";
            var resp = await http.GetStringAsync(url, ct);
            var doc  = System.Text.Json.JsonDocument.Parse(resp);

            var meta   = doc.RootElement.GetProperty("chart").GetProperty("result")[0].GetProperty("meta");
            var price  = meta.GetProperty("regularMarketPrice").GetDouble();
            var prev   = meta.GetProperty("chartPreviousClose").GetDouble();
            var chg    = price - prev;
            var chgPct = prev > 0 ? (chg / prev) * 100 : 0;
            var vol    = meta.TryGetProperty("regularMarketVolume", out var v) ? v.GetInt64() : 0;

            return Ok(new QuoteDto(
                Ticker:    ticker.ToUpper(),
                Price:     price,
                Change:    chg,
                ChangePct: chgPct,
                Volume:    vol,
                Timestamp: DateTime.UtcNow.ToString("o")
            ));
        }
        catch (Exception ex)
        {
            _log.LogWarning(ex, "Quote fetch failed for {Ticker}", ticker);
            return StatusCode(502, new { message = "Quote unavailable" });
        }
    }
}
