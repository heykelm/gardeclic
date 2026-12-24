# GardeClic — Self-hosted Google Ads Click Guard

**Zero-dependency, open-source click-fraud guard & MCP server.**

[![npm version](https://img.shields.io/npm/v/gardeclic.svg)](https://www.npmjs.com/package/gardeclic)
[![npm downloads](https://img.shields.io/npm/dm/gardeclic.svg)](https://www.npmjs.com/package/gardeclic)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.heykelm%2Fgardeclic-6366f1.svg)](https://registry.modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](package.json)

Protect Google Ads budgets across all your sites (local services, e-commerce, VTC/taxis, marketplaces) without paying monthly ClickCease/SaaS fees, without browser fingerprinting, and without black-box scores.

```
Landing Page (/s.js)  ──►  GardeClic (7 named rules)  ──►  Google Ads IP Exclusion
  paid clicks only           repeat, burst, bots,           + Resend / Webhook alert
  (gclid/gbraid/wbraid)      cloud CIDRs, cross-site        + CSV export & Dashboard
```

Google Ads **does not expose clicker IPs**. GardeClic runs a tiny first-party beacon on your landing pages, evaluates transparent rules on your own server, and pushes IPv4 exclusions directly to your Google Ads campaigns (up to Google's 500 IPs/campaign cap).

---

## Install in 10 seconds with your AI Agent

Using **Antigravity**, **Cursor**, or **Claude Code**? You do not need to configure anything manually—just paste this prompt to your AI agent:

> *"Clone `https://github.com/heykelm/gardeclic`, install its MCP server in this project, run `gardeclic_setup`, and inject the `/s.js` tracking snippet into my site."*

---

## What it flags (transparent rules)

Rules live in [`src/rules.mjs`](src/rules.mjs). Every rule is named and can be toggled in `.env`:

| Rule | What it detects |
| --- | --- |
| `repeat_paid` | Too many paid clicks from one IP in the window (default: 4 / 24h) |
| `network_repeat` | Same IP hitting **multiple sites** in your portfolio (click farm / competitor) |
| `burst` | Rapid-fire paid clicks in a short burst (default: 3 / 2 min) |
| `click_id_reuse` | Same `gclid` / `gbraid` / `wbraid` replayed from **2+ distinct IPs** |
| `bot_ua` | Empty or automation user-agent (`curl`, headless browsers, scrapers…) |
| `hosting` | IPv4 in cloud / datacenter CIDRs (AWS, GCP, Azure, OVH, Hetzner, DO…) |
| `ua_churn` | Too many distinct user-agents from a single IP in the window |

Add extra hosting/VPN CIDRs in `data/hosting.cidrs` (see `hosting.cidrs.example`). This is a deterministic public-range heuristic, not a commercial IP-intel feed.

---

## MCP Server (10 tools for AI agents)

GardeClic exposes a native stdio **Model Context Protocol (MCP)** server (`src/mcp.mjs`) with zero external dependencies:

- `gardeclic_setup` — creates `.env`, `data/`, `.cursor/mcp.json`, and optionally patches your site
- `gardeclic_diagnose` — checklist of what is missing (snippet, collector, alerts, Ads tokens)
- `gardeclic_status` — live health snapshot (sites, rules, alerts, hit/block counts)
- `gardeclic_add_site` — register a site with its Google Ads `customerId` and `campaignIds`
- `gardeclic_install_snippet` — auto-patches Next.js `layout.{tsx,jsx,js}` or `index.html`
- `gardeclic_set_alerts` — configure Resend email and/or webhook notifications
- `gardeclic_list_hits` / `gardeclic_list_blocks` — inspect recent paid clicks and flagged IPs
- `gardeclic_exclude_ip` / `gardeclic_sync_ads` — block an IPv4 and push exclusions to Google Ads

### Connect to Cursor / Claude Desktop / Antigravity

```bash
git clone https://github.com/heykelm/gardeclic.git
cd gardeclic
node src/cli.mjs init
```

Add to your MCP config (see `mcp.example.json`):

```json
{
  "mcpServers": {
    "gardeclic": {
      "command": "node",
      "args": ["/ABS/PATH/TO/gardeclic/src/mcp.mjs"],
      "env": {
        "GARDECLIC_HOME": "/ABS/PATH/TO/gardeclic",
        "GARDECLIC_PROJECT": "/ABS/PATH/TO/your-site-repo"
      }
    }
  }
}
```

---

## Run & Deploy

### Local / Node.js (`>= 20`)

```bash
cp .env.example .env
npm start
```

Open `http://localhost:8787/?key=your-key`. Put your sites in `data/sites.json` (created from `sites.example.json`).

### Vercel (Serverless + KV)

```bash
vercel --prod
```

Attach a **Vercel KV (Upstash)** store (`KV_REST_API_URL` / `KV_REST_API_TOKEN`) so hits and blocks persist across invocations, then set `GARDECLIC_DASHBOARD_KEY` and `GARDECLIC_PUBLIC_ORIGIN=https://<your-app>.vercel.app`.

### Docker

```bash
docker build -t gardeclic .
docker run --rm -p 8787:8787 --env-file .env -v gardeclic-data:/app/data gardeclic
```

Add the beacon to any landing page:

```html
<script src="https://YOUR-INSTANCE/s.js" data-site="your-site-id"></script>
```

---

## Alerts & What it does not do

- **Alerts:** Sends one email (Resend) and/or JSON webhook when a **new** IP is flagged (set `GARDECLIC_ALERT_EMAIL` + `RESEND_API_KEY`, or `GARDECLIC_WEBHOOK_URL`).
- **Scope:** GardeClic does not fingerprint devices, does not force Google to issue click refunds, and does not see other advertisers' traffic. Cross-site detection (`network_repeat`) works across **your** own network of sites.

## Tests & License

```bash
npm test
```

MIT License — zero npm dependencies (`node:http`, `node:fs`, `node:crypto`, `node:test`).
