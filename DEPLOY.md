# KMY Capital Platform — Raspberry Pi 5 Deployment Guide

Raspberry Pi OS / Debian 12 (Bookworm, 64-bit). The site is served to the
internet through a **Cloudflare Tunnel**: no router ports are forwarded, no
certbot, and the home IP is never exposed. Cloudflare terminates HTTPS.

```
kmycapital.uk  (Cloudflare DNS, CNAME → <tunnel-id>.cfargotunnel.com)
      │  HTTPS, handled by Cloudflare
Cloudflare Tunnel  (cloudflared on the Pi, outbound-only)
      │  http://localhost:80
Nginx  (port 80)
  ├── /api/*  → .NET API  127.0.0.1:5000 → Python engine (subprocess)
  └── /*      → Next.js   127.0.0.1:3000
```

Everything below assumes the Pi user is **`rasp`** and the code lives in
**`/home/rasp/kmy`**. If you use another user or path, change it everywhere,
including `deploy/*.service` and `appsettings.json`.

---

## 1. Install prerequisites

### Node.js 22 LTS
Next.js 16 needs Node 20.9 or newer; Node 20 reached end of life in April 2026, so use 22.
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v   # v22.x
```

### .NET 8 (ARM64)
```bash
curl -sSL https://dot.net/v1/dotnet-install.sh | bash /dev/stdin --channel 8.0
echo 'export DOTNET_ROOT=$HOME/.dotnet' >> ~/.bashrc
echo 'export PATH=$PATH:$HOME/.dotnet:$HOME/.dotnet/tools' >> ~/.bashrc
source ~/.bashrc
dotnet --version   # 8.0.x
```
`kmy-api.service` runs `/home/rasp/.dotnet/dotnet`, which is where this script installs it.

### Python 3, Nginx, git
```bash
sudo apt-get install -y python3 python3-venv python3-pip nginx git
```

### cloudflared
```bash
curl -L -o /tmp/cloudflared.deb \
  https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64.deb
sudo dpkg -i /tmp/cloudflared.deb
cloudflared --version
```
Keep the `.deb` out of the repo (download it to `/tmp`, not into `frontend/`).

---

## 2. Get the code

```bash
mkdir -p /home/rasp/kmy
cd /home/rasp/kmy
git clone https://github.com/<your-account>/<your-repo>.git .
# or copy from your Mac:
#   scp -r /path/to/kmy_pi_version-main/. rasp@<PI-IP>:/home/rasp/kmy/
```

The quant engine lives in `backend/quant/` (`engine.py`, `calendar_engine.py`).
There is no need to copy it anywhere else; `appsettings.json` points straight at it.

---

## 3. Python environment for the quant engine

Use a virtualenv so system Python stays clean (the `myenv/` folder is already gitignored):
```bash
cd /home/rasp/kmy/backend/KMY.Api
python3 -m venv myenv
./myenv/bin/pip install --upgrade pip
./myenv/bin/pip install -r /home/rasp/kmy/requirements.txt
./myenv/bin/python -c "import yfinance, pandas, numpy, scipy; print('ok')"
```

---

## 4. Secrets and settings (not in git)

Two files hold everything machine-specific. Both are gitignored. **Never paste
real keys into this guide, the README or any committed file.**

### 4a. `/home/rasp/kmy/.env` — secrets
Loaded by `kmy-api.service` through `EnvironmentFile=`.
```bash
cat > /home/rasp/kmy/.env << 'ENVEOF'
FRED_API_KEY=<your FRED key from https://fred.stlouisfed.org/docs/api/api_key.html>
ENVEOF
chmod 600 /home/rasp/kmy/.env
```

### 4b. `backend/KMY.Api/appsettings.json` — paths
The API falls back to `/opt/kmy/kmy-platform/...` when these keys are missing,
which is the cause of *"python3: can't open file '/opt/kmy/kmy-platform/backend/quant/engine.py'"*.
Set them explicitly:
```bash
cat > /home/rasp/kmy/backend/KMY.Api/appsettings.json << 'JSONEOF'
{
  "Logging": { "LogLevel": { "Default": "Information", "Microsoft.AspNetCore": "Warning" } },
  "AllowedHosts": "*",
  "Python": {
    "Executable":         "/home/rasp/kmy/backend/KMY.Api/myenv/bin/python",
    "ScriptPath":         "/home/rasp/kmy/backend/quant/engine.py",
    "CalendarScriptPath": "/home/rasp/kmy/backend/quant/calendar_engine.py"
  },
  "Calendar": {
    "CacheFilePath": "/home/rasp/kmy/backend/quant/calendar_cache.json"
  }
}
JSONEOF
```
Keep `FRED_API_KEY` in `.env` rather than here, so this file holds no secrets.

> **Note:** `dotnet publish` copies `appsettings.json` into the publish folder.
> After editing it, re-run the publish step (section 5) and restart `kmy-api`.

---

## 5. Build

```bash
# .NET API
cd /home/rasp/kmy/backend/KMY.Api
dotnet publish -c Release -o bin/Release/net8.0/

