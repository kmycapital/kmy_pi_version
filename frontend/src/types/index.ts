// ── Calendar types ────────────────────────────────────────────────────────────
export type EventType   = 'earnings' | 'macro';
export type ImpactLevel = 'high' | 'med' | 'low';

export interface CalendarEvent {
  id:       string;
  date:     string;       // YYYY-MM-DD
  time:     string;       // "08:30 ET" | "After Close" | "All Day"
  type:     EventType;
  impact:   ImpactLevel;
  title:    string;       // display title
}

export interface EarningsEvent extends CalendarEvent {
  type:        'earnings';
  ticker:      string;
  name:        string;
  sector:      string;
  eps_est:     string | null;
  eps_prev:    string | null;
  rev_est:     string | null;
  announced:   boolean;
  eps_actual?: string;
  rev_actual?: string;
  beat?:       boolean;
  filing_url:  string;
  stream_url:  string | null;
}

export interface MacroEvent extends CalendarEvent {
  type:     'macro';
  category: string;
  desc:     string;
  prev:     string | null;
  est:      string | null;
  actual:   string | null;
}

export type AnyEvent = EarningsEvent | MacroEvent;

// ── Terminal types ────────────────────────────────────────────────────────────
export interface PriceBar {
  date:   string;
  open:   number;
  high:   number;
  low:    number;
  close:  number;
  volume: number;
}

export interface Fundamentals {
  companyName:       string;
  sector:             string;
  marketCap:         number | null;
  beta:               number | null;
  currentPrice:      number;
  trailingEps:       number | null;
  earningsYield:     number | null;
  grossProfitability: number | null;
  grossMarginPct:   number | null;
  shortRatio:        number | null;
  shortPctFloat:    number | null;
  sharesShort:       number | null;
  week52High:        number | null;
  week52Low:         number | null;
}

export interface SignalParams {
  ticker:       string;
  startDate:   string;
  momLookback: number;
  momSkip:     number;
  maWindow:    number;
  wMom:        number;
  wSi:         number;
  wEy:         number;
  wGp:         number;
  threshold:    number;
  icWindow:    number;
}

export interface SignalResult {
  priceData:     PriceBar[];
  monthlyData:   MonthlyBar[];
  fundamentals:   Fundamentals;
  compositeNow:  number;
  regimeNow:     number;
  momNow:        number;
  dayChangePct: number;
  icFull:        number | null;
  icPval:        number | null;
  icir:           number | null;
  longEntries:   string[];
  exits:          string[];
}

export interface MonthlyBar {
  date:        string;
  close:       number;
  regime:      number;
  momRaw:     number;
  momZ:       number;
  composite:   number;
  f1MomZ:    number;
  f3EyZ:     number;
  f4GpZ:     number;
  f5SiZ:     number;
  fwdRet1m:  number | null;
}

// ── Auth skeleton ─────────────────────────────────────────────────────────────
export interface User {
  id:    string;
  email: string;
  name:  string;
  role:  'admin' | 'user' | 'guest';
}

export interface AuthState {
  user:      User | null;
  isLoading: boolean;
  isAuthed:  boolean;
}
