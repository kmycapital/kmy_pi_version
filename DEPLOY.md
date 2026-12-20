# KMY Capital Platform — Raspberry Pi 5 Deployment Guide
# Raspberry Pi OS (Bookworm 64-bit)

## ── Prerequisites ─────────────────────────────────────────────────────────────

### 1. Install Node.js 20
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v  # should be 20.x
```

### 2. Install .NET 8 (ARM64)
```bash
curl -sSL https://dot.net/v1/dotnet-install.sh | bash /dev/stdin --channel 8.0
echo 'export DOTNET_ROOT=$HOME/.dotnet' >> ~/.bashrc
echo 'export PATH=$PATH:$HOME/.dotnet:$HOME/.dotnet/tools' >> ~/.bashrc
source ~/.bashrc
dotnet --version  # should be 8.0.x
```

### 3. Install Python 3 + quant dependencies
```bash
sudo apt-get install -y python3 python3-pip
pip3 install yfinance pandas numpy scipy --break-system-packages
```

### 4. Install Nginx
```bash
sudo apt-get install -y nginx
```

## ── Deploy Files ──────────────────────────────────────────────────────────────

### 5. Create app directory
```bash
mkdir -p /home/pi/kmy
```

### 6. Copy project files
```bash
# From your Mac (run this on your Mac, not the Pi):
scp -r /path/to/new_site-main/ pi@<PI-IP>:/home/pi/kmy/

# Or clone from GitHub on the Pi:
cd /home/pi/kmy
git clone https://github.com/YOUR_ORG/kmy-platform.git .
```

### 7. Copy quant engine
```bash
mkdir -p /home/pi/kmy/quant
cp /home/pi/kmy/backend/quant/engine.py /home/pi/kmy/quant/
chmod +x /home/pi/kmy/quant/engine.py
```

### 8. Set environment variables
```bash
cat > /home/pi/kmy/.env << 'ENVEOF'
FRED_API_KEY=fa0948eb514d229fb201cb865def8263
NODE_ENV=production
ASPNETCORE_ENVIRONMENT=Production
ENVEOF
chmod 600 /home/pi/kmy/.env
```

## ── Build & Start Services ────────────────────────────────────────────────────

### 9. Build .NET backend
```bash
cd /home/pi/kmy/backend/KMY.Api
dotnet publish -c Release -o bin/Release/net8.0/
```

### 10. Build Next.js frontend
```bash
cd /home/pi/kmy/frontend
npm install
npm run build
```

### 11. Install systemd services
```bash
sudo cp /home/pi/kmy/deploy/kmy-api.service      /etc/systemd/system/
sudo cp /home/pi/kmy/deploy/kmy-frontend.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable kmy-api kmy-frontend
sudo systemctl start  kmy-api kmy-frontend
```

### 12. Configure Nginx
```bash
sudo cp /home/pi/kmy/nginx/kmycapital.conf /etc/nginx/sites-available/kmycapital
sudo ln -sf /etc/nginx/sites-available/kmycapital /etc/nginx/sites-enabled/kmycapital
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

## ── SSL Certificate ───────────────────────────────────────────────────────────

Since you're self-hosting, get a free Let's Encrypt cert via Certbot:
```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d kmycapital.uk -d www.kmycapital.uk
```
Certbot will auto-edit your nginx config with SSL. Auto-renewal is set up automatically.

## ── DNS — Point Domain to Pi ─────────────────────────────────────────────────

In your domain registrar / Cloudflare DNS:
- Set A record for `kmycapital.uk` → your home/office public IP
- Set A record for `www.kmycapital.uk` → same IP
- Set up port forwarding on your router: external 80 → Pi-IP:80, external 443 → Pi-IP:443

> **Tip:** Use a free dynamic DNS updater (like ddclient) if your ISP changes your IP.

## ── Verify ────────────────────────────────────────────────────────────────────

```bash
# Check service status
sudo systemctl status kmy-api
sudo systemctl status kmy-frontend

# Check API health
curl http://localhost:5000/api/calendar/events?year=2025&month=6

# Check frontend
curl http://localhost:3000

# Tail logs
sudo journalctl -u kmy-api      -f
sudo journalctl -u kmy-frontend -f
```

## ── Router Port Forwarding ────────────────────────────────────────────────────

| External Port | Internal (Pi) | Purpose         |
|---------------|---------------|-----------------|
| 80            | Pi-IP:80      | HTTP (redirect) |
| 443           | Pi-IP:443     | HTTPS           |

Do NOT forward ports 3000 or 5000 externally — Nginx proxies them internally.

## ── Updates ──────────────────────────────────────────────────────────────────

```bash
cd /home/pi/kmy
git pull

# Rebuild backend
cd backend/KMY.Api && dotnet publish -c Release
sudo systemctl restart kmy-api

# Rebuild frontend
cd /home/pi/kmy/frontend && npm run build
sudo systemctl restart kmy-frontend
```

## ── Troubleshooting ──────────────────────────────────────────────────────────

**Calendar shows empty / API errors:**
- Check FRED_API_KEY is set in /home/pi/kmy/.env
- Yahoo Finance may rate-limit — calendar falls back to empty state gracefully

**Terminal shows "Analysis failed":**
- Verify Python engine: `python3 /home/pi/kmy/quant/engine.py`
- Check python3 path: `which python3`
- Update appsettings.json Python:Executable if path differs

**502 Bad Gateway:**
- One of the services is down: `sudo systemctl status kmy-api kmy-frontend`
- Restart: `sudo systemctl restart kmy-api kmy-frontend`

**Pi running slow / out of memory:**
- Pi 5 has 4GB or 8GB RAM — should handle this fine
- Monitor with: `htop` or `free -h`
- If tight on memory, reduce Node.js heap: add `--max-old-space-size=512` to next start