# Next.js frontend
cd /home/rasp/kmy/frontend
npm ci
npm run build
```
On a 4 GB Pi, if the frontend build runs out of memory:
`NODE_OPTIONS=--max-old-space-size=2048 npm run build`.

---

## 6. systemd services for the app

```bash
sudo cp /home/rasp/kmy/deploy/kmy-api.service      /etc/systemd/system/
sudo cp /home/rasp/kmy/deploy/kmy-frontend.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now kmy-api kmy-frontend
sudo systemctl status kmy-api kmy-frontend --no-pager
```

---

## 7. Nginx

```bash
sudo cp /home/rasp/kmy/nginx/kmycapital.conf /etc/nginx/sites-available/kmycapital
sudo ln -sf /etc/nginx/sites-available/kmycapital /etc/nginx/sites-enabled/kmycapital
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
curl -I http://localhost/          # expect 200 from Next.js
```
Nginx only listens on port 80 for cloudflared. Do **not** run certbot: Cloudflare
serves the certificate. (The comment at the top of `kmycapital.conf` about
certbot is out of date.)

**Recommended:** all tunnel traffic reaches nginx from `127.0.0.1`. To log and
rate-limit by the visitor's real IP, add inside the `server { }` block:
```nginx
set_real_ip_from 127.0.0.1;
set_real_ip_from ::1;
real_ip_header   CF-Connecting-IP;
```

---

## 8. Cloudflare Tunnel

The domain must already be on Cloudflare (nameservers pointed to Cloudflare).

### 8a. Create the tunnel (once)
```bash
cloudflared tunnel login                 # opens a browser link; pick kmycapital.uk
cloudflared tunnel create kmy            # prints the tunnel UUID, writes ~/.cloudflared/<UUID>.json
cloudflared tunnel route dns kmy kmycapital.uk
cloudflared tunnel route dns kmy www.kmycapital.uk
```
`route dns` creates proxied CNAME records pointing to `<UUID>.cfargotunnel.com`.
**Delete any old A records** for `kmycapital.uk` / `www` that point at your home IP.

### 8b. Tunnel config
```bash
sudo mkdir -p /etc/cloudflared
sudo cp ~/.cloudflared/<UUID>.json /etc/cloudflared/
sudo tee /etc/cloudflared/config.yml > /dev/null << 'YMLEOF'
tunnel: <UUID>
credentials-file: /etc/cloudflared/<UUID>.json

ingress:
  - hostname: kmycapital.uk
    service: http://localhost:80
  - hostname: www.kmycapital.uk
    service: http://localhost:80
  - service: http_status:404
YMLEOF
sudo chmod 600 /etc/cloudflared/<UUID>.json
cloudflared tunnel ingress validate --config /etc/cloudflared/config.yml
```
The `<UUID>.json` credentials file and `cert.pem` are secrets: keep them out of git.

### 8c. Run cloudflared as a service
```bash
sudo cloudflared --config /etc/cloudflared/config.yml service install
sudo systemctl enable --now cloudflared
sudo systemctl status cloudflared --no-pager
cloudflared tunnel info kmy              # should show an active connector
```

> **Dashboard-managed alternative:** if you created the tunnel in the Cloudflare
> Zero Trust dashboard instead, run the `sudo cloudflared service install <TOKEN>`
> command it gives you, and set the public hostnames there to `http://localhost:80`.
> Skip 8a and 8b. Treat the token like a password.

### 8d. Cloudflare dashboard settings
- **SSL/TLS → Edge Certificates:** turn on *Always Use HTTPS*.

---

## 9. Hardening

No inbound ports are needed for the website. Only SSH (from your LAN) should be open.

### Router
Remove any old port forwards for 80 / 443. Never forward 3000 or 5000.

