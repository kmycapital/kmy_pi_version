#!/usr/bin/env python3
"""
KMY Capital — calendar earnings prefetch.

Builds calendar_cache.json, which the API reads for earnings events
(Calendar:CacheFilePath, default: this folder/calendar_cache.json).

To save compute it only keeps a rolling window: the current month plus/minus
WINDOW_MONTHS (default 2). Months that fall out of the window are dropped and new
months are added as time moves on, so the calendar never "ends".

Each ticker is asked once for its next earnings date. Events already in the cache
for months still inside the window are kept (so earnings that have just happened
stay visible); a ticker whose upcoming date moved is updated.

Run daily (deploy/kmy-calendar-prefetch.timer), or by hand:
    myenv/bin/python backend/quant/calendar_prefetch.py [--window 2] [--out PATH]
"""
import argparse
import json
import os
import sys
import tempfile
import time
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from calendar_engine import COUNTRY_TICKERS, fetch_next_earnings  # noqa: E402


def month_key(y, m):
    return f"{y}-{m:02d}"


def window_months(today, n):
    keys = []
    for off in range(-n, n + 1):
        idx = today.year * 12 + (today.month - 1) + off
        keys.append(month_key(idx // 12, idx % 12 + 1))
    return keys


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--window", type=int, default=int(os.environ.get("CALENDAR_WINDOW_MONTHS", 2)))
    ap.add_argument("--out", default=os.environ.get("CALENDAR_CACHE_FILE", os.path.join(HERE, "calendar_cache.json")))
    ap.add_argument("--delay", type=float, default=0.3, help="seconds between tickers (be gentle with Yahoo)")
    args = ap.parse_args()

    today = date.today()
    months = window_months(today, args.window)
    today_str = today.isoformat()

    # Load existing cache, keep only months still in the window.
    cache = {}
    if os.path.exists(args.out):
        try:
            with open(args.out) as f:
                old = json.load(f)
            cache = {k: v for k, v in old.items() if k in months and isinstance(v, list)}
        except Exception as e:
            print(f"warning: could not read existing cache ({e}); starting fresh", file=sys.stderr)
    for k in months:
        cache.setdefault(k, [])

    # Deduplicate tickers (some countries list the same ticker twice).
    seen = set()
    jobs = []
    for country, tickers in COUNTRY_TICKERS.items():
        for t in tickers:
            if t not in seen:
                seen.add(t)
                jobs.append((t, country))

    found = failed = 0
    for ticker, country in jobs:
        try:
            ev = fetch_next_earnings(ticker, country)
        except Exception:
            failed += 1
            ev = None
        if ev:
            mk = ev["date"][:7]
            # Drop this ticker's stale upcoming entries (date moved), keep past ones.
            for k in months:
                cache[k] = [e for e in cache[k]
                            if not (e.get("ticker") == ticker and e.get("date", "") >= today_str and e["id"] != ev["id"])]
            if mk in cache:
                cache[mk] = [e for e in cache[mk] if e["id"] != ev["id"]] + [ev]
                found += 1
        time.sleep(args.delay)

    for k in months:
        cache[k].sort(key=lambda e: (e.get("date", ""), e.get("ticker", "")))

    # Atomic write so the API never reads a half-written file.
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(args.out)), suffix=".tmp")
    with os.fdopen(fd, "w") as f:
        json.dump(cache, f)
    os.replace(tmp, args.out)
    os.chmod(args.out, 0o644)

    total = sum(len(v) for v in cache.values())
    print(f"calendar_prefetch: window {months[0]}..{months[-1]}, {len(jobs)} tickers, "
          f"{found} in window this run, {failed} failed, {total} events cached -> {args.out}")


if __name__ == "__main__":
    main()
