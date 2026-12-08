import test from 'node:test'
import assert from 'node:assert/strict'
import { parseTelegramPublicHtml } from '../src/collectors/telegramCollector.mjs'
import {
  parseCardShopJsonFeed,
  parseSchemaJsonLd,
  parseDujiaokaCardBodyHtml,
  parseDujiaokaCartzillaHtml,
  parseDujiaokaHyperHtml,
  parseZblogXcCardHtml,
  parseXiaoheiwanHtml,
  parseDgtSellHtml,
  parseRisemingHtml,
  parseYaoyaoHtml,
  parseRegexPricesHtml,
  parseAcgFakaCommodities,
  parseLianDongGoods,
  parseCatfkGoods,
  parse16688Goods,
  isAiRelevantListing,
} from '../src/collectors/cardShopCollector.mjs'
import { parseXApiTweets } from '../src/collectors/xFeedCollector.mjs'
import { collect66codeRelay, parseNewApiPricingPayload, parseSub2ApiPlazaPayload } from '../src/collectors/relayApiCollector.mjs'
import { calculateMonthlyComparison } from '../src/calculator.mjs'
import { renderPageHtml, renderNavigationAppHtml, renderPriceRadarHtml } from '../src/htmlTemplate.mjs'
import { cleanAndClassifyOffer, canonicalizeModelMeta, computeMerchantStability, computeOfferRisk } from '../src/cleanerAndRisk.mjs'
import { openRadarDb, recordProbeLog, getMerchant7dStats, createSubmission, listSubmissions, reviewSubmission, replaceRelayModelsForProvider } from '../src/db.mjs'
import { buildConsumerSotaBundle } from '../src/sotaAggregator.mjs'
import { collectOfficialGuides } from '../src/collectors/officialGuideCollector.mjs'
import { parseYoutubeAtomXml, collectAihotFeed } from '../src/collectors/dailyCuratedCollector.mjs'
import { createRadarServer } from '../src/server.mjs'

test('telegramCollector extracts CNY, USD, and li prices from public t.me/s HTML', () => {
  const sampleHtml = `
    <div class="tgme_widget_message_wrap">
      <div class="tgme_widget_message_text">ChatGPT Plus 独享代充 ¥155/月，30天质保，支持支付宝</div>
      <a href="https://t.me/demo/101"><time datetime="2026-12-04T01:00:00+00:00"></time></a>
    </div>
    <div class="tgme_widget_message_wrap">
      <div class="tgme_widget_message_text">gpt-image 轻享生图 5厘一张，USDT 充值可用</div>
      <a href="https://t.me/demo/102"><time datetime="2026-12-04T02:00:00+00:00"></time></a>
    </div>
  `
  const offers = parseTelegramPublicHtml(sampleHtml, { username: 'demo', label: 'TG Demo' }, 7.25)
  assert.equal(offers.length, 2)
  assert.equal(offers[0].priceCny, 0.005)
  assert.equal(offers[1].product, 'ChatGPT Plus')
  assert.equal(offers[1].priceCny, 155)
  assert.equal(offers[1].form, '独享代充')
})

test('cardShopCollector filters non-AI noise and tutorials cleanly', () => {
  assert.equal(isAiRelevantListing('ChatGPT Plus 菲区正规代充'), true)
  assert.equal(isAiRelevantListing('Netflix 4K 独享月卡'), false)
  assert.equal(isAiRelevantListing('Claude Code 进阶教程·CLAUDE.md'), false)
  assert.equal(isAiRelevantListing('科研专线独享 · 美国固定IP'), false)
})

test('cardShopCollector JSON-LD engine parses ItemList & Service arrays', () => {
  const html = `
    <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"ItemList","itemListElement":[
        {"@type":"ListItem","position":1,"item":{"@type":"Product","name":"ChatGPT Plus 官方代充","url":"https://shop.test/p/1","description":"30天质保正规苹果代充","offers":{"@type":"Offer","price":"148","priceCurrency":"CNY","availability":"https://schema.org/InStock"}}},
        {"@type":"ListItem","position":2,"item":{"@type":"Service","name":"Claude Pro 成品号月卡","url":"https://shop.test/p/2","offers":{"@type":"Offer","price":"20","priceCurrency":"USD","availability":"https://schema.org/OutOfStock"}}}
      ]}
    </script>
  `
  const offers = parseSchemaJsonLd(html, { id: 'ld', name: 'LDShop', url: 'https://shop.test/' }, 7.25)
  assert.equal(offers.length, 2)
  assert.equal(offers[0].product, 'ChatGPT Plus')
  assert.equal(offers[0].priceCny, 148)
  assert.equal(offers[0].inStock, true)
  assert.equal(offers[0].riskLevel, 'low')
  assert.equal(offers[1].product, 'Claude Pro')
  assert.equal(offers[1].priceCny, 145)
  assert.equal(offers[1].inStock, false)
})

