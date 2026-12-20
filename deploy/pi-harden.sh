#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# KMY Capital — Raspberry Pi security hardening (December 2026)
#
# Run on the Pi from the repo root:   sudo bash deploy/pi-harden.sh
#
# Safe to run more than once. Every step that could lock you out (firewall, SSH)
# asks first and validates the config before applying it. Nothing is deleted
# without a y/N prompt.
# ════════════════════════════════════════════════════════════════════════════
set -euo pipefail

APP_USER="${APP_USER:-rasp}"
APP_DIR="${APP_DIR:-/home/${APP_USER}/kmy}"

bold() { printf '\n\033[1m== %s ==\033[0m\n' "$*"; }
ask()  { local a; read -r -p "$1 [y/N] " a; [[ "${a,,}" == y* ]]; }

[[ $EUID -eq 0 ]] || { echo "Run with sudo: sudo bash $0"; exit 1; }
[[ -d "$APP_DIR" ]] || { echo "App folder $APP_DIR not found (set APP_DIR=...)"; exit 1; }

# ── 1. Patch the OS ─────────────────────────────────────────────────────────
bold "1. Updating Raspberry Pi OS packages"
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get -y full-upgrade
DEBIAN_FRONTEND=noninteractive apt-get install -y ufw fail2ban unattended-upgrades apt-listchanges

# ── 2. PHP / Apache check (Dec 2026 PHP critical flaws) ────────────────────
bold "2. Checking for PHP and Apache (this site needs neither)"
PHP_PKGS=$(dpkg-query -W -f='${Package} ${Status}\n' 'php*' 'libapache2-mod-php*' 2>/dev/null | awk '/install ok installed/{print $1}' || true)
APACHE=$(dpkg-query -W -f='${Status}' apache2 2>/dev/null | grep -c 'install ok installed' || true)
if [[ -n "$PHP_PKGS" ]]; then
  echo "PHP packages installed:"; echo "$PHP_PKGS" | sed 's/^/  /'
  if ask "Remove ALL PHP packages? (the KMY site does not use PHP)"; then
    # shellcheck disable=SC2086
    DEBIAN_FRONTEND=noninteractive apt-get purge -y $PHP_PKGS
  else
    echo "Kept. At minimum make sure they are at 8.2.37 / 8.3.38 / 8.4.29 / 8.5.14 / 8.6.1 or newer."
  fi
else
  echo "No PHP installed. Good."
fi
if [[ "$APACHE" -gt 0 ]]; then
  echo "Apache (apache2) is installed. The site is served by nginx, so Apache is not needed."
  if ask "Stop and remove Apache?"; then
    systemctl disable --now apache2 || true
    DEBIAN_FRONTEND=noninteractive apt-get purge -y 'apache2*'
  fi
fi
apt-get -y autoremove

bold "2b. Looking for stray PHP files (possible web shells)"
FOUND=$(find /var/www "$APP_DIR" /tmp /var/tmp /dev/shm -xdev \
          \( -iname '*.php' -o -iname '*.php[0-9]' -o -iname '*.phtml' -o -iname '*.phar' \) \
          -not -path '*/node_modules/*' 2>/dev/null || true)
if [[ -n "$FOUND" ]]; then
  echo "!! PHP files found. This site has none, so inspect these before anything else:"
  echo "$FOUND" | sed 's/^/   /'
  echo "   (Not deleted automatically. If any look unfamiliar, keep a copy for analysis,"
  echo "    then remove them and rotate passwords/keys used on this Pi.)"
else
  echo "None found."
fi

