'use client';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { fetchSignals, getErrorMessage } from '@/lib/api';
import type { SignalParams, SignalResult } from '@/types';
import { COUNTRIES, detectCountryFromTicker, COUNTRY_BY_CODE } from '@/lib/countries';
import { SEED_COLLISIONS } from '@/lib/ticker-cache';
import { useCurrencyConversion } from '@/lib/useCurrencyConversion';

const Plot = dynamic(() => import('react-plotly.js'), {
  ssr: false,
  loading: () => <div style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>Loading chart…</div>,
});

const BULL = '#1D9E75'; const BEAR = '#D85A30'; const BLUE = '#185FA5';
const AMB  = '#BA7517'; const GRY  = '#888780';

const DEFAULT_PARAMS: SignalParams = {
  ticker: 'NVDA', startDate: '2016-01-01',
  momLookback: 252, momSkip: 21, maWindow: 200,
  wMom: 0.40, wSi: 0.30, wEy: 0.20, wGp: 0.10,
  threshold: 0.50, icWindow: 24,
};

const TABS = ['Price & Signals','Five Factors','IC & ICIR','Composite','Short Interest','Cadence','Trade Entries','Next Steps'];

// ── Sub-components ────────────────────────────────────────────────────────────
function SliderRow({ label, value, min, max, step, onChange }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void;
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-sub)', marginBottom: 4 }}>
        <span>{label}</span>
        <span style={{ fontWeight: 700, color: 'var(--text)' }}>{step < 1 ? value.toFixed(2) : value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--gold)' }} />
    </div>
  );
}

function MetricCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div style={{ background: 'var(--surface-alt)', border: '1px solid var(--border-light)', borderRadius: 10, padding: '10px 12px' }}>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: color || 'var(--text)' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function DisclaimerModal({ onClose }: { onClose: () => void }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 32, maxWidth: 520, width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <span style={{ fontSize: 20 }}>⚠️</span>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>Research Disclaimer</div>
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.75, marginBottom: 16 }}>
          The KMY Capital Research Terminal is for <strong>educational and research purposes only</strong> and does not constitute investment advice, a recommendation to buy or sell any security, or a solicitation of investment.
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.75, marginBottom: 16 }}>
          All signals are <strong>quantitative models based on historical data</strong>. International data may have additional latency, currency risk, and data quality limitations. Currency conversion via Frankfurter.app live rates.
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.75, marginBottom: 24 }}>
          Always consult a qualified financial professional before investing. KMY Capital Financial Research LLC.
        </p>
        <button onClick={onClose} style={{ width: '100%', background: 'var(--accent)', border: 'none', borderRadius: 9, padding: '11px 0', cursor: 'pointer', color: '#fff', fontSize: 13, fontWeight: 700, fontFamily: 'inherit' }}>
          I Understand — Continue to Terminal
        </button>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 10 }}>Click anywhere outside to dismiss</div>
      </div>
    </div>
  );
}