test('cardShopCollector Dujiaoka engines (cardbody / cartzilla / hyper) extract price, stock & buy links', () => {
  const cbHtml = `
    <div class="card-body">
      <h6 class="card-title">Codex接码一次（美国实体卡）</h6>
      <p class="card-text">仅支持兑换一次</p>
      <div><small>¥</small>59</div>
      <h6><small>库存：现货充足</small></h6>
      <a href="https://tuzi.test/buy/320">下单</a>
    </div>
  `
  const cb = parseDujiaokaCardBodyHtml(cbHtml, { id: 'cb', name: 'CBShop', url: 'https://tuzi.test/' })
  assert.equal(cb.length, 1)
  assert.equal(cb[0].category, 'chatgpt')
  assert.equal(cb[0].vendor, 'OpenAI')
  assert.equal(cb[0].priceCny, 59)
  assert.equal(cb[0].inStock, true)

  const czHtml = `
    <div class="product-card">
      <a href="https://s.test/buy/32"><span id="two-line-clamp">【租用】ChatGPT Plus 8人共享30天</span></a>
      <div class="h6 mb-1">￥24.90</div>
      <div>库存：136</div>
    </div>
  `
  const cz = parseDujiaokaCartzillaHtml(czHtml, { id: 'cz', name: 'CZShop', url: 'https://s.test/' })
  assert.equal(cz.length, 1)
  assert.equal(cz[0].form, '合租拼车')
  assert.equal(cz[0].stockCount, 136)
  assert.equal(cz[0].priceCny, 24.9)

  const hyHtml = `
    <a href="https://h.test/buy/8" class="home-card">
      <p class="name">ChatGPT Plus 合租月卡</p>
      <div class="price">¥<b>65.00</b></div>
    </a>
  `
  const hy = parseDujiaokaHyperHtml(hyHtml, { id: 'hy', name: 'HYShop', url: 'https://h.test/' })
  assert.equal(hy.length, 1)
  assert.equal(hy[0].priceCny, 65)
})

test('cardShopCollector specialized SSR engines (zblog-xccard / xiaoheiwan / dgtsell / riseming / yaoyao / html-pattern)', () => {
  const xc = parseZblogXcCardHtml(
    `<li class="uiui-card"><a class="uiui-card__link" href="https://a.test/48.html"><h3 class="uiui-card__title">质保30天 个人GPT Plus正规代充</h3><p class="uiui-card__sub">正规苹果订阅</p><span class="uiui-price"><small>¥</small>169.00</span><span class="uiui-stock">有货</span></a></li>`,
    { id: 'xc', name: 'XCShop', url: 'https://a.test/' }
  )
  assert.equal(xc.length, 1)
  assert.equal(xc[0].priceCny, 169)

  const xhw = parseXiaoheiwanHtml(
    `<a href="/product/gpt-plus" aria-label="【菲区】ChatGPT Plus 一个月会员自助充值激活码，¥158，查看详情"></a>`,
    { id: 'xhw', name: 'XHW', url: 'https://xhw.test/' }
  )
  assert.equal(xhw.length, 1)
  assert.equal(xhw[0].region, '菲区')
  assert.equal(xhw[0].form, '卡密CDK')
  assert.equal(xhw[0].priceCny, 158)

  const dgt = parseDgtSellHtml(
    `<a href="/products/gpt-pro5x"><h3 title="GPT PRO5X｜ChatGPT Pro 100（5倍额度）"><span>GPT PRO5X</span></h3><span class="price-text text-neutral-950"><span>¥</span><span>889</span></span></a>`,
    { id: 'dgt', name: 'DGT', url: 'https://dgt.test/products' }
  )
  assert.equal(dgt.length, 1)
  assert.equal(dgt[0].product, 'ChatGPT Pro 5x ($100)')
  assert.equal(dgt[0].priceCny, 889)

  const rm = parseRisemingHtml(
    `<a href="https://rm.test/1"><span class="sku-tag">库存100+</span><div class="sku-title">ChatGPT Plus 菲区官方直充</div><div class="sku-desc">质保30天</div><div class="sku-price"><span class="yen">¥</span><span class="num">127.32</span></div></a>`,
    { id: 'rm', name: 'RM', url: 'https://rm.test/' }
  )
  assert.equal(rm.length, 1)
  assert.equal(rm[0].priceCny, 127.32)

  const yy = parseYaoyaoHtml(
    `<div class="h2-card-tt"><div class="h2-card-br">Claude</div><h3><a href="https://kw.yy.test/item/1">Claude Pro / Max · 1 个月</a></h3><span class="h2-pr-m">¥159</span>库存 充足</div>`,
    { id: 'yy', name: 'YY', url: 'https://yy.test/' }
  )
  assert.equal(yy.length, 1)
  assert.equal(yy[0].product, 'Claude Pro')
  assert.equal(yy[0].priceCny, 159)

  const re = parseRegexPricesHtml(
    `<script>var fake="ChatGPT Plus ¥9";</script><style>.x{}</style><p>ChatGPT Plus 官方代充仅需 ¥179/月，ChatGPT Pro 200 仅需 ¥1569/月</p>`,
    {
      id: 're',
      name: 'REShop',
      url: 'https://re.test/',
      patterns: [{ title: 'ChatGPT Plus 代充', regex: 'ChatGPT\\s*Plus[^¥]{0,30}¥(\\d+)' }],
    }
  )
  assert.equal(re.length, 1)
  assert.equal(re[0].priceCny, 179)

  const acg = parseAcgFakaCommodities(
    [
      { id: 46, name: 'Claude Pro 官方直充 月卡', status: 1, price: '136.00', card_count: '充足', tags: '官方充值' },
      { id: 47, name: 'ChatGPT Plus 独享成品号', status: 1, price: '98', card_count: '已售罄', tags: '' },
      { id: 48, name: 'Netflix 4K 合租月卡', status: 1, price: '25', card_count: '充足', tags: '' },
    ],
    { id: 'onlyai', name: 'OnlyAI', url: 'https://onlyai.pro' },
    '今日推荐'
  )
  assert.equal(acg.length, 2)
  assert.equal(acg[0].priceCny, 136)
  assert.equal(acg[0].inStock, true)
  assert.equal(acg[1].priceCny, 98)
  assert.equal(acg[1].inStock, false)

  const ld = parseLianDongGoods(
    [
      { goods_key: 'k1', name: '【菲区】卡充Codex Plus CDK 官网正规充值', price: 138, link: 'https://wzyp.cn/item/k1', extend: { stock_count: 5 } },
      { goods_key: 'k2', name: '越南实卡Plus成品号', price: 30, link: 'https://wzyp.cn/item/k2', extend: { stock_count: 0 } },
    ],
    { id: 'ldxp-demo', name: 'Demo 链动', url: 'https://wzyp.cn/shop/demo' },
    'Codex直冲'
  )
  assert.equal(ld.length, 2)
  assert.equal(ld[0].priceCny, 138)
  assert.equal(ld[0].inStock, true)
  assert.equal(ld[1].inStock, false)

  const ym = parseCatfkGoods(
    [
      { goods_key: 'ym1', name: 'Gemini Ultra 20X 官方代充【质保订阅】', price: 1213.78, link: 'https://catfk.com/item/ym1', extend: { stock_count: 3 } },
    ],
    { id: 'catfk-demo', name: '山姆AI · 云猫寄售', type: 'catfk-shop', url: 'https://catfk.com/shop/4KVIPORQ' },
    'gemini/官方直充'
  )
  assert.equal(ym.length, 1)
  assert.equal(ym[0].engine, 'catfk-shop')
  assert.equal(ym[0].priceCny, 1213.78)
  assert.equal(ym[0].inStock, true)

  const s16 = parse16688Goods(
    [
      { goods_no: 'G1', name: '【IOS美】G Pro 5x 100刀会员 官充 月卡【质保订阅30天】', price: 708, stock_available_quantity: 2, stock_available_status: 'normal' },
    ],
    { id: 's16688-demo', name: 'Demo 16688', url: 'https://www.16688.com.cn/shop/DEMO' }
  )
  assert.equal(s16.length, 1)
  assert.equal(s16[0].priceCny, 708)
  assert.equal(s16[0].inStock, true)
})

