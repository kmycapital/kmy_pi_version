# Terminal fix + perpetual calendar (2026-12-20)

## 1. Terminal "can't open file '/opt/kmy/kmy-platform/backend/quant/engine.py'"

**Cause.** `PythonBridgeService` read the script paths from `appsettings.json`
(`Python:ScriptPath`, `Python:CalendarScriptPath`) and, when those keys were missing,
fell back to a hardcoded `/opt/kmy/kmy-platform/...` path left over from an older server
layout. `appsettings.json` is gitignored, so after the move to `/home/rasp/kmy` it was
either missing those keys or still pointed at `/opt`. The error text also said
"Calendar engine failed" for every script, which made it look like a calendar problem.

**Fix.**
- New `Services/AppPaths.cs`: paths default to the repo layout
  (`backend/KMY.Api/../quant/engine.py`), worked out from the API's working directory.
  A configured path is still used if it exists; if it points to a missing file the API
  logs a warning and uses the repo path instead of failing.
- Python defaults to the venv at `backend/KMY.Api/myenv/bin/python` when it exists
  (then `python3` from PATH), so yfinance is found without extra config.
- Errors now name the real script (`engine failed: ...`), and stdout/stderr are read
  together so a noisy script can't hang the request.

## 2. Calendar stopped at the end of 2026

**Causes.**
- Central bank dates were one hardcoded list ending in 2026 (most banks ran out in
  the first half of 2026; FOMC in Dec 2026).
- Earnings came from `calendar_cache.json`, written by `calendar_prefetch.py`, which
  wasn't in the code. Its default path was also `/opt/kmy/quant/...`.
- FRED only returns figures already released, so future months have none (expected).

**Fix.**
- New `Services/CentralBankSchedule.cs`: confirmed dates from the banks' published
  calendars (FOMC, ECB, BoE, BoJ, RBA, BoC, SNB, Riksbank, Norges Bank) through
  2027/2028, plus a projection for anything not yet published. Projected meetings keep
  the bank's usual weekday and spacing and are marked "Estimated date" in the details.
  Nothing needs editing for the calendar to keep working; add new confirmed years when
  banks publish them for exact dates.
- Rolling window: the API serves only the current month ± 2 (`Calendar:WindowMonths`,
  default 2). `GET /api/calendar/window` returns the range; other months get a 400. The
  calendar page disables ‹ › at the window edges. The window moves forward on its own.
- New `backend/quant/calendar_prefetch.py`: asks each ticker once for its next
  earnings date, keeps only the window's months in `calendar_cache.json`, and keeps
  recent past earnings. Run daily by `deploy/kmy-calendar-prefetch.timer`.
- `calendar_engine.py` refactored so the prefetch reuses its per-ticker code.
