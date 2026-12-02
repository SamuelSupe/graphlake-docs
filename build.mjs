import { cp, mkdir, writeFile } from "node:fs/promises";
import { posix } from "node:path";
import { reference, repository, release, releasePage } from "./examples.mjs";
import en from "./en.mjs";
import zh from "./zh.mjs";

const locales = { en, "zh-CN": zh };
const groups = [
  ["start", ["", "docs", "install", "first-model", "quickstart", "concepts"]],
  ["guides", ["sources", "datasources", "model", "query", "query-recipes", "algorithms", "local-tables", "use-cases"]],
  ["integration", ["clients", "access", "mcp"]],
  ["operations", ["deploy", "cluster", "upgrade", "monitoring", "recovery", "troubleshoot"]],
];
const pages = groups.flatMap(([, slugs]) => slugs);
const screenshotHeights = {
  workbench: 720,
  "local-tables": 720,
  "source-add": 861,
  "source-browser": 805,
  "local-sync-settings": 805,
  "local-sync-history": 805,
  "model-editor": 921,
  "query-parameters": 1130,
  "query-neighbors": 1189,
  "csr-model-health": 805,
  "csr-shortest-result": 1050,
  "access-model-role": 861,
  "clients-published-model": 805,
  "clients-service-account": 805,
  "mcp-settings": 861,
  "mcp-client-setup": 1077,
  "mcp-verify": 1713,
  "upgrade-model-health": 805,
  "upgrade-query-result": 1000,
  "ops-health": 805,
  "ops-telemetry": 805,
  "ops-backups": 805,
  "ops-restore-target": 805,
  "trouble-source": 805,
  "trouble-sync": 860,
  "trouble-query": 860,
  "trouble-worker": 805,
  "trouble-recovery": 805,
};
const connectorAssets = [
  ["postgres", "PostgreSQL"],
  ["parquet", "Parquet"],
  ["iceberg", "Iceberg"],
  ["snowflake", "Snowflake"],
  ["duckdb", "DuckDB"],
];
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6.5 6.5 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  book: '<path d="M3 5h6c2 0 3 1 3 2 0-1 1-2 3-2h6v14h-6c-2 0-3 1-3 2 0-1-1-2-3-2H3zM12 7v13"/>',
  external: '<path d="M6 18 18 6M7 6h11v11"/>',
  sources: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
  model: '<path d="m4 19 8-14 8 14H4"/><circle cx="4" cy="19" r="3"/><circle cx="12" cy="5" r="3"/><circle cx="20" cy="19" r="3"/>',
  query: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
};

const output = new URL("./dist/", import.meta.url);
const escape = (value) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const dir = (locale, page) => `./${locale === "en" ? "" : "zh/"}${page ? `${page}/` : ""}`;
const pageURL = (from, locale, page) => {
  const relative = posix.relative(from, dir(locale, page));
  return relative ? `${relative}/` : "./";
};

