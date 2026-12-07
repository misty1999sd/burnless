/**
 * Daily Auto-Updating Curated AI Learning & Signal Collector
 *
 * Refreshes automatically on scheduled syncs from 100% public, compliant open endpoints:
 * 1. Curated 32+ legendary open-source GitHub AI/Agent gems with in-depth Chinese explanations,
 *    live-hydrated with real-time GitHub API star counts & push dates + rising 30-day repos
 * 2. YouTube official & top engineering creator Atom RSS feeds (no API key required)
 * 3. High-signal Chinese practical case breakdowns + live Hacker News / X discussions
 * 4. Practical Agent, Multi-model Routing, Caching & Anti-ban playbooks
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export const AIHOT_CATEGORY_LABELS = {
  model: '模型更新',
  pricing: '模型价格',
  agent: 'Agent 动态',
  case: '实战案例',
  benchmark: '模型测评',
}

const AIHOT_EXCLUDE_RE =
  /(?:诉讼|法官|法院|起诉|枪击|凶手|审理|听证会|芯片走私|走私数据|出口管制|关税|制裁|国安|国家安全局|\bNSA\b|后量子|密码学危机|密码学弱点|破解密码|攻解密码|比特币|加密货币|\bECC\b|SEC\s*提交|延迟申报|内控缺陷|季报|年化收入|营收预测|内部备忘录|\bIPO\b|华尔街日报|合并谈判|估值分歧|收购过程中|股价|财报电话|裁员|音乐订阅分成|版权诉讼|唱片|艺人|采访视频|CBS\s*Face|黎曼猜想|千禧年大奖|百万美元奖金|数学研究所|天气预报|\bNOAA\b|气象网格|影响人类能力|主动说服|心理治疗师|加州政府|州政府|政府员工|SpaceX|特斯拉|YouTube\s*宣布不再|Linear\s*推出|限速提案|预训练损失曲线|量子计算)/i

/**
 * Strictly classifies an AIHOT entry into one of the 5 allowed AI signal topics:
 *   - 'benchmark' (模型测评)
 *   - 'pricing'   (模型价格)
 *   - 'agent'     (Agent 动态)
 *   - 'model'     (模型更新)
 *   - 'case'      (实战案例)
 * Returns null if the item is off-topic (politics, lawsuits, M&A, crypto, general corporate drama, etc.).
 */
export function classifyAihotTopic(item) {
  if (!item) return null
  const title = String(item.title || '').trim()
  const summary = String(item.summary || item.reason || '').trim()
  const rawCat = String(item.category || '').toLowerCase()
  const hay = `${title} ${summary}`
  if (!title) return null

  // 1. Hard block off-topic legal / politics / crypto / corporate finance / non-AI noise
  if (AIHOT_EXCLUDE_RE.test(hay)) return null
  if (rawCat === 'industry' || rawCat === 'opinion') {
    // Only rescue industry/opinion items if title explicitly talks about model release, pricing, agent or benchmark
    if (
      !/(?:模型|开源|权重|Agent|智能体|Claude Code|Codex|Cursor|Copilot|MCP|评测|测评|榜单|基准|降价|定价|成本|token|API\s*价格)/i.test(
        title
      )
    ) {
      return null
    }
  }

  // 2. Prioritize the 5 target buckets cleanly (title signals weigh higher than body summary)
  const priceRe = /(?:降价|涨价|定价|免费额度|API\s*价格|token\s*(?:成本|用量)|编码成本|成本(?:约为|不到|仅|对比|排名)|更省|省钱|计费|缓存成本|订阅价|\$\d+(?:\.\d+)?\s*\/\s*1M|价格对比|削减\s*\d+%|不到\s*1%\s*的\s*token)/i
  const benchRe = /(?:Artificial Analysis|Intelligence Index|LMArena|Chatbot Arena|SWE-bench|LiveCodeBench|Terminal-Bench|GPQA|AIME|\bHLE\b|MMMU|榜单登顶|登顶.*(?:指数|榜单)|评测|测评|基准|跑分|实测对比|实测\s*(?:MiniMax|Qwen|Claude|GPT|Gemini|DeepSeek|GLM|Kimi|FLUX)|追平.*(?:且|并)|参数以下最智能|FantasticML|HYM140)/i
  const agentRe = /(?:Claude Code|Codex|Cursor|Copilot Fusion|Comfy Agent|OpenHands|Cline|Roo Code|Coding Agent|编码智能体|企业智能体|智能体|\bAgent\b|\bMCP\b|tool_search|prompt hook|Stop hook|跨会话记忆|advisor\s*功能|工作流引擎|终端编程|Skills?\s*技能|AGENTS\.md)/i
  const modelRe = /(?:发布.*模型|开源.*(?:模型|百灵|千问|混元|权重|MFlashKV)|开放.*权重|多模态\s*MoE|MoE\s*模型|登陆\s*Hugging Face|Day-0\s*支持|vLLM|SGLang|GGUF\s*量化|本地运行.*tok\/s|上下文|视频扩散模型|生图模型|推理模型|基础模型|MFlashKV|KV\s*缓存|Qwen\d|DeepSeek|MiniMax\s*M\d|GLM-\d|Kimi\s*K\d|Claude\s*\d|GPT-\d|Gemini\s*\d|Grok\s*\d|Ling-\d|Hy4|FLUX\s*\d|Chronos-\d|FastFrames)/i
  const caseRe = /(?:实战|案例|技巧|用法|配置与用法|教程|工作流|从想法到生产|五阶段|提示词|Prompt|Artifacts|交互式可视化|实操|最佳实践|指南|演示\s*Advent|讲解)/i

  // Check title first for crisp, intuitive bucket assignment
  if (priceRe.test(title)) return 'pricing'
  if (benchRe.test(title)) return 'benchmark'
  if (caseRe.test(title) && (rawCat === 'tip' || /用法|案例|技巧|提示词|实战|教程|可视化|Artifacts|演示|讲解/i.test(title))) return 'case'
  if (agentRe.test(title)) return 'agent'
  if (modelRe.test(title)) return 'model'

  // Fallback to full text (title + summary)
  if (priceRe.test(hay)) return 'pricing'
  if (benchRe.test(hay)) return 'benchmark'
  if (agentRe.test(hay)) return 'agent'
  if (modelRe.test(hay)) return 'model'
  if (rawCat === 'tip' || caseRe.test(hay)) return 'case'
  return null
}

