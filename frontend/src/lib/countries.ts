// Country configuration for KMY Capital international terminal
// Yahoo Finance suffix mapping + exchange info + currency

export interface Country {
  code: string;          // ISO 2-letter
  name: string;
  flag: string;
  suffix: string;        // Yahoo Finance suffix (empty = US)
  currency: string;      // ISO 4217
  currencySymbol: string;
  exchange: string;
  yahooSupported: boolean;
  macroSource: string | null; // null = key required or unavailable
}

export const COUNTRIES: Country[] = [
  { code: 'US', name: 'United States',   flag: '🇺🇸', suffix: '',     currency: 'USD', currencySymbol: '$',  exchange: 'NYSE/NASDAQ',  yahooSupported: true, macroSource: 'FRED' },
  { code: 'CN', name: 'China',           flag: '🇨🇳', suffix: '.SS',  currency: 'CNY', currencySymbol: '¥',  exchange: 'Shanghai',     yahooSupported: true, macroSource: null },
  { code: 'DE', name: 'Germany',         flag: '🇩🇪', suffix: '.DE',  currency: 'EUR', currencySymbol: '€',  exchange: 'XETRA',        yahooSupported: true, macroSource: 'ECB' },
  { code: 'JP', name: 'Japan',           flag: '🇯🇵', suffix: '.T',   currency: 'JPY', currencySymbol: '¥',  exchange: 'TSE',          yahooSupported: true, macroSource: null },
  { code: 'GB', name: 'United Kingdom',  flag: '🇬🇧', suffix: '.L',   currency: 'GBP', currencySymbol: '£',  exchange: 'LSE',          yahooSupported: true, macroSource: 'ONS' },
  { code: 'IN', name: 'India',           flag: '🇮🇳', suffix: '.NS',  currency: 'INR', currencySymbol: '₹',  exchange: 'NSE',          yahooSupported: true, macroSource: null },
  { code: 'FR', name: 'France',          flag: '🇫🇷', suffix: '.PA',  currency: 'EUR', currencySymbol: '€',  exchange: 'Euronext Paris',yahooSupported: true, macroSource: 'ECB' },
  { code: 'IT', name: 'Italy',           flag: '🇮🇹', suffix: '.MI',  currency: 'EUR', currencySymbol: '€',  exchange: 'Borsa Italiana',yahooSupported: true, macroSource: 'ECB' },
  { code: 'BR', name: 'Brazil',          flag: '🇧🇷', suffix: '.SA',  currency: 'BRL', currencySymbol: 'R$', exchange: 'B3',           yahooSupported: true, macroSource: 'BCB' },
  { code: 'CA', name: 'Canada',          flag: '🇨🇦', suffix: '.TO',  currency: 'CAD', currencySymbol: 'C$', exchange: 'TSX',          yahooSupported: true, macroSource: 'StatsCAN' },
  { code: 'AU', name: 'Australia',       flag: '🇦🇺', suffix: '.AX',  currency: 'AUD', currencySymbol: 'A$', exchange: 'ASX',          yahooSupported: true, macroSource: 'ABS' },
  { code: 'MX', name: 'Mexico',          flag: '🇲🇽', suffix: '.MX',  currency: 'MXN', currencySymbol: '$',  exchange: 'BMV',          yahooSupported: true, macroSource: null },
  { code: 'ES', name: 'Spain',           flag: '🇪🇸', suffix: '.MC',  currency: 'EUR', currencySymbol: '€',  exchange: 'BME',          yahooSupported: true, macroSource: 'ECB' },
  { code: 'KR', name: 'South Korea',     flag: '🇰🇷', suffix: '.KS',  currency: 'KRW', currencySymbol: '₩',  exchange: 'KRX',          yahooSupported: true, macroSource: null },
  { code: 'ID', name: 'Indonesia',       flag: '🇮🇩', suffix: '.JK',  currency: 'IDR', currencySymbol: 'Rp', exchange: 'IDX',          yahooSupported: true, macroSource: null },
  { code: 'NL', name: 'Netherlands',     flag: '🇳🇱', suffix: '.AS',  currency: 'EUR', currencySymbol: '€',  exchange: 'Euronext AMS', yahooSupported: true, macroSource: 'ECB' },
  { code: 'SA', name: 'Saudi Arabia',    flag: '🇸🇦', suffix: '.SR',  currency: 'SAR', currencySymbol: '﷼',  exchange: 'Tadawul',      yahooSupported: true, macroSource: null },
  { code: 'CH', name: 'Switzerland',     flag: '🇨🇭', suffix: '.SW',  currency: 'CHF', currencySymbol: 'Fr', exchange: 'SIX',          yahooSupported: true, macroSource: 'SFSO' },
  { code: 'TW', name: 'Taiwan',          flag: '🇹🇼', suffix: '.TW',  currency: 'TWD', currencySymbol: 'NT$',exchange: 'TWSE',         yahooSupported: true, macroSource: null },
  { code: 'IE', name: 'Ireland',         flag: '🇮🇪', suffix: '.IR',  currency: 'EUR', currencySymbol: '€',  exchange: 'Euronext Dublin',yahooSupported: true, macroSource: 'ECB' },
  { code: 'BE', name: 'Belgium',         flag: '🇧🇪', suffix: '.BR',  currency: 'EUR', currencySymbol: '€',  exchange: 'Euronext BRU', yahooSupported: true, macroSource: 'ECB' },
  { code: 'SE', name: 'Sweden',          flag: '🇸🇪', suffix: '.ST',  currency: 'SEK', currencySymbol: 'kr', exchange: 'Nasdaq OMX',   yahooSupported: true, macroSource: 'SCB' },
  { code: 'IL', name: 'Israel',          flag: '🇮🇱', suffix: '.TA',  currency: 'ILS', currencySymbol: '₪',  exchange: 'TASE',         yahooSupported: true, macroSource: 'CBS_IL' },
  { code: 'SG', name: 'Singapore',       flag: '🇸🇬', suffix: '.SI',  currency: 'SGD', currencySymbol: 'S$', exchange: 'SGX',          yahooSupported: true, macroSource: null },
  { code: 'AT', name: 'Austria',         flag: '🇦🇹', suffix: '.VI',  currency: 'EUR', currencySymbol: '€',  exchange: 'Vienna',       yahooSupported: true, macroSource: 'ECB' },
  { code: 'AE', name: 'UAE',             flag: '🇦🇪', suffix: '.AD',  currency: 'AED', currencySymbol: 'د.إ',exchange: 'ADX',          yahooSupported: true, macroSource: null },
  { code: 'NO', name: 'Norway',          flag: '🇳🇴', suffix: '.OL',  currency: 'NOK', currencySymbol: 'kr', exchange: 'Oslo Børs',    yahooSupported: true, macroSource: 'SSB' },
  { code: 'TH', name: 'Thailand',        flag: '🇹🇭', suffix: '.BK',  currency: 'THB', currencySymbol: '฿',  exchange: 'SET',          yahooSupported: true, macroSource: null },
  { code: 'MY', name: 'Malaysia',        flag: '🇲🇾', suffix: '.KL',  currency: 'MYR', currencySymbol: 'RM', exchange: 'Bursa',        yahooSupported: true, macroSource: 'DOSM' },
  { code: 'PH', name: 'Philippines',     flag: '🇵🇭', suffix: '.PS',  currency: 'PHP', currencySymbol: '₱',  exchange: 'PSE',          yahooSupported: true, macroSource: null },
  { code: 'DK', name: 'Denmark',         flag: '🇩🇰', suffix: '.CO',  currency: 'DKK', currencySymbol: 'kr', exchange: 'Nasdaq CPH',   yahooSupported: true, macroSource: 'DST' },
  { code: 'ZA', name: 'South Africa',    flag: '🇿🇦', suffix: '.JO',  currency: 'ZAR', currencySymbol: 'R',  exchange: 'JSE',          yahooSupported: true, macroSource: 'StatsSA' },
  { code: 'HK', name: 'Hong Kong',       flag: '🇭🇰', suffix: '.HK',  currency: 'HKD', currencySymbol: 'HK$',exchange: 'HKEX',         yahooSupported: true, macroSource: 'CSD_HK' },
  { code: 'TR', name: 'Turkey',          flag: '🇹🇷', suffix: '.IS',  currency: 'TRY', currencySymbol: '₺',  exchange: 'BIST',         yahooSupported: true, macroSource: null },
  { code: 'AR', name: 'Argentina',       flag: '🇦🇷', suffix: '.BA',  currency: 'ARS', currencySymbol: '$',  exchange: 'BCBA',         yahooSupported: true, macroSource: null },
];