test('cardShopCollector parses configurable public JSON product feeds', () => {
  const payload = {
    data: [
      { name: 'ChatGPT Plus 合租拼车 30天质保', price: 42, stock: 18, buy_url: 'https://shop.test/1' },
      { name: 'Cursor Pro 日抛试用号', price: 22, stock: 0, buy_url: 'https://shop.test/2' },
    ],
  }
  const offers = parseCardShopJsonFeed(payload, {
    id: 'shop-a',
    name: 'TestCardShop',
    fieldMap: { listPath: 'data', title: 'name', priceCny: 'price', stock: 'stock', url: 'buy_url' },
  })
  assert.equal(offers.length, 2)
  assert.equal(offers[0].form, '合租拼车')
  assert.equal(offers[0].inStock, true)
  assert.equal(offers[1].form, '日抛体验')
  assert.equal(offers[1].inStock, false)
  assert.equal(offers[1].riskLevel, 'high')
})

test('xFeedCollector parses tweet deals into CNY offers', () => {
  const tweets = [
    { id: '12345', text: 'Claude Pro annual deal $18 via partner code', created_at: '2026-12-04T00:00:00Z' },
  ]
  const offers = parseXApiTweets(tweets, { name: 'X Radar' }, 7.25)
  assert.equal(offers.length, 1)
  assert.equal(offers[0].priceCny, 130.5)
  assert.equal(offers[0].sourceType, 'x')
})

