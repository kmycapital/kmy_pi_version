// Hook to manage live currency conversion via Frankfurter.app
// Used by TerminalPage to convert ALL price values consistently

import { useState, useEffect, useCallback } from 'react';

interface ConversionState {
  rate: number;
  loading: boolean;
  error: string | null;
  fromCurrency: string;
  toCurrency: string;
}

export function useCurrencyConversion(fromCurrency: string, toCurrency: string) {
  const [state, setState] = useState<ConversionState>({
    rate: 1.0,
    loading: false,
    error: null,
    fromCurrency,
    toCurrency,
  });

  const fetchRate = useCallback(async (from: string, to: string) => {
    if (from === to) {
      setState(s => ({ ...s, rate: 1.0, loading: false, error: null, fromCurrency: from, toCurrency: to }));
      return;
    }
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const res = await fetch(`https://api.frankfurter.app/latest?from=${from}&to=${to}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rate = data.rates?.[to];
      if (!rate) throw new Error(`No rate for ${to}`);
      setState({ rate, loading: false, error: null, fromCurrency: from, toCurrency: to });
    } catch (err) {
      setState(s => ({ ...s, rate: 1.0, loading: false, error: String(err) }));
    }
  }, []);

  useEffect(() => {
    fetchRate(fromCurrency, toCurrency);
  }, [fromCurrency, toCurrency, fetchRate]);

  // Convert a price value
  function convert(value: number | null | undefined): number {
    if (value == null) return 0;
    return value * state.rate;
  }

  // Convert and format with currency symbol
  function fmt(value: number | null | undefined, currencySymbol: string): string {
    if (value == null) return 'N/A';
    const converted = convert(value);
    if (Math.abs(converted) >= 1e12) return `${currencySymbol}${(converted/1e12).toFixed(2)}T`;
    if (Math.abs(converted) >= 1e9)  return `${currencySymbol}${(converted/1e9).toFixed(2)}B`;
    if (Math.abs(converted) >= 1e6)  return `${currencySymbol}${(converted/1e6).toFixed(2)}M`;
    return `${currencySymbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  return { ...state, convert, fmt, refetch: () => fetchRate(fromCurrency, toCurrency) };
}
