function option(value, label, description) {
  return { value, label, description };
}

export const ENUMS = {
  nativeCommand: [
    option("auto", "auto | 自动", "按 OpenClaw 官方默认行为决定是否启用原生命令。通常是最稳妥的默认值。"),
    option(true, "true | 强制开启", "无论官方默认如何，都强制开启这一类原生命令。"),
    option(false, "false | 强制关闭", "彻底禁用这一类原生命令。适合减少暴露面或排查冲突。"),
  ],
  ackReactionScope: [
    option("group-mentions", "group-mentions | 仅群内被提及时", "群聊里只有提到机器人时才打 ack 反应，私聊不受影响。"),
    option("group-all", "group-all | 所有群消息", "群里每条可触发消息都打 ack。更活跃，但更打扰。"),
    option("direct", "direct | 仅私聊", "只有私聊会打 ack，群聊不打。"),
    option("all", "all | 全部", "私聊和群聊都打 ack。"),
    option("off", "off | 关闭", "关闭 ack reaction。"),
    option("none", "none | 关闭", "与 off 等价，历史兼容值。"),
  ],
  gatewayMode: [
    option("local", "local | 本机网关", "本机直接运行 Gateway。适合单机部署。"),
    option("remote", "remote | 远程网关", "当前配置只连接远程 Gateway，本机不承载主要监听。"),
  ],
  gatewayBind: [
    option("auto", "auto | 自动", "让 OpenClaw 按环境自动选择绑定地址。"),
    option("lan", "lan | 局域网", "监听局域网地址，可被同网段设备访问。"),
    option("loopback", "loopback | 仅本机", "只监听 127.0.0.1，最安全。"),
    option("custom", "custom | 自定义", "使用 customBindHost 指定具体监听地址。"),
    option("tailnet", "tailnet | Tailnet", "通过 Tailscale 网络暴露。"),
  ],
  gatewayAuthMode: [
    option("none", "none | 无鉴权", "不推荐，HTTP/WebSocket 接口基本裸露。"),
    option("token", "token | Token", "最常见。客户端带共享 token 才能连。"),
    option("password", "password | 密码", "适合需要人类登录或共享密码的场景。"),
    option("trusted-proxy", "trusted-proxy | 信任反代", "由反向代理做身份认证，再把用户信息转发给 Gateway。"),
  ],
  gatewayReloadMode: [
    option("off", "off | 不热重载", "改配置后通常需要手动重启。"),
    option("restart", "restart | 重启式", "检测到配置变化后重启相关运行时。"),
    option("hot", "hot | 热应用", "尽量不重启直接应用配置。适合配置台。"),
    option("hybrid", "hybrid | 混合", "可热应用的热应用，不行的重启。"),
  ],
  tailscaleMode: [
    option("off", "off | 关闭", "不用 Tailscale。"),
    option("serve", "serve | 内网暴露", "通过 Tailscale Serve 暴露给 Tailnet。"),
    option("funnel", "funnel | 公网暴露", "通过 Tailscale Funnel 对公网开放，风险更高。"),
  ],
  ownerDisplay: [
    option("raw", "raw | 原样显示", "在 system prompt 中直接显示 owner ID。"),
    option("hash", "hash | 哈希显示", "对 owner ID 做哈希脱敏，适合更谨慎的生产环境。"),
  ],
  compactionMode: [
    option("default", "default | 默认压缩", "正常做上下文压缩。"),
    option("safeguard", "safeguard | 谨慎压缩", "更保守地压缩上下文，尽量少丢关键线索。"),
  ],
  timeFormat: [
    option("auto", "auto | 自动", "按系统或语言环境决定 12/24 小时。"),
    option("12", "12 | 12 小时制", "固定 12 小时制。"),
    option("24", "24 | 24 小时制", "固定 24 小时制。"),
  ],
  dmPolicy: [
    option("pairing", "pairing | 需配对", "陌生私聊先进入配对流程。通常最安全。"),
    option("allowlist", "allowlist | 白名单", "只有 allowFrom 列表中的发信人能直接私聊触发。"),
    option("open", "open | 全开放", "任何私聊都能触发。生产环境需谨慎。"),
  ],
  groupPolicy: [
    option("allowlist", "allowlist | 群白名单", "只有列在 allowlist / groups 里的群或成员能触发。"),
    option("open", "open | 开放群", "所有允许进入的群都可触发，通常仍会受 mention 规则影响。"),
    option("disabled", "disabled | 禁用群聊", "彻底关闭群聊触发。"),
  ],
  replyToMode: [
    option("off", "off | 不引用", "发送普通回复，不引用原消息。"),
    option("first", "first | 首条引用", "只在回复链第一条时引用原消息。"),
    option("all", "all | 全部引用", "每条回复都尽量引用原消息。"),
  ],
  chunkMode: [
    option("length", "length | 按长度切块", "接近长度阈值就拆分消息。"),
    option("newline", "newline | 按换行切块", "优先在换行处拆分，阅读体验更自然。"),
  ],
  previewStreaming: [
    option("off", "off | 关闭流式", "只发送最终结果。"),
    option("partial", "partial | 局部流式", "边生成边更新简短草稿。"),
    option("block", "block | 块级流式", "按块持续更新，更适合长内容。"),
    option("progress", "progress | 进度式", "更强调进度提示和处理中状态。"),
  ],
  reactionNotifications: [
    option("off", "off | 关闭", "不做反应通知。"),
    option("own", "own | 仅自己", "只处理机器人自己的相关反应。"),
    option("all", "all | 全部", "处理所有反应通知。"),
  ],
  telegramReactionLevel: [
    option("off", "off | 关闭", "关闭 Telegram 反应反馈。"),
    option("ack", "ack | 仅确认", "只给收到消息的确认反馈。"),
    option("minimal", "minimal | 精简", "提供少量状态反馈。"),
    option("extensive", "extensive | 丰富", "提供更完整的状态反馈。"),
  ],
  telegramInlineButtonsScope: [
    option("off", "off | 关闭按钮", "不使用 inline buttons。"),
    option("dm", "dm | 仅私聊", "只在私聊里使用 inline buttons。"),
    option("group", "group | 仅群聊", "只在群聊里使用 inline buttons。"),
    option("all", "all | 全部", "所有场景都允许 inline buttons。"),
    option("allowlist", "allowlist | 白名单", "只对特定白名单上下文允许 inline buttons。"),
  ],
  telegramDnsResultOrder: [
    option("ipv4first", "ipv4first | IPv4 优先", "遇到网络兼容问题时更稳。"),
    option("verbatim", "verbatim | 原样顺序", "按系统 DNS 结果顺序使用。"),
  ],
  feishuDomain: [
    option("feishu", "feishu | 飞书中国站", "默认飞书域名。"),
    option("lark", "lark | Lark 国际版", "国际版域名。"),
    option("__custom__", "自定义 https 域名", "用于私有部署或特殊接入地址。"),
  ],
  feishuConnectionMode: [
    option("websocket", "websocket | 长连接", "最省事的接入方式，常见本机部署选它。"),
    option("webhook", "webhook | 回调", "由飞书回调到你的地址，通常配合公网或反代。"),
  ],
  feishuRenderMode: [
    option("auto", "auto | 自动", "自动决定是纯文本还是卡片。"),
    option("raw", "raw | 原始文本", "尽量按普通文本发送。"),
    option("card", "card | 卡片", "尽量按卡片发送，更适合结构化展示。"),
  ],
  feishuGroupSessionScope: [
    option("group", "group | 全群共用会话", "同一个群共享一条会话。"),
    option("group_sender", "group_sender | 群内按人分会话", "同一群里不同人各自一条会话。"),
    option("group_topic", "group_topic | 按话题分会话", "同群不同话题线程分开。"),
    option("group_topic_sender", "group_topic_sender | 话题+人双维度", "粒度最细，最不串上下文。"),
  ],
  feishuTopicSessionMode: [
    option("disabled", "disabled | 不按话题隔离", "所有话题共用或按上层 scope 处理。"),
    option("enabled", "enabled | 按话题隔离", "不同话题单独保留上下文。"),
  ],
  feishuReplyInThread: [
    option("disabled", "disabled | 普通回复", "直接在消息流里回复。"),
    option("enabled", "enabled | 话题回复", "回复会进入飞书话题线程。"),
  ],
  discordReactionNotifications: [
    option("off", "off | 关闭", "不处理反应通知。"),
    option("own", "own | 仅自己", "只关注机器人自己的反应。"),
    option("all", "all | 全部", "所有反应都纳入上下文。"),
    option("allowlist", "allowlist | 白名单", "仅对白名单用户/角色相关反应生效。"),
  ],
  discordStatus: [
    option("online", "online | 在线", "常规在线状态。"),
    option("dnd", "dnd | 请勿打扰", "显示忙碌。"),
    option("idle", "idle | 离开", "显示空闲。"),
    option("invisible", "invisible | 隐身", "对外显示离线。"),
  ],
  discordActivityType: [
    option(0, "0 | Playing", "玩某游戏。"),
    option(1, "1 | Streaming", "正在直播，要求 activityUrl。"),
    option(2, "2 | Listening", "正在收听。"),
    option(3, "3 | Watching", "正在观看。"),
    option(4, "4 | Custom", "自定义状态。"),
    option(5, "5 | Competing", "正在比赛。"),
  ],
  bindingPeerKind: [
    option("direct", "direct | 私聊/直接会话", "绑定到某个直接对话。"),
    option("group", "group | 群聊", "绑定到某个群。"),
    option("channel", "channel | 频道/房间", "绑定到某个频道。"),
    option("dm", "dm | 旧兼容值", "历史兼容值，建议新配置改为 direct。"),
  ],
};