test('relayApiCollector parses both 66code and standard New-API relays accurately', async () => {
  const mockFetch = async (url) => {
    if (url.includes('pricing')) {
      return new Response(
        JSON.stringify({
          data: {
            models: [
              { model: 'claude-sonnet-5-5', billing_mode: 'token', input_price: 1.0, output_price: 5.0, official_currency: 'USD' },
              { model: 'gpt-image-2.6-flare-ent', billing_mode: 'image', per_request_price: 0.2 },
              { model: 'gpt-image-2.6-lite', billing_mode: 'image', per_request_price: 0.005 },
            ],
          },
        }),
        { status: 200 }
      )
    }
    return new Response(
      JSON.stringify({
        data: {
          items: [
            { primary_model: 'claude-sonnet-5-5', covered_models: ['claude-sonnet-5-5'], availability_7d: 100 },
            {
              primary_model: 'gpt-image-2.6-lite',
              covered_models: 'gpt-image-2-lite gpt-image-2.5-lite,gpt-image-2.6-lite gpt-image-2.6-flare-ent',
              availability_7d: 99.4,
            },
          ],
        },
      }),
      { status: 200 }
    )
  }

  const out = await collect66codeRelay(
    {
      id: '66code',
      name: '66code',
      pricingUrl: 'https://api.66code.cc/api/v1/pricing/models',
      healthUrl: 'https://api.66code.cc/api/v1/model-plaza/channel-status',
      paymentMethods: ['支付宝', 'USDT'],
      extraFixedOffers: [],
    },
    mockFetch
  )
  assert.equal(out.models.length, 3)
  assert.equal(out.models[0].availability7d, 100)
  assert.equal(out.models[1].availability7d, 99.4)
  assert.equal(out.models[2].availability7d, 99.4)

  const newApiOut = parseNewApiPricingPayload(
    {
      group_ratio: { default: 1 },
      data: [
        { model_name: 'claude-opus-4-6', quota_type: 0, model_ratio: 2.5, completion_ratio: 5, enable_groups: ['default'] },
        { model_name: 'gpt-image-2', quota_type: 1, model_price: 0.05, enable_groups: ['default'] },
      ],
    },
    { data: { price: 0.8 } },
    { id: 'xty', name: 'XTY', homepage: 'https://xty.test', paymentMethods: ['支付宝'] },
    7.25
  )
  assert.equal(newApiOut.models.length, 2)
  assert.equal(newApiOut.models[0].inputCnyPer1M, 4) // 2.5 * 2 * 0.8 = 4
  assert.equal(newApiOut.models[0].outputCnyPer1M, 20)
  assert.equal(newApiOut.models[1].category, 'image')
  assert.equal(newApiOut.models[1].perRequestCny, 0.04) // 0.05 * 0.8 = 0.04

  const sub2Out = parseSub2ApiPlazaPayload(
    {
      data: {
        groups: [
          {
            id: -1,
            name: '官方价 · ANTHROPIC',
            rate_multiplier: 1,
            models: [{ name: 'claude-fable-5', pricing: { input_price: 0.00001, output_price: 0.00005 } }],
          },
          {
            id: 8,
            name: 'Kiro分组',
            rate_multiplier: 0.1,
            models: [
              {
                name: 'claude-fable-5',
                pricing: {
                  billing_mode: 'token',
                  input_price: 0.00001,
                  output_price: 0.00005,
                  cache_write_price: 0.0000125,
                  cache_read_price: 0.000001,
                },
              },
            ],
          },
          {
            id: 9,
            name: 'Claude Max',
            rate_multiplier: 1.2,
            models: [
              {
                name: 'claude-fable-5',
                pricing: { billing_mode: 'token', input_price: 0.00001, output_price: 0.00005, cache_read_price: 0.000001 },
              },
            ],
          },
        ],
      },
    },
    { id: 'ikunai', name: 'iKun AI', homepage: 'https://ikunai.xyz', cnyPerCredit: 1, paymentMethods: ['支付宝'] }
  )
  assert.equal(sub2Out.models.length, 1)
  assert.equal(sub2Out.models[0].inputCnyPer1M, 1)
  assert.equal(sub2Out.models[0].outputCnyPer1M, 5)
  assert.equal(sub2Out.models[0].cachedCnyPer1M, 0.1)
  assert.ok(sub2Out.models[0].note.includes('Kiro分组'))
})

