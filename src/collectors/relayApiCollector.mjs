import { normalizeRelayModelPrice } from '../schema.mjs'
import { canonicalizeModelMeta } from '../cleanerAndRisk.mjs'

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const OPENROUTER_WATCH_PATTERNS = [
  /^anthropic\/claude-(fable|sonnet|opus|haiku|3\.7|4|5)/i,
  /^openai\/gpt-(4o|5|6|o3|o4)/i,
  /^google\/gemini-(2\.5|3|4)/i,
  /^deepseek\/deepseek-(chat|r1|v3|v4)/i,
  /^x-ai\/grok-(3|4)/i,
  /^qwen\/qwen[34]/i,
  /^z-ai\/glm-[45]/i,
  /^moonshotai\/kimi-/i,
  /^minimax\/minimax-m/i,
]

const NEWAPI_WATCH_PATTERNS = [
  /^claude-(fable|opus|sonnet|haiku)-(3\.7|4|5)/i,
  /^claude-fable/i,
  /^gpt-(4o|5|6|image)/i,
  /^codex/i,
  /^o[34]-/i,
  /^gemini-(2\.5|3|4)/i,
  /^deepseek-(chat|reasoner|r1|v3|v4|flash|pro)/i,
  /^grok-(3|4)/i,
  /^glm-[45]/i,
  /^kimi-k/i,
  /^qwen[34]-/i,
  /^minimax-/i,
  /^(flux|dall-e|sora|veo|kling|seedream|seedance|nanobanana|nano-banana|qwen-image)/i,
]

const MODELS_DEV_OFFICIAL_PROVIDERS = [
  { key: 'openai', name: 'OpenAI 官方 API', homepage: 'https://platform.openai.com/docs/pricing', payment: ['海外信用卡'] },
  { key: 'anthropic', name: 'Anthropic 官方 API', homepage: 'https://www.anthropic.com/pricing', payment: ['海外信用卡'] },
  { key: 'google', name: 'Google Gemini 官方 API', homepage: 'https://ai.google.dev/pricing', payment: ['海外信用卡'] },
  { key: 'deepseek', name: 'DeepSeek 官方 API', homepage: 'https://api-docs.deepseek.com/quick_start/pricing', payment: ['支付宝', '微信', '对公'] },
  { key: 'xai', name: 'xAI 官方 API', homepage: 'https://docs.x.ai/docs/models', payment: ['海外信用卡'] },
  { key: 'zhipuai', name: '智谱 GLM 官方 API', homepage: 'https://open.bigmodel.cn/pricing', payment: ['支付宝', '微信', '对公'] },
  { key: 'moonshotai', name: '月之暗面 Kimi 官方 API', homepage: 'https://platform.moonshot.cn/docs/pricing/chat', payment: ['支付宝', '微信', '对公'] },
  { key: 'alibaba', name: '阿里云百炼 Qwen 官方 API', homepage: 'https://bailian.console.aliyun.com/', payment: ['支付宝', '对公'] },
]

function detectNewApiCategory(modelName, quotaType) {
  const m = String(modelName || '')
  if (/image|flux|dall|midjourney|mj|ideogram|seedream|imagen|banana|wanx|recraft/i.test(m)) return 'image'
  if (/sora|veo|kling|runway|luma|seedance|vidu|video|wan2/i.test(m)) return 'video'
  return quotaType === 1 ? 'image' : 'token'
}

function enrichRelayRow(raw, providerKind = 'relay', contextWindow = null, cachedCnyPer1M = null) {
  const base = normalizeRelayModelPrice(raw)
  const meta = canonicalizeModelMeta(base.model, base.category)
  const blended =
    base.inputCnyPer1M !== null && base.outputCnyPer1M !== null
      ? Math.round((base.inputCnyPer1M * 0.75 + base.outputCnyPer1M * 0.25) * 10000) / 10000
      : null
  return {
    ...base,
    id: `${base.providerId}::${base.model}`,
    providerKind,
    canonicalModel: meta.canonicalModel,
    category: meta.category,
    modelFamily: meta.modelFamily,
    cachedCnyPer1M: Number.isFinite(Number(cachedCnyPer1M)) && Number(cachedCnyPer1M) > 0 ? Math.round(Number(cachedCnyPer1M) * 10000) / 10000 : null,
    blendedCnyPer1M: blended,
    contextWindow: Number.isFinite(Number(contextWindow)) ? Number(contextWindow) : null,
    observedAt: new Date().toISOString(),
  }
}

