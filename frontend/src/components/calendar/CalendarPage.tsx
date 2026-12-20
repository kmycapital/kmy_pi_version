'use client';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { fetchCalendarEvents, fetchCalendarWindow } from '@/lib/api';
import type { AnyEvent, EarningsEvent, MacroEvent, ImpactLevel, EventType } from '@/types';
import { COUNTRIES } from '@/lib/countries';
import { formatEventTime, getRelativeTimeLabel } from '@/lib/timeUtils';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const IMPACT_RULES = {
  high: { label: 'High Impact', desc: 'Central bank decisions, core inflation, jobs reports, mega-cap earnings' },
  med:  { label: 'Medium Impact', desc: 'PMI, retail sales, secondary indicators, mid-cap earnings' },
  low:  { label: 'Low Impact', desc: 'Central bank speeches, minor data, secondary earnings' },
};

function impactColor(i: ImpactLevel) { return i==='high'?'var(--high)':i==='med'?'var(--med)':'var(--low)'; }
function impactBg(i: ImpactLevel)    { return i==='high'?'var(--high-bg)':i==='med'?'var(--med-bg)':'var(--low-bg)'; }
function impactBorder(i: ImpactLevel){ return i==='high'?'var(--high-border)':i==='med'?'var(--med-border)':'var(--low-border)'; }

function ImpactDot({ impact, size=7 }: { impact: ImpactLevel; size?: number }) {
  return <span style={{ display:'inline-block', width:size, height:size, borderRadius:'50%', background:impactColor(impact), flexShrink:0 }} />;
}
function Badge({ bg, border, color, label }: { bg:string; border:string; color:string; label:string }) {
  return <span style={{ fontSize:10, fontWeight:700, padding:'2px 7px', borderRadius:20, background:bg, border:`1px solid ${border}`, color, letterSpacing:'0.04em', textTransform:'uppercase' }}>{label}</span>;
}
function ImpactBadge({ impact }: { impact: ImpactLevel }) {
  const labels: Record<ImpactLevel,string> = { high:'High', med:'Med', low:'Low' };
  return <Badge bg={impactBg(impact)} border={impactBorder(impact)} color={impactColor(impact)} label={labels[impact]} />;
}
function TypeBadge({ type }: { type: EventType }) {
  return type==='earnings'
    ?<Badge bg="rgba(46,134,193,0.12)" border="#2E86C1" color="#2E86C1" label="Earnings"/>
    :<Badge bg="rgba(125,60,152,0.12)" border="#7D3C98" color="#9B59B6" label="Macro"/>;
}

// ── Country detection — reads country field first, then infers ───────────────
function getEventCountryCode(ev: AnyEvent): string {
  const anyEv = ev as AnyEvent & { country?: string };
  if (anyEv.country) return anyEv.country;

  if (ev.type === 'earnings') {
    const ticker = (ev as EarningsEvent).ticker || '';
    if (ticker.includes('.')) {
      const suffix = ticker.slice(ticker.lastIndexOf('.'));
      const country = COUNTRIES.find(c => c.suffix === suffix);
      if (country) return country.code;
    }
    return 'US';
  }

  // Macro: infer from title keywords
  const t = ((ev as MacroEvent).title || '').toLowerCase();
  if (t.includes('ecb') || t.includes('eurozone')) return 'DE';
  if (t.includes('bank of england') || t.includes('boe')) return 'GB';
  if (t.includes('bank of japan') || t.includes('boj')) return 'JP';
  if (t.includes('rba') || t.includes('australia')) return 'AU';
  if (t.includes('bank of canada') || t.includes('boc')) return 'CA';
  if (t.includes('swiss') || t.includes('snb')) return 'CH';
  if (t.includes('riksbank') || t.includes('sweden')) return 'SE';
  if (t.includes('norges') || t.includes('norway')) return 'NO';
  if (t.includes('denmark')) return 'DK';
  if (t.includes('israel')) return 'IL';
  if (t.includes('hong kong')) return 'HK';
  if (t.includes('south africa')) return 'ZA';
  if (t.includes('malaysia')) return 'MY';
  return 'US';
}

function getCountryInfo(code: string) {
  return COUNTRIES.find(c => c.code === code);
}

