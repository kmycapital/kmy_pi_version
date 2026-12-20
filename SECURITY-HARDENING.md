# KMY Capital — security hardening (December 2026)

Why now:

- **PHP, 17 Dec 2026:** PHP shipped fixes for 15 flaws, five of them critical. Two
  of them allow remote code execution through Apache `mod_php`. This site has no PHP,
  but bots are now scanning every site for `.php` paths. If PHP or Apache is still
  installed on the Pi from earlier experiments, that is a risk.
- **Next.js, 15 Dec 2026:** a security release (16.5.2+) fixed eight issues,
  including denial-of-service and middleware-bypass bugs. The site was on 16.2.9.
- **.NET 8 support ended 10 Nov 2026**, so the API no longer receives security patches.
- **AI-driven scanning:** automated agents now probe for exposed files, try injection
  payloads, and hammer expensive endpoints. Here that endpoint is `/api/terminal/signals`,
  which starts a Python process on every call.

Defence works in three layers: **Cloudflare** (blocks most of it before it reaches
your home) → **nginx on the Pi** (blocks what slips through, rate-limits per real
visitor IP) → **the app itself** (input checks, per-IP limits, a cap on concurrent
Python runs).

---

## 1. What changed in the code

| Area | Change |
|---|---|
| Frontend | Next.js **16.5.3** (covers the Dec 2026 advisories), ESLint 10 with the new `eslint.config.mjs` (`next lint` is gone in Next 16), Plotly 4 + react-plotly.js 4 (fixes a critical maplibre XSS). `npm audit`: **0 vulnerabilities**. All the deprecation warnings you saw are gone. `npm ci` still prints a few "ERESOLVE overriding peer dependency" notes because some lint plugins haven't declared ESLint 10 support yet. They only affect linting, not the site, and lint runs fine. `X-Powered-By` header removed. |
| API | **.NET 10 LTS** (supported to Nov 2028). Listens on **127.0.0.1 only** (was 0.0.0.0, so it was reachable from your LAN). Per-IP rate limits: 120 req/min overall, 10 analyses per 10 min, 30 quotes/min. Strict input checks on ticker and every slider value. Python gets its script as a single argument, at most 2 runs at once, and each run is killed after 90 s. The cache has a size cap. Errors no longer leak stack/stderr text to visitors. Unused `Python.Runtime` and Swashbuckle packages removed. |
| nginx | Listens on 127.0.0.1 only. Takes the real visitor IP from Cloudflare. Unknown hostnames get the connection dropped. `.php`, `.env`, `.git`, `wp-*`, `phpmyadmin`, `cgi-bin` and similar probes get the connection dropped (444). Scanner and AI-scraper user agents are blocked. Only GET/HEAD/POST are allowed. Per-IP rate limits (signals: 6/min). Small body and header limits. Full security headers (CSP, HSTS, Permissions-Policy, frame blocking). |
| systemd | Next.js binds 127.0.0.1. All three services are sandboxed: no privilege escalation, read-only system folders, private /tmp, no capabilities, memory caps. |
| Pi | New `deploy/pi-harden.sh` handles OS updates, PHP/Apache removal, a web-shell scan, firewall, SSH keys only, fail2ban, auto security updates, kernel network settings, secret file permissions, and cloudflared auto-updates. |

All of this was built and tested in a sandbox. The frontend builds. The API builds
on .NET 10. nginx was tested with real requests: pages return 200, PHP/.env/.git
probes are dropped, sqlmap and GPTBot get 403, PUT gets 405, and the 6th rapid
analysis request gets 429.

---

## 2. Copy the new code to the Pi

From your Mac (adjust the path):
```bash
rsync -av --exclude node_modules --exclude .next --exclude bin --exclude obj \
  --exclude myenv --exclude appsettings.json --exclude .env \
  ./kmy_pi_version-main/ rasp@<PI-IP>:/home/rasp/kmy/
```

## 3. Rebuild on the Pi