export async function collect66codeRelay(source, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const [pRes, hRes] = await Promise.all([
    fetchImpl(source.pricingUrl, {
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(15_000),
    }),
    source.healthUrl
      ? fetchImpl(source.healthUrl, {
          headers: { 'User-Agent': BROWSER_UA },
          signal: AbortSignal.timeout(15_000),
        }).catch(() => null)
      : Promise.resolve(null),
  ])
  const latencyMs = Date.now() - t0
  if (!pRes.ok) {
    const err = new Error(`66code pricing HTTP ${pRes.status}`)
    err.httpStatus = pRes.status
    err.latencyMs = latencyMs
    throw err
  }
  const pJson = await pRes.json()
  const rawModels = (pJson.data && pJson.data.models) || pJson.models || []

  const availByModel = new Map()
  if (hRes && hRes.ok) {
    const hJson = await hRes.json()
    const items = (hJson.data && hJson.data.items) || hJson.items || []
    for (const item of items) {
      const av = Number(item.availability_7d)
      if (!Number.isFinite(av)) continue
      if (item.primary_model) availByModel.set(item.primary_model, av)
      const coveredModels = Array.isArray(item.covered_models)
        ? item.covered_models
        : typeof item.covered_models === 'string'
          ? item.covered_models.split(/[\s,]+/).filter(Boolean)
          : []
      for (const m of coveredModels) {
        const modelId = String(m || '').trim()
        if (modelId) availByModel.set(modelId, av)
      }
    }
  }

  const models = rawModels.map((m) => {
    const id = m.model || m.id || ''
    const mode = m.billing_mode || 'token'
    return enrichRelayRow({
      providerId: source.id,
      providerName: source.name,
      model: id,
      category: mode === 'image' ? 'image' : mode === 'video' ? 'video' : 'token',
      inputCnyPer1M: mode === 'token' && m.input_price !== null ? Number(m.input_price) : null,
      outputCnyPer1M: mode === 'token' && m.output_price !== null ? Number(m.output_price) : null,
      perRequestCny: mode !== 'token' && m.per_request_price !== null ? Number(m.per_request_price) : null,
      availability7d: availByModel.has(id) ? Math.round(availByModel.get(id) * 10) / 10 : null,
      paymentMethods: source.paymentMethods,
      homepage: source.homepage,
      note:
        mode === 'token'
          ? `公开价目实抓；原币种 ${m.official_currency || 'USD'}`
          : source.regionNote || '',
    })
  })

  const existing = new Set(models.map((x) => x.model))
  for (const extra of source.extraFixedOffers || []) {
    if (existing.has(extra.model)) continue
    models.push(
      enrichRelayRow({
        providerId: source.id,
        providerName: source.name,
        model: extra.model,
        category: extra.category || 'image',
        perRequestCny: extra.priceCny,
        unit: extra.unit || '张',
        paymentMethods: source.paymentMethods,
        homepage: source.homepage,
        note: extra.note || '',
      })
    )
  }

  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: pRes.status,
    latencyMs,
    count: models.length,
    catalogTotal: rawModels.length,
    models,
    changelogEvents: [],
  }
}

