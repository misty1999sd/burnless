import fs from 'node:fs'
import { getMeta } from './db.mjs'

function formatExactApiPrice(row) {
  if (!row) return '进入中转站导航查看实时价目'
  if (row.per_request_cny !== null && row.per_request_cny > 0) {
    return `实抓最低 ¥${row.per_request_cny}/${row.category === 'video' ? '次' : '张'}（${row.provider_name}）`
  }
  const inP = row.input_cny_1m
  const outP = row.output_cny_1m
  const cacheStr = row.cached_cny_1m ? ` · 缓存读 ¥${row.cached_cny_1m}` : ''
  return `输入 ¥${inP} / 输出 ¥${outP} /1M${cacheStr}（${row.provider_name}）`
}

function pickBenchLeader(rankings, dimId, fallback) {
  const valid = (rankings || []).filter((r) => !r.incomplete && r.dimensionScores && r.dimensionScores[dimId] !== undefined)
  if (!valid.length) return fallback
  const sorted = valid.slice().sort((a, b) => {
    const diff = (b.dimensionScores[dimId] || 0) - (a.dimensionScores[dimId] || 0)
    return diff !== 0 ? diff : (b.totalScore || 0) - (a.totalScore || 0)
  })
  return sorted[0]
}

function findCheapestRelayForKeyword(db, regexArr) {
  const rows = db
    .prepare(
      `SELECT rm.provider_id, rm.provider_name, rm.provider_kind, rm.model_id, rm.canonical_model,
              rm.input_cny_1m, rm.output_cny_1m, rm.cached_cny_1m, rm.blended_cny_1m, rm.per_request_cny, rm.category, rm.homepage,
              COALESCE(m.last_status, 'ok') AS provider_status
       FROM relay_models rm
       LEFT JOIN merchants m ON m.id = rm.provider_id
       WHERE (rm.blended_cny_1m > 0 OR rm.per_request_cny > 0)
       ORDER BY CASE WHEN rm.provider_kind = 'relay' AND COALESCE(m.last_status, 'ok') = 'ok' THEN 0
                     WHEN rm.provider_kind = 'official' THEN 1 ELSE 2 END ASC,
                COALESCE(rm.blended_cny_1m, rm.per_request_cny) ASC`
    )
    .all()

  for (const re of regexArr) {
    const hit = rows.find((r) => re.test(r.canonical_model) || re.test(r.model_id))
    if (hit) return hit
  }
  return null
}

function findCheapestCleanSub(db, tierKey) {
  return (
    db
      .prepare(
        `SELECT merchant_name, price_cny, delivery_label, risk_score, url
         FROM account_offers
         WHERE tier_key = ? AND is_clean_comparable = 1 AND in_stock = 1
           AND delivery_tier IN ('dedicated_topup', 'dedicated_account', 'cdk_code')
         ORDER BY price_cny ASC
         LIMIT 1`
      )
      .get(tierKey) || null
  )
}