test('objective calculator and HTML renderer work end-to-end', () => {
  const heavyCoding = calculateMonthlyComparison({
    inputTokensM: 120,
    outputTokensM: 30,
    images1k: 0,
    modelTier: 'claude-sonnet',
  })
  assert.equal(heavyCoding.recommendation.id, 'official-sub')

  const batchImages = calculateMonthlyComparison({
    inputTokensM: 2,
    outputTokensM: 0.5,
    images1k: 2000,
    modelTier: 'deepseek',
  })
  assert.equal(batchImages.recommendation.id, 'relay-lite')
  assert.ok(batchImages.recommendation.monthlyCny < 12)

  const overviewFixture = {
    lastSyncedAt: '2026-12-06T07:00:00Z',
    usdToCny: 7.25,
    summary: { liveCardShopCount: 19, totalCardShopCount: 19, cleanOffersCount: 93, filteredNoiseCount: 151, liveRelayCount: 37, totalRelayCount: 37, relayModelsCount: 1158 },
    sotaMatrix: [],
    officialQuickLinks: [],
    officialGuides: { usdToCny: 7.25, fxLive: true, checkedAt: '2026-12-06T07:00:00Z', guides: [] },
    dailyCurated: { updatedAt: '2026-12-06T07:00:00Z', youtube: [], githubRepos: [], communityCases: [], agentPlaybooks: [] },
    aaBenchSnapshot: { snapshotDate: '2026-12-05', llmTop: [], imageTop: [], imageEditTop: [], videoTop: [], imageToVideoTop: [], ttsTop: [] },
    spotlights: [
      { tierKey: 'chatgpt-plus', label: 'ChatGPT Plus', vendor: 'OpenAI', officialRefCny: 145, dedicatedLowestCny: 90, dedicatedMerchant: 'DemoShop', dedicatedForm: '独享', dedicatedRiskScore: 90 },
    ],
    officialRegionComparison: [],
    changelog: [],
    welfareSites: [],
  }

  const homeHtml = renderPriceRadarHtml(overviewFixture)
  assert.ok(homeHtml.includes('今日稳健最低价'))
  assert.ok(homeHtml.includes('carousel-track'))
  assert.ok(homeHtml.includes('href="/relays"'))
  assert.ok(homeHtml.includes('href="/models"'))
  assert.ok(homeHtml.includes('href="/learn"'))
  assert.ok(homeHtml.includes('href="/submit"'))
  assert.ok(!homeHtml.includes('/bench/'), 'Self-made benchmark button should be removed from primary nav')
  assert.ok(!homeHtml.includes('聊 100 轮'), 'Must not contain inaccurate static 100-round estimates')

  const relayHtml = renderPageHtml('relays', { overview: overviewFixture })
  assert.ok(relayHtml.includes('缓存读 (¥/1M)'))
  assert.ok(relayHtml.includes('多维真实成本核算'))
  assert.ok(!relayHtml.includes('独立/中小站观察'))

  const modelsHtml = renderPageHtml('models', { overview: overviewFixture })
  assert.ok(modelsHtml.includes('前沿模型榜单与能力图谱'))
  assert.ok(modelsHtml.includes('科学编程 SciCode'))
  assert.ok(modelsHtml.includes('文生图 / 改图 ELO'))

  const learnHtml = renderPageHtml('learn', { overview: overviewFixture })
  assert.ok(learnHtml.includes('每日精选'))
  assert.ok(learnHtml.includes('YouTube 精选实战与官方频道'))
  assert.ok(learnHtml.includes('GitHub 极品开源 AI / Agent 项目精选'))
  assert.ok(homeHtml.includes('id="f-tier"'))
  assert.ok(homeHtml.includes('data-theme="dark"'))
  assert.ok(homeHtml.includes('氪省'))
  assert.ok(homeHtml.includes('home-banner'))
  assert.ok(relayHtml.includes('<th class="num-right">倍率</th>'))
  assert.ok(relayHtml.includes('value="multiplier"'))
  assert.ok(homeHtml.includes('OpenAI (ChatGPT / Codex)'))
  assert.ok(homeHtml.includes('data-cat="muse"'))
  assert.ok(homeHtml.includes('data-cat="domestic"'))
  assert.ok(!homeHtml.includes('16688 寄售'))

  const submitHtml = renderPageHtml('submit', { overview: overviewFixture })
  assert.ok(submitHtml.includes('商家收录'))

  const ytSample = parseYoutubeAtomXml(
    '<feed><entry><yt:videoId>abc12345</yt:videoId><title>Claude Code Tips &amp; Tricks</title><published>2026-12-05T10:00:00Z</published></entry></feed>',
    { channel: 'Anthropic', tag: '官方发布' }
  )
  assert.equal(ytSample.length, 1)
  assert.equal(ytSample[0].title, 'Claude Code Tips & Tricks')
  assert.equal(ytSample[0].url, 'https://www.youtube.com/watch?v=abc12345')
})

test('consumer SOTA bundle includes Claude Fable 5.2 & Gemini 4 with exact pricing and officialGuideCollector auto-updates FX & plans', async () => {
  const db = openRadarDb(':memory:')
  replaceRelayModelsForProvider(db, 'test-relay', [
    {
      id: 'test-relay:claude-fable-5-2',
      providerId: 'test-relay',
      providerName: 'TestRelay',
      providerKind: 'relay',
      model: 'claude-fable-5-2',
      canonicalModel: 'claude-fable-5-2',
      modelFamily: 'coding_agent',
      category: 'token',
      inputCnyPer1M: 18,
      outputCnyPer1M: 90,
      cachedCnyPer1M: 1.8,
      blendedCnyPer1M: 36,
    },
  ])
  const bundle = buildConsumerSotaBundle(db, '')
  const names = bundle.sotaMatrix.map((x) => x.modelName).join(' | ')
  assert.ok(names.includes('Claude Fable 5.2'), 'SOTA board must include Claude Fable 5.2')
  assert.ok(names.includes('Gemini 4'), 'SOTA board must include Gemini 4')
  assert.equal(bundle.officialQuickLinks.length, 6)
  const fableCard = bundle.sotaMatrix.find((x) => x.key === 'reasoning-top')
  assert.ok(fableCard.priceSummary.includes('缓存读 ¥1.8'), 'Exact API pricing must include cached read price when present')
  assert.ok(!fableCard.priceSummary.includes('聊 100 轮'))

  const mockFetch = async (url) => {
    if (url.includes('open.er-api.com')) {
      return new Response(JSON.stringify({ rates: { CNY: 7.12 }, time_last_update_utc: '2026-12-06' }), { status: 200 })
    }
    return new Response('<html>ok</html>', { status: 200 })
  }
  const guidesOut = await collectOfficialGuides(db, 7.25, mockFetch)
  assert.equal(guidesOut.usdToCny, 7.12)
  assert.equal(guidesOut.fxLive, true)
  assert.equal(guidesOut.guides.length, 6)
  assert.equal(guidesOut.guides[0].plans[0].approxCny, Math.round(20 * 7.12))
  db.close()
})

