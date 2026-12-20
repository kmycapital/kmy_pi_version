import Link from 'next/link';
import type { Metadata } from 'next';
import FeatureCard from '@/components/ui/FeatureCard';

export const metadata: Metadata = {
  title: 'KMY Capital | Financial Research LLC',
  description: 'KMY Capital Financial Research LLC — independent quantitative equity research and systematic investment analysis.',
};

const FEATURES = [
  {
    href: '/terminal',
    icon: '📈',
    title: 'Research Terminal',
    desc: 'Quantitative alpha signals — momentum, short interest, earnings yield, gross profitability. Composite z-score with regime filtering across global equity markets spanning 30+ exchanges worldwide.',
    badge: 'Live',
    badgeColor: '#1D9E75',
  },
  {
    href: '/calendar',
    icon: '📅',
    title: 'Events Calendar',
    desc: 'Earnings reports and macro events unified in one calendar. FOMC, CPI, NFP, PCE — classified by market impact with pre and post-market timing.',
    badge: 'Live',
    badgeColor: '#1D9E75',
  },
  {
    href: '/research',
    icon: '🔬',
    title: 'Research & DCF',
    desc: 'Discounted cash flow models, sector analysis, and investment outlook. Walk-forward validated with realistic transaction cost models.',
    badge: 'Coming Soon',
    badgeColor: '#C9A84C',
  },
];

const PHILOSOPHY = [
  {
    number: '01',
    title: 'Process Over Prediction',
    body: 'Durable alpha comes from disciplined, repeatable systems — not from forecasting. Every factor in our composite model is IC-tested and walk-forward validated before deployment.',
  },
  {
    number: '02',
    title: 'Transparency by Design',
    body: 'We document every hypothesis, every factor weight change, and every backtest assumption. Our research process is an open book — for ourselves and for anyone who relies on our work.',
  },
  {
    number: '03',
    title: 'Risk as a First-Class Input',
    body: 'Position sizing and drawdown management are not afterthoughts. Half-Kelly sizing, regime filters, and gross profitability screens are embedded directly into the signal architecture.',
  },
  {
    number: '04',
    title: 'Independent and Unconflicted',
    body: 'KMY Capital carries no sell-side obligations, no advertiser relationships, and no incentive to recommend anything other than what our models indicate.',
  },
];

const EXCHANGES = [
  { flag: '🇺🇸', name: 'NYSE / NASDAQ' },
  { flag: '🇬🇧', name: 'LSE' },
  { flag: '🇯🇵', name: 'TSE' },
  { flag: '🇩🇪', name: 'XETRA' },
  { flag: '🇨🇳', name: 'Shanghai' },
  { flag: '🇭🇰', name: 'HKEX' },
  { flag: '🇹🇼', name: 'TWSE' },
  { flag: '🇮🇳', name: 'NSE' },
  { flag: '🇰🇷', name: 'KRX' },
  { flag: '🇨🇦', name: 'TSX' },
  { flag: '🇦🇺', name: 'ASX' },
  { flag: '🇫🇷', name: 'Euronext Paris' },
  { flag: '🇧🇷', name: 'B3' },
  { flag: '🇸🇬', name: 'SGX' },
  { flag: '🇨🇭', name: 'SIX' },
  { flag: '🇸🇦', name: 'Tadawul' },
  { flag: '🇦🇪', name: 'ADX' },
  { flag: '🇳🇴', name: 'Oslo Børs' },
  { flag: '🇸🇪', name: 'Nasdaq OMX' },
  { flag: '🇮🇱', name: 'TASE' },
];