```bash
# .NET 10 SDK (installs next to .NET 8 in ~/.dotnet; the service path stays the same)
curl -sSL https://dot.net/v1/dotnet-install.sh | bash /dev/stdin --channel 10.0
dotnet --list-sdks        # should list 10.0.x

cd /home/rasp/kmy/backend/KMY.Api
rm -rf bin obj
dotnet publish -c Release -o bin/Release/net10.0/

cd /home/rasp/kmy/frontend
rm -rf node_modules .next
npm ci
NODE_OPTIONS=--max-old-space-size=2048 npm run build
```

## 4. Harden the Pi

```bash
cd /home/rasp/kmy
sudo bash deploy/pi-harden.sh
sudo systemctl restart kmy-api kmy-frontend
```
The script asks before it removes anything, changes the firewall, or changes SSH.
**Before you run it**, make sure your Mac's SSH key is on the Pi
(`ssh-copy-id rasp@<PI-IP>`) so password logins can be switched off. Keep a
second SSH session open while it runs, just in case.

If step 2b reports PHP files you don't recognise, stop and tell me before you
delete them.

Then point the tunnel at IPv4 explicitly. In `/etc/cloudflared/config.yml`, or in
the Zero Trust dashboard under the tunnel's public hostnames, change
`http://localhost:80` to **`http://127.0.0.1:80`**, then run
`sudo systemctl restart cloudflared`.

Check it:
```bash
curl -sI -H 'Host: kmycapital.uk' http://127.0.0.1/ | head -1          # 200
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: kmycapital.uk' http://127.0.0.1/index.php   # 000 (dropped)
sudo ss -tulpn | grep -v 127.0.0                                       # only sshd should be listed
curl -sI https://kmycapital.uk | head -1                               # 200 through Cloudflare
```
(`curl http://localhost/` now gets dropped by design, because nginx only answers
requests for kmycapital.uk.)

---

## 5. Cloudflare dashboard

These steps assume the **Free plan**, which allows 5 custom WAF rules and 1 rate
limiting rule. Do them in this order.

### 5a. SSL/TLS
- **SSL/TLS → Edge Certificates:** Always Use HTTPS **on**, Minimum TLS Version
  **1.2**, TLS 1.3 **on**, Automatic HTTPS Rewrites **on**.
- **HSTS:** enable with max-age 12 months and include subdomains, but **only** if
  every subdomain you use is behind Cloudflare with HTTPS. Leave preload off.

### 5b. DNS
- **DNS → Records:** only the tunnel CNAMEs (`kmycapital.uk`, `www`) should point
  to `<id>.cfargotunnel.com`, and both must be **Proxied** (orange cloud). Delete any
  leftover **A/AAAA records with your home IP**, because they reveal where the Pi is.

### 5c. Bots and AI
- **Security → Bots:** **Bot Fight Mode on.**
- **AI Crawl Control** (or Security → Bots → "Block AI bots"): **Block on all pages**.
  Also turn on **AI Labyrinth** and **Managed robots.txt** if they are offered.
- **Security → Settings:** Browser Integrity Check **on**.

### 5d. WAF custom rules (Security → WAF → Custom rules)
For each rule, choose **Edit expression**, paste the expression, and set the action.
Keep them in this order.

**Rule 1: Block PHP and exploit probes** · Action: **Block**
```
(lower(http.request.uri.path) matches "\\.(php[0-9]?|phtml|phar|asp|aspx|jsp|cgi|env|sql|bak|ini|log|git|ya?ml|config)$")
or (lower(http.request.uri.path) contains "/.git")
or (lower(http.request.uri.path) contains "/.env")
or starts_with(lower(http.request.uri.path), "/wp-")
or (lower(http.request.uri.path) contains "phpmyadmin")
or (lower(http.request.uri.path) contains "xmlrpc")
or (lower(http.request.uri.path) contains "/vendor/")
or (lower(http.request.uri.path) contains "/cgi-bin/")
or (lower(http.request.uri.query) contains "allow_url_include")
or (lower(http.request.uri.query) contains "auto_prepend_file")
or (lower(http.request.uri.query) contains "php://")
```
> If the editor says `matches` (regex) isn't available on your plan, delete the
> first line and add instead:
> `or (http.request.uri.path.extension in {"php" "php5" "php7" "phtml" "phar" "asp" "aspx" "jsp" "cgi" "env" "sql" "bak" "ini" "log"})`

