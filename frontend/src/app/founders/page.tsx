import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Founders | KMY Capital',
  description: 'Meet the co-founders of KMY Capital Financial Research LLC.',
};

const FOUNDERS = [
  {
    name: 'Jonathan Yang',
    role: 'Co-Founder & Engineer',
    photo: '/jonathan.jpg',
    bio: [
      'Jonathan is a co-founder of KMY Capital and the engineer behind the platform itself — from the site you\'re reading now to the infrastructure that powers the firm\'s quantitative research. He graduated in May 2026 with a BS in Finance and Data Science from the University of Illinois Urbana-Champaign, where he built a rigorous foundation spanning financial modeling, statistical analysis, and applied machine learning.',
      'At KMY, Jonathan serves as the software engineer responsible for all operational infrastructure — designing and developing this site, managing the firm\'s AWS EC2 environment, and overseeing the research pipeline. On the strategy side, he is the architect of KMY\'s quantitative trading research — designing and stress-testing systematic approaches that draw from game theory, market simulation, and evolutionary dynamics. His work models how trader populations adapt over time in response to shifting market information, treating markets not as static mechanisms, but as living, evolving ecosystems.',
      'Prior to KMY, Jonathan interned at DBS Bank in Taipei, contributing to the migration of critical production code from SAS to AWS PySpark and gaining direct exposure to the DBS-Citi merger across retail banking, credit, and lending operations. He also works as a Research Study Assistant at the University of Tokyo, applying deep learning and computer vision to behavioral analysis for autism prediction using OpenFace, OpenPose, and Python.',
      'Jonathan\'s intellectual interests span chess, physics, engineering, biology, and anatomy — disciplines that share a common thread: complex systems governed by underlying rules. That perspective informs how he builds at KMY, with an eye not just for what works today, but for what holds up as conditions change.',
    ],
    focus: ['Platform & Infrastructure', 'Quantitative Strategy', 'Evolutionary Market Dynamics', 'Deep Learning'],
    linkedin: 'https://www.linkedin.com/in/jonathan-yang-a348a1291/',
  },
  {
    name: 'John Mai',
    role: 'Founder & CFO',
    photo: '/john.jpg',
    bio: [
      'John is the Founder of KMY Capital and leads the firm\'s financial strategy, capital management, and investment operations — translating rigorous financial analysis and data-driven thinking into real market execution. He graduated from NYU Stern with a degree in Finance and Data Science, combining structured financial reasoning with continuous strategy refinement grounded in data.',
      'At KMY, John serves as Chief Financial Officer, overseeing the firm\'s accounts, capital flows, and overall financial structure. Beyond traditional CFO responsibilities, he plays a central role in designing, modifying, and stress-testing trading strategies across equities, futures, and options — transforming complex financial statements, market data, and macro signals into clear investment theses and executable strategies.',
      'Prior to founding KMY, John gained experience across equity research, private credit, and PwC\'s tax practice, where he worked closely with financial statements under tight deadlines. Before his finance career, he served as a squad leader in the Taiwan military, coordinating personnel and supporting operations for over 120 individuals — an experience that developed his leadership under pressure and ability to manage responsibility with discipline.',
      'Outside of work, John has served as treasurer of a table tennis club and holds a strong interest in chess — both of which reflect his inclination toward strategy, pattern recognition, and competitive thinking. He approaches markets as dynamic systems that reward discipline, adaptability, and continuous learning.',
    ],
    focus: ['Financial Strategy', 'Capital Management', 'Trading Strategy', 'Risk Management'],
    linkedin: 'https://www.linkedin.com/in/john-mai-615370288/',
  },
  {
    name: 'Charlie Ku',
    role: 'Co-Founder & Quantitative Researcher',
    photo: '/charlie.jpg',
    bio: [
      'Charlie is a researcher and quantitative developer whose work sits at the intersection of stochastic control, game theory, and the numerical methods that bring theoretical results to life. Charlie graduated with a B.S.E. in Operations Research and Financial Engineering from Princeton University, with minors in Computer Science, Mathematics, and Music. His academic foundation spans stochastic calculus, real analysis, optimization, machine learning, and game theory, and his research centers on mean field games and N-player dynamic systems, with particular focus on the convergence behavior of Nash equilibria as player populations scale.',
      'At Princeton, Charlie developed a body of theoretical and computational work extending results in the Tangpi-Touzi framework — building out numerical validation suites, proving structural properties of Jacobians at consensus equilibria, and identifying novel spectral phenomena in the noise behavior of finite-player algorithms. Beyond research, he served as Course Assistant for both COS226 (Algorithms and Data Structures) and COS445 (Economics and Computation), grading proof-based assignments spanning matching theory, auction theory, and game theory. He also interned at Academia Sinica\'s Institute of Information Science in Taipei, conducting research on streaming graph algorithms and contributing to work on semi-streaming approaches for graph girth determination.',
      'Charlie has competed internationally across multiple disciplines. He placed 4th overall at the 2024 Harvard Undergraduate Trading Competition, developing and operating quantitative trading strategies under live simulation conditions. As a teenager, he represented Taiwan at the International Economics Olympiad, placing 11th among 217 contestants from 44 countries. And long before university, he was performing at the highest levels of international piano competition — including as the youngest candidate at the Ferruccio Busoni International Piano Competition in Italy — a discipline that cultivated the same qualities his research demands: precision, pattern recognition, and the willingness to sit with hard problems until they resolve.',
      'At KMY, Charlie serves as a trading analyst focusing on developing actionable systematic strategies that balance risk and return. By combining real financial data with his past research experience, his work involves transforming theoretical results into practical solutions that deliver empirical results.',
    ],
    focus: ['Mean Field Games', 'Stochastic Control', 'Systematic Strategy', 'Numerical Methods'],
    linkedin: 'https://www.linkedin.com/in/charlieku/',
  },
];