export default function HomePage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Hero */}
      <section style={{ position: 'relative', overflow: 'hidden', minHeight: 580 }}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'url(/taipei.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center 60%',
          filter: 'brightness(0.32)',
          zIndex: 0,
        }} />
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          height: 3, background: 'var(--gold)', zIndex: 2,
        }} />
        <div style={{
          position: 'relative', zIndex: 1,
          maxWidth: 1100, margin: '0 auto',
          padding: '100px 32px 80px',
        }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
              Independent Financial Research
            </span>
          </div>
          <h1 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 'clamp(36px, 5.5vw, 64px)',
            fontWeight: 700, color: '#FFFFFF', lineHeight: 1.12,
            marginBottom: 22, maxWidth: 700,
          }}>
            Systematic Research.<br />
            <span style={{ color: 'var(--gold)' }}>Evidence-Based</span> Alpha.
          </h1>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.72)', lineHeight: 1.75, maxWidth: 540, marginBottom: 40 }}>
            KMY Capital Financial Research LLC is an independent quantitative research firm
            applying institutional-grade factor analysis and systematic signal generation
            to equity markets across 30+ global exchanges.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/terminal" style={{
              display: 'inline-block', background: 'var(--gold)', color: '#1A1E2E',
              padding: '12px 30px', borderRadius: 8, fontWeight: 800, fontSize: 13,
              textDecoration: 'none', letterSpacing: '0.04em', textTransform: 'uppercase',
            }}>Open Terminal</Link>
            <Link href="/founders" style={{
              display: 'inline-block', background: 'transparent', color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.35)', padding: '12px 30px',
              borderRadius: 8, fontWeight: 700, fontSize: 13, textDecoration: 'none',
              letterSpacing: '0.04em', textTransform: 'uppercase',
            }}>Our Team</Link>
          </div>
        </div>
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
          background: 'linear-gradient(to bottom, transparent, var(--bg))', zIndex: 1,
        }} />
      </section>

      {/* Stats bar */}
      <section style={{ borderBottom: '1px solid var(--border)', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto', padding: '0 32px',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        }}>
          {[
            { val: '3', label: 'Co-Founders' },
            { val: '30+', label: 'Global Exchanges' },
            { val: '5-Factor', label: 'Alpha Model' },
            { val: 'Live', label: 'Currency Conversion' },
            { val: 'Systematic', label: 'Process' },
          ].map((item, i, arr) => (
            <div key={item.label} style={{
              padding: '28px 24px', textAlign: 'center',
              borderRight: i < arr.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 26, fontWeight: 700, color: 'var(--gold)', marginBottom: 5 }}>
                {item.val}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.09em', textTransform: 'uppercase', fontWeight: 600 }}>
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Coverage Universe */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '72px 32px' }}>
        <div style={{ marginBottom: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Coverage Universe</span>
          </div>
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(24px, 3.5vw, 38px)', fontWeight: 700, color: 'var(--text)', lineHeight: 1.2, marginBottom: 14 }}>
            Global Markets.<br />One Terminal.
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.75, maxWidth: 580 }}>
            Our research terminal covers any ticker across 30+ major exchanges worldwide — from NYSE and NASDAQ to the TSE, LSE, TWSE, and beyond.
            All signals run on the same five-factor model with live currency conversion via Frankfurter.app, so international equities are analyzed on equal footing with US stocks.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {EXCHANGES.map(ex => (
            <div key={ex.name} style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '7px 14px', borderRadius: 20,
              background: 'var(--surface)', border: '1px solid var(--border)',
              fontSize: 12, fontWeight: 600, color: 'var(--text-sub)',
            }}>
              <span>{ex.flag}</span>
              <span>{ex.name}</span>
            </div>
          ))}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            padding: '7px 14px', borderRadius: 20,
            background: 'rgba(201,168,76,0.10)', border: '1px solid rgba(201,168,76,0.3)',
            fontSize: 12, fontWeight: 600, color: 'var(--gold)',
          }}>
            + more
          </div>
        </div>
      </section>

      {/* Philosophy */}
      <section style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '72px 32px' }}>
          <div style={{ marginBottom: 48 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Investment Philosophy</span>
            </div>
            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(24px, 3.5vw, 38px)', fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>
              Built on Rigor.<br />Validated by Evidence.
            </h2>
          </div>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 1, border: '1px solid var(--border)', borderRadius: 16,
            overflow: 'hidden', background: 'var(--border)',
          }}>
            {PHILOSOPHY.map((p) => (
              <div key={p.number} style={{ background: 'var(--surface)', padding: '32px 28px' }}>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 36, fontWeight: 700, color: 'var(--gold)', opacity: 0.35, lineHeight: 1, marginBottom: 16 }}>
                  {p.number}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>{p.title}</div>
                <div style={{ fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.7 }}>{p.body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform features */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '72px 32px' }}>
        <div style={{ marginBottom: 48 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Research Platform</span>
          </div>
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(24px, 3.5vw, 38px)', fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>
            Institutional Tools.<br />Open Access.
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          {FEATURES.map((f) => (
            <FeatureCard key={f.href} {...f} />
          ))}
        </div>
      </section>

      {/* Team CTA */}
      <section style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '72px 32px', textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 16 }}>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Our Team</span>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
          </div>
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(22px, 3vw, 34px)', fontWeight: 700, color: 'var(--text)', marginBottom: 14 }}>
            Founded in Taiwan. Built for Global Markets.
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.75, maxWidth: 520, margin: '0 auto 30px' }}>
            KMY Capital was founded by three researchers — a software engineer and quant strategist from UIUC,
            a CFO and finance operator from NYU Stern, and a Princeton ORFE researcher specializing in mean field games.
            United by a belief that systematic, evidence-based analysis should be accessible to every investor.
          </p>
          <Link href="/founders" style={{
            display: 'inline-block', background: 'var(--accent)', color: '#fff',
            padding: '11px 28px', borderRadius: 8, fontWeight: 700, fontSize: 13,
            textDecoration: 'none', letterSpacing: '0.04em', textTransform: 'uppercase',
          }}>Meet the Founders</Link>
        </div>
      </section>

      {/* Disclaimer */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '20px 32px', textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.7, maxWidth: 700, margin: '0 auto' }}>
        ⚠️ Research and educational purposes only. Not investment advice. Past performance does not guarantee future returns. KMY Capital Financial Research LLC.
      </div>
    </div>
  );
}