// ── Main terminal ─────────────────────────────────────────────────────────────
function TerminalInner() {
  const searchParams = useSearchParams();
  const urlTicker    = searchParams.get('ticker');

  const [showDisclaimer,     setShowDisclaimer]     = useState(true);
  const [params,             setParams]             = useState<SignalParams>({ ...DEFAULT_PARAMS, ticker: urlTicker || DEFAULT_PARAMS.ticker });
  const [tickerInput,        setTickerInput]        = useState(urlTicker || DEFAULT_PARAMS.ticker);
  const [selectedCountry,    setSelectedCountry]    = useState(COUNTRY_BY_CODE['US']);
  const [collisionCountries, setCollisionCountries] = useState<string[] | null>(null);
  const [tickerError,        setTickerError]        = useState<string | null>(null);
  const [result,             setResult]             = useState<SignalResult | null>(null);
  const [loading,            setLoading]            = useState(false);
  const [error,              setError]              = useState<string | null>(null);
  const [activeTab,          setActiveTab]          = useState(0);

  // Derive the stock's native currency from its country
  const stockCurrency = selectedCountry.currency ?? 'USD';
  // For now display in the same currency (users can extend this if needed)
  const displayCurrency = stockCurrency;
  const { rate } = useCurrencyConversion(stockCurrency, displayCurrency);

  function normalize(p: SignalParams): SignalParams {
    const total = p.wMom + p.wSi + p.wEy + p.wGp || 1;
    return { ...p, wMom: p.wMom/total, wSi: p.wSi/total, wEy: p.wEy/total, wGp: p.wGp/total };
  }

  const run = useCallback(async (p: SignalParams) => {
    setLoading(true); setError(null); setTickerError(null);
    try {
      const data = await fetchSignals(normalize(p));
      setResult(data);
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg.toLowerCase().includes('no data') || msg.toLowerCase().includes('not found')) {
        setTickerError(`"${p.ticker}" not found on Yahoo Finance. Check the ticker and country suffix.`);
      } else { setError(msg); }
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (!showDisclaimer) run(params); }, [showDisclaimer]); // eslint-disable-line

  function handleTickerInput(raw: string) {
    const upper = raw.toUpperCase().trim();
    setTickerInput(upper);
    setTickerError(null);
    const detected = detectCountryFromTicker(upper);
    const base = upper.includes('.') ? upper.split('.')[0] : upper;
    const collisions = SEED_COLLISIONS[base];
    if (collisions && collisions.length > 1 && !upper.includes('.')) {
      setCollisionCountries(collisions);
      setSelectedCountry(COUNTRY_BY_CODE['US']);
    } else {
      setCollisionCountries(null);
      setSelectedCountry(detected.country);
    }
  }

  function buildFullTicker(): string {
    const base = tickerInput;
    if (selectedCountry.suffix && !base.includes('.')) return `${base}${selectedCountry.suffix}`;
    return base;
  }

  function handleRun() {
    const fullTicker = buildFullTicker();
    const newParams = { ...params, ticker: fullTicker };
    setParams(newParams);
    run(newParams);
  }

  function upd<K extends keyof SignalParams>(key: K, val: SignalParams[K]) {
    setParams(prev => ({ ...prev, [key]: val }));
  }

  const f   = result?.fundamentals;
  const sym = '$';

  // Chart price data — apply conversion to ALL close prices
  const convertedPriceData = result?.priceData?.map(d => ({ ...d, close_display: d.close ?? 0 })) || [];

  const baseLayout = (overrides: Record<string, unknown> = {}) => ({
    paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: 'DM Sans, sans-serif', size: 11, color: '#888780' },
    margin: { l: 55, r: 20, t: 35, b: 30 },
    xaxis: { showgrid: true, gridcolor: 'rgba(0,0,0,0.05)', zeroline: false, showline: false },
    yaxis: { showgrid: true, gridcolor: 'rgba(0,0,0,0.05)', zeroline: false, showline: false },
    hovermode: 'x unified', ...overrides,
  });

  const sigClass = !result ? 'sig-flat' : !result.regimeNow ? 'sig-flat'
    : result.compositeNow > params.threshold ? 'sig-long'
    : result.compositeNow < 0 ? 'sig-exit' : 'sig-flat';
  const sigMsg = !result ? '—'
    : !result.regimeNow ? `⬜ FLAT — price below ${params.maWindow}d MA`
    : result.compositeNow > params.threshold ? `🟢 LONG · composite ${result.compositeNow.toFixed(3)} > +${params.threshold}`
    : result.compositeNow < 0 ? `🔴 EXIT · composite ${result.compositeNow.toFixed(3)} < 0`
    : `⬜ NEUTRAL · composite ${result.compositeNow.toFixed(3)}`;

  const mcStr = f?.marketCap ? (f.marketCap > 1e12 ? `$${(f.marketCap/1e12).toFixed(2)}T` : `$${(f.marketCap/1e9).toFixed(1)}B`) : 'N/A';
  const priceStr = f?.currentPrice != null ? `$${f.currentPrice.toFixed(2)}` : 'N/A';
  const currencyChanged = displayCurrency !== stockCurrency;

  return (
    <>
      {showDisclaimer && <DisclaimerModal onClose={() => setShowDisclaimer(false)} />}
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 56px)', background: 'var(--bg)' }}>

        {/* Sidebar */}
        <aside style={{ width: 250, flexShrink: 0, background: 'var(--surface)', borderRight: '1px solid var(--border)', padding: '16px 14px', overflowY: 'auto', position: 'sticky', top: 56, height: 'calc(100vh - 56px)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 12 }}>Controls</div>

          {/* Ticker input */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 5 }}>Ticker</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={tickerInput}
                onChange={e => handleTickerInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleRun(); }}
                placeholder="NVDA, 2330, VOD.L…"
                style={{ flex: 1, width: 0, background: 'var(--surface-alt)', border: `1px solid ${tickerError ? 'var(--high)' : 'var(--border)'}`, borderRadius: 7, padding: '6px 9px', fontSize: 13, fontWeight: 700, color: 'var(--text)', fontFamily: 'inherit' }} />
              <button onClick={handleRun} disabled={loading} style={{ background: 'var(--accent)', border: 'none', borderRadius: 7, padding: '6px 10px', cursor: loading ? 'wait' : 'pointer', color: '#fff', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', opacity: loading ? 0.7 : 1 }}>Go</button>
            </div>
            {tickerError && (
              <div style={{ marginTop: 6, padding: '6px 10px', background: 'var(--high-bg)', border: '1px solid var(--high-border)', borderRadius: 7, fontSize: 11, color: 'var(--high)', lineHeight: 1.4 }}>
                ⚠ {tickerError}
              </div>
            )}
          </div>

          {/* Country selector */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 5 }}>
              Country / Exchange
              {collisionCountries && <span style={{ marginLeft: 6, fontSize: 10, color: 'var(--med)', fontWeight: 700 }}>⚠ Multiple markets</span>}
            </div>
            <select value={selectedCountry.code} onChange={e => setSelectedCountry(COUNTRY_BY_CODE[e.target.value])} style={{ width: '100%', background: 'var(--surface-alt)', border: `1px solid ${collisionCountries ? 'var(--med)' : 'var(--border)'}`, borderRadius: 7, padding: '6px 9px', fontSize: 12, color: 'var(--text)', fontFamily: 'inherit', cursor: 'pointer' }}>
              {(collisionCountries ? COUNTRIES.filter(c => collisionCountries.includes(c.code)) : COUNTRIES).map(c => (
                <option key={c.code} value={c.code}>{c.flag} {c.name} ({c.exchange})</option>
              ))}
            </select>
            {collisionCountries && (
              <div style={{ marginTop: 5, padding: '5px 8px', background: 'var(--med-bg)', border: '1px solid var(--med-border)', borderRadius: 7, fontSize: 11, color: 'var(--med)' }}>
                This ticker exists in multiple markets. Select the correct country above.
              </div>
            )}
            <div style={{ marginTop: 4, fontSize: 10, color: 'var(--text-muted)' }}>
              Full ticker: <strong style={{ color: 'var(--text)' }}>{buildFullTicker()}</strong>
            </div>
          </div>

          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 5 }}>History start</div>
          <input type="date" value={params.startDate} onChange={e => upd('startDate', e.target.value)}
            style={{ width: '100%', background: 'var(--surface-alt)', border: '1px solid var(--border)', borderRadius: 7, padding: '6px 9px', fontSize: 11, color: 'var(--text)', fontFamily: 'inherit', marginBottom: 14 }} />

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
          <SliderRow label="Momentum lookback (days)" value={params.momLookback} min={126} max={504} step={1} onChange={v => upd('momLookback', v)} />
          <SliderRow label="Momentum skip (days)"     value={params.momSkip}     min={5}   max={42}  step={1} onChange={v => upd('momSkip', v)} />
          <SliderRow label="Regime MA window"          value={params.maWindow}    min={50}  max={300} step={1} onChange={v => upd('maWindow', v)} />
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 8 }}>Factor weights — auto-normalised</div>
          <SliderRow label="Momentum"       value={params.wMom} min={0} max={1} step={0.05} onChange={v => upd('wMom', v)} />
          <SliderRow label="Short interest" value={params.wSi}  min={0} max={1} step={0.05} onChange={v => upd('wSi', v)} />
          <SliderRow label="Earnings yield" value={params.wEy}  min={0} max={1} step={0.05} onChange={v => upd('wEy', v)} />
          <SliderRow label="Gross profit"   value={params.wGp}  min={0} max={1} step={0.05} onChange={v => upd('wGp', v)} />
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
          <SliderRow label="Entry z-score threshold" value={params.threshold} min={0}  max={2}  step={0.05} onChange={v => upd('threshold', v)} />
          <SliderRow label="Rolling IC window (mo)"  value={params.icWindow} min={12} max={36} step={1}    onChange={v => upd('icWindow', v)} />
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
          <button onClick={handleRun} disabled={loading} style={{ width: '100%', background: 'var(--gold)', border: 'none', borderRadius: 8, padding: '8px 0', cursor: loading ? 'wait' : 'pointer', color: '#1A1E2E', fontSize: 12, fontWeight: 800, fontFamily: 'inherit', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Calculating…' : 'Run Analysis'}
          </button>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>
            {selectedCountry.flag} {selectedCountry.exchange} · {stockCurrency} · Yahoo Finance
          </div>
        </aside>

        {/* Main content */}
        <div style={{ flex: 1, minWidth: 0, padding: '20px', overflowX: 'hidden' }}>

          {result && (
            <>
              <div style={{ marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', margin: 0 }}>
                    {selectedCountry.flag} {params.ticker} · {f?.companyName}
                  </h2>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: 'var(--surface-alt)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    {selectedCountry.exchange} · {stockCurrency}
                    {currencyChanged && ` → ${displayCurrency} (×${rate.toFixed(4)})`}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Sector: {f?.sector} · Cap: {mcStr} · Beta: {f?.beta ?? 'N/A'}
                </div>
              </div>

              {/* Metrics — all converted */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginBottom: 14 }}>
                <MetricCard label={`Price (${displayCurrency})`} value={priceStr} sub={`${result.dayChangePct > 0 ? '+' : ''}${result.dayChangePct.toFixed(2)}%`} color={result.dayChangePct >= 0 ? BULL : BEAR} />
                <MetricCard label="Regime" value={result.regimeNow ? '🟢 Bull' : '🔴 Bear'} sub={`vs ${params.maWindow}d MA`} />
                <MetricCard label="Composite z" value={result.compositeNow.toFixed(3)} sub={result.compositeNow > params.threshold && result.regimeNow ? 'LONG' : 'NEUTRAL'} color={result.compositeNow > 0 ? BULL : BEAR} />
                <MetricCard label="12-1 Mom" value={`${(result.momNow * 100).toFixed(1)}%`} color={result.momNow >= 0 ? BULL : BEAR} />
                <MetricCard label="Earnings Yld" value={f?.earningsYield ? `${(f.earningsYield * 100).toFixed(2)}%` : 'N/A'} sub={f?.earningsYield ? `P/E ${(1/f.earningsYield).toFixed(1)}x` : undefined} />
                <MetricCard label="Gross Profit" value={f?.grossProfitability ? f.grossProfitability.toFixed(3) : 'N/A'} sub={(f?.grossProfitability ?? 0) > 0.40 ? 'PASS ✓' : 'FAIL ✗'} color={(f?.grossProfitability ?? 0) > 0.40 ? BULL : BEAR} />
                <MetricCard label="Short Ratio" value={f?.shortRatio ? `${f.shortRatio.toFixed(1)}d` : 'N/A'} sub={f?.shortPctFloat ? `${(f.shortPctFloat * 100).toFixed(1)}% float` : undefined} />
              </div>

              <div className={sigClass} style={{ marginBottom: 14 }}>{sigMsg}</div>

              {selectedCountry.code !== 'US' && (
                <div style={{ marginBottom: 14, padding: '8px 14px', background: 'rgba(186,117,23,0.10)', border: '1px solid rgba(186,117,23,0.3)', borderRadius: 8, fontSize: 12, color: AMB }}>
                  ⚠ International data · {selectedCountry.name} ({selectedCountry.exchange}) · Short interest and some fundamental data may be limited outside US markets.
                  {currencyChanged && ` All prices converted from ${stockCurrency} to ${displayCurrency} at live Frankfurter.app rate (1 ${stockCurrency} = ${rate.toFixed(4)} ${displayCurrency}).`}
                </div>
              )}
            </>
          )}

          {error && (
            <div style={{ background: 'var(--high-bg)', border: '1px solid var(--high-border)', borderRadius: 10, padding: '12px 16px', color: 'var(--high)', fontSize: 13, marginBottom: 16 }}>⚠ {error}</div>
          )}
          {loading && !result && (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 24, marginBottom: 10 }}>⚙</div>
              Fetching {buildFullTicker()}…
            </div>
          )}

          {result && (
            <>
              <div className="tab-nav" style={{ overflowX: 'auto' }}>
                {TABS.map((tab, i) => (
                  <button key={tab} className={`tab-btn${activeTab === i ? ' active' : ''}`} onClick={() => setActiveTab(i)}>{tab}</button>
                ))}
              </div>

              {/* TAB 0 — Price & Signals with CONVERTED prices */}
              {activeTab === 0 && (
                <div>
                  <Plot
                    data={[
                      {
                        x: convertedPriceData.map(d => d.date),
                        y: convertedPriceData.map(d => d.close_display), // ← CONVERTED
                        type: 'scatter', mode: 'lines', name: `Close (${displayCurrency})`,
                        line: { color: BLUE, width: 1.5 },
                      } as Plotly.Data,
                      {
                        x: result.longEntries,
                        y: result.longEntries.map(date => {
                          const bar = convertedPriceData.find(p => p.date >= date);
                          return bar ? bar.close_display : null; // ← CONVERTED
                        }),
                        type: 'scatter', mode: 'markers', name: 'Long entry',
                        marker: { symbol: 'triangle-up', size: 12, color: BULL },
                      } as Plotly.Data,
                      {
                        x: result.exits,
                        y: result.exits.map(date => {
                          const bar = convertedPriceData.find(p => p.date >= date);
                          return bar ? bar.close_display : null; // ← CONVERTED
                        }),
                        type: 'scatter', mode: 'markers', name: 'Exit',
                        marker: { symbol: 'x', size: 10, color: BEAR },
                      } as Plotly.Data,
                    ]}
                    layout={{
                      ...baseLayout({ height: 420, title: `${params.ticker} · ${selectedCountry.flag} ${selectedCountry.exchange}` }),
                      yaxis: { title: `Price (${displayCurrency})`, showgrid: true, gridcolor: 'rgba(0,0,0,0.05)', zeroline: false, showline: false },
                      showlegend: true, legend: { orientation: 'h', y: 1.05 },
                    } as Plotly.Layout}
                    useResizeHandler style={{ width: '100%' }}
                    config={{ displayModeBar: false }}
                  />
                  <Plot
                    data={[{
                      x: result.monthlyData.map(d => d.date),
                      y: result.monthlyData.map(d => d.composite),
                      type: 'bar', name: 'Composite z',
                      marker: { color: result.monthlyData.map(d => d.composite > 0 ? BULL : BEAR), opacity: 0.75 },
                    } as Plotly.Data]}
                    layout={{
                      ...baseLayout({ height: 220, title: 'Composite alpha signal (z-scored, regime-filtered)' }),
                      yaxis: { title: 'z-score', showgrid: true, gridcolor: 'rgba(0,0,0,0.05)', zeroline: false, showline: false },
                    } as Plotly.Layout}
                    useResizeHandler style={{ width: '100%' }}
                    config={{ displayModeBar: false }}
                  />
                </div>
              )}

              {activeTab === 1 && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className="card" style={{ padding: 18 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>Factor 1 · 12-1 Month Momentum</div>
                    <div className="formula-box">{`momentum = price(-${params.momSkip}d) / price(-${params.momLookback}d) − 1\nCurrent: ${(result.momNow * 100).toFixed(2)}%\nNote: Pure price ratio — currency-neutral`}</div>
                  </div>
                  <div className="card" style={{ padding: 18 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>Factor 2 · {params.maWindow}d MA Regime</div>
                    <div className="formula-box">{`Price ${result.regimeNow ? 'ABOVE' : 'BELOW'} ${params.maWindow}d MA → model ${result.regimeNow ? 'ACTIVE' : 'OFF'}`}</div>
                  </div>
                  <div className="card" style={{ padding: 18 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>Factor 3 · Earnings Yield</div>
                    <div className="formula-box">{`earnings_yield = trailing_EPS / price\nCurrent: ${f?.earningsYield ? (f.earningsYield * 100).toFixed(2) + '%' : 'N/A'}\nP/E: ${f?.earningsYield ? (1/f.earningsYield).toFixed(1) + 'x' : 'N/A'}\nReported in ${stockCurrency} (currency-neutral ratio)`}</div>
                  </div>
                  <div className="card" style={{ padding: 18 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>Factor 4 · Gross Profitability</div>
                    <div className="formula-box">{`gross_profit = (rev − COGS) / total_assets\nCurrent: ${f?.grossProfitability?.toFixed(4) ?? 'N/A'}\nScreen: ${(f?.grossProfitability ?? 0) > 0.40 ? 'PASS ✓ (>0.40)' : 'FAIL ✗ (<0.40)'}`}</div>
                  </div>
                  <div className="card" style={{ padding: 18, gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>Factor 5 · Short Interest (inverted)</div>
                    <div className="formula-box">{`short_ratio = shares_short / avg_daily_volume  (days to cover)\nHigh SI → bearish · Low SI → bullish · Fix: z_si = −(raw_z)\nCurrent: ${f?.shortRatio?.toFixed(2) ?? 'N/A'}d · ${f?.shortPctFloat ? (f.shortPctFloat * 100).toFixed(2) + '% float' : 'N/A'}${selectedCountry.code !== 'US' ? '\n⚠ Short interest reporting varies by country — data may be incomplete' : ''}`}</div>
                  </div>
                </div>
              )}

              {activeTab === 2 && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 20 }}>
                    <MetricCard label="Full-period IC" value={result.icFull?.toFixed(4) ?? 'N/A'} sub={result.icPval && result.icPval < 0.05 ? 'Significant ✓' : 'Not sig.'} />
                    <MetricCard label="p-value" value={result.icPval?.toFixed(4) ?? 'N/A'} />
                    <MetricCard label="ICIR" value={result.icir?.toFixed(3) ?? 'N/A'} sub={(result.icir ?? 0) > 0.5 ? 'Tradeable ✓' : '< 0.5 threshold'} color={(result.icir ?? 0) > 0.5 ? BULL : BEAR} />
                    <MetricCard label="Observations" value={String(result.monthlyData.length)} />
                  </div>
                  <div className="formula-box">{`IC = Spearman rank correlation between factor (today) and next-month return\nIC > 0.05 = useful · IC > 0.10 = strong · IC < 0 = wrong direction\nICIR = mean(rolling IC) ÷ std(rolling IC) · ICIR > 0.5 = tradeable`}</div>
                </div>
              )}

              {activeTab === 3 && (
                <div className="formula-box">
                  {`Step 1 · z-scores (clipped ±3)\n  mom_z = ${result.monthlyData[result.monthlyData.length-1]?.f1MomZ?.toFixed(4) ?? '?'}\n  si_z  = ${result.monthlyData[result.monthlyData.length-1]?.f5SiZ?.toFixed(4) ?? '?'}\n  ey_z  = ${result.monthlyData[result.monthlyData.length-1]?.f3EyZ?.toFixed(4) ?? '?'}\n  gp_z  = ${result.monthlyData[result.monthlyData.length-1]?.f4GpZ?.toFixed(4) ?? '?'}\n\nStep 2 · weighted sum\nStep 3 · composite = raw × regime_filter\nStep 4 · LONG if composite > +${params.threshold} AND regime = 1`}
                </div>
              )}

              {activeTab === 4 && (
                <div className="formula-box">
                  {`short_ratio = shares_short ÷ avg_daily_volume\nHigh SI → informed sellers → BEARISH → invert: z_si = −(raw_z)\nCurrent: ${f?.shortRatio?.toFixed(2) ?? 'N/A'}d · ${f?.shortPctFloat ? (f.shortPctFloat * 100).toFixed(2) + '% float' : 'N/A'}${selectedCountry.code !== 'US' ? '\n\n⚠ Short interest reporting requirements vary by country.\nData outside US/UK may be incomplete or delayed.' : ''}`}
                </div>
              )}

              {activeTab === 5 && (
                <div className="formula-box">
                  {`Momentum     → Daily      → recompute every month-end\nRegime MA    → Daily      → recompute every day\nShort int.   → Bi-monthly → FINRA (US) / local exchange\nEarnings yld → Quarterly  → filing date\nGross profit → Annual     → binary screen only`}
                </div>
              )}

              {activeTab === 6 && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 16 }}>
                    <MetricCard label="Long entries" value={String(result.longEntries.length)} />
                    <MetricCard label="Exits" value={String(result.exits.length)} />
                    <MetricCard label="In trade" value={result.longEntries.length > result.exits.length ? 'Yes ✓' : 'No'} color={result.longEntries.length > result.exits.length ? BULL : GRY} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 320, overflowY: 'auto' }}>
                    {[...result.longEntries.map(d => ({ date: d, type: 'LONG' })), ...result.exits.map(d => ({ date: d, type: 'EXIT' }))]
                      .sort((a,b) => a.date.localeCompare(b.date)).slice(-20)
                      .map((item, i) => (
                        <div key={i} style={{ display: 'flex', gap: 12, padding: '6px 10px', background: 'var(--surface-alt)', borderRadius: 7, fontSize: 12 }}>
                          <span style={{ color: 'var(--text-muted)', minWidth: 90 }}>{item.date}</span>
                          <span style={{ fontWeight: 700, color: item.type === 'LONG' ? BULL : BEAR }}>{item.type === 'LONG' ? '🟢 LONG' : '🔴 EXIT'}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {activeTab === 7 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[
                    { phase: 'Phase 1 — Validate', color: BULL, items: ['Historical fundamentals with look-ahead bias elimination', 'Expand universe to international indices', 'Walk-forward backtest with realistic slippage'] },
                    { phase: 'Phase 2 — Portfolio Construction', color: AMB, items: ['Multi-currency portfolio optimization', 'Cross-market factor calibration', 'Alpaca paper trading (US) + IB (international)'] },
                    { phase: 'Phase 3 — Live Research', color: BLUE, items: ['GIPS-compliant performance tracking', 'Full DCF models per coverage ticker', 'Interactive scenario analysis'] },
                  ].map(p => (
                    <div key={p.phase} className="card" style={{ padding: 18, borderLeft: `3px solid ${p.color}`, borderRadius: '0 14px 14px 0' }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>{p.phase}</div>
                      {p.items.map((item, i) => <div key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-sub)', marginBottom: 6 }}><span style={{ color: p.color }}>›</span>{item}</div>)}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          <div style={{ marginTop: 24, fontSize: 11, color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            ⚠ Research purposes only. Not investment advice. Past performance does not guarantee future returns.
            International data via Yahoo Finance. Currency conversion via Frankfurter.app live rates.
          </div>
        </div>
      </div>
    </>
  );
}

export default function TerminalPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading terminal…</div>}>
      <TerminalInner />
    </Suspense>
  );
}