export const DOC_LINKS = {
  gateway: "https://docs.openclaw.ai/zh-CN/gateway/configuration",
  controlUi: "https://docs.openclaw.ai/web/control-ui",
  feishu: "https://docs.openclaw.ai/channels/feishu",
  telegram: "https://docs.openclaw.ai/channels/telegram",
  discord: "https://docs.openclaw.ai/channels/discord",
  multiAgent: "https://docs.openclaw.ai/zh-CN/concepts/multi-agent",
};

export const ROOT_JSON_SECTIONS = [
  { key: "meta", label: "meta" },
  { key: "wizard", label: "wizard" },
  { key: "auth", label: "auth" },
  { key: "models", label: "models" },
  { key: "tools", label: "tools" },
  { key: "session", label: "session" },
  { key: "skills", label: "skills" },
  { key: "plugins", label: "plugins" },
  { key: "browser", label: "browser" },
  { key: "web", label: "web" },
  { key: "acp", label: "acp" },
  { key: "memory", label: "memory" },
  { key: "approvals", label: "approvals" },
  { key: "cron", label: "cron" },
  { key: "hooks", label: "hooks" },
  { key: "discovery", label: "discovery" },
  { key: "canvasHost", label: "canvasHost" },
  { key: "talk", label: "talk" },
  { key: "logging", label: "logging" },
  { key: "diagnostics", label: "diagnostics" },
  { key: "update", label: "update" },
  { key: "ui", label: "ui" },
  { key: "audio", label: "audio" },
  { key: "broadcast", label: "broadcast" },
  { key: "media", label: "media" },
];

