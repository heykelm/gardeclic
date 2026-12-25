function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders the inline GardeClic logo mark matching the AdVerdict brand system.
 */
export function brandLogoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 168 32" width="152" height="29" fill="none" aria-label="GardeClic">
  <rect width="32" height="32" rx="7" fill="#09090b"/>
  <path d="M16 7.5L23.5 10.5V16C23.5 20.5 20.3 23.6 16 25C11.7 23.6 8.5 20.5 8.5 16V10.5L16 7.5Z" stroke="#fafafa" stroke-width="2.4" stroke-linejoin="miter"/>
  <circle cx="16" cy="15.8" r="2.6" fill="#10b981"/>
  <text x="42" y="22.5" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif" font-size="19" font-weight="700" letter-spacing="-0.03em" fill="currentColor">GardeClic</text>
</svg>`;
}

/**
 * Shared AdVerdict-inspired design tokens (light/dark automatic).
 */
export const SHARED_STYLE = `
    :root {
      color-scheme: light dark;
      --bg: #fafafa;
      --card: #ffffff;
      --muted-bg: #f4f4f5;
      --border: #e4e4e7;
      --border-strong: #d4d4d8;
      --fg: #09090b;
      --muted: #52525b;
      --subtle: #71717a;
      --primary: #18181b;
      --primary-hover: #27272a;
      --primary-fg: #fafafa;
      --accent: #10b981;
      --accent-soft: #ecfdf5;
      --accent-fg: #065f46;
      --radius: 10px;
      --radius-lg: 14px;
      --shadow-sm: 0 1px 2px rgb(0 0 0 / 0.04);
      --font-sans: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #101010;
        --card: #171717;
        --muted-bg: #222222;
        --border: #2a2a2a;
        --border-strong: #3a3a3a;
        --fg: #f4f4f5;
        --muted: #a1a1aa;
        --subtle: #8b8b94;
        --primary: #f4f4f5;
        --primary-hover: #e4e4e7;
        --primary-fg: #101010;
        --accent: #10b981;
        --accent-soft: rgb(16 185 129 / 0.14);
        --accent-fg: #6ee7b7;
        --shadow-sm: none;
      }
    }

    *, *::before, *::after { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100vh;
      font-family: var(--font-sans);
      background:
        radial-gradient(900px 500px at 85% 0%, rgb(16 185 129 / 0.06), transparent 60%),
        radial-gradient(700px 420px at 10% 100%, rgb(24 24 27 / 0.03), transparent 60%),
        var(--bg);
      color: var(--fg);
      -webkit-font-smoothing: antialiased;
      line-height: 1.5;
    }

    a { color: inherit; }
    code {
      font-family: var(--font-mono);
      font-size: 0.85em;
      background: var(--muted-bg);
      border: 1px solid var(--border);
      padding: 0.12rem 0.4rem;
      border-radius: 6px;
    }
    .brand-link {
      display: inline-flex;
      align-items: center;
      text-decoration: none;
      color: var(--fg);
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 1.35rem 1.45rem;
      margin-bottom: 1rem;
      box-shadow: var(--shadow-sm);
    }
    .muted { color: var(--muted); }
    .subtle { color: var(--subtle); font-size: 0.85rem; }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      background: var(--accent-soft);
      color: var(--accent-fg);
      font-weight: 600;
      font-size: 0.74rem;
      padding: 0.22rem 0.6rem;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      background: var(--primary);
      color: var(--primary-fg);
      border: 1px solid transparent;
      border-radius: var(--radius);
      padding: 0.62rem 1rem;
      font-weight: 600;
      font-size: 0.9rem;
      text-decoration: none;
      cursor: pointer;
      transition: background-color 0.12s ease;
    }
    .btn:hover { background: var(--primary-hover); }
    .btn-accent {
      background: var(--accent);
      color: #052e16;
    }
    .btn-accent:hover { background: #34d399; }
    input[type="text"], input:not([type]) {
      background: var(--bg);
      color: var(--fg);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius);
      padding: 0.56rem 0.75rem;
      font-size: 0.92rem;
      outline: none;
    }
    input[type="text"]:focus, input:not([type]):focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgb(16 185 129 / 0.15);
    }