export async function collectOpenRouterRelay(source, usdToCny = 7.25, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const res = await fetchImpl(source.pricingUrl, {
    headers: { 'User-Agent': BROWSER_UA },
    signal: AbortSignal.timeout(20_000),
  })
  const latencyMs = Date.now() - t0
  if (!res.ok) {
    const err = new Error(`OpenRouter pricing HTTP ${res.status}`)
    err.httpStatus = res.status
    err.latencyMs = latencyMs
    throw err
  }
  const json = await res.json()
  const rawList = Array.isArray(json.data) ? json.data : []

  const picked = rawList
    .filter((m) => OPENROUTER_WATCH_PATTERNS.some((re) => re.test(m.id || '')))
    .slice(0, 48)

  const models = picked.map((m) => {
    const promptPerTok = Number(m.pricing?.prompt || 0)
    const compPerTok = Number(m.pricing?.completion || 0)
    const inCny = Math.round(promptPerTok * 1_000_000 * usdToCny * 10000) / 10000
    const outCny = Math.round(compPerTok * 1_000_000 * usdToCny * 10000) / 10000
    return enrichRelayRow(
      {
        providerId: source.id,
        providerName: source.name,
        model: m.id,
        category: 'token',
        inputCnyPer1M: inCny,
        outputCnyPer1M: outCny,
        paymentMethods: source.paymentMethods,
        homepage: source.homepage,
        note: `OpenRouter 实时美元折算（汇率 ${usdToCny}）`,
      },
      'relay',
      m.context_length
    )
  })

  // Extract genuine recent flagship releases from OpenRouter `created` timestamps
  const changelogEvents = rawList
    .filter((m) => m.created && OPENROUTER_WATCH_PATTERNS.some((re) => re.test(m.id || '')))
    .sort((a, b) => Number(b.created || 0) - Number(a.created || 0))
    .slice(0, 10)
    .map((m) => {
      const vendor = String(m.id || '').split('/')[0] || 'OpenRouter'
      const inCny = Math.round(Number(m.pricing?.prompt || 0) * 1_000_000 * usdToCny * 100) / 100
      const outCny = Math.round(Number(m.pricing?.completion || 0) * 1_000_000 * usdToCny * 100) / 100
      const ctxK = m.context_length ? `${Math.round(m.context_length / 1000)}K` : ''
      const publishedAt = new Date(Number(m.created) * 1000).toISOString().slice(0, 10)
      return {
        id: `or-rel-${m.id}`,
        eventType: 'release',
        vendor,
        modelName: m.name || m.id,
        summary: `OpenRouter 上线新模型（${ctxK ? `上下文 ${ctxK} · ` : ''}折合输入 ¥${inCny} / 输出 ¥${outCny} / 1M）`,
        sourceUrl: `https://openrouter.ai/${m.id}`,
        publishedAt,
      }
    })

  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: res.status,
    latencyMs,
    count: models.length,
    catalogTotal: rawList.length,
    models,
    changelogEvents,
  }
}