export const FIELD_DOCS = {
  "studioMeta.feishuGroupNames.*": {
    description: "配置台自己的飞书群中文备注，不属于 OpenClaw 运行时 schema。",
    impact: "只影响页面可读性，不影响机器人运行逻辑。",
  },
  "gateway.port": {
    description: "Gateway 的核心监听端口。Dashboard、Control UI、脚本和本地客户端通常都依赖它。",
    impact: "改了以后，已有连接地址和反向代理目标端口都要同步改。",
  },
  "gateway.mode": {
    description: "决定当前配置是本机直接承载 Gateway，还是连接到远程 Gateway。",
    impact: "local 和 remote 的运维方式完全不同，别在生产中随手切。",
    enumKey: "gatewayMode",
  },
  "gateway.bind": {
    description: "决定监听在哪个网卡/地址上。",
    impact: "从 loopback 改到 lan/tailnet 会扩大暴露面。",
    enumKey: "gatewayBind",
  },
  "gateway.customBindHost": {
    description: "只有 bind=custom 时才需要，用于明确指定监听地址。",
    impact: "错误地址会导致 Gateway 起不来或外部无法访问。",
  },
  "gateway.auth.mode": {
    description: "Gateway WebSocket/HTTP 的鉴权模式。",
    impact: "改成 none 风险很高；通常推荐 token。",
    enumKey: "gatewayAuthMode",
  },
  "gateway.auth.token": {
    description: "token 鉴权模式下的共享密钥。",
    impact: "改完后，所有客户端和脚本都要更新 token。",
  },
  "gateway.auth.password": {
    description: "password 模式下使用的共享密码。",
    impact: "适合人类登录，不适合大量脚本硬编码。",
  },
  "gateway.controlUi.enabled": {
    description: "是否启用官方 Control UI 静态前端入口。",
    impact: "关掉后官方 dashboard/control 页面通常打不开。",
  },
  "gateway.controlUi.basePath": {
    description: "Control UI 的挂载路径。",
    impact: "如果前面有反代或子路径部署，这里必须匹配。",
  },
  "gateway.reload.mode": {
    description: "配置文件变化时，Gateway 怎样应用新配置。",
    impact: "配置台最好配 hot 或 hybrid，不然改了也不会及时生效。",
    enumKey: "gatewayReloadMode",
  },
  "gateway.tailscale.mode": {
    description: "是否通过 Tailscale 暴露 Gateway。",
    impact: "funnel 会走公网，安全要求更高。",
    enumKey: "tailscaleMode",
  },
  "messages.ackReactionScope": {
    description: "机器人在什么范围内对入站消息打 ack 反应。",
    impact: "更大的范围代表更明显的存在感，也更容易打扰。",
    enumKey: "ackReactionScope",
  },
  "commands.native": {
    description: "全局原生命令开关。",
    impact: "关掉后，各平台 slash/native command 可能不再注册或响应。",
    enumKey: "nativeCommand",
  },
  "commands.nativeSkills": {
    description: "技能类原生命令开关。",
    impact: "关掉后，技能快捷命令通常不会出现在平台原生命令列表里。",
    enumKey: "nativeCommand",
  },
  "commands.restart": {
    description: "是否允许通过命令触发重启。",
    impact: "生产环境如果有多人能触发，建议谨慎开放。",
  },
  "commands.ownerDisplay": {
    description: "owner ID 在系统提示词中的显示方式。",
    impact: "hash 更隐私，但排查问题没 raw 直观。",
    enumKey: "ownerDisplay",
  },
  "agents.defaults.model.primary": {
    description: "默认主模型。没有单独指定模型的 agent 会继承它。",
    impact: "是全局最核心的默认行为开关之一，切换模型会明显影响效果、成本和工具风格。",
  },
  "agents.defaults.model.fallbacks": {
    description: "主模型不可用时的备用模型链。",
    impact: "备用模型能力差异大时，用户体验会波动。",
  },
  "agents.defaults.workspace": {
    description: "默认 agent 工作目录根。",
    impact: "很多执行型 agent 会在这里找仓库和文件。",
  },
  "agents.defaults.compaction.mode": {
    description: "长会话上下文压缩策略。",
    impact: "更激进的压缩可能少花 token，但更容易忘上下文。",
    enumKey: "compactionMode",
  },
  "agents.defaults.timeFormat": {
    description: "默认时间显示格式。",
    impact: "主要影响 agent 对时间文本的表达。",
    enumKey: "timeFormat",
  },
  "agents.defaults.maxConcurrent": {
    description: "主 agent 默认最大并发数。",
    impact: "太高会更吃资源；太低会排队更久。",
  },
  "agents.defaults.subagents.maxConcurrent": {
    description: "子 agent 默认最大并发数。",
    impact: "影响多 agent 编排时的吞吐和资源占用。",
  },
  "agents.list.*.id": {
    description: "单个 agent 的稳定唯一 ID。",
    impact: "不要轻易改。bindings、会话、审批和自动化都可能依赖它。",
  },
  "agents.list.*.default": {
    description: "是否把这个 agent 设为默认 agent。",
    impact: "没有明确路由时，很多入口会落到默认 agent 上。",
  },
  "agents.list.*.workspace": {
    description: "这个 agent 的专属工作目录。",
    impact: "直接影响它能看到和修改哪些文件。",
  },
  "agents.list.*.model.primary": {
    description: "覆盖这个 agent 的主模型。",
    impact: "会覆盖 agents.defaults.model。",
  },
  "agents.list.*.identity.name": {
    description: "agent 的对外名字。",
    impact: "影响群聊/多 agent 场景的辨识度。",
  },
  "agents.list.*.identity.emoji": {
    description: "agent 的视觉标识。",
    impact: "纯表现层，但多 agent 时很有用。",
  },
  "agents.list.*.subagents.allowAgents": {
    description: "这个 agent 允许调用的子 agent 白名单。",
    impact: "决定多 agent 编排拓扑。",
  },
  "bindings.*.agentId": {
    description: "命中此路由规则后，流量固定发给哪个 agent。",
    impact: "配错会把整个群/频道错误地路由到别的 agent。",
  },
  "bindings.*.match.channel": {
    description: "此 binding 作用在哪个 channel/provider 上。",
    impact: "必须与真实 channel key 完全一致。",
  },
  "bindings.*.match.accountId": {
    description: "多账号场景下只对某个账号生效。",
    impact: "不配时通常对该 channel 下所有账号都可能生效。",
  },
  "bindings.*.match.peer.kind": {
    description: "目标会话类型：私聊、群聊、频道等。",
    impact: "kind 错了就会完全匹配不上。",
    enumKey: "bindingPeerKind",
  },
  "bindings.*.match.peer.id": {
    description: "具体会话 ID，例如群 ID、频道 ID、用户 ID。",
    impact: "必须填精确 ID，填错不会报错但不会命中。",
  },
  "channels.feishu.enabled": {
    description: "是否启用飞书 channel。",
    impact: "关掉后飞书消息不会再进来。",
  },
  "channels.feishu.defaultAccount": {
    description: "多飞书账号场景下的默认账号 key。",
    impact: "很多没有显式 accountId 的动作会走它。",
  },
  "channels.feishu.appId": {
    description: "飞书应用 App ID。",
    impact: "是接入飞书的核心凭据，错了直接连不上。",
  },
  "channels.feishu.appSecret": {
    description: "飞书应用 App Secret。",
    impact: "凭据错误会导致鉴权失败。",
  },
  "channels.feishu.domain": {
    description: "飞书站点域名类型。",
    impact: "中国站、国际版或私有域名必须对应实际租户。",
    enumKey: "feishuDomain",
  },
  "channels.feishu.connectionMode": {
    description: "飞书事件接收模式。",
    impact: "webhook 需要额外处理公网/反代与 verificationToken。",
    enumKey: "feishuConnectionMode",
  },
  "channels.feishu.dmPolicy": {
    description: "飞书私聊触发策略。",
    impact: "从 pairing 改成 open 会显著放大可触达范围。",
    enumKey: "dmPolicy",
  },
  "channels.feishu.allowFrom": {
    description: "飞书私聊允许列表。",
    impact: "dmPolicy=allowlist 或 open 时尤其关键。",
  },
  "channels.feishu.groupPolicy": {
    description: "飞书群聊触发策略。",
    impact: "生产上通常推荐 allowlist。",
    enumKey: "groupPolicy",
  },
  "channels.feishu.groupAllowFrom": {
    description: "允许机器人工作的飞书群 ID 列表。",
    impact: "是群级白名单，优先用于限制哪些群能触发。",
  },
  "channels.feishu.groupSenderAllowFrom": {
    description: "允许在群里触发机器人的发言人白名单。",
    impact: "是更细的“群内用户白名单”。",
  },
  "channels.feishu.requireMention": {
    description: "群聊里是否要求必须 @ 机器人才能触发。",
    impact: "打开后更稳，关闭后更容易误触发。",
  },
  "channels.feishu.groupSessionScope": {
    description: "飞书群聊的会话隔离粒度。",
    impact: "越细越不串上下文，但会产生更多会话。",
    enumKey: "feishuGroupSessionScope",
  },
  "channels.feishu.topicSessionMode": {
    description: "是否按话题线程隔离上下文。",
    impact: "对大量话题型群聊很重要。",
    enumKey: "feishuTopicSessionMode",
  },
  "channels.feishu.replyInThread": {
    description: "回复是否进入飞书话题线程。",
    impact: "会直接改变群里的消息形态。",
    enumKey: "feishuReplyInThread",
  },
  "channels.feishu.renderMode": {
    description: "飞书回复渲染模式。",
    impact: "card 更结构化，raw 更朴素。",
    enumKey: "feishuRenderMode",
  },
  "channels.feishu.streaming": {
    description: "卡片回复是否启用流式更新。",
    impact: "打开后用户更快看到内容，但实现更复杂。",
  },
  "channels.feishu.tools.doc": {
    description: "是否启用飞书文档工具。",
    impact: "打开后 agent 可以读写飞书文档。",
  },
  "channels.feishu.tools.chat": {
    description: "是否启用飞书群聊/成员查询工具。",
    impact: "对群聊自动化很有帮助。",
  },
  "channels.feishu.tools.perm": {
    description: "是否启用权限管理工具。",
    impact: "较敏感，打开前最好确认边界。",
  },
  "channels.feishu.dynamicAgentCreation.enabled": {
    description: "是否对每个飞书私聊用户动态创建独立 agent。",
    impact: "适合一人一 agent，但会快速增长 agents/bindings 数量。",
  },
  "channels.feishu.dynamicAgentCreation.maxAgents": {
    description: "动态创建 agent 的上限。",
    impact: "防止无上限扩张。",
  },
  "channels.feishu.groups.*.enabled": {
    description: "这个飞书群的单独启用开关。",
    impact: "比全局 groupPolicy 更细。",
  },
  "channels.feishu.groups.*.requireMention": {
    description: "这个群是否必须 @ 才触发。",
    impact: "会覆盖全局 requireMention 的直觉效果。",
  },
  "channels.feishu.groups.*.allowFrom": {
    description: "这个群内额外允许的成员 ID 列表。",
    impact: "适合只给某几个群成员开权限。",
  },
  "channels.feishu.groups.*.skills": {
    description: "只在这个群开放的技能白名单。",
    impact: "有助于把群变成专用业务工作台。",
  },
  "channels.feishu.groups.*.systemPrompt": {
    description: "只对这个群生效的 system prompt。",
    impact: "会改变该群的角色设定、输出语气和行为边界。",
  },
  "channels.feishu.groups.*.groupSessionScope": {
    description: "这个群自己的会话隔离粒度。",
    impact: "可以覆盖全局飞书群会话策略。",
    enumKey: "feishuGroupSessionScope",
  },
  "channels.telegram.botToken": {
    description: "Telegram Bot Token。",
    impact: "错了就无法登录 Telegram Bot API。",
  },
  "channels.telegram.dmPolicy": {
    description: "Telegram 私聊触发策略。",
    impact: "open 风险最高，pairing 最稳妥。",
    enumKey: "dmPolicy",
  },
  "channels.telegram.groupPolicy": {
    description: "Telegram 群聊触发策略。",
    impact: "allowlist 更适合生产。",
    enumKey: "groupPolicy",
  },
  "channels.telegram.replyToMode": {
    description: "Telegram 回复是否引用原消息。",
    impact: "all 会让回复链更清晰，但消息体更重。",
    enumKey: "replyToMode",
  },
  "channels.telegram.streaming": {
    description: "Telegram 预览流式模式。",
    impact: "越强的流式感知越好，但更新也更频繁。",
    enumKey: "previewStreaming",
  },
  "channels.telegram.chunkMode": {
    description: "Telegram 长文本拆分策略。",
    impact: "newline 更适合阅读，length 更适合卡限制。",
    enumKey: "chunkMode",
  },
  "channels.telegram.reactionNotifications": {
    description: "Telegram 反应通知策略。",
    impact: "越开放越吵。",
    enumKey: "reactionNotifications",
  },
  "channels.telegram.reactionLevel": {
    description: "Telegram 反应反馈强度。",
    impact: "extensive 更显眼。",
    enumKey: "telegramReactionLevel",
  },
  "channels.telegram.capabilities.inlineButtons": {
    description: "在哪些 Telegram 场景里允许 inline buttons。",
    impact: "会直接影响交互方式。",
    enumKey: "telegramInlineButtonsScope",
  },
  "channels.telegram.network.dnsResultOrder": {
    description: "DNS 结果使用顺序。",
    impact: "网络兼容性问题时常用来调优。",
    enumKey: "telegramDnsResultOrder",
  },
  "channels.telegram.webhookUrl": {
    description: "Telegram 外网 webhook 地址。",
    impact: "配置它时通常也必须配 webhookSecret。",
  },
  "channels.telegram.groups.*.groupPolicy": {
    description: "单个 Telegram 群自己的触发策略。",
    impact: "可细化到群级别。",
    enumKey: "groupPolicy",
  },
  "channels.telegram.groups.*.systemPrompt": {
    description: "单群 system prompt。",
    impact: "会改这个群的专属人格和行为。",
  },
  "channels.discord.token": {
    description: "Discord Bot Token。",
    impact: "是 Discord 接入的核心凭据。",
  },
  "channels.discord.dmPolicy": {
    description: "Discord 私聊策略。",
    impact: "open 时更容易被任何用户触达。",
    enumKey: "dmPolicy",
  },
  "channels.discord.groupPolicy": {
    description: "Discord guild/channel 触发策略。",
    impact: "很多生产环境都用 allowlist + guilds.<id>.channels。",
    enumKey: "groupPolicy",
  },
  "channels.discord.replyToMode": {
    description: "Discord 回复引用策略。",
    impact: "影响消息是否看起来像 thread/reply 链。",
    enumKey: "replyToMode",
  },
  "channels.discord.streaming": {
    description: "Discord 预览流式模式。",
    impact: "越强的流式模式，消息更新越频繁。",
    enumKey: "previewStreaming",
  },
  "channels.discord.ackReactionScope": {
    description: "Discord 的 ack reaction 范围。",
    impact: "和全局 messages.ackReactionScope 一起决定表现。",
    enumKey: "ackReactionScope",
  },
  "channels.discord.status": {
    description: "Discord presence 状态。",
    impact: "是纯外显状态，但能影响用户感知。",
    enumKey: "discordStatus",
  },
  "channels.discord.activityType": {
    description: "Discord presence 活动类型。",
    impact: "activityType=1 时必须同时配置 activityUrl。",
    enumKey: "discordActivityType",
  },
  "channels.discord.threadBindings.enabled": {
    description: "是否启用 Discord 线程绑定功能。",
    impact: "会影响 /focus、thread-bound 会话和子 agent 线程化能力。",
  },
  "channels.discord.intents.presence": {
    description: "是否打开 Discord Presence privileged intent。",
    impact: "还需要开发者后台同步勾选。",
  },
  "channels.discord.intents.guildMembers": {
    description: "是否打开 Discord Guild Members privileged intent。",
    impact: "同样需要开发者后台同步勾选。",
  },
  "channels.discord.voice.enabled": {
    description: "是否启用 Discord 语音能力。",
    impact: "打开后会额外涉及语音连接、tts 和音频依赖。",
  },
  "channels.discord.pluralkit.enabled": {
    description: "是否识别 PluralKit 代理消息。",
    impact: "适合特定社区，不需要就别开。",
  },
  "channels.discord.ui.components.accentColor": {
    description: "Discord 组件 UI 强调色。",
    impact: "纯 UI 表现，但能强化品牌或机器人辨识度。",
  },
  "channels.discord.guilds.*.slug": {
    description: "给 guild 起一个人类可读别名。",
    impact: "纯辅助识别，不影响 ID 匹配本身。",
  },
  "channels.discord.guilds.*.requireMention": {
    description: "这个 guild 是否默认必须 @ 才触发。",
    impact: "用于压制误触发。",
  },
  "channels.discord.guilds.*.reactionNotifications": {
    description: "单 guild 的反应通知策略。",
    impact: "能覆盖更细粒度的群组体验。",
    enumKey: "discordReactionNotifications",
  },
  "channels.discord.guilds.*.channels.*.allow": {
    description: "这个 channel 是否允许触发机器人。",
    impact: "是最直接的频道级开关。",
  },
  "channels.discord.guilds.*.channels.*.requireMention": {
    description: "这个 channel 是否要求必须 @ 机器人。",
    impact: "能防止频道里被普通闲聊反复打扰。",
  },
  "channels.discord.guilds.*.channels.*.systemPrompt": {
    description: "这个 Discord channel 的专属 system prompt。",
    impact: "适合把某个频道做成专用助手。",
  },
  "channels.discord.guilds.*.channels.*.autoThread": {
    description: "是否在这个频道自动开线程。",
    impact: "会直接改变频道里的回复组织方式。",
  },
};

export function buildStudioSchema(config = {}) {
  const providers = Object.keys(config.models?.providers ?? {});
  const modelOptions = [];
  for (const [providerId, provider] of Object.entries(config.models?.providers ?? {})) {
    for (const model of provider?.models ?? []) {
      if (!model?.id) {
        continue;
      }
      modelOptions.push({
        value: `${providerId}/${model.id}`,
        label: `${providerId}/${model.id}`,
      });
    }
  }

  const agentOptions = (config.agents?.list ?? []).map((agent) => ({
    value: agent.id,
    label: agent.id,
  }));

  const channelOptions = [
    ...new Set([
      "feishu",
      "telegram",
      "discord",
      ...Object.keys(config.channels ?? {}),
      ...((config.bindings ?? []).map((binding) => binding?.match?.channel).filter(Boolean)),
    ]),
  ].map((value) => ({ value, label: value }));

  return {
    enums: ENUMS,
    docs: DOC_LINKS,
    rootJsonSections: ROOT_JSON_SECTIONS,
    fieldDocs: FIELD_DOCS,
    dynamic: {
      providers,
      modelOptions,
      agentOptions,
      channelOptions,
    },
  };
}
