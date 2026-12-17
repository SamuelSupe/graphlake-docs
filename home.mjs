import { followPath, transferTotals, twoHopTraversal } from "./handbook-examples.mjs";
import { network } from "./network.mjs";

const connectors = [
  ["postgres", "PostgreSQL"], ["mysql", "MySQL"], ["snowflake", "Snowflake"],
  ["duckdb", "DuckDB"], ["iceberg", "Iceberg"], ["parquet", "Parquet"],
];

const queries = [
  ["Cypher", followPath.replace("$account_id", "1"), "paths"],
  ["SQL", transferTotals, "sql"],
  ["Gremlin", twoHopTraversal, "gremlin"],
];

export function landingPage({ home, articles, assets, href, svg, image, code, transferPath }) {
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
        ${network()}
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
          ${svg(page)}<div><h3>${title}${svg("arrow")}</h3><p>${body}</p></div></a></li>`).join("")}</ol>
      </div>
      <figure class="workbench">${image("workbench", home.workbenchAlt)}</figure>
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
        <div><h3>${title}</h3><p>${home.cases[id]}</p></div>${svg("arrow")}</a></li>`).join("")}</ul>
    </section>
    <nav class="shell pathways" aria-label="${home.more}">
      <h2 id="guides">${home.more}</h2>
      ${["local-tables", "mcp", "cluster"].map(page => `<a href="${href(page)}">${articles[page].title}${svg("arrow")}</a>`).join("")}
    </nav>
  </main>`;
}
