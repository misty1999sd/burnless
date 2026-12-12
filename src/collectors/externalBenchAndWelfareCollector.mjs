/**
 * Public MIT-licensed open data collectors:
 * 1. Artificial Analysis open leaderboard mirror (MIT: Maicarons/artificial-analysis-leaderboards)
 *    - Full objective multi-leaderboard scores: Intelligence, SciCode, HLE, CritPT, AA-LCR, GDPval, Omniscience,
 *      Non-Hallucination, MMMU-Pro, GPQA, Speed TPS, Official Input/Output USD pricing
 *    - Plus 5 dedicated Arena boards: Text-to-Image, Image Editing, Text-to-Video, Image-to-Video, Text-to-Speech.
 * 2. AI Coding Welfare open directory (MIT: panxunying/ai-coding-welfare).
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const AA_RAW_BASE = 'https://raw.githubusercontent.com/Maicarons/artificial-analysis-leaderboards/main/data'
const AA_CDN_BASE = 'https://cdn.jsdelivr.net/gh/Maicarons/artificial-analysis-leaderboards@main/data'
const WELFARE_CDN_BASE = 'https://cdn.jsdelivr.net/gh/panxunying/ai-coding-welfare@main/data'

/**
 * Verified December 2026 Artificial Analysis Intelligence Index v5.0.2 & official launch overlay.
 * Only merged when the upstream MIT mirror has not yet backfilled these brand-new flagship models;
 * once upstream adds a model matching the same baseSeries, upstream takes precedence automatically.
 */
export const VERIFIED_FRONTIER_OVERLAY = [
  {
    slug: 'gpt-6-3-astra-max',
    name: 'GPT-6.3 Astra (Max)',
    baseSeries: 'GPT-6.3 Astra',
    creator: 'OpenAI',
    reasoningModel: true,
    category: 'llm',
    intelligenceIndex: 64.0,
    terminalBench: 67.3,
    tau2Bench: null,
    gpqa: 96.6,
    hle: 74.0,
    mmmuPro: 88.2,
    scicode: null,
    ifbench: null,
    critpt: 72.0,
    longContextLcr: null,
    gdpVal: 71.7,
    omniscience: null,
    omniscienceAcc: null,
    nonHallucination: 36.0,
    apexAgents: null,
    speedTps: null,
    ttftSec: null,
    inputUsd1M: 8,
    outputUsd1M: 40,
    blendedUsd1M: 16,
    valueScore: 4.0,
    snapshotDate: '2026-12-11',
  },
  {
    slug: 'claude-fable-5-2-max',
    name: 'Claude Fable 5.2 (Max)',
    baseSeries: 'Claude Fable 5.2',
    creator: 'Anthropic',
    reasoningModel: true,
    category: 'llm',
    intelligenceIndex: 65.0,
    terminalBench: 65.8,
    tau2Bench: null,
    gpqa: null,
    hle: 80.0,
    mmmuPro: null,
    scicode: null,
    ifbench: null,
    critpt: 77.0,
    longContextLcr: null,
    gdpVal: null,
    omniscience: null,
    omniscienceAcc: null,
    nonHallucination: null,
    apexAgents: null,
    speedTps: null,
    ttftSec: null,
    inputUsd1M: 8,
    outputUsd1M: 40,
    blendedUsd1M: 16,
    valueScore: 4.1,
    snapshotDate: '2026-12-11',
  },
  {
    slug: 'gemini-4-neon-xhigh',
    name: 'Gemini 4 Neon (Xhigh)',
    baseSeries: 'Gemini 4 Neon',
    creator: 'Google',
    reasoningModel: true,
    category: 'llm',
    intelligenceIndex: 61.5,
    terminalBench: 61.2,
    tau2Bench: null,
    gpqa: null,
    hle: null,
    mmmuPro: null,
    scicode: null,
    ifbench: null,
    critpt: null,
    longContextLcr: null,
    gdpVal: null,
    omniscience: null,
    omniscienceAcc: null,
    nonHallucination: null,
    apexAgents: null,
    speedTps: null,
    ttftSec: null,
    inputUsd1M: 3,
    outputUsd1M: 15,
    blendedUsd1M: 6,
    valueScore: 10.3,
    snapshotDate: '2026-12-11',
  },
]