export function parseNewApiPricingPayload(pricingJson, statusJson, source, usdToCny = 7.25) {
  const rawList = Array.isArray(pricingJson?.data) ? pricingJson.data : []
  const groupRatios = pricingJson?.group_ratio || {}
  const defaultGroupRatio = Number(groupRatios.default || 1)

  const statusPrice = Number(statusJson?.data?.price)
  const cnyPerStationUsd =
    Number.isFinite(source.cnyPerUsd) && source.cnyPerUsd > 0
      ? source.cnyPerUsd
      : Number.isFinite(statusPrice) && statusPrice > 0
        ? statusPrice
        : usdToCny

  const maxItems = Number(source.maxModels) || 42
  const picked = rawList
    .filter((m) => {
      const name = String(m.model_name || '')
      if (!name || name.length > 52) return false
      if (/-thinking$|-search$|-2024\d{4}$/.test(name)) return false
      return NEWAPI_WATCH_PATTERNS.some((re) => re.test(name))
    })
    .slice(0, maxItems)

  const models = picked
    .map((m) => {
      const name = String(m.model_name || '').trim()
      const quotaType = Number(m.quota_type || 0)
      const groups = Array.isArray(m.enable_groups) ? m.enable_groups : []
      let ratio = defaultGroupRatio
      let chosenGroup = groups.includes('default') ? 'default' : ''
      if (groups.length > 0 && !groups.includes('default')) {
        let bestRatio = Infinity
        for (const g of groups) {
          const r = Number(groupRatios[g])
          if (Number.isFinite(r) && r > 0 && r < bestRatio) {
            bestRatio = r
            chosenGroup = g
          }
        }
        if (Number.isFinite(bestRatio)) ratio = bestRatio
      }
      const grpSuffix = chosenGroup && chosenGroup !== 'default' ? ` · 分组 ${chosenGroup}` : ''

      const category = detectNewApiCategory(name, quotaType)
      if (quotaType === 1) {
        const modelPriceUsd = Number(m.model_price || 0)
        if (!Number.isFinite(modelPriceUsd) || modelPriceUsd <= 0) return null
        const perReqCny = Math.round(modelPriceUsd * ratio * cnyPerStationUsd * 10000) / 10000
        return enrichRelayRow({
          providerId: source.id,
          providerName: source.name,
          model: name,
          category,
          perRequestCny: perReqCny,
          unit: category === 'image' ? '张' : '次',
          paymentMethods: source.paymentMethods,
          homepage: source.homepage,
          note: `New-API${grpSuffix} · 汇率 ¥${cnyPerStationUsd}/$1`,
        })
      }

      const modelRatio = Number(m.model_ratio || 0)
      const compRatio = Number(m.completion_ratio || 1)
      if (!Number.isFinite(modelRatio) || modelRatio <= 0) return null
      const inUsd = modelRatio * 2 * ratio
      const outUsd = inUsd * compRatio
      const inCny = Math.round(inUsd * cnyPerStationUsd * 10000) / 10000
      const outCny = Math.round(outUsd * cnyPerStationUsd * 10000) / 10000

      return enrichRelayRow({
        providerId: source.id,
        providerName: source.name,
        model: name,
        category: 'token',
        inputCnyPer1M: inCny,
        outputCnyPer1M: outCny,
        paymentMethods: source.paymentMethods,
        homepage: source.homepage,
        note: `New-API${grpSuffix} · 汇率 ¥${cnyPerStationUsd}/$1 · 倍率 ${modelRatio}×`,
      })
    })
    .filter(Boolean)

  return { models, catalogTotal: rawList.length, cnyPerStationUsd }
}

export async function collectNewApiRelay(source, usdToCny = 7.25, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const [pRes, sRes] = await Promise.all([
    fetchImpl(source.pricingUrl, {
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(18_000),
    }),
    source.statusUrl
      ? fetchImpl(source.statusUrl, {
          headers: { 'User-Agent': BROWSER_UA },
          signal: AbortSignal.timeout(12_000),
        }).catch(() => null)
      : Promise.resolve(null),
  ])
  const latencyMs = Date.now() - t0
  if (!pRes.ok) {
    const err = new Error(`${source.name} pricing HTTP ${pRes.status}`)
    err.httpStatus = pRes.status
    err.latencyMs = latencyMs
    throw err
  }
  const pJson = await pRes.json()
  const sJson = sRes && sRes.ok ? await sRes.json().catch(() => null) : null
  const parsed = parseNewApiPricingPayload(pJson, sJson, source, usdToCny)

  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: pRes.status,
    latencyMs,
    count: parsed.models.length,
    catalogTotal: parsed.catalogTotal,
    models: parsed.models,
    changelogEvents: [],
  }
}

/**
 * Shengsuanyun router (`/api/v1/models`) — direct CNY per-1M pricing + context window
 */
