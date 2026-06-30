#!/usr/bin/env python3
"""
KMY Capital Calendar Engine — International
Fetches earnings dates from Yahoo Finance for all supported countries.
Reads JSON request from stdin, writes results to stdout.
"""
import sys
import json
import warnings
import calendar
warnings.filterwarnings("ignore")

import yfinance as yf
from datetime import datetime, date, timezone

def to_utc_str(dt):
    """Convert any date/datetime to UTC ISO string."""
    if dt is None:
        return None
    if hasattr(dt, 'tzinfo') and dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if hasattr(dt, 'date'):
        return dt.strftime("%Y-%m-%dT00:00:00Z")
    if isinstance(dt, date):
        return dt.strftime("%Y-%m-%dT00:00:00Z")
    return str(dt)

# Country config: code -> (suffix, currency, release_time_utc)
COUNTRY_CONFIG = {
    'US': ('',     'USD', '21:30'),  # 08:30 ET = 13:30 UTC (EST) / 21:30 UTC (after close)
    'CN': ('.SS',  'CNY', '01:30'),
    'DE': ('.DE',  'EUR', '07:00'),
    'JP': ('.T',   'JPY', '00:00'),
    'GB': ('.L',   'GBP', '07:00'),
    'IN': ('.NS',  'INR', '11:00'),
    'FR': ('.PA',  'EUR', '07:00'),
    'IT': ('.MI',  'EUR', '07:00'),
    'BR': ('.SA',  'BRL', '21:00'),
    'CA': ('.TO',  'CAD', '21:30'),
    'AU': ('.AX',  'AUD', '23:00'),
    'MX': ('.MX',  'MXN', '15:00'),
    'ES': ('.MC',  'EUR', '07:00'),
    'KR': ('.KS',  'KRW', '00:00'),
    'ID': ('.JK',  'IDR', '04:00'),
    'NL': ('.AS',  'EUR', '07:00'),
    'SA': ('.SR',  'SAR', '10:00'),
    'CH': ('.SW',  'CHF', '07:00'),
    'TW': ('.TW',  'TWD', '05:30'),
    'IE': ('.IR',  'EUR', '07:00'),
    'BE': ('.BR',  'EUR', '07:00'),
    'SE': ('.ST',  'SEK', '07:00'),
    'IL': ('.TA',  'ILS', '07:00'),
    'SG': ('.SI',  'SGD', '10:00'),
    'AT': ('.VI',  'EUR', '07:00'),
    'AE': ('.AD',  'AED', '10:00'),
    'NO': ('.OL',  'NOK', '07:00'),
    'TH': ('.BK',  'THB', '04:00'),
    'MY': ('.KL',  'MYR', '09:00'),
    'PH': ('.PS',  'PHP', '03:00'),
    'DK': ('.CO',  'DKK', '07:00'),
    'ZA': ('.JO',  'ZAR', '08:00'),
    'HK': ('.HK',  'HKD', '04:00'),
    'TR': ('.IS',  'TRY', '07:00'),
    'AR': ('.BA',  'ARS', '15:00'),
}