function renderPage(locale, slug) {
  const { ui, home, articles } = locales[locale];
  const article = articles[slug];
  const current = dir(locale, slug);
  const other = locale === "en" ? "zh-CN" : "en";
  const assets = `${pageURL(current, "en", "")}assets/`;
  const href = (page) => pageURL(current, locale, page);
  const link = (page, label = articles[page]?.title ?? ui.overview) => `<a href="${href(page)}">${label}</a>`;
  const ref = (path, label) => `<a href="${reference}/${path}">${label}</a>`;
  const code = (language, value) => `<div class="code-block"><div class="code-head"><span>${language}</span><button type="button" class="copy" data-copied="${ui.copied}" data-error="${ui.copyError}" hidden>${ui.copy}</button><span class="sr-only" role="status"></span></div><pre tabindex="0"><code>${escape(value)}</code></pre></div>`;
  const image = (name, alt, eager = false) => `<a class="screenshot" href="${assets}${name}.jpg"><img src="${assets}${name}.jpg" width="${name === "workbench" || name === "local-tables" ? 1280 : 1512}" height="${screenshotHeights[name]}" alt="${escape(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></a>`;
  const asset = (path, label) => `<a href="${assets}${path}" download>${label}</a>`;
  const context = { link, ref, code, image, asset, assets, releasePage };

  function navGroups() {
    return groups.map(([group, entries]) => `<div class="nav-group"><p>${ui[group]}</p><ul>${entries.map((page) => `<li><a href="${href(page)}"${page === slug ? ' aria-current="page"' : ""}>${articles[page]?.title ?? ui.overview}</a></li>`).join("")}</ul></div>`).join("");
  }

  function searchGuide() {
    const index = Object.entries(articles)
      .filter(([page]) => page !== "docs")
      .flatMap(([page, guide]) => guide.sections.map(([id, section, body]) => ({
        page,
        url: `${href(page)}#${id}`,
        title: guide.title,
        section,
        text: `${guide.description} ${body(context).replace(/<[^>]+>/g, " ")}`.replace(/\s+/g, " ").trim(),
      })));

    return `<search class="doc-search" hidden>
    <form action="./" method="get" data-empty="${ui.searchEmpty}" data-matches="${ui.searchMatches}">
      <label for="guide-query">${ui.search}</label>
      <div class="search-field">
        <input id="guide-query" name="q" type="search" placeholder="${ui.searchHint}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
        <button type="submit">${ui.searchAction}</button>
      </div>
    </form>
    <p class="search-status" role="status"></p>
    <ul class="search-results" hidden></ul>
    </search>
    <script type="application/json" id="guide-index">${JSON.stringify(index).replaceAll("<", "\\u003c")}</script>`;
  }

  function articlePage() {
    const sections = article.sections;
    const sectionLinks = `<ul>${sections.map(([id, heading]) => `<li><a href="#${id}">${heading}</a></li>`).join("")}</ul>`;
    const articleNav = pages.filter(Boolean);
    const index = articleNav.indexOf(slug);
    const previous = articleNav[index - 1];
    const next = articleNav[index + 1];
    return `<div class="doc-layout">
      <div class="doc-rail">
        <button class="guide-toggle" type="button" popovertarget="guide-menu" aria-controls="guide-menu" hidden>${svg("book")}${ui.contents}</button>
        <nav class="guide-menu" id="guide-menu" aria-label="${ui.contents}">${navGroups()}</nav>
      </div>
      <main class="doc" id="main" tabindex="-1">
        <header class="doc-heading">
          ${slug === "docs" ? "" : `<nav class="breadcrumb" aria-label="${ui.breadcrumb}">
            <ol><li>${link("docs", ui.docs)}</li><li aria-current="page">${article.title}</li></ol>
          </nav>`}
          <h1>${article.title}</h1>
          <p class="lead">${article.description}</p>
        </header>
        ${slug === "docs" ? searchGuide() : ""}
        <details class="inline-outline"><summary>${ui.onPage}</summary>${sectionLinks}</details>
        ${sections.map(([id, heading, body]) => `<section class="doc-section" aria-labelledby="${id}"><h2 id="${id}">${heading}</h2>${body(context)}</section>`).join("")}
        <nav class="pagination" aria-label="${ui.contents}">
          ${previous ? `<a class="previous" href="${href(previous)}"><small>${ui.previous}</small><span>${svg("arrow")}${articles[previous].title}</span></a>` : ""}
          ${next ? `<a class="next" href="${href(next)}"><small>${ui.next}</small><span>${articles[next].title}${svg("arrow")}</span></a>` : ""}
        </nav>
      </main>
      <aside class="outline"><nav aria-label="${ui.onPage}"><strong>${ui.onPage}</strong>${sectionLinks}</nav></aside>
    </div>`;
  }

  function landingPage() {
    return `<main class="landing" id="main" tabindex="-1">
      <section class="hero-band" aria-labelledby="overview">
        <div class="shell hero">
          <div class="hero-copy">
            <h1 id="overview">${home.title}</h1>
            <p>${home.description}</p>
            <div class="hero-actions">
              <a class="button primary" href="${href("first-model")}">${home.cta}${svg("arrow")}</a>
              <a class="button secondary" href="${href("install")}">${articles.install.title}</a>
            </div>
          </div>
          <figure class="hero-visual">${image("workbench", home.workbenchAlt, true)}</figure>
        </div>
      </section>
      <div class="connector-band">
        <div class="shell connector-row">
          <a class="connector-index" href="${href("datasources")}">${home.connectors}${svg("arrow")}</a>
          <ul class="connectors" aria-label="${articles.datasources.title}">
            ${connectorAssets.map(([asset, name]) => `<li><a href="${href("datasources")}#source-${asset}"><img src="${assets}${asset}.svg" alt="" width="34" height="34">${name}</a></li>`).join("")}
          </ul>
        </div>
      </div>
      <div class="shell">
        <section class="landing-section" aria-labelledby="workflow">
          <h2 id="workflow">${home.workflow}</h2>
          <div class="step-grid">${home.steps.map(([page, title, body]) => `<a class="step" href="${href(page)}">
            ${svg(page)}<div><h3>${title}</h3><p>${body}</p><span class="step-link">${articles[page].title}${svg("arrow")}</span></div></a>`).join("")}</div>
        </section>
        <section class="landing-section use-cases" aria-labelledby="cases">
          <h2 id="cases">${articles["use-cases"].title}</h2>
          <ul class="case-list">${articles["use-cases"].sections.map(([id, title]) => `<li><a class="case" href="${href("use-cases")}#${id}"><div><h3>${title}</h3><p>${home.cases[id]}</p></div>${svg("arrow")}</a></li>`).join("")}</ul>
        </section>
      </div>
      <section class="pathways" aria-labelledby="guides">
        <div class="shell landing-section">
          <h2 id="guides">${home.more}</h2>
          <ul>${["local-tables", "mcp", "cluster"].map((page) => `<li>${link(page, articles[page].title + svg("arrow"))}</li>`).join("")}</ul>
        </div>
      </section>
    </main>`;
  }

  const title = article ? `${article.title} · GraphLake` : `GraphLake · ${ui.product}`;
  const description = article?.description ?? home.description;
  const otherPage = pageURL(current, other, slug);
  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<script>
try {
  if (localStorage.getItem("graphlake:theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
    document.querySelector('meta[name="color-scheme"]').content = "dark";
  }
} catch {}
</script>
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="alternate" hreflang="en" href="${pageURL(current, "en", slug)}">
<link rel="alternate" hreflang="zh-CN" href="${pageURL(current, "zh-CN", slug)}">
<link rel="icon" href="${assets}graphlake-logo.png" type="image/png" sizes="512x512">
<link rel="stylesheet" href="${assets}theme-tokens.css">
<link rel="stylesheet" href="${assets}site.css">
${article ? "" : `<link rel="stylesheet" href="${assets}home.css">`}
<script src="${assets}site.js" defer></script>
</head>
<body>
<a href="#main" class="skip">${ui.skip}</a>
<header class="site-header">
  <div class="shell topbar">
    <div class="brand-group"><a class="brand" href="${href("")}"><img src="${assets}graphlake-logo.png" width="36" height="36" alt=""><span>GraphLake</span></a>
      <a class="brand-docs" href="${href("docs")}">${ui.docs}</a></div>
    <nav class="primary-nav" aria-label="${ui.primary}">
      <button class="primary-toggle nav-icon" type="button" popovertarget="primary-links" aria-controls="primary-links" aria-label="${ui.primary}" hidden>${svg("menu")}</button>
      <div class="primary-links" id="primary-links">
        <a href="${href("docs")}"${slug === "docs" ? ' aria-current="page"' : article && slug !== "use-cases" ? ' class="selected"' : ""}>${ui.guides}</a>
        <a href="${href("use-cases")}"${slug === "use-cases" ? ' aria-current="page"' : ""}>${articles["use-cases"].title}</a>
      </div>
      <a class="nav-search nav-icon" data-search-link href="${href("docs")}" aria-label="${ui.search}" title="${ui.search}">${svg("search")}</a>
      <a class="language-link" data-language href="${otherPage}" lang="${other}" hreflang="${other}" aria-label="${ui.language}">${svg("globe")}<span class="language-full">${ui.language}</span><span class="language-short" aria-hidden="true">${other === "en" ? "EN" : "中文"}</span></a>
      <a class="github" href="${repository}">GitHub${svg("external")}</a>
      <button class="nav-icon theme-toggle" type="button" aria-label="${ui.darkMode}" title="${ui.darkMode}" aria-pressed="false" hidden>
        ${svg("moon")}${svg("sun")}
      </button>
    </nav>
  </div>
</header>
${article ? articlePage() : landingPage()}
<footer class="site-footer"><div class="shell footer-row"><span>GraphLake</span><nav aria-label="${ui.footer}">${link("docs", ui.docs)} <a href="${releasePage}">${ui.release} · ${release}</a> <a href="${repository}">GitHub</a></nav></div></footer>
</body>
</html>
`;
}

for (const [locale, content] of Object.entries(locales)) {
  if (Object.keys(content.articles).length !== pages.length - 1) throw new Error(`Page count differs for ${locale}`);
  for (const slug of pages.slice(1)) {
    const ids = content.articles[slug].sections.map(([id]) => id);
    const other = locale === "en" ? zh : en;
    const otherIds = other.articles[slug].sections.map(([id]) => id);
    if (ids.join() !== otherIds.join() || new Set(ids).size !== ids.length) {
      throw new Error(`Section anchors differ for ${slug}`);
    }
  }
}

await cp(new URL("./assets/", import.meta.url), new URL("assets/", output), { recursive: true });
await Promise.all(Object.keys(locales).flatMap((locale) => pages.map(async (slug) => {
  const target = new URL(dir(locale, slug), output);
  await mkdir(target, { recursive: true });
  await writeFile(new URL("index.html", target), renderPage(locale, slug));
})));
console.log(`Built ${pages.length * Object.keys(locales).length} pages in dist/`);