test('dirty-data SKU cleaner isolates SMS codes, impossible low prices & separates dedicated vs shared tiers', () => {
  const smsNoise = cleanAndClassifyOffer({ title: 'Codex 辅助接码一次（实体卡）', priceCny: 2.28, category: 'codex' })
  assert.equal(smsNoise.deliveryTier, 'aux_tool')
  assert.equal(smsNoise.isCleanComparable, false)

  const fakeUltra = cleanAndClassifyOffer({ title: 'Gemini Ultra 激活卡密 CDK', priceCny: 14, category: 'gemini' })
  assert.equal(fakeUltra.tierKey, 'gemini-ultra')
  assert.equal(fakeUltra.isCleanComparable, false)
  assert.ok(fakeUltra.anomalyNote.includes('显著低于'))

  const sharedPlus = cleanAndClassifyOffer({ title: 'ChatGPT Plus 8人合租拼车 30天', priceCny: 32, category: 'chatgpt' })
  assert.equal(sharedPlus.tierKey, 'chatgpt-plus')
  assert.equal(sharedPlus.deliveryTier, 'shared_pool')
  assert.equal(sharedPlus.isCleanComparable, true)

  const dedPlus = cleanAndClassifyOffer({ title: 'ChatGPT Plus 菲区官方独享代充', priceCny: 148, category: 'chatgpt' })
  assert.equal(dedPlus.tierKey, 'chatgpt-plus')
  assert.equal(dedPlus.deliveryTier, 'dedicated_topup')
  assert.equal(dedPlus.isCleanComparable, true)

  const max5 = cleanAndClassifyOffer({ title: 'Claude Max 5x ($100) 独享代充', priceCny: 720, category: 'claude' })
  const max20 = cleanAndClassifyOffer({ title: 'Claude Max 20x ($200) 独享代充', priceCny: 1420, category: 'claude' })
  assert.equal(max5.tierKey, 'claude-max-5x')
  assert.equal(max20.tierKey, 'claude-max-20x')

  assert.equal(canonicalizeModelMeta('anthropic/claude-sonnet-5-5-ent').modelFamily, 'coding_agent')
  assert.equal(canonicalizeModelMeta('gpt-image-2.6-lite').modelFamily, 'image_gen')
})

test('objective stability & risk scoring differentiates healthy transparent merchants from offline/risky ones', () => {
  const healthy = computeMerchantStability({
    kind: 'relay',
    uptime7d: 99.5,
    avgLatencyMs: 620,
    lastStatus: 'ok',
    pricingTransparent: true,
    activeItemCount: 38,
    paymentMethods: ['支付宝', '微信'],
    warrantyPolicy: '公开状态页按量计费',
  })
  const offline = computeMerchantStability({
    kind: 'cardshop',
    uptime7d: 40,
    lastStatus: 'error',
    pricingTransparent: false,
    activeItemCount: 2,
    paymentMethods: [],
    warrantyPolicy: '仅首登无售后',
    anomalyRatio: 0.5,
  })
  assert.ok(healthy.score >= 85 && healthy.tier === 'stable')
  assert.ok(offline.score < 55 && offline.tier === 'elevated')

  const riskDed = computeOfferRisk(
    cleanAndClassifyOffer({ title: 'ChatGPT Plus 官方代充', priceCny: 145, warranty: '30天质保可开票', sourceType: 'cardshop' }),
    healthy.score
  )
  const riskTrial = computeOfferRisk(
    cleanAndClassifyOffer({ title: 'ChatGPT Plus 日抛1天体验号', priceCny: 5, warranty: '仅首登不退', sourceType: 'cardshop' }),
    offline.score
  )
  assert.ok(riskDed.score > riskTrial.score + 25)
})