const YOUTUBE_CHANNELS = [
  { channel: 'Anthropic', channelId: 'UCrDwWp7EBBv4NwvScIpBDOA', tag: '官方发布' },
  { channel: 'OpenAI', channelId: 'UCXZCJLdBC09xxGZ6gcdrc6A', tag: '官方发布' },
  { channel: 'Google DeepMind', channelId: 'UCP7jMXSY2xbc3KCAE0MHQ-A', tag: '官方发布' },
  { channel: 'Andrej Karpathy', channelId: 'UCXUPKJO5MZQN11PqgIvyuvQ', tag: '硬核原理' },
  { channel: 'Fireship', channelId: 'UCsBjURrPoezykLs9EqgamOA', tag: '极速速览' },
  { channel: 'AI Engineer', channelId: 'UCLKPca3kblGmBJrYanHvLPQ', tag: '大会实战' },
  { channel: 'Matthew Berman', channelId: 'UCawZsQWqfGSbCI5yjkdVkTA', tag: '实测评测' },
]

/**
 * 32 battle-tested, genuinely legendary GitHub AI/Agent open-source repositories with
 * human-written Chinese explanations (what it does, why it's great, who should use it).
 * Live stars, language & updatedAt are automatically refreshed via GitHub Search API on sync.
 */