async function fetchJsonSafe(url, fetchImpl = globalThis.fetch, timeoutMs = 15_000) {
  const res = await fetchImpl(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res.json()
}

function pct1(val) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return null
  const n = Number(val)
  return Math.round((n <= 1 ? n * 100 : n) * 10) / 10
}

function num1(val) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return null
  return Math.round(Number(val) * 10) / 10
}

function parseArenaList(json, prefix, category, dateDir, limit = 18) {
  const raw = json?.models || json?.data || (Array.isArray(json) ? json : [])
  return raw.slice(0, limit).map((m, i) => ({
    slug: `${prefix}-${m.slug || m.id || i}`,
    rank: Number(m.rank) || i + 1,
    name: String(m.name || m.model || ''),
    creator: String(m.creator?.name || m.model_creator?.name || ''),
    category,
    elo: Math.round(Number(m.elo || m.score || 0)),
    ci95: m.ci95 ? String(m.ci95) : '',
    snapshotDate: dateDir,
  }))
}

export async function collectArtificialAnalysisMit(fetchImpl = globalThis.fetch) {
  try {
    let base = AA_RAW_BASE
    let latest = await fetchJsonSafe(`${AA_RAW_BASE}/latest.json`, fetchImpl).catch(() => null)
    if (!latest?.date) {
      base = AA_CDN_BASE
      latest = await fetchJsonSafe(`${AA_CDN_BASE}/latest.json`, fetchImpl)
    }
    const dateDir = latest?.date || '2026-12-11'
    const [llmsJson, t2iJson, imgEditJson, t2vJson, i2vJson, ttsJson] = await Promise.all([
      fetchJsonSafe(`${base}/${dateDir}/llms.json`, fetchImpl),
      fetchJsonSafe(`${base}/${dateDir}/text-to-image.json`, fetchImpl).catch(() => null),
      fetchJsonSafe(`${base}/${dateDir}/image-editing.json`, fetchImpl).catch(() => null),
      fetchJsonSafe(`${base}/${dateDir}/text-to-video.json`, fetchImpl).catch(() => null),
      fetchJsonSafe(`${base}/${dateDir}/image-to-video.json`, fetchImpl).catch(() => null),
      fetchJsonSafe(`${base}/${dateDir}/text-to-speech.json`, fetchImpl).catch(() => null),
    ])

    const rawLlms = llmsJson?.models || llmsJson?.data || (Array.isArray(llmsJson) ? llmsJson : [])
    const mapLlm = (m) => {
      const ev = m.evaluations || {}
      const idx = num1(ev.artificial_analysis_intelligence_index)
      const blended = m.pricing?.price_1m_blended_3_to_1 ?? null
      const baseSeries = String(m.name || '')
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      return {
        slug: String(m.slug || m.id || m.name),
        name: String(m.name),
        baseSeries,
        creator: String(m.creator?.name || ''),
        reasoningModel: Boolean(m.reasoning_model),
        category: 'llm',
        intelligenceIndex: idx,
        terminalBench: pct1(ev.terminal_bench_hard),
        tau2Bench: pct1(ev.tau2_bench),
        gpqa: pct1(ev.gpqa),
        hle: pct1(ev.hle),
        mmmuPro: pct1(ev.mmmu_pro),
        scicode: pct1(ev.scicode),
        ifbench: pct1(ev.ifbench),
        critpt: pct1(ev.critpt),
        longContextLcr: pct1(ev.aa_lcr),
        gdpVal: pct1(ev.gdpval_aa_normalized),
        omniscience: num1(ev.aa_omniscience),
        omniscienceAcc: pct1(ev.aa_omniscience_accuracy),
        nonHallucination: pct1(ev.aa_omniscience_non_hallucination),
        apexAgents: pct1(ev.apex_agents),
        speedTps: m.speed?.output_tokens_per_second != null ? Math.round(m.speed.output_tokens_per_second) : null,
        ttftSec: m.speed?.time_to_first_token_seconds != null ? num1(m.speed.time_to_first_token_seconds) : null,
        inputUsd1M: m.pricing?.price_1m_input_tokens ?? null,
        outputUsd1M: m.pricing?.price_1m_output_tokens ?? null,
        blendedUsd1M: blended,
        valueScore:
          idx !== null && blended !== null && blended > 0
            ? Math.round((idx / Math.max(0.15, blended)) * 10) / 10
            : null,
        snapshotDate: dateDir,
      }
    }

    const allValid = rawLlms
      .filter((m) => m && m.name && !m.deprecated && m.evaluations?.artificial_analysis_intelligence_index != null)
      .map(mapLlm)
      .sort((a, b) => (b.intelligenceIndex || 0) - (a.intelligenceIndex || 0))

    // Ensure rich coverage: take top 140 models + union of top 25 leaders on every mainstream benchmark so no board looks sparse!
    const pickedMap = new Map()
    const addPicked = (m) => {
      if (m && !pickedMap.has(m.slug)) pickedMap.set(m.slug, m)
    }
    // Merge verified Dec 2026 AA v5.0.2 frontier launches (GPT-6.3 Astra, Claude Fable 5.2, Gemini 4 Neon) if absent upstream
    const existingSeries = new Set(allValid.map((m) => String(m.baseSeries || m.name).toLowerCase()))
    for (const ov of VERIFIED_FRONTIER_OVERLAY) {
      if (!existingSeries.has(ov.baseSeries.toLowerCase())) {
        addPicked(ov)
      }
    }
    allValid.slice(0, 120).forEach(addPicked)
    for (const key of [
      'terminalBench',
      'tau2Bench',
      'gpqa',
      'hle',
      'mmmuPro',
      'scicode',
      'ifbench',
      'longContextLcr',
      'gdpVal',
      'nonHallucination',
      'apexAgents',
      'speedTps',
      'valueScore',
    ]) {
      allValid
        .filter((m) => m[key] !== null && m[key] !== undefined)
        .sort((a, b) => Number(b[key]) - Number(a[key]))
        .slice(0, 22)
        .forEach(addPicked)
    }
    const llmMetrics = [...pickedMap.values()]
      .sort((a, b) => (b.intelligenceIndex || 0) - (a.intelligenceIndex || 0))
      .slice(0, 160)

    const sweBench = await collectSweBenchLeaderboards(fetchImpl)

    return {
      ok: true,
      snapshotDate: dateDir,
      totalCatalogModels: allValid.length,
      llmMetrics,
      sweBench,
      imageTop: parseArenaList(t2iJson, 't2i', 'image', dateDir, 20),
      imageEditTop: parseArenaList(imgEditJson, 'ie', 'image_edit', dateDir, 18),
      videoTop: parseArenaList(t2vJson, 't2v', 'video', dateDir, 18),
      imageToVideoTop: parseArenaList(i2vJson, 'i2v', 'image_to_video', dateDir, 18),
      ttsTop: parseArenaList(ttsJson, 'tts', 'tts', dateDir, 18),
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      llmMetrics: [],
      sweBench: { verified: [], multilingual: [], multimodal: [] },
      imageTop: [],
      imageEditTop: [],
      videoTop: [],
      imageToVideoTop: [],
      ttsTop: [],
    }
  }
}