# ── 3. Firewall ─────────────────────────────────────────────────────────────
bold "3. Firewall (ufw)"
# The Cloudflare Tunnel only makes OUTBOUND connections, so no inbound web ports
# are needed at all. Only SSH from your home network stays open.
LAN_CIDR=$(ip -o -f inet route show scope link | awk '!/docker|br-/{print $1; exit}')
LAN_CIDR="${LAN_CIDR:-192.168.1.0/24}"
read -r -p "Allow SSH from which network? [$LAN_CIDR] " IN || true
LAN_CIDR="${IN:-$LAN_CIDR}"
SSH_PORT=$(sshd -T 2>/dev/null | awk '/^port /{print $2; exit}'); SSH_PORT="${SSH_PORT:-22}"
echo "Plan: deny all inbound, allow outbound, allow SSH (port $SSH_PORT) from $LAN_CIDR only."
if ask "Apply firewall rules?"; then
  ufw --force reset >/dev/null
  ufw default deny incoming
  ufw default allow outgoing
  ufw limit from "$LAN_CIDR" to any port "$SSH_PORT" proto tcp comment 'SSH from LAN (rate-limited)'
  ufw logging low
  ufw --force enable
  ufw status verbose
fi

# ── 4. SSH ──────────────────────────────────────────────────────────────────
bold "4. SSH hardening"
KEYS="/home/${APP_USER}/.ssh/authorized_keys"
CONF=/etc/ssh/sshd_config.d/10-kmy-hardening.conf
{
  echo "# Managed by deploy/pi-harden.sh"
  echo "PermitRootLogin no"
  echo "MaxAuthTries 3"
  echo "LoginGraceTime 30"
  echo "X11Forwarding no"
  echo "AllowAgentForwarding no"
  echo "PermitEmptyPasswords no"
  echo "KbdInteractiveAuthentication no"
  echo "AllowUsers ${APP_USER}"
  if [[ -s "$KEYS" ]]; then
    echo "PasswordAuthentication no"
  fi
} > "$CONF.new"
if [[ ! -s "$KEYS" ]]; then
  echo "No SSH key in $KEYS, so password login stays ON for now."
  echo "From your Mac run:  ssh-copy-id ${APP_USER}@<PI-IP>   then run this script again."
fi
mv "$CONF.new" "$CONF"
if sshd -t; then systemctl reload ssh || systemctl reload sshd; echo "SSH config applied."
else echo "!! sshd config test failed; removing $CONF"; rm -f "$CONF"; fi

# ── 5. fail2ban ─────────────────────────────────────────────────────────────
bold "5. fail2ban"
# Web attackers come through the Cloudflare Tunnel from 127.0.0.1, so banning them
# here is impossible: Cloudflare's WAF and rate limiting do that job. fail2ban
# protects SSH on the LAN.
cat > /etc/fail2ban/jail.d/kmy.local <<EOF
[DEFAULT]
banaction = ufw
backend   = systemd
bantime   = 1h
bantime.increment = true
bantime.maxtime   = 1w
findtime  = 10m
maxretry  = 4
ignoreip  = 127.0.0.1/8 ::1

[sshd]
enabled = true
port    = ${SSH_PORT}

# Older guide enabled nginx jails. Behind the tunnel they can't block anyone,
# so turn them off to avoid confusion (Cloudflare handles web abuse).
[nginx-http-auth]
enabled = false
[nginx-limit-req]
enabled = false
[nginx-botsearch]
enabled = false

[recidive]
enabled  = true
logpath  = /var/log/fail2ban.log
backend  = auto
bantime  = 1w
findtime = 1d
EOF
systemctl enable --now fail2ban
systemctl restart fail2ban
sleep 2; fail2ban-client status || true

# ── 6. Automatic security updates ───────────────────────────────────────────
bold "6. Automatic security updates"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
cat > /etc/apt/apt.conf.d/52kmy-unattended <<'EOF'
Unattended-Upgrade::Origins-Pattern {
        "origin=Debian,codename=${distro_codename},label=Debian";
        "origin=Debian,codename=${distro_codename}-security,label=Debian-Security";
        "origin=Debian,codename=${distro_codename}-updates";
        "origin=Raspberry Pi Foundation,codename=${distro_codename}";
        "origin=cloudflared";
        "origin=Cloudflare";
};
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
EOF
systemctl enable --now unattended-upgrades