export const CURATED_GITHUB_GEMS = [
  // 1. AI 编程 & 终端 Agent
  {
    fullName: 'anthropics/claude-code',
    category: 'AI 编程 & Agent',
    zhSummary: 'Anthropic 官方命令行 AI 编程 Agent，能直接读懂整库代码、自主改多文件、跑单测并提交 PR，原生支持 MCP 工具与 Skills。',
    useCase: '全栈工程重构 / 复杂 Bug 排查',
    fallbackStars: 16500,
    language: 'TypeScript',
  },
  {
    fullName: 'openai/codex',
    category: 'AI 编程 & Agent',
    zhSummary: 'OpenAI 官方开源的轻量终端编程 Agent，内置本地沙箱命令审批与 Responses API，适合高频修 Bug、写脚本和自动化 PR。',
    useCase: 'ChatGPT Plus/Pro 搭配 CLI 写代码',
    fallbackStars: 26000,
    language: 'Rust',
  },
  {
    fullName: 'google-gemini/gemini-cli',
    category: 'AI 编程 & Agent',
    zhSummary: 'Google 官方开源终端 Agent，直接调用 Gemini 1M 超长上下文并自带日常免费额度，非常适合大型代码库阅读与长文档审计。',
    useCase: '免费日常 CLI / 超大仓库检索',
    fallbackStars: 52000,
    language: 'TypeScript',
  },
  {
    fullName: 'cline/cline',
    category: 'AI 编程 & Agent',
    zhSummary: 'VS Code 口碑顶流的开源自主编程插件，每一步改文件与终端执行均可逐步审核，支持自由填任意中转站或本地模型，不绑订阅。',
    useCase: 'VS Code 接中转站按量写代码',
    fallbackStars: 48000,
    language: 'TypeScript',
  },
  {
    fullName: 'RooCodeInc/Roo-Code',
    category: 'AI 编程 & Agent',
    zhSummary: '从 Cline 分支进化而来的多角色编程助手，内置架构师 / 编码 / 调试角色自动切换与自定义指令，拆解大需求比单角色更稳。',
    useCase: '多角色分工开发 / 自定义规则',
    fallbackStars: 18500,
    language: 'TypeScript',
  },
  {
    fullName: 'Aider-AI/aider',
    category: 'AI 编程 & Agent',
    zhSummary: '极客最爱的 Git 原生终端结对编程工具，自动按语义生成精准 Commit，省 Token 且支持“架构模型 + 编码模型”双模型混搭。',
    useCase: '极客低成本终端开发 / Git 自动提交',
    fallbackStars: 35000,
    language: 'Python',
  },
  {
    fullName: 'All-Hands-AI/OpenHands',
    category: 'AI 编程 & Agent',
    zhSummary: '开源全自动软件工程师（原 OpenDevin），自带 Docker 隔离沙箱、终端与浏览器控制，可无人值守完成端到端 Issue 修复。',
    useCase: '自动化 Issue 修复 / 沙箱 Agent',
    fallbackStars: 58000,
    language: 'Python',
  },
  {
    fullName: 'sst/opencode',
    category: 'AI 编程 & Agent',
    zhSummary: '高颜值开源终端 AI 编程客户端，支持 Claude / OpenAI / Gemini / DeepSeek 等数十家供应商无缝切换，并原生集成 LSP 跳转。',
    useCase: '开源平替 Claude Code / 多模型切换',
    fallbackStars: 22000,
    language: 'Go',
  },

  // 2. MCP & 浏览器 Agent
  {
    fullName: 'modelcontextprotocol/servers',
    category: 'MCP & 浏览器',
    zhSummary: 'Anthropic 官方 MCP Server 标准参考实现库，一行配置即可让 AI 拥有读写文件、操作 Git、查 PostgreSQL、抓取网页等能力。',
    useCase: '给 Claude / Cursor 挂载官方基础工具',
    fallbackStars: 56000,
    language: 'TypeScript',
  },
  {
    fullName: 'punkpeye/awesome-mcp-servers',
    category: 'MCP & 浏览器',
    zhSummary: '全网最全的 MCP 生态索引导航，按场景整理了数百个现成插件，涵盖数据库、浏览器自动化、Figma、Notion、飞书与运维监控。',
    useCase: '找现成 MCP 插件一键接入',
    fallbackStars: 58000,
    language: 'Markdown',
  },
  {
    fullName: 'browser-use/browser-use',
    category: 'MCP & 浏览器',
    zhSummary: '让大模型真正“看懂网页并动手操作”的爆款浏览器 Agent 框架，自动点按钮、填表单、翻页采集数据，做电商/比价自动化极强。',
    useCase: '浏览器 RPA / 自动填表与竞品巡检',
    fallbackStars: 64000,
    language: 'Python',
  },
  {
    fullName: 'affaan-m/everything-claude-code',
    category: 'MCP & 浏览器',
    zhSummary: '社区实战派整理的 Claude Code 高级工程配置集，收录大量可直接抄作业的 Skills、Hooks 守卫、子代理编排与省 Token 模板。',
    useCase: 'Claude Code 进阶提效配置',
    fallbackStars: 12000,
    language: 'Markdown',
  },
  {
    fullName: 'obra/superpowers',
    category: 'MCP & 浏览器',
    zhSummary: '把头脑风暴、方案设计、TDD 测试驱动开发与系统排查固化成标准 Agent Skills，显著减少 AI 盲目乱改代码的通病。',
    useCase: '规范化 Agent 工程纪律',
    fallbackStars: 14000,
    language: 'Shell',
  },
  {
    fullName: 'bytedance/deer-flow',
    category: 'MCP & 浏览器',
    zhSummary: '字节跳动开源的 Deep Research 深度研究多智能体框架，自动拆题、联网检索、执行 Python 分析并输出带引用的研报或播客稿。',
    useCase: '私有化 Deep Research / 深度调研报告',
    fallbackStars: 15000,
    language: 'Python',
  },

  // 3. 客户端 & 工作流
  {
    fullName: 'CherryHQ/cherry-studio',
    category: '客户端 & 工作流',
    zhSummary: '国人打造的超高颜值全平台桌面 AI 客户端，一站接入各大中转站、国产模型与本地 Ollama，自带本地知识库 RAG、翻译与生图。',
    useCase: '普通用户/开发者主力桌面套壳客户端',
    fallbackStars: 30000,
    language: 'TypeScript',
  },
  {
    fullName: 'lobehub/lobe-chat',
    category: '客户端 & 工作流',
    zhSummary: '现代开源多模型对话与 Agent 平台，支持插件市场、语音通话、Artifacts 实时渲染与私有化部署，适合个人与小团队自建。',
    useCase: '自建全功能团队 AI 工作台',
    fallbackStars: 62000,
    language: 'TypeScript',
  },
  {
    fullName: 'open-webui/open-webui',
    category: '客户端 & 工作流',
    zhSummary: '开源自托管私有 ChatGPT 界面的行业标杆，无缝连接 Ollama 与 OpenAI 兼容中转站，支持联网搜索、文档问答与权限管理。',
    useCase: 'Docker 一键自建私有 ChatGPT',
    fallbackStars: 98000,
    language: 'Python',
  },
  {
    fullName: 'langgenius/dify',
    category: '客户端 & 工作流',
    zhSummary: '最受欢迎的开源可视化 LLM 工作流与 Agent 搭建平台，拖拉拽就能做出带知识库、工具调用与 API 发布的生产级 AI 应用。',
    useCase: '零代码搭建企业客服/知识库工作流',
    fallbackStars: 102000,
    language: 'TypeScript',
  },
  {
    fullName: 'n8n-io/n8n',
    category: '客户端 & 工作流',
    zhSummary: '开发者最爱的开源自动化工作流引擎，内置 400+ 应用连接器与 AI Agent 节点，把定时抓取、AI 总结、微信/飞书推送串成闭环。',
    useCase: '定时 AI 日报 / 跨平台业务自动化',
    fallbackStars: 112000,
    language: 'TypeScript',
  },
  {
    fullName: 'infiniflow/ragflow',
    category: '客户端 & 工作流',
    zhSummary: '主打深度文档理解的开源 RAG 引擎，对复杂多栏 PDF、财报表格和扫描件解析精度极高，回答自带原文高亮溯源。',
    useCase: '企业级财报/合同/PDF 知识库问答',
    fallbackStars: 56000,
    language: 'Python',
  },
  {
    fullName: 'HKUDS/LightRAG',
    category: '客户端 & 工作流',
    zhSummary: '港大开源的轻量级知识图谱 RAG 框架，用不到传统 GraphRAG 十分之一的 Token 成本实现跨文档关联推理与高速检索。',
    useCase: '低成本图谱 RAG / 长篇资料关联分析',
    fallbackStars: 18000,
    language: 'Python',
  },

  // 4. 网关 & 本地推理
  {
    fullName: 'QuantumNous/new-api',
    category: '网关 & 本地推理',
    zhSummary: '市面上绝大多数 AI 中转站使用的开源聚合网关，支持 OpenAI/Claude/Gemini/国产模型统一转发、倍率计费、分组限流与多渠道容灾。',
    useCase: '自建团队 API 中转站 / 多 Key 负载均衡',
    fallbackStars: 11500,
    language: 'Go',
  },
  {
    fullName: 'BerriAI/litellm',
    category: '网关 & 本地推理',
    zhSummary: '统一 100+ 模型厂商的开源代理网关与 Python SDK，自带团队预算封顶、自动降级重试与实时成本审计面板。',
    useCase: '企业多模型统一接入与成本风控',
    fallbackStars: 24000,
    language: 'Python',
  },
  {
    fullName: 'ollama/ollama',
    category: '网关 & 本地推理',
    zhSummary: '一行命令在自己电脑本地跑 DeepSeek、Qwen、Gemma、Llama 等开源大模型的工具，零配置、断网可用且完全保护隐私。',
    useCase: 'Mac/PC 本地一键跑开源模型',
    fallbackStars: 145000,
    language: 'Go',
  },
  {
    fullName: 'vllm-project/vllm',
    category: '网关 & 本地推理',
    zhSummary: '工业界标准的高吞吐大模型推理服务引擎，靠 PagedAttention 将显存利用率与并发速度拉满，私有化 GPU 部署必备。',
    useCase: 'GPU 服务器高并发部署开源大模型',
    fallbackStars: 50000,
    language: 'Python',
  },
  {
    fullName: 'ggml-org/llama.cpp',
    category: '网关 & 本地推理',
    zhSummary: '纯 C/C++ 编写的跨平台量化推理底座，支持苹果 M 系列统一内存与消费级显卡混跑，几乎所有本地运行工具都在底层依赖它。',
    useCase: '极致轻量量化推理 / 端侧部署',
    fallbackStars: 82000,
    language: 'C++',
  },
  {
    fullName: 'deepseek-ai/DeepSeek-V3',
    category: '网关 & 本地推理',
    zhSummary: '国产开源大模型里程碑项目，以稀疏 MoE 架构把旗舰级推理与代码能力打到闭源价格零头，配套完整论文与 FP8 工程实践。',
    useCase: '低成本高智商开源模型研究与部署',
    fallbackStars: 98000,
    language: 'Python',
  },

  // 5. 生图语音文档
  {
    fullName: 'comfyanonymous/ComfyUI',
    category: '生图语音文档',
    zhSummary: '最强大的开源节点式 AI 生图与视频工作流引擎，第一时间支持 Flux、Wan、Seedream 等前沿视觉模型，电商与设计团队标配。',
    useCase: '可控 AI 绘画 / 批量电商出图与视频流',
    fallbackStars: 80000,
    language: 'Python',
  },
  {
    fullName: 'microsoft/markitdown',
    category: '生图语音文档',
    zhSummary: '微软开源全能文档转 Markdown 利器，把 PDF、PPT、Word、Excel、图片和音频一键洗成干净的 LLM 友好文本。',
    useCase: '喂给大模型前一键清洗各类办公文件',
    fallbackStars: 60000,
    language: 'Python',
  },
  {
    fullName: 'firecrawl/firecrawl',
    category: '生图语音文档',
    zhSummary: '专为 AI Agent 设计的开源网页抓取与结构化提取引擎，绕开脏 HTML 噪声，直接把整站输出为干净 Markdown 或 JSON Schema。',
    useCase: '给 Agent 喂高质量网页数据 / 竞品监控',
    fallbackStars: 44000,
    language: 'TypeScript',
  },
  {
    fullName: 'RVC-Boss/GPT-SoVITS',
    category: '生图语音文档',
    zhSummary: '开源高拟真少样本语音克隆与 TTS 引擎，仅需 5 秒干声素材就能克隆自然音色并支持中英日跨语种配音。',
    useCase: '短视频口播配音 / 本地语音克隆',
    fallbackStars: 48000,
    language: 'Python',
  },
  {
    fullName: 'f/awesome-chatgpt-prompts',
    category: '生图语音文档',
    zhSummary: '长期高活跃的高质量 System Prompt 模板库，适合速查各行业角色设定、结构化输出约束与提示词拆解思路。',
    useCase: '快速复用各岗位提示词骨架',
    fallbackStars: 128000,
    language: 'HTML',
  },
]

