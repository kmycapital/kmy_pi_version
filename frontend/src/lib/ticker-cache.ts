// Ticker collision cache system
// Stored at /opt/kmy/kmy-platform/frontend/src/lib/ticker-cache.ts
// Backend updates JSON at /opt/kmy/quant/ticker_cache.json every 2 weeks

export interface TickerCacheEntry {
  ticker: string;           // base ticker without suffix e.g. "ING"
  countries: string[];      // ISO codes of countries where this ticker exists e.g. ["US", "NL"]
  lastChecked: string;      // ISO date string
  expiresAt: string;        // ISO date string (lastChecked + 14 days)
}

export interface TickerCache {
  version: number;
  updatedAt: string;
  duplicates: Record<string, TickerCacheEntry>;    // ticker -> entry (collisions only)
  unambiguous: Record<string, string>;             // ticker -> country code (confirmed single)
}

// Seed list of known collisions at launch
// Backend will expand this over time
export const SEED_COLLISIONS: Record<string, string[]> = {
  // ticker -> array of country codes where it exists
  'ING':  ['US', 'NL'],
  'ABN':  ['US', 'NL'],
  'ASML': ['US', 'NL'],
  'SHOP': ['US', 'CA'],
  'TD':   ['US', 'CA'],
  'RY':   ['US', 'CA'],
  'BNS':  ['US', 'CA'],
  'BMO':  ['US', 'CA'],
  'CM':   ['US', 'CA'],
  'CNQ':  ['US', 'CA'],
  'SU':   ['US', 'CA'],
  'ENB':  ['US', 'CA'],
  'TRP':  ['US', 'CA'],
  'MFC':  ['US', 'CA'],
  'SLF':  ['US', 'CA'],
  'SAP':  ['US', 'DE'],
  'SIE':  ['US', 'DE'],
  'ADS':  ['US', 'DE'],
  'HEN':  ['US', 'DE'],
  'MRK':  ['US', 'DE'],
  'ALV':  ['US', 'DE'],
  'DBK':  ['US', 'DE'],
  'VOW':  ['US', 'DE'],
  'BMW':  ['US', 'DE'],
  'BAS':  ['US', 'DE'],
  'RWE':  ['US', 'DE'],
  'DTE':  ['US', 'DE'],
  'AZN':  ['US', 'GB'],
  'GSK':  ['US', 'GB'],
  'BP':   ['US', 'GB'],
  'RIO':  ['US', 'GB'],
  'BHP':  ['US', 'AU'],
  'CBA':  ['US', 'AU'],
  'ANZ':  ['US', 'AU'],
  'WBC':  ['US', 'AU'],
  'NAB':  ['US', 'AU'],
  'WES':  ['US', 'AU'],
  'CSL':  ['US', 'AU'],
  'TLS':  ['US', 'AU'],
  'BARC': ['US', 'GB'],
  'LLOY': ['US', 'GB'],
  'HSBA': ['US', 'GB'],
  'VOD':  ['US', 'GB'],
  'BT':   ['US', 'GB'],
  'GLEN': ['US', 'GB'],
  'AAL':  ['US', 'GB'],
  'PRU':  ['US', 'GB'],
  'ABB':  ['US', 'CH'],
  'NESN': ['US', 'CH'],
  'ROG':  ['US', 'CH'],
  'NOVN': ['US', 'CH'],
  'UBSG': ['US', 'CH'],
  'CSGN': ['US', 'CH'],
  'LIN':  ['US', 'DE'],
  'AIR':  ['US', 'FR'],
  'BNP':  ['US', 'FR'],
  'SAN':  ['US', 'ES', 'FR'],
  'ENEL': ['US', 'IT'],
  'ENI':  ['US', 'IT'],
  'UCG':  ['US', 'IT'],
  'ISP':  ['US', 'IT'],
  'TIT':  ['US', 'IT'],
  'BABA': ['US', 'HK'],
  'JD':   ['US', 'HK'],
  'NIO':  ['US', 'HK'],
  'LI':   ['US', 'HK'],
  'XPEV': ['US', 'HK'],
  'TSM':  ['US', 'TW'],
  'UMC':  ['US', 'TW'],
  'ASX':  ['US', 'TW'],
  'HMC':  ['US', 'JP'],
  'TM':   ['US', 'JP'],
  'SNE':  ['US', 'JP'],
  'SONY': ['US', 'JP'],
  'SBS':  ['US', 'JP', 'KR'],
  'KB':   ['US', 'KR'],
  'SHG':  ['US', 'KR'],
  'PKX':  ['US', 'KR'],
  'HDB':  ['US', 'IN'],
  'IBN':  ['US', 'IN'],
  'WIT':  ['US', 'IN'],
  'INFY': ['US', 'IN'],
  'TTM':  ['US', 'IN'],
  'VALE': ['US', 'BR'],
  'PBR':  ['US', 'BR'],
  'BBD':  ['US', 'BR'],
  'CIG':  ['US', 'BR'],
  'SID':  ['US', 'BR'],
};

export function isExpired(entry: TickerCacheEntry): boolean {
  return new Date() > new Date(entry.expiresAt);
}

export function makeExpiry(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString();
}

export function checkCollision(ticker: string, cache: TickerCache | null): string[] | null {
  const upper = ticker.toUpperCase();

  // Check live cache first
  if (cache?.duplicates[upper] && !isExpired(cache.duplicates[upper])) {
    return cache.duplicates[upper].countries;
  }

  // Fall back to seed list
  return SEED_COLLISIONS[upper] || null;
}