`;

/**
 * Renders the non-technical French /install guide page for clients.
 * Styled to match the AdVerdict design system, with zero admin links.
 */
export function installPage({ origin, siteId, calcomUrl }) {
  const safeSite = escapeHtml(siteId || "MON_SITE");
  const baseOrigin = origin || "https://gardeclic.nicehub.app";
  const scriptSnippet = `<script src="${baseOrigin}/s.js?site=${safeSite}" defer></script>`;
  const safeSnippet = escapeHtml(scriptSnippet);
  const safeCalcom =
    calcomUrl && /^https?:\/\//i.test(calcomUrl.trim()) ? calcomUrl.trim() : "";

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.svg" />
  <title>GardeClic — Installer la protection Google Ads en 3 minutes</title>
  <style>${SHARED_STYLE}
    .wrap { max-width: 720px; margin: 0 auto; padding: 1.75rem 1.25rem 3.5rem; }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 2rem;
    }
    .hero { margin-bottom: 1.75rem; }
    h1 {
      font-size: clamp(1.65rem, 3.8vw, 2.2rem);
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1.15;
      margin: 0.7rem 0 0.65rem;
    }
    .lead { color: var(--muted); font-size: 1rem; margin: 0; max-width: 60ch; }
    h2 { font-size: 1.08rem; font-weight: 700; letter-spacing: -0.015em; margin: 0.5rem 0 0.5rem; }
    h3 { font-size: 0.95rem; font-weight: 600; margin: 1.1rem 0 0.35rem; }
    p, li { color: var(--muted); font-size: 0.93rem; }
    strong { color: var(--fg); }
    ul, ol { margin: 0.35rem 0 0.25rem 1.2rem; padding: 0; }
    li { margin-bottom: 0.3rem; }
    .field-row {
      display: flex;
      gap: 0.6rem;
      flex-wrap: wrap;
      align-items: center;
      margin: 0.85rem 0;
    }
    .field-row input { flex: 1; min-width: 190px; font-family: var(--font-mono); font-size: 0.88rem; }
    pre {
      background: #09090b;
      color: #6ee7b7;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 0.9rem 1rem;
      overflow-x: auto;
      font-family: var(--font-mono);
      font-size: 0.83rem;
      margin: 0.5rem 0 0;
    }
    .divider { height: 1px; background: var(--border); margin: 0.95rem 0; }
    .cta-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      border-color: rgb(16 185 129 / 0.35);
      background: var(--accent-soft);
    }
    .cta-card h2 { color: var(--fg); margin: 0 0 0.2rem; }
    .cta-card p { color: var(--muted); margin: 0; }
    footer {
      margin-top: 2rem;
      text-align: center;
      color: var(--subtle);
      font-size: 0.82rem;
    }
  </style>
</head>
<body>
  <main class="wrap">
    <header class="topbar">
      <a class="brand-link" href="/">${brandLogoSvg()}</a>
      <span class="pill">Protection Google Ads</span>
    </header>

    <section class="hero">
      <span class="pill">Installation en 3 minutes · Sans coder</span>
      <h1>Installer GardeClic sur votre site</h1>
      <p class="lead">
        Protégez votre budget Google Ads contre les clics répétés et les robots.
        La balise ne s'active que sur les visiteurs venant d'une annonce Google (<code>gclid</code> / <code>gbraid</code> / <code>wbraid</code>), sans ralentir vos pages ni utiliser de cookies intrusifs.
      </p>
    </section>

    <section class="card">
      <span class="pill">Étape 1</span>
      <h2>Copiez votre balise GardeClic</h2>
      <p>Indiquez l'identifiant de votre site (minuscules, chiffres, <code>-</code> ou <code>_</code>) puis copiez la ligne ci-dessous :</p>
      <div class="field-row">
        <input id="site-id" type="text" value="${safeSite}" aria-label="Identifiant du site" pattern="[a-z0-9_-]{2,40}" />
        <button id="copy-btn" type="button" class="btn">Copier la balise</button>
      </div>
      <pre id="snippet-box">${safeSnippet}</pre>
    </section>

    <section class="card">
      <span class="pill">Étape 2</span>
      <h2>Collez-la dans l'en-tête (&lt;head&gt;) de votre site</h2>

      <h3>WordPress (avec le plugin gratuit WPCode)</h3>
      <ol>
        <li>Allez dans <strong>Extensions &rarr; Ajouter</strong>, installez et activez <strong>WPCode</strong> (gratuit).</li>
        <li>Ouvrez <strong>Code Snippets &rarr; Header &amp; Footer</strong>.</li>
        <li>Collez la balise dans <strong>Header</strong> puis cliquez sur <strong>Save Changes</strong>.</li>
      </ol>

      <div class="divider"></div>

      <h3>Wix / Shopify / Webflow</h3>
      <ul>
        <li><strong>Wix :</strong> <em>Paramètres &rarr; Code personnalisé &rarr; Ajouter un code</em> &rarr; coller dans <strong>Head</strong> sur <strong>Toutes les pages</strong>.</li>
        <li><strong>Shopify :</strong> <em>Boutique en ligne &rarr; Thèmes &rarr; Modifier le code</em> &rarr; ouvrez <code>theme.liquid</code> et collez juste avant <code>&lt;/head&gt;</code>.</li>
        <li><strong>Webflow :</strong> <em>Project Settings &rarr; Custom Code &rarr; Head Code</em> &rarr; collez puis publiez.</li>
      </ul>

      <div class="divider"></div>

      <h3>Google Tag Manager (GTM)</h3>
      <ol>
        <li>Ouvrez votre conteneur GTM &rarr; <strong>Balises &rarr; Nouvelle</strong>.</li>
        <li>Type : <strong>HTML personnalisée</strong>, collez la balise ci-dessus.</li>
        <li>Déclencheur : <strong>All Pages</strong>, enregistrez puis cliquez sur <strong>Publier</strong>.</li>
      </ol>
    </section>

    <section class="card">
      <span class="pill">Étape 3</span>
      <h2>Vérifiez que tout fonctionne</h2>
      <p style="margin-bottom:0;">
        Ouvrez votre site en ajoutant <code>?gclid=test123</code> à la fin de l'URL : GardeClic enregistre immédiatement le clic test pour votre site, de façon totalement isolée.
      </p>
    </section>

    ${
      safeCalcom
        ? `<section class="card cta-card">
      <div>
        <h2>Besoin d'un coup de main ?</h2>
        <p>On vérifie ensemble votre balise et vos fuites Google Ads en direct.</p>
      </div>
      <a class="btn btn-accent" href="${escapeHtml(safeCalcom)}" target="_blank" rel="noopener noreferrer">Installer avec moi en 15 min</a>
    </section>`
        : ""
    }

    <footer>GardeClic — Self-hosted Google Ads Click Guard</footer>
  </main>

  <script>
    (function () {
      var input = document.getElementById("site-id");
      var pre = document.getElementById("snippet-box");
      var btn = document.getElementById("copy-btn");
      var base = ${JSON.stringify(baseOrigin)};
      function currentTag() {
        var raw = (input.value || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
        var site = raw.length >= 2 ? raw.slice(0, 40) : "MON_SITE";
        return '<script src="' + base + '/s.js?site=' + site + '" defer><\\/script>';
      }
      input.addEventListener("input", function () {
        pre.textContent = currentTag();
      });
      btn.addEventListener("click", function () {
        var tag = currentTag();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(tag);
          btn.textContent = "Copié !";
          setTimeout(function () { btn.textContent = "Copier la balise"; }, 1800);
        }
      });
    })();
  </script>
</body>
</html>
`;
}