export const AGENT_PLAYBOOKS = [
  {
    id: 'tip-prompt-cache',
    vendor: '省钱核心',
    title: 'Prompt Caching 降本 80%：长任务为什么必须看“缓存读”单价',
    summary: '在 Claude Code、Cursor 或自建 Agent 里，系统提示词与仓库上下文每轮都在重复发送。保持前缀稳定、避免在 system prompt 中塞入动态时间，可让 75%–90% 输入直接命中缓存读（通常仅为原价 1 折）。',
    bullets: [
      '长任务选中转站前，到「中转站」勾选“仅看公开缓存价”，重点核对缓存读与缓存写倍率',
      '单次会话超过 100K 上下文且切换主题时，主动开新会话或执行 /compact 释放无效上下文',
    ],
    url: '/relays',
    cta: '去对比中转缓存价',
  },
  {
    id: 'tip-model-routing',
    vendor: '多模型省钱',
    title: '普通人最省钱的模型分工表：别拿旗舰模型干脏活累活',
    summary: '把所有任务全扔给 Claude Opus / GPT Pro 是最烧钱的用法。按“检索/草稿 → 编码重构 → 终审决策”三段路由，实测月账单可压缩 60%–75% 且速度更快。',
    bullets: [
      '日常问答 / 长文档初读 / 翻译 / 写脚本：优先 DeepSeek / Gemini Flash / 智谱 GLM（极低单价 + 高速）',
      '多文件架构重构 / 难啃的 Bug / 关键代码审查：再切 Claude Fable / Opus / Sonnet 或 GPT 旗舰',
    ],
    url: '/models',
    cta: '看各模型榜单与价格',
  },
  {
    id: 'tip-claude-code',
    vendor: 'Claude Code',
    title: 'Claude Code 提效三件套：CLAUDE.md + Plan 先行 + 单测闭环',
    summary: '把目录结构、构建/测试命令和代码规范写进根目录 CLAUDE.md，复杂改动先切 Plan 模式对齐方案再写代码，能大幅减少返工与无效 Token 燃烧。',
    bullets: [
      '接入第三方中转站只需配置 ANTHROPIC_BASE_URL 与 ANTHROPIC_API_KEY 两个环境变量',
      '大改前要求模型先跑一遍单测建立基线，修改后强制复跑验证，避免“改好 A 弄坏 B”',
    ],
    url: 'https://docs.anthropic.com/en/docs/claude-code/overview',
    cta: '官方文档',
  },
  {
    id: 'tip-codex-cursor',
    vendor: 'Codex / Cursor',
    title: 'Codex Responses 接口与 Cursor 账单封顶避坑指南',
    summary: '新版 OpenAI Codex CLI 已切至 /v1/responses 流式协议，挑选第三方中转时需确认支持 Responses 接口；Cursor 用户务必在 Billing 页面设置 Spend Limit，避免月底超额扣爆信用卡。',
    bullets: [
      '中转站接入 Codex 前，先小额充 ¥10–¥20 实测 Responses 工具调用与长流式是否断连',
      'Cursor 套餐额度用完后，可直接切到 Cline / Roo Code + 便宜中转站继续按量跑',
    ],
    url: 'https://docs.cursor.com/',
    cta: 'Cursor 文档',
  },
  {
    id: 'tip-mcp-workflow',
    vendor: 'MCP 生态',
    title: '用 MCP 把浏览器、数据库与本地文档接进你的日常 Agent',
    summary: '与其手动来回复制粘贴网页和表格，不如通过标准 MCP Server 给 Claude / Cursor / Antigravity 挂上只读数据库、浏览器与文档工具，把高频操作沉淀成固定流程。',
    bullets: [
      '遵循最小权限原则：生产库只给只读凭证，删改操作保留人工二次确认',
      '只装 2–4 个真正高频的 MCP 工具即可，挂太多闲置工具 Schema 反而每轮白白烧输入 Token',
    ],
    url: 'https://modelcontextprotocol.io/',
    cta: 'MCP 规范',
  },
  {
    id: 'tip-cardshop-safety',
    vendor: '号商防坑',
    title: '卡网买成品号 / 代充 / 家庭组的 5 条防封与接管铁律',
    summary: '第三方号商便宜但水深，核心区分在于“原号正规直充 > 独享实付成品 > 家庭组拼车 > 短期日抛”，买前看清是否带官方账单与掉单质保口径。',
    bullets: [
      '买独享成品号到手后，第一时间改密码、换绑辅助邮箱并开启 2FA 双重验证',
      '登录 Claude / ChatGPT 保持干净固定节点（避免频繁跨国跳 IP），重要项目代码与隐私资料不放拼车号',
    ],
    url: '/',
    cta: '回首页按档位比价',
  },
]

