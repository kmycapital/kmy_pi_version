namespace KMY.Api.Services;

/// <summary>
/// Central bank rate-decision dates that never "run out".
///
/// 1. CONFIRMED dates below come from each bank's published calendar. Add a new
///    year when the bank publishes it (usually 6–12 months ahead).
/// 2. For any date range not covered, dates are PROJECTED from the bank's most
///    recent complete year: each meeting is moved forward by whole weeks so it
///    lands on the same weekday near the same calendar date. Projected events
///    are labelled "estimated" in the description.
/// A projected date within 3 weeks of a confirmed one is dropped, so partially
/// published years merge cleanly.
/// </summary>
public static class CentralBankSchedule
{
    public record Bank(string Key, string Title, string Country, string TimeUtc, string[] Confirmed);

    public record Meeting(DateOnly Date, Bank Bank, bool Estimated);

    // Sources (checked 2026-12-20): federalreserve.gov, ecb.europa.eu, bankofengland.co.uk,
    // boj.or.jp, rba.gov.au, bankofcanada.ca, snb.ch, riksbank.se, norges-bank.no.
    public static readonly Bank[] Banks =
    [
        new("FOMC", "FOMC Rate Decision", "US", "19:00",
        [
            "2025-01-29","2025-03-19","2025-05-07","2025-06-18","2025-07-30","2025-09-17","2025-10-29","2025-12-10",
            "2026-01-28","2026-03-18","2026-04-29","2026-06-17","2026-07-29","2026-09-16","2026-10-28","2026-12-09",
            "2027-01-27","2027-03-17","2027-04-28","2027-06-09","2027-07-28","2027-09-15","2027-10-27","2027-11-17",
        ]),
        new("ECB", "ECB Rate Decision", "DE", "13:15",
        [
            "2025-01-30","2025-03-06","2025-04-17","2025-06-05","2025-07-24","2025-09-11","2025-10-30","2025-12-18",
            "2026-02-05","2026-03-19","2026-04-30","2026-06-11","2026-07-23","2026-09-10","2026-10-29","2026-12-17",
            "2027-02-04","2027-03-18","2027-04-29","2027-06-10","2027-07-22","2027-09-09","2027-10-28","2027-12-16",
            "2028-02-03","2028-03-23","2028-05-04","2028-06-08","2028-07-20","2028-09-07","2028-10-12","2028-12-07",
        ]),
        new("BOE", "Bank of England Rate Decision", "GB", "12:00",
        [
            "2025-02-06","2025-03-20","2025-05-08","2025-06-19","2025-08-07","2025-09-18","2025-11-06","2025-12-18",
            "2026-02-05","2026-03-19","2026-04-30","2026-06-18","2026-07-30","2026-09-17","2026-11-05","2026-12-17",
            "2027-02-04","2027-03-18","2027-04-29","2027-06-17","2027-07-29","2027-09-16","2027-11-04","2027-12-16",
            "2028-02-03","2028-03-09","2028-04-27","2028-06-15","2028-08-03","2028-09-21","2028-11-02","2028-12-14",
        ]),
        new("BOJ", "Bank of Japan Rate Decision", "JP", "03:00",
        [
            "2025-01-24","2025-03-19","2025-05-01","2025-06-17","2025-07-31","2025-09-19","2025-10-30","2025-12-19",
            "2026-01-23","2026-03-19","2026-04-28","2026-06-16","2026-07-31","2026-09-18","2026-10-30","2026-12-18",
            "2027-01-22","2027-03-18","2027-04-28","2027-06-11","2027-07-22","2027-09-22","2027-10-29","2027-12-17",
        ]),
        new("RBA", "RBA Rate Decision", "AU", "03:30",
        [
            "2025-02-18","2025-04-01","2025-05-20","2025-07-08","2025-08-12","2025-09-30","2025-11-04","2025-12-09",
            "2026-02-03","2026-03-17","2026-05-05","2026-06-16","2026-08-11","2026-09-29","2026-11-03","2026-12-08",
            "2027-02-09","2027-03-23","2027-05-04","2027-06-22","2027-08-10","2027-09-21","2027-11-02","2027-12-14",
        ]),
        new("BOC", "Bank of Canada Rate Decision", "CA", "14:45",
        [
            "2025-01-29","2025-03-12","2025-04-16","2025-06-04","2025-07-30","2025-09-17","2025-10-29","2025-12-10",
            "2026-01-28","2026-03-18","2026-04-29","2026-06-10","2026-07-15","2026-09-02","2026-10-28","2026-12-09",
            "2027-01-27","2027-03-03","2027-04-28","2027-06-02","2027-07-21","2027-09-08","2027-10-27","2027-12-08",
        ]),
        new("SNB", "Swiss National Bank Rate Decision", "CH", "08:30",
        [
            "2025-03-20","2025-06-19","2025-09-25","2025-12-11",
            "2026-03-19","2026-06-18","2026-09-24","2026-12-10",
            "2027-03-18","2027-06-24","2027-09-23","2027-12-16",
        ]),
        // Riksbank: 2026 after March and 2027 after February are projected until added here.
        new("RIKS", "Riksbank Rate Decision", "SE", "08:30",
        [
            "2025-01-29","2025-03-20","2025-05-08","2025-06-18","2025-08-20","2025-09-23","2025-11-05","2025-12-18",
            "2026-01-28","2026-03-19",
            "2027-02-03",
        ]),
        // Norges Bank: 2026 after March is projected until added here.
        new("NORGES", "Norges Bank Rate Decision", "NO", "09:00",
        [
            "2025-01-23","2025-03-27","2025-05-08","2025-06-19","2025-08-14","2025-09-18","2025-11-06","2025-12-18",
            "2026-01-28","2026-03-25",
            "2027-01-21","2027-03-18","2027-05-05","2027-06-17","2027-08-19","2027-09-23","2027-11-04","2027-12-16",
        ]),
    ];

