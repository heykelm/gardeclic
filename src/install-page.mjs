function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders the non-technical French /install guide page for clients.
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
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Installer GardeClic en 3 minutes</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body {
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 2rem 1rem 4rem;
      background: #0b0e14;
      color: #edf2f7;
      line-height: 1.55;
    }
    .wrap { max-width: 760px; margin: 0 auto; }
    h1 { font-size: 1.9rem; margin: 0 0 0.5rem; }
    .lead { color: #9aa5b4; margin: 0 0 1.75rem; font-size: 1.05rem; }
    .card {
      background: #131822;
      border: 1px solid #242c3d;
      border-radius: 12px;
      padding: 1.25rem 1.4rem;
      margin-bottom: 1.1rem;
    }
    .step-badge {
      display: inline-block;
      background: #1e293b;
      color: #93c5fd;
      font-weight: 700;
      font-size: 0.78rem;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      margin-bottom: 0.5rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    h2 { font-size: 1.15rem; margin: 0 0 0.6rem; }
    h3 { font-size: 1rem; margin: 1rem 0 0.35rem; color: #dbeafe; }
    p, li { color: #cbd5e1; }
    ul, ol { margin: 0.4rem 0 0.4rem 1.25rem; padding: 0; }
    .field-row {
      display: flex;
      gap: 0.6rem;
      flex-wrap: wrap;
      align-items: center;
      margin: 0.75rem 0;
    }
    input[type="text"] {
      background: #0b0e14;
      color: #f8fafc;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 0.55rem 0.75rem;
      font-size: 0.95rem;
      min-width: 220px;
    }
    pre {
      background: #0b0e14;
      border: 1px solid #293245;
      border-radius: 8px;
      padding: 0.85rem 1rem;
      overflow-x: auto;
      font-size: 0.88rem;
      color: #a5f3fc;
      margin: 0.6rem 0;
    }
    button.copy-btn {
      background: #2563eb;
      color: #ffffff;
      border: 0;
      border-radius: 8px;
      padding: 0.55rem 0.95rem;
      font-weight: 600;
      cursor: pointer;
      font-size: 0.9rem;
    }
    button.copy-btn:hover { background: #1d4ed8; }
    .cta-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      background: linear-gradient(135deg, #162238, #111827);
      border: 1px solid #2e4a7d;
    }
    a.cta-btn {
      display: inline-block;
      background: #10b981;
      color: #052e16;
      font-weight: 700;
      text-decoration: none;
      padding: 0.75rem 1.2rem;
      border-radius: 9px;
      white-space: nowrap;
    }
    a.cta-btn:hover { background: #34d399; }
    .muted { color: #94a3b8; font-size: 0.88rem; }
  </style>
</head>
<body>
  <main class="wrap">
    <h1>Installer GardeClic en 3 étapes</h1>
    <p class="lead">
      Protégez votre budget Google Ads en 3 minutes, sans coder et sans ralentir votre site.
      La balise ne s'active que sur les visiteurs venant d'une annonce Google (<code>gclid</code> / <code>gbraid</code> / <code>wbraid</code>).
    </p>

    <section class="card">
      <span class="step-badge">Étape 1</span>
      <h2>Copiez votre balise GardeClic</h2>
      <p>Indiquez l'identifiant de votre site (lettres minuscules, chiffres, <code>-</code> ou <code>_</code>) puis copiez la ligne ci-dessous :</p>
      <div class="field-row">
        <label for="site-id" class="muted">Identifiant du site :</label>
        <input id="site-id" type="text" value="${safeSite}" pattern="[a-z0-9_-]{2,40}" />
        <button id="copy-btn" type="button" class="copy-btn">Copier la balise</button>
      </div>
      <pre id="snippet-box">${safeSnippet}</pre>
    </section>

    <section class="card">
      <span class="step-badge">Étape 2</span>
      <h2>Collez-la dans l'en-tête (&lt;head&gt;) de votre site</h2>

      <h3>WordPress (avec le plugin gratuit WPCode)</h3>
      <ol>
        <li>Dans WordPress, allez dans <strong>Extensions &rarr; Ajouter</strong>, installez et activez <strong>WPCode</strong> (gratuit).</li>
        <li>Ouvrez <strong>Code Snippets &rarr; Header &amp; Footer</strong>.</li>
        <li>Collez votre balise dans la case <strong>Header</strong> puis cliquez sur <strong>Save Changes</strong>.</li>
      </ol>

      <h3>Wix / Shopify / Webflow</h3>
      <ul>
        <li><strong>Wix :</strong> <em>Paramètres &rarr; Code personnalisé &rarr; Ajouter un code</em> &rarr; coller dans <strong>Head</strong> sur <strong>Toutes les pages</strong>.</li>
        <li><strong>Shopify :</strong> <em>Boutique en ligne &rarr; Thèmes &rarr; Modifier le code</em> &rarr; ouvrez <code>theme.liquid</code> et collez la balise juste avant <code>&lt;/head&gt;</code>.</li>
        <li><strong>Webflow :</strong> <em>Project Settings &rarr; Custom Code &rarr; Head Code</em> &rarr; collez la balise et publiez.</li>
      </ul>

      <h3>Google Tag Manager (GTM)</h3>
      <ol>
        <li>Ouvrez votre conteneur GTM &rarr; <strong>Balises &rarr; Nouvelle</strong>.</li>
        <li>Type de balise : <strong>HTML personnalisée</strong>, collez la balise ci-dessus.</li>
        <li>Déclencheur : <strong>All Pages</strong>, enregistrez puis cliquez sur <strong>Envoyer / Publier</strong>.</li>
      </ol>
    </section>

    <section class="card">
      <span class="step-badge">Étape 3</span>
      <h2>Vérifiez que tout remonte</h2>
      <p>
        Visitez votre site en ajoutant <code>?gclid=test123</code> à la fin de l'URL : GardeClic enregistre immédiatement le clic test pour votre site sans toucher à vos autres clients.
      </p>
    </section>

    ${
      safeCalcom
        ? `<section class="card cta-box">
      <div>
        <h2>Besoin d'un coup de main ?</h2>
        <p class="muted" style="margin:0;">On vérifie ensemble votre balise et vos fuites Google Ads en direct.</p>
      </div>
      <a class="cta-btn" href="${escapeHtml(safeCalcom)}" target="_blank" rel="noopener noreferrer">Installer avec moi en 15 min</a>
    </section>`
        : ""
    }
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