export async function collectShengsuanyunRelay(source, usdToCny = 7.25, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const res = await fetchImpl(source.pricingUrl, {
    headers: { 'User-Agent': BROWSER_UA },
    signal: AbortSignal.timeout(18_000),
  })
  const latencyMs = Date.now() - t0
  if (!res.ok) {
    const err = new Error(`Shengsuanyun HTTP ${res.status}`)
    err.httpStatus = res.status
    err.latencyMs = latencyMs
    throw err
  }
  const json = await res.json()
  const rawList = Array.isArray(json.data) ? json.data : []

  const models = rawList
    .filter((m) => m.pricing && (Number(m.pricing.input_price) > 0 || Number(m.pricing.image_price) > 0))
    .slice(0, Number(source.maxModels) || 48)
    .map((m) => {
      const cur = String(m.pricing?.currency || 'CNY').toUpperCase()
      const mult = cur === 'USD' ? usdToCny : 1
      const inCny = Number(m.pricing.input_price) > 0 ? Math.round(Number(m.pricing.input_price) * mult * 10000) / 10000 : null
      const outCny = Number(m.pricing.output_price) > 0 ? Math.round(Number(m.pricing.output_price) * mult * 10000) / 10000 : null
      const imgCny = Number(m.pricing.image_price) > 0 ? Math.round(Number(m.pricing.image_price) * mult * 10000) / 10000 : null
      const cachedCny = Number(m.pricing.cached_price) > 0 ? Math.round(Number(m.pricing.cached_price) * mult * 10000) / 10000 : null
      const isImg = inCny === null && imgCny !== null
      return enrichRelayRow(
        {
          providerId: source.id,
          providerName: source.name,
          model: m.api_name || m.id || m.name,
          category: isImg ? 'image' : 'token',
          inputCnyPer1M: inCny,
          outputCnyPer1M: outCny,
          perRequestCny: isImg ? imgCny : null,
          unit: isImg ? '张' : '1M tokens',
          paymentMethods: source.paymentMethods,
          homepage: source.homepage,
          note: `胜算云公开路由实抓${m.supports_prompt_cache ? ' · 支持缓存计费' : ''}`,
        },
        'relay',
        m.context_window,
        cachedCny
      )
    })

  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: res.status,
    latencyMs,
    count: models.length,
    catalogTotal: rawList.length,
    models,
    changelogEvents: [],
  }
}

/**
 * PPIO (`https://api.ppinfra.com/v3/openai/models`) — direct CNY per-1M pricing
 */
export async function collectPpioRelay(source, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const res = await fetchImpl(source.pricingUrl, {
    headers: { 'User-Agent': BROWSER_UA },
    signal: AbortSignal.timeout(18_000),
  })
  const latencyMs = Date.now() - t0
  if (!res.ok) {
    const err = new Error(`PPIO HTTP ${res.status}`)
    err.httpStatus = res.status
    err.latencyMs = latencyMs
    throw err
  }
  const json = await res.json()
  const rawList = Array.isArray(json.data) ? json.data : []

  const models = rawList
    .filter((m) => m.status === 1 && m.pricing?.prompt?.price_per_m_decimal)
    .slice(0, Number(source.maxModels) || 40)
    .map((m) => {
      const inCny = Number(m.pricing.prompt.price_per_m_decimal)
      const outCny = Number(m.pricing.completion?.price_per_m_decimal || inCny)
      const cachedCny = Number(m.pricing.input_cache_read?.price_per_m_decimal || 0) || null
      return enrichRelayRow(
        {
          providerId: source.id,
          providerName: source.name,
          model: m.id,
          category: 'token',
          inputCnyPer1M: Math.round(inCny * 10000) / 10000,
          outputCnyPer1M: Math.round(outCny * 10000) / 10000,
          paymentMethods: source.paymentMethods,
          homepage: source.homepage,
          note: '派欧算力云公开模型价目实抓（CNY 直结）',
        },
        'relay',
        m.context_size,
        cachedCny
      )
    })

  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: res.status,
    latencyMs,
    count: models.length,
    catalogTotal: rawList.length,
    models,
    changelogEvents: [],
  }
}

/**
 * models.dev official model registry (`https://models.dev/api.json`)
 * Pulls official API list prices across flagship vendors + real model release dates for Changelog!
 */