    /// <summary>All meetings (confirmed + projected) with from &lt;= date &lt;= to.</summary>
    public static List<Meeting> Between(DateOnly from, DateOnly to)
    {
        var result = new List<Meeting>();
        foreach (var bank in Banks)
        {
            var confirmed = bank.Confirmed.Select(DateOnly.Parse).OrderBy(d => d).ToList();
            result.AddRange(confirmed.Where(d => d >= from && d <= to).Select(d => new Meeting(d, bank, false)));

            // Template = most recent year with the bank's usual number of meetings.
            var byYear   = confirmed.GroupBy(d => d.Year).ToDictionary(g => g.Key, g => g.ToList());
            var fullSize = byYear.Values.Max(l => l.Count);
            var template = byYear.Where(kv => kv.Value.Count == fullSize).MaxBy(kv => kv.Key);

            for (var year = from.Year; year <= to.Year; year++)
            {
                if (byYear.TryGetValue(year, out var known) && known.Count >= fullSize) continue; // fully published

                foreach (var t in template.Value)
                {
                    var projected = ShiftKeepingWeekday(t, year - template.Key);
                    if (projected < from || projected > to) continue;
                    if (confirmed.Any(c => Math.Abs(c.DayNumber - projected.DayNumber) <= 21)) continue;
                    result.Add(new Meeting(projected, bank, true));
                }
            }
        }
        return result.OrderBy(m => m.Date).ToList();
    }

    /// <summary>Move a date by N years, rounded to whole weeks so the weekday is kept.</summary>
    private static DateOnly ShiftKeepingWeekday(DateOnly d, int years)
    {
        var target = d.AddYears(years);
        var days   = target.DayNumber - d.DayNumber;
        var weeks  = (int)Math.Round(days / 7.0);
        return d.AddDays(weeks * 7);
    }
}
