import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Research | KMY Capital',
  description: 'KMY Capital equity research — DCF models, three statement analysis, CCA, and investment writeups.',
};

const COVERAGE = [
  {
    ticker: 'AVGO',
    name: 'Broadcom Inc.',
    sector: 'Technology · Semiconductors',
    description: "Three statement model, DCF valuation, and CCA analysis covering Broadcom's semiconductor and infrastructure software segments.",
    docs: [{ label: 'Full Analysis Folder', type: 'folder', url: 'https://drive.google.com/drive/folders/1V3cQppv3wIxZnj70qg8SyeOsQIv0kZPm' }],
    color: '#C9A84C',
  },
  {
    ticker: 'COST',
    name: 'Costco Wholesale Corp.',
    sector: 'Consumer Staples · Retail',
    description: "Financial model and valuation analysis of Costco's membership-driven retail business and growth outlook.",
    docs: [{ label: 'Full Analysis Folder', type: 'folder', url: 'https://drive.google.com/drive/folders/1atzY5DbQGqVup9Uf9vdOebHFmYvPoLyh' }],
    color: '#2E86C1',
  },
  {
    ticker: 'DUOL',
    name: 'Duolingo Inc.',
    sector: 'Technology · EdTech',
    description: "Three statement model and DCF covering Duolingo's subscription growth, DAU trends, and path to profitability.",
    docs: [{ label: 'Full Analysis Folder', type: 'folder', url: 'https://drive.google.com/drive/folders/1ss-E7SjS4BBDDmW4-Sv99QC2Hy_L0e6W' }],
    color: '#1D9E75',
  },
  {
    ticker: 'KMY',
    name: 'KMY Analysis Website',
    sector: 'Internal · Platform Research',
    description: 'KMY Capital internal analysis and research platform documentation.',
    docs: [{ label: 'Full Analysis Folder', type: 'folder', url: 'https://drive.google.com/drive/folders/1JLs-cXSEJSHgxpNCD6jN-IJeAoTeHsnH' }],
    color: '#534AB7',
  },
  {
    ticker: 'MU',
    name: 'Micron Technology Inc.',
    sector: 'Technology · Semiconductors',
    description: "Comprehensive three statement model, DCF, CCA, and balance sheet assumptions for Micron's DRAM and NAND business.",
    docs: [{ label: 'Full Analysis Folder', type: 'folder', url: 'https://drive.google.com/drive/folders/1fYMc-iaKuIyskfvhnPmBNi8IPX1tnJtN' }],
    color: '#C0392B',
  },
  {
    ticker: 'NFLX',
    name: 'Netflix Inc.',
    sector: 'Communication Services · Streaming',
    description: "DCF valuation and operating model covering Netflix's global streaming growth, ad-supported tier, and content investment.",
    docs: [{ label: 'Full Analysis Folder', type: 'folder', url: 'https://drive.google.com/drive/folders/1cFKSaHkgplKrz9YkOYq9dtLL_R95xD4S' }],
    color: '#E50914',
  },
  {
    ticker: 'SPOT',
    name: 'Spotify Technology S.A.',
    sector: 'Communication Services · Audio Streaming',
    description: "Three statement model and valuation covering Spotify's MAU growth, gross margin expansion, and podcasting strategy.",
    docs: [{ label: 'Full Analysis Folder', type: 'folder', url: 'https://drive.google.com/drive/folders/1OXK-6YAYSpVNBd8sjdhNQDahkT0RjM4q' }],
    color: '#1DB954',
  },
  {
    ticker: 'MSFT',
    name: 'Microsoft / Activision Merger',
    sector: 'Technology · M&A Analysis',
    description: 'Group analysis of the Microsoft-Activision Blizzard acquisition including NET merger modeling and synergy assumptions.',
    docs: [{ label: 'Merger Model (XLSX)', type: 'xlsx', url: 'https://docs.google.com/spreadsheets/d/1xkxlKzWG8HAfHqObCDuaYRyQfvyf8qlf/edit' }],
    color: '#00A4EF',
  },
];