export const OFFICIAL_SUB_LINKS = [
  {
    vendor: 'OpenAI',
    category: 'chatgpt',
    name: 'ChatGPT Plus / Pro',
    priceText: '$20 / $100 / $200 月付',
    cnyRef: 145,
    models: 'GPT-6.3 Astra / GPT-6.2 Sol · 原生音视频与 24h 持久模式',
    url: 'https://chatgpt.com/pricing',
    tip: '综合工具生态最全，写稿、多模态与语音都很稳',
  },
  {
    vendor: 'Anthropic',
    category: 'claude',
    name: 'Claude Pro / Max',
    priceText: '$20 / $100 / $200 月付',
    cnyRef: 145,
    models: 'Claude Fable 5.2 · Opus 5.5 · Sonnet 5.5',
    url: 'https://claude.ai/pricing',
    tip: '写代码、中文人味与复杂长程推理口碑断层领先',
  },
  {
    vendor: 'Google',
    category: 'gemini',
    name: 'Google AI Pro / Ultra',
    priceText: '$19.99 / $249.99 月付',
    cnyRef: 145,
    models: 'Gemini 4 Carbon / Neon / Hydrogen · 2TB 云盘',
    url: 'https://one.google.com/about/google-ai-plans/',
    tip: '1M 超长上下文 + 极速响应，还自带 2TB 谷歌云盘与家庭组',
  },
  {
    vendor: 'Cursor',
    category: 'cursor',
    name: 'Cursor Pro / Ultra',
    priceText: '$20 / $60 / $200 月付',
    cnyRef: 145,
    models: '一站切换 Fable 5.2 / GPT-6.3 Astra / Gemini 4 Neon',
    url: 'https://www.cursor.com/pricing',
    tip: '日常写代码最省心的 AI 编辑器，官方年付约 8 折',
  },
  {
    vendor: 'xAI',
    category: 'grok',
    name: 'SuperGrok',
    priceText: '$30 月付（或 X Premium+）',
    cnyRef: 217.5,
    models: 'Grok 4.7 · 实时 X 舆论搜索与生图视频',
    url: 'https://grok.com',
    tip: '实时搜外网热点、X 动态与宽松创作场景首选',
  },
  {
    vendor: 'Midjourney',
    category: 'creative',
    name: 'Midjourney Basic / Pro',
    priceText: '$10 / $30 月付',
    cnyRef: 72.5,
    models: '艺术质感与商业海报生图',
    url: 'https://www.midjourney.com/account',
    tip: '偶尔画图走按量生图 API 更省，高频设计再包月',
  },
]

/**
 * Builds:
 * 1. Dual-Engine 8-Dimension SOTA Matrix (including Claude Fable 5.2 & Gemini 4 Carbon/Neon/Hydrogen!)
 * 2. 6-Scenario Consumer Quick Picker (plain-Chinese guidance)
 * 3. Official Direct Subscription Quick Links
 */
