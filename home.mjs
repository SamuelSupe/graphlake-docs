import { readFile } from "node:fs/promises";
import { followPath, transferTotals, twoHopTraversal } from "./handbook-examples.mjs";

const connectors = [
  ["postgres", "PostgreSQL"], ["mysql", "MySQL"], ["snowflake", "Snowflake"],
  ["duckdb", "DuckDB"], ["iceberg", "Iceberg"], ["parquet", "Parquet"],
];

const queries = [
  ["Cypher", followPath.replace("$account_id", "1"), "paths"],
  ["SQL", transferTotals, "sql"],
  ["Gremlin", twoHopTraversal, "gremlin"],
];

const sample = await readFile(new URL("./assets/examples/transfer/transfers.jsonl", import.meta.url), "utf8");
const transfers = sample.trim().split("\n").map(row => JSON.parse(row));
const names = ["Alice", "Bob", "Carol"];

function exampleGraph(home) {
  return `<figure class="mapping-demo">
    <figcaption><strong>${home.transferSample}</strong><span>${home.selectTransfer}</span></figcaption>
    <div class="mapping-graph" aria-hidden="true">
      ${names.map((name, i) => `<div class="account-node">
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="16" cy="10" r="5.5"/><path d="M6 27v-2a10 7 0 0 1 20 0v2"/></svg>
        <strong>${name}</strong><small>id ${i + 1}</small>
      </div>${i < transfers.length ? `<div class="transfer-edge"><span>$${transfers[i].amount}</span></div>` : ""}`).join("")}
    </div>
    <fieldset class="sample-records">
      <legend>transfers.jsonl</legend>
      <div aria-hidden="true"><span>id</span><span>src</span><span>dst</span><span>amount</span></div>
      ${transfers.map(({id, src, dst, amount}, i) => `<label>
        <input type="radio" name="transfer" value="${id}" ${i === 0 ? "checked" : ""}
          aria-label="${id} · ${names[src-1]} ${home.paid.replace("{to}", names[dst-1])} $${amount}">
        <span>${id}</span><span>${src}</span><span>${dst}</span><span>${amount}</span>
      </label>`).join("")}
    </fieldset>
  </figure>`;
}

function overviewFilm(film, locale, assets, svg) {
  const src = `${assets}graphlake-${locale}.mp4`;
  return `<figure class="overview-film">
    <div class="player">
      <video controls playsinline preload="none" width="1280" height="720" aria-label="${film.name}"
             poster="${assets}cover-${locale}.webp" src="${src}">
        <a href="${src}">${film.name}</a>
      </video>
      <button class="play" hidden aria-label="${film.play}">
        <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M25 18.7c0-1.5 1.7-2.4 3-1.6L49 30.4c1.2.7 1.2 2.5 0 3.2L28 46.9c-1.3.8-3-.1-3-1.6z"/></svg>
        <span aria-hidden="true">01:30</span>
      </button>
    </div>
    <figcaption>
      <a href="${src}" download="GraphLake-90s-${locale}.mp4">${svg("download")}${film.download}</a>
      <details>
        <summary>${film.transcript}</summary>
        ${film.paragraphs.map(text => `<p>${text}</p>`).join("")}
      </details>
    </figcaption>
  </figure>`;
}

export function landingPage({ locale, home, articles, assets, href, svg, code, transferPath }) {
  return `<main class="landing" id="main" tabindex="-1">
    <section class="hero-band" aria-labelledby="overview">
      <div class="shell hero">
        <div class="hero-copy">
          <h1 id="overview">${home.title}</h1>
          <p>${home.description}</p>
          <div class="hero-actions">
            <a class="button primary" href="${href("first-model")}">${home.cta}${svg("arrow")}</a>
            <a class="button secondary" href="${href("install")}">${svg("download")}${home.install}</a>
          </div>
        </div>
        <div class="graph-orbit" aria-hidden="true">
          <canvas width="1000" height="850"></canvas>
        </div>
        ${overviewFilm(home.film, locale, assets, svg)}
      </div>
    </section>
    <nav class="connector-band" aria-label="${articles.datasources.title}">
      <div class="shell connector-row">
        <ul class="connectors">
          ${connectors.map(([asset, name]) => `<li><a href="${href("datasources")}#source-${asset}"><img src="${assets}${asset === "mysql" ? "datasources/" : ""}${asset}.svg" alt="" width="32" height="32">${name}</a></li>`).join("")}
        </ul>
        <a class="connector-index" href="${href("datasources")}">${home.connectors}${svg("arrow")}</a>
      </div>
    </nav>
    <section class="shell landing-section workflow" aria-labelledby="workflow">
      <div>
        <h2 id="workflow">${home.workflow}</h2>
        <ol class="steps">${home.steps.map(([page, title, body]) => `<li><a href="${href(page)}">
          <div><h3>${title}${svg("arrow")}</h3><p>${body}</p></div></a></li>`).join("")}</ol>
      </div>
      ${exampleGraph(home)}
    </section>
    <section class="recipes" aria-labelledby="examples">
      <div class="shell landing-section">
        <div>
          <h2 id="examples">${home.recipes}</h2>
          <p>${home.recipeIntro}</p>
          ${transferPath}
          <a class="text-link" href="${href("first-model")}">${home.sample}${svg("arrow")}</a>
        </div>
        <div class="samples">
          <div class="languages" role="group" aria-label="${articles["query-recipes"].title}" hidden>
            ${queries.map(([lang], i) => `<button type="button" aria-pressed="${i === 0}" aria-controls="example-${lang}">${lang}</button>`).join("")}
          </div>
          ${queries.map(([lang, example, anchor], i) => `<div class="sample" id="example-${lang}">
            ${code(lang, example)}
            <a href="${href("query-recipes")}#${anchor}"><span>${home.result}</span>${home.results[i]}${svg("arrow")}</a>
          </div>`).join("")}
        </div>
      </div>
    </section>
    <section class="shell landing-section use-cases" aria-labelledby="cases">
      <h2 id="cases">${home.casesTitle}</h2>
      <ul class="case-list">${articles["use-cases"].sections.map(([id, title]) => `<li><a href="${href("use-cases")}#${id}">
        <h3>${title}</h3><p>${home.cases[id]}</p>${svg("arrow")}</a></li>`).join("")}</ul>
    </section>
    <nav class="shell pathways" aria-label="${home.more}">
      <h2 id="guides">${home.more}</h2>
      ${["local-tables", "mcp", "cluster"].map(page => `<a href="${href(page)}">${articles[page].title}${svg("arrow")}</a>`).join("")}
    </nav>
  </main>`;
}