// ── Disclaimer ────────────────────────────────────────────────────────────────
function DisclaimerModal({ onClose }: { onClose: () => void }) {
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, zIndex:500, background:'rgba(0,0,0,0.75)', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:16, padding:28, maxWidth:480, width:'100%' }}>
        <div style={{ fontSize:16, fontWeight:700, color:'var(--text)', marginBottom:14 }}>⚠️ Calendar Disclaimer</div>
        <p style={{ fontSize:13, color:'var(--text-sub)', lineHeight:1.75, marginBottom:14 }}>
          Event dates are sourced from <strong>Yahoo Finance</strong> (earnings) and <strong>free government APIs</strong> (macro). International earnings data quality varies. Times shown in <strong>UTC and your local timezone</strong>.
        </p>
        <p style={{ fontSize:13, color:'var(--text-sub)', lineHeight:1.75, marginBottom:20 }}>
          For <strong>research purposes only</strong>. Not investment advice. Always verify with official sources. KMY Capital Financial Research LLC.
        </p>
        <button onClick={onClose} style={{ width:'100%', background:'var(--accent)', border:'none', borderRadius:8, padding:'10px 0', cursor:'pointer', color:'#fff', fontSize:13, fontWeight:700, fontFamily:'inherit' }}>
          I Understand — View Calendar
        </button>
        <div style={{ fontSize:11, color:'var(--text-muted)', textAlign:'center', marginTop:8 }}>Click anywhere outside to dismiss</div>
      </div>
    </div>
  );
}