export async function collectModelsDevOfficial(source, usdToCny = 7.25, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const res = await fetchImpl(source.pricingUrl, {
    headers: { 'User-Agent': BROWSER_UA },
    signal: AbortSignal.timeout(20_000),
  })
  const latencyMs = Date.now() - t0
  if (!res.ok) {
    const err = new Error(`models.dev HTTP ${res.status}`)
    err.httpStatus = res.status
    err.latencyMs = latencyMs
    throw err
  }
  const registry = await res.json()

  const models = []
  const changelogEvents = []

  for (const prov of MODELS_DEV_OFFICIAL_PROVIDERS) {
    const entry = registry[prov.key]
    if (!entry || !entry.models) continue
    const list = Object.values(entry.models)
      .filter((m) => m && m.id && m.cost && Number(m.cost.input) > 0)
      .sort((a, b) => String(b.release_date || '').localeCompare(String(a.release_date || '')))

    for (const m of list.slice(0, 8)) {
      const inCny = Math.round(Number(m.cost.input) * usdToCny * 10000) / 10000
      const outCny = Math.round(Number(m.cost.output || m.cost.input) * usdToCny * 10000) / 10000
      const cachedCny = Number(m.cost.cache_read) > 0 ? Math.round(Number(m.cost.cache_read) * usdToCny * 10000) / 10000 : null
      models.push(
        enrichRelayRow(
          {
            providerId: `official-${prov.key}`,
            providerName: prov.name,
            model: m.id,
            category: 'token',
            inputCnyPer1M: inCny,
            outputCnyPer1M: outCny,
            paymentMethods: prov.payment,
            homepage: prov.homepage,
            note: `官方标价 $${m.cost.input}/$${m.cost.output}${m.cost.cache_read ? ` · 缓存读 $${m.cost.cache_read}` : ''}`,
          },
          'official',
          m.limit?.context,
          cachedCny
        )
      )
    }

    for (const m of list.filter((x) => x.release_date).slice(0, 3)) {
      const inCny = Math.round(Number(m.cost.input) * usdToCny * 100) / 100
      const outCny = Math.round(Number(m.cost.output || m.cost.input) * usdToCny * 100) / 100
      const ctxK = m.limit?.context ? `${Math.round(m.limit.context / 1000)}K` : ''
      changelogEvents.push({
        id: `mdev-${prov.key}-${m.id}`,
        eventType: 'release',
        vendor: prov.name.replace(' 官方 API', ''),
        modelName: m.name || m.id,
        summary: `官方发布 ${m.name || m.id}（${ctxK ? `上下文 ${ctxK} · ` : ''}官价折合输入 ¥${inCny} / 输出 ¥${outCny} / 1M${m.reasoning ? ' · 支持深度推理' : ''}）`,
        sourceUrl: prov.homepage,
        publishedAt: String(m.release_date).slice(0, 10),
      })
    }
  }

  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: res.status,
    latencyMs,
    count: models.length,
    catalogTotal: Object.keys(registry).length,
    models,
    changelogEvents,
  }
}

/**
 * Sub2API Model Plaza (`/api/v1/model-plaza` + optional `/api/v1/settings/public`)
 * Parses grouped subscription-pool / payg multipliers with exact Input, Output, Cache-Write & Cache-Read CNY/1M prices!
 */