export default function FoundersPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Hero banner with Taipei */}
      <section style={{ position: 'relative', overflow: 'hidden', minHeight: 280 }}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'url(/taipei.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center 40%',
          filter: 'brightness(0.28)',
          zIndex: 0,
        }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'var(--gold)', zIndex: 2 }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto', padding: '80px 32px 60px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
              KMY Capital
            </span>
          </div>
          <h1 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 'clamp(30px, 4.5vw, 52px)',
            fontWeight: 700, color: '#FFFFFF', lineHeight: 1.15, marginBottom: 14,
          }}>
            The Founders
          </h1>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.65)', maxWidth: 480, lineHeight: 1.7 }}>
            Three researchers from Taiwan building systematic, evidence-based investment
            tools for the modern investor.
          </p>
        </div>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, background: 'linear-gradient(to bottom, transparent, var(--bg))', zIndex: 1 }} />
      </section>

      {/* Founders grid */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '56px 32px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {FOUNDERS.map((founder, idx) => (
            <div key={founder.name} style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 18,
              overflow: 'hidden',
              padding: '36px',
            }}>
              <div style={{ overflow: 'hidden' }}>
                {/* Photo floated left or right alternating */}
                <div style={{
                  float: idx % 2 === 0 ? 'left' : 'right',
                  width: 380,
                  marginRight: idx % 2 === 0 ? 32 : 0,
                  marginLeft: idx % 2 === 0 ? 0 : 32,
                  marginBottom: 16,
                  borderRadius: 12,
                  overflow: 'hidden',
                  flexShrink: 0,
                }}>
                  <img
                    src={founder.photo}
                    alt={founder.name}
                    style={{
                      width: '100%',
                      height: 460,
                      display: 'block',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                    }}
                  />
                  <div style={{ padding: '10px 14px', background: 'var(--surface-alt)', borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)', fontFamily: "'Playfair Display', Georgia, serif" }}>{founder.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 2 }}>{founder.role}</div>
                  </div>
                </div>

                {/* Gold accent + bio text flows around photo */}
                <div style={{ width: 40, height: 2, background: 'var(--gold)', marginBottom: 16, borderRadius: 2 }} />

                {founder.bio.map((paragraph, i) => (
                  <p key={i} style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.85, marginBottom: 14, marginTop: 0 }}>
                    {paragraph}
                  </p>
                ))}

                {/* Focus tags + LinkedIn after text */}
                <div style={{ clear: 'both', paddingTop: 8 }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
                      Focus Areas
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {founder.focus.map(f => (
                        <span key={f} style={{
                          fontSize: 11, fontWeight: 600, padding: '4px 12px',
                          background: 'rgba(201,168,76,0.10)', border: '1px solid rgba(201,168,76,0.3)',
                          borderRadius: 20, color: 'var(--gold)', letterSpacing: '0.03em',
                        }}>{f}</span>
                      ))}
                    </div>
                  </div>
                  <a
                    href={founder.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      background: '#0A66C2', color: '#fff', padding: '9px 18px',
                      borderRadius: 8, fontSize: 12, fontWeight: 700,
                      textDecoration: 'none', width: 'fit-content',
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                    LinkedIn
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Taiwan section */}
      <section style={{
        background: 'var(--surface)',
        borderTop: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto',
          display: 'grid', gridTemplateColumns: '1fr 1fr',
        }}>
          {/* Text */}
          <div style={{ padding: '64px 48px 64px 32px', borderRight: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 32, height: 1, background: 'var(--gold)' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Our Roots</span>
            </div>
            <h2 style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(22px, 2.8vw, 32px)',
              fontWeight: 700, color: 'var(--text)', lineHeight: 1.25, marginBottom: 18,
            }}>
              From Taipei to<br />Global Capital Markets
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.8, marginBottom: 16 }}>
              All three founders of KMY Capital were raised in Taiwan — a country with a deep
              tradition of engineering precision, disciplined work ethic, and long-term thinking.
              These values are reflected directly in how we approach research.
            </p>
            <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.8, marginBottom: 28 }}>
              From the dense financial district of Taipei to global equity markets, our goal is
              to bring the same rigorous, systematic mindset that defines Taiwanese engineering
              culture to the world of investment research.
            </p>
            <Link href="/about" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              color: 'var(--gold)', fontSize: 13, fontWeight: 700,
              textDecoration: 'none', letterSpacing: '0.04em',
            }}>
              Contact & About Us
              <span style={{ fontSize: 16 }}>→</span>
            </Link>
          </div>

          {/* Image */}
          <div style={{
            backgroundImage: 'url(/taipei.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            minHeight: 340,
            position: 'relative',
          }}>
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to right, var(--surface) 0%, transparent 30%)',
            }} />
            <div style={{
              position: 'absolute', bottom: 24, right: 24,
              background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)',
              border: '1px solid rgba(201,168,76,0.3)',
              borderRadius: 10, padding: '10px 16px',
              fontSize: 11, color: 'var(--gold)', fontWeight: 600,
              letterSpacing: '0.08em', textTransform: 'uppercase',
            }}>
              Taipei, Taiwan
            </div>
          </div>
        </div>
      </section>

      {/* LinkedIn CTA */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '56px 32px', textAlign: 'center' }}>
        <h3 style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 12,
        }}>
          Follow KMY Capital
        </h3>
        <p style={{ fontSize: 13, color: 'var(--text-sub)', marginBottom: 24 }}>
          Stay updated on research, platform releases, and market analysis.
        </p>
        <a
          href="https://www.linkedin.com/company/kmy-capital/"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 10,
            background: '#0A66C2', color: '#fff', padding: '11px 24px',
            borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: 'none',
            letterSpacing: '0.03em',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
          </svg>
          Follow on LinkedIn
        </a>
      </section>

      <div style={{ borderTop: '1px solid var(--border)', padding: '20px 32px', textAlign: 'center', fontSize: 11, color: 'var(--text-muted)' }}>
        KMY Capital Financial Research LLC · Research and educational purposes only · Not investment advice
      </div>
    </div>
  );
}