# Top tickers per country (Yahoo Finance verified)
COUNTRY_TICKERS = {
    'US': [
        "AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","JPM","JNJ","V",
        "UNH","XOM","PG","MA","AVGO","HD","CVX","MRK","ABBV","PEP",
        "KO","COST","WMT","MCD","TMO","CSCO","ADBE","AMD","TXN","QCOM",
        "LOW","INTU","UNP","AMGN","GS","SPGI","CAT","BKNG","AXP","DE",
        "ADI","SBUX","REGN","MO","ISRG","GILD","BLK","SYK","ADP","NOC",
        "NKE","ORCL","CRM","NFLX","FDX","LULU","COST","WFC","BAC","C",
    ],
    'CN': ["600519.SS","601398.SS","601939.SS","600036.SS","601857.SS","600276.SS","601318.SS","600900.SS"],
    'DE': ["SAP.DE","SIE.DE","ALV.DE","BMW.DE","MRK.DE","BAS.DE","DTE.DE","RWE.DE","VOW3.DE","DBK.DE","LIN.DE","ADS.DE"],
    'JP': ["7203.T","9984.T","8306.T","7974.T","6758.T","9432.T","6861.T","4519.T","8035.T","6501.T","7267.T"],
    'GB': ["AZN.L","SHEL.L","HSBA.L","GSK.L","BP.L","RIO.L","BATS.L","ULVR.L","DGE.L","BARC.L","VOD.L","LLOY.L"],
    'IN': ["RELIANCE.NS","TCS.NS","HDFCBANK.NS","INFY.NS","ICICIBANK.NS","HINDUNILVR.NS","ITC.NS","KOTAKBANK.NS","LT.NS","AXISBANK.NS"],
    'FR': ["MC.PA","TTE.PA","SAN.PA","AIR.PA","BNP.PA","OR.PA","SU.PA","RI.PA","CAP.PA","DG.PA"],
    'IT': ["ENI.MI","ENEL.MI","ISP.MI","UCG.MI","STM.MI","TIT.MI","G.MI","PRY.MI"],
    'BR': ["VALE3.SA","PETR4.SA","ITUB4.SA","BBDC4.SA","ABEV3.SA","WEGE3.SA","RENT3.SA","BBAS3.SA"],
    'CA': ["SHOP.TO","RY.TO","TD.TO","ENB.TO","CNQ.TO","BNS.TO","BMO.TO","SU.TO","MFC.TO","TRP.TO"],
    'AU': ["BHP.AX","CBA.AX","CSL.AX","NAB.AX","WBC.AX","ANZ.AX","WES.AX","MQG.AX","TLS.AX","RIO.AX"],
    'KR': ["005930.KS","000660.KS","051910.KS","035420.KS","005380.KS","068270.KS","006400.KS","035720.KS"],
    'TW': ["2330.TW","2317.TW","2454.TW","2412.TW","2882.TW","1301.TW","2308.TW","3008.TW"],
    'HK': ["0700.HK","0939.HK","1398.HK","3690.HK","9988.HK","2318.HK","0005.HK","1299.HK","0941.HK"],
    'SG': ["D05.SI","O39.SI","U11.SI","Z74.SI","C6L.SI","Y92.SI","V03.SI"],
    'CH': ["NESN.SW","ROG.SW","NOVN.SW","UBSG.SW","ABBN.SW","ZURN.SW","CSGN.SW"],
    'NL': ["ASML.AS","RDSA.AS","INGA.AS","PHIA.AS","HEIA.AS","WKL.AS","NN.AS"],
    'SE': ["ERIC-B.ST","VOLV-B.ST","SEB-A.ST","SWED-A.ST","HM-B.ST","ATCO-A.ST","AZN.ST"],
    'DE': ["SAP.DE","SIE.DE","ALV.DE","BMW.DE","MRK.DE","BAS.DE","DTE.DE","RWE.DE","VOW3.DE","DBK.DE"],
    'ES': ["SAN.MC","BBVA.MC","ITX.MC","REP.MC","TEF.MC","IBE.MC","CLNX.MC"],
    'NO': ["EQNR.OL","DNB.OL","MOWI.OL","TEL.OL","ORK.OL","YAR.OL"],
    'DK': ["NOVO-B.CO","MAERSK-B.CO","DSV.CO","NZYM-B.CO","RBREW.CO","CARL-B.CO"],
    'IL': ["NICE.TA","CHECK.TA","TEVA.TA","ICL.TA","BEZQ.TA"],
    'ZA': ["AGL.JO","SOL.JO","FSR.JO","NPN.JO","MTN.JO","SBK.JO","BID.JO"],
    'MY': ["MAYBANK.KL","PBBANK.KL","CIMB.KL","TENAGA.KL","PCHEM.KL","AXIATA.KL"],
    'TH': ["PTT.BK","ADVANC.BK","AOT.BK","GULF.BK","SCC.BK","KBANK.BK"],
    'ID': ["BBCA.JK","BBRI.JK","BMRI.JK","TLKM.JK","ASII.JK","HMSP.JK"],
    'SA': ["2222.SR","1180.SR","2010.SR","1211.SR","2350.SR"],
    'AE': ["FAB.AD","ENBD.AD","DIB.AD","ALDAR.AD"],
    'TR': ["AKBNK.IS","GARAN.IS","THYAO.IS","KCHOL.IS","EREGL.IS"],
    'AR': ["YPF.BA","GGAL.BA","BMA.BA","PAMP.BA"],
    'MX': ["AMXL.MX","WALMEX.MX","FEMSA.MX","GFNORTEO.MX","GMEXICOB.MX"],
    'PH': ["SM.PS","BDO.PS","ALI.PS","JFC.PS","AC.PS"],
    'AT': ["VIG.VI","OMV.VI","RBI.VI","BAWAG.VI"],
    'IE': ["CRH.IR","AIBG.IR","BIRG.IR","DPH.IR"],
    'BE': ["UCB.BR","AB.BR","ACKB.BR","COLR.BR"],
    'IN': ["RELIANCE.NS","TCS.NS","HDFCBANK.NS","INFY.NS","ICICIBANK.NS","HINDUNILVR.NS"],
}

