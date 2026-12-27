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

const INSTALL_COPY = {
  fr: {
    pageTitle: "GardeClic — Installer la protection Google Ads en 3 minutes",
    metaDescription:
      "Protégez votre budget Google Ads contre les clics répétés et les robots. Installation en 3 minutes, sans cookies intrusifs.",
    topbarPill: "Protection Google Ads",
    heroPill: "Installation en 3 minutes · Sans coder",
    heroTitle: "Installer GardeClic sur votre site",
    heroLead:
      'Protégez votre budget Google Ads contre les clics répétés et les robots. La balise ne s\'active que sur les visiteurs venant d\'une annonce Google (<code>gclid</code> / <code>gbraid</code> / <code>wbraid</code>), sans ralentir vos pages ni utiliser de cookies intrusifs.',
    step1Pill: "Étape 1",
    step1Title: "Copiez votre balise GardeClic",
    step1Desc:
      "Indiquez l'identifiant de votre site (minuscules, chiffres, <code>-</code> ou <code>_</code>) puis copiez la ligne ci-dessous :",
    siteIdAria: "Identifiant du site",
    copyBtn: "Copier la balise",
    copiedBtn: "Copié !",
    step2Pill: "Étape 2",
    step2Title: "Collez-la dans l'en-tête (&lt;head&gt;) de votre site",
    wpTitle: "WordPress (avec le plugin gratuit WPCode)",
    wpStep1:
      "Allez dans <strong>Extensions &rarr; Ajouter</strong>, installez et activez <strong>WPCode</strong> (gratuit).",
    wpStep2:
      "Ouvrez <strong>Code Snippets &rarr; Header &amp; Footer</strong>.",
    wpStep3:
      "Collez la balise dans <strong>Header</strong> puis cliquez sur <strong>Save Changes</strong>.",
    cmsTitle: "Wix / Shopify / Webflow",
    cmsWix:
      "<strong>Wix :</strong> <em>Paramètres &rarr; Code personnalisé &rarr; Ajouter un code</em> &rarr; coller dans <strong>Head</strong> sur <strong>Toutes les pages</strong>.",
    cmsShopify:
      "<strong>Shopify :</strong> <em>Boutique en ligne &rarr; Thèmes &rarr; Modifier le code</em> &rarr; ouvrez <code>theme.liquid</code> et collez juste avant <code>&lt;/head&gt;</code>.",
    cmsWebflow:
      "<strong>Webflow :</strong> <em>Project Settings &rarr; Custom Code &rarr; Head Code</em> &rarr; collez puis publiez.",
    gtmTitle: "Google Tag Manager (GTM)",
    gtmStep1:
      "Ouvrez votre conteneur GTM &rarr; <strong>Balises &rarr; Nouvelle</strong>.",
    gtmStep2:
      "Type : <strong>HTML personnalisée</strong>, collez la balise ci-dessus.",
    gtmStep3:
      "Déclencheur : <strong>All Pages</strong>, enregistrez puis cliquez sur <strong>Publier</strong>.",
    step3Pill: "Étape 3",
    step3Title: "Vérifiez que tout fonctionne",
    step3Desc:
      "Ouvrez votre site en ajoutant <code>?gclid=test123</code> à la fin de l'URL : GardeClic enregistre immédiatement le clic test pour votre site, de façon totalement isolée.",
    ctaTitle: "Besoin d'un coup de main ?",
    ctaDesc:
      "On vérifie ensemble votre balise et vos fuites Google Ads en direct.",
    ctaBtn: "Installer avec moi en 15 min",
    footerAria: "Pied de page NiceHub",
    footerPromoTitle: "Chauffeur VTC ou flotte ?",
    footerPromoDesc:
      "Gérez réservations, dispatch et clients directs sur une seule plateforme B2B.",
    footerPromoCta: "Découvrir nicehub.app →",
    footer: "Protection anti-fraude Google Ads · Par NiceHub",
    footerMentions: "Mentions",
    footerPrivacy: "Confidentialité",
    footerTerms: "CGV",
    defaultSite: "MON_SITE",
  },
  en: {
    pageTitle: "GardeClic — Install Google Ads click protection in 3 minutes",
    metaDescription:
      "Protect your Google Ads budget from repeated clicks and bots. 3-minute setup, zero intrusive cookies.",
    topbarPill: "Google Ads Protection",
    heroPill: "3-minute setup · No coding",
    heroTitle: "Install GardeClic on your site",
    heroLead:
      'Protect your Google Ads budget from repeated clicks and bots. The beacon only fires for visitors coming from a Google ad (<code>gclid</code> / <code>gbraid</code> / <code>wbraid</code>), with zero impact on page speed and no intrusive cookies.',
    step1Pill: "Step 1",
    step1Title: "Copy your GardeClic tag",
    step1Desc:
      "Enter your site identifier (lowercase letters, numbers, <code>-</code> or <code>_</code>) and copy the line below:",
    siteIdAria: "Site identifier",
    copyBtn: "Copy tag",
    copiedBtn: "Copied!",
    step2Pill: "Step 2",
    step2Title: "Paste it inside your site &lt;head&gt;",
    wpTitle: "WordPress (with the free WPCode plugin)",
    wpStep1:
      "Go to <strong>Plugins &rarr; Add New</strong>, install and activate <strong>WPCode</strong> (free).",
    wpStep2:
      "Open <strong>Code Snippets &rarr; Header &amp; Footer</strong>.",
    wpStep3:
      "Paste the tag into <strong>Header</strong> and click <strong>Save Changes</strong>.",
    cmsTitle: "Wix / Shopify / Webflow",
    cmsWix:
      "<strong>Wix:</strong> <em>Settings &rarr; Custom Code &rarr; Add Custom Code</em> &rarr; paste in <strong>Head</strong> on <strong>All pages</strong>.",
    cmsShopify:
      "<strong>Shopify:</strong> <em>Online Store &rarr; Themes &rarr; Edit code</em> &rarr; open <code>theme.liquid</code> and paste right before <code>&lt;/head&gt;</code>.",
    cmsWebflow:
      "<strong>Webflow:</strong> <em>Project Settings &rarr; Custom Code &rarr; Head Code</em> &rarr; paste and publish.",
    gtmTitle: "Google Tag Manager (GTM)",
    gtmStep1:
      "Open your GTM container &rarr; <strong>Tags &rarr; New</strong>.",
    gtmStep2:
      "Tag type: <strong>Custom HTML</strong>, paste the tag above.",
    gtmStep3:
      "Trigger: <strong>All Pages</strong>, save and click <strong>Submit / Publish</strong>.",
    step3Pill: "Step 3",
    step3Title: "Verify it works",
    step3Desc:
      "Open your site with <code>?gclid=test123</code> appended to the URL: GardeClic immediately records the test click for your site in complete isolation.",
    ctaTitle: "Need a hand?",
    ctaDesc:
      "We can verify your tag and check for Google Ads click waste live together.",
    ctaBtn: "Set it up with me in 15 min",
    footerAria: "NiceHub footer",
    footerPromoTitle: "Private chauffeur or fleet?",
    footerPromoDesc:
      "Manage bookings, dispatch, and direct clients on one B2B platform.",
    footerPromoCta: "Explore nicehub.app →",
    footer: "Google Ads click-fraud protection · By NiceHub",
    footerMentions: "Legal",
    footerPrivacy: "Privacy",
    footerTerms: "Terms",
    defaultSite: "MY_SITE",
  },
};