// Lookup maps
export const COUNTRY_BY_CODE = Object.fromEntries(COUNTRIES.map(c => [c.code, c]));
export const COUNTRY_BY_SUFFIX = Object.fromEntries(COUNTRIES.map(c => [c.suffix, c]));

// Suffixes that are unambiguous by format
// e.g. all-numeric = Taiwan (.TW), ends in .T = Japan, etc.
export function detectCountryFromTicker(rawTicker: string): { ticker: string; country: Country; ambiguous: boolean } {
  const upper = rawTicker.trim().toUpperCase();

  // Already has explicit suffix
  const dotIdx = upper.lastIndexOf('.');
  if (dotIdx > 0) {
    const suffix = upper.slice(dotIdx); // e.g. ".TW"
    const country = COUNTRIES.find(c => c.suffix.toUpperCase() === suffix);
    if (country) return { ticker: upper, country, ambiguous: false };
  }

  // All-numeric → Taiwan (TWSE)
  if (/^\d+$/.test(upper)) {
    return { ticker: `${upper}.TW`, country: COUNTRY_BY_CODE['TW'], ambiguous: false };
  }

  // Pure numeric with leading zero patterns (HK stocks like 0700)
  if (/^\d{4}$/.test(upper) && upper.startsWith('0')) {
    return { ticker: `${upper}.HK`, country: COUNTRY_BY_CODE['HK'], ambiguous: false };
  }

  // Default to US — collision detection handled separately
  return { ticker: upper, country: COUNTRY_BY_CODE['US'], ambiguous: false };
}

