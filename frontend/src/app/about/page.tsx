import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About & Contact | KMY Capital',
  description: 'About KMY Capital Financial Research LLC — firm overview, investment approach, and contact.',
};

const EXCHANGES = [
  '🇺🇸 NYSE/NASDAQ', '🇬🇧 LSE', '🇯🇵 TSE', '🇩🇪 XETRA', '🇨🇳 Shanghai',
  '🇭🇰 HKEX', '🇹🇼 TWSE', '🇮🇳 NSE', '🇰🇷 KRX', '🇨🇦 TSX',
  '🇦🇺 ASX', '🇫🇷 Euronext Paris', '🇧🇷 B3', '🇸🇬 SGX', '🇨🇭 SIX',
  '🇸🇦 Tadawul', '🇦🇪 ADX', '🇳🇴 Oslo Børs', '🇸🇪 Nasdaq OMX', '🇮🇱 TASE',
];

export default function AboutPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Header */}
      <section style={{ position: 'relative', overflow: 'hidden', minHeight: 240 }}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'url(/taipei.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center 70%',
          filter: 'brightness(0.28)',
          zIndex: 0,
        }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'var(--gold)', zIndex: 2 }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto', padding: '72px 32px 52px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.18em', textTransform: 'uppercase' }}>KMY Capital</span>
          </div>
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(28px, 4vw, 46px)', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.15 }}>
            About & Contact
          </h1>
        </div>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 50, background: 'linear-gradient(to bottom, transparent, var(--bg))', zIndex: 1 }} />
      </section>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 32px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32, alignItems: 'start' }}>

          {/* Left — firm info */}
          <div>
            {/* About the firm */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '36px 32px', marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <div style={{ width: 28, height: 1, background: 'var(--gold)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>The Firm</span>
              </div>
              <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 16, lineHeight: 1.2 }}>
                KMY Capital Financial Research LLC
              </h2>
              <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.8, marginBottom: 14 }}>
                KMY Capital is an independent financial research firm founded by three researchers from Taiwan.
                We apply systematic, factor-based analysis to equity markets with a focus on transparency,
                reproducibility, and evidence-based methodology.
              </p>
              <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.8, marginBottom: 14 }}>
                Our research platform provides institutional-quality tools — quantitative alpha signals,
                macro event calendars, and DCF analysis — without the cost of traditional sell-side research
                or the conflicts that come with it.
              </p>
              <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.8 }}>
                The team brings together expertise across software engineering and platform infrastructure (UIUC),
                financial strategy and capital management (NYU Stern), and advanced quantitative research in
                stochastic control and mean field games (Princeton ORFE). That breadth is reflected directly
                in the platform — built end-to-end by the founders, from the AWS EC2 backend to the research terminal.
              </p>
            </div>

            {/* Three pillars */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 24 }}>
              {[
                { icon: '🎯', title: 'Mission', body: 'Democratize institutional-grade quantitative research through transparent, openly documented methodology.' },
                { icon: '📊', title: 'Approach', body: 'Factor-based, systematic investing. Every signal is IC-tested and walk-forward validated before use.' },
                { icon: '🏛️', title: 'Values', body: 'Process over prediction. Risk management as a first-class input. No conflicts, no compromises.' },
              ].map(item => (
                <div key={item.title} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '22px 18px' }}>
                  <div style={{ fontSize: 20, marginBottom: 10 }}>{item.icon}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.65 }}>{item.body}</div>
                </div>
              ))}
            </div>

            {/* Research Terminal */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '36px 32px', marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <div style={{ width: 28, height: 1, background: 'var(--gold)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Research Terminal</span>
              </div>
              <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 14 }}>
                Five-Factor Model. Global Coverage.
              </h3>
              <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.8, marginBottom: 16 }}>
                The KMY Research Terminal runs a five-factor composite alpha model across any equity ticker on 30+ major exchanges worldwide.
                Coverage extends well beyond the S&P 500 — analysts can run signals on stocks listed in Japan, the UK, Germany, Taiwan, Hong Kong,
                India, South Korea, and more, all with live currency conversion via Frankfurter.app.
              </p>
              <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.8, marginBottom: 20 }}>
                The five factors — 12-1 month momentum, moving average regime filter, earnings yield, gross profitability, and inverted short interest —
                are combined into a composite z-score, IC-tested, and walk-forward validated. Every parameter is adjustable in real time through
                the terminal's control panel.
              </p>
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>
                  Supported Exchanges
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {EXCHANGES.map(ex => (
                    <span key={ex} style={{
                      fontSize: 11, fontWeight: 600, padding: '4px 12px',
                      background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.25)',
                      borderRadius: 20, color: 'var(--text-sub)',
                    }}>{ex}</span>
                  ))}
                  <span style={{
                    fontSize: 11, fontWeight: 600, padding: '4px 12px',
                    background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.4)',
                    borderRadius: 20, color: 'var(--gold)',
                  }}>+ more</span>
                </div>
              </div>
              <div style={{ marginTop: 20 }}>
                <Link href="/terminal" style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: 'var(--gold)', color: '#1A1E2E', padding: '9px 20px',
                  borderRadius: 8, fontSize: 12, fontWeight: 800,
                  textDecoration: 'none', letterSpacing: '0.04em', textTransform: 'uppercase',
                }}>
                  Open Terminal →
                </Link>
              </div>
            </div>

            {/* Disclaimer */}
            <div style={{
              background: 'var(--surface-alt)', border: '1px solid var(--border)',
              borderRadius: 10, padding: '16px 20px',
              fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7,
            }}>
              <strong style={{ color: 'var(--text-sub)' }}>Disclaimer:</strong> All content produced by KMY Capital Financial Research LLC
              is for research and educational purposes only and does not constitute investment advice.
              Past performance does not guarantee future results. Always consult a qualified financial
              professional before making investment decisions.
            </div>
          </div>

          {/* Right — contact card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '28px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <div style={{ width: 28, height: 1, background: 'var(--gold)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Contact</span>
              </div>

              {/* LinkedIn */}
              <a
                href="https://www.linkedin.com/company/kmy-capital/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
                  background: '#0A66C220', border: '1px solid #0A66C240',
                  borderRadius: 10, textDecoration: 'none', marginBottom: 12,
                }}
              >
                <div style={{
                  width: 38, height: 38, borderRadius: 8, background: '#0A66C2',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>KMY Capital on LinkedIn</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>linkedin.com/company/kmy-capital</div>
                </div>
              </a>

              {/* Website */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
                background: 'var(--surface-alt)', border: '1px solid var(--border)',
                borderRadius: 10, marginBottom: 12,
              }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 8, background: 'rgba(201,168,76,0.15)',
                  border: '1px solid rgba(201,168,76,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  fontSize: 16,
                }}>🌐</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>kmycapital.uk</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Research platform</div>
                </div>
              </div>

              {/* Location */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
                background: 'var(--surface-alt)', border: '1px solid var(--border)',
                borderRadius: 10,
              }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 8, background: 'var(--surface-alt)',
                  border: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  fontSize: 16,
                }}>📍</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Taiwan & Global</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Founded in Taipei, serving global markets</div>
                </div>
              </div>
            </div>

            {/* Team snapshot */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '28px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 28, height: 1, background: 'var(--gold)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>The Team</span>
              </div>
              {[
                { name: 'Jonathan Yang', role: 'Co-Founder & Engineer', school: 'UIUC · BS Finance & Data Science' },
                { name: 'John Mai', role: 'Founder & CFO', school: 'NYU Stern · Finance & Data Science' },
                { name: 'Charlie Ku', role: 'Co-Founder & Quant Researcher', school: 'Princeton · ORFE' },
              ].map((person, i, arr) => (
                <div key={person.name} style={{
                  paddingBottom: i < arr.length - 1 ? 14 : 0,
                  marginBottom: i < arr.length - 1 ? 14 : 0,
                  borderBottom: i < arr.length - 1 ? '1px solid var(--border)' : 'none',
                }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{person.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 600, marginTop: 2 }}>{person.role}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{person.school}</div>
                </div>
              ))}
              <Link href="/founders" style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                marginTop: 18, color: 'var(--gold)', fontSize: 12, fontWeight: 700,
                textDecoration: 'none', letterSpacing: '0.04em',
              }}>
                Full profiles →
              </Link>
            </div>

            {/* Meet founders card */}
            <div style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 16, padding: '24px',
              backgroundImage: 'url(/taipei.jpg)',
              backgroundSize: 'cover', backgroundPosition: 'center',
              position: 'relative', overflow: 'hidden', minHeight: 180,
            }}>
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,12,26,0.82)' }} />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Meet the Team</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', lineHeight: 1.65, marginBottom: 18 }}>
                  Learn about the three founders behind KMY Capital — their backgrounds, research, and individual areas of focus.
                </div>
                <Link href="/founders" style={{
                  display: 'inline-block', background: 'var(--gold)', color: '#1A1E2E',
                  padding: '8px 18px', borderRadius: 7, fontSize: 12, fontWeight: 800,
                  textDecoration: 'none', letterSpacing: '0.05em', textTransform: 'uppercase',
                }}>View Founders</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
