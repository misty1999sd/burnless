import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import {
  createSubmission,
  getMerchant7dStats,
  listSubmissions,
  listWelfareSites,
  reviewSubmission,
  safeParseJson,
} from './db.mjs'
import { buildOverviewPayload, runFullSyncToDb } from './syncService.mjs'
import { renderPageHtml } from './htmlTemplate.mjs'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

async function readJsonBody(req, maxBytes = 64 * 1024) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > maxBytes) throw new Error('PAYLOAD_TOO_LARGE')
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return {}
  return JSON.parse(raw)
}

function isValidHttpUrl(str) {
  try {
    const u = new URL(String(str || '').trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    const host = u.hostname.toLowerCase()
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local') || /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
      return false
    }
    return true
  } catch {
    return false
  }
}

async function probeSubmittedEndpoint(urlStr, fetchImpl = globalThis.fetch) {
  if (!isValidHttpUrl(urlStr)) return { checked: false, reason: '无效公网 URL' }
  const t0 = Date.now()
  try {
    const res = await fetchImpl(urlStr, {
      method: 'GET',
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(8000),
    })
    const latencyMs = Date.now() - t0
    const ct = String(res.headers.get('content-type') || '').split(';')[0]
    return {
      checked: true,
      ok: res.ok,
      httpStatus: res.status,
      latencyMs,
      contentType: ct,
    }
  } catch (err) {
    return {
      checked: true,
      ok: false,
      latencyMs: Date.now() - t0,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

async function sendStaticFile(res, filePath) {
  try {
    const buf = await fs.readFile(filePath)
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
    res.end(buf)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
  }
}

export function createRadarServer({
  db,
  config,
  benchWebDir,
  benchJsonPath,
  legacySnapshotPath = '',
  syncIntervalMinutes = 60,
  adminToken = process.env.RADAR_ADMIN_TOKEN || '',
  fetchImpl = globalThis.fetch,
}) {
  let syncInFlight = null
  let nextScheduledAt = null
  let schedulerTimer = null

  async function triggerSync() {
    if (syncInFlight) return syncInFlight
    syncInFlight = runFullSyncToDb({
      db,
      config,
      fetchImpl,
      legacySnapshotPath,
      benchJsonPath,
    }).finally(() => {
      syncInFlight = null
    })
    return syncInFlight
  }

  function startScheduler() {
    if (syncIntervalMinutes <= 0) return
    const ms = Math.max(5, syncIntervalMinutes) * 60 * 1000
    nextScheduledAt = new Date(Date.now() + ms).toISOString()
    schedulerTimer = setInterval(() => {
      nextScheduledAt = new Date(Date.now() + ms).toISOString()
      triggerSync().catch((err) => {
        console.error('[scheduler] sync failed:', err instanceof Error ? err.message : String(err))
      })
    }, ms)
    if (schedulerTimer.unref) schedulerTimer.unref()
  }

  function stopScheduler() {
    if (schedulerTimer) {
      clearInterval(schedulerTimer)
      schedulerTimer = null
    }
  }

  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1')
      const pathname = decodeURIComponent(reqUrl.pathname)
      const method = (req.method || 'GET').toUpperCase()

      // 1. Subpage: Everyday Feel Index v4 (/bench/)
      if (pathname === '/bench' || pathname.startsWith('/bench/')) {
        const rel = pathname.replace(/^\/bench\/?/, '') || 'index.html'
        const safe = path.resolve(benchWebDir, rel)
        if (!safe.startsWith(path.resolve(benchWebDir))) {
          res.writeHead(403)
          res.end('Forbidden')
          return
        }
        return sendStaticFile(res, safe)
      }

      // 2. Multi-Page Consumer HTML Routes (SSR/Initial Hydration from SQLite)
      const pageRouteMap = {
        '/': 'home',
        '/index.html': 'home',
        '/relays': 'relays',
        '/relays/': 'relays',
        '/models': 'models',
        '/models/': 'models',
        '/benchmarks': 'models',
        '/benchmarks/': 'models',
        '/learn': 'learn',
        '/learn/': 'learn',
        '/guides': 'learn',
        '/guides/': 'learn',
        '/submit': 'submit',
        '/submit/': 'submit',
      }
      if (method === 'GET' && pageRouteMap[pathname]) {
        const overview = buildOverviewPayload(db, benchJsonPath)
        const html = renderPageHtml(pageRouteMap[pathname], {
          overview,
          scheduler: {
            intervalMinutes: syncIntervalMinutes,
            syncing: Boolean(syncInFlight),
            nextScheduledAt,
          },
        })
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
        res.end(html)
        return
      }

      // 2b. Dedicated JSON APIs for Guides, AIHOT & Benchmarks
      if (method === 'GET' && (pathname === '/api/guides' || pathname === '/api/daily-curated')) {
        const overview = buildOverviewPayload(db, benchJsonPath)
        return sendJson(res, 200, {
          usdToCny: overview.usdToCny,
          officialGuides: overview.officialGuides,
          dailyCurated: overview.dailyCurated,
          officialRegionComparison: overview.officialRegionComparison,
          changelog: overview.changelog,
        })
      }

      if (method === 'GET' && pathname === '/api/aihot') {
        const overview = buildOverviewPayload(db, benchJsonPath)
        const aihot = overview.dailyCurated?.aihot || {
          ok: false,
          sourceName: 'AIHOT',
          sourceUrl: 'https://aihot.news',
          daily: null,
          hotTopics: [],
          items: [],
        }
        const category = (reqUrl.searchParams.get('category') || '').trim().toLowerCase()
        const q = (reqUrl.searchParams.get('q') || '').trim().toLowerCase()
        let items = Array.isArray(aihot.items) ? aihot.items : []
        if (category && category !== 'all') {
          items = items.filter((it) => String(it.category || '').toLowerCase() === category)
        }
        if (q) {
          items = items.filter(
            (it) =>
              String(it.title || '').toLowerCase().includes(q) ||
              String(it.summary || '').toLowerCase().includes(q) ||
              String(it.sourceName || '').toLowerCase().includes(q)
          )
        }
        return sendJson(res, 200, {
          ...aihot,
          count: items.length,
          items,
        })
      }

      if (method === 'GET' && pathname === '/api/benchmarks') {
        const overview = buildOverviewPayload(db, benchJsonPath)
        return sendJson(res, 200, {
          sotaMatrix: overview.sotaMatrix,
          aaBenchSnapshot: overview.aaBenchSnapshot,
          lastSyncedAt: overview.lastSyncedAt,
        })
      }

      // 3. REST API: GET /api/overview
      if (method === 'GET' && pathname === '/api/overview') {
        const overview = buildOverviewPayload(db, benchJsonPath)
        return sendJson(res, 200, {
          ...overview,
          scheduler: {
            intervalMinutes: syncIntervalMinutes,
            syncing: Boolean(syncInFlight),
            nextScheduledAt,
          },
        })
      }

      // 4. REST API: GET /api/merchants
      if (method === 'GET' && pathname === '/api/merchants') {
        const kind = reqUrl.searchParams.get('kind') || ''
        const sort = reqUrl.searchParams.get('sort') || 'stability'
        let sql = "SELECT * FROM merchants WHERE status = 'approved'"
        const params = []
        if (kind === 'relay' || kind === 'cardshop' || kind === 'official') {
          sql += ' AND kind = ?'
          params.push(kind)
        }
        sql +=
          sort === 'items'
            ? ' ORDER BY active_item_count DESC, stability_score DESC'
            : ' ORDER BY stability_score DESC, active_item_count DESC'

        const rows = db.prepare(sql).all(...params).map((m) => {
          const stats = getMerchant7dStats(db, m.id)
          return {
            id: m.id,
            kind: m.kind,
            name: m.name,
            homepage: m.homepage,
            engine: m.engine,
            endpointUrl: m.endpoint_url,
            paymentMethods: safeParseJson(m.payment_methods, []),
            warrantyPolicy: m.warranty_policy,
            regionNote: m.region_note,
            pricingTransparent: Boolean(m.pricing_transparent),
            stabilityScore: m.stability_score,
            stabilityTier: m.stability_tier,
            stabilityReasons: safeParseJson(m.stability_reasons, []),
            uptime7d: m.uptime_7d,
            avgLatencyMs: m.avg_latency_ms,
            activeItemCount: m.active_item_count,
            lastStatus: m.last_status,
            lastError: m.last_error,
            lastProbedAt: m.last_probed_at,
            probePoints: stats.recentPoints,
          }
        })
        return sendJson(res, 200, { count: rows.length, merchants: rows })
      }

      // 5. REST API: GET /api/offers (Strictly Cleaned Subscription & Card-Shop Offers with vendor, risk & price filters)
      if (method === 'GET' && pathname === '/api/offers') {
        const category = reqUrl.searchParams.get('category') || ''
        const vendor = reqUrl.searchParams.get('vendor') || ''
        const merchantId = reqUrl.searchParams.get('merchant_id') || ''
        const delivery = reqUrl.searchParams.get('delivery_tier') || ''
        const tierKey = reqUrl.searchParams.get('tier_key') || ''
        const riskTier = reqUrl.searchParams.get('risk_tier') || ''
        const maxPrice = Number(reqUrl.searchParams.get('max_price'))
        const q = (reqUrl.searchParams.get('q') || '').trim().toLowerCase()
        const inStockOnly = reqUrl.searchParams.get('in_stock') !== '0'
        const includeNoise = reqUrl.searchParams.get('include_noise') === '1'
        const sort = reqUrl.searchParams.get('sort') || 'price'

        let sql = 'SELECT * FROM account_offers WHERE 1=1'
        const params = []
        if (!includeNoise) {
          sql += ' AND is_clean_comparable = 1'
        }
        if (inStockOnly) {
          sql += ' AND in_stock = 1'
        }
        if (category && category !== 'all') {
          if (category === 'chatgpt') {
            sql += " AND category IN ('chatgpt', 'codex')"
          } else if (category === 'creative') {
            sql += " AND category IN ('creative', 'aux', 'other')"
          } else {
            sql += ' AND category = ?'
            params.push(category)
          }
        }
        if (vendor && vendor !== 'all') {
          sql += ' AND LOWER(vendor) = ?'
          params.push(vendor.toLowerCase())
        }
        if (merchantId && merchantId !== 'all') {
          sql += ' AND merchant_id = ?'
          params.push(merchantId)
        }
        if (delivery && delivery !== 'all') {
          sql += ' AND delivery_tier = ?'
          params.push(delivery)
        }
        if (tierKey && tierKey !== 'all') {
          sql += ' AND tier_key = ?'
          params.push(tierKey)
        }
        if (riskTier === 'stable' || riskTier === 'caution' || riskTier === 'elevated') {
          sql += ' AND risk_tier = ?'
          params.push(riskTier)
        } else if (riskTier === 'safe_or_caution') {
          sql += " AND risk_tier IN ('stable', 'caution')"
        }
        if (Number.isFinite(maxPrice) && maxPrice > 0) {
          sql += ' AND price_cny <= ?'
          params.push(maxPrice)
        }
        if (q) {
          sql += ' AND (LOWER(title) LIKE ? OR LOWER(product) LIKE ? OR LOWER(merchant_name) LIKE ? OR LOWER(vendor) LIKE ?)'
          const like = `%${q}%`
          params.push(like, like, like, like)
        }

        sql +=
          sort === 'risk'
            ? ' ORDER BY risk_score DESC, price_cny ASC LIMIT 1200'
            : sort === 'price_desc'
              ? ' ORDER BY price_cny DESC, risk_score DESC LIMIT 1200'
              : ' ORDER BY in_stock DESC, price_cny ASC, risk_score DESC LIMIT 1200'

        const offers = db.prepare(sql).all(...params).map((o) => ({
          id: o.id,
          merchantId: o.merchant_id,
          merchantName: o.merchant_name,
          sourceType: o.source_type,
          title: o.title,
          product: o.product,
          tierKey: o.tier_key,
          category: o.category,
          vendor: o.vendor,
          deliveryTier: o.delivery_tier,
          deliveryLabel: o.delivery_label,
          isCleanComparable: Boolean(o.is_clean_comparable),
          priceCny: o.price_cny,
          originalPrice: o.original_price,
          officialRefCny: o.official_ref_cny,
          priceDeviationPct: o.price_deviation_pct,
          billingCycle: o.billing_cycle,
          inStock: Boolean(o.in_stock),
          stockCount: o.stock_count,
          stockText: o.stock_text,
          warranty: o.warranty,
          riskScore: o.risk_score,
          riskTier: o.risk_tier,
          riskReasons: safeParseJson(o.risk_reasons, []),
          payment: o.payment,
          region: o.region,
          url: o.url,
          notes: o.notes,
          observedAt: o.observed_at,
        }))
        return sendJson(res, 200, { count: offers.length, offers })
      }

      // 6. REST API: GET /api/relays/models (exact Input / Output / Cache Read / Per-Request pricing, zero fake round guesses)
      if (method === 'GET' && pathname === '/api/relays/models') {
        const family = reqUrl.searchParams.get('family') || ''
        const provider = reqUrl.searchParams.get('provider') || ''
        const providerKind = reqUrl.searchParams.get('provider_kind') || ''
        const vendor = (reqUrl.searchParams.get('vendor') || '').trim().toLowerCase()
        const minStability = Number(reqUrl.searchParams.get('min_stability'))
        const cacheOnly = reqUrl.searchParams.get('cache_only') === '1'
        const sort = reqUrl.searchParams.get('sort') || 'blended'
        const q = (reqUrl.searchParams.get('q') || '').trim().toLowerCase()

        let sql = `
          SELECT rm.*, m.engine AS provider_engine, m.stability_score, m.stability_tier, m.last_status AS provider_status, m.uptime_7d
          FROM relay_models rm
          LEFT JOIN merchants m ON m.id = rm.provider_id
          WHERE 1=1
        `
        const params = []
        if (family && family !== 'all') {
          sql += ' AND rm.model_family = ?'
          params.push(family)
        }
        if (provider && provider !== 'all') {
          sql += ' AND rm.provider_id = ?'
          params.push(provider)
        }
        if (providerKind === 'relay' || providerKind === 'official') {
          sql += ' AND rm.provider_kind = ?'
          params.push(providerKind)
        }
        if (vendor && vendor !== 'all') {
          const vendorMap = {
            openai: "(LOWER(rm.canonical_model) LIKE '%gpt%' OR LOWER(rm.canonical_model) LIKE '%codex%' OR LOWER(rm.canonical_model) LIKE 'o3%' OR LOWER(rm.canonical_model) LIKE 'o4%' OR LOWER(rm.canonical_model) LIKE '%sora%')",
            anthropic: "LOWER(rm.canonical_model) LIKE '%claude%'",
            google: "(LOWER(rm.canonical_model) LIKE '%gemini%' OR LOWER(rm.canonical_model) LIKE '%veo%' OR LOWER(rm.canonical_model) LIKE '%banana%')",
            deepseek: "LOWER(rm.canonical_model) LIKE '%deepseek%'",
            xai: "LOWER(rm.canonical_model) LIKE '%grok%'",
            cn: "(LOWER(rm.canonical_model) LIKE '%glm%' OR LOWER(rm.canonical_model) LIKE '%kimi%' OR LOWER(rm.canonical_model) LIKE '%qwen%' OR LOWER(rm.canonical_model) LIKE '%minimax%' OR LOWER(rm.canonical_model) LIKE '%hy4%' OR LOWER(rm.canonical_model) LIKE '%seed%')",
          }
          if (vendorMap[vendor]) sql += ` AND ${vendorMap[vendor]}`
        }
        if (Number.isFinite(minStability) && minStability > 0) {
          sql += " AND (rm.provider_kind = 'official' OR COALESCE(m.stability_score, 75) >= ?)"
          params.push(minStability)
        }
        if (cacheOnly) {
          sql += ' AND rm.cached_cny_1m IS NOT NULL AND rm.cached_cny_1m > 0'
        }
        if (q) {
          sql += ' AND (LOWER(rm.model_id) LIKE ? OR LOWER(rm.canonical_model) LIKE ? OR LOWER(rm.provider_name) LIKE ?)'
          const like = `%${q}%`
          params.push(like, like, like)
        }
        const orderSql =
          sort === 'input'
            ? 'ORDER BY COALESCE(rm.input_cny_1m, rm.per_request_cny, 99999) ASC LIMIT 1200'
            : sort === 'output'
              ? 'ORDER BY COALESCE(rm.output_cny_1m, rm.per_request_cny, 99999) ASC LIMIT 1200'
              : sort === 'cached'
                ? 'ORDER BY CASE WHEN rm.cached_cny_1m IS NULL THEN 1 ELSE 0 END ASC, COALESCE(rm.cached_cny_1m, 99999) ASC, COALESCE(rm.input_cny_1m, 99999) ASC LIMIT 1200'
                : sort === 'stability'
                  ? "ORDER BY CASE WHEN rm.provider_kind = 'official' THEN 99 ELSE COALESCE(m.stability_score, 70) END DESC, COALESCE(rm.blended_cny_1m, rm.per_request_cny, 99999) ASC LIMIT 1200"
                  : 'ORDER BY COALESCE(rm.blended_cny_1m, rm.per_request_cny, 99999) ASC LIMIT 1200'
        sql += ` ${orderSql}`

        const usdToCny = Number(config?.usdToCny) || 7.25
        const officialInputMap = new Map()
        for (const row of db
          .prepare("SELECT canonical_model, input_cny_1m FROM relay_models WHERE provider_kind = 'official' AND input_cny_1m IS NOT NULL AND input_cny_1m > 0")
          .all()) {
          const k = String(row.canonical_model || '').toLowerCase()
          if (k && !officialInputMap.has(k)) officialInputMap.set(k, Number(row.input_cny_1m))
        }

        const extractMultiplier = (r) => {
          const note = String(r.note || '')
          if (r.provider_kind === 'official') {
            return { value: 1, label: '1.00×', sub: '官方原价', tone: 'muted' }
          }
          const fmtMultNum = (n) => (n < 0.01 ? Number(n.toFixed(4)) : n < 0.1 ? Number(n.toFixed(3)) : Number(n.toFixed(2)))
          const sub2Match = note.match(/\(([\d.]+)×\)/)
          if (sub2Match) {
            const mult = Number(sub2Match[1])
            if (Number.isFinite(mult) && mult > 0) {
              const vsOff = Math.round((mult / usdToCny) * 100000) / 100000
              const disp = fmtMultNum(mult)
              return {
                value: vsOff,
                label: `${disp}×`,
                sub: `分组 · ¥${disp}/刀`,
                tone: mult <= 1 ? 'ok' : mult <= 3.5 ? 'muted' : 'warn',
              }
            }
          }
          const newApiRateMatch = note.match(/汇率\s*¥([\d.]+)\/\$1/)
          if (newApiRateMatch) {
            const rate = Number(newApiRateMatch[1])
            if (Number.isFinite(rate) && rate > 0) {
              const ratio = Math.round((rate / usdToCny) * 1000) / 1000
              return {
                value: ratio,
                label: `${ratio < 0.1 ? ratio.toFixed(3) : ratio.toFixed(2)}×`,
                sub: `¥${Number(rate.toFixed(2))}/刀`,
                tone: ratio <= 0.55 ? 'ok' : ratio <= 1.05 ? 'muted' : 'warn',
              }
            }
          }
          const offIn = officialInputMap.get(String(r.canonical_model || '').toLowerCase())
          if (offIn && Number(r.input_cny_1m) > 0) {
            const ratio = Math.round((Number(r.input_cny_1m) / offIn) * 100) / 100
            if (Number.isFinite(ratio) && ratio > 0 && ratio < 20) {
              return {
                value: ratio,
                label: `${ratio.toFixed(2)}×`,
                sub: '对比官价',
                tone: ratio <= 0.65 ? 'ok' : ratio <= 1.08 ? 'muted' : 'warn',
              }
            }
          }
          if (r.provider_id === 'openrouter') {
            return { value: 1, label: '1.00×', sub: `¥${usdToCny}/刀`, tone: 'muted' }
          }
          return { value: null, label: '直结', sub: 'CNY 标价', tone: 'muted' }
        }

        let models = db.prepare(sql).all(...params).map((r) => {
          const mult = extractMultiplier(r)
          return {
            id: r.id,
            providerId: r.provider_id,
            providerName: r.provider_name,
            providerKind: r.provider_kind,
            providerEngine: r.provider_engine || (r.provider_kind === 'official' ? 'official' : 'relay'),
            providerStatus: r.provider_status || 'ok',
            providerStability: r.stability_score ?? (r.provider_kind === 'official' ? 98 : 75),
            providerStabilityTier: r.stability_tier || (r.provider_kind === 'official' ? 'stable' : 'caution'),
            uptime7d: r.uptime_7d ?? r.availability_7d,
            model: r.model_id,
            canonicalModel: r.canonical_model,
            modelFamily: r.model_family,
            category: r.category,
            inputCnyPer1M: r.input_cny_1m,
            outputCnyPer1M: r.output_cny_1m,
            cachedCnyPer1M: r.cached_cny_1m,
            blendedCnyPer1M: r.blended_cny_1m,
            perRequestCny: r.per_request_cny,
            unit: r.unit,
            contextWindow: r.context_window,
            multiplierValue: mult.value,
            multiplierLabel: mult.label,
            multiplierSub: mult.sub,
            multiplierTone: mult.tone,
            paymentMethods: safeParseJson(r.payment_methods, []),
            homepage: r.homepage,
            note: r.note,
            observedAt: r.observed_at,
          }
        })
        if (sort === 'multiplier') {
          models = models.sort((a, b) => {
            const av = a.multiplierValue ?? 999
            const bv = b.multiplierValue ?? 999
            if (av !== bv) return av - bv
            return (a.blendedCnyPer1M ?? a.perRequestCny ?? 99999) - (b.blendedCnyPer1M ?? b.perRequestCny ?? 99999)
          })
        }
        return sendJson(res, 200, { count: models.length, models })
      }

      // 6b. REST API: GET /api/welfare (MIT open-source free-credit coding relays)
      if (method === 'GET' && pathname === '/api/welfare') {
        const sites = listWelfareSites(db)
        return sendJson(res, 200, { count: sites.length, sites })
      }

      // 7. REST API: GET /api/history (Real SQLite time-series for price curves & probe logs)
      if (method === 'GET' && pathname === '/api/history') {
        const entityType = reqUrl.searchParams.get('entity_type') || 'account_tier'
        const entityKey = reqUrl.searchParams.get('entity_key') || 'chatgpt-plus'
        const merchantId = reqUrl.searchParams.get('merchant_id') || ''

        if (merchantId) {
          const stats = getMerchant7dStats(db, merchantId)
          return sendJson(res, 200, { merchantId, ...stats })
        }
        const points = db
          .prepare(
            `SELECT price_cny, merchant_id, in_stock, recorded_at
             FROM price_history
             WHERE entity_type = ? AND entity_key = ?
             ORDER BY recorded_at ASC
             LIMIT 90`
          )
          .all(entityType, entityKey)
        return sendJson(res, 200, { entityType, entityKey, points })
      }

      // 8. REST API: Merchant Self-Service Submission Queue (POST & GET /api/submissions)
      if (method === 'GET' && pathname === '/api/submissions') {
        const items = listSubmissions(db, { includeContact: false })
        return sendJson(res, 200, { count: items.length, submissions: items })
      }

      if (method === 'POST' && pathname === '/api/submissions') {
        const body = await readJsonBody(req)
        const kind = body.kind === 'relay' || body.kind === 'cardshop' ? body.kind : ''
        const name = String(body.name || '').trim().slice(0, 60)
        const homepage = String(body.homepage || '').trim().slice(0, 200)
        const pricingEndpoint = String(body.pricingEndpoint || '').trim().slice(0, 240)
        const engineHint = String(body.engineHint || '').trim().slice(0, 40)
        const paymentMethods = String(body.paymentMethods || '').trim().slice(0, 80)
        const warrantyPolicy = String(body.warrantyPolicy || '').trim().slice(0, 160)
        const contact = String(body.contact || '').trim().slice(0, 100)
        const notes = String(body.notes || '').trim().slice(0, 300)

        if (!kind || name.length < 2 || !isValidHttpUrl(homepage)) {
          return sendJson(res, 400, {
            ok: false,
            error: '请填写完整的商家类型（中转站/号商）、商家名称与有效公网主页地址（https://...）。',
          })
        }
        if (pricingEndpoint && !isValidHttpUrl(pricingEndpoint)) {
          return sendJson(res, 400, { ok: false, error: '公开价目接口地址必须为有效公网 HTTP/HTTPS 链接。' })
        }

        const probeTarget = pricingEndpoint || homepage
        const probePreview = body.skipProbe ? { checked: false } : await probeSubmittedEndpoint(probeTarget, fetchImpl)
        const id = createSubmission(db, {
          kind,
          name,
          homepage,
          pricingEndpoint,
          engineHint,
          paymentMethods,
          warrantyPolicy,
          contact,
          notes,
          probePreview,
        })
        return sendJson(res, 201, {
          ok: true,
          id,
          status: 'pending',
          probePreview,
          message: '入驻申请已写入数据库待审核队列，审核通过后将纳入定时抓取与稳健度监测。',
        })
      }

      // 9. REST API: Admin review submission
      const reviewMatch = pathname.match(/^\/api\/admin\/submissions\/(\d+)\/review$/)
      if (method === 'POST' && reviewMatch) {
        if (adminToken) {
          const authHeader = String(req.headers['x-admin-token'] || req.headers.authorization || '').replace(/^Bearer\s+/i, '')
          if (authHeader !== adminToken) {
            return sendJson(res, 401, { ok: false, error: 'Unauthorized' })
          }
        }
        const body = await readJsonBody(req)
        const updated = reviewSubmission(db, Number(reviewMatch[1]), {
          status: body.status,
          reviewNote: body.reviewNote || '',
        })
        if (!updated) return sendJson(res, 404, { ok: false, error: 'Submission not found' })
        return sendJson(res, 200, { ok: true, id: Number(reviewMatch[1]), status: body.status })
      }

      // 10. REST API: Manual trigger sync (POST /api/sync)
      if (method === 'POST' && pathname === '/api/sync') {
        const overview = await triggerSync()
        return sendJson(res, 200, { ok: true, syncedAt: overview.lastSyncedAt, summary: overview.summary })
      }

      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: 'Not Found' }))
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }))
    }
  })

  return { server, triggerSync, startScheduler, stopScheduler }
}