// ── Event detail modal ────────────────────────────────────────────────────────
function EventModal({ event, onClose }: { event: AnyEvent; onClose: () => void }) {
  const isE = event.type === 'earnings';
  const ev  = event as EarningsEvent;
  const mv  = event as MacroEvent;
  const countryCode = getEventCountryCode(event);
  const country = getCountryInfo(countryCode);
  const anyEv = event as AnyEvent & { time_utc?: string; currency?: string };
  const timeDisplay = formatEventTime(anyEv.time_utc, event.time);
  const relLabel = getRelativeTimeLabel(event.date);

  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, zIndex:300, background:'rgba(0,0,0,0.65)', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:'var(--surface)', borderRadius:16, padding:26, maxWidth:500, width:'100%', maxHeight:'85vh', overflowY:'auto', border:'1px solid var(--border)', position:'relative' }}>
        <button onClick={onClose} style={{ position:'absolute', top:14, right:14, background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', fontSize:18 }}>✕</button>

        <div style={{ display:'flex', gap:6, marginBottom:14, flexWrap:'wrap', alignItems:'center' }}>
          <TypeBadge type={event.type} />
          <ImpactBadge impact={event.impact} />
          {isE && ev.announced && <Badge bg={ev.beat?'var(--low-bg)':'var(--high-bg)'} border={ev.beat?'var(--low-border)':'var(--high-border)'} color={ev.beat?'var(--low)':'var(--high)'} label={ev.beat?'Beat ✓':'Miss'} />}
          {/* Single flag badge */}
          {country && <Badge bg="var(--surface-alt)" border="var(--border)" color="var(--text-sub)" label={`${country.flag} ${country.name}`} />}
          {relLabel && <Badge bg="var(--surface-alt)" border="var(--border)" color="var(--text-muted)" label={relLabel} />}
        </div>

        {/* Time — UTC + local */}
        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          <div style={{ padding:'5px 10px', background:'var(--surface-alt)', borderRadius:8, border:'1px solid var(--border-light)', fontSize:12, color:'var(--text-sub)' }}>
            🕐 {timeDisplay.utc}
          </div>
          {timeDisplay.local && timeDisplay.local !== timeDisplay.utc && (
            <div style={{ padding:'5px 10px', background:'var(--surface-alt)', borderRadius:8, border:'1px solid var(--border-light)', fontSize:12, color:'var(--text-muted)' }}>
              📍 {timeDisplay.local}
            </div>
          )}
        </div>

        {isE ? (
          <>
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:18 }}>
              <div style={{ width:46, height:46, borderRadius:10, background:'rgba(46,134,193,0.12)', border:'1px solid #2E86C1', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:800, color:'#2E86C1', flexShrink:0 }}>
                {ev.ticker?.split('.')[0]}
              </div>
              <div>
                <div style={{ fontSize:17, fontWeight:700, color:'var(--text)' }}>{ev.name}</div>
                <div style={{ fontSize:12, color:'var(--text-muted)' }}>
                  {ev.sector} · {country?.exchange}
                  {anyEv.currency && ` · Reports in ${anyEv.currency}`}
                </div>
              </div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:9, marginBottom:16 }}>
              {[
                { label:'EPS Est.',  val: ev.eps_est  ? `${ev.eps_est}`  : 'N/A' },
                { label:'EPS Prior', val: ev.eps_prev ? `${ev.eps_prev}` : 'N/A' },
                { label:'Rev Est.',  val: ev.rev_est  || 'N/A' },
                ev.announced ? { label:'EPS Actual', val: ev.eps_actual||'N/A', hl:ev.beat } : { label:'Status', val:'Upcoming' },
              ].map((item,i) => (
                <div key={i} style={{ background:'var(--surface-alt)', borderRadius:9, padding:'10px 13px', border:'1px solid var(--border-light)' }}>
                  <div style={{ fontSize:10, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:3 }}>{item.label}</div>
                  <div style={{ fontSize:15, fontWeight:700, color:(item as {hl?:boolean}).hl?'var(--low)':'var(--text)' }}>{item.val}</div>
                </div>
              ))}
            </div>
            {country && country.code !== 'US' && (
              <div style={{ padding:'8px 12px', background:'rgba(186,117,23,0.10)', border:'1px solid rgba(186,117,23,0.3)', borderRadius:8, fontSize:11, color:'var(--med)', marginBottom:14 }}>
                ⚠ International earnings ({country.name}) — data may vary. Reports in {anyEv.currency || country.currency}.
              </div>
            )}
            <div style={{ fontSize:11, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:9 }}>Go to</div>
            <a href={`/terminal?ticker=${ev.ticker}`} style={{ display:'flex', alignItems:'center', gap:10, padding:'11px 14px', background:'rgba(46,134,193,0.10)', border:'1px solid #2E86C1', borderRadius:9, textDecoration:'none', color:'#2E86C1', fontWeight:700, fontSize:13, marginBottom:8 }}>
              <span>📈</span>
              <div><div>Open in Terminal</div><div style={{ fontSize:11, fontWeight:400, opacity:0.75 }}>Alpha research & composite signal</div></div>
            </a>
            <a href={ev.announced ? ev.filing_url : (ev.stream_url || ev.filing_url)} target="_blank" rel="noreferrer" style={{ display:'flex', alignItems:'center', gap:10, padding:'11px 14px', background:'var(--surface-alt)', border:'1px solid var(--border)', borderRadius:9, textDecoration:'none', color:'var(--text)', fontWeight:700, fontSize:13 }}>
              <span>{ev.announced ? '📄' : '🎙️'}</span>
              <div><div>{ev.announced ? 'Filed Report & Transcript' : (ev.stream_url?'Live Earnings Call':'Investor Relations')}</div><div style={{ fontSize:11, fontWeight:400, color:'var(--text-muted)' }}>{ev.announced ? 'Exchange filing / IR page' : (ev.stream_url?'Planned webcast':'IR page')}</div></div>
            </a>
          </>
        ) : (
          <>
            <div style={{ fontSize:19, fontWeight:700, color:'var(--text)', marginBottom:5 }}>{mv.title}</div>
            <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:14 }}>{mv.category}</div>
            {mv.desc && <div style={{ fontSize:13, color:'var(--text-sub)', lineHeight:1.65, marginBottom:16, padding:'11px 13px', background:'var(--surface-alt)', borderRadius:9, border:'1px solid var(--border-light)' }}>{mv.desc}</div>}
            {(mv.prev||mv.est||mv.actual) && (
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:9 }}>
                {[{label:'Previous',val:mv.prev||'—'},{label:'Estimate',val:mv.est||'—'},{label:'Actual',val:mv.actual||'Pending'}].map((item,i)=>(
                  <div key={i} style={{ background:'var(--surface-alt)', borderRadius:9, padding:'10px 13px', border:'1px solid var(--border-light)', textAlign:'center' }}>
                    <div style={{ fontSize:10, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:3 }}>{item.label}</div>
                    <div style={{ fontSize:15, fontWeight:700, color:item.val==='Pending'?'var(--text-muted)':'var(--text)' }}>{item.val}</div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── Day modal ─────────────────────────────────────────────────────────────────
function DayModal({ date, events, onClose, onEventClick }: { date:string; events:AnyEvent[]; onClose:()=>void; onEventClick:(e:AnyEvent)=>void }) {
  const d = new Date(date+'T12:00:00');
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, zIndex:200, background:'rgba(0,0,0,0.65)', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:'var(--surface)', borderRadius:14, padding:22, maxWidth:480, width:'100%', maxHeight:'80vh', overflowY:'auto', border:'1px solid var(--border)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <div style={{ fontSize:15, fontWeight:700, color:'var(--text)' }}>{DAYS[d.getDay()]}, {MONTHS[d.getMonth()]} {d.getDate()}, {d.getFullYear()}</div>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', fontSize:18 }}>✕</button>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {[...events].sort((a,b)=>({high:0,med:1,low:2}[a.impact]-{high:0,med:1,low:2}[b.impact])).map(ev => {
            const countryCode = getEventCountryCode(ev);
            const country = getCountryInfo(countryCode);
            const anyEv = ev as AnyEvent & { time_utc?: string };
            const timeDisplay = formatEventTime(anyEv.time_utc, ev.time);
            return (
              <button key={ev.id} onClick={()=>{onClose();onEventClick(ev);}} style={{
                display:'flex', alignItems:'flex-start', gap:10, padding:'10px 12px',
                background:'var(--surface-alt)', border:`1px solid var(--border-light)`,
                borderLeft:`3px solid ${impactColor(ev.impact)}`,
                borderRadius:'0 9px 9px 0', cursor:'pointer', textAlign:'left', width:'100%', fontFamily:'inherit'
              }}>
                <div style={{ paddingTop:3 }}><ImpactDot impact={ev.impact} /></div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', gap:5, marginBottom:4, flexWrap:'wrap', alignItems:'center' }}>
                    <TypeBadge type={ev.type} />
                    <ImpactBadge impact={ev.impact} />
                    {/* Single flag — from country code only */}
                    {country && <span style={{ fontSize:13 }} title={country.name}>{country.flag}</span>}
                  </div>
                  <div style={{ fontSize:13, fontWeight:700, color:'var(--text)' }}>
                    {ev.type==='earnings'
                      ? `${(ev as EarningsEvent).ticker?.split('.')[0]} — ${(ev as EarningsEvent).name}`
                      : (ev as MacroEvent).title /* title no longer has flag prefix */}
                  </div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>
                    {timeDisplay.utc}
                    {timeDisplay.local && timeDisplay.local !== timeDisplay.utc && ` / ${timeDisplay.local}`}
                    {ev.type==='earnings' ? ` · ${(ev as EarningsEvent).sector}` : ` · ${(ev as MacroEvent).category||''}`}
                  </div>
                </div>
                <span style={{ color:'var(--text-muted)', fontSize:16, flexShrink:0 }}>›</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Main Calendar ─────────────────────────────────────────────────────────────
export default function CalendarPage() {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  const [showDisclaimer,    setShowDisclaimer]    = useState(true);
  const [viewYear,          setViewYear]          = useState(today.getFullYear());
  const [viewMonth,         setViewMonth]         = useState(today.getMonth());
  const [filterType,        setFilterType]        = useState<EventType|'all'>('all');
  const [filterImpact,      setFilterImpact]      = useState<ImpactLevel|'all'>('all');
  // ── Bug 3 fix: selectedNations is a Set — multi-select works properly ──
  const [selectedNations,   setSelectedNations]   = useState<Set<string>>(new Set());
  const [showNationDropdown, setShowNationDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [events,            setEvents]            = useState<AnyEvent[]>([]);
  const [loading,           setLoading]           = useState(true);
  const [error,             setError]             = useState<string|null>(null);
  const [selectedDay,       setSelectedDay]       = useState<string|null>(null);
  const [selectedEvent,     setSelectedEvent]     = useState<AnyEvent|null>(null);

  // Rolling window served by the API (current month ± 2). Default matches the API; the
  // server's answer wins so both always agree.
  const monthKey = (y: number, m: number) => `${y}-${String(m+1).padStart(2,'0')}`;
  const shift = (n: number) => { const d = new Date(today.getFullYear(), today.getMonth()+n, 1); return monthKey(d.getFullYear(), d.getMonth()); };
  const [calWindow, setCalWindow] = useState<{ from: string; to: string }>(() => ({ from: shift(-2), to: shift(2) }));
  useEffect(() => { fetchCalendarWindow().then(setCalWindow).catch(() => {}); }, []);

  const loadEvents = useCallback(async (y: number, m: number) => {
    setLoading(true); setError(null);
    try { setEvents(await fetchCalendarEvents(y, m+1)); }
    catch { setError('Unable to load events.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadEvents(viewYear, viewMonth); }, [viewYear, viewMonth, loadEvents]);

  // Close dropdown on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNationDropdown(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const filteredEvents = useMemo(() => events.filter(e => {
    if (filterType !== 'all' && e.type !== filterType) return false;
    if (filterImpact !== 'all' && e.impact !== filterImpact) return false;
    if (selectedNations.size > 0 && !selectedNations.has(getEventCountryCode(e))) return false;
    return true;
  }), [events, filterType, filterImpact, selectedNations]);

  const eventsByDate = useMemo(() => {
    const m: Record<string, AnyEvent[]> = {};
    filteredEvents.forEach(e => { (m[e.date] ??= []).push(e); });
    return m;
  }, [filteredEvents]);

  const monthStr = `${viewYear}-${String(viewMonth+1).padStart(2,'0')}`;
  const impactCounts = useMemo(() => {
    const c = { high:0, med:0, low:0 };
    filteredEvents.filter(e=>e.date.startsWith(monthStr)).forEach(e=>c[e.impact]++);
    return c;
  }, [filteredEvents, monthStr]);

  const upcoming = useMemo(() =>
    filteredEvents.filter(e=>e.date>=todayStr).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,8),
    [filteredEvents, todayStr]
  );

  // Use raw events (not filteredEvents) so nation list doesn't shrink when filtering
  const presentCountries = useMemo(() => {
    const codes = new Set(events.map(e => getEventCountryCode(e)));
    return COUNTRIES.filter(c => codes.has(c.code));
  }, [events]);

  const firstDay    = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth+1, 0).getDate();

  const canPrev = monthKey(viewYear, viewMonth) > calWindow.from;
  const canNext = monthKey(viewYear, viewMonth) < calWindow.to;
  function prevMonth() { if(!canPrev) return; if(viewMonth===0){setViewYear(y=>y-1);setViewMonth(11);}else setViewMonth(m=>m-1); }
  function nextMonth() { if(!canNext) return; if(viewMonth===11){setViewYear(y=>y+1);setViewMonth(0);}else setViewMonth(m=>m+1); }

  // ── Bug 3 fix: toggleNation uses functional Set update, never closes dropdown ──
  function toggleNation(code: string) {
    setSelectedNations(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
    // Do NOT close dropdown — allow multiple selections
  }

  function clearNations() { setSelectedNations(new Set()); }

  const nationLabel = selectedNations.size === 0
    ? `🌍 All Nations (${presentCountries.length})`
    : selectedNations.size <= 3
      ? [...selectedNations].map(c => COUNTRIES.find(x=>x.code===c)?.flag||'').join(' ') + ` (${selectedNations.size})`
      : `${selectedNations.size} nations`;

  const hasFilters = selectedNations.size > 0 || filterType !== 'all' || filterImpact !== 'all';

  return (
    <>
      {showDisclaimer && <DisclaimerModal onClose={() => setShowDisclaimer(false)} />}
      <div style={{ minHeight:'100vh', background:'var(--bg)' }}>
        <div style={{ maxWidth:1300, margin:'0 auto', padding:'20px 16px', display:'grid', gridTemplateColumns:'1fr 280px', gap:20, alignItems:'start' }}>

          <div>
            {/* Controls */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:10 }}>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ fontSize:20, fontWeight:800, color:'var(--text)' }}>{MONTHS[viewMonth]} {viewYear}</div>
                <div style={{ display:'flex', gap:4 }}>
                  <button onClick={prevMonth} disabled={!canPrev} title={canPrev ? 'Previous month' : 'The calendar shows 2 months back'} style={{ width:28, height:28, borderRadius:7, border:'1px solid var(--border)', background:'var(--surface)', cursor:canPrev?'pointer':'not-allowed', opacity:canPrev?1:0.4, color:'var(--text)', fontSize:14 }}>‹</button>
                  <button onClick={()=>{setViewMonth(today.getMonth());setViewYear(today.getFullYear());}} style={{ padding:'0 9px', height:28, borderRadius:7, border:'1px solid var(--border)', background:'var(--surface)', cursor:'pointer', color:'var(--text-sub)', fontSize:11, fontWeight:700, fontFamily:'inherit' }}>Today</button>
                  <button onClick={nextMonth} disabled={!canNext} title={canNext ? 'Next month' : 'The calendar shows 2 months ahead'} style={{ width:28, height:28, borderRadius:7, border:'1px solid var(--border)', background:'var(--surface)', cursor:canNext?'pointer':'not-allowed', opacity:canNext?1:0.4, color:'var(--text)', fontSize:14 }}>›</button>
                </div>
              </div>

              <div style={{ display:'flex', gap:6, flexWrap:'wrap', alignItems:'center' }}>

                {/* ── Bug 3 fix: Nation multi-select dropdown ── */}
                <div ref={dropdownRef} style={{ position:'relative' }}>
                  <button
                    onClick={e => { e.stopPropagation(); setShowNationDropdown(v=>!v); }}
                    style={{
                      padding:'4px 12px', borderRadius:20, fontSize:11, fontWeight:700, cursor:'pointer',
                      border:`1px solid ${selectedNations.size>0?'var(--accent)':'var(--border)'}`,
                      background: selectedNations.size>0?'var(--accent)':'var(--surface)',
                      color: selectedNations.size>0?'#fff':'var(--text-sub)', fontFamily:'inherit',
                    }}
                  >{nationLabel} ▾</button>

                  {showNationDropdown && (
                    <div
                      style={{
                        position:'absolute', top:'calc(100% + 4px)', left:0, zIndex:100,
                        background:'var(--surface)', border:'1px solid var(--border)', borderRadius:12,
                        boxShadow:'0 8px 32px rgba(0,0,0,0.3)', padding:8,
                        minWidth:240, maxHeight:360, overflowY:'auto',
                      }}
                      // Stop clicks inside dropdown from bubbling to document
                      onClick={e => e.stopPropagation()}
                      onMouseDown={e => e.stopPropagation()}
                    >
                      {/* All Nations */}
                      <button
                        onClick={() => clearNations()}
                        style={{
                          width:'100%', padding:'7px 10px', borderRadius:7, border:'none', textAlign:'left',
                          background: selectedNations.size===0?'var(--accent)':'transparent',
                          color: selectedNations.size===0?'#fff':'var(--text)',
                          cursor:'pointer', fontSize:12, fontWeight:700, fontFamily:'inherit', marginBottom:4,
                          display:'flex', alignItems:'center', gap:8,
                        }}
                      >
                        <span>🌍</span>
                        <span>All Nations</span>
                        {selectedNations.size===0 && <span style={{ marginLeft:'auto', fontSize:10, opacity:0.7 }}>✓ active</span>}
                      </button>

                      <div style={{ height:1, background:'var(--border)', margin:'4px 0 6px' }} />

                      {/* Country list — only countries with events this month */}
                      {presentCountries.map(c => {
                        const isSelected = selectedNations.has(c.code);
                        return (
                          <button
                            key={c.code}
                            onClick={() => toggleNation(c.code)}
                            style={{
                              width:'100%', padding:'6px 10px', borderRadius:7, border:'none', textAlign:'left',
                              background: isSelected?'var(--accent)':'transparent',
                              color: isSelected?'#fff':'var(--text)',
                              cursor:'pointer', fontSize:12, fontFamily:'inherit',
                              display:'flex', alignItems:'center', gap:8, marginBottom:2,
                            }}
                          >
                            <span style={{ fontSize:15 }}>{c.flag}</span>
                            <span style={{ fontWeight:600 }}>{c.name}</span>
                            <span style={{ marginLeft:'auto', fontSize:10, opacity:0.6 }}>{c.currency}</span>
                            {isSelected && <span style={{ fontSize:11 }}>✓</span>}
                          </button>
                        );
                      })}

                      {/* Footer */}
                      {selectedNations.size > 0 && (
                        <div style={{ marginTop:8, paddingTop:8, borderTop:'1px solid var(--border)' }}>
                          <button
                            onClick={() => clearNations()}
                            style={{ width:'100%', padding:'6px', borderRadius:7, border:'1px solid var(--high-border)', background:'var(--high-bg)', color:'var(--high)', cursor:'pointer', fontSize:11, fontWeight:700, fontFamily:'inherit' }}
                          >
                            Clear {selectedNations.size} selected
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Type filter */}
                <select value={filterType} onChange={e=>setFilterType(e.target.value as EventType|'all')} style={{ padding:'4px 10px', borderRadius:20, fontSize:11, fontWeight:700, border:'1px solid var(--border)', background:'var(--surface)', color:'var(--text-sub)', cursor:'pointer', fontFamily:'inherit' }}>
                  <option value="all">All Types</option>
                  <option value="earnings">Earnings</option>
                  <option value="macro">Macro</option>
                </select>

                {/* Impact filter */}
                <select value={filterImpact} onChange={e=>setFilterImpact(e.target.value as ImpactLevel|'all')} style={{ padding:'4px 10px', borderRadius:20, fontSize:11, fontWeight:700, border:'1px solid var(--border)', background:'var(--surface)', color:'var(--text-sub)', cursor:'pointer', fontFamily:'inherit' }}>
                  <option value="all">All Impact</option>
                  <option value="high">High</option>
                  <option value="med">Medium</option>
                  <option value="low">Low</option>
                </select>

                {hasFilters && (
                  <button onClick={()=>{clearNations();setFilterType('all');setFilterImpact('all');}} style={{ padding:'4px 10px', borderRadius:20, fontSize:11, fontWeight:700, border:'1px solid var(--high-border)', background:'var(--high-bg)', color:'var(--high)', cursor:'pointer', fontFamily:'inherit' }}>
                    ✕ Clear all
                  </button>
                )}
              </div>
            </div>

            {error && <div style={{ background:'var(--high-bg)', border:'1px solid var(--high-border)', borderRadius:10, padding:'10px 14px', fontSize:13, color:'var(--high)', marginBottom:12 }}>⚠ {error}</div>}

            {/* Calendar grid */}
            <div style={{ background:'var(--surface)', borderRadius:16, border:'1px solid var(--border)', overflow:'hidden' }}>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', background:'var(--nav-bg)' }}>
                {DAYS.map(d=><div key={d} style={{ padding:'9px 0', textAlign:'center', fontSize:11, fontWeight:700, color:'var(--nav-text)', opacity:0.85, letterSpacing:'0.06em', textTransform:'uppercase' }}>{d}</div>)}
              </div>

              {loading ? (
                <div style={{ padding:'60px 0', textAlign:'center', color:'var(--text-muted)', fontSize:14 }}>
                  Loading events…<br/><span style={{ fontSize:11, opacity:0.6 }}>International earnings may take 30-60 seconds</span>
                </div>
              ) : (
                <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
                  {Array.from({length:firstDay},(_,i)=>(
                    <div key={`e-${i}`} style={{ minHeight:88, background:'rgba(0,0,0,0.03)', borderRight:'0.5px solid var(--border-light)', borderBottom:'0.5px solid var(--border-light)' }} />
                  ))}
                  {Array.from({length:daysInMonth},(_,i)=>{
                    const day=i+1;
                    const dateStr=`${viewYear}-${String(viewMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                    const dayEvs=eventsByDate[dateStr]||[];
                    const isToday=dateStr===todayStr;
                    const isWknd=[0,6].includes(new Date(dateStr+'T12:00:00').getDay());
                    const sorted=[...dayEvs].sort((a,b)=>({high:0,med:1,low:2}[a.impact]-{high:0,med:1,low:2}[b.impact]));
                    return (
                      <div key={dateStr} onClick={()=>dayEvs.length>0&&setSelectedDay(dateStr)} style={{ minHeight:88, padding:'7px 5px', borderRight:'0.5px solid var(--border-light)', borderBottom:'0.5px solid var(--border-light)', background:isToday?'rgba(201,168,76,0.06)':isWknd?'rgba(0,0,0,0.02)':'transparent', cursor:dayEvs.length>0?'pointer':'default' }}>
                        <div style={{ width:23, height:23, borderRadius:'50%', background:isToday?'var(--accent)':'transparent', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:isToday?700:500, color:isToday?'#fff':isWknd?'var(--text-muted)':'var(--text)', marginBottom:4 }}>{day}</div>
                        {sorted.slice(0,3).map(ev=>{
                          const countryCode=getEventCountryCode(ev);
                          const country=getCountryInfo(countryCode);
                          return (
                            <div key={ev.id} style={{ fontSize:9, padding:'2px 4px', borderRadius:3, marginBottom:2, background:ev.type==='earnings'?'rgba(46,134,193,0.12)':'rgba(125,60,152,0.12)', color:ev.type==='earnings'?'#2E86C1':'#9B59B6', border:`1px solid ${ev.type==='earnings'?'#2E86C1':'#7D3C98'}40`, fontWeight:700, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', display:'flex', alignItems:'center', gap:2 }}>
                              <ImpactDot impact={ev.impact} size={5} />
                              {/* Single flag from country code */}
                              {country&&<span style={{fontSize:8}}>{country.flag}</span>}
                              {ev.type==='earnings'
                                ?(ev as EarningsEvent).ticker?.split('.')[0]
                                :(ev as MacroEvent).title.length>10?(ev as MacroEvent).title.slice(0,9)+'…':(ev as MacroEvent).title}
                            </div>
                          );
                        })}
                        {dayEvs.length>3&&<div style={{ fontSize:9, color:'var(--text-muted)', fontWeight:700, paddingLeft:2 }}>+{dayEvs.length-3}</div>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Legend */}
            <div style={{ display:'flex', gap:14, marginTop:12, flexWrap:'wrap' }}>
              {[{label:'Earnings',color:'#2E86C1'},{label:'Macro',color:'#7D3C98'}].map(item=>(
                <div key={item.label} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'var(--text-muted)' }}>
                  <div style={{ width:11, height:11, borderRadius:3, background:item.color+'20', border:`1px solid ${item.color}` }}/>{item.label}
                </div>
              ))}
              {(['high','med','low'] as ImpactLevel[]).map(imp=>(
                <div key={imp} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'var(--text-muted)' }}>
                  <ImpactDot impact={imp} size={8}/>{imp.charAt(0).toUpperCase()+imp.slice(1)} Impact
                </div>
              ))}
              <div style={{ fontSize:11, color:'var(--text-muted)' }}>🕐 UTC / Local time shown</div>
            </div>
          </div>

          {/* Sidebar */}
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {/* Impact classification */}
            <div className="card" style={{ padding:18 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text-muted)', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:12 }}>Impact Classification</div>
              {(['high','med','low'] as ImpactLevel[]).map(level=>(
                <div key={level} style={{ marginBottom:12 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:4 }}>
                    <ImpactDot impact={level} size={8}/>
                    <span style={{ fontSize:11, fontWeight:700, color:impactColor(level), textTransform:'uppercase', letterSpacing:'0.04em' }}>{IMPACT_RULES[level].label}</span>
                    <span style={{ marginLeft:'auto', fontSize:11, fontWeight:700, color:impactColor(level), background:impactBg(level), padding:'1px 7px', borderRadius:10 }}>{impactCounts[level]}</span>
                  </div>
                  <div style={{ fontSize:10, color:'var(--text-muted)', lineHeight:1.5, paddingLeft:14 }}>{IMPACT_RULES[level].desc}</div>
                </div>
              ))}
            </div>

            {/* Month overview */}
            <div className="card" style={{ padding:18 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text-muted)', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:12 }}>{MONTHS[viewMonth]} Overview</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                {[
                  { label:'Total Events', val: Object.values(impactCounts).reduce((a,b)=>a+b,0) },
                  { label:'High Impact',  val: impactCounts.high, color:'var(--high)' },
                  { label:'Earnings',     val: filteredEvents.filter(e=>e.type==='earnings'&&e.date.startsWith(monthStr)).length },
                  { label:'Macro',        val: filteredEvents.filter(e=>e.type==='macro'&&e.date.startsWith(monthStr)).length },
                ].map((item,i)=>(
                  <div key={i} className="card-alt" style={{ padding:'10px 12px' }}>
                    <div style={{ fontSize:9, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:3 }}>{item.label}</div>
                    <div style={{ fontSize:18, fontWeight:700, color:(item as {color?:string}).color||'var(--text)' }}>{item.val}</div>
                  </div>
                ))}
              </div>
              {/* Nations present — clickable for quick filter */}
              {presentCountries.length > 0 && (
                <div style={{ marginTop:12 }}>
                  <div style={{ fontSize:9, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:6 }}>
                    Nations with events ({presentCountries.length})
                  </div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                    {presentCountries.map(c=>(
                      <button key={c.code} onClick={()=>toggleNation(c.code)} title={c.name} style={{
                        fontSize:14, padding:'2px 5px', borderRadius:6, cursor:'pointer', border:'none',
                        background: selectedNations.has(c.code)?'var(--accent)20':'var(--surface-alt)',
                        outline: selectedNations.has(c.code)?'1px solid var(--accent)':'none',
                      }}>{c.flag}</button>
                    ))}
                  </div>
                  {selectedNations.size > 0 && (
                    <button onClick={clearNations} style={{ marginTop:6, fontSize:10, color:'var(--text-muted)', background:'none', border:'none', cursor:'pointer', padding:0, textDecoration:'underline' }}>
                      Clear selection
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Upcoming */}
            <div className="card" style={{ padding:18 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text-muted)', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:12 }}>Coming Up</div>
              <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                {upcoming.length===0 ? (
                  <div style={{ fontSize:12, color:'var(--text-muted)', textAlign:'center', padding:'12px 0' }}>No upcoming events</div>
                ) : upcoming.map(ev=>{
                  const d=new Date(ev.date+'T12:00:00');
                  const countryCode=getEventCountryCode(ev);
                  const country=getCountryInfo(countryCode);
                  const anyEv=ev as AnyEvent & {time_utc?:string};
                  const timeDisplay=formatEventTime(anyEv.time_utc, ev.time);
                  return (
                    <button key={ev.id} onClick={()=>setSelectedEvent(ev)} style={{ display:'flex', gap:9, padding:'9px 11px', borderRadius:9, background:'var(--surface-alt)', border:`1px solid var(--border-light)`, borderLeft:`3px solid ${impactColor(ev.impact)}`, cursor:'pointer', textAlign:'left', width:'100%', fontFamily:'inherit' }}>
                      <div style={{ minWidth:28, textAlign:'center', flexShrink:0 }}>
                        <div style={{ fontSize:15, fontWeight:800, color:'var(--gold)', lineHeight:1 }}>{d.getDate()}</div>
                        <div style={{ fontSize:9, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.04em' }}>{MONTHS[d.getMonth()].slice(0,3)}</div>
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:11, fontWeight:700, color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                          {/* Single flag */}
                          {country&&<span style={{marginRight:4}}>{country.flag}</span>}
                          {ev.type==='earnings'?`${(ev as EarningsEvent).ticker?.split('.')[0]} Earnings`:(ev as MacroEvent).title}
                        </div>
                        <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:2 }}>{timeDisplay.utc}</div>
                      </div>
                      <ImpactDot impact={ev.impact} size={7}/>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {selectedDay&&<DayModal date={selectedDay} events={eventsByDate[selectedDay]||[]} onClose={()=>setSelectedDay(null)} onEventClick={ev=>setSelectedEvent(ev)}/>}
        {selectedEvent&&<EventModal event={selectedEvent} onClose={()=>setSelectedEvent(null)}/>}
      </div>
    </>
  );
}