### Firewall (optional but recommended)
```bash
sudo apt-get install -y ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from 192.168.0.0/16 to any port 22 proto tcp   # adjust to your LAN
sudo ufw enable
```
This also blocks the API's port 5000, which the app binds on all interfaces.

### fail2ban
```bash
sudo apt-get install -y fail2ban
sudo tee /etc/fail2ban/jail.local > /dev/null << 'JAILEOF'
[DEFAULT]
ignoreip = 127.0.0.1/8 ::1 192.168.0.0/16
bantime  = 1h

[sshd]
enabled = true

[nginx-http-auth]
enabled = true
[nginx-limit-req]
enabled = true
[nginx-botsearch]
enabled = true
JAILEOF
sudo systemctl enable --now fail2ban
sudo fail2ban-client status
```
Keep `127.0.0.1` in `ignoreip`: without the real-IP lines from section 7, every
visitor looks like localhost, and a ban would take the whole site down. Even with
real IPs, a local firewall ban cannot stop traffic that arrives through the tunnel;
block abusive visitors in Cloudflare (Security → WAF) instead. fail2ban still
protects SSH.

### Automatic updates
```bash
sudo apt-get install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades       # security patches daily

# Full upgrade every Sunday 04:00
echo '0 4 * * 0 root apt-get update && apt-get -y upgrade >> /var/log/weekly-update.log 2>&1' \
  | sudo tee /etc/cron.d/weekly-update
```

---

## 10. Verify

```bash
sudo systemctl status kmy-api kmy-frontend nginx cloudflared fail2ban --no-pager

curl "http://localhost:5000/api/calendar/events?year=$(date +%Y)&month=$(date +%-m)"   # API
curl -I http://localhost:3000                                                          # Next.js
curl -I http://localhost/                                                              # via nginx
curl -I https://kmycapital.uk                                                          # via tunnel

sudo journalctl -u kmy-api -f
sudo journalctl -u kmy-frontend -f
sudo journalctl -u cloudflared -f
```

---

## 11. Updating the site

```bash
cd /home/rasp/kmy
git pull

# Python deps (only if requirements.txt changed)
backend/KMY.Api/myenv/bin/pip install -r requirements.txt

# API
cd /home/rasp/kmy/backend/KMY.Api
dotnet publish -c Release -o bin/Release/net8.0/
sudo systemctl restart kmy-api

# Frontend
cd /home/rasp/kmy/frontend
npm ci && npm run build
sudo systemctl restart kmy-frontend
```
If you changed a `.service` file: copy it to `/etc/systemd/system/` again, then
`sudo systemctl daemon-reload` before restarting. cloudflared and nginx do not
need restarting for code updates.

---

## 12. Troubleshooting

**Terminal: "Analysis failed … can't open file '/opt/kmy/…/engine.py'"**
`appsettings.json` is missing or lacks the `Python` section. Fix it (section 4b),
re-publish, and `sudo systemctl restart kmy-api`. Test the engine directly:
`/home/rasp/kmy/backend/KMY.Api/myenv/bin/python /home/rasp/kmy/backend/quant/engine.py < /dev/null`

**Calendar empty / no macro events**
- Check `FRED_API_KEY` is in `/home/rasp/kmy/.env`, then restart `kmy-api`.
- Earnings come from `Calendar:CacheFilePath`; if the file is missing, the log says
  "Calendar cache file not found".
- Yahoo Finance may rate-limit; the calendar falls back to empty.

**Cloudflare error 1033 / "Argo Tunnel error"**
cloudflared isn't connected: `sudo systemctl status cloudflared`, `journalctl -u cloudflared`.

**502 Bad Gateway**
Nginx is up but an app service is down: `sudo systemctl status kmy-api kmy-frontend`,
then `sudo systemctl restart kmy-api kmy-frontend`.

**Site down after fail2ban ban**
`sudo fail2ban-client banned` — if `127.0.0.1` is listed, unban it with
`sudo fail2ban-client unban 127.0.0.1` and add it to `ignoreip`.

**Low memory**
`free -h` / `htop`. For the running frontend, add `Environment=NODE_OPTIONS=--max-old-space-size=512`
to `kmy-frontend.service`.

---

## Security note on the FRED key

An earlier version of this guide contained a real FRED API key in plain text.
That key is in any git history and copies of the project that include the old
file, so treat it as public: generate a new key at fred.stlouisfed.org, put it in `.env`, and
delete the old one from your FRED account.