export function resolveInstallLang(rawLang, acceptLanguage) {
  const explicit = String(rawLang ?? "").trim().toLowerCase();
  if (explicit === "fr" || explicit === "en") return explicit;
  const header = String(acceptLanguage ?? "").trim().toLowerCase();
  if (!header) return "fr";
  const primary = header.split(",")[0]?.split(";")[0]?.trim() || "";
  return primary.startsWith("fr") ? "fr" : "en";
}

/**
 * Renders the bilingual (FR/EN) non-technical /install guide page for clients.
 * Styled to match the AdVerdict design system, with zero admin links.
 */
export function installPage({ origin, siteId, calcomUrl, lang }) {
  const activeLang = lang === "en" ? "en" : "fr";
  const t = INSTALL_COPY[activeLang];
  const safeSite = escapeHtml(siteId || t.defaultSite);
  const baseOrigin = origin || "https://gardeclic.nicehub.app";
  const scriptSnippet = `<script src="${baseOrigin}/s.js?site=${safeSite}" defer></script>`;
  const safeSnippet = escapeHtml(scriptSnippet);
  const safeCalcom =
    calcomUrl && /^https?:\/\//i.test(calcomUrl.trim()) ? calcomUrl.trim() : "";

  return `<!doctype html>
<html lang="${activeLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.svg" />
  <title>${escapeHtml(t.pageTitle)}</title>
  <meta name="description" content="${escapeHtml(t.metaDescription)}" />
  <style>${SHARED_STYLE}
    .wrap { max-width: 720px; margin: 0 auto; padding: 1.75rem 1.25rem 3.5rem; }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
      margin-bottom: 2rem;
    }
    .topbar-right {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .lang-switch {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--border);
      background: var(--card);
      border-radius: 999px;
      padding: 0.14rem;
    }
    .lang-switch button {
      border: 0;
      background: transparent;
      color: var(--subtle);
      font-family: var(--font-sans);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 0.24rem 0.55rem;
      border-radius: 999px;
      cursor: pointer;
    }
    .lang-switch button[aria-pressed="true"] {
      background: var(--primary);
      color: var(--primary-fg);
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
    .nicehub-b2b-main {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
      flex: 1;
    }
    .nicehub-b2b-copy {
      min-width: 0;
      flex: 1;
    }
    .nicehub-b2b-title {
      font-size: 14.5px;
      font-weight: 700;
      color: #fafafa;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      line-height: 1.3;
      margin-bottom: 3px;
    }
    .nicehub-b2b-desc {
      font-size: 12.5px;
      color: #d1e7dd;
      line-height: 1.45;
    }
    @keyframes nhSnowDrift {
      from { transform: translateY(-20px) translateX(0); }
      to { transform: translateY(110px) translateX(18px); }
    }
    @keyframes nhSnowDriftSlow {
      from { transform: translateY(-30px) translateX(8px); }
      to { transform: translateY(130px) translateX(-14px); }
    }
    .nh-b2b-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 99px;
      background: linear-gradient(135deg, #f8d47c 0%, #d89b2b 100%);
      color: #09090b;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.04em;
      white-space: nowrap;
      vertical-align: middle;
    }
    .nicehub-b2b-btn {
      position: relative;
      overflow: hidden;
      min-height: 36px;
      padding: 7px 14px;
      font-size: 13px;
      white-space: nowrap;
      background: linear-gradient(135deg, #f8d47c 0%, #d89b2b 100%) !important;
      color: #09090b !important;
      border-color: #eab308 !important;
      font-weight: 700 !important;
      box-shadow: 0 0 0 0 rgb(234 179 8 / 0.45);
      animation: nhBtnPulse 2.8s ease-in-out infinite;
    }
    .nicehub-b2b-btn:hover {
      filter: brightness(1.06);
      transform: translateY(-1px);
    }
    .nicehub-b2b-btn:focus-visible {
      outline: 2px solid #f8d47c;
      outline-offset: 3px;
    }
    .nicehub-b2b-btn::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(110deg, transparent 25%, rgb(255 255 255 / 0.45) 50%, transparent 75%);
      transform: translateX(-120%);
      animation: nhBtnSheen 3.6s ease-in-out infinite;
      pointer-events: none;
    }
    @keyframes nhBtnPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgb(234 179 8 / 0.42); }
      50% { box-shadow: 0 0 0 7px rgb(234 179 8 / 0); }
    }
    @keyframes nhBtnSheen {
      0%, 60% { transform: translateX(-120%); }
      100% { transform: translateX(120%); }
    }
    .site-footer {
      position: relative;
      overflow: hidden;
      margin-top: 28px;
      border-radius: 14px;
      border: 1px solid rgb(245 201 107 / 0.38);
      background: linear-gradient(115deg, #0b241d 0%, #113529 52%, #0b1f1a 100%);
      color: #f4f4f5;
      padding: 18px 20px 14px;
    }
    .site-footer > * {
      position: relative;
      z-index: 1;
    }
    .site-footer::before,
    .site-footer::after {
      content: '';
      position: absolute;
      inset: -40px 0 0 0;
      pointer-events: none;
      z-index: 0;
      background-repeat: repeat;
    }
    .site-footer::before {
      background-image:
        radial-gradient(2px 2px at 18% 20%, rgb(255 255 255 / 0.85) 50%, transparent 100%),
        radial-gradient(1.5px 1.5px at 42% 65%, rgb(255 255 255 / 0.7) 50%, transparent 100%),
        radial-gradient(2.2px 2.2px at 68% 30%, rgb(255 255 255 / 0.8) 50%, transparent 100%),
        radial-gradient(1.5px 1.5px at 88% 75%, rgb(255 255 255 / 0.65) 50%, transparent 100%),
        radial-gradient(1.8px 1.8px at 28% 85%, rgb(255 255 255 / 0.75) 50%, transparent 100%);
      background-size: 220px 110px;
      animation: nhSnowDrift 9s linear infinite;
    }
    .site-footer::after {
      background-image:
        radial-gradient(1.4px 1.4px at 12% 50%, rgb(255 255 255 / 0.55) 50%, transparent 100%),
        radial-gradient(1.8px 1.8px at 56% 18%, rgb(255 255 255 / 0.6) 50%, transparent 100%),
        radial-gradient(1.2px 1.2px at 78% 58%, rgb(255 255 255 / 0.5) 50%, transparent 100%),
        radial-gradient(1.5px 1.5px at 94% 25%, rgb(255 255 255 / 0.55) 50%, transparent 100%);
      background-size: 260px 130px;
      animation: nhSnowDriftSlow 14s linear infinite;
    }
    .site-footer-promo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 14px;
      border-bottom: 1px solid rgb(255 255 255 / 0.12);
    }
    .site-footer-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding-top: 12px;
      font-size: 11.5px;
      color: rgb(209 231 221 / 0.78);
    }
    .site-footer-meta a {
      color: rgb(209 231 221 / 0.9);
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      border-radius: 4px;
    }
    .site-footer-meta a:hover {
      color: #fafafa;
      text-decoration: underline;
    }
    .site-footer-meta a:focus-visible {
      outline: 2px solid #f8d47c;
      outline-offset: 2px;
    }
    .site-footer-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .site-footer-sep { color: rgb(209 231 221 / 0.4); }
    @media (max-width: 640px) {
      .site-footer { padding: 16px; }
      .site-footer-promo {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
      }
      .nicehub-b2b-main {
        align-items: flex-start;
        gap: 12px;
      }
      .site-footer-promo .nicehub-b2b-btn {
        width: 100%;
        min-height: 44px;
        justify-content: center;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .site-footer::before,
      .site-footer::after,
      .nicehub-b2b-btn,
      .nicehub-b2b-btn::after { animation: none !important; }
      .nicehub-b2b-btn:hover { transform: none; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a class="brand-link" href="/">${brandLogoSvg()}</a>
      <div class="topbar-right">
        <span class="pill" data-i18n="topbarPill">${escapeHtml(t.topbarPill)}</span>
        <div class="lang-switch" role="group" aria-label="Language">
          <button type="button" data-lang-btn="fr" aria-pressed="${activeLang === "fr"}">FR</button>
          <button type="button" data-lang-btn="en" aria-pressed="${activeLang === "en"}">EN</button>
        </div>
      </div>
    </header>

    <main>
    <section class="hero">
      <span class="pill" data-i18n="heroPill">${escapeHtml(t.heroPill)}</span>
      <h1 data-i18n="heroTitle">${escapeHtml(t.heroTitle)}</h1>
      <p class="lead" data-i18n-html="heroLead">${t.heroLead}</p>
    </section>

    <section class="card">
      <span class="pill" data-i18n="step1Pill">${escapeHtml(t.step1Pill)}</span>
      <h2 data-i18n="step1Title">${escapeHtml(t.step1Title)}</h2>
      <p data-i18n-html="step1Desc">${t.step1Desc}</p>
      <div class="field-row">
        <input id="site-id" type="text" value="${safeSite}" aria-label="${escapeHtml(t.siteIdAria)}" pattern="[a-z0-9_-]{2,40}" />
        <button id="copy-btn" type="button" class="btn" data-i18n="copyBtn">${escapeHtml(t.copyBtn)}</button>
      </div>
      <pre id="snippet-box">${safeSnippet}</pre>
    </section>

    <section class="card">
      <span class="pill" data-i18n="step2Pill">${escapeHtml(t.step2Pill)}</span>
      <h2 data-i18n-html="step2Title">${t.step2Title}</h2>

      <h3 data-i18n="wpTitle">${escapeHtml(t.wpTitle)}</h3>
      <ol>
        <li data-i18n-html="wpStep1">${t.wpStep1}</li>
        <li data-i18n-html="wpStep2">${t.wpStep2}</li>
        <li data-i18n-html="wpStep3">${t.wpStep3}</li>
      </ol>

      <div class="divider"></div>

      <h3 data-i18n="cmsTitle">${escapeHtml(t.cmsTitle)}</h3>
      <ul>
        <li data-i18n-html="cmsWix">${t.cmsWix}</li>
        <li data-i18n-html="cmsShopify">${t.cmsShopify}</li>
        <li data-i18n-html="cmsWebflow">${t.cmsWebflow}</li>
      </ul>

      <div class="divider"></div>

      <h3 data-i18n="gtmTitle">${escapeHtml(t.gtmTitle)}</h3>
      <ol>
        <li data-i18n-html="gtmStep1">${t.gtmStep1}</li>
        <li data-i18n-html="gtmStep2">${t.gtmStep2}</li>
        <li data-i18n-html="gtmStep3">${t.gtmStep3}</li>
      </ol>
    </section>

    <section class="card">
      <span class="pill" data-i18n="step3Pill">${escapeHtml(t.step3Pill)}</span>
      <h2 data-i18n="step3Title">${escapeHtml(t.step3Title)}</h2>
      <p style="margin-bottom:0;" data-i18n-html="step3Desc">${t.step3Desc}</p>
    </section>

    ${
      safeCalcom
        ? `<section class="card cta-card">
      <div>
        <h2 data-i18n="ctaTitle">${escapeHtml(t.ctaTitle)}</h2>
        <p data-i18n="ctaDesc">${escapeHtml(t.ctaDesc)}</p>
      </div>
      <a class="btn btn-accent" href="${escapeHtml(safeCalcom)}" target="_blank" rel="noopener noreferrer" data-i18n="ctaBtn">${escapeHtml(t.ctaBtn)}</a>
    </section>`
        : ""
    }

    </main>

    <footer class="site-footer" aria-label="${escapeHtml(t.footerAria)}">
      <div class="site-footer-promo">
        <div class="nicehub-b2b-main">
          <img src="/nicehub-logo.png" alt="NiceHub" width="46" height="46" loading="lazy" decoding="async" style="width:46px;height:46px;aspect-ratio:1/1;border-radius:11px;flex-shrink:0;display:block;object-fit:cover;box-shadow:0 4px 12px rgb(0 0 0 / 0.35);" />
          <div class="nicehub-b2b-copy">
            <div class="nicehub-b2b-title"><span data-i18n="footerPromoTitle">${escapeHtml(t.footerPromoTitle)}</span><span class="nh-b2b-pill">B2B PLATFORM</span></div>
            <div class="nicehub-b2b-desc" data-i18n="footerPromoDesc">${escapeHtml(t.footerPromoDesc)}</div>
          </div>
        </div>
        <a class="btn nicehub-b2b-btn" href="https://nicehub.app" target="_blank" rel="noopener noreferrer" data-i18n="footerPromoCta" style="white-space:nowrap;">${escapeHtml(t.footerPromoCta)}</a>
      </div>
      <div class="site-footer-meta">
        <span data-i18n="footer">${escapeHtml(t.footer)}</span>
        <div class="site-footer-right">
          <a href="https://adverdict.nicehub.app" target="_blank" rel="noopener noreferrer">AdVerdict</a>
          <span class="site-footer-sep" aria-hidden="true">·</span>
          <a href="https://adverdict.nicehub.app/mentions-legales" target="_blank" rel="noopener noreferrer" data-i18n="footerMentions">${escapeHtml(t.footerMentions)}</a>
          <span class="site-footer-sep" aria-hidden="true">·</span>
          <a href="https://adverdict.nicehub.app/privacy" target="_blank" rel="noopener noreferrer" data-i18n="footerPrivacy">${escapeHtml(t.footerPrivacy)}</a>
          <span class="site-footer-sep" aria-hidden="true">·</span>
          <a href="https://adverdict.nicehub.app/cgv" target="_blank" rel="noopener noreferrer" data-i18n="footerTerms">${escapeHtml(t.footerTerms)}</a>
        </div>
      </div>
    </footer>
  </div>

  <script>
    (function () {
      var dict = ${JSON.stringify(INSTALL_COPY)};
      var lang = ${JSON.stringify(activeLang)};
      var input = document.getElementById("site-id");
      var pre = document.getElementById("snippet-box");
      var btn = document.getElementById("copy-btn");
      var langButtons = document.querySelectorAll("[data-lang-btn]");
      var base = ${JSON.stringify(baseOrigin)};
      var hasExplicitSite = ${JSON.stringify(Boolean(siteId && siteId !== "MON_SITE" && siteId !== "MY_SITE"))};

      function currentTag() {
        var raw = (input.value || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
        var site = raw.length >= 2 ? raw.slice(0, 40) : dict[lang].defaultSite;
        return '<script src="' + base + '/s.js?site=' + site + '" defer><\\/script>';
      }

      function applyLang(next, persist) {
        lang = next === "en" ? "en" : "fr";
        var t = dict[lang];
        document.documentElement.lang = lang;
        document.title = t.pageTitle;
        document.querySelectorAll("[data-i18n]").forEach(function (el) {
          var key = el.getAttribute("data-i18n");
          if (t[key] != null) el.textContent = t[key];
        });
        document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
          var key = el.getAttribute("data-i18n-html");
          if (t[key] != null) el.innerHTML = t[key];
        });
        input.setAttribute("aria-label", t.siteIdAria);
        var footerEl = document.querySelector("footer.site-footer");
        if (footerEl) footerEl.setAttribute("aria-label", t.footerAria);
        if (!hasExplicitSite && (input.value === "MON_SITE" || input.value === "MY_SITE" || !input.value)) {
          input.value = t.defaultSite;
        }
        pre.textContent = currentTag();
        langButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-lang-btn") === lang));
        });
        if (persist) {
          try { localStorage.setItem("gc-lang", lang); } catch (e) {}
        }
      }

      var params = new URLSearchParams(location.search);
      var qLang = (params.get("lang") || "").toLowerCase();
      var stored = "";
      try { stored = (localStorage.getItem("gc-lang") || "").toLowerCase(); } catch (e) {}
      if (qLang === "fr" || qLang === "en") {
        applyLang(qLang, true);
      } else if (stored === "fr" || stored === "en") {
        applyLang(stored, false);
      } else if (navigator.language) {
        applyLang(navigator.language.toLowerCase().indexOf("fr") === 0 ? "fr" : "en", false);
      }

      langButtons.forEach(function (b) {
        b.addEventListener("click", function () {
          applyLang(b.getAttribute("data-lang-btn"), true);
        });
      });

      input.addEventListener("input", function () {
        hasExplicitSite = Boolean((input.value || "").trim());
        pre.textContent = currentTag();
      });
      btn.addEventListener("click", function () {
        var tag = currentTag();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(tag);
          btn.textContent = dict[lang].copiedBtn;
          setTimeout(function () { btn.textContent = dict[lang].copyBtn; }, 1800);
        }
      });

      function sendPageView() {
        try {
          var refHost = "";
          if (document.referrer) {
            try {
              var parsedRef = new URL(document.referrer).hostname.replace(/^www\./, "");
              if (parsedRef && parsedRef !== location.hostname.replace(/^www\./, "")) {
                refHost = parsedRef;
              }
            } catch (e) {}
          }
          var pvBody = JSON.stringify({
            path: location.pathname,
            lang: lang,
            referrerHost: refHost
          });
          if (navigator.sendBeacon) {
            navigator.sendBeacon("/page-view", pvBody);
          } else {
            fetch("/page-view", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: pvBody,
              keepalive: true,
              priority: "low"
            }).catch(function () {});
          }
        } catch (e) {}
      }
      if (document.visibilityState === "prerender") {
        document.addEventListener("prerenderingchange", sendPageView, { once: true });
      } else {
        sendPageView();
      }
    })();
  </script>
</body>
</html>
`;
}