# ── 7. Kernel / network settings ────────────────────────────────────────────
bold "7. Kernel network hardening"
cat > /etc/sysctl.d/99-kmy-hardening.conf <<'EOF'
net.ipv4.tcp_syncookies = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv6.conf.all.accept_source_route = 0
net.ipv4.icmp_echo_ignore_broadcasts = 1
net.ipv4.conf.all.log_martians = 1
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
kernel.unprivileged_bpf_disabled = 1
fs.protected_symlinks = 1
fs.protected_hardlinks = 1
fs.suid_dumpable = 0
EOF
sysctl --system >/dev/null && echo "Applied."

# ── 8. Secrets and file permissions ─────────────────────────────────────────
bold "8. Locking down secrets"
chmod 750 "/home/${APP_USER}"
for f in "$APP_DIR/.env" "$APP_DIR/backend/KMY.Api/appsettings.json"; do
  [[ -f "$f" ]] && chown "${APP_USER}:${APP_USER}" "$f" && chmod 600 "$f" && echo "600 $f"
done
if [[ -d /etc/cloudflared ]]; then
  chmod 700 /etc/cloudflared; find /etc/cloudflared -type f \( -name '*.json' -o -name '*.pem' \) -exec chmod 600 {} +
fi
[[ -d "/home/${APP_USER}/.cloudflared" ]] && chmod -R go-rwx "/home/${APP_USER}/.cloudflared"
if grep -rqs --exclude-dir=node_modules --exclude-dir=.next -E 'FRED_API_KEY *= *[0-9a-f]{32}' "$APP_DIR"/*.md "$APP_DIR"/deploy 2>/dev/null; then
  echo "!! A FRED API key is still written in a file inside the repo. Rotate it at fred.stlouisfed.org."
fi

# ── 9. nginx ────────────────────────────────────────────────────────────────
bold "9. nginx (PHP/probe blocking, rate limits, security headers)"
install -m 644 "$APP_DIR/nginx/kmy-security.conf"  /etc/nginx/conf.d/kmy-security.conf
install -d /etc/nginx/snippets
install -m 644 "$APP_DIR/nginx/kmy-proxy-api.conf" /etc/nginx/snippets/kmy-proxy-api.conf
install -m 644 "$APP_DIR/nginx/kmycapital.conf"    /etc/nginx/sites-available/kmycapital
ln -sf /etc/nginx/sites-available/kmycapital /etc/nginx/sites-enabled/kmycapital
rm -f /etc/nginx/sites-enabled/default
if nginx -t; then systemctl reload nginx; echo "nginx reloaded."
else echo "!! nginx config test failed; the running config was NOT changed."; fi

# ── 10. systemd services ────────────────────────────────────────────────────
bold "10. App services (localhost-only + sandboxing)"
for u in kmy-api.service kmy-frontend.service kmy-calendar-prefetch.service kmy-calendar-prefetch.timer; do
  [[ -f "$APP_DIR/deploy/$u" ]] && install -m 644 "$APP_DIR/deploy/$u" "/etc/systemd/system/$u"
done
systemctl daemon-reload
echo "Restart the app after rebuilding it (see SECURITY-HARDENING.md step 3):"
echo "  sudo systemctl restart kmy-api kmy-frontend"

# ── 11. cloudflared ─────────────────────────────────────────────────────────
bold "11. cloudflared"
if command -v cloudflared >/dev/null; then
  cloudflared --version
  if ! apt-cache policy cloudflared 2>/dev/null | grep -q 'pkg.cloudflare.com'; then
    echo "cloudflared isn't from Cloudflare's apt repo, so it won't auto-update. Adding the repo..."
    install -d -m 0755 /usr/share/keyrings
    curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg -o /usr/share/keyrings/cloudflare-main.gpg
    echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main" \
      > /etc/apt/sources.list.d/cloudflared.list
    apt-get update && apt-get install -y cloudflared
  fi
  systemctl restart cloudflared || true
fi

# ── 12. Anything still listening to the outside? ────────────────────────────
bold "12. Listening ports (everything except SSH should be 127.0.0.1 / ::1)"
ss -tulpn | awk 'NR==1 || !/127\.0\.0\.1|\[::1\]|127\.0\.0\.53/'

bold "Done"
echo "Next: rebuild the app (SECURITY-HARDENING.md step 3), then do the Cloudflare steps."