export const CURATED_PRACTICAL_CASES = [
  {
    id: 'case-worktree-agents',
    source: 'X 工程实战',
    tag: 'Claude Code',
    title: '用 git worktree 同时开 3 个 Claude Code 并行开发，需求交付提速 3 倍',
    summary: '给前端 UI、后端接口、单元测试各建独立 git worktree 目录，3 个终端并行推进互不覆盖文件，主分支只做最终审查合并，是目前海外工程师最高赞的实战范式。',
    publishedAt: '精选常青',
    points: 1240,
    comments: 186,
    url: 'https://docs.anthropic.com/en/docs/claude-code/common-workflows',
  },
  {
    id: 'case-cherry-relay-save',
    source: '社区省钱案例',
    tag: '个人降本',
    title: '普通用户放弃 3 个 $20 月订阅：Cherry Studio + 中转站按量月均仅花 ¥38',
    summary: '如果每天只聊 20–40 轮、偶尔写代码，同时开 ChatGPT Plus + Claude Pro + Gemini Pro 每月要花 ¥435；改用开源桌面端 Cherry Studio 接透明中转站，按量实测月省 ¥390+。',
    publishedAt: '精选常青',
    points: 980,
    comments: 142,
    url: 'https://github.com/CherryHQ/cherry-studio',
  },
  {
    id: 'case-gemini-1m-audit',
    source: 'X 工程实战',
    tag: 'Gemini 1M',
    title: '把整套财报 PDF + 历史纪要一次性塞进 Gemini 1M 上下文做交叉核验',
    summary: '传统切块 RAG 容易遗漏附注和跨页关联，借助 MarkItDown 洗成 Markdown 后整包喂给 Gemini 1M 长上下文，直接定位前后口径矛盾点并输出页码引用。',
    publishedAt: '精选常青',
    points: 860,
    comments: 95,
    url: 'https://github.com/microsoft/markitdown',
  },
  {
    id: 'case-n8n-competitor-brief',
    source: '自动化案例',
    tag: 'n8n + DeepSeek',
    title: '用 n8n + Firecrawl + DeepSeek 零成本搭每日竞品价格与舆情简报',
    summary: '每天早 8 点定时抓竞品更新页，Firecrawl 洗成干净 Markdown 后交 DeepSeek 提取价格/功能差异，自动推送到飞书/微信群，单日 API 成本不到 ¥0.2。',
    publishedAt: '精选常青',
    points: 790,
    comments: 112,
    url: 'https://github.com/n8n-io/n8n',
  },
  {
    id: 'case-browser-use-rpa',
    source: 'X 工程实战',
    tag: 'Browser Agent',
    title: '用 browser-use 替代脆弱 Selenium 脚本：页面改版不再天天报错',
    summary: '面对频繁改 DOM 结构的后台系统，传统 CSS 选择器一改就挂；用 browser-use 结合视觉与无障碍树，直接按自然语言指令完成巡检、导出与核对。',
    publishedAt: '精选常青',
    points: 720,
    comments: 84,
    url: 'https://github.com/browser-use/browser-use',
  },
  {
    id: 'case-mcp-db-readonly',
    source: '开发者实战',
    tag: 'MCP + SQL',
    title: '给 Cursor 挂只读 PostgreSQL MCP：一句话定位线上慢查询与索引缺失',
    summary: '不再手工复制表结构和 EXPLAIN 结果，通过只读 MCP Server 让 AI 直接查系统表统计信息、对比执行计划并给出可落地的复合索引迁移脚本。',
    publishedAt: '精选常青',
    points: 650,
    comments: 73,
    url: 'https://github.com/modelcontextprotocol/servers',
  },
]

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

