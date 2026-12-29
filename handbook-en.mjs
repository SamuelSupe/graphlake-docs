import algorithms from "./algorithms-en.mjs";
import clients from "./clients-en.mjs";
import troubleshoot from "./troubleshooting-en.mjs";
import {
  downloadSample, followPath, outgoingCounts,
  runSample, sampleCatalog, sampleWorkbench, transferTotals,
  twoHopTraversal,
} from "./handbook-examples.mjs";

export default {
  docs: {
    title: "GraphLake documentation",
    description: "Start with three accounts and two transfers. Learn to model and query a graph, then connect your own tables.",
    sections: [
      ["start-here", "Get started", ({ guideLinks }) => guideLinks([
        ["install", "Install on Linux", "Verify the package, start the service, and sign in."],
        ["first-model", "Build your first graph", "Have the CLI? Trace transfers using two small files."],
        ["quickstart", "Run from source", "Build the Parquet demo and explore it in your browser."],
      ])],
      ["model-and-query", "Model and query", ({ guideLinks }) => guideLinks([
        ["concepts", "Core concepts", "Learn how keys, edges, and revisions fit together."],
        ["datasources", "Data source catalog", "Find connector settings and prerequisites."],
        ["sources", "Connect your data", "Configure read-only access and inspect columns."],
        ["local-tables", "Local tables and sync", "Load a copy and schedule refreshes."],
        ["model", "Model a graph", "Map rows on the canvas, validate, and publish."],
        ["query", "Query and explore", "Set parameters, expand neighbors, and export."],
        ["query-recipes", "Query recipes", "Compare query languages and expected results."],
        ["algorithms", "Algorithms and CSR", "Run shortest paths, PageRank, and weak components."],
        ["use-cases", "Use cases", "Trace transfers, sessions, dependencies, and lineage."],
      ])],
      ["integrate-and-operate", "Integrations and operations", ({ guideLinks }) => guideLinks([
        ["clients", "Client applications", "Send queries over HTTP, Bolt, or Gremlin."],
        ["mcp", "Connect an AI client", "Enable MCP, issue a token, and verify tools."],
        ["access", "Users and permissions", "Assign model roles and tenant scope."],
        ["deploy", "Deployment", "Choose a topology and verify readiness."],
        ["runtime", "Runtime limits", "Adjust query, sync, and cluster limits at startup."],
        ["cluster", "Cluster setup", "Start Workers and configure failover."],
        ["upgrade", "Upgrade and roll back", "Back up state and verify a staged rollout."],
        ["monitoring", "Monitoring", "Check sources, models, and Workers."],
        ["recovery", "Backup and recovery", "Restore a checkpoint and validate results."],
        ["troubleshoot", "Troubleshooting", "Find a fix by symptom or error code."],
      ])],
    ],
  },
  concepts: {
    title: "Core concepts",
    description: "Understand what a graph model maps, what publishing changes, and which data a query reads.",
    sections: [
      ["sources", "Sources, tables, and models", ({ link }) => `
<p>A <strong>source</strong> is a connection or collection of files that GraphLake can read. A <strong>table</strong> is a named input within that source. A <strong>graph model</strong> maps rows from one or more tables into labels and relationships.</p>
<p>For example, an accounts table in PostgreSQL can define <code>Account</code> nodes while a Parquet transfer table defines <code>Transfer</code> edges. The relationship mapping uses account keys to connect those two inputs.</p>
<p>See ${link("sources", "Connect data")} for direct source access and ${link("local-tables", "Local tables")} for scheduled Parquet copies.</p>`],
      ["identity", "Keys, endpoints, and properties", ({ link }) => `
<dl class="plain-list">
  <dt>Node label</dt><dd>A named type such as <code>Account</code>. The business key identifies one node within that label.</dd>
  <dt>Relationship type</dt><dd>A directed link such as <code>Transfer</code>. Its source and destination columns map to the complete keys of the two endpoint nodes, in order.</dd>
  <dt>Property</dt><dd>A mapped column such as <code>amount</code> that you can display, filter, or aggregate. Distinct transfer IDs keep parallel transfers separate.</dd>
</dl>
<p>When account IDs repeat across tenants, use a composite key such as <code>[tenant_id, account_id]</code>. Both endpoint mappings must include the tenant column and use compatible types. Try this workflow in ${link("first-model", "your first graph")}.</p>`],
      ["versions", "Drafts, published revisions, and data freshness", ({ link }) => `
<p>A draft is the editable configuration. Publishing makes a validated revision available to clients. Queries use the published revision and report that revision alongside source versions. Rolling back a model switches its mapping and leaves source data under the source system’s control.</p>
<p>A local table uses the last successfully published copy. A CSR index represents the graph scope and source state captured at build time. If you need the latest records, check the local table and CSR freshness before choosing which data to query.</p>
<p>See ${link("model", "Model a graph")} for publishing and ${link("algorithms", "Graph algorithms")} for CSR selection.</p>`],
    ],
  },
  "first-model": {
    title: "Build your first graph",
    description: "Map three accounts to nodes and two transfers to edges. Use the Linux CLI to find the payment Alice made to Bob.",
    sections: [
      ["files", "1. Download the sample", ({ code, link, asset, transferPath }) => `
<p>Finish ${link("install", "Linux installation")} first. Keep the two data files and the mapping in one directory. The CLI reads them directly.</p>
${transferPath}
<ul class="task-list">
  <li>${asset("examples/transfer/accounts.csv", "accounts.csv")} contains Alice, Bob, and Carol.</li>
  <li>${asset("examples/transfer/transfers.jsonl", "transfers.jsonl")} contains two directed transfers.</li>
  <li>${asset("examples/transfer/graph.yaml", "graph.yaml")} maps the files to one node label and one relationship type.</li>
</ul>
${code("Shell", downloadSample)}`],
      ["mapping", "2. Read the mapping", ({ code }) => `
<p><code>files</code> resolves relative to <code>graph.yaml</code>. The file schemas assign <code>Int64</code> to keys and endpoints and <code>Decimal128(18, 2)</code> to amounts. The CSV columns follow the header order.</p>
<details class="example-details"><summary>View the complete graph.yaml</summary>
${code("YAML", sampleCatalog)}
</details>
<p><code>src</code> and <code>dst</code> both point to <code>Account.id</code>. The transfer’s own <code>id</code> identifies the edge. Multiple rows can connect the same accounts when their transfer IDs differ.</p>`],
      ["verify", "3. Verify a known result", ({ code, link }) => `
<p>From the sample directory, run a query for account <code>1</code>. Pass the account ID as a parameter so you can reuse the query for other accounts.</p>
${code("Shell", runSample)}
<p class="note"><strong>Expected result</strong> Alice sent Bob <code>12.25</code>. Change <code>account_id</code> to <code>3</code> to confirm Carol has no outgoing transfer.</p>
<p>Once this succeeds, use ${link("query-recipes", "query recipes")} on the same files.</p>`],
      ["publish", "4. Bring the model into the console", ({ code, link }) => `
<p>From the same shell, use the sample directory as a separate catalog. Initialize its administrator password once, then start the packaged console on port <code>7347</code>.</p>
${code("Shell", sampleWorkbench)}
<ol>
  <li>Open <a href="http://127.0.0.1:7347/">http://127.0.0.1:7347</a> and sign in as <code>admin</code>. If the service is on another machine, forward port <code>7347</code> over SSH.</li>
  <li>Open <strong>Graph Models</strong>. Press <code>/</code> to search by name (<code>text-files</code>) or model ID (<code>graph</code>). Switch between <strong>List view</strong> and <strong>Card view</strong> with the buttons beside the search box.</li>
  <li>Choose <strong>Published</strong> and select <strong>Query</strong> for <code>graph</code>. Paste the earlier Cypher and enter <code>{"account_id":1}</code> in <strong>Parameters</strong>.</li>
</ol>
<p>Use <strong>Unpublished</strong> to find models with no active revision. <strong>Needs attention</strong> shows failed validation or an unreadable published revision. A model can still serve its published revision while its latest draft fails validation.</p>
<p>Continue with ${link("model", "the canvas walkthrough")} to build the same mapping yourself, or ${link("sources", "connect your own data")}. Check key types and sample rows before you publish a mapping over production data.</p>`],
    ],
  },
  "query-recipes": {
    title: "Query recipes",
    description: "Run small examples with known results in Cypher, SQL, and Gremlin. All examples use the same transfer model.",
    sections: [
      ["setup", "Prepare the example", ({ link, transferPath }) => `
${transferPath}
<p>Use the CSV and JSON Lines sample from ${link("first-model", "Build your first graph")}. Run these snippets in the published model’s <strong>Query</strong> workspace. For CLI runs, choose the dialect with <code>--language</code> and set Cypher values with <code>--parameters</code>.</p>
<p>For Cypher snippets that use <code>$account_id</code>, enter <code>{"account_id":1}</code> in <strong>Parameters</strong>.</p>`],
      ["paths", "Follow two transfers in Cypher", ({ code }) => `
<p>Bind a starting account and return a named path. The graph view can draw the path and show the properties of each hop.</p>
${code("Cypher", followPath)}
<p class="note"><strong>Expected result</strong> Alice → Bob → Carol, with two transfer edges.</p>`],
      ["counts", "Keep accounts with zero transfers", ({ code }) => `
<p>Use <code>OPTIONAL MATCH</code> to keep the account when it has no outgoing edge. Count the relationship variable to exclude the empty match.</p>
${code("Cypher", outgoingCounts)}
<p class="note"><strong>Expected result</strong> Alice has 1, Bob has 1, and Carol has 0.</p>`],
      ["sql", "Aggregate the mapped edges in SQL", ({ code }) => `
<p>Choose SQL and query the mapped relationship type. Double quotes preserve the mixed-case graph table name.</p>
${code("SQL", transferTotals)}
<p class="note"><strong>Expected result</strong> 2 transfers, with a total amount of <code>37.75</code>.</p>`],
      ["gremlin", "Traverse outgoing edges in Gremlin", ({ code, link }) => `
<p>Choose Gremlin, start from the complete business key <code>1</code>, and take two outgoing <code>Transfer</code> steps.</p>
${code("Gremlin", twoHopTraversal)}
<p class="note"><strong>Expected result</strong> Carol.</p>
<p>For the next step, see ${link("query", "Query and explore")} for result views, pagination, and Arrow export.</p>`],
    ],
  },
  algorithms,
  clients,
  access: {
    title: "Users and permissions",
    description: "Set up people, application service accounts, and AI clients with permissions on the models they need.",
    sections: [
      ["identities", "Choose an identity for the client", ({ link }) => `
<p>Administrators can open <strong>Overview</strong>, <strong>Graph Models</strong>, <strong>AI</strong>, and <strong>Runtime Settings</strong> from the top navigation. With authentication enabled, open <strong>Access Control</strong> to manage members and roles. On a narrow screen, open the menu beside the GraphLake logo.</p>
<dl class="plain-list">
  <dt>Member</dt><dd>Use a person’s own account for console work. Console and MCP access can be managed separately.</dd>
  <dt>Service account</dt><dd>Give each application its own token and model role. Use the username <code>svc/&lt;name&gt;</code> for ${link("clients", "HTTP, Bolt, and Gremlin clients")}.</dd>
  <dt>Personal MCP token</dt><dd>Use the owner’s model permissions and tenant scope for ${link("mcp", "authorized AI work")}.</dd>
</dl>`],
      ["roles", "Assign model permissions to a user", ({ image, link }) => `
<ol>
  <li>Sign in as an administrator. In <strong>Access Control → Members</strong>, choose <strong>New member</strong> for a new user or <strong>Edit</strong> for an existing one. Select <strong>User account</strong>, enter the username and initial password for a new user, and set <strong>Allow console sign-in</strong> and <strong>Allow MCP access</strong> for the entry points they need. Select <strong>Save member</strong>.</li>
  <li>Switch to <strong>Roles → New role</strong>, or edit an existing role. Give the role a name and tick the user under <strong>Role members</strong>.</li>
  <li>Under <strong>Permissions by model</strong>, find the target model by its ID and tick the actions the user needs. In the example, the <code>transfer-analyst</code> role gives <code>demo-analyst</code> <strong>Query</strong> and <strong>Modeling</strong> on <code>transfer-demo</code>. Select <strong>Save role</strong>.</li>
  <li>Check the model and member in the roles list. Then sign in as the member and run a small query in ${link("query", "Query")}. With MCP enabled, open <strong>AI → My permissions</strong> and compare the listed models and capabilities with the saved role. After a role change, affected console users need to sign in again.</li>
</ol>
<figure>${image("access-model-role", "Edit role for transfer-analyst with demo-analyst selected and Query and Modeling enabled on transfer-demo")}<figcaption>The <code>transfer-analyst</code> role lets <code>demo-analyst</code> query the model and edit its draft. Publishing remains disabled.</figcaption></figure>`],
      ["actions", "Choose model actions", ({ link }) => `
<dl class="plain-list">
  <dt>Query and Export</dt><dd>Query allows schema inspection, read-only queries, and graph exploration. Full Arrow export requires both Query and Export on the same model.</dd>
  <dt>Modeling and Publish</dt><dd>Modeling allows draft edits and validation within approved sources and tables. Publish allows activation, rollback, and taking a model offline. Administrators manage data connections and which physical tables can be used.</dd>
  <dt>Read-only audit</dt><dd>Inspect configuration and version history.</dd>
</dl>
<p>For a user who needs to create a model through MCP, add its future ID under <strong>Preauthorize a new model ID</strong> and grant Modeling on both that ID and an existing template model. See ${link("mcp", "the MCP guide")} for how those grants affect tool discovery.</p>`],
      ["tenants", "Constrain rows by tenant", () => `
<p>Under a model’s Query permission, expand <strong>Restrict tenant scope</strong>. Set the tenant column to <code>tenant_id</code> and its JSON value to <code>1</code>, for example, then save the role. Map that column into all relevant node and edge business keys and both relationship endpoints, with compatible types. GraphLake enforces the scope on supported client queries, exploration, and exports.</p>
<p>Conflicting tenant values on the same model are rejected. To segregate sensitive columns, use database views or a separate model projection. Shared CSR generations are available for unscoped queries.</p>`],
      ["rotate", "Rotate credentials and verify", ({ ref }) => `
<p>Rotate an application’s token in its service-account settings. Put the new token in the client’s secret store, reconnect, and verify the old token no longer grants access. Role changes can invalidate existing sessions, connections, and download tickets.</p>
<p>See the ${ref("deploy/README.md#用户与角色", "access control reference")} for legacy service-account files, enterprise login, and audit handling.</p>`],
    ],
  },
  troubleshoot,
};
