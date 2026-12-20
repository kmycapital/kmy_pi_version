"use client";

import Link from "next/link";

type FeatureCardProps = {
  href: string;
  icon: string;
  title: string;
  desc: string;
  badge: string;
  badgeColor: string;
};

export default function FeatureCard({ href, icon, title, desc, badge, badgeColor }: FeatureCardProps) {
  return (
    <Link href={href} style={{ textDecoration: "none" }}>
      <div
        style={{
          background: "var(--bg)",
          border: "1px solid var(--border)",
          borderRadius: 14,
          padding: "28px 24px",
          height: "100%",
          cursor: "pointer",
          transition: "border-color 0.2s, transform 0.2s",
        }}
        onMouseEnter={(e) => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "var(--gold)";
          el.style.transform = "translateY(-3px)";
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "var(--border)";
          el.style.transform = "translateY(0)";
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
          <span style={{ fontSize: 26 }}>{icon}</span>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: "3px 10px", borderRadius: 20,
            background: badgeColor + "20", color: badgeColor,
            border: `1px solid ${badgeColor}40`, letterSpacing: "0.07em", textTransform: "uppercase",
          }}>{badge}</span>
        </div>
        <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 10 }}>{title}</div>
        <div style={{ fontSize: 13, color: "var(--text-sub)", lineHeight: 1.65 }}>{desc}</div>
      </div>
    </Link>
  );
}