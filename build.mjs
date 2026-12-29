import { createHash } from "node:crypto";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { posix } from "node:path";
import { reference, repository, release, releasePage, site } from "./examples.mjs";
import { landingPage } from "./home.mjs";
import en from "./en.mjs";
import zh from "./zh.mjs";

const locales = { en, "zh-CN": zh };
const groups = [
  ["start", ["docs", "install", "first-model", "quickstart", "concepts"]],
  ["guides", ["sources", "datasources", "model", "query", "query-recipes", "algorithms", "local-tables", "use-cases"]],
  ["integration", ["clients", "access", "mcp"]],
  ["operations", ["deploy", "runtime", "cluster", "upgrade", "monitoring", "recovery", "troubleshoot"]],
];
const pages = ["", ...groups.flatMap(([, slugs]) => slugs)];
// Captured width, English height, and Chinese height when the text wraps differently.
const screenshotSizes = {
  "access-model-role": [740, 805],
  "clients-published-model": [1512, 472],
  "clients-service-account": [1512, 514],
  "csr-model-health": [1512, 710],
  "csr-shortest-result": [1512, 805],
  "local-sync-history": [740, 805],
  "local-sync-settings": [740, 805],
  "local-tables": [1512, 805],
  "mcp-client-setup": [1512, 1088, 1068],
  "mcp-settings": [1512, 708],
  "mcp-verify": [1512, 1907, 1887],
  "model-editor": [1512, 805],
  "ops-backups": [1512, 553],
  "ops-health": [1512, 568],
  "ops-restore-target": [700, 425],
  "ops-telemetry": [1512, 805],
  "query-neighbors": [1512, 805],
  "query-parameters": [1512, 805],
  "source-add": [740, 805],
  "source-browser": [1512, 805],
  "trouble-query": [1512, 1010],
  "trouble-recovery": [932, 312],
  "trouble-source": [1512, 805, 705],
  "trouble-sync": [740, 805],
  "trouble-worker": [1512, 705],
  "upgrade-model-health": [1512, 658],
  "upgrade-query-result": [1512, 805],
  "workbench": [1512, 805],
};
const screenshotFile = (locale, name) => `${locale === "en" ? "" : "zh/"}${name}.jpg`;
const versioned = {};
const files = ["site.js", "site.css", "home.css", "guide.css", "network.mjs", "player.js", "theme-tokens.css"];
for (const locale of Object.keys(locales)) {
  for (const name of Object.keys(screenshotSizes)) files.push(screenshotFile(locale, name));
}
await Promise.all(files.map(async file => {
  const data = await readFile(new URL(`./assets/${file}`, import.meta.url));
  versioned[file] = `${file}?v=${createHash("sha256").update(data).digest("hex").slice(0, 10)}`;
}));
const icons = {
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
  github: '<path stroke="none" fill="currentColor" d="M12 1.3a10.92 10.92 0 0 0-3.45 21.28c.55.1.75-.24.75-.53v-2.04c-3.04.66-3.68-1.29-3.68-1.29-.5-1.26-1.21-1.6-1.21-1.6-.99-.68.08-.66.08-.66 1.1.08 1.67 1.13 1.67 1.13.98 1.67 2.56 1.19 3.18.91.1-.71.38-1.19.7-1.46-2.43-.28-4.98-1.22-4.98-5.4 0-1.2.43-2.18 1.13-2.95-.11-.27-.49-1.39.11-2.89 0 0 .92-.3 3 1.12a10.42 10.42 0 0 1 5.47 0c2.08-1.42 3-1.12 3-1.12.6 1.5.22 2.62.11 2.89.7.77 1.13 1.75 1.13 2.95 0 4.2-2.56 5.12-4.99 5.39.39.34.74 1 .74 2.03v3c0 .29.2.64.76.53A10.92 10.92 0 0 0 12 1.3Z"/>',
  terminal: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="m6 9 3 3-3 3m6 0h5"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/>',
  servers: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h1M7 17.5h1"/>',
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

function formatCode(language, value) {
  const text = escape(value);
  if (!["Cypher", "SQL", "Gremlin"].includes(language)) return text;
  return text.replace(/\b(MATCH|RETURN|OPTIONAL|AS|WHERE|AND|OR|WITH|ORDER BY|LIMIT|CALL|YIELD|SELECT|FROM|GROUP BY|DESC|ASC)\b|\b\w+(?=\()/g,
    (word, keyword) => `<span class="${keyword ? "keyword" : "function"}">${word}</span>`);
}

// The three entry points share the same isometric plane and drawing scale.
const guideArt = {
  install: `<path class="solid" d="M14 45 58 23l44 22v10L58 77 14 55z"/>
    <path d="m14 45 44 22 44-22M58 67v10m27-21 9-4.5"/>
    <path class="sheet" d="M14 32 58 10l44 22-44 22z"/>
    <path d="M14 32v13m88-13v13M58 54v13" stroke-dasharray="2 4"/>
    <path class="solid" d="m46 33 12 6 12-6M58 39V4" stroke-width="2.5"/> `,
  "first-model": `<path class="sheet" d="M5 51 58 24l53 27-53 27z"/>
    <path d="M26 44v8m32-31v31m31 1v-9" stroke-dasharray="2 4"/>
    <path d="m26 44 32-24 31 24-31 16zM58 20v40"/>
    <circle class="solid" cx="26" cy="44" r="7"/><circle class="solid" cx="89" cy="44" r="7"/>
    <circle class="solid" cx="58" cy="60" r="7"/><circle class="node" cx="58" cy="20" r="10"/> `,
  quickstart: `<path class="sheet" d="m10 55 36-18 60 30-36 18z"/>
    <path class="solid" d="M28 7 94 40v41L28 48z"/>
    <path class="solid" d="M22 10 88 43v41L22 51z"/>
    <path d="m22 10 6-3m60 36 6-3m-6 44 6-3M22 21l66 33"/>
    <path d="m29 19 0.3.15m5 2.5.3.15m5 2.5.3.15" stroke-width="2.6"/>
    <path d="m35 37 9 11-9 2m15 6 16 8" stroke-width="2.4"/> `,
};

function guideIllustration(page) {
  return `<svg class="guide-art" viewBox="0 0 116 90" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
    ${guideArt[page]}
  </svg>`;
}

function renderPage(locale, slug) {
  const { ui, home, articles } = locales[locale];
  const article = articles[slug];
  const isIndex = slug === "docs";
  const current = dir(locale, slug);
  const other = locale === "en" ? "zh-CN" : "en";
  const assets = `${pageURL(current, "en", "")}assets/`;
  const href = (page) => pageURL(current, locale, page);
  const link = (page, label = articles[page]?.title ?? ui.overview) => `<a href="${href(page)}">${label}</a>`;
  const ref = (path, label) => `<a href="${reference}/${path}">${label}</a>`;
  const code = (language, value) => `<div class="code-block">
    <div class="code-head">
      <span>${language}</span>
      <button type="button" class="copy" data-copied="${ui.copied}" data-error="${ui.copyError}" hidden>${svg("copy")}<span>${ui.copy}</span></button>
      <span class="sr-only" role="status"></span>
    </div>
    <pre tabindex="0"><code>${formatCode(language, value)}</code></pre>
  </div>`;
  const image = (name, alt, eager = false) => {
    const [width, enHeight, zhHeight = enHeight] = screenshotSizes[name];
    const src = assets + versioned[screenshotFile(locale, name)];
    return `<a class="screenshot" href="${src}"><img src="${src}" width="${width}" height="${locale === "en" ? enHeight : zhHeight}" alt="${escape(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></a>`;
  };
  const asset = (path, label) => `<a href="${assets}${path}" download>${label}</a>`;
  const guideLinks = (items) => `<ul class="guide-links">${items.map(([page, label, body]) => `
    <li><a href="${href(page)}">
      ${guideArt[page] ? guideIllustration(page) : ""}
      <strong>${label}${svg("arrow")}</strong>
      <span>${body}</span>
    </a></li>`).join("")}</ul>`;
  const transferPath = `<div class="transfer-path" role="img" aria-label="${ui.transferPath}">
    <strong>Alice</strong><span>$12.25${svg("arrow")}</span>
    <strong>Bob</strong><span>$25.50${svg("arrow")}</span><strong>Carol</strong>
  </div>`;
  const context = { link, ref, code, image, asset, assets, releasePage, guideLinks, transferPath };

  function navGroups() {
    const groupIcons = { start: "book", guides: "layers", integration: "query", operations: "servers" };
    return groups.map(([group, entries]) => `<details class="nav-group" open>
      <summary>${svg(groupIcons[group])}${ui[group]}</summary>
      <ul>${entries.map(page => `<li><a href="${href(page)}"${page === slug ? ' aria-current="page"' : ""}>${page === "docs" ? ui.index : articles[page].title}</a></li>`).join("")}</ul>
    </details>`).join("");
  }

  function searchGuide() {
    return `<search class="doc-search" hidden>
      <form action="${href("docs")}" data-index="${href("docs")}index.json" data-empty="${ui.searchEmpty}" data-error="${ui.searchFailed}" data-matches="${ui.searchMatches}">
        <label class="sr-only" for="guide-query">${ui.search}</label>
        <div class="search-field">
          ${svg("search")}
          <input id="guide-query" name="q" type="search" placeholder="${ui.searchHint}" autocomplete="off" spellcheck="false" enterkeyhint="search">
          ${isIndex ? `<button type="submit">${ui.searchAction}</button>` : `<button type="button" data-close>${ui.close}</button>`}
        </div>
      </form>
      ${isIndex ? "" : `<nav class="search-suggestions" aria-label="${ui.guides}"><strong>${ui.guides}</strong>
        ${["first-model", "datasources", "query-recipes", "troubleshoot"].map(page => link(page, articles[page].title + svg("arrow"))).join("")}
      </nav>`}
      <p class="search-status" role="status"></p>
      <ul class="search-results" hidden></ul>
      ${isIndex ? "" : `<div class="search-keys" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd>${ui.navigateResults}</span>
        <span><kbd>↵</kbd>${ui.openResult}</span>
        <span><kbd>Esc</kbd>${ui.close}</span>
      </div>`}
    </search>`;
  }

  function searchIndex() {
    return Object.entries(articles)
      .filter(([page]) => page !== "docs")
      .flatMap(([page, guide]) => {
        const sections = guide.sections.map(([id, section, body]) => ({
          id, section,
          text: `${guide.description} ${body(context).replace(/<[^>]+>/g, " ")}`.replace(/\s+/g, " ").trim(),
        }));
        return [...(guide.entries ?? []), ...sections].map(({ id, section, text }) => ({
          url: `${href(page)}#${id}`, title: guide.title, section, text,
        }));
      });
  }

  function catalogSearch() {
    return `<search class="catalog-search" hidden>
      <label class="search-field">
        ${svg("search")}
        <input type="search" aria-label="${ui.filterSources}" placeholder="${ui.filterSources}" autocomplete="off" spellcheck="false">
      </label>
      <span role="status" data-count="${ui.sourceCount}" data-empty="${ui.noSources}"></span>
      <button type="button" hidden>${ui.clearFilter}</button>
    </search>`;
  }

  function articlePage() {
    const sections = article.sections;
    const guideVersion = `<a class="guide-version" href="${releasePage}" aria-label="${ui.release} · ${release}">${release}${svg("external")}</a>`;
    const sectionBody = sections.map(([id, heading, body]) => `
      <section class="doc-section" aria-labelledby="${id}">
        <h2 id="${id}"><a href="#${id}">${heading}</a></h2>
        ${body(context)}
        ${slug === "datasources" && id === "start" ? catalogSearch() : ""}
      </section>`).join("");

    if (isIndex) {
      return `<main class="doc-index doc" id="main" tabindex="-1">
        <header class="doc-heading">
          <div>
            <h1>${article.title}</h1>
            <p class="lead">${article.description}</p>
          </div>
          ${searchGuide()}
        </header>
        ${sectionBody}
      </main>`;
    }

    const [category] = groups.find(([, entries]) => entries.includes(slug));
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
          <nav class="breadcrumb" aria-label="${ui.breadcrumb}">
            <ol><li>${link("docs", ui.docs)}</li><li>${ui[category]}</li></ol>
            ${guideVersion}
          </nav>
          <h1>${article.title}</h1>
          <p class="lead">${article.description}</p>
        </header>
        <details class="inline-outline"><summary>${ui.onPage}</summary>${sectionLinks}</details>
        ${sectionBody}
        <nav class="pagination" aria-label="${ui.contents}">
          ${previous ? `<a class="previous" href="${href(previous)}"><small>${ui.previous}</small><span>${svg("arrow")}${articles[previous].title}</span></a>` : ""}
          ${next ? `<a class="next" href="${href(next)}"><small>${ui.next}</small><span>${articles[next].title}${svg("arrow")}</span></a>` : ""}
        </nav>
      </main>
      <aside class="outline"><nav aria-label="${ui.onPage}"><strong>${ui.onPage}</strong>${sectionLinks}</nav></aside>
    </div>`;
  }

  const primary = [
    ["", ui.overview], ["datasources", ui.catalog], ["use-cases", articles["use-cases"].title], ["docs", ui.docsNav],
  ];
  const selectedPage = primary.some(([page]) => page === slug) ? slug : "docs";
  const brand = `<a class="brand" href="${href("")}"><img src="${assets}graphlake-logo.png" width="44" height="44" alt="">GraphLake</a>`;
  const title = isIndex ? article.title : article ? `${article.title} · GraphLake` : `GraphLake · ${ui.product}`;
  const description = article?.description ?? home.description;
  const otherPage = pageURL(current, other, slug);
  const html = `<!doctype html>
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
<link rel="canonical" href="${new URL(current, site).href}">
<link rel="alternate" hreflang="en" href="${pageURL(current, "en", slug)}">
<link rel="alternate" hreflang="zh-CN" href="${pageURL(current, "zh-CN", slug)}">
<link rel="icon" href="${assets}graphlake-logo.png" type="image/png" sizes="512x512">
<link rel="preload" href="${assets}geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets}${versioned["theme-tokens.css"]}">
<link rel="stylesheet" href="${assets}${versioned["site.css"]}">
<link rel="stylesheet" href="${assets}${versioned["guide.css"]}">
${article ? "" : `<meta property="og:image" content="${site}assets/cover-${locale}.webp">
<link rel="stylesheet" href="${assets}${versioned["home.css"]}">
<script src="${assets}${versioned["player.js"]}" defer></script>
<script src="${assets}${versioned["network.mjs"]}" type="module"></script>`}
<script src="${assets}${versioned["site.js"]}" defer></script>
</head>
<body class="${article ? "handbook" : "product"}">
<a href="#main" class="skip">${ui.skip}</a>
<header class="site-header">
  <div class="shell topbar">
    ${brand}
    <nav class="primary-nav" aria-label="${ui.primary}">
      <div class="primary-links" id="primary-links">
        ${primary.map(([page, label]) => `<a href="${href(page)}"${slug === page ? ' aria-current="page"' : page === selectedPage ? ' class="selected"' : ""}>${label}</a>`).join("")}
      </div>
      <a class="nav-search" data-search-link href="${href("docs")}#guide-query" aria-label="${ui.search}" title="${ui.search}">${svg("search")}<span>${ui.searchHint}</span><kbd>/</kbd></a>
      <a class="github" href="${repository}" aria-label="GitHub">${svg("github")}<span>GitHub</span></a>
      <a class="language-link" data-language href="${otherPage}" lang="${other}" hreflang="${other}" aria-label="${ui.language}">${svg("globe")}<span>${ui.language}</span><b aria-hidden="true">${other === "en" ? "EN" : "中文"}</b></a>
      <button class="nav-icon theme-toggle" type="button" aria-label="${ui.darkMode}" title="${ui.darkMode}" aria-pressed="false" hidden>
        ${svg("moon")}${svg("sun")}
      </button>
      <button class="primary-toggle nav-icon" type="button" popovertarget="primary-links" aria-controls="primary-links" aria-label="${ui.primary}" hidden>${svg("menu")}</button>
    </nav>
  </div>
</header>
${isIndex ? "" : `<dialog aria-label="${ui.search}" class="search-dialog">${searchGuide()}</dialog>`}
${article ? articlePage() : landingPage({ locale, home, articles, assets, href, svg, code, transferPath })}
<footer class="site-footer"><div class="shell footer-row">${brand}<nav aria-label="${ui.footer}">${link("docs", ui.docs)} <a href="${releasePage}">${ui.release} · ${release}</a> <a href="${repository}">GitHub${svg("external")}</a></nav></div></footer>
</body>
</html>
`;
  return { html, index: isIndex ? searchIndex() : null };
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
await writeFile(new URL(".nojekyll", output), "");
await Promise.all(Object.keys(locales).flatMap((locale) => pages.map(async (slug) => {
  const target = new URL(dir(locale, slug), output);
  await mkdir(target, { recursive: true });
  const { html, index } = renderPage(locale, slug);
  await writeFile(new URL("index.html", target), html.replace(/^[ \t]+$/gm, ""));
  if (index) await writeFile(new URL("index.json", target), JSON.stringify(index));
})));
console.log(`Built ${pages.length * Object.keys(locales).length} pages in dist/`);
