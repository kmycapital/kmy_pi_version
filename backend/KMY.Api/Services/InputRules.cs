using System.Text.RegularExpressions;
using KMY.Api.DTOs;

namespace KMY.Api.Services;

/// <summary>
/// Strict checks on everything a visitor can send. Anything outside these ranges is
/// rejected before it reaches Python, Yahoo or the cache, so bots can't use odd input
/// to inject paths, flood the cache with unique keys, or start very long computations.
/// The ranges match the sliders on the /terminal page.
/// </summary>
public static partial class InputRules
{
    // Yahoo symbols: letters, digits, dot, dash, caret (indices), equals (FX/futures).
    [GeneratedRegex(@"^[A-Za-z0-9.\-^=]{1,15}$")]
    private static partial Regex TickerRegex();

    public static bool IsValidTicker(string? ticker) =>
        !string.IsNullOrWhiteSpace(ticker) && TickerRegex().IsMatch(ticker);

    public static string? CheckSignalRequest(SignalRequest r)
    {
        if (!IsValidTicker(r.Ticker)) return "Invalid ticker";
        if (!DateOnly.TryParseExact(r.StartDate, "yyyy-MM-dd", out var start)
            || start < new DateOnly(1980, 1, 1)
            || start > DateOnly.FromDateTime(DateTime.UtcNow))
            return "Invalid start date";
        if (r.MomLookback is < 126 or > 504) return "momLookback out of range";
        if (r.MomSkip     is < 5   or > 42)  return "momSkip out of range";
        if (r.MaWindow    is < 50  or > 300) return "maWindow out of range";
        if (r.IcWindow    is < 12  or > 36)  return "icWindow out of range";
        if (!InRange(r.Threshold, 0, 2))     return "threshold out of range";
        foreach (var w in new[] { r.WMom, r.WSi, r.WEy, r.WGp })
            if (!InRange(w, 0, 1)) return "weights must be between 0 and 1";
        return null;
    }

    private static bool InRange(double v, double lo, double hi) =>
        double.IsFinite(v) && v >= lo && v <= hi;
}