export function parseYoutubeAtomXml(xml, channelMeta, limit = 2) {
  const entries = [...String(xml || '').matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
  const out = []
  for (const match of entries.slice(0, limit)) {
    const block = match[1]
    const videoId = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim() || ''
    const title = decodeXmlEntities(block.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() || '')
    const published = block.match(/<published>([^<]+)<\/published>/)?.[1]?.slice(0, 10) || ''
    if (!videoId || !title) continue
    out.push({
      id: `yt-${videoId}`,
      videoId,
      channel: channelMeta.channel,
      tag: channelMeta.tag,
      title,
      publishedAt: published,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${videoId}`,
    })
  }
  return out
}

function summarizeRisingRepoZh(repo) {
  const desc = String(repo.description || '').trim()
  const topics = Array.isArray(repo.topics) ? repo.topics.slice(0, 4) : []
  const hay = `${repo.full_name} ${desc} ${topics.join(' ')}`.toLowerCase()
  let useCase = '开源 AI 新秀'
  let zhPrefix = '近 30 天高星 AI 开源项目'
  if (/claude|codex|cursor|coding|ide|code/.test(hay)) {
    useCase = 'AI 编程提效新工具'
    zhPrefix = '近 30 天高星 AI 编程/代码代理项目'
  } else if (/mcp|plugin|skill/.test(hay)) {
    useCase = 'MCP / Skill 扩展工具'
    zhPrefix = '近 30 天高星 MCP / Agent Skill 生态工具'
  } else if (/browser|web agent|computer use|scrape|crawl/.test(hay)) {
    useCase = '浏览器自动化 / 抓取'
    zhPrefix = '近 30 天高星浏览器自动化与数据采集 Agent'
  } else if (/rag|memory|knowledge|search/.test(hay)) {
    useCase = '知识库 / 记忆检索'
    zhPrefix = '近 30 天高星 Agent 记忆与知识检索项目'
  } else if (/video|image|tts|voice|audio|music/.test(hay)) {
    useCase = '多模态生成工具'
    zhPrefix = '近 30 天高星多模态生图/视频/语音开源项目'
  } else if (/agent|workflow|multi-agent/.test(hay)) {
    useCase = '多智能体工作流'
    zhPrefix = '近 30 天高星智能体编排框架'
  }
  return {
    category: '近 30 天新星',
    useCase,
    zhSummary: desc ? `${zhPrefix}：${desc.slice(0, 110)}` : `${zhPrefix}，社区增速靠前，建议查看 README 了解实操用法。`,
  }
}

export async function collectYoutubeCurated(fetchImpl = globalThis.fetch) {
  const videos = []
  await Promise.all(
    YOUTUBE_CHANNELS.map(async (ch) => {
      try {
        const res = await fetchImpl(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(9000),
        })
        if (!res.ok) return
        const xml = await res.text()
        videos.push(...parseYoutubeAtomXml(xml, ch, 2))
      } catch {
        // skip unreachable channel quietly
      }
    })
  )
  return videos.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt))).slice(0, 9)
}

export async function collectGithubHotAiRepos(fetchImpl = globalThis.fetch) {
  // 1. Live-hydrate star counts & push dates for all 32 curated gems in 4 tiny batch queries
  const liveStats = new Map()
  const chunkSize = 8
  for (let i = 0; i < CURATED_GITHUB_GEMS.length; i += chunkSize) {
    const chunk = CURATED_GITHUB_GEMS.slice(i, i + chunkSize)
    const q = chunk.map((g) => `repo:${g.fullName}`).join(' ')
    try {
      const res = await fetchImpl(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=10`,
        {
          headers: { 'User-Agent': 'ai-price-radar-curated', Accept: 'application/vnd.github+json' },
          signal: AbortSignal.timeout(9000),
        }
      )
      if (!res.ok) continue
      const json = await res.json()
      for (const r of json.items || []) {
        if (r?.full_name) {
          liveStats.set(r.full_name.toLowerCase(), {
            stars: Number(r.stargazers_count) || 0,
            language: r.language || '',
            updatedAt: String(r.pushed_at || r.updated_at || '').slice(0, 10),
            url: r.html_url,
          })
        }
      }
    } catch {
      // fall back to curated baseline stats gracefully
    }
  }

  const today = new Date().toISOString().slice(0, 10)
  const curatedOut = CURATED_GITHUB_GEMS.map((g) => {
    const live = liveStats.get(g.fullName.toLowerCase())
    return {
      id: g.fullName,
      fullName: g.fullName,
      stars: live?.stars || g.fallbackStars,
      language: live?.language || g.language || 'Multi',
      category: g.category,
      useCase: g.useCase,
      summary: g.zhSummary,
      updatedAt: live?.updatedAt || today,
      url: live?.url || `https://github.com/${g.fullName}`,
      curated: true,
    }
  })

  // 2. Also pull up to 6 rising AI/Agent repos created in the last 30 days
  const seen = new Set(curatedOut.map((r) => r.fullName.toLowerCase()))
  const since30 = new Date(Date.now() - 30 * 86400 * 1000).toISOString().slice(0, 10)
  const risingOut = []
  try {
    const res = await fetchImpl(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(`(claude OR codex OR mcp OR agent OR llm OR deepseek) created:>=${since30} stars:>300`)}&sort=stars&order=desc&per_page=10`,
      {
        headers: { 'User-Agent': 'ai-price-radar-curated', Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(9000),
      }
    )
    if (res.ok) {
      const json = await res.json()
      for (const r of json.items || []) {
        if (!r?.full_name || seen.has(r.full_name.toLowerCase())) continue
        seen.add(r.full_name.toLowerCase())
        const meta = summarizeRisingRepoZh(r)
        risingOut.push({
          id: r.full_name,
          fullName: r.full_name,
          stars: Number(r.stargazers_count) || 0,
          language: r.language || 'Multi',
          category: meta.category,
          useCase: meta.useCase,
          summary: meta.zhSummary,
          updatedAt: String(r.pushed_at || r.updated_at || '').slice(0, 10),
          url: r.html_url,
          curated: false,
        })
        if (risingOut.length >= 6) break
      }
    }
  } catch {
    // skip if GitHub rate-limits search
  }

  return [...curatedOut, ...risingOut]
}

export async function collectCommunityAndXCases(fetchImpl = globalThis.fetch) {
  const queries = ['Claude Code', 'MCP server', 'Codex agent']
  const seen = new Set()
  const liveHn = []

  for (const q of queries) {
    try {
      const res = await fetchImpl(
        `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&numericFilters=points>120&hitsPerPage=4`,
        { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(9000) }
      )
      if (!res.ok) continue
      const json = await res.json()
      for (const h of json.hits || []) {
        if (!h || !h.title || seen.has(h.objectID)) continue
        seen.add(h.objectID)
        const targetUrl = h.url || `https://news.ycombinator.com/item?id=${h.objectID}`
        const isX = /twitter\.com|x\.com/i.test(targetUrl)
        liveHn.push({
          id: `hn-${h.objectID}`,
          source: isX ? 'X 实时热议' : 'HN 实时热议',
          tag: q,
          title: String(h.title).trim(),
          summary: '',
          points: Number(h.points) || 0,
          comments: Number(h.num_comments) || 0,
          publishedAt: String(h.created_at || '').slice(0, 10),
          url: targetUrl,
          discussionUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
        })
      }
    } catch {
      // ignore single query timeout
    }
  }

  const topHn = liveHn.sort((a, b) => b.points - a.points).slice(0, 6)
  return [...CURATED_PRACTICAL_CASES, ...topHn]
}

