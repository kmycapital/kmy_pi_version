using Microsoft.AspNetCore.Mvc;
using KMY.Api.DTOs;
using KMY.Api.Services;

namespace KMY.Api.Controllers;

[ApiController]
[Route("api/calendar")]
public class CalendarController : ControllerBase
{
    private readonly CalendarService _svc;

    public CalendarController(CalendarService svc) => _svc = svc;

    /// <summary>
    /// Get all calendar events for a given year/month.
    /// GET /api/calendar/events?year=2025&amp;month=6
    /// </summary>
    [HttpGet("events")]
    [ProducesResponseType<List<CalendarEventDto>>(200)]
    public async Task<IActionResult> GetEvents(
        [FromQuery] int year  = 0,
        [FromQuery] int month = 0,
        CancellationToken ct  = default)
    {
        if (year  == 0) year  = DateTime.UtcNow.Year;
        if (month == 0) month = DateTime.UtcNow.Month;

        if (month < 1 || month > 12)
            return BadRequest(new { message = "Month must be 1-12" });

        // Only the rolling window (current month ± Calendar:WindowMonths) is computed.
        if (!_svc.IsInWindow(year, month))
        {
            var (from, to) = _svc.Window();
            return BadRequest(new { message = $"Calendar covers {from:yyyy-MM} to {to:yyyy-MM} only." });
        }

        var events = await _svc.GetMonthEventsAsync(year, month, ct);
        return Ok(events);
    }

    /// <summary>
    /// The months the calendar currently serves (moves forward automatically).
    /// GET /api/calendar/window → { from: "2026-10", to: "2027-02" }
    /// </summary>
    [HttpGet("window")]
    public IActionResult GetWindow()
    {
        var (from, to) = _svc.Window();
        return Ok(new { from = from.ToString("yyyy-MM"), to = to.ToString("yyyy-MM") });
    }

    /// <summary>
    /// Get upcoming events in the next N days.
    /// GET /api/calendar/upcoming?days=14
    /// </summary>
    [HttpGet("upcoming")]
    [ProducesResponseType<List<CalendarEventDto>>(200)]
    public async Task<IActionResult> GetUpcoming(
        [FromQuery] int days = 14,
        CancellationToken ct = default)
    {
        if (days < 1 || days > 90)
            return BadRequest(new { message = "Days must be 1-90" });

        var events = await _svc.GetUpcomingAsync(days, ct);
        return Ok(events);
    }

    /// <summary>
    /// Get earnings history for a specific ticker.
    /// GET /api/calendar/earnings/NVDA
    /// </summary>
    [HttpGet("earnings/{ticker}")]
    [ProducesResponseType<List<CalendarEventDto>>(200)]
    public async Task<IActionResult> GetEarnings(string ticker, CancellationToken ct)
    {
        if (!InputRules.IsValidTicker(ticker))
            return BadRequest(new { message = "Invalid ticker" });

        var today  = DateTime.UtcNow;
        // Every month in the rolling window (current ± WindowMonths)
        var w      = _svc.WindowMonths;
        var months = Enumerable.Range(-w, 2 * w + 1)
            .Select(offset => today.AddMonths(offset))
            .ToList();

        var tasks  = months.Select(m => _svc.GetMonthEventsAsync(m.Year, m.Month, ct));
        var all    = (await Task.WhenAll(tasks))
            .SelectMany(e => e)
            .Where(e => e.Type == "earnings" &&
                        string.Equals(e.Ticker, ticker, StringComparison.OrdinalIgnoreCase))
            .OrderBy(e => e.Date)
            .ToList();

        return Ok(all);
    }
}
