'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from './ThemeProvider';

const NAV_LINKS = [
  { href: '/',          label: 'Home' },
  { href: '/terminal',  label: 'Terminal' },
  { href: '/calendar',  label: 'Calendar' },
  { href: '/research',  label: 'Research' },
  { href: '/founders',  label: 'Founders' },
  { href: '/about',     label: 'About' },
];

export default function Navbar() {
  const pathname   = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: 'var(--nav-bg)',
      borderBottom: '1px solid var(--border)',
      height: 56,
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px', gap: 16,
    }}>
      {/* Gold top accent line */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: 2, background: 'var(--gold)', zIndex: 1,
      }} />

      {/* Logo */}
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="KMY Capital" style={{ height: 28, width: 'auto' }} />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--gold)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            KMY Capital
          </span>
          <span style={{ fontSize: 8, fontWeight: 600, color: 'var(--nav-text)', opacity: 0.5, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Financial Research LLC
          </span>
        </div>
      </Link>

      {/* Nav links */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, justifyContent: 'center' }}>
        {NAV_LINKS.map(({ href, label }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link key={href} href={href} style={{
              padding: '5px 11px', borderRadius: 6, fontSize: 12, fontWeight: 600,
              textDecoration: 'none',
              color: active ? 'var(--gold)' : 'var(--nav-text)',
              background: active ? 'rgba(201,168,76,0.12)' : 'transparent',
              opacity: active ? 1 : 0.7,
              transition: 'all 0.15s',
              letterSpacing: '0.01em',
              whiteSpace: 'nowrap',
            }}>
              {label}
            </Link>
          );
        })}
      </div>

      {/* Right controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <button onClick={toggleTheme} style={{
          background: 'rgba(255,255,255,0.07)', border: '1px solid var(--border)',
          borderRadius: 7, padding: '4px 11px', cursor: 'pointer',
          color: 'var(--nav-text)', fontSize: 11, fontWeight: 700, fontFamily: 'inherit',
          letterSpacing: '0.03em',
        }}>
          {theme === 'dark' ? '☀ Light' : '◐ Dark'}
        </button>
        {/* Auth skeleton */}
        <button style={{
          background: 'var(--gold)', border: 'none', borderRadius: 7,
          padding: '5px 14px', cursor: 'pointer', color: '#1A1E2E',
          fontSize: 11, fontWeight: 800, fontFamily: 'inherit', letterSpacing: '0.04em',
        }}>
          Sign In
        </button>
      </div>
    </nav>
  );
}
