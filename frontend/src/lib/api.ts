import axios from 'axios';
import type { SignalParams, SignalResult, AnyEvent } from '@/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Terminal API ──────────────────────────────────────────────────────────────
export async function fetchSignals(params: SignalParams): Promise<SignalResult> {
  const { data } = await api.post<SignalResult>('/terminal/signals', params);
  return data;
}

export async function fetchQuote(ticker: string) {
  const { data } = await api.get(`/terminal/quote/${ticker}`);
  return data;
}

// ── Calendar API ──────────────────────────────────────────────────────────────
export async function fetchCalendarEvents(
  year: number,
  month: number
): Promise<AnyEvent[]> {
  const { data } = await api.get<AnyEvent[]>('/calendar/events', {
    params: { year, month },
  });
  return data;
}

/** Months the calendar serves right now, e.g. { from: '2026-10', to: '2027-02' }. */
export async function fetchCalendarWindow(): Promise<{ from: string; to: string }> {
  const { data } = await api.get<{ from: string; to: string }>('/calendar/window');
  return data;
}

export async function fetchUpcomingEvents(days = 14): Promise<AnyEvent[]> {
  const { data } = await api.get<AnyEvent[]>('/calendar/upcoming', {
    params: { days },
  });
  return data;
}

export async function fetchEarningsForTicker(ticker: string) {
  const { data } = await api.get(`/calendar/earnings/${ticker}`);
  return data;
}

// ── Error helper ──────────────────────────────────────────────────────────────
export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message ?? err.message ?? 'Request failed';
  }
  if (err instanceof Error) return err.message;
  return 'Unknown error';
}
