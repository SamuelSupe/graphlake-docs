import {
  cyberInvestigation, cyberParameters, cypher, download, generateDemo, graphQuery, install, mapping, mcpConfig,
  packagesList, release, runDemo, start, workbench,
} from "./examples.mjs";
import operations from "./operations-en.mjs";
import handbook from "./handbook-en.mjs";
import { datasourcePage } from "./datasources.mjs";
import { directTransfers, postgresSource, syncDemoSetup, syncDemoUpdate, workbenchPath } from "./handbook-examples.mjs";

const workbenchAlt = "The Parquet sample connects three accounts with four transfers";

export default {
  ui: {
    filterSources: "Filter by name or connector type", sourceCount: "Sources ({count})", noSources: "No matching sources",
    clearFilter: "Clear filter", openResult: "Open", navigateResults: "Navigate",
    product: "Read-only graph analytics", overview: "Overview", docs: "Docs", language: "中文",
    primary: "Main navigation", start: "Get started", guides: "Guides", integration: "Applications and access", operations: "Operations",
    breadcrumb: "Breadcrumb", contents: "Docs navigation", onPage: "On this page", previous: "Previous", next: "Next",
    search: "Search documentation", searchAction: "Search", searchHint: "Search the docs…",
    searchEmpty: "No matching guides. Try a shorter term.", searchMatches: "Matching guides ({count})",
    skip: "Skip to content", copy: "Copy", copied: "Copied", copyError: "Select to copy",
    index: "Docs home", catalog: "Data sources", docsNav: "Documentation", close: "Close", searchFailed: "Could not load search. Reopen search to retry or browse the guides.",
    transferPath: "Alice pays Bob $12.25 and Bob pays Carol $25.50.",
    darkMode: "Dark mode",
    footer: "Resources", release: "Release notes",
  },
  home: {
    film: {
      name: "GraphLake product overview",
      play: "Play the GraphLake film in English, 90 seconds",
      download: "Download video",
      transcript: "Read the transcript",
      paragraphs: [
        "Your data spans multiple systems. How do you see the connections? GraphLake connects database and lakehouse tables in one graph.",
        "Read-only graph queries leave your source data unchanged. Analyze data across systems without migrating entire databases.",
        "Define table relationships once in your graph model. Use the same business definitions across query languages.",
        "Start at any node and explore its connections one step at a time. Follow the shortest path to see what connects two nodes.",
        "Validate field mappings and relationships before publishing. As definitions change, compare versions and roll back the model.",
        "For frequent queries, sync selected columns to a local table. Incremental refreshes reduce repeated reads from source systems.",
        "Start on one server. Add workers as demand grows. Scale compute as needed with parallel scans and aggregations.",
        "With MCP, AI can query the graph models your team has published. With a personal token, AI access follows your current permissions.",
        "GraphLake. Connect your data. See how your business fits together.",
      ],
    },
    title: 'One graph for <span>all your data.</span>',
    description: "Trace relationships across databases and lakehouses. Query your existing tables with Cypher, SQL, or Gremlin without moving the data.",
    cta: "Build your first graph", install: "Install on Linux",
    selectTransfer: "Select a row to trace the transfer",
    transferSample: "Sample transfers",
    paid: "pays {to}",
    connectors: "All data sources",
    workflow: "From tables to a graph",
    steps: [
      ["sources", "Connect your data", "Give GraphLake read-only access to tables and files. Direct queries leave your records in place."],
      ["model", "Map nodes and relationships", "Turn each account row into a node. Link accounts using the sender and recipient on each transfer."],
      ["query", "Follow the money", "Expand neighboring accounts in the workbench. Select a transfer to inspect its amount and timestamp."],
    ],
    recipes: "One graph, three query languages",
    recipeIntro: "Trace two transfers with Cypher, add up the amounts with SQL, or find the final recipient with Gremlin.",
    sample: "Get the transfer sample", result: "Expected result",
    results: ["Alice → Bob → Carol", "2 transfers · $37.75 total", "Carol"],
    casesTitle: "Questions a graph can answer",
    cases: {
      funds: "Which accounts received the money after two transfers?",
      "cyber-investigation": "Which processes and endpoints were involved in a flagged sign-in session?",
      dependencies: "Which applications depend on the payments service?",
      lineage: "Which upstream tables feed the daily revenue report?",
    },
    more: "More guides",
  },
  articles: {
    install: {
      title: "Install on Linux",
      description: "Set up a standalone GraphLake service on Debian 12 or a compatible glibc-based Linux host with systemd.",
      sections: [
        ["download", "1. Download and verify", ({ code, link, releasePage }) => `
<p>Use a host with <code>sudo</code> access and glibc 2.36 or newer. The <a href="${releasePage}">${release} release</a> includes the CLI, the admin service, the built workbench, and systemd assets. Download the archive and checksum matching <code>uname -m</code>.</p>
<p>GraphLake ${release} includes <code>runtime.example.yaml</code>. Keep the defaults for a first installation. You can then adjust ${link("runtime", "runtime limits")}, define business tasks in a model, and choose the exact value that marks a local row as deleted.</p>
${packagesList("SHA-256 checksum", "Source archive")}
<p>Or use the following commands in a download directory. Continue after the checksum reports <code>OK</code>. Keep the same shell for the installation steps.</p>
${code("Shell", download)}`],
        ["install", "2. Install the service", ({ code, link }) => `
<p>Use these commands for a fresh installation. For an existing service, follow the ${link("upgrade", "upgrade procedure")} first. If you downloaded the files manually, set <code>artifact</code> to the archive filename without <code>.tar.gz</code> and verify the checksum before continuing. The release directory holds the binaries and UI. The catalog under <code>/var/lib/graphlake</code> holds models and service state.</p>
${code("Shell", install)}`],
        ["start", "3. Initialize and start", ({ code }) => `
<p>Enter and confirm a password of 15–128 characters for <code>admin</code>. Initialize authentication once per catalog. Run both probes after starting the unit.</p>
${code("Shell", start)}
<p><code>/healthz</code> reports the running build. <code>/readyz</code> reports service readiness. If startup fails, inspect <code>sudo journalctl -u graphlake -n 80 --no-pager</code>.</p>`],
        ["open", "4. Open the workbench", ({ code, link }) => `
<p>Open <a href="http://127.0.0.1:7337/">http://127.0.0.1:7337</a> on the service host. From another machine, replace <code>graph-host</code> with your SSH host, run the tunnel below, and open the same URL on your computer.</p>
${code("Shell", "ssh -N -L 7337:127.0.0.1:7337 graph-host")}
<p>Sign in as <code>admin</code>, then create a model and ${link("sources", "add your first data source")}. For shared access, see ${link("deploy", "HTTPS and access control")}.</p>`],
      ],
    },
    quickstart: {
      title: "Quickstart",
      description: "Run a graph query against a small Parquet dataset, then explore the results in the browser workbench.",
      sections: [
        ["generate", "1. Generate the demo data", ({ code, link }) => `
<p>Install Git, Rust 1.95 or newer, and a C/C++ toolchain. The workbench step also requires Node.js 24. The built-in demo writes three accounts, four transfers, and a graph mapping to a temporary catalog.</p>
<p>If you already have the Linux package, ${link("first-model", "try the file-based demo with the packaged binary")}.</p>
${code("Shell", generateDemo)}`],
        ["run", "2. Run a Cypher query", ({ code }) => `
<p>In the same shell, find destinations two transfers away from account <code>10</code> in tenant <code>1</code>. The amount sums the last transfer on each matched path.</p>
${code("Shell", runDemo)}
<p class="note"><strong>Expected result</strong> Account <code>30</code>, <code>2</code> paths, total amount <code>600</code>.</p>`],
        ["workbench", "3. Open the workbench", ({ code }) => `
<p>Build the browser UI, set the local <code>admin</code> password, and start the service. The catalog's valid model is adopted on startup.</p>
${code("Shell", workbench)}
<p>Open <a href="http://127.0.0.1:7337/">http://127.0.0.1:7337</a> and sign in as <code>admin</code>. Open <strong>Graph Models</strong> in the top navigation, press <code>/</code> and search for <code>graph</code>. Choose <strong>Query</strong> beside the published model.</p>`],
        ["explore", "4. Explore the transfers", ({ code, image, link }) => `
<p>Choose Cypher, run the query below, then open the <strong>Graph</strong> (图) result tab. Select a node or relationship to inspect its properties.</p>
${code("Cypher", graphQuery)}
<figure>${image("workbench", workbenchAlt)}<figcaption>The query returns four transfers. Select an edge to inspect its amount.</figcaption></figure>
<p>Ready for your own data? ${link("sources", "Connect a source")} and ${link("model", "publish a graph model")}.</p>`],
      ],
    },
    datasources: datasourcePage(false),
    sources: {
      title: "Connect data",
      description: "Give GraphLake read access to the tables, warehouse views, or files that contain your entities and relationships.",
      sections: [
        ["choose", "Choose a connector", ({ link }) => `
<p>Use the ${link("datasources", "data source catalog")} to find the connection type, required settings, and dependencies for your database, warehouse, lakehouse table, or file storage.</p>`],
        ["configure", "Add a source in the workbench", ({ image }) => `
<p>Sign in as an administrator. To follow the screenshots, prepare the <a href="#sqlite-demo">SQLite sample</a> before adding the connection.</p>
<ol>
  <li>Open a saved model in <strong>Graph Models</strong> and select <strong>Data Sources → Add data source</strong>. Filter by category or search for a database or file format, then select the connector. For your first model, choose <strong>Connect a data source</strong> in the empty directory. In a new blank model, choose <strong>Add data source</strong> in the setup guide.</li>
  <li>Give the source a name unique within the model, without periods. Enter the connection settings or map file paths to table names. For the SQLite sample, use <code>ledger</code> as the name and <code>ledger.db</code> as the <strong>Database file path</strong>.</li>
  <li>Select <strong>Add to draft</strong>. For a new model, map at least one node with its source table and business key before selecting <strong>Save draft</strong>. To edit an existing source, choose <strong>Configure</strong> on its row and save the draft. Publish the model when the changes are ready for queries.</li>
</ol>
<p>Use read-only credentials and supply the names of server-side environment variables for credential fields. File paths are resolved on the GraphLake server. CSV and JSON Lines require explicit column types, and Parquet carries its schema.</p>
<p>Search configured sources by name, connector, node label, or edge type. A source row shows up to three mapped types. Expand the remaining types or select one to open its mapping on the canvas. Returning to <strong>Data Sources</strong> retains your search.</p>
<figure>${image("source-add", "SQLite source named ledger with ledger.db as the database file")}<figcaption>Enter <code>ledger.db</code> as the path relative to the catalog directory, then choose <strong>Add to draft</strong>.</figcaption></figure>`],
        ["sqlite-demo", "Prepare the SQLite sample", ({ code }) => `
<p>On the GraphLake host, set <code>catalog_dir</code> to the path passed to <code>--catalog-dir</code> for your practice console. Use a directory without an existing <code>ledger.db</code>. Run this command with <code>sqlite3</code> installed, and make the new file readable by the GraphLake service account.</p>
${code("Shell", syncDemoSetup)}
<p>The example uses <code>id</code> to identify a row and <code>updated_seq</code> to track changes. After adding the SQLite source as <code>ledger</code>, select <code>ledger.accounts</code> for the sync walkthrough.</p>`],
        ["browse", "Browse tables and columns", ({ image }) => `
<ol>
  <li>On the source row, select <strong>Browse tables and columns</strong>. If the connector shows a schema or namespace selector, choose it first. For PostgreSQL, this could be <code>public</code>.</li>
  <li>Choose the <strong>Source table</strong>. Read <strong>Column</strong>, <strong>Type</strong>, and <strong>Nullable</strong> in the preview. In the example, <code>id</code> and <code>updated_seq</code> are non-null <code>Int64</code> columns.</li>
  <li>If a known table is missing from the list, open <strong>Find manually</strong>. Fill in <strong>Fully qualified table name</strong> using the connector’s naming format, then select <strong>Load columns</strong>. When opening the browser from a model mapping or the local-table form, select <strong>Use this table</strong> to fill in the selected table.</li>
</ol>
<figure>${image("source-browser", "The ledger.accounts table has three non-null columns, id, name, and updated_seq")}<figcaption>Check the types of <code>id</code> and <code>updated_seq</code>. Both are non-null integers in this sample.</figcaption></figure>
<p>If the browse request fails, see <a href="../troubleshoot/#source">Troubleshoot a data source connection</a>.</p>`],
        ["postgres", "Connect PostgreSQL step by step", ({ code, link }) => `
<ol>
  <li>Create a database identity that can connect and select the tables or views that the graph will use. Confirm that the GraphLake host can reach the database.</li>
  <li>For the packaged Linux service, set <code>GRAPHLAKE_LEDGER_DSN</code> in the root-owned <code>/etc/graphlake/graphlake.env</code>. Restart the service to read the new environment.</li>
  <li>Add a PostgreSQL source in <strong>Data Sources</strong>. Use the environment variable name for the DSN. The equivalent catalog configuration is below.</li>
</ol>
${code("YAML", postgresSource)}
<p>Browse a table such as <code>ledger.public.accounts</code> and verify key fields and endpoint types. ${link("model", "Map the source tables")}, save the draft, and validate the model.</p>`],
        ["next", "Map the tables", ({ link }) => `
<p>Identify a stable key for each entity and the columns that connect one entity to another. Continue to ${link("model", "Model a graph")}. If you want queries to use a scheduled copy of selected columns, create ${link("local-tables", "a local Parquet table")}.</p>`],
      ],
    },
    model: {
      title: "Model a graph",
      description: "Build an account transfer graph in the console. Connect two files, map nodes and directed edges on the canvas, then publish and verify the result.",
      sections: [
        ["ui-start", "1. Open a new model", ({ asset, link }) => `
<p>Follow the ${link("install", "installation guide")} to start the console. Sign in as an administrator and open <strong>Graph Models</strong>. Once you save a model, its header lets you switch between <strong>Graph Models</strong>, <strong>Data Sources</strong>, and <strong>Query</strong> according to your ${link("access", "permissions")}.</p>
<p>With an empty directory, you can try the order example in your browser before creating anything. Select <code>O101</code> to see Alice’s order paid by Bob, or <code>O102</code> to see an order with no matching payment. Choose <strong>Explore the example → View source records</strong> to inspect the rows. To use your own data, choose <strong>Connect a data source</strong> or <strong>Import YAML</strong>.</p>
<ol>
  <li>Download ${asset("examples/transfer/accounts.csv", "accounts.csv")} and ${asset("examples/transfer/transfers.jsonl", "transfers.jsonl")}. Put both files in the running server’s catalog directory, set by <code>--catalog-dir</code>. For a separate playground, use the catalog in ${link("first-model", "the first graph tutorial")}, which already contains the files.</li>
  <li>In <strong>Graph Models</strong>, select <strong>New model</strong> (or <strong>Create a blank model</strong> if this is your first model). Enter <code>Transfer demo</code> for <strong>Name</strong> and <code>transfer-demo</code> for <strong>Model ID</strong>. Select <strong>Continue</strong>. The ID identifies the model in API calls and client connections.</li>
</ol>
<p>The setup guide tracks four steps through the first publication. Expand the step number to see the sequence. Use the suggested action to return to an incomplete mapping.</p>`],
        ["ui-sources", "2. Connect the two source files", () => `
<p>Select <strong>Add data source</strong> in the setup guide. For the second source, use <strong>More tools → Add data source</strong> in the modeling toolbar. In a saved model, use <strong>Data Sources</strong>.</p>
<dl class="plain-list">
  <dt>CSV accounts</dt><dd>Select the <strong>CSV</strong> connector. Set the source name to <code>people</code>. Under <strong>Table mappings</strong>, use <strong>Add CSV table</strong> to create <code>accounts</code>. Set <strong>File path</strong> to <code>accounts.csv</code>. Declare <code>id</code> as <code>Int64</code> and <code>name</code> as <code>Utf8</code>, in that order.</dd>
  <dt>JSON Lines transfers</dt><dd>Select the <strong>JSON Lines</strong> connector. Set the source name to <code>payments</code>. Use <strong>Add JSON Lines table</strong> to create <code>transfers</code> with file path <code>transfers.jsonl</code>. Declare <code>id</code>, <code>src</code>, and <code>dst</code> as <code>Int64</code>, and <code>amount</code> as <code>Decimal128(18, 2)</code>.</dd>
</dl>
<p>Use <strong>Add column</strong> to enter each additional field. Leave <strong>Allow nulls</strong> cleared for both <code>id</code> columns. Select <strong>Add to draft</strong> after configuring each source. File paths refer to files on the GraphLake server.</p>`],
        ["ui-node", "3. Map the Account node label", () => `
<ol>
  <li>In the modeling toolbar, select <strong>Add node</strong>. Enter <code>Account</code> and select <strong>Add</strong>.</li>
  <li>In <strong>Configuration details</strong>, set <strong>Source table</strong> to <code>people.accounts</code> and <strong>Business key</strong> to <code>id</code>. The key must uniquely identify an account within the <code>Account</code> label.</li>
  <li>Under <strong>Properties</strong>, select <strong>+</strong> and enter <code>name</code>. Use <strong>Browse tables and columns</strong> when you need to check a field name or type.</li>
</ol>`],
        ["ui-edge", "4. Draw and map the Transfer edge", ({ image }) => `
<ol>
  <li>Select <strong>Draw edge</strong>, then select <code>Account</code> as both the start and end label. Enter <code>Transfer</code> and select <strong>Create edge</strong>.</li>
  <li>Set <strong>Source table</strong> to <code>payments.transfers</code>. Under <strong>Business key</strong>, use <strong>+</strong> to add <code>id</code>, the unique identifier of a transfer.</li>
  <li>Under <strong>Endpoint mapping</strong>, enter <code>src</code> for <strong>Start</strong> and <code>dst</code> for <strong>End</strong>. The <code>id</code> shown to the right of each arrow is the matching key column on <code>Account</code>. Under <strong>Properties</strong>, add <code>amount</code>.</li>
</ol>
<p>The canvas shows labels and edge types. The loop means that both endpoints have the <code>Account</code> label. The values in each transfer row determine which two account records it connects.</p>
<figure>${image("model-editor", "Transfer edge selected on the canvas with src and dst mapped to Account.id")}<figcaption>Select <code>Transfer</code> to check the direction. The sender comes from <code>src</code> and the recipient from <code>dst</code>.</figcaption></figure>
<p>On wider screens, search <strong>Structure</strong> by node label or edge type. Each node lists its business key, and each edge shows its start and end labels. Choose a name to inspect the mapping or use <strong>+</strong> beside a group to add a type. Use <strong>Toggle structure panel</strong> to give the canvas more room. On narrow screens, open <strong>Browse model → Nodes</strong> or <strong>Edges</strong>.</p>
<p>For a larger model, drag a node or use the arrow keys to reposition it. Use <strong>Layout</strong> and the zoom controls to adjust the view. These controls change the drawing while preserving the mappings.</p>`],
        ["publish", "5. Save, validate, and publish", ({ code, link }) => `
<ol>
  <li>Select <strong>Save draft</strong> to keep the mapping. In <strong>More tools</strong>, use <strong>Validate schema</strong> to check the mapping and <strong>Validate data</strong> to check the source rows. For example, check for duplicate keys or transfers whose endpoints have no matching account.</li>
  <li>For this first publication, choose <strong>Publish model</strong> in the setup guide. For later edits, choose <strong>Save and publish</strong> or <strong>Publish draft</strong>. If the model requires business validation, use <strong>Preview and publish</strong>, review the scenario findings, and confirm. The model header shows the active revision. If an action is unavailable, check the setup guide and your ${link("access", "permissions")}.</li>
  <li>Open <strong>Query</strong> in the <code>Transfer demo</code> workspace and select <strong>Cypher</strong>, then paste and run this query.</li>
</ol>
${code("Cypher", directTransfers.replace("$account_id", "1"))}
<p class="note"><strong>Expected result</strong> The table shows one row with Alice as the sender, Bob as the recipient, and 12.25 as the amount.</p>`],
        ["keys", "Adapt keys and mappings to your data", ({ code, ref }) => `
<p>Choose a row identifier for each node label. Include tenant identity in the key when account IDs repeat across tenants. A relationship maps its source and destination columns to the full node keys in the same order.</p>
<p>In this mapping excerpt, <code>Account</code> rows come from PostgreSQL and <code>Transfer</code> rows come from Parquet. <code>amount</code> and <code>event_time</code> can be returned or filtered in queries.</p>
${code("YAML", mapping)}
<p>Switch between <strong>Canvas</strong> and <strong>YAML</strong> in the model toolbar to inspect, edit, or download the same draft. The ${ref("examples/finance.yaml", "complete example")} includes the source definitions.</p>`],
        ["versions", "Manage model revisions", ({ ref }) => `
<p>Queries use the active revision while you edit. Open <strong>Version history</strong> directly from the modeling toolbar. <strong>Release changes</strong> shows the selected server-confirmed operation relative to the preceding record, including added, modified, and removed types and a YAML diff. Use <strong>Compare with draft</strong> to include current edits. A publisher can select a previous mapping and confirm rollback without discarding the working draft. If business validation is required, preview and confirm the rollback. A publisher can also take a model offline. Restoring source data requires a separate backup.</p>
<p>For multi-table mappings, filters, and business-time rules, see the ${ref("docs/reference.zh-CN.md#多表图映射与业务时间", "model reference")}.</p>`],
      ],
    },
    query: {
      title: "Query and explore",
      description: "Run a parameterized query, switch between result views, and follow relationships one hop at a time in the console.",
      sections: [
        ["run", "Run against a published model", ({ code, link }) => `
<p>In <strong>Graph Models</strong>, choose <strong>Query</strong> beside a published model or open the model and select its <strong>Query</strong> tab. Users with only query access can start from <strong>Query</strong> in the top navigation. Use <code>Transfer demo</code> from ${link("model", "the canvas tutorial")} or the published <code>graph</code> model from ${link("first-model", "Build your first graph")}.</p>
<p>Before the first run, <strong>Graph schema</strong> shows the published types. Under <strong>Quick starters</strong>, choose <strong>Sample Transfer edges</strong> to run the displayed Cypher against this model. Select <strong>Graph</strong> to inspect up to 25 transfers. If you’ve edited the default statement, running a sample keeps your edits in the editor.</p>
<p>Choose <strong>Cypher</strong> next to <strong>Run query</strong> and paste this into <strong>Query statement</strong>. It returns the path <code>p</code> for the canvas, plus the sender, recipient, and amount for the table. See ${link("query-recipes", "query recipes")} for SQL and Gremlin examples.</p>
${code("Cypher", workbenchPath)}`],
        ["parameters", "Set Cypher parameters", ({ code, image }) => `
<ol>
  <li>Below the editor, open <strong>Parameters</strong>. Paste the JSON object below. Use the key <code>account_id</code> without the dollar sign. Enter <code>1</code> as a number because this sample uses an <code>Int64</code> account ID.</li>
  <li>Select <strong>Run query</strong>. Open <strong>Table</strong> to check the single row. Alice sent Bob <code>12.25</code>.</li>
  <li>To reuse the statement, change the value to <code>2</code> and run it again. The row now shows Bob sending Carol <code>25.50</code>. Set the value back to <code>1</code> and run again before the neighbor walkthrough.</li>
</ol>
${code("JSON", '{"account_id":1}')}
<p>If the query reports a parameter error, check that you entered a JSON object with double-quoted keys and that each key matches the name after <code>$</code> in the statement. The parameter field appears when Cypher is selected. Use <strong>Query scope</strong> for graph-wide predicates and snapshot time. Open <strong>Advanced</strong> to configure the timeout, capture of full results, freshness policy, or published CSR. Leave <strong>Timeout (ms)</strong> empty to use the server default. See <a href="../troubleshoot/#query">Troubleshoot a query error</a> for other failure codes.</p>
<figure>${image("query-parameters", "Cypher parameter account_id set to 1 and one result showing a transfer of 12.25 from Alice to Bob")}<figcaption>Set <code>account_id</code> to <code>1</code> in <strong>Parameters</strong>, then check the sender, recipient, and amount in <strong>Table</strong>.</figcaption></figure>`],
        ["views", "Switch result views", () => `
<p>Use the tabs above the results to inspect the query output or the published schema.</p>
<p>On small screens, the model header provides direct links to the workspaces available to you. An automatically fitted result graph adapts to changes in window size. Manual pan and zoom are preserved until you choose <strong>Fit graph to view</strong> or <strong>Reset view</strong>.</p>
<dl class="plain-list">
  <dt>Graph</dt><dd>Explore returned nodes, edges, and paths. Select an element to inspect its business key and properties. For a query that returns only scalar values, use <strong>Table</strong>. To populate the graph, return a node, edge, or path such as <code>RETURN p</code>.</dd>
  <dt>Table</dt><dd>Read the returned rows and column types. In this example, <code>p</code> is the path and the other columns show the transfer details.</dd>
  <dt>Graph schema</dt><dd>Inspect the published model’s node labels, edge types, business keys, and mapped properties. Select a type and choose <strong>View sample nodes</strong> or <strong>View sample relationships</strong> to query up to 25 rows without changing the editor. Expand <strong>Show executed query</strong> above the results to see its Cypher statement.</dd>
  <dt>Raw response</dt><dd>Inspect the latest query’s response JSON. Open <strong>Execution details</strong> below the results to check the model revision and source versions.</dd>
</dl>`],
        ["graph", "Expand one-hop neighbors", ({ image }) => `
<ol>
  <li>With the result for <code>account_id</code> set to <code>1</code>, switch to <strong>Graph</strong>. Select the <code>Account</code> node with business key <code>2</code>. The properties panel identifies it as Bob.</li>
  <li>In the node’s properties panel, open <strong>Expansion filters</strong>. Set <strong>Direction</strong> to <strong>Outgoing</strong> and <strong>Edge types</strong> to <code>Transfer</code>. Choose <strong>Incoming</strong> to follow edges pointing to the selected node, or <strong>Both directions</strong> to follow either direction. After choosing an edge type with mapped properties, you can add a property condition.</li>
  <li>Select <strong>Expand neighbors</strong>. Carol and the <code>Transfer</code> edge from Bob appear on the canvas. It now shows three nodes and two edges. Use <strong>Fit graph to view</strong> if a new node is outside the current view.</li>
</ol>
<p>Each expansion adds one hop around the selected node. If more matches are available, select <strong>Load next page</strong> to add another batch for the same node. To follow another hop, select one of the newly added nodes and expand it. <strong>Table</strong> and <strong>Raw response</strong> read from the query execution. If the model revision changes, rerun the query before continuing.</p>
<figure>${image("query-neighbors", "The path from Alice through Bob to Carol, with Bob selected and expansion filters set to outgoing Transfer edges")}<figcaption>Expanding Bob’s outgoing transfers adds Carol to the canvas. The original query still returns one row.</figcaption></figure>`],
        ["export", "Work with larger results", ({ link, ref }) => `
<p>The workbench shows a bounded preview. Use cancellation for a query you no longer need. For complete results, enable <strong>Advanced → Keep full results</strong> before running and download Arrow IPC with query and export permissions. Re-executing for export reads the sources again. An export ticket expires after 60 seconds and can be used once. After the transfer begins, 60 seconds without progress releases the download slot. Use filters, hop bounds, and resource limits to keep exploratory queries predictable.</p>
<p>Applications can use HTTP, Bolt, Gremlin WebSocket, the CLI, or embedded Rust. See the ${ref("docs/reference.zh-CN.md#查询语义与资源控制", "query and protocol reference")} and the ${ref("docs/reference.zh-CN.md#整图算法", "graph algorithms reference")} for shortest paths, PageRank, and community detection.</p>
<p>For runnable shortest path, PageRank, and component examples, see ${link("algorithms", "Graph algorithms and CSR")}.</p>`],
      ],
    },
    "local-tables": {
      title: "Local tables",
      description: "Create a Parquet copy from an external table, set full or incremental refresh, and track sync jobs in the console.",
      sections: [
        ["load", "Create and load a local table", ({ link }) => `
<ol>
  <li>As an administrator, ${link("sources", "add the source and save the model draft")}. In the saved model, open <strong>Data Sources → Local tables and sync</strong>. From the canvas, use <strong>Browse model → Local tables</strong>.</li>
  <li>Select <strong>Create local table</strong> and enter a name. Under <strong>External source table</strong>, browse to the source, choose the table, and select <strong>Use this table</strong>.</li>
  <li>In <strong>Columns and primary key</strong>, keep every field used by the model’s keys, endpoints, and properties. For the SQLite sample, name the copy <code>accounts_local</code>, choose <code>ledger.accounts</code>, and keep <code>id</code>, <code>name</code>, and <code>updated_seq</code>.</li>
  <li>Set the refresh method below. Leave <strong>Load immediately</strong> checked and select <strong>Create local table</strong> to start the first load in the background. If you clear it, select <strong>Load copy</strong> on the table card later.</li>
</ol>`],
        ["refresh", "Configure full or incremental refresh", ({ image }) => `
<dl class="plain-list">
  <dt>Full replacement</dt><dd>Select <strong>Full replacement</strong> under <strong>Refresh method</strong>. Each load reads the selected columns across the source table and replaces the copy after success. This captures physical deletes and primary-key changes.</dd>
  <dt>Incremental refresh</dt><dd>While creating the table, tick the <strong>Primary key</strong> checkbox beside each key column and select <strong>Incremental refresh</strong>. Choose a non-null integer, date, or timestamp in <strong>Watermark column</strong>. For the sample, use <code>id</code> as the key and <code>updated_seq</code> as the watermark.</dd>
  <dt>Scheduled refresh</dt><dd>Under <strong>Schedule</strong>, turn on <strong>Enable scheduled refresh</strong> and set the interval in seconds (minimum <code>30</code>). For example, use <code>3600</code> for hourly refresh and, with incremental mode, <code>86400</code> under <strong>Full reconciliation interval</strong> for a separate daily full load. You can also set the load timeout.</dd>
</dl>
<p>The first load reads the full source table, including when the configured method is incremental. Later incremental loads reread the committed watermark boundary and merge by key. The key must be stable, unique, and non-null. Advance the watermark on every insert or update. Use a full reconciliation for physical deletes and changes outside the lookback window.</p>
<p>While creating an incremental table, you can set a <strong>Lookback window</strong> in the watermark column’s units to reread earlier rows. If the source records deletions in a non-null boolean or integer column, select it under <strong>Soft-delete column</strong> to remove the matching keys during incremental refresh.</p>
<p>Leave <strong>Delete value</strong> blank to remove rows marked <code>true</code> or any nonzero integer. If <code>1</code> means active and <code>2</code> means deleted, enter <code>2</code> for <code>deleted_value</code>. Full loads, incremental merges, and reconciliations then remove only rows marked <code>2</code> from the local copy. The source stays unchanged.</p>
<p>On an existing table, <strong>Refresh settings → Save settings</strong> changes the method, intervals, or timeout for the next run. A table needs a key and watermark set at creation to offer incremental mode. Create a new table to change the source, selected columns, key, or watermark. To run a one-off full load, select <strong>More actions → Run full load</strong>. <strong>Sync now</strong> uses the configured refresh method.</p>
<figure>${image("local-sync-settings", "Create local table form with id as the primary key and updated_seq as the watermark")}<figcaption>Keep the three source columns. Select <code>id</code> as the <strong>Primary key</strong> and <code>updated_seq</code> as the <strong>Watermark column</strong>.</figcaption></figure>`],
        ["status", "Check sync status and load history", ({ code, image }) => `
<p>Open <strong>Local tables and sync</strong> for the selected model and find the table by name or source. The table card shows the latest job status, rows from the latest successful load, refresh policy, next refresh, and last full reconciliation. The <strong>Copy ready</strong> count tracks tables with a usable snapshot.</p>
<figure>${image("local-tables", "The transfers_local copy has four rows and a full refresh scheduled every hour")}<figcaption>The <code>transfers_local</code> card shows the last successful row count and the next refresh. Open <strong>Load history</strong> to inspect individual runs.</figcaption></figure>
<p>Select <strong>Load history</strong> on the table card. By default each table keeps up to 20 runs. The <code>sync_history</code> limit is configurable, and older entries may be trimmed to fit the metadata budget. Each entry shows the mode, trigger, status, duration, and row counts. <strong>Rows read</strong> can include rows at the watermark boundary. <strong>Total after commit</strong> is the size of the resulting copy. If a run fails, read the error on the card or in history and follow the <a href="../troubleshoot/#sync">sync troubleshooting steps</a>.</p>
<details class="example-details"><summary>Try an incremental update with the SQLite sample</summary>
<p>After the first load shows three rows, run this command on the sample database. Select <strong>Sync now</strong> on <code>accounts_local</code> and open <strong>Load history</strong>. With the default lookback of zero, two rows are read (watermarks <code>3</code> and <code>4</code>), and the copy has three rows after commit.</p>
${code("Shell", syncDemoUpdate)}
</details>
<figure>${image("local-sync-history", "Load history for accounts_local with two full loads and one incremental load")}<figcaption>The incremental load read two rows and committed three. The next full load picked up a deletion, leaving two rows.</figcaption></figure>`],
        ["use-copy", "Use the local copy in the graph", () => `
<p>Once a copy is ready, select <strong>More actions → Add as model data source</strong> and pick <code>local_&lt;name&gt;.data</code> in a node or edge mapping. To replace mappings already using that exact external table, choose <strong>Switch mappings to local copy</strong>. Check the mapped columns, save the draft, validate it, and publish the model to direct queries to the copy.</p>`],
        ["recovery", "Maintain the snapshot", ({ ref }) => `
<p>A failed load before publication leaves the prior committed copy available. For filesystem replicas, back up the entire catalog including <code>.graphlake-local/</code> while the standalone service is stopped. Workers reading filesystem replicas need the same absolute path. See the ${ref("docs/local-tables.zh-CN.md", "local tables reference")} for recovery, storage, and concurrency limits.</p>`],
        ["managed", "Use shared managed snapshots in HA", ({ code, link }) => `
<p>In a ${link("cluster", "cluster with Coordinator failover")}, enable managed local tables in the shared cluster configuration. The Coordinators and Workers use the same etcd namespace and S3-compatible storage prefix. This lets Workers read managed snapshots from object storage.</p>
${code("YAML", "managed_local_tables: true\nlocal_snapshot_retention_seconds: 86400\nlocal_snapshot_gc_grace_seconds: 300")}
<p>Create and load a new managed table, then switch the model to the <code>local-table://&lt;table UUID&gt;</code> reference and publish. Existing mappings can keep reading their file-backed copies during the transition. GraphLake reclaims eligible old generations and retains snapshots held by active queries or backups. If a committed manifest still contains the schema, a full refresh can rebuild missing old Parquet files from the source. Incremental refresh needs the prior snapshot. Keep a control backup and its matching <code>local-&lt;id&gt;</code> directory together. Cancellation and timeouts keep a managed sync slot occupied until background work actually finishes. Apply bucket lifecycle rules to incomplete uploads and noncurrent object versions. Keep live object retention under GraphLake's control.</p>`],
      ],
    },
    mcp: {
      title: "Connect an AI client",
      description: "Give an AI client access to published queries or authorized modeling tasks through Model Context Protocol (MCP).",
      sections: [
        ["enable", "Enable query and modeling services", ({ image, link }) => `
<ol>
  <li>As an administrator, grant the account <strong>Allow MCP access</strong> and the required model actions in ${link("access", "Access Control")}.</li>
  <li>Open <strong>Runtime Settings → MCP Services</strong>. Turn on <strong>Enable query service</strong>, <strong>Enable modeling service</strong>, or both. Both are off by default. The default MCP preview limit is 100 rows, and the default timeout is 10 seconds. The service timeout can cap the MCP query timeout.</li>
  <li>Select <strong>Save MCP settings</strong>. Changes take effect immediately. To let an agent publish, separately enable <strong>Allow model publishing</strong> and give its account <strong>Publish</strong> on the target model.</li>
</ol>
<dl class="plain-list">
  <dt><code>/mcp/query</code></dt><dd>Discover visible models and published schema, then run bounded read-only queries.</dd>
  <dt><code>/mcp/modeling</code></dt><dd>Read, validate, create, and save authorized drafts. Creating a draft requires Modeling rights on both an approved template and the preauthorized new model ID.</dd>
</dl>
<figure>${image("mcp-settings", "MCP Services with query and modeling enabled and model publishing disabled")}<figcaption>Turn on the services your client needs. Leave <strong>Allow model publishing</strong> off if you only want to edit drafts.</figcaption></figure>`],
        ["token", "Generate a personal token", ({ image }) => `
<ol>
  <li>Sign in as the member the AI client will represent and open <strong>AI</strong> from the top navigation. Expand <strong>My permissions</strong> to check model access.</li>
  <li>In <strong>Personal token</strong>, select <strong>Generate personal token</strong> and then <strong>Copy token</strong>. Save it in the client’s credential store before leaving or refreshing the page. The token is revealed only during issuance.</li>
</ol>
<p>Each user has one active token, valid for 90 days. Use <strong>Manage token</strong> to replace or revoke it. Generating a replacement invalidates the old token. For a member with MCP access and console sign-in disabled, an administrator can select <strong>Issue MCP token</strong> and save the member in <strong>Access Control → Members</strong>.</p>
<figure>${image("mcp-client-setup", "Agent setup for demo-analyst with Query MCP selected and Streamable HTTP connection settings")}<figcaption>Generate a personal token as the member whose permissions the client should inherit, then copy the URL for the selected service.</figcaption></figure>`],
        ["connect", "Register GraphLake in your client", ({ code }) => `
<ol>
  <li>In <strong>AI → Add to agent</strong>, select <strong>Query MCP</strong> or <strong>Modeling MCP</strong> if both are available. Copy the <strong>MCP URL</strong>.</li>
  <li>In your client’s MCP settings, create a <strong>Streamable HTTP</strong> entry using that URL. Select <strong>Bearer Token</strong> or configure the <code>Authorization: Bearer &lt;token&gt;</code> header. Add a separate entry if the client needs both endpoints.</li>
  <li>For a JSON-based client, expand <strong>Use JSON configuration</strong> or adapt the example below. Use the public HTTPS origin configured on GraphLake for remote clients and replace the token placeholders in the client’s credential configuration.</li>
</ol>
${code("JSON", mcpConfig)}
<p>The same personal token can authenticate both endpoints. Tool access follows the owner’s current model actions and tenant scope on every request.</p>`],
        ["verify", "Verify the MCP connection", ({ image }) => `
<ol>
  <li>In the GraphLake <strong>AI</strong> workspace, select the service, open <strong>Verify connection</strong>, and click <strong>Test MCP connection</strong>. Paste your saved token if the page asks for it.</li>
  <li>Check the authenticated username and open <strong>View models and tools</strong>. Compare model IDs and available tools with the role you configured. Repeat for the other endpoint if you added both.</li>
  <li>In your client, reconnect or refresh the server’s tool list. Ask it to call <code>list_models</code> on that server. A successful result shows the models that identity can access. This independently verifies the client's URL, transport, credentials, and permissions.</li>
</ol>
<p>If the client reports <code>401</code>, check the Bearer header and whether the token was expired, replaced, or revoked. For <code>403</code>, check <strong>Allow MCP access</strong> and the role on the model. For <code>404</code>, verify the URL and that its service is enabled. In the client, confirm the transport is Streamable HTTP.</p>
<figure>${image("mcp-verify", "Query MCP connection verified for demo-analyst with five tools and one visible model")}<figcaption>Expand <strong>View models and tools</strong> to check which models the signed-in member can query.</figcaption></figure>`],
        ["use", "Run your first request", ({ code, ref }) => `
<p>On the query endpoint, ask the client to call <code>list_models</code>, then <code>get_schema</code> and <code>query</code> for a published model. With the transfer demo the following read-only query returns <code>3</code>.</p>
${code("Cypher", "MATCH (n:Account) RETURN count(n) AS accounts")}
<p>On the modeling endpoint, use <code>get_model</code> to confirm draft access. For a requested edit, read its revision, validate the changes, and review the saved draft before publication. The ${ref("docs/mcp.md", "MCP reference")} describes tool arguments, token rotation, and query limits.</p>`],
      ],
    },
    "use-cases": {
      title: "Use cases",
      description: "Start from a relationship question. The examples below show which tables to map and what to inspect in the result.",
      sections: [
        ["funds", "Transaction investigation", ({ code, link }) => `
<p><strong>Question.</strong> Which accounts receive funds two transfers away from a starting account?</p>
<p>Map accounts to <code>Account</code> nodes and transfers to <code>Transfer</code> edges with amount and event time. Use tenant-aware keys. Rank destinations by path count or amount, then inspect individual transfer paths and timestamps.</p>
${code("Cypher", cypher)}
<p>Run this example on the ${link("quickstart", "included Parquet dataset")}.</p>`],
        ["cyber-investigation", "Cyber investigation", ({ code, link }) => `
<p><strong>Question.</strong> A sign-in alert names an account. Which processes started in the matching session, and what endpoints did they contact during the incident window?</p>
<p>Map sign-in logs to <code>Identity → Host</code>, endpoint process telemetry to <code>Host → Process</code>, and network events to <code>Process → NetworkEndpoint</code>. Use tenant-scoped identity and host keys, and a process instance ID that distinguishes reused PIDs. Keep the originating event ID and UTC epoch milliseconds on each edge. Map the same host-scoped session identifier on sign-ins and process starts.</p>
<p>In the published model, run this Cypher query. Supply the alert's account and time window in <strong>Parameters</strong>.</p>
${code("Cypher", cyberInvestigation)}
${code("JSON", cyberParameters)}
<p>Open the returned paths in ${link("query", "the graph view")} and select an edge to find the source event ID. Verify the account, process, and destination in the original telemetry before recording a finding.</p>`],
        ["business-tasks", "Turn an investigation into a repeatable task", ({ link, ref }) => `
<p>For recurring checks, enable the built-in alert or offboarding templates in the model’s <code>tasks</code> list. Use <code>task_options</code> to map labels and fields, select steps, classify access outcomes, or change the default 31-day event window. Tasks inherit the caller’s query permissions and tenant scope.</p>
<p>To follow a different path, add a read-only <code>task_definitions</code> entry. The ${ref("examples/security-tasks/custom.yaml", "device_users example")} starts at an alert, follows <code>ALERT_DEVICE</code>, then traverses <code>USED_DEVICE</code> in reverse to find accounts that used that device. The ${ref("examples/security-tasks/custom-case.json", "test case")} checks the account and both evidence records.</p>
<p>Validate the model and run the suite before publishing. Keep evidence and case budgets in the ${link("runtime", "runtime configuration")}. See the ${ref("docs/security-tasks.md", "task reference in Chinese")} for model fields and validation rules.</p>`],
        ["dependencies", "Service impact analysis", ({ code, link }) => `
<p><strong>Question.</strong> Which services depend on the component being changed?</p>
<p>Map an inventory table to <code>Service</code> nodes and calls or declared dependencies to <code>DEPENDS_ON</code> edges, directed from consumer to dependency. Keep ownership and environment as properties. For this illustrative schema, the query follows incoming dependencies up to three hops from <code>payments</code>.</p>
${code("Cypher", "MATCH p = (s:Service)-[:DEPENDS_ON*1..3]->(target:Service)\nWHERE target.name = 'payments'\nRETURN p LIMIT 100")}
<p>See how to ${link("model", "map node and relationship keys")} before running this on your own inventory.</p>`],
        ["lineage", "Data lineage", ({ code, link }) => `
<p><strong>Question.</strong> Which upstream datasets contributed to a report table?</p>
<p>Map catalog entries to <code>Dataset</code> nodes and lineage records to <code>DERIVED_FROM</code> edges, directed from output to input. Add job or pipeline identifiers as relationship properties. For this illustrative schema, explore paths up to four hops from the report.</p>
${code("Cypher", "MATCH p = (report:Dataset)-[:DERIVED_FROM*1..4]->(:Dataset)\nWHERE report.name = 'daily_revenue'\nRETURN p LIMIT 100")}
<p>Use ${link("query", "the graph view")} to inspect paths and share findings with dataset owners.</p>`],
      ],
    },
    ...handbook,
    ...operations,
    deploy: {
      title: "Deploy and operate",
      description: "Choose a runtime mode and verify service health, access, and recovery before directing clients to the deployment.",
      sections: [
        ["topology", "Choose a deployment mode", ({ link }) => `
<dl class="plain-list">
  <dt>Standalone service</dt><dd>${link("install", "Install one graphlake-admin process")} for the browser, HTTP, and optional Bolt and Gremlin endpoints.</dd>
  <dt>Distributed service</dt><dd>Use a Coordinator with private Workers for supported distributed operations. Run the same build on all nodes and provide access to the mapped data.</dd>
  <dt>Coordinator failover</dt><dd>Use etcd for leadership, S3-compatible shared control state, and TLS ingress that probes the elected Coordinator.</dd>
</dl>
<p>See the ${link("cluster", "cluster installation guide")} for configuration, startup, HA, and acceptance checks.</p>`],
        ["access", "Secure the client entry point", ({ ref }) => `
<p>For shared browser access, use an HTTPS reverse proxy and set <code>--public-url</code> to the exact browser origin. Create model-level roles for query, export, modeling, publishing, and audit. Use role-based service accounts for application drivers and scoped personal tokens for AI clients.</p>
<p>Keep database credentials in server-side environment settings. See the ${ref("deploy/README.md", "service and client reference")} for proxy headers and protocol configuration.</p>`],
        ["health", "Check health and data access", ({ link }) => `
<p>Check the build at <code>/healthz</code> and readiness at <code>/readyz</code>. Use runtime health to probe published sources and Workers, then run a known-result query through the same ingress clients use. Collect Prometheus metrics, audit events, and OpenTelemetry signals as needed.</p>
<p>See the ${link("monitoring", "monitoring guide")} for probe and telemetry setup.</p>`],
        ["recover", "Upgrade, roll back, and recover", ({ link }) => `
<p>Back up the catalog and credential configuration, and keep the previous binary release. Stop the standalone service, unpack the new archive into a separate directory, switch <code>current</code> and the unit as needed, then restart. Confirm the running build, model revision, and known-result query. Rollback restores the old release and its matching catalog when needed.</p>
<p>For off-site recovery, keep a checkpoint that binds control state, PostgreSQL and Parquet snapshots, and expected business-query results. In the target <code>/recovery</code> page, import the checkpoint and pass acceptance checks before reopening traffic. Include local table artifacts referenced by the control export and keep a separate catalog backup for standalone deployments.</p>
<p>See the ${link("upgrade", "upgrade and rollback guide")} and ${link("recovery", "backup and recovery guide")}.</p>`],
      ],
    },
  },
};