const DOC_ICONS: Record<string, string> = { folder: '📁', xlsx: '📊', docx: '📄', pdf: '📋' };

export default function ResearchPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <section style={{ position: 'relative', overflow: 'hidden', minHeight: 240 }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/taipei.jpg)', backgroundSize: 'cover', backgroundPosition: 'center 50%', filter: 'brightness(0.28)', zIndex: 0 }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'var(--gold)', zIndex: 2 }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto', padding: '72px 32px 52px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.18em', textTransform: 'uppercase' }}>Equity Research</span>
          </div>
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(28px, 4vw, 46px)', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.15, marginBottom: 12 }}>Coverage Universe</h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', maxWidth: 520, lineHeight: 1.7 }}>Three statement models, DCF valuations, CCA analysis, and investment writeups across KMY Capital&apos;s equity coverage. All models updated on Google Drive.</p>
        </div>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, background: 'linear-gradient(to bottom, transparent, var(--bg))', zIndex: 1 }} />
      </section>

      <section style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 32px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {[{ val: String(COVERAGE.length), label: 'Companies Covered' }, { val: '3-Statement', label: 'Model Type' }, { val: 'DCF + CCA', label: 'Valuation Methods' }, { val: 'Live', label: 'Google Drive Sync' }].map((item, i, arr) => (
            <div key={item.label} style={{ padding: '22px 24px', textAlign: 'center', borderRight: i < arr.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 22, fontWeight: 700, color: 'var(--gold)', marginBottom: 4 }}>{item.val}</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.09em', textTransform: 'uppercase', fontWeight: 600 }}>{item.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 32px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {COVERAGE.map((co) => (
            <div key={co.ticker} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '20px 22px 16px', borderBottom: '1px solid var(--border)', background: `linear-gradient(135deg, ${co.color}12, transparent)` }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ background: co.color + '20', border: `1px solid ${co.color}40`, borderRadius: 8, padding: '6px 14px', fontSize: 15, fontWeight: 800, color: co.color, letterSpacing: '0.05em' }}>{co.ticker}</div>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 20, background: 'var(--low-bg)', color: 'var(--low)', border: '1px solid var(--low-border)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Active</span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>{co.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10 }}>{co.sector}</div>
                <div style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.65 }}>{co.description}</div>
              </div>
              <div style={{ padding: '14px 22px 18px', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Research Documents</div>
                {co.docs.map((doc) => (
                  <a key={doc.label} href={doc.url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', background: 'var(--surface-alt)', border: '1px solid var(--border-light)', borderRadius: 9, textDecoration: 'none' }}>
                    <span style={{ fontSize: 16, flexShrink: 0 }}>{DOC_ICONS[doc.type] || '📄'}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', flex: 1 }}>{doc.label}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>↗</span>
                  </a>
                ))}
                <a href={`/terminal?ticker=${co.ticker}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', background: co.color + '10', border: `1px solid ${co.color}30`, borderRadius: 9, textDecoration: 'none', marginTop: 2 }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>📈</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: co.color, flex: 1 }}>Open in Terminal</span>
                  <span style={{ fontSize: 11, color: co.color, opacity: 0.7 }}>→</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 32px 56px' }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 5 }}>More research coming soon</div>
            <div style={{ fontSize: 13, color: 'var(--text-sub)' }}>New coverage reports are added as analysis is completed. Follow KMY Capital on LinkedIn for updates.</div>
          </div>
          <a href="https://www.linkedin.com/company/kmy-capital/" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#0A66C2', color: '#fff', padding: '9px 18px', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none', flexShrink: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
            Follow on LinkedIn
          </a>
        </div>
      </section>

      <div style={{ borderTop: '1px solid var(--border)', padding: '20px 32px', textAlign: 'center', fontSize: 11, color: 'var(--text-muted)' }}>
        KMY Capital Financial Research LLC · Research and educational purposes only · Not investment advice
      </div>
    </div>
  );
}