export function buildConsumerSotaBundle(db, benchJsonPath) {
  let bench = null
  try {
    if (benchJsonPath && fs.existsSync(benchJsonPath)) {
      bench = JSON.parse(fs.readFileSync(benchJsonPath, 'utf8'))
    }
  } catch {
    bench = null
  }
  const rankings = bench?.rankings || []
  const aaSnap = getMeta(db, 'aaBenchSnapshot', null) || {}

  const d1 = pickBenchLeader(rankings, 'human-feel', { name: 'Claude Opus 5.5', vendor: 'Anthropic', dimensionScores: { 'human-feel': 9.48 } })
  const d7 = pickBenchLeader(rankings, 'no-havoc', { name: 'GPT-6.2 Sol', vendor: 'OpenAI', dimensionScores: { 'no-havoc': 14 } })
  const d9 = pickBenchLeader(rankings, 'honesty', { name: 'GPT-6.2 Sol', vendor: 'OpenAI', dimensionScores: { honesty: 6 } })

  const fableRelay = findCheapestRelayForKeyword(db, [/claude-fable-5-2/i, /claude-fable/i, /claude-opus-5-5/i])
  const geminiNeonRelay = findCheapestRelayForKeyword(db, [/gemini-4-neon/i, /gemini-4-carbon/i, /gemini-4-hydrogen/i, /gemini-4/i, /gemini-2\.5-pro/i])
  const geminiHyRelay = findCheapestRelayForKeyword(db, [/gemini-4-hydrogen/i, /gemini-3\.8-flash/i, /gemini-2\.5-flash/i])
  const claudeOpusRelay = findCheapestRelayForKeyword(db, [/claude-opus-5-5/i, /claude-sonnet-5-5/i, /claude/i])
  const gptRelay = findCheapestRelayForKeyword(db, [/gpt-6\.3-astra/i, /gpt-6\.2-astra/i, /gpt-6\.2-sol/i, /gpt-6/i, /gpt-5/i, /gpt-4o/i])
  const deepseekRelay = findCheapestRelayForKeyword(db, [/deepseek-v4\.1-flash/i, /deepseek-v4/i, /deepseek-chat/i])
  const bestImage = findCheapestRelayForKeyword(db, [/gpt-image-2\.6-(lite|轻享)/i, /gpt-image/i, /nano-banana|nanobanana/i, /flux/i])

  const claudeSub = findCheapestCleanSub(db, 'claude-pro')
  const gptSub = findCheapestCleanSub(db, 'chatgpt-plus')
  const geminiSub = findCheapestCleanSub(db, 'gemini-pro')

  const topImageAA = (aaSnap.imageTop || [])[0]
  const topVideoAA = (aaSnap.videoTop || [])[0]

  const sotaMatrix = [
    {
      key: 'reasoning-top',
      dimension: '综合智商 & 复杂深度推理',
      badge: '现役综合第 1',
      modelName: 'Claude Fable 5.2',
      vendor: 'Anthropic',
      metric: 'AA 智商指数 65 · FrontierCode 2.0 领先',
      source: 'Artificial Analysis (2026.12)',
      summary: 'Anthropic 旗舰，长程科研推演、金融/法律分析与复杂系统架构表现登顶。',
      priceSummary: formatExactApiPrice(fableRelay),
      officialUrl: 'https://claude.ai/pricing',
      guideAnchor: '/guides#guide-claude',
      bestChannelText: claudeSub ? `独享月卡最低 ¥${claudeSub.price_cny}（官价 ¥145）` : '支持 Claude Pro/Max 或按量 API',
      filterQuery: 'claude',
      targetPage: '/relays',
    },
    {
      key: 'arena-multimodal',
      dimension: '人类盲测口碑 & 极速大工程',
      badge: 'LMArena 第 1',
      modelName: 'Gemini 4 Carbon / Neon',
      vendor: 'Google',
      metric: 'LMArena 文本榜 1527 · 1M 原生上下文',
      source: 'LMArena & Google (2026.12)',
      summary: 'Carbon 稳居 LMArena 盲测榜首，Neon 专攻仓库级编码调试与高速多模态理解。',
      priceSummary: formatExactApiPrice(geminiNeonRelay),
      officialUrl: 'https://one.google.com/about/google-ai-plans/',
      guideAnchor: '/guides#guide-gemini',
      bestChannelText: geminiSub ? `Google AI Pro 独享最低 ¥${geminiSub.price_cny}（官价 ¥145）` : '官方含 2TB 云盘，按量 API 同样透明',
      filterQuery: 'gemini',
      targetPage: '/relays',
    },
    {
      key: 'human-voice',
      dimension: '中文活人感 & 日常表达',
      badge: '自然表达领跑',
      modelName: d1.name,
      vendor: d1.vendor || 'Anthropic',
      metric: `自研活人感 D1 ${d1.dimensionScores?.['human-feel'] ?? 9.48}/12`,
      source: 'Everyday Feel Index v4',
      summary: '几乎零播音腔与客服味，中文写作、社媒文案、邮件和日常沟通最像真实人类。',
      priceSummary: formatExactApiPrice(claudeOpusRelay),
      officialUrl: 'https://claude.ai/pricing',
      guideAnchor: '/guides#guide-claude',
      bestChannelText: claudeSub ? `Claude Pro 独享最低 ¥${claudeSub.price_cny}/月` : '查看全网订阅与中转',
      filterQuery: 'claude',
      targetPage: '/',
    },
    {
      key: 'coding-agent',
      dimension: '编程 & 长程 Agent 干活',
      badge: '开发与工具主力',
      modelName: 'Claude Fable 5.2 / Sonnet 5.5',
      vendor: 'Anthropic',
      metric: 'FrontierCode 2.0 & 双沙箱领先 · 搭配 Gemini 4 Neon',
      source: '公开编程榜 + 自研 Agent 沙箱',
      summary: '多文件改 Bug、自建工具脚本、多步排障与长时运行完成度最高。',
      priceSummary: formatExactApiPrice(claudeOpusRelay),
      officialUrl: 'https://www.cursor.com/pricing',
      guideAnchor: '/guides#guide-cursor',
      bestChannelText: 'Cursor / Claude Code 或中转按量均可接入',
      filterQuery: 'sonnet',
      targetPage: '/relays',
    },
    {
      key: 'no-havoc-honest',
      dimension: '严守边界防闯祸 & 低幻觉',
      badge: '严谨执行首选',
      modelName: 'GPT-6.3 Astra / Sol',
      vendor: 'OpenAI',
      metric: `AA 智商指数 64.0 (#2) · Terminal-Bench 4.1 67.3% (#1) · GPQA 96.6%`,
      source: 'Artificial Analysis v5.0.2 & OpenAI (2026.12)',
      summary: 'OpenAI 12月最新旗舰，1.05M 上下文、原生音视频感知与 24h 持久模式；Terminal-Bench 登顶且同套餐可用量提升 3 倍。',
      priceSummary: formatExactApiPrice(gptRelay),
      officialUrl: 'https://chatgpt.com/pricing',
      guideAnchor: '/guides#guide-chatgpt',
      bestChannelText: gptSub ? `ChatGPT Plus 独享最低 ¥${gptSub.price_cny}（官价 ¥145）` : '查看 ChatGPT 官购与卡网',
      filterQuery: 'gpt',
      targetPage: '/',
    },
    {
      key: 'long-context',
      dimension: '超长文档 & 多轮不失忆',
      badge: '1M+ 上下文',
      modelName: 'Gemini 4 / Kimi K3.1 Pro',
      vendor: 'Google / Moonshot',
      metric: '1M+ 上下文 · 长程检索 AA-LCR 领先',
      source: 'models.dev + AA-LCR',
      summary: '整本财报、上百页 PDF、整库源码一次喂入不丢细节，多轮修改保持状态一致。',
      priceSummary: formatExactApiPrice(geminiNeonRelay),
      officialUrl: 'https://one.google.com/about/google-ai-plans/',
      guideAnchor: '/guides#guide-gemini',
      bestChannelText: geminiSub ? `Gemini Pro 独享最低 ¥${geminiSub.price_cny}/月` : '查看支持百万窗的中转站',
      filterQuery: 'gemini',
      targetPage: '/relays',
    },
    {
      key: 'speed-value',
      dimension: '高速度 & 批量任务低成本',
      badge: '高吞吐主力',
      modelName: 'Gemini 4 Hydrogen / DeepSeek V4.1',
      vendor: 'Google / DeepSeek',
      metric: '高 TPS 响应 · 适合自动化脚本与高频调用',
      source: 'Artificial Analysis + 全网中转',
      summary: 'Hydrogen 兼顾 Agent 能力与高速度，DeepSeek V4.1 / GPT-6.2 Sol 适合批量跑任务。',
      priceSummary: formatExactApiPrice(deepseekRelay || geminiHyRelay),
      officialUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
      guideAnchor: '/guides#guide-gemini',
      bestChannelText: '注意结合上下文长度与缓存命中率核算真实用量',
      filterQuery: 'deepseek',
      targetPage: '/relays',
    },
    {
      key: 'image-video',
      dimension: 'AI 生图 & 视频生成',
      badge: '视觉创作 SOTA',
      modelName: topImageAA ? `${topImageAA.name} / Nano Banana 2.1` : 'GPT Image 2.5 / Nano Banana 2.1',
      vendor: 'OpenAI / Google',
      metric: topImageAA
        ? `AA 生图榜 ${topImageAA.elo} ELO${topVideoAA ? ` · 视频 ${topVideoAA.name}` : ''}`
        : '生图榜 1223 ELO · 视频 HeyGen / MiniMax / Wan 3.0',
      source: 'Artificial Analysis 视觉榜 (MIT)',
      summary: '文字渲染准、风格可控；非日更创作者按张/按次走 API 比包月灵活得多。',
      priceSummary: formatExactApiPrice(bestImage),
      officialUrl: 'https://www.midjourney.com/account',
      guideAnchor: '/guides#guide-midjourney',
      bestChannelText: bestImage ? `按张 API 实抓最低：${bestImage.provider_name} ¥${bestImage.per_request_cny}/张` : '查看生图/视频中转价',
      filterQuery: 'image',
      targetPage: '/relays',
    },
  ]

  return {
    sotaMatrix,
    officialQuickLinks: OFFICIAL_SUB_LINKS,
    aaSnapshotDate: aaSnap.snapshotDate || null,
  }
}

// Keep backward-compatible export name
export function buildSotaMatrix(db, benchJsonPath) {
  return buildConsumerSotaBundle(db, benchJsonPath).sotaMatrix
}