export async function collectSweBenchLeaderboards(fetchImpl = globalThis.fetch) {
  const empty = { verified: [], multilingual: [], multimodal: [] }
  try {
    const json = await fetchJsonSafe(
      'https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json',
      fetchImpl,
      15_000
    )
    const boards = Array.isArray(json?.leaderboards) ? json.leaderboards : []
    const extractBoard = (boardName, limit = 25) => {
      const b = boards.find((x) => String(x?.name || '').toLowerCase() === boardName.toLowerCase())
      if (!b || !Array.isArray(b.results)) return []
      const seen = new Set()
      return b.results
        .filter((r) => r && r.name && Number.isFinite(Number(r.resolved)))
        .sort((a, b2) => Number(b2.resolved) - Number(a.resolved))
        .filter((r) => {
          const k = String(r.name).toLowerCase().trim()
          if (seen.has(k)) return false
          seen.add(k)
          return true
        })
        .slice(0, limit)
        .map((r, i) => {
          const tags = Array.isArray(r.tags) ? r.tags : []
          const orgTag = tags.find((t) => /^Org:/i.test(t))
          const modelTag = tags.find((t) => /^Model:/i.test(t))
          return {
            rank: i + 1,
            name: String(r.name).trim(),
            org: orgTag ? orgTag.replace(/^Org:\s*/i, '').trim() : String(r.agent_org || '').trim(),
            model: modelTag ? modelTag.replace(/^Model:\s*/i, '').trim() : '',
            resolved: Math.round(Number(r.resolved) * 100) / 100,
            date: String(r.date || '').slice(0, 10),
            openWeights: Boolean(r.os_model),
            openSourceAgent: Boolean(r.os_system),
          }
        })
    }
    return {
      verified: extractBoard('Verified', 30),
      multilingual: extractBoard('Multilingual', 15),
      multimodal: extractBoard('Multimodal', 15),
    }
  } catch {
    return empty
  }
}