test('SQLite DB & full REST backend persist probe logs, merchant submissions & admin review', async () => {
  const db = openRadarDb(':memory:')
  recordProbeLog(db, { merchantId: 'apiyi', status: 'ok', httpStatus: 200, latencyMs: 500, itemCount: 40 })
  recordProbeLog(db, { merchantId: 'apiyi', status: 'ok', httpStatus: 200, latencyMs: 700, itemCount: 40 })
  recordProbeLog(db, { merchantId: 'apiyi', status: 'error', httpStatus: 503, latencyMs: 5000, itemCount: 0 })
  const st = getMerchant7dStats(db, 'apiyi')
  assert.equal(st.totalProbes, 3)
  assert.equal(st.okProbes, 2)
  assert.equal(st.avgLatencyMs, 600)

  const { server, stopScheduler } = createRadarServer({
    db,
    config: { usdToCny: 7.25, relayApis: [], cardShopSources: [], officialSubscriptions: [] },
    benchWebDir: '.',
    benchJsonPath: '',
    syncIntervalMinutes: 0,
    adminToken: 'secret-test-token',
    fetchImpl: async () => new Response('{"data":[]}', { status: 200, headers: { 'content-type': 'application/json' } }),
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const base = `http://127.0.0.1:${port}`

  try {
    for (const route of ['/', '/relays', '/models', '/benchmarks', '/learn', '/guides', '/submit']) {
      const r = await fetch(`${base}${route}`)
      assert.equal(r.status, 200, `Route ${route} failed with HTTP ${r.status}`)
      const html = await r.text()
      assert.ok(html.includes('氪省'), `Route ${route} missing shared navbar`)
      const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      for (const [, code] of scripts) {
        if (code.trim()) {
          assert.doesNotThrow(() => new Function(code), `Route ${route} has invalid inline JS`)
        }
      }
    }

    const gRes = await fetch(`${base}/api/daily-curated`)
    assert.equal(gRes.status, 200)
    const aRes = await fetch(`${base}/api/aihot`)
    assert.equal(aRes.status, 200)
    const aJson = await aRes.json()
    assert.equal(aJson.sourceName, 'AIHOT')
    const bRes = await fetch(`${base}/api/benchmarks`)
    assert.equal(bRes.status, 200)
    const wRes = await fetch(`${base}/api/welfare`)
    assert.equal(wRes.status, 200)

    for (const v of ['openai', 'anthropic', 'google', 'deepseek', 'xai', 'cn']) {
      for (const s of ['blended', 'multiplier', 'input', 'output', 'cached', 'stability']) {
        const vr = await fetch(`${base}/api/relays/models?vendor=${v}&sort=${s}`)
        assert.equal(vr.status, 200, `vendor=${v}&sort=${s} failed with HTTP ${vr.status}`)
      }
    }

    const badSub = await fetch(`${base}/api/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'relay', name: 'Bad', homepage: 'http://127.0.0.1:8080' }),
    })
    assert.equal(badSub.status, 400)

    const okSub = await fetch(`${base}/api/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'relay',
        name: 'Demo Relay',
        homepage: 'https://relay.example.com',
        pricingEndpoint: 'https://relay.example.com/api/pricing',
        paymentMethods: '支付宝 / USDT',
      }),
    })
    assert.equal(okSub.status, 201)
    const created = await okSub.json()
    assert.equal(created.ok, true)
    assert.equal(created.probePreview.ok, true)

    const listRes = await fetch(`${base}/api/submissions`).then((r) => r.json())
    assert.equal(listRes.count, 1)
    assert.equal(listRes.submissions[0].name, 'Demo Relay')

    const unauthRev = await fetch(`${base}/api/admin/submissions/${created.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    })
    assert.equal(unauthRev.status, 401)

    const authRev = await fetch(`${base}/api/admin/submissions/${created.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': 'secret-test-token' },
      body: JSON.stringify({ status: 'approved', reviewNote: '验证通过' }),
    })
    assert.equal(authRev.status, 200)
    assert.equal(listSubmissions(db)[0].status, 'approved')
  } finally {
    stopScheduler()
    server.close()
    db.close()
  }
})

