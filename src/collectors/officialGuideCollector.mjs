/**
 * Auto-updating Official Membership Tutorial Crawler & Structured Guide Engine
 *
 * On each scheduled sync:
 * 1. Fetches live USD -> CNY exchange rate from public open.er-api.com (graceful fallback to config rate).
 * 2. Probes each vendor's official pricing / help page to record live reachability & lastVerifiedAt.
 * 3. Pulls latest flagship model names per vendor from models.dev / SQLite so tutorials never go stale.
 * 4. Keeps all instructions strictly focused on legitimate, compliant official billing & troubleshooting paths.
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const OFFICIAL_GUIDE_TEMPLATES = [
  {
    id: 'guide-chatgpt',
    vendor: 'OpenAI',
    product: 'ChatGPT Plus / Pro',
    tierKey: 'chatgpt-plus',
    officialPricingUrl: 'https://chatgpt.com/pricing',
    helpUrl: 'https://help.openai.com/en/collections/3943089-billing',
    plans: [
      { name: 'ChatGPT Plus', usd: 20, fit: '绝大多数日常办公、多模态写作、生图与轻量编程用户首选' },
      { name: 'ChatGPT Pro 5x / 10x', usd: 100, fit: '重度深度研究、长程 Codex 编程与高频专业产出用户' },
      { name: 'ChatGPT Pro 20x', usd: 200, fit: '极高频科研/团队级重度算力需求，普通用户一般用不到' },
    ],
    supportedPayments: ['国际 Visa / Mastercard / Amex 实体外币卡', 'Apple App Store（美区/港区等支持区 iOS 内购）', 'Google Play 官方内购', 'Apple Pay'],
    steps: [
      '准备一个自己长期可控的邮箱（推荐 Gmail / Outlook / Apple ID）注册并登录 chatgpt.com，务必开启两步验证（2FA）。',
      '【网页端直购】点击左下角「Upgrade / 升级套餐」，在 Stripe 官方收银台填入合规海外外币卡信息与对应账单地址完成订阅。',
      '【iOS 端省心方案】若网页 Stripe 触发拒付，可在 iPhone 登录对应支持区的 Apple ID，通过正规渠道为 Apple 账户充值官方礼品卡，在 ChatGPT 官方 iOS App 内点击订阅，成功率最高且账单独立可随时在「系统设置 → 订阅」取消。',
      '【取消自动续费】如只想试用 1 个月，开通后立即到 Settings → Subscription → Manage 或 Apple 订阅管理中点「取消续订」，当月剩余天数依然可正常使用。',
    ],
    pitfalls: [
      '网页端若提示 “Your card has been declined”，不要短时间连续反复重试（容易触发 Stripe 风控锁定卡片），建议等待 24 小时或改走官方 iOS App Store 内购。',
      '切勿购买来历不明的极低价成品号或把账号密码交给陌生人，容易遭遇找回、隐私泄露或连带封号。',
    ],
  },
  {
    id: 'guide-claude',
    vendor: 'Anthropic',
    product: 'Claude Pro / Max',
    tierKey: 'claude-pro',
    officialPricingUrl: 'https://claude.ai/pricing',
    helpUrl: 'https://support.anthropic.com/',
    plans: [
      { name: 'Claude Pro', usd: 20, fit: '日常中文写作、高情商沟通、文档精读与轻量 Claude Code 编程' },
      { name: 'Claude Max 5x', usd: 100, fit: '全职程序员日常高强度 Claude Code + Fable / Opus 深度开发主力' },
      { name: 'Claude Max 20x', usd: 200, fit: '重度 Agent 长时间连续跑仓库任务的高阶开发者' },
    ],
    supportedPayments: ['国际实体外币信用卡（Visa / Mastercard）', 'Apple App Store 官方内购（Claude iOS 客户端）', 'Google Play 官方内购'],
    steps: [
      '访问 claude.ai 使用个人邮箱登录，建议新账号先正常免费对话使用 1–2 天再升级，避免注册后秒绑卡触发风控。',
      '【优先推荐 App Store / Google Play 内购】Anthropic 官网对支付卡段与网络波动风控明显严于 OpenAI；在官方 iOS/Android 客户端内通过合规礼品卡余额订阅往往更稳。',
      '【网页端升级】点击左下角头像 → Settings → Billing → Upgrade Plan，使用本人合规外币卡完成支付并保存官方账单收据。',
      '【用量与降本技巧】如果主要在 IDE / 命令行里用 Claude Code 且并非每天满载，也可先用按量 API（见「AI 中转站导航」）按真实消耗付费，灵活控制支出。',
    ],
    pitfalls: [
      'Anthropic 风控对频繁切换地区、共享多人登录极为敏感，强烈不建议买多人合租拼车号用于 Claude。',
      '遇到绑卡失败时不要频繁换卡连刷，先核查发卡行是否拦截海外 SaaS 扣款或改走官方移动端内购。',
    ],
  },
  {
    id: 'guide-gemini',
    vendor: 'Google',
    product: 'Google AI Pro / Ultra (Gemini 4)',
    tierKey: 'gemini-pro',
    officialPricingUrl: 'https://one.google.com/about/google-ai-plans/',
    helpUrl: 'https://support.google.com/googleone/',
    plans: [
      { name: 'Google AI Pro (含 2TB 云盘)', usd: 19.99, fit: 'Gemini 4 日常主力 + 1M 超长文档/视频理解 + 2TB Google Drive，支持家庭组共享' },
      { name: 'Google AI Ultra', usd: 249.99, fit: '超高额度 Gemini 4 旗舰 + 大额 Veo 视频 / Flow 创作积分（适合重度视频与多模态创作者）' },
    ],
    supportedPayments: ['双币/全币 Visa / Mastercard 信用卡（Google Pay 兼容性最好）', 'Google Play 官方余额 / 礼品卡', 'Apple App Store（Google One iOS 端）'],
    steps: [
      '登录常用 Google 账号，打开 one.google.com/about/google-ai-plans/ 查看当前账号所在支付区的官方套餐与首月优惠。',
      '在 Google Pay 中绑定支持的国际信用卡（部分国内发行的全币种 Visa/Mastercard 可直接通过 Google Pay 扣款）或 Google Play 账户余额。',
      '确认订阅 Google AI Pro 后，Gemini 网页端、移动端及 Google Workspace 侧边栏与 2TB 云盘会立即生效。',
      '【家庭组省钱玩法】Google One 支持最多与 5 位家人共享存储与对应权益（以 Google 官方家庭组政策为准），合规分摊成本显著低于单买。',
    ],
    pitfalls: [
      '注意核对账号归属地区与支付资料一致性，频繁更换 Google 付款资料国家可能触发 12 个月冷却限制。',
      '市面上十几块钱的“Ultra 卡密”多为极短期体验或非正规渠道，务必和正版月付区分开。',
    ],
  },
  {
    id: 'guide-cursor',
    vendor: 'Cursor',
    product: 'Cursor Pro / Pro+ / Ultra',
    tierKey: 'cursor-pro',
    officialPricingUrl: 'https://www.cursor.com/pricing',
    helpUrl: 'https://docs.cursor.com/account/pricing',
    plans: [
      { name: 'Cursor Pro', usd: 20, fit: '一站式 AI 编程编辑器，内置多家旗舰模型切换（官方年付约 $16/月，享 8 折）' },
      { name: 'Cursor Pro+', usd: 60, fit: '适合中重度全栈开发者，提供更高额度的旗舰模型调用池' },
      { name: 'Cursor Ultra', usd: 200, fit: '高频大型代码库与持续 Agent 自动化开发团队/个人' },
    ],
    supportedPayments: ['官方网页 Stripe（部分账号/地区原生支持支付宝 Alipay）', '国际 Visa / Mastercard / Apple Pay'],
    steps: [
      '前往 cursor.com 下载官方客户端并用个人邮箱或 GitHub 账号登录。',
      '点击右上角设置 → Manage Account → Upgrade to Pro 进入官方 Stripe 结账页。',
      '先查看收银台是否直接出现「Alipay / 支付宝」选项——若支持则可直接用人民币汇率自动结算（最省心、零中间商差价）；不支持时使用外币卡完成付款。',
      '【额度控制】在 Cursor 后台 Billing 页面可手动关闭或设置「Usage-Based Pricing（超额按量）」消费上限，防止月底意外产生高额超支账单。',
    ],
    pitfalls: [
      '务必在官方设置里留意是否默认开启了超额按量计费，建议先设定月度消费封顶。',
      '若选择年付虽然便宜 20%，但建议先按月体验 1 个月确认契合自己工作流再转年付。',
    ],
  },
  {
    id: 'guide-grok',
    vendor: 'xAI',
    product: 'SuperGrok / X Premium+',
    tierKey: 'supergrok',
    officialPricingUrl: 'https://grok.com',
    helpUrl: 'https://help.x.com/en/using-x/x-premium',
    plans: [
      { name: 'SuperGrok 独立订阅', usd: 30, fit: '专注 Grok 4.7 深度搜索、实时 X 舆论追踪与 Grok Imagine 生图视频' },
      { name: 'X Premium+ 捆绑', usd: 40, fit: '同时需要 X 平台蓝标、无广告时间线与 Grok 高阶额度的重度 X 用户' },
    ],
    supportedPayments: ['Stripe 国际外币卡', 'Apple App Store（Grok / X iOS 客户端内购）', 'Google Play 官方内购'],
    steps: [
      '访问 grok.com（或在 X 官方客户端内）使用个人账号登录。',
      '对比「SuperGrok 独立订阅」与「X Premium+」价格：如果不重度刷 X，单独订阅 SuperGrok 或走 iOS App Store 官方内购更划算。',
      '完成支付后，可在 Grok 界面直接切换深度推理、实时 X 检索与图像/视频生成功能。',
    ],
    pitfalls: [
      '注意 App Store 与网页端偶尔存在抽成价差，下单前先对比两端实时标价。',
    ],
  },
  {
    id: 'guide-midjourney',
    vendor: 'Midjourney',
    product: 'Midjourney Basic / Standard / Pro',
    tierKey: 'midjourney',
    officialPricingUrl: 'https://www.midjourney.com/account',
    helpUrl: 'https://docs.midjourney.com/docs/plans',
    plans: [
      { name: 'Basic Plan', usd: 10, fit: '轻度出图尝鲜（每月约 200 分钟 Fast GPU，约 200 张图）' },
      { name: 'Standard Plan', usd: 30, fit: '含不限次数 Relax 慢速排队模式，高频设计师性价比最高' },
      { name: 'Pro Plan', usd: 60, fit: '支持隐私隐身模式（Stealth Mode），商业保密项目刚需' },
    ],
    supportedPayments: ['Stripe 国际外币卡（Visa / Mastercard）', '部分地区支持 Apple Pay / Cash App Pay'],
    steps: [
      '打开 midjourney.com 用 Google 或 Discord 账号登录（现在已完全支持网页端直接画图，无需折腾 Discord 指令）。',
      '进入 Manage Subscription 选择 Basic 或 Standard 档位（年付享 8 折），在 Stripe 完成付款。',
      '【省钱对照】如果每月只需画几十张配图，不一定非要包月 ¥72.5；也可在「AI 中转站导航」按张调用 GPT Image / Nano Banana / Flux 等生图 API，按需花几块钱即可。',
    ],
    pitfalls: [
      'Midjourney 订阅后若已开始消耗 Fast GPU 算力通常不支持全额退款，首次建议选月付而非直接年付。',
    ],
  },
]

export async function fetchLiveUsdToCny(fallbackRate = 7.25, fetchImpl = globalThis.fetch) {
  try {
    const res = await fetchImpl('https://open.er-api.com/v6/latest/USD', {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return { rate: fallbackRate, live: false }
    const json = await res.json()
    const cny = Number(json?.rates?.CNY)
    if (Number.isFinite(cny) && cny > 5 && cny < 10) {
      return { rate: Math.round(cny * 1000) / 1000, live: true, updatedAt: json.time_last_update_utc || new Date().toISOString() }
    }
  } catch {
    // fallback cleanly
  }
  return { rate: fallbackRate, live: false }
}

export async function collectOfficialGuides(db, fallbackUsdToCny = 7.25, fetchImpl = globalThis.fetch) {
  const fx = await fetchLiveUsdToCny(fallbackUsdToCny, fetchImpl)
  const usdToCny = fx.rate
  const checkedAt = new Date().toISOString()

  // Probe official pricing pages gently (HEAD/GET public pages, no auth bypass)
  const guides = await Promise.all(
    OFFICIAL_GUIDE_TEMPLATES.map(async (tpl) => {
      let pageStatus = 'checked'
      let httpCode = null
      try {
        const res = await fetchImpl(tpl.officialPricingUrl, {
          method: 'GET',
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(8000),
        })
        httpCode = res.status
        pageStatus = res.ok ? 'online' : res.status === 403 ? 'cf_protected' : `http_${res.status}`
      } catch {
        pageStatus = 'timeout'
      }

      // Enrich with latest flagship models from SQLite relay_models (official models.dev data)
      const vendorKeyMap = {
        OpenAI: 'official-openai',
        Anthropic: 'official-anthropic',
        Google: 'official-google',
        xAI: 'official-xai',
      }
      let latestModels = []
      if (db && vendorKeyMap[tpl.vendor]) {
        latestModels = db
          .prepare('SELECT model_id FROM relay_models WHERE provider_id = ? LIMIT 4')
          .all(vendorKeyMap[tpl.vendor])
          .map((r) => r.model_id)
      }

      // Enrich with live cheapest cleaned dedicated card-shop price for comparison
      let cheapestDedicated = null
      if (db && tpl.tierKey) {
        cheapestDedicated =
          db
            .prepare(
              `SELECT merchant_name, price_cny, delivery_label, url
               FROM account_offers
               WHERE tier_key = ? AND is_clean_comparable = 1 AND in_stock = 1
                 AND delivery_tier IN ('dedicated_topup', 'dedicated_account', 'cdk_code')
               ORDER BY price_cny ASC LIMIT 1`
            )
            .get(tpl.tierKey) || null
      }

      return {
        ...tpl,
        plans: tpl.plans.map((p) => ({
          ...p,
          approxCny: Math.round(p.usd * usdToCny),
        })),
        latestModels,
        cheapestDedicated,
        usdToCny,
        fxLive: fx.live,
        officialPageStatus: pageStatus,
        officialHttpCode: httpCode,
        lastVerifiedAt: checkedAt,
      }
    })
  )

  return { usdToCny, fxLive: fx.live, checkedAt, guides }
}