**Rule 2: Block bad methods and scanner tools** · Action: **Block**
```
(not http.request.method in {"GET" "HEAD" "POST" "OPTIONS"})
or (http.request.method eq "POST" and http.request.uri.path ne "/api/terminal/signals")
or (http.user_agent eq "")
or (lower(http.user_agent) contains "sqlmap")
or (lower(http.user_agent) contains "nuclei")
or (lower(http.user_agent) contains "nikto")
or (lower(http.user_agent) contains "zgrab")
or (lower(http.user_agent) contains "masscan")
or (lower(http.user_agent) contains "gobuster")
or (lower(http.user_agent) contains "ffuf")
or (lower(http.user_agent) contains "wpscan")
```

**Rule 3: Analysis endpoint only from the site itself** · Action: **Block**
```
(http.request.uri.path eq "/api/terminal/signals"
 and not any(http.request.headers["origin"][*] in {"https://kmycapital.uk" "https://www.kmycapital.uk"}))
```
Browsers always send `Origin` on these POSTs, so real visitors are unaffected.
Scripted bots calling the engine directly are blocked.

**Rule 4: Challenge cloud servers and Tor** · Action: **Managed Challenge**
```
(ip.src.asnum in {14061 16509 14618 15169 396982 8075 24940 16276 63949 20473 45102 132203 31898 9009 51167 212238}
 or ip.src.country eq "T1")
and not cf.client.bot
```
Most automated and AI-driven attack traffic comes from rented cloud servers
(DigitalOcean, AWS, Google Cloud, Azure, Hetzner, OVH, Linode, Vultr, Alibaba,
Tencent, Oracle, M247, Contabo, Datacamp) and Tor. Real people almost never browse from
these networks. A visitor on a VPN there gets one challenge, and the cookie it
sets then covers the rest of their visit, API calls included. Verified search
engines are exempt via `cf.client.bot`.

(Rule 5 is left free for later, for example a country block if you ever see an
attack coming from one place.)

### 5e. Rate limiting rule (Security → WAF → Rate limiting rules)
- **Name:** API flood protection
- **If incoming requests match:** `starts_with(http.request.uri.path, "/api/")`
- **Characteristics:** IP
- **Rate:** 30 requests per 10 seconds
- **Then:** Block for 10 seconds (the longest the Free plan allows)

Normal use of the calendar and terminal makes well under 10 API calls per page.

### 5f. Managed rules
**Security → WAF → Managed rules:** make sure the **Cloudflare Free Managed
Ruleset** is enabled. It is on by default and covers high-profile CVEs, including
new PHP and Next.js exploits as Cloudflare adds them.

### 5g. Check it's working
**Security → Events** (or Analytics → Security): within an hour you should see
blocks from rules 1, 2 and 4. If a real visitor reports a block, click the event to
see which rule fired.

Quick test from your Mac:
```bash
curl -s -o /dev/null -w '%{http_code}\n' https://kmycapital.uk/index.php   # 403 (Cloudflare block)
curl -s -o /dev/null -w '%{http_code}\n' https://kmycapital.uk/            # 200
```

---

## 6. Optional extras
- **SSH from outside your home:** don't port-forward 22. Add an SSH hostname to the
  tunnel and protect it with **Zero Trust → Access** (email one-time PIN, free for up
  to 50 users).
- **Rotate the FRED API key** if you haven't yet. It was in an old DEPLOY.md that
  may have been pushed to GitHub.
- **Reboots:** auto-updates may reboot the Pi at 04:30 when a kernel update needs it.
  All services start on boot. To turn this off, set
  `Automatic-Reboot "false"` in `/etc/apt/apt.conf.d/52kmy-unattended`.

---

## Sources
- [PHP December 2026 security releases](https://fieldeffect.com/blog/php-patches-critical-flaws-including-apache-rce)
- [Next.js December 2026 security release](https://www.netlify.com/changelog/2026-12-15-nextjs-security-vulnerabilities/)
- [.NET 8 end of support](https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/)
- [Cloudflare WAF plan features](https://developers.cloudflare.com/waf/)
