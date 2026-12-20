namespace KMY.Api.DTOs;

public record SignalRequest(
    string Ticker, string StartDate,
    int MomLookback, int MomSkip, int MaWindow,
    double WMom, double WSi, double WEy, double WGp,
    double Threshold, int IcWindow
);

public record PriceBarDto(
    string Date,
    double? Open, double? High, double? Low, double? Close, double? Volume
);

public record MonthlyBarDto(
    string Date,
    double? Close, double? Regime, double? MomRaw, double? MomZ,
    double? Composite, double? F1MomZ, double? F3EyZ, double? F4GpZ, double? F5SiZ,
    double? FwdRet1M
);

public record FundamentalsDto(
    string  CompanyName,
    string  Sector,
    double? MarketCap,
    double? Beta,
    double? CurrentPrice,
    double? TrailingEps,
    double? EarningsYield,
    double? GrossProfitability,
    double? GrossMarginPct,
    double? ShortRatio,
    double? ShortPctFloat,
    double? SharesShort,
    double? Week52High,
    double? Week52Low,
    string? Currency
);

public record SignalResponse(
    List<PriceBarDto>   PriceData,
    List<MonthlyBarDto> MonthlyData,
    FundamentalsDto     Fundamentals,
    double?             CompositeNow,
    double?             RegimeNow,
    double?             MomNow,
    double?             DayChangePct,
    double?             IcFull,
    double?             IcPval,
    double?             Icir,
    List<string>        LongEntries,
    List<string>        Exits
);

public record CalendarEventDto(
    string  Id,
    string  Date,
    string  Time,
    string? TimeUtc,
    string  Type,
    string  Impact,
    string  Title,
    string? Country,
    string? Ticker,
    string? Name,
    string? Sector,
    string? Currency,
    string? EpsEst,
    string? EpsPrev,
    string? RevEst,
    bool?   Announced,
    string? EpsActual,
    string? RevActual,
    bool?   Beat,
    string? FilingUrl,
    string? StreamUrl,
    string? Category,
    string? Desc,
    string? Prev,
    string? Est,
    string? Actual
);

public record QuoteDto(
    string Ticker, double? Price, double? Change, double? ChangePct,
    double? Volume, string Timestamp
);