test('collectAihotFeed sends gzip header, filters strictly to 5 core AI topics, and reuses cache on 304', async () => {
  const seenHeaders = []
  const mockFetch = async (url, opts) => {
    seenHeaders.push({ url, headers: opts?.headers || {} })
    if (opts?.headers?.['If-None-Match']) {
      return new Response(null, { status: 304, headers: { etag: opts.headers['If-None-Match'] } })
    }
    if (url.includes('/hot-topics')) {
      return new Response(
        JSON.stringify({
          count: 2,
          items: [
            {
              rank: 1,
              id: 'ht-off',
              title: '八家科技公司支持后量子密码迁移，NSA 拟议行业限制',
              source: { name: 'IT之家' },
              sourceCount: 7,
              participantCount: 42,
              links: { aihot: 'https://aihot.news/items/ht-off', story: 'https://aihot.news/story/off', original: 'https://example.com' },
            },
            {
              rank: 2,
              id: 'ht-1',
              title: '千问 Qwen4-35B-A3B 开源发布，支持 1M 上下文与 MoE 架构',
              source: { name: 'Qwen' },
              sourceCount: 5,
              participantCount: 28,
              sourceNames: ['Hugging Face', 'GitHub'],
              links: { aihot: 'https://aihot.news/items/ht-1', story: 'https://aihot.news/story/s1', original: 'https://huggingface.co' },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json', etag: 'W/"hot-1"' } }
      )
    }
    if (url.includes('/items')) {
      return new Response(
        JSON.stringify({
          items: [
            {
              id: 'it-off-1',
              title: 'OpenAI 申请驳回校园枪击相关诉讼',
              summary: '联邦法院审理诉讼争议。',
              category: 'industry',
              score: 85,
              source: { name: 'TechCrunch' },
              publishedAt: '2026-12-07T15:00:00.000Z',
              links: { aihot: 'https://aihot.news/items/it-off-1', original: 'https://techcrunch.com' },
            },
            {
              id: 'it-1',
              title: 'GitHub Copilot Fusion 正式发布，编码智能体榜单登顶且成本约为 Claude Code 三分之一',
              summary: '编码智能体榜单登顶且成本更低。',
              category: 'ai-products',
              score: 78,
              source: { name: 'GitHub Blog' },
              publishedAt: '2026-12-07T16:54:29.000Z',
              links: { aihot: 'https://aihot.news/items/it-1', original: 'https://github.blog/copilot' },
            },
            {
              id: 'it-2',
              title: 'Anthropic 员工讲解 Claude Code prompt hook 的配置与用法',
              summary: '实战技巧详解 Claude Code 配置方法。',
              category: 'tip',
              score: 68,
              source: { name: 'Anthropic' },
              publishedAt: '2026-12-07T14:00:00.000Z',
              links: { aihot: 'https://aihot.news/items/it-2', original: 'https://anthropic.com' },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json', etag: 'W/"items-1"' } }
      )
    }
    return new Response(
      JSON.stringify({
        report: {
          date: '2026-12-07',
          links: { aihot: 'https://aihot.news/daily/2026-12-07' },
          lead: { title: 'Clay 数学研究所认可黎曼猜想证明但暂不发放百万美元奖金', leadParagraph: '数学奖项讨论。' },
          sections: [
            {
              label: '模型与产品',
              items: [
                {
                  id: 'd-1',
                  title: 'MiniMax 发布 M4 旗舰 MoE 模型并公开评测成绩',
                  summary: '2.74T 总参数，100 万上下文，成本不到同类一半。',
                },
              ],
            },
          ],
        },
      }),
      { status: 200, headers: { 'content-type': 'application/json', etag: 'W/"daily-1"' } }
    )
  }

  const first = await collectAihotFeed(mockFetch)
  assert.equal(first.ok, true)
  assert.equal(first.items.length, 2, 'off-topic lawsuit must be filtered out')
  assert.ok(first.items.every((it) => !it.title.includes('诉讼')))
  assert.equal(first.items[0].categoryLabel, '模型价格')
  assert.equal(first.items[1].categoryLabel, '实战案例')
  assert.ok(first.hotTopics.every((h) => !h.title.includes('后量子') && !h.title.includes('NSA')))
  assert.equal(first.daily.leadTitle, 'MiniMax 发布 M4 旗舰 MoE 模型并公开评测成绩', 'off-topic math prize daily lead replaced by filtered AI highlight')
  assert.ok(seenHeaders.every((x) => /gzip/i.test(String(x.headers['Accept-Encoding'] || ''))))

  const second = await collectAihotFeed(mockFetch, first)
  assert.equal(second.ok, true)
  assert.equal(second.items[0].title, first.items[0].title)
  assert.equal(second.daily.leadTitle, first.daily.leadTitle)

  const learnHtml = renderPageHtml('learn', {
    overview: {
      summary: { liveCardShopCount: 10, totalCardShopCount: 10, liveRelayCount: 10, totalRelayCount: 10 },
      dailyCurated: { aihot: first, youtube: [], githubRepos: [], communityCases: [], agentPlaybooks: [] },
      officialGuides: { guides: [] },
    },
  })
  assert.ok(learnHtml.includes('AIHOT 今日热榜与精选资讯'))
  assert.ok(learnHtml.includes('GitHub Copilot Fusion 正式发布'))
  assert.ok(learnHtml.includes('id="aihot-cat-pills"'))

  const modelsHtml = renderPageHtml('models', {
    overview: {
      summary: { liveCardShopCount: 10, totalCardShopCount: 10, liveRelayCount: 10, totalRelayCount: 10 },
      aaBenchSnapshot: {
        snapshotDate: '2026-12-06',
        totalCatalogModels: 693,
        sweBench: { verified: [{ rank: 1, name: 'Claude 4.5 Opus', org: 'Anthropic', resolved: 79.2 }], multilingual: [], multimodal: [] },
        llmTop: [{ slug: 'c1', name: 'Claude Opus 5.5', creator: 'Anthropic', intelligenceIndex: 57.6, hle: 61.4, gpqa: 93.7, blendedUsd1M: 8 }],
      },
      officialQuickLinks: [],
      officialGuides: { guides: [] },
    },
  })
  assert.ok(modelsHtml.includes('pareto-stage'))
  assert.ok(modelsHtml.includes('radar-stage'))
  assert.ok(modelsHtml.includes('SWE-bench'))
  assert.ok(modelsHtml.includes('models-expand-bar'))
  assert.ok(modelsHtml.includes('@lucious21'))
  assert.ok(modelsHtml.includes('2065591258'))
  const scripts = [...modelsHtml.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  for (const [, code] of scripts) {
    if (code.trim()) assert.doesNotThrow(() => new Function(code), 'models inline script syntax check')
  }

  for (const key of ['home', 'relays', 'models', 'learn', 'submit']) {
    const staticHtml = renderPageHtml(key, {
      overview: {
        summary: { liveCardShopCount: 10, totalCardShopCount: 10, liveRelayCount: 10, totalRelayCount: 10 },
        dailyCurated: { aihot: first, youtube: [], githubRepos: [], communityCases: [], agentPlaybooks: [] },
        officialGuides: { guides: [] },
        aaBenchSnapshot: { llmTop: [], sweBench: { verified: [], multilingual: [], multimodal: [] } },
      },
      staticMode: true,
    })
    assert.ok(staticHtml.includes('window.__BURNLESS_STATIC__=true'), `staticMode flag missing on ${key}`)
    assert.ok(staticHtml.includes('@lucious21') && staticHtml.includes('2065591258'), `contact missing on ${key}`)
    for (const [, code] of staticHtml.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
      if (code.trim()) assert.doesNotThrow(() => new Function(code), `static ${key} inline script syntax`)
    }
  }
})