// Major currencies for the converter dropdown
export const DISPLAY_CURRENCIES = [
  { code: 'USD', symbol: '$',   name: 'US Dollar' },
  { code: 'EUR', symbol: '€',   name: 'Euro' },
  { code: 'GBP', symbol: '£',   name: 'British Pound' },
  { code: 'JPY', symbol: '¥',   name: 'Japanese Yen' },
  { code: 'CNY', symbol: '¥',   name: 'Chinese Yuan' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar' },
  { code: 'TWD', symbol: 'NT$', name: 'New Taiwan Dollar' },
  { code: 'KRW', symbol: '₩',   name: 'Korean Won' },
  { code: 'SGD', symbol: 'S$',  name: 'Singapore Dollar' },
  { code: 'AUD', symbol: 'A$',  name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$',  name: 'Canadian Dollar' },
  { code: 'CHF', symbol: 'Fr',  name: 'Swiss Franc' },
  { code: 'INR', symbol: '₹',   name: 'Indian Rupee' },
  { code: 'BRL', symbol: 'R$',  name: 'Brazilian Real' },
  { code: 'SEK', symbol: 'kr',  name: 'Swedish Krona' },
  { code: 'NOK', symbol: 'kr',  name: 'Norwegian Krone' },
  { code: 'DKK', symbol: 'kr',  name: 'Danish Krone' },
  { code: 'ILS', symbol: '₪',   name: 'Israeli Shekel' },
  { code: 'ZAR', symbol: 'R',   name: 'South African Rand' },
  { code: 'MYR', symbol: 'RM',  name: 'Malaysian Ringgit' },
  { code: 'THB', symbol: '฿',   name: 'Thai Baht' },
  { code: 'IDR', symbol: 'Rp',  name: 'Indonesian Rupiah' },
  { code: 'PHP', symbol: '₱',   name: 'Philippine Peso' },
  { code: 'TRY', symbol: '₺',   name: 'Turkish Lira' },
  { code: 'ARS', symbol: '$',   name: 'Argentine Peso' },
  { code: 'MXN', symbol: '$',   name: 'Mexican Peso' },
  { code: 'SAR', symbol: '﷼',   name: 'Saudi Riyal' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
];
