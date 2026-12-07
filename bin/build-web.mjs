#!/usr/bin/env node
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { openRadarDb, safeParseJson } from '../src/db.mjs'
import { buildOverviewPayload } from '../src/syncService.mjs'
import { renderPageHtml } from '../src/htmlTemplate.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

function extractRelayMultiplier(r, usdToCny, officialInputMap) {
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

function exportStaticDataBundles(db, overview) {
  const usdToCny = Number(overview?.usdToCny) || 7.25

  // 1. Offers bundle (matching /api/offers shape)
  const offers = db
    .prepare(
      `SELECT ao.*, m.stability_score AS merchant_stability
       FROM account_offers ao
       LEFT JOIN merchants m ON m.id = ao.merchant_id
       WHERE ao.merchant_id != 'official-baseline'
       ORDER BY ao.price_cny ASC`
    )
    .all()
    .map((r) => ({
      id: r.id,
      merchantId: r.merchant_id,
      merchantName: r.merchant_name,
      merchantStability: r.merchant_stability,
      title: r.title,
      vendor: r.vendor,
      category: r.category,
      product: r.product,
      tierKey: r.tier_key,
      deliveryTier: r.delivery_tier,
      deliveryLabel: r.delivery_label,
      billingCycle: r.billing_cycle,
      priceCny: r.price_cny,
      officialRefCny: r.official_ref_cny,
      priceDeviationPct: r.price_deviation_pct,
      inStock: r.in_stock === 1,
      stockText: r.stock_text,
      warranty: r.warranty,
      payment: r.payment,
      url: r.url,
      isCleanComparable: r.is_clean_comparable === 1,
      riskScore: r.risk_score,
      riskTier: r.risk_tier,
    }))

  // 2. Merchants bundle (cardshops + relays with recent probe points)
  const buildMerchantList = (kind) =>
    db
      .prepare(
        `SELECT * FROM merchants
         WHERE kind = ? AND status = 'approved'
         ORDER BY CASE WHEN last_status = 'ok' THEN 0 ELSE 1 END ASC, stability_score DESC, active_item_count DESC`
      )
      .all(kind)
      .map((m) => {
        const pts = db
          .prepare('SELECT status, probed_at FROM probe_logs WHERE merchant_id = ? ORDER BY probed_at DESC LIMIT 16')
          .all(m.id)
          .reverse()
          .map((p) => ({ ok: p.status === 'ok', t: p.probed_at }))
        return {
          id: m.id,
          kind: m.kind,
          name: m.name,
          homepage: m.homepage,
          engine: m.engine,
          paymentMethods: safeParseJson(m.payment_methods, []),
          warrantyPolicy: m.warranty_policy,
          pricingTransparent: m.pricing_transparent === 1,
          stabilityScore: m.stability_score,
          stabilityTier: m.stability_tier,
          uptime7d: m.uptime_7d,
          avgLatencyMs: m.avg_latency_ms,
          activeItemCount: m.active_item_count,
          lastStatus: m.last_status,
          probePoints: pts,
        }
      })

  const merchants = {
    cardshops: buildMerchantList('cardshop'),
    relays: buildMerchantList('relay'),
  }

  // 3. Relay models bundle (matching /api/relays/models shape with normalized multiplier)
  const officialInputMap = new Map()
  for (const row of db
    .prepare("SELECT canonical_model, input_cny_1m FROM relay_models WHERE provider_kind = 'official' AND input_cny_1m IS NOT NULL AND input_cny_1m > 0")
    .all()) {
    const k = String(row.canonical_model || '').toLowerCase()
    if (k && !officialInputMap.has(k)) officialInputMap.set(k, Number(row.input_cny_1m))
  }

  const relayModels = db
    .prepare(
      `SELECT rm.*, m.stability_score, m.stability_tier, m.uptime_7d, m.last_status AS provider_status, m.engine AS provider_engine
       FROM relay_models rm
       LEFT JOIN merchants m ON m.id = rm.provider_id
       ORDER BY COALESCE(rm.blended_cny_1m, rm.per_request_cny, 99999) ASC`
    )
    .all()
    .map((r) => {
      const mult = extractRelayMultiplier(r, usdToCny, officialInputMap)
      return {
        id: r.id,
        providerId: r.provider_id,
        providerName: r.provider_name,
        providerKind: r.provider_kind,
        providerEngine: r.provider_engine || (r.provider_kind === 'official' ? 'official' : 'relay'),
        providerStatus: r.provider_status || 'ok',
        providerStability: r.stability_score ?? (r.provider_kind === 'official' ? 98 : 75),
        model: r.model_id,
        canonicalModel: r.canonical_model,
        modelFamily: r.model_family,
        category: r.category,
        inputCnyPer1M: r.input_cny_1m,
        outputCnyPer1M: r.output_cny_1m,
        cachedCnyPer1M: r.cached_cny_1m,
        blendedCnyPer1M: r.blended_cny_1m,
        perRequestCny: r.per_request_cny,
        multiplierValue: mult.value,
        multiplierLabel: mult.label,
        multiplierSub: mult.sub,
        multiplierTone: mult.tone,
        homepage: r.homepage,
        note: r.note,
      }
    })

  return { offers, merchants, relayModels }
}

async function main() {
  const dbPath = process.env.RADAR_DB_PATH || path.join(ROOT, 'data', 'radar.db')
  const benchJson = path.resolve(ROOT, '..', 'absurd-bench', 'results', 'leaderboard.json')
  const db = openRadarDb(dbPath)
  const overview = buildOverviewPayload(db, benchJson)
  const bundles = exportStaticDataBundles(db, overview)
  db.close()

  const webDir = path.join(ROOT, 'web')
  const dataDir = path.join(webDir, 'data')
  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(path.join(webDir, '.nojekyll'), '', 'utf8')

  // Remove obsolete legacy HTML pages if present
  for (const stale of ['benchmarks.html', 'guides.html']) {
    await fs.rm(path.join(webDir, stale), { force: true })
  }

  const pages = [
    ['home', 'index.html'],
    ['relays', 'relays.html'],
    ['models', 'models.html'],
    ['learn', 'learn.html'],
    ['submit', 'submit.html'],
  ]
  for (const [key, filename] of pages) {
    const outPath = path.join(webDir, filename)
    await fs.writeFile(outPath, renderPageHtml(key, { overview, staticMode: true }), 'utf8')
    console.log(`Built ${outPath}`)
  }

  await fs.writeFile(
    path.join(dataDir, 'offers.json'),
    JSON.stringify({ updatedAt: overview.lastSyncedAt, count: bundles.offers.length, offers: bundles.offers }),
    'utf8'
  )
  await fs.writeFile(
    path.join(dataDir, 'merchants.json'),
    JSON.stringify({ updatedAt: overview.lastSyncedAt, ...bundles.merchants }),
    'utf8'
  )
  await fs.writeFile(
    path.join(dataDir, 'relay-models.json'),
    JSON.stringify({ updatedAt: overview.lastSyncedAt, count: bundles.relayModels.length, models: bundles.relayModels }),
    'utf8'
  )
  await fs.writeFile(
    path.join(dataDir, 'aihot.json'),
    JSON.stringify(overview.dailyCurated?.aihot || { ok: false, items: [], hotTopics: [] }),
    'utf8'
  )
  console.log(
    `Exported static JSON bundles: offers=${bundles.offers.length}, cardshops=${bundles.merchants.cardshops.length}, relays=${bundles.merchants.relays.length}, relayModels=${bundles.relayModels.length}`
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