export function parseSub2ApiPlazaPayload(plazaJson, source) {
  const groups = Array.isArray(plazaJson?.data?.groups) ? plazaJson.data.groups : []
  const cnyPerCredit = Number.isFinite(Number(source.cnyPerCredit)) && Number(source.cnyPerCredit) > 0 ? Number(source.cnyPerCredit) : 1
  const maxItems = Number(source.maxModels) || 48

  const bestByCanonical = new Map()
  let rawCount = 0

  for (const g of groups) {
    // Negative IDs on Sub2API (e.g. -1, -2, -3) are read-only official baseline reference groups, not purchasable!
    if (Number(g.id) < 0) continue
    const mult = Number(g.rate_multiplier)
    if (!Number.isFinite(mult) || mult <= 0) continue
    const gModels = Array.isArray(g.models) ? g.models : []
    rawCount += gModels.length

    for (const m of gModels) {
      const name = String(m.name || m.id || '').trim()
      if (!name || name.length > 60) continue
      const p = m.pricing
      if (!p) continue

      const mode = String(p.billing_mode || 'token').toLowerCase()
      const perReqRaw = Number(p.per_request_price ?? p.image_output_price ?? 0)
      const inPerTok = Number(p.input_price ?? 0)
      const outPerTok = Number(p.output_price ?? 0)
      const cacheReadPerTok = Number(p.cache_read_price ?? 0)
      const cacheWritePerTok = Number(p.cache_write_price ?? 0)

      let row = null
      const effMult = Math.round(mult * cnyPerCredit * 1000) / 1000
      const grpName = String(g.name || '默认分组').trim().slice(0, 22)

      if ((mode === 'per_request' || mode === 'image' || mode === 'video') && perReqRaw > 0 && inPerTok <= 0) {
        const perReqCny = Math.round(perReqRaw * mult * cnyPerCredit * 10000) / 10000
        if (perReqCny <= 0) continue
        const cat = detectNewApiCategory(name, 1)
        row = enrichRelayRow({
          providerId: source.id,
          providerName: source.name,
          model: name,
          category: cat,
          perRequestCny: perReqCny,
          unit: cat === 'video' ? '次' : '张',
          paymentMethods: source.paymentMethods,
          homepage: source.homepage,
          note: `Sub2API 分组「${grpName}」(${effMult}×)`,
        })
      } else if (inPerTok > 0 || outPerTok > 0) {
        const inCny = Math.round(inPerTok * 1_000_000 * mult * cnyPerCredit * 10000) / 10000
        const outCny = Math.round((outPerTok > 0 ? outPerTok : inPerTok) * 1_000_000 * mult * cnyPerCredit * 10000) / 10000
        const cacheReadCny = cacheReadPerTok > 0 ? Math.round(cacheReadPerTok * 1_000_000 * mult * cnyPerCredit * 10000) / 10000 : null
        const cacheWriteCny = cacheWritePerTok > 0 ? Math.round(cacheWritePerTok * 1_000_000 * mult * cnyPerCredit * 10000) / 10000 : null
        if (inCny <= 0 && outCny <= 0) continue

        const cwText = cacheWriteCny ? ` · 缓存写 ¥${cacheWriteCny}/1M` : ''
        row = enrichRelayRow(
          {
            providerId: source.id,
            providerName: source.name,
            model: name,
            category: 'token',
            inputCnyPer1M: inCny,
            outputCnyPer1M: outCny,
            paymentMethods: source.paymentMethods,
            homepage: source.homepage,
            note: `Sub2API 分组「${grpName}」(${effMult}×)${cwText}`,
          },
          'relay',
          null,
          cacheReadCny
        )
      }

      if (!row) continue
      const scorePrice = row.blendedCnyPer1M ?? row.perRequestCny ?? Infinity
      const prev = bestByCanonical.get(row.canonicalModel)
      const prevPrice = prev ? (prev.blendedCnyPer1M ?? prev.perRequestCny ?? Infinity) : Infinity
      if (!prev || scorePrice < prevPrice) {
        bestByCanonical.set(row.canonicalModel, row)
      }
    }
  }

  // Prioritize flagship coding/chat/image/video models first, then remaining models up to maxItems
  const allDeduped = [...bestByCanonical.values()]
  const watched = allDeduped.filter((r) => NEWAPI_WATCH_PATTERNS.some((re) => re.test(r.canonicalModel) || re.test(r.model)))
  const others = allDeduped.filter((r) => !watched.includes(r))
  const models = [...watched, ...others].slice(0, maxItems)

  return { models, catalogTotal: rawCount, groupCount: groups.filter((g) => Number(g.id) >= 0).length }
}