HIGH_IMPACT_US = {"AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","JPM","AVGO","AMD"}

def main():
    raw = sys.stdin.read().strip()
    req = json.loads(raw)
    year  = int(req["year"])
    month = int(req["month"])
    # Optional: filter by country codes, empty = all
    country_filter = req.get("countries", [])

    last_day = calendar.monthrange(year, month)[1]
    start = f"{year}-{month:02d}-01"
    end   = f"{year}-{month:02d}-{last_day:02d}"

    events = []
    countries_to_fetch = country_filter if country_filter else list(COUNTRY_TICKERS.keys())

    for country_code in countries_to_fetch:
        tickers = COUNTRY_TICKERS.get(country_code, [])
        suffix, currency, release_utc = COUNTRY_CONFIG.get(country_code, ('', 'USD', '21:30'))

        for ticker in tickers:
            try:
                stk = yf.Ticker(ticker)
                cal = stk.calendar
                if cal is None:
                    continue

                earnings_date = None
                if hasattr(cal, 'items'):
                    ed = cal.get("Earnings Date")
                    if ed is not None:
                        if hasattr(ed, '__iter__') and not isinstance(ed, str):
                            ed = list(ed)
                            if ed:
                                earnings_date = ed[0]
                        else:
                            earnings_date = ed

                if earnings_date is None:
                    continue

                if hasattr(earnings_date, 'date'):
                    earnings_date = earnings_date.date()
                elif isinstance(earnings_date, str):
                    earnings_date = datetime.strptime(earnings_date[:10], "%Y-%m-%d").date()

                date_str = earnings_date.strftime("%Y-%m-%d")
                if not (date_str >= start and date_str <= end):
                    continue

                info = stk.info
                eps_est = None
                rev_est = None
                try:
                    eps_est = str(round(float(info.get("forwardEps") or 0), 2)) if info.get("forwardEps") else None
                    rev_est = str(int(info.get("revenueEstimate") or 0)) if info.get("revenueEstimate") else None
                except:
                    pass

                announced = earnings_date < date.today()
                base_ticker = ticker.split('.')[0]
                impact = "high" if base_ticker in HIGH_IMPACT_US else "med"

                # Build UTC time string
                utc_time_str = f"{date_str}T{release_utc}:00Z"

                # Timing label
                if release_utc >= "20:00" or release_utc < "08:00":
                    time_label = f"After Close ({release_utc} UTC)"
                elif release_utc < "12:00":
                    time_label = f"Pre-Market ({release_utc} UTC)"
                else:
                    time_label = f"During Session ({release_utc} UTC)"

                events.append({
                    "id":           f"e_{ticker}_{date_str}",
                    "date":         date_str,
                    "time":         time_label,
                    "time_utc":     utc_time_str,
                    "type":         "earnings",
                    "impact":       impact,
                    "title":        f"{ticker} Earnings",
                    "ticker":       ticker,
                    "name":         info.get("longName", ticker),
                    "sector":       info.get("sector", "N/A"),
                    "country":      country_code,
                    "currency":     currency,
                    "eps_est":      eps_est,
                    "eps_prev":     None,
                    "rev_est":      rev_est,
                    "announced":    announced,
                    "eps_actual":   None,
                    "rev_actual":   None,
                    "beat":         None,
                    "filing_url":   f"https://finance.yahoo.com/quote/{ticker}/financials",
                    "stream_url":   None,
                    "category":     None,
                    "desc":         None,
                    "prev":         None,
                    "est":          eps_est,
                    "actual":       None
                })
            except Exception:
                continue

    print(json.dumps(events))

if __name__ == "__main__":
    main()