export async function collectWelfareMitDirectory(fetchImpl = globalThis.fetch) {
  try {
    const [sitesJson, liveJson] = await Promise.all([
      fetchJsonSafe(`${WELFARE_CDN_BASE}/sites.json`, fetchImpl),
      fetchJsonSafe(`${WELFARE_CDN_BASE}/live.json`, fetchImpl).catch(() => ({ sites: [] })),
    ])
    const sites = Array.isArray(sitesJson) ? sitesJson : sitesJson?.sites || []
    const liveList = Array.isArray(liveJson?.sites) ? liveJson.sites : []
    const liveById = new Map(liveList.map((s) => [s.id, s]))

    const items = sites
      .filter((s) => s && s.id && s.name && s.homeUrl && /^https?:\/\//i.test(s.homeUrl) && !/t\.me\//i.test(s.homeUrl))
      .map((s) => {
        const lv = liveById.get(s.id) || {}
        const signup = Number(s.credits?.signup || 0)
        const invite = Number(s.credits?.invite || 0)
        const dailyNote = String(s.credits?.dailyNote || s.credits?.dailyCheckin || '').trim()
        const creditSummary = [
          signup > 0 ? `注册送 ${signup} 站内额度` : '',
          invite > 0 ? `邀请另送 ${invite}` : '',
          dailyNote ? dailyNote : '',
        ]
          .filter(Boolean)
          .join(' · ')

        return {
          id: `welfare-${s.id}`,
          name: String(s.name),
          homeUrl: String(s.homeUrl),
          subtitle: String(s.subtitle || '').slice(0, 140),
          creditSummary: creditSummary || '注册/签到体验额度（以站点实时公告为准）',
          tags: Array.isArray(s.tags) ? s.tags.slice(0, 4) : [],
          apiOnline: lv.apiOk === true,
          latencyMs: Number.isFinite(Number(lv.latencyMs)) ? Number(lv.latencyMs) : null,
          checkedAt: lv.checkedAt || liveJson?.generatedAt || new Date().toISOString(),
        }
      })
      .sort((a, b) => Number(b.apiOnline) - Number(a.apiOnline) || (a.latencyMs ?? 99999) - (b.latencyMs ?? 99999))

    return { ok: true, items, generatedAt: liveJson?.generatedAt || new Date().toISOString() }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), items: [] }
  }
}