export async function collectSub2ApiRelay(source, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const res = await fetchImpl(source.pricingUrl, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(18_000),
  })
  const latencyMs = Date.now() - t0
  if (!res.ok) {
    const err = new Error(`${source.name} model-plaza HTTP ${res.status}`)
    err.httpStatus = res.status
    err.latencyMs = latencyMs
    throw err
  }
  const plazaJson = await res.json()
  const parsed = parseSub2ApiPlazaPayload(plazaJson, source)

  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: res.status,
    latencyMs,
    count: parsed.models.length,
    catalogTotal: parsed.catalogTotal,
    models: parsed.models,
    changelogEvents: [],
  }
}

/**
 * Lightweight live health & latency probe for verified grassroots relays whose pricing requires login.
 */
export async function collectRelayDirectoryProbe(source, fetchImpl = globalThis.fetch) {
  const t0 = Date.now()
  const target = source.statusUrl || source.pricingUrl || source.homepage
  const res = await fetchImpl(target, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json, text/html' },
    signal: AbortSignal.timeout(14_000),
  })
  const latencyMs = Date.now() - t0
  if (!res.ok) {
    const err = new Error(`${source.name} probe HTTP ${res.status}`)
    err.httpStatus = res.status
    err.latencyMs = latencyMs
    throw err
  }
  return {
    sourceId: source.id,
    sourceName: source.name,
    status: 'ok',
    httpStatus: res.status,
    latencyMs,
    count: 0,
    catalogTotal: 0,
    models: [],
    changelogEvents: [],
  }
}

export async function collectAllRelays(config, fetchImpl = globalThis.fetch) {
  const usdToCny = Number(config.usdToCny) || 7.25
  const enabled = (config.relayApis || []).filter((s) => s.enabled)
  const settled = new Array(enabled.length)
  const concurrency = Math.min(16, Math.max(1, enabled.length))
  let nextIdx = 0

  async function worker() {
    while (nextIdx < enabled.length) {
      const idx = nextIdx++
      const src = enabled[idx]
      const t0 = Date.now()
      try {
        let out
        if (src.type === '66code') out = await collect66codeRelay(src, fetchImpl)
        else if (src.type === 'sub2api') out = await collectSub2ApiRelay(src, fetchImpl)
        else if (src.type === 'relay-probe') out = await collectRelayDirectoryProbe(src, fetchImpl)
        else if (src.type === 'new-api') out = await collectNewApiRelay(src, usdToCny, fetchImpl)
        else if (src.type === 'shengsuanyun') out = await collectShengsuanyunRelay(src, usdToCny, fetchImpl)
        else if (src.type === 'ppinfra') out = await collectPpioRelay(src, fetchImpl)
        else if (src.type === 'models-dev') out = await collectModelsDevOfficial(src, usdToCny, fetchImpl)
        else out = await collectOpenRouterRelay(src, usdToCny, fetchImpl)
        settled[idx] = {
          source: src,
          models: out.models,
          changelogEvents: out.changelogEvents || [],
          log: {
            sourceId: src.id,
            sourceName: src.name,
            engine: src.type,
            status: 'ok',
            httpStatus: out.httpStatus || 200,
            latencyMs: out.latencyMs || Date.now() - t0,
            count: out.count,
            catalogTotal: out.catalogTotal,
            url: src.homepage || src.pricingUrl,
          },
        }
      } catch (err) {
        settled[idx] = {
          source: src,
          models: [],
          changelogEvents: [],
          log: {
            sourceId: src.id,
            sourceName: src.name,
            engine: src.type,
            status: 'error',
            httpStatus: err?.httpStatus || null,
            latencyMs: err?.latencyMs || Date.now() - t0,
            count: 0,
            url: src.homepage || src.pricingUrl,
            error: err instanceof Error ? err.message : String(err),
          },
        }
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()))

  const allModels = []
  const logs = []
  const changelogEvents = []
  const bySource = []
  for (const item of settled) {
    allModels.push(...item.models)
    logs.push(item.log)
    changelogEvents.push(...item.changelogEvents)
    bySource.push(item)
  }

  return { models: allModels, logs, changelogEvents, bySource }
}