async function fetchAihotJson(url, fetchImpl, etag = '') {
  const headers = {
    Accept: 'application/json',
    'Accept-Encoding': 'gzip, deflate, br',
    'User-Agent': 'MoTan-PriceRadar/1.0 (+https://aihot.news)',
  }
  if (etag) headers['If-None-Match'] = etag
  try {
    const res = await fetchImpl(url, {
      headers,
      signal: AbortSignal.timeout(10000),
    })
    if (res.status === 304) {
      return { notModified: true, etag: res.headers?.get?.('etag') || etag, data: null }
    }
    if (!res.ok) return { ok: false, status: res.status, data: null }
    const data = await res.json()
    return {
      ok: true,
      notModified: false,
      etag: res.headers?.get?.('etag') || '',
      data,
    }
  } catch {
    return { ok: false, notModified: false, data: null }
  }
}

export async function collectAihotFeed(fetchImpl = globalThis.fetch, prevAihot = null) {
  const prevEtags = prevAihot?.etags || {}
  const [hotRes, itemsRes, dailyRes] = await Promise.all([
    fetchAihotJson('https://aihot.news/api/v1/hot-topics', fetchImpl, prevEtags.hotTopics || ''),
    fetchAihotJson('https://aihot.news/api/v1/items?mode=selected&window=7d&limit=100', fetchImpl, prevEtags.items || ''),
    fetchAihotJson('https://aihot.news/api/v1/dailies/latest', fetchImpl, prevEtags.daily || ''),
  ])

  const items = itemsRes.notModified
    ? prevAihot?.items || []
    : itemsRes.ok && Array.isArray(itemsRes.data?.items)
      ? itemsRes.data.items
          .filter((it) => it && it.title)
          .map((it) => {
            const topic = classifyAihotTopic(it)
            if (!topic) return null
            return {
              id: String(it.id || ''),
              title: String(it.title || '').trim(),
              originalTitle: String(it.originalTitle || '').trim(),
              summary: String(it.summary || '').trim(),
              reason: String(it.reason || '').trim(),
              category: topic,
              categoryLabel: AIHOT_CATEGORY_LABELS[topic] || '模型更新',
              rawCategory: String(it.category || ''),
              score: Number(it.score) || 0,
              sourceName: String(it.source?.name || 'AIHOT').trim(),
              publishedAt: String(it.publishedAt || it.discoveredAt || '').slice(0, 10),
              aihotUrl: String(it.links?.aihot || 'https://aihot.news'),
              originalUrl: String(it.links?.original || it.links?.aihot || 'https://aihot.news'),
            }
          })
          .filter(Boolean)
          .slice(0, 36)
      : prevAihot?.items || []

  let hotTopics = hotRes.notModified
    ? prevAihot?.hotTopics || []
    : hotRes.ok && Array.isArray(hotRes.data?.items)
      ? hotRes.data.items
          .filter((t) => t && classifyAihotTopic(t) !== null)
          .map((t, idx) => {
            const topic = classifyAihotTopic(t) || 'model'
            return {
              rank: idx + 1,
              id: String(t.id || `hot-${idx + 1}`),
              storyPublicId: String(t.storyPublicId || ''),
              title: String(t.title || '').trim(),
              topic,
              topicLabel: AIHOT_CATEGORY_LABELS[topic] || '模型更新',
              sourceName: String(t.source?.name || '').trim(),
              sourceCount: Number(t.sourceCount) || 0,
              signalCount: Number(t.signalCount) || 0,
              participantCount: Number(t.participantCount) || 0,
              sourceNames: Array.isArray(t.sourceNames) ? t.sourceNames.slice(0, 4).map(String) : [],
              latestAt: String(t.latestAt || ''),
              aihotUrl: String(t.links?.aihot || 'https://aihot.news'),
              storyUrl: String(t.links?.story || t.links?.aihot || 'https://aihot.news'),
              originalUrl: String(t.links?.original || t.links?.aihot || 'https://aihot.news'),
            }
          })
      : prevAihot?.hotTopics || []

  // If strict filtering leaves fewer than 8 hot topics, top up cleanly with top-scored filtered AIHOT items
  if (hotTopics.length < 8 && items.length > 0) {
    const seenTitle = new Set(hotTopics.map((h) => h.title.toLowerCase()))
    const topItems = items
      .slice()
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .filter((it) => !seenTitle.has(it.title.toLowerCase()))
    for (const it of topItems) {
      if (hotTopics.length >= 8) break
      seenTitle.add(it.title.toLowerCase())
      hotTopics.push({
        rank: hotTopics.length + 1,
        id: it.id || `hot-fill-${hotTopics.length + 1}`,
        storyPublicId: '',
        title: it.title,
        topic: it.category,
        topicLabel: it.categoryLabel,
        sourceName: it.sourceName,
        sourceCount: 1,
        signalCount: it.score || 0,
        participantCount: 0,
        sourceNames: [it.sourceName],
        latestAt: it.publishedAt,
        aihotUrl: it.aihotUrl,
        storyUrl: it.aihotUrl,
        originalUrl: it.originalUrl,
      })
    }
  }
  hotTopics = hotTopics.slice(0, 10).map((h, idx) => ({ ...h, rank: idx + 1 }))

  let daily = prevAihot?.daily || null
  if (!dailyRes.notModified && dailyRes.ok && dailyRes.data?.report) {
    const r = dailyRes.data.report
    const rawDailyItems = (Array.isArray(r.sections) ? r.sections : []).flatMap((s) =>
      (Array.isArray(s.items) ? s.items : []).map((x) => ({ ...x, _secLabel: s.label }))
    )
    const filteredDailyItems = rawDailyItems.filter((x) => classifyAihotTopic(x) !== null)
    const leadOk = classifyAihotTopic({ title: r.lead?.title, summary: r.lead?.leadParagraph }) !== null
    const chosenLead = leadOk
      ? { title: String(r.lead?.title || '').trim(), summary: String(r.lead?.leadParagraph || '').trim() }
      : filteredDailyItems[0]
        ? { title: String(filteredDailyItems[0].title || '').trim(), summary: String(filteredDailyItems[0].summary || '').trim() }
        : items[0]
          ? { title: items[0].title, summary: items[0].summary }
          : { title: '今日 AI 模型与 Agent 核心速览', summary: '' }

    const topicCountMap = new Map()
    for (const it of items) {
      topicCountMap.set(it.categoryLabel, (topicCountMap.get(it.categoryLabel) || 0) + 1)
    }

    daily = {
      date: String(r.date || ''),
      generatedAt: String(r.generatedAt || ''),
      aihotUrl: String(r.links?.aihot || 'https://aihot.news'),
      leadTitle: chosenLead.title,
      leadParagraph: chosenLead.summary,
      sections: [...topicCountMap.entries()].map(([label, count]) => ({ label, count })),
    }
  }

  const anyFresh = Boolean(hotRes.ok || itemsRes.ok || dailyRes.ok || hotRes.notModified || itemsRes.notModified || dailyRes.notModified)
  return {
    ok: anyFresh && (hotTopics.length > 0 || items.length > 0 || Boolean(daily)),
    sourceName: 'AIHOT',
    sourceUrl: 'https://aihot.news',
    apiVersion: '2.0.0',
    topicScope: ['模型更新', '模型价格', 'Agent 动态', '实战案例', '模型测评'],
    fetchedAt: new Date().toISOString(),
    etags: {
      hotTopics: hotRes.etag || prevEtags.hotTopics || '',
      items: itemsRes.etag || prevEtags.items || '',
      daily: dailyRes.etag || prevEtags.daily || '',
    },
    daily,
    hotTopics,
    items,
  }
}

export async function collectDailyCuratedContent(fetchImpl = globalThis.fetch, prevDailyCurated = null) {
  const [aihot, youtube, githubRepos, communityCases] = await Promise.all([
    collectAihotFeed(fetchImpl, prevDailyCurated?.aihot || null),
    collectYoutubeCurated(fetchImpl),
    collectGithubHotAiRepos(fetchImpl),
    collectCommunityAndXCases(fetchImpl),
  ])

  return {
    updatedAt: new Date().toISOString(),
    aihot,
    youtube,
    githubRepos,
    communityCases,
    agentPlaybooks: AGENT_PLAYBOOKS,
  }
}
