# KMY Capital Financial Research Platform

A full-stack financial research platform built with Next.js (frontend) + .NET 10 (API) + Python (quant engine), self-hosted on a Raspberry Pi 5.

## Stack

| Layer     | Technology              | Purpose                              |
|-----------|--------------------------|---------------------------------------|
| Frontend  | Next.js 16 + TypeScript | Pages, routing, React components     |
| Styling   | Tailwind CSS             | Utility classes + CSS variables      |
| Charts    | Plotly.js                | Interactive financial charts         |
| API       | ASP.NET Core 8           | REST endpoints, caching, CORS        |
| Quant     | Python 3 + yfinance      | Signal computation, IC, z-scores     |
| Data      | Yahoo Finance             | Price data, fundamentals, earnings   |
| Data      | FRED API (free)          | Macro economic calendar              |
| Hosting   | Raspberry Pi 5 + Nginx    | Self-hosted, Debian 12 (Bookworm)    |
| Tunnel    | Cloudflare Tunnel         | Public access with no exposed ports  |
| Security  | fail2ban, unattended-upgrades | Brute-force protection, auto-patching |

## Pages

| Route       | Description                                      |
|-------------|----------------------------------------------------|
| `/`         | Home — platform overview, feature cards            |
| `/terminal` | Research terminal — alpha signals, 8 analysis tabs |
| `/calendar` | Financial events calendar — earnings + macro       |
| `/research` | DCF & research roadmap (scaffold)                  |
| `/about`    | Firm overview, founder, LinkedIn                   |

## Quick Start (local development)

```bash
# Terminal 1 — Python quant engine dependency
pip3 install yfinance pandas numpy scipy --break-system-packages

# Terminal 2 — .NET API
cd backend/KMY.Api
dotnet run

# Terminal 3 — Next.js frontend
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

See [DEPLOY.md](./DEPLOY.md) for full Raspberry Pi production deployment, including systemd services, Nginx config, and Cloudflare Tunnel setup.

## Environment Variables

| Variable      | Where        | Description                       |
|---------------|--------------|-------------------------------------|
| FRED_API_KEY  | .env / shell | Free key from fred.stlouisfed.org |

`.env` and `backend/KMY.Api/appsettings.json` are gitignored since they contain secrets — copy from the examples in DEPLOY.md when setting up a new environment.

## Architecture

kmycapital.uk (Cloudflare DNS, CNAME → tunnel)
│
Cloudflare Tunnel (cloudflared, outbound-only — no open ports)
│
Nginx (Raspberry Pi 5, port 80)
├── /api/*  → .NET API  :5000
│                │
│            Python engine (subprocess)
│                │
│           Yahoo Finance / FRED
│
└── /*      → Next.js   :3000

No inbound ports are forwarded on the home router. `cloudflared` maintains an outbound-only connection to Cloudflare's edge, which proxies public traffic to the Pi over that tunnel. The Pi's home IP is never exposed.

## Services (systemd)

| Service           | Purpose                          |
|--------------------|-----------------------------------|
| `kmy-api`          | .NET backend, port 5000          |
| `kmy-frontend`     | Next.js frontend, port 3000      |
| `nginx`            | Reverse proxy, port 80           |
| `cloudflared`      | Cloudflare Tunnel connector       |
| `fail2ban`         | Brute-force protection (SSH + Nginx) |

All enabled to start on boot. Check status with:
```bash
sudo systemctl status kmy-api kmy-frontend nginx cloudflared fail2ban --no-pager
```

## Maintenance

- **Weekly OS updates**: cron job runs `apt update && upgrade` every Sunday 4 AM, logged to `/var/log/weekly-update.log`
- **Daily security patches**: `unattended-upgrades` applies security-only updates automatically
- **fail2ban jails**: `sshd`, `nginx-http-auth`, `nginx-limit-req`, `nginx-botsearch` — check status with `sudo fail2ban-client status <jail>`

---
⚠️ Research and educational purposes only. Not investment advice.
KMY Capital Financial Research LLC.
