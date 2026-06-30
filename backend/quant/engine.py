#!/usr/bin/env python3
"""
KMY Capital Quant Engine
Called by the .NET backend via subprocess.
Reads a JSON SignalRequest from stdin, writes a JSON SignalResponse to stdout.
"""
import sys
import json
import warnings
warnings.filterwarnings("ignore")

import yfinance as yf
import pandas as pd
import numpy as np
from scipy import stats
from datetime import datetime


def zscore(s, w=60):
    mu = s.rolling(w, min_periods=20).mean()
    sg = s.rolling(w, min_periods=20).std()
    return ((s - mu) / (sg + 1e-8)).clip(-3, 3)


def compute_signals(df, lb, sk, maw):
    s = df[["Close", "Volume"]].copy()
    s["ma"]      = s["Close"].rolling(maw).mean()
    s["regime"]  = (s["Close"] > s["ma"]).astype(int)
    s["mom_raw"] = s["Close"].shift(sk) / s["Close"].shift(lb) - 1
    s["mom_z"]   = zscore(s["mom_raw"])
    s["vol_ma20"]= s["Volume"].rolling(20).mean()
    m = s.resample("ME").last()
    m["fwd_ret_1m"] = m["Close"].pct_change().shift(-1)
    return s, m


def build_composite(m, fund, weights):
    df = m.copy()
    wm, ws, we, wg = weights
    df["f1_mom_z"]     = zscore(df["mom_z"])
    ey = fund.get("earnings_yield") or 0.0
    df["f3_ey_z"]      = zscore(pd.Series([ey] * len(df), index=df.index))
    gp = fund.get("gross_profitability") or 0.0
    df["f4_gp_screen"] = int(gp > 0.40)
    df["f4_gp_z"]      = zscore(pd.Series([gp] * len(df), index=df.index))
    sr = fund.get("short_ratio") or 2.0
    df["f5_si_raw_z"]  = zscore(pd.Series([sr] * len(df), index=df.index))
    df["f5_si_z"]      = -df["f5_si_raw_z"]
    df["composite"]    = (
        df["f1_mom_z"] * wm + df["f5_si_z"] * ws +
        df["f3_ey_z"] * we  + df["f4_gp_z"] * wg
    ) * df["regime"] * df["f4_gp_screen"]
    return df


def entry_signals(m, thr):
    entries, exits, in_t = [], [], False
    for date, row in m.iterrows():
        c = row.get("composite", np.nan)
        r = row.get("regime", 0)
        if pd.isna(c):
            continue
        if not in_t and c > thr and r == 1:
            entries.append(date)
            in_t = True
        elif in_t and (c < 0 or r == 0):
            exits.append(date)
            in_t = False
    return entries, exits


def spearman_ic(factor, fwd):
    al = pd.concat([factor, fwd], axis=1).dropna()
    al.columns = ["f", "r"]
    if len(al) < 12:
        return None, None
    ic, pv = stats.spearmanr(al["f"], al["r"])
    return round(float(ic), 4), round(float(pv), 4)


def rolling_ic(factor, fwd, win):
    al = pd.concat([factor, fwd], axis=1).dropna()
    al.columns = ["f", "r"]
    ics, dates = [], []
    for i in range(win, len(al)):
        w = al.iloc[i - win:i]
        r, _ = stats.spearmanr(w["f"], w["r"])
        ics.append(float(r))
        dates.append(al.index[i])
    return pd.Series(ics, index=dates)


def safe(val):
    """Convert numpy types to Python native for JSON serialization."""
    if val is None or (isinstance(val, float) and np.isnan(val)):
        return None
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating,)):
        return float(val)
    return val


def main():
    raw = sys.stdin.read().strip()
    req = json.loads(raw)

    ticker      = req["ticker"]
    start_date  = req["start_date"]
    mom_lb      = int(req["mom_lookback"])
    mom_skip    = int(req["mom_skip"])
    ma_window   = int(req["ma_window"])
    w_mom       = float(req["w_mom"])
    w_si        = float(req["w_si"])
    w_ey        = float(req["w_ey"])
    w_gp        = float(req["w_gp"])
    threshold   = float(req["threshold"])
    ic_window   = int(req["ic_window"])

    # Normalise weights
    total = w_mom + w_si + w_ey + w_gp or 1.0
    w_mom /= total; w_si /= total; w_ey /= total; w_gp /= total

    # Fetch price data
    df = yf.download(ticker, start=start_date, auto_adjust=True, progress=False)
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df.index = pd.to_datetime(df.index)
    df = df[["Open", "High", "Low", "Close", "Volume"]].dropna()

    # Fetch fundamentals
    stk  = yf.Ticker(ticker)
    info = stk.info
    fund = {}
    try:
        inc  = stk.income_stmt
        bs   = stk.balance_sheet
        ni   = float(inc.loc["Net Income"].iloc[0])
        sh   = float(info.get("sharesOutstanding", 1))
        pr   = float(info.get("currentPrice", info.get("regularMarketPrice", 1)))
        eps  = ni / sh
        fund["earnings_yield"]    = eps / pr
        fund["trailing_eps"]      = eps
        fund["current_price"]     = pr
        rev  = float(inc.loc["Total Revenue"].iloc[0])
        cogs = float(inc.loc["Cost Of Revenue"].iloc[0])
        ta   = float(bs.loc["Total Assets"].iloc[0])
        fund["gross_profitability"] = (rev - cogs) / ta
        fund["gross_margin_pct"]    = (rev - cogs) / rev * 100
    except Exception:
        fund["earnings_yield"]      = None
        fund["gross_profitability"] = None
        fund["current_price"]       = float(info.get("currentPrice", info.get("regularMarketPrice", 0)))

    fund["short_ratio"]     = info.get("shortRatio")
    fund["short_pct_float"] = info.get("shortPercentOfFloat")
    fund["shares_short"]    = info.get("sharesShort")
    fund["company_name"]    = info.get("longName", ticker)
    fund["sector"]          = info.get("sector", "N/A")
    fund["market_cap"]      = info.get("marketCap")
    fund["beta"]            = info.get("beta")
    fund["52w_high"]        = info.get("fiftyTwoWeekHigh")
    fund["52w_low"]         = info.get("fiftyTwoWeekLow")

    # Compute signals
    signals, monthly = compute_signals(df, mom_lb, mom_skip, ma_window)
    monthly = build_composite(monthly, fund, (w_mom, w_si, w_ey, w_gp))
    long_entries, exits = entry_signals(monthly, threshold)

    # IC
    ic_roll = rolling_ic(monthly["f1_mom_z"], monthly["fwd_ret_1m"], min(ic_window, len(monthly) - 1))
    ic_full, ic_pval = spearman_ic(monthly["f1_mom_z"], monthly["fwd_ret_1m"])
    icir_val = float(ic_roll.mean() / (ic_roll.std() + 1e-8)) if len(ic_roll) > 2 else None

    # Current values
    price_now   = float(df["Close"].iloc[-1])
    prev_price  = float(df["Close"].iloc[-2]) if len(df) > 1 else price_now
    day_chg     = (price_now / prev_price - 1) * 100
    comp_s      = monthly["composite"].dropna()
    comp_now    = float(comp_s.iloc[-1]) if not comp_s.empty else 0.0
    regime_now  = int(signals["regime"].iloc[-1])
    mom_s       = monthly["mom_raw"].dropna()
    mom_now     = float(mom_s.iloc[-1]) if not mom_s.empty else 0.0

    # Build price data list (daily)
    price_data = [
        {
            "date":   str(idx.date()),
            "open":   safe(row["Open"]),
            "high":   safe(row["High"]),
            "low":    safe(row["Low"]),
            "close":  safe(row["Close"]),
            "volume": safe(row["Volume"]),
        }
        for idx, row in df.iterrows()
    ]

    # Build monthly data list
    monthly_data = []
    for idx, row in monthly.iterrows():
        monthly_data.append({
            "date":       str(idx.date()),
            "close":      safe(row.get("Close")),
            "regime":     safe(row.get("regime")),
            "mom_raw":    safe(row.get("mom_raw")),
            "mom_z":      safe(row.get("mom_z")),
            "composite":  safe(row.get("composite")),
            "f1_mom_z":   safe(row.get("f1_mom_z")),
            "f3_ey_z":    safe(row.get("f3_ey_z")),
            "f4_gp_z":    safe(row.get("f4_gp_z")),
            "f5_si_z":    safe(row.get("f5_si_z")),
            "fwd_ret_1m": safe(row.get("fwd_ret_1m")),
        })

    response = {
        "price_data":    price_data,
        "monthly_data":  monthly_data,
        "fundamentals": {
            "company_name":        fund.get("company_name", ticker),
            "sector":              fund.get("sector", "N/A"),
            "market_cap":          safe(fund.get("market_cap")),
            "beta":                safe(fund.get("beta")),
            "current_price":       safe(fund.get("current_price", price_now)),
            "trailing_eps":        safe(fund.get("trailing_eps")),
            "earnings_yield":      safe(fund.get("earnings_yield")),
            "gross_profitability": safe(fund.get("gross_profitability")),
            "gross_margin_pct":    safe(fund.get("gross_margin_pct")),
            "short_ratio":         safe(fund.get("short_ratio")),
            "short_pct_float":     safe(fund.get("short_pct_float")),
            "shares_short":        safe(fund.get("shares_short")),
            "week52_high":         safe(fund.get("52w_high")),
            "week52_low":          safe(fund.get("52w_low")),
        },
        "composite_now":  comp_now,
        "regime_now":     regime_now,
        "mom_now":        mom_now,
        "day_change_pct": day_chg,
        "ic_full":        ic_full,
        "ic_pval":        ic_pval,
        "icir":           safe(icir_val),
        "long_entries":   [str(d.date()) for d in long_entries],
        "exits":          [str(d.date()) for d in exits],
    }

    print(json.dumps(response))


if __name__ == "__main__":
    main()
