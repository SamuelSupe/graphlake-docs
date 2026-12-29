import algorithms from "./algorithms-zh.mjs";
import clients from "./clients-zh.mjs";
import troubleshoot from "./troubleshooting-zh.mjs";
import {
  downloadSample, followPath, outgoingCounts,
  runSample, sampleCatalog, sampleWorkbench, transferTotals,
  twoHopTraversal,
} from "./handbook-examples.mjs";

export default {
  docs: {
    title: "GraphLake 文档",
    description: "从三条账户记录和两笔转账开始，学会建模、查询，再接入自己的数据。",
    sections: [
      ["start-here", "从这里开始", ({ guideLinks }) => guideLinks([
        ["install", "安装 Linux 服务", "下载并校验发行包，启动服务，登录工作台。"],
        ["first-model", "构建第一个图", "已有命令行工具？用两个小文件查询账户间的转账。"],
        ["quickstart", "从源码运行示例", "生成 Parquet 数据，在浏览器里展开转账路径。"],
      ])],
      ["model-and-query", "建模与查询", ({ guideLinks }) => guideLinks([
        ["concepts", "核心概念", "了解业务键、关系和模型版本。"],
        ["datasources", "数据源目录", "查找连接类型、配置项和依赖。"],
        ["sources", "连接数据", "配置只读连接并检查表结构。"],
        ["local-tables", "本地表与同步", "加载副本，定时刷新指定字段。"],
        ["model", "建立图模型", "在画布上配置映射，校验并发布。"],
        ["query", "查询与探索", "绑定参数，展开邻居，导出结果。"],
        ["query-recipes", "查询示例", "对照三种语言的查询和预期结果。"],
        ["algorithms", "图算法与 CSR", "计算最短路径、PageRank 和弱连通分量。"],
        ["use-cases", "使用场景", "追踪转账、会话、服务依赖和数据血缘。"],
      ])],
      ["integrate-and-operate", "应用接入与运维", ({ guideLinks }) => guideLinks([
        ["clients", "开发者接入", "调用 HTTP、Bolt 或 Gremlin 接口。"],
        ["mcp", "连接 AI 客户端", "启用 MCP，配置令牌并验证工具。"],
        ["access", "用户与权限", "分配模型角色，限定租户范围。"],
        ["deploy", "部署与运维", "选择部署方式，检查服务是否就绪。"],
        ["runtime", "运行限制", "按需调整查询、同步和集群的启动配置。"],
        ["cluster", "集群安装", "启动 Worker 并配置故障接管。"],
        ["upgrade", "版本升级与回滚", "备份状态，分步升级并验证结果。"],
        ["monitoring", "监控与排障", "检查数据源、模型和 Worker 的健康状态。"],
        ["recovery", "备份与恢复", "创建恢复点，恢复后核对业务结果。"],
        ["troubleshoot", "故障排查", "按错误和现象查找修复步骤。"],
      ])],
    ],
  },
  concepts: {
    title: "核心概念",
    description: "理解图模型如何映射数据、发布后何时生效，以及一次查询读取的是哪一份数据。",
    sections: [
      ["sources", "来源、表与图模型", ({ link }) => `
<p><strong>数据源</strong>是 GraphLake 可读取的连接或文件集合。<strong>表</strong>是来源中具名的输入。<strong>图模型</strong>将一个或多个输入表中的行映射成节点和有向关系。</p>
<p>例如，PostgreSQL 的账户表定义 <code>Account</code> 节点，Parquet 中的转账表定义 <code>Transfer</code> 边。边的来源列和目标列引用账户的业务键，把两份数据连接起来。</p>
<p>需要直接查询时参见${link("sources", "连接数据")}，需要定时刷新 Parquet 副本时参见${link("local-tables", "本地表与同步")}。</p>`],
      ["identity", "键、端点和属性", ({ link }) => `
<dl class="plain-list">
  <dt>节点标签</dt><dd>用于区分节点类型，例如 <code>Account</code>。业务键在同一标签内标识一个节点。</dd>
  <dt>关系类型</dt><dd>用于区分有向连接，例如 <code>Transfer</code>。起点和终点列按顺序对应两端节点的完整业务键。</dd>
  <dt>属性</dt><dd>用于展示、筛选和汇总的映射列，例如 <code>amount</code>。不同转账号能区分同一对账户间的多笔转账。</dd>
</dl>
<p>账号 ID 在各租户间重复时，使用 <code>[tenant_id, account_id]</code> 这样的复合键。边的两端都应包含租户列，类型也要一致。可在${link("first-model", "第一个图模型")}中试用这套映射方法。</p>`],
      ["versions", "草稿、已发布版本与数据新鲜度", ({ link }) => `
<p>草稿用于编辑和校验。发布后，客户端才能查询生效版本。响应会记录模型版本和来源信息。回退仅切换已发布的映射，源数据仍由来源系统管理。</p>
<p>本地表读取最近成功发布的副本。CSR 索引对应构建时的图范围和来源状态。查询需要最新数据时，先核对本地表和 CSR 的新鲜度，再选择执行范围。</p>
<p>发布步骤见${link("model", "建立图模型")}，CSR 的使用见${link("algorithms", "图算法")}。</p>`],
    ],
  },
  "first-model": {
    title: "构建第一个图",
    description: "把三个账户映射成节点、两笔转账映射成边，再用命令行查出 Alice 的第一笔转账。",
    sections: [
      ["files", "1. 获取样例文件", ({ code, link, asset, transferPath }) => `
<p>先完成${link("install", "Linux 安装")}。下载两个数据文件和一份映射配置，放在同一个目录下。无需另外准备数据库。</p>
${transferPath}
<ul class="task-list">
  <li>${asset("examples/transfer/accounts.csv", "accounts.csv")} 包含 Alice、Bob、Carol 三个账户。</li>
  <li>${asset("examples/transfer/transfers.jsonl", "transfers.jsonl")} 包含两笔有方向的转账。</li>
  <li>${asset("examples/transfer/graph.yaml", "graph.yaml")} 将文件定义为一个节点标签与一个关系类型。</li>
</ul>
${code("Shell", downloadSample)}`],
      ["mapping", "2. 读懂映射", ({ code }) => `
<p><code>files</code> 按 <code>graph.yaml</code> 所在目录解析。业务键和端点声明为 <code>Int64</code>，金额用 <code>Decimal128(18, 2)</code>。CSV 列的声明顺序与表头一致。</p>
<details class="example-details"><summary>查看完整 graph.yaml</summary>
${code("YAML", sampleCatalog)}
</details>
<p><code>src</code> 和 <code>dst</code> 都指向 <code>Account.id</code>。转账本身的 <code>id</code> 标识这条边。同一对账户可以有多条边，只要每笔转账的 ID 不同。</p>`],
      ["verify", "3. 核对已知结果", ({ code, link }) => `
<p>在样例目录中查询账户 <code>1</code> 的转出记录。将账户 ID 作为参数，方便复用同一查询。</p>
${code("Shell", runSample)}
<p class="note"><strong>预期结果</strong> Alice 向 Bob 转了 <code>12.25</code>。把 <code>account_id</code> 改成 <code>3</code>，应看到 Carol 没有转出记录。</p>
<p>成功后，继续用这套数据运行${link("query-recipes", "查询示例")}。</p>`],
      ["publish", "4. 在控制台查看模型", ({ code, link }) => `
<p>继续在同一个终端中，把样例目录用作独立 catalog。初始化一次管理员密码，再将安装包自带的控制台启动在 <code>7347</code> 端口。</p>
${code("Shell", sampleWorkbench)}
<ol>
  <li>打开 <a href="http://127.0.0.1:7347/">http://127.0.0.1:7347</a>，以 <code>admin</code> 登录。服务在远程主机时，通过 SSH 转发 <code>7347</code> 端口。</li>
  <li>打开<strong>图模型</strong>，按 <code>/</code> 键，输入名称 <code>text-files</code> 或模型标识 <code>graph</code> 搜索。用搜索框旁的按钮切换<strong>列表视图</strong>和<strong>卡片视图</strong>。</li>
  <li>选择<strong>已发布</strong>，点击 <code>graph</code> 对应的<strong>查询</strong>，粘贴前面的 Cypher，在<strong>Cypher 参数</strong>中填入 <code>{"account_id":1}</code>。</li>
</ol>
<p>选择<strong>未发布</strong>可查看还没有生效版本的模型。选择<strong>需处理</strong>可查看校验失败或生效版本无法读取的模型。即使最新草稿校验失败，仍可查询已发布且可读取的版本。</p>
<p>可以继续阅读${link("model", "画布建模教程")}，手动完成同一套映射，也可以${link("sources", "连接自己的数据")}。发布生产映射前，先核对业务键的类型和样例行。</p>`],
    ],
  },
  "query-recipes": {
    title: "查询示例",
    description: "在同一个转账图上运行 Cypher、SQL 和 Gremlin，并用已知结果确认每种查询的行为。",
    sections: [
      ["setup", "准备样例模型", ({ link, transferPath }) => `
${transferPath}
<p>使用${link("first-model", "第一个图模型")}的 CSV 和 JSON Lines 文件，在发布模型的<strong>查询</strong>工作区运行示例。使用命令行时，通过 <code>--language</code> 选择语言，通过 <code>--parameters</code> 提供 Cypher 参数。</p>
<p>遇到 <code>$account_id</code> 时，在<strong>Cypher 参数</strong>填入 <code>{"account_id":1}</code>。</p>`],
      ["paths", "用 Cypher 查两跳路径", ({ code }) => `
<p>指定起始账户，返回一个命名路径。在图视图中可以展开路径并查看每一条边的属性。</p>
${code("Cypher", followPath)}
<p class="note"><strong>预期结果</strong> Alice → Bob → Carol，共两条转账边。</p>`],
      ["counts", "保留没有转出记录的账户", ({ code }) => `
<p>用 <code>OPTIONAL MATCH</code> 保留没有匹配到出边的账户。统计关系变量，空匹配就不会计为一条转账。</p>
${code("Cypher", outgoingCounts)}
<p class="note"><strong>预期结果</strong> Alice 1 笔，Bob 1 笔，Carol 0 笔。</p>`],
      ["sql", "用 SQL 汇总映射后的边", ({ code }) => `
<p>选择 SQL，直接查询映射的关系类型。用双引号保留图表名的大小写。</p>
${code("SQL", transferTotals)}
<p class="note"><strong>预期结果</strong> 2 笔转账，合计 <code>37.75</code>。</p>`],
      ["gremlin", "用 Gremlin 向外遍历", ({ code, link }) => `
<p>选择 Gremlin，从完整业务键 <code>1</code> 开始，沿出方向的 <code>Transfer</code> 边走两步。</p>
${code("Gremlin", twoHopTraversal)}
<p class="note"><strong>预期结果</strong> Carol。</p>
<p>如何查看图结果、继续加载和导出 Arrow，参见${link("query", "查询与探索")}。</p>`],
    ],
  },
  algorithms,
  clients,
  access: {
    title: "用户与权限",
    description: "为控制台用户、应用服务账号和 AI 客户端配置它们实际需要的模型权限。",
    sections: [
      ["identities", "按接入方式选择身份", ({ link }) => `
<p>管理员可从顶部导航进入<strong>平台概览</strong>、<strong>图模型</strong>、<strong>AI</strong>和<strong>运行配置</strong>。启用身份认证后，进入<strong>权限管理</strong>配置成员和角色。在窄屏上，点击 GraphLake 标志旁的菜单切换页面。</p>
<dl class="plain-list">
  <dt>成员</dt><dd>使用个人账号操作控制台。控制台登录和 MCP 接入可以单独管理。</dd>
  <dt>服务账号</dt><dd>为每个应用分配独立令牌和模型角色。${link("clients", "HTTP、Bolt 和 Gremlin 客户端")}使用 <code>svc/&lt;名称&gt;</code> 作为用户名。</dd>
  <dt>个人 MCP 令牌</dt><dd>${link("mcp", "AI 客户端")}沿用令牌所有者的模型权限与租户范围。</dd>
</dl>`],
      ["roles", "给用户分配指定模型的权限", ({ image, link }) => `
<ol>
  <li>用管理员账号登录，在<strong>权限管理 → 成员</strong>点击<strong>新建成员</strong>，或编辑已有成员。新建时选<strong>人工账号</strong>，填写用户名和初始密码。按需要设置<strong>允许登录控制台</strong>和<strong>允许接入 MCP</strong>，点击<strong>保存成员</strong>。</li>
  <li>进入<strong>角色列表 → 新建角色</strong>，或编辑已有角色。填写角色名称，在<strong>加入角色的成员</strong>中勾选目标用户。</li>
  <li>在<strong>按模型授权</strong>区域按模型标识找到目标，勾选所需操作。本例通过 <code>transfer-analyst</code> 角色授予 <code>demo-analyst</code> 对 <code>transfer-demo</code> 的<strong>查询</strong>和<strong>建模</strong>权限。点击<strong>保存角色</strong>。</li>
  <li>在角色列表核对成员、模型和操作，再用该成员登录，在${link("query", "查询工作台")}运行一条小查询。启用 MCP 后，也可在<strong>AI → 我的权限</strong>核对可访问的模型与能力。角色变更后，受影响的控制台成员需要重新登录。</li>
</ol>
<figure>${image("access-model-role", "编辑角色 transfer-analyst 时选中成员 demo-analyst，并为 transfer-demo 勾选查询和建模")}<figcaption><code>transfer-analyst</code> 角色允许 <code>demo-analyst</code> 查询模型和编辑草稿，未授予发布权限。</figcaption></figure>`],
      ["actions", "选择模型允许的操作", ({ link }) => `
<dl class="plain-list">
  <dt>查询和导出</dt><dd>查询权限允许查看结构、查询和探索。完整 Arrow 导出要求同一模型同时具备查询和导出权限。</dd>
  <dt>建模和发布</dt><dd>建模者在已批准的数据源范围内编辑和校验草稿。发布权限控制激活、回退或下线模型。管理员负责连接器配置和物理表范围。</dd>
  <dt>只读审计</dt><dd>查看模型配置和版本历史。</dd>
</dl>
<p>成员需要通过 MCP 创建模型时，在<strong>预授权新模型标识</strong>填入目标标识并点击<strong>添加模型授权</strong>。目标标识和现有模板模型都需要建模权限。工具发现与授权的关系见${link("mcp", "MCP 指南")}。</p>`],
      ["tenants", "按租户限制可读数据", () => `
<p>勾选模型的<strong>查询</strong>权限后，展开<strong>限定租户范围</strong>。例如将<strong>租户字段</strong>填为 <code>tenant_id</code>，将<strong>租户值（JSON）</strong>填为 <code>1</code>，再保存角色。相关节点、边的业务键以及边的两端都须包含同一字段，且类型一致。GraphLake 在受支持的查询、探索和导出入口应用该范围。</p>
<p>同一模型出现相互冲突的租户值时会拒绝查询。需要隔离敏感字段时，使用数据库视图或独立的模型投影。共享 CSR 代次供无租户范围限制的查询使用。</p>`],
      ["rotate", "轮换凭据并验证", ({ ref }) => `
<p>在服务账号设置中轮换应用令牌。更新密钥存储并重新连接，再确认旧令牌无法访问。角色变更可能使已有会话、连接和下载票据失效。</p>
<p>旧版服务账号文件、企业登录和审计说明见${ref("deploy/README.md#用户与角色", "权限管理参考")}。</p>`],
    ],
  },
  troubleshoot,
};
