import upgrade from "./upgrade-en.mjs";
import {
  coordinatorOverride, fingerprintPostgres, haFlags, installClusterConfig, installMonitor,
  labCluster, productionCluster, recoveryManifest, runtimeExample, serviceChecks, setupBackupTimer,
  startCluster, verifyBackup, workerUnit,
} from "./operations-examples.mjs";

export default {
  upgrade,
  runtime: {
    title: "Runtime limits",
    description: "Set the preview size, control query and sync concurrency, and apply the same limits across a cluster.",
    sections: [
      ["file", "Start with a small YAML file", ({ code, ref }) => `
<p>The Linux package includes ${ref("deploy/runtime.example.yaml", "runtime.example.yaml")} with all default values. Copy only the fields you want to change to a file outside the model catalog, such as <code>/etc/graphlake/runtime.yaml</code>. Without a file, or for any omitted field, GraphLake keeps the existing default.</p>
<p>For example, raise the table preview from 500 rows and 1 MiB to 1,000 rows and 2 MiB. Either limit can stop the preview. This example also reduces each graph page to at most 120 elements and retains result snapshots for up to an hour.</p>
${code("YAML", runtimeExample)}
<p>Keep the file within 64 KiB and readable by the service account. An unknown key, invalid range, or unreadable file prevents startup.</p>`],
      ["startup", "Apply settings at startup", ({ code, link }) => `
<p>For the packaged systemd service, add this line to <code>/etc/graphlake/graphlake.env</code>. Preserve the other entries. The scheduled backup service uses the same file.</p>
${code("Environment", "GRAPHLAKE_RUNTIME_CONFIG=/etc/graphlake/runtime.yaml")}
<p>For a direct launch, pass <code>--runtime-config /etc/graphlake/runtime.yaml</code> to <code>graphlake</code> or <code>graphlake-admin</code> before the subcommand. Only <code>graphlake-admin</code> reads the environment variable. The explicit flag takes precedence.</p>
<p>Use the same settings on all Coordinators and Workers, including manual backup and recovery commands. Restart affected processes, check <code>/readyz</code>, and reload the console. For a ${link("cluster", "cluster")}, keep topology settings in <code>--cluster-config</code>.</p>`],
      ["budgets", "Choose which limit to adjust", ({ link, ref }) => `
<dl class="plain-list">
  <dt>Queries and exports</dt><dd><code>service.max_query_slots</code> defaults to 8. Set actual concurrency with <code>--query-slots</code> within that ceiling. Use <code>query</code> for graph pages, neighbor sessions, snapshots, and download tickets.</dd>
  <dt>Graph execution</dt><dd><code>max_traversal_hops</code> defaults to 256. The <code>engine</code> group controls partition memory and Gremlin plan limits. Partitioned CSR has its own <code>cluster.csr_max_hops</code>, which defaults to 1,024.</dd>
  <dt>Local tables</dt><dd><code>sync_slots</code> defaults to two concurrent loads. The <code>sync</code> group sets refresh intervals, timeouts, and retry delays. Choose the soft-delete marker when you create a ${link("local-tables", "local table")}.</dd>
  <dt>Business tasks</dt><dd>The runtime <code>tasks</code> group limits case counts, evidence size, and validation resources. Define the ${link("use-cases", "investigation rules")} in the model so they follow its revisions.</dd>
</dl>
<p>See the detailed references in Chinese for ${ref("docs/admin-limits.zh-CN.md", "service limits")} and ${ref("docs/engine-limits.zh-CN.md", "engine settings")}.</p>`],
      ["verify", "Verify a change", ({ link }) => `
<p>After restarting, check <code>runtime_limits</code> in the authenticated <code>GET /api/v1/options</code> response for the limits shown in the console. Run a known query, inspect the preview and graph pages, and compare the results with the previous run.</p>
<p>Let large snapshots expire before lowering preview limits. If an old result returns <code>result_expired</code>, run the query again. If a change to neighbor page boundaries returns <code>invalid_neighbor_cursor</code>, expand the node again. Check existing task suites against tighter budgets before the ${link("upgrade", "upgrade")}.</p>`],
    ],
  },
  cluster: {
    title: "Install a cluster",
    description: "Deploy a Coordinator and Workers, verify distributed queries, then extend the same setup to a multi-host cluster with failover.",
    sections: [
      ["prepare", "1. Prepare the hosts", ({ link }) => `
<p>The Coordinator serves the console, publishes models, and routes supported HTTP query, preview, and export work to Workers. Bolt and Gremlin driver sessions run on the Coordinator. Workers fetch the published model and read its sources, so give both roles access to the same source data and credentials.</p>
<p>For a first deployment, use a Debian 12 host with systemd and an etcd v3 HTTP/JSON gateway listening on <code>127.0.0.1:2379</code>. Follow the download and service installation sections of ${link("install", "Install on Linux")} on each host. Complete package extraction and unit installation before proceeding to the cluster startup below. Use the same GraphLake build on every node.</p>`],
      ["configure", "2. Configure a single-host cluster", ({ code }) => `
<p>Save the following as <code>cluster.yaml</code>. This example uses two loopback Workers and a private local storage directory. The Coordinator uses ports <code>7337</code> for the workbench and <code>7338</code> for process status.</p>
${code("YAML", labCluster)}
<p>Use <code>memory_mib</code> for a single Worker execution or CSR build and <code>process_memory_mib</code> for aggregate query admission. Leave room for remote stages, runtime overhead, and file caches. Delta snapshots share a bounded metadata cache under the same admission controller; sync and source probes have separate admission limits.</p>
<p>Install the configuration and set <code>GRAPHLAKE_CLUSTER_TOKEN</code> in the environment file to a value generated by <code>openssl rand -hex 32</code>. Use the same value for the Coordinator and Workers. Put any source credential variables referenced by your models in the same environment file.</p>
${code("Shell", installClusterConfig)}`],
      ["start", "3. Start the Workers and Coordinator", ({ code, link }) => `
<p>Save the Worker template as <code>/etc/systemd/system/graphlake-worker@.service</code>. The instance name selects the loopback port. Keep source files under the catalog path in the example or change <code>--source-dir</code> to match your mount.</p>
${code("systemd", workerUnit)}
<p>When <code>systemctl edit graphlake</code> opens the editor, paste the following override. The empty <code>ExecStart=</code> clears the packaged standalone startup command.</p>
${code("systemd", coordinatorOverride)}
<p>For a fresh catalog, initialize the administrator password once. If the catalog already has an administrator, start at the second command.</p>
${code("Shell", startCluster)}
<p>Open the workbench at <code>http://127.0.0.1:7337/</code>, using an SSH tunnel for remote access. ${link("model", "Publish a model")}, check it in <strong>Runtime Settings → Health Checks</strong>, and run a query with a known result. For queries that use distributed stages, inspect <code>distributed</code> in the raw response for participating Workers and stage counts. A small canary can pass even when its plan runs on one Worker.</p>`],
      ["production", "4. Move to multiple hosts", ({ code, link, ref }) => `
<p>Use synchronized clocks, an etcd cluster with quorum, and an S3-compatible bucket with a dedicated prefix. Deploy the same cluster configuration on each node. Give the service account access to that bucket prefix, and use read-only credentials for mapped source data. Use shared object storage for Parquet or mount the same files on every node that reads them.</p>
${code("YAML", productionCluster)}
<p>Replace the example addresses and storage prefix. List up to three members of the same etcd cluster. The cluster CA file must trust the private TLS endpoints. Each node's <code>identity_file</code> is a PEM certificate and private key at the configured path, readable by the service account.</p>
<p>Start one Worker instance per host. Its listener stays on IPv4 loopback. Put an mTLS reverse proxy in front of each Worker, verify client certificates, and forward only <code>/internal/v1/jobs</code>, <code>/internal/v1/stages</code>, <code>/internal/v1/csr</code>, <code>/internal/v1/identity</code>, and <code>/internal/v1/readiness/{model}/{revision}</code>. The <code>workers</code> entries name these private proxies. Confirm access to etcd, shared storage, and mapped sources on every host.</p>
<p>With the default ${link("runtime", "runtime limits")}, set <code>distributed_partitions</code> from 2 to 8 for eligible distributed query stages, or 0 to dispatch each query to one Worker. To adjust the permitted range, set <code>distributed_min_partitions</code> and <code>distributed_max_partitions</code> on every node. Review the ${ref("deploy/cluster.md#单条查询跨节点执行", "query execution and memory reference")} before tuning.</p>`],
      ["failover", "5. Enable Coordinator failover", ({ code, link, ref }) => `
<p>Give the two Coordinator hosts the same build, cluster namespace, and bootstrap catalog, including the same administrator password hash. Add these flags to both Coordinator service commands. Set the public URL to the actual HTTPS origin used by the browser.</p>
${code("Shell flags", haFlags)}
<p>Start one Coordinator and wait for initial import to complete, then start the standby. Use a TLS ingress that forwards to the private Coordinator listeners and routes HTTP to the instance passing <code>/coordinator/active</code>. The packaged ${ref("deploy/haproxy.cfg", "HAProxy configuration")} shows HTTPS, Gremlin WebSocket, Bolt handshake, and recovery routing. Enable and test the Bolt listener only if clients use Bolt.</p>
<p>From the client endpoint, verify HTTPS readiness and a known-result query. In a controlled failover drill, stop the active Coordinator and verify the standby becomes active, then repeat the same query and reconnect each enabled driver. Observe both nodes through their private status ports. Follow the ${link("upgrade", "upgrade and rollback guide")} for Worker order and the recovery checkpoint. See the ${ref("deploy/cluster.md#冗余入口", "redundant ingress reference")} when deploying HAProxy and Keepalived together.</p>`],
    ],
  },
  monitoring: {
    title: "Monitor and troubleshoot",
    description: "Check published models, data sources, and Workers in Runtime Settings. Configure local logs and OpenTelemetry, then set up continuous monitoring.",
    sections: [
      ["ui-health", "Check model, source, and Worker health", ({ image, link }) => `
<ol>
  <li>Sign in as an administrator and open <strong>Runtime Settings → Health Checks</strong>. Under <strong>Model health</strong>, select <strong>Check</strong> on a published model or <strong>Check all</strong> to check all published models.</li>
  <li>Read the result, published revision, and check time. Expand the line that shows how many data sources are available. On a cluster it also shows the number of healthy Workers. The list identifies each source and Worker and names any inaccessible sources reported by a Worker.</li>
  <li>Use <strong>Show only models that need attention</strong> to focus on reported issues. Run a fresh check after repairs, then run a known-result query through the same endpoint as your clients.</li>
</ol>
<dl class="plain-list">
  <dt>Unchecked / Unpublished</dt><dd>Run a check on a published model. Draft validation and runtime health are shown separately.</dd>
  <dt>Source unavailable</dt><dd>Open <strong>Configure data sources</strong> and check reachability, credential environment variables, or file paths. See ${link("sources", "Connect data")}.</dd>
  <dt>Incompatible mapping</dt><dd>Use the reported table, field, or mapping location to check columns, business keys, and endpoint types. Correct the draft, validate it, and publish.</dd>
  <dt>Worker unavailable / Connection failed</dt><dd>Check the listed Worker process and its private network route. If the Worker identifies a source, check access to that source from the Worker, including file mounts and credentials.</dd>
</dl>
<figure>${image("ops-health", "Model health for text-files with two available sources and two healthy Workers")}<figcaption>Expand <code>text-files</code> to check the status of <code>people</code>, <code>payments</code>, and each Worker.</figcaption></figure>
<p>For an offline node, see <a href="../troubleshoot/#worker">Troubleshoot a Worker</a>.</p>`],
      ["telemetry", "Configure logs and OpenTelemetry", ({ image, ref }) => `
<ol>
  <li>Standalone instances and Coordinators without failover use <code>.graphlake-telemetry.yaml</code> in the catalog by default. For each Coordinator with failover, specify a host-local configuration file. You can copy the packaged ${ref("deploy/telemetry.yaml", "telemetry template")} and pass <code>--telemetry-config /etc/graphlake/telemetry.yaml</code> or set <code>GRAPHLAKE_TELEMETRY_CONFIG</code> before restarting. The flag takes precedence. The service user needs write access to the file and parent directory to save changes.</li>
  <li>In <strong>Runtime Settings → Logging and telemetry</strong>, choose <strong>Plain text</strong> or <strong>Structured JSON</strong> under <strong>Local logs</strong>. Local log formatting can be configured independently of OTLP.</li>
  <li>Under <strong>OpenTelemetry export</strong>, select <strong>Enable OTLP export</strong> and enter the Collector’s OTLP/HTTP base URL. GraphLake appends <code>/v1/metrics</code>, <code>/v1/logs</code>, and <code>/v1/traces</code>. Select the signals the Collector should receive.</li>
  <li>Open <strong>Advanced export settings</strong> for service name, instance ID, trace sampling, export interval, and timeout. If the Collector requires authentication, under <strong>Collector headers</strong> map the header name to a server-side variable such as <code>GRAPHLAKE_OTLP_AUTHORIZATION</code>. For new credential bindings, set <code>GRAPHLAKE_OTLP_ALLOWED_ORIGINS</code> to the permitted Collector origins.</li>
  <li>Select <strong>Save settings</strong>. When the page reports a restart is required, restart the process whose configuration you edited. Reopen the tab and check <strong>Current OTLP export</strong>, <strong>Current local logging</strong>, and the active endpoint. Configure other Coordinators, Workers, and backup processes using their own files.</li>
</ol>
<p>Run a known-result query to generate activity. In <strong>Health Checks → Export status</strong>, click <strong>Refresh status</strong> and check <strong>Last fully accepted at</strong> for each enabled signal. <strong>Failures</strong> and <strong>Rejected</strong> are counters since process start. If they increase, inspect connectivity, Collector responses and credentials, and the Collector’s downstream pipeline.</p>
<figure>${image("ops-telemetry", "Logging and telemetry settings with Structured JSON and OTLP selected, pending a restart")}<figcaption>Restart the process after saving, then check the current local log format and OTLP status.</figcaption></figure>`],
      ["probes", "Check the service and ingress", ({ code, link }) => `
<p>Run the first two probes through the same HTTPS endpoint that clients use. Query the private status port on each Coordinator host to check its role. Set <code>--status-port</code> when starting the process, as shown in the ${link("cluster", "cluster installation")}.</p>
${code("Shell", serviceChecks)}
<dl class="plain-list">
  <dt><code>/healthz</code> responds but <code>/readyz</code> fails</dt><dd>Check the Coordinator's role, etcd, shared storage, Worker reachability, and ingress forwarding.</dd>
  <dt>Service ready, model fails</dt><dd>Open <strong>Runtime Settings → Health Checks</strong>, run a check on the published model, and inspect the source and Worker results. Then query the same model through the client ingress.</dd>
  <dt>Only one client protocol fails</dt><dd>Check the real Bolt handshake or Gremlin WebSocket upgrade through the ingress. Compare it with the Coordinator listener on the private route.</dd>
</dl>`],
      ["monitor", "Configure continuous checks", ({ code, ref }) => `
<p>Use the packaged <code>graphlake-monitor</code> on a host with Python 3 and access to the real client endpoints. Start from ${ref("deploy/monitor.json", "monitor.json")}. Set the enabled protocols under <code>ingress</code>, give each Coordinator and Worker a stable name, and use private forwards for their status and identity endpoints.</p>
<p>Create a dedicated query-only service account for the published models under test. For each model, set a bounded read-only canary with a known result. Sort multi-row results explicitly and use the API's string or null values for expected cells. Set the service account token and Worker probe token in root-owned <code>/etc/graphlake/monitor.env</code> with mode <code>0600</code>.</p>
<p>From the directory with your finished <code>monitor.json</code>, install the packaged service and verify its metrics.</p>
${code("Shell", installMonitor)}`],
      ["alerts", "Track freshness, resources, and recovery", ({ ref, link }) => `
<p>Scrape the monitor on <code>127.0.0.1:9337</code> under the <code>graphlake-monitor</code> job. If also scraping active production metrics, use the <code>graphlake-active</code> job. Load the packaged ${ref("deploy/prometheus-rules.yaml", "Prometheus rules")} and configure Alertmanager routing. Track local table observation and reconciliation age, CSR generation freshness, free disk space, and verified off-site backup age.</p>
<p>For queue saturation, inspect slots, latency, and spill usage before changing query concurrency. For a freshness alert, check the model's last successful load and the current CSR generation, then rerun a canary after repair. The ${link("recovery", "recovery guide")} covers control exports and acceptance tests. Use ${ref("deploy/telemetry.yaml", "telemetry.yaml")} to configure OTLP logs, metrics, and traces per node.</p>`],
    ],
  },
  recovery: {
    title: "Back up and recover",
    description: "Back up a standalone deployment or use the HA console to create a backup, restore it at a target site, and verify business results.",
    sections: [
      ["backup-ui", "Create a manual backup in the console", ({ image, link }) => `
<ol>
  <li>On each ${link("cluster", "Coordinator with failover enabled")}, create an existing private absolute directory with mode <code>0700</code>, writable by the GraphLake service user. Set <code>GRAPHLAKE_MANUAL_BACKUP_DIR</code> to that path in the service environment and restart the process.</li>
  <li>As an administrator on the active Coordinator, open <strong>Runtime Settings → Backup and Recovery</strong>. Under <strong>Manual backup</strong>, select <strong>Back up now</strong>. The completed backup is written to the server and the page reports its filename and checkpoint time. If the export includes local tables, keep their companion directory with the control archive.</li>
  <li>Use <strong>Refresh backup status</strong> to check <strong>Scheduled backup</strong> and <strong>Offsite copy verification</strong>. Compare the latest attempt, last success after failures, and checkpoint time. If you use a separate status directory, point <code>GRAPHLAKE_BACKUP_STATUS_DIR</code> at it and grant the service read access.</li>
</ol>
<p>Control archives contain credentials such as password hashes. Keep the archive and its related files in private storage and verify the offsite replica. Keep the external data for the same checkpoint as described below.</p>
<figure>${image("ops-backups", "Standalone Backup and Recovery settings with manual backup instructions, scheduled backup status, and offsite copy verification")}<figcaption>This example uses a standalone service. A failover Coordinator with a configured backup directory also offers <strong>Back up now</strong>.</figcaption></figure>`],
      ["standalone", "Back up a standalone deployment", ({ link }) => `
<p>Stop the service and copy the complete catalog with private permissions, including hidden revision archives, authentication files, and local tables. Back up referenced source files, databases, and service configuration separately. For restoration, stop the destination service, restore the catalog, permissions, and matching source data, then start it. Check readiness, the intended published revision, and a known-result query using the ${link("monitoring", "monitoring guide")}.</p>`],
      ["backup", "1. Export control state and verify the replica", ({ code, link }) => `
<p>For an HA ${link("cluster", "cluster")}, the packaged hourly systemd timer exports models, published revisions, roles, and other control state from the shared cluster configuration. Install the timer on the designated backup host with the released package, the same cluster configuration, and credentials to read its control state. For catalog-backed local tables, keep <code>GRAPHLAKE_BACKUP_CATALOG_DIR</code> pointed at the real catalog in the backup unit.</p>
${code("Shell", setupBackupTimer)}
<p>Sync the completed checkpoint and its related files to an independent site. Treat the archive as credential-bearing data. On the replica, verify the completed copy. To record the result for the console, add <code>--status-file /var/lib/graphlake-backups/verify-status.json</code> and make that status available in the directory the console reads.</p>
${code("Shell", verifyBackup)}`],
      ["manifest", "2. Bind source data to the same checkpoint", ({ code, ref }) => `
<p>For a recovery point that includes external sources, pause changes to model control state and the mapped data at the same business checkpoint. Export control state, run <code>pg_dump -Fc</code> for the PostgreSQL data if used, and copy the exact Parquet files referenced by your models. Use the fingerprint command for each PostgreSQL relation in the manifest.</p>
${code("Shell", fingerprintPostgres)}
<p>Place <code>manifest.json</code> next to <code>control.json</code>. Include <code>postgres.dump</code> when the manifest contains PostgreSQL and keep Parquet paths relative to the checkpoint. Keep any exported <code>local-&lt;id&gt;</code> directories next to it. Use actual lowercase SHA-256 digests and the published <code>active_revision</code>. Record at least one known-result query with the exact rows expected on the recovered data.</p>
${code("JSON", recoveryManifest)}
<p>Omit the <code>postgres</code> or <code>parquet</code> block when the checkpoint has no such external source. For models that use only local copies, the control archive records the associated local files. See the ${ref("deploy/cluster.md#绑定恢复点并开放入口", "manifest contract")} for checkpoint details.</p>`],
      ["import", "3. Restore from the target site’s HTTPS console", ({ image, link }) => `
<p>Use a fresh cluster name and S3 prefix at the target, with its own administrator credentials. Configure the same recovery settings on all candidate Coordinators. Set <code>GRAPHLAKE_RESTORE_INBOX</code> to a read-only directory where each checkpoint is a separate subdirectory. Provide a writable source mount and a compatible empty PostgreSQL database if needed. Set <code>GRAPHLAKE_RESTORE_POSTGRES_DSN_ENV</code> to the target DSN variable name used in the manifest.</p>
<p>Set a dedicated <code>GRAPHLAKE_RECOVERY_TOKEN</code> shared by the target Coordinators. Start the ${link("cluster", "target cluster")} and its TLS recovery route.</p>
<ol>
  <li>From <strong>Runtime Settings → Backup and Recovery</strong>, select <strong>Restore backup</strong>, enter the target site's HTTPS URL, and select <strong>Open target site</strong>. You can also open its <code>/recovery</code> page directly.</li>
  <li>Enter the target's <strong>Recovery token</strong> and select <strong>Read status</strong>. Under <strong>Offsite backups</strong>, choose a <strong>Recovery checkpoint</strong> from the target inbox and select <strong>Check recovery point</strong>. Review the checkpoint time and table and file counts.</li>
  <li>Select <strong>Start restore → Confirm restore</strong> and follow <strong>Restore progress</strong>. The console shows backup verification, file and local-table restore, PostgreSQL restore when applicable, and control-state import. If import stops after writing began, retry with the same checkpoint.</li>
</ol>
<figure>${image("ops-restore-target", "Restore backup dialog for opening the target site over HTTPS")}<figcaption>Enter the HTTPS address of the isolated recovery site, then select <strong>Open target site</strong> to choose and check a recovery point.</figcaption></figure>
<p>If a backup or restore phase fails, follow the <a href="../troubleshoot/#backup-restore">backup and recovery troubleshooting steps</a>.</p>`],
      ["cutover", "4. Pass acceptance and reopen traffic", ({ link }) => `
<ol>
  <li>On the target <code>/recovery</code> page after import, select <strong>Verify recovery manifest</strong>. Check the digest match and the table, file, and verification query counts.</li>
  <li>Under <strong>Business query verification</strong>, select <strong>Verify recovery → Start verification</strong>. The target verifies the restored data, the published revisions listed in the manifest, and the exact expected query rows.</li>
  <li>Wait for <strong>Ready for cutover</strong>. This indicates verification passed and the same HTTPS origin returned a ready <code>/readyz</code> response. Run a known-result query again through the actual client endpoint. Keep source writes paused until verification and cutover finish.</li>
</ol>
<p>For the ${link("quickstart", "Parquet demo")}, the transfer count returns one row with <code>4</code>. Compare the actual rows and the model’s published revision with the manifest before switching traffic.</p>
<p>Restore memberships and issue fresh application credentials as required. Restored user and service-account access is disabled and old sessions are cleared. Verify old credentials are rejected, new roles are enforced, and each enabled client protocol and ${link("monitoring", "monitoring check")} works through production ingress. If local tables use schedules, reopen their refresh settings and save them to resume scheduled refresh and reconciliation.</p>`],
    ],
  },
};
