import {
  CONTACT_QQ,
  CONTACT_TG,
  CONTACT_TG_URL,
  GITHUB_REPO_URL,
  esc,
  formatTimeShort,
  pageHref,
  renderShell,
  safeJsonForScript,
} from './uiLayout.mjs'

/* ============================================================================
 * PAGE 1: HOME (/) — 卡网比价首页 + 顶部「今日稳健最低价」自动轮播
 * ============================================================================ */
function renderHomePage({ overview, staticMode = false }) {
  const s = overview.summary || {}
  const deals = (overview.spotlights || []).filter((sp) => sp.dedicatedLowestCny !== null && sp.dedicatedLowestCny !== undefined)

  // Group deals into clean 3-card slides for smooth horizontal carousel
  const slides = []
  for (let i = 0; i < deals.length; i += 3) {
    slides.push(deals.slice(i, i + 3))
  }
  const slidesHtml = slides
    .map((group) => {
      const cards = group
        .map((sp) => {
          const savePct =
            sp.officialRefCny && sp.dedicatedLowestCny < sp.officialRefCny
              ? Math.round(((sp.officialRefCny - sp.dedicatedLowestCny) / sp.officialRefCny) * 100)
              : 0
          return `
            <article class="deal-card" data-tier-key="${esc(sp.tierKey)}">
              <div>
                <div class="deal-eyebrow">
                  <span>${esc(sp.vendor)}</span>
                  ${savePct >= 5 ? `<span class="deal-save">省 ${savePct}%</span>` : `<span class="tag tag-muted">${esc(sp.dedicatedForm || '独享')}</span>`}
                </div>
                <h3 class="deal-title">${esc(sp.label)}</h3>
              </div>
              <div class="deal-price-row">
                <span class="deal-price">¥${esc(sp.dedicatedLowestCny)}</span>
                <span class="deal-official">官价 ¥${esc(sp.officialRefCny)}</span>
              </div>
              <div class="deal-foot">
                <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(sp.dedicatedMerchant)} · ${esc(sp.dedicatedForm || '独享')}</span>
                <span style="display:inline-flex; align-items:center; gap:5px; flex-shrink:0; color:var(--ok);">
                  <span class="dot dot-ok"></span>${esc(sp.dedicatedRiskScore || 85)}分
                </span>
              </div>
            </article>`
        })
        .join('')
      return `<div class="carousel-slide">${cards}</div>`
    })
    .join('')

  const dotsHtml = slides
    .map((_, idx) => `<button type="button" class="carousel-dot${idx === 0 ? ' active' : ''}" data-slide="${idx}" aria-label="第 ${idx + 1} 组"></button>`)
    .join('')

  const totalOfferCount = Number(s.cleanOffersCount || 0) + Number(s.filteredNoiseCount || 0)

  const bodyHtml = `
    <section class="home-banner">
      <div class="container">
        <div class="banner-card">
          <div>
            <div class="banner-kicker">
              <span class="live-dot"></span>
              <span>氪省 BurnLess · 公开透明 AI 渠道比价</span>
            </div>
            <h1 class="banner-title">全网 AI 渠道底价，少烧每一分算力钱。</h1>
            <p class="banner-lead">定时直采全网发卡号商与 API 中转站公开报价，把订阅档位、计费倍率、缓存读单价与多维模型榜单摊开比对——不卖号、无竞价排名，帮你用更低预算选到更稳的 AI 服务。</p>
            <div class="banner-actions">
              <a class="btn btn-primary" href="#offers">浏览全网卡网报价</a>
              <a class="btn" href="${pageHref('relays', staticMode)}">对比中转倍率与单价 →</a>
            </div>
          </div>
          <div class="banner-metrics">
            <div class="banner-metric">
              <div class="banner-metric-val">${esc(s.totalCardShopCount || 0)}<span style="font-size:13px; color:var(--muted); font-weight:400;"> 家</span></div>
              <div class="banner-metric-lbl">16688 / 链动 / 云猫 / 独立发卡</div>
            </div>
            <div class="banner-metric">
              <div class="banner-metric-val">${esc(s.totalRelayCount || 0)}<span style="font-size:13px; color:var(--muted); font-weight:400;"> 家</span></div>
              <div class="banner-metric-lbl">公开查价与探活 API 中转站</div>
            </div>
            <div class="banner-metric">
              <div class="banner-metric-val">${esc(totalOfferCount || 0)}<span style="font-size:13px; color:var(--muted); font-weight:400;"> 条</span></div>
              <div class="banner-metric-lbl">覆盖独享、家庭组、接码与 KYC</div>
            </div>
            <div class="banner-metric">
              <div class="banner-metric-val">${esc(s.relayModelsCount || 0)}<span style="font-size:13px; color:var(--muted); font-weight:400;"> 条</span></div>
              <div class="banner-metric-lbl">实时模型输入 / 输出 / 倍率价目</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="carousel-stage">
      <div class="container">
        <div class="carousel-top">
          <div class="carousel-kicker">
            <span class="live-dot"></span>
            <span>今日稳健最低价</span>
          </div>
          <div class="carousel-controls">
            <button type="button" class="btn btn-sm btn-soft hidden" id="clear-tier-btn">查看全部档位</button>
            <button type="button" class="icon-circle-btn" id="carousel-prev" aria-label="上一组">‹</button>
            <button type="button" class="icon-circle-btn" id="carousel-next" aria-label="下一组">›</button>
          </div>
        </div>

        <div class="carousel-viewport" id="carousel-viewport">
          <div class="carousel-track" id="carousel-track">
            ${slidesHtml || '<div class="empty-state">暂无现货数据</div>'}
          </div>
        </div>
        ${slides.length > 1 ? `<div class="carousel-dots" id="carousel-dots">${dotsHtml}</div>` : ''}
      </div>
    </section>

    <section class="section" id="offers">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title" style="font-size:26px;">卡网与号商比价</h2>
          </div>
          <div class="segmented" role="tablist">
            <button type="button" class="seg-btn active" data-view="table">比价列表</button>
            <button type="button" class="seg-btn" data-view="merchants">号商目录 (<span id="merchant-count-badge">${esc(s.totalCardShopCount || 0)}</span>)</button>
          </div>
        </div>

        <div id="offers-controls">
          <div class="pill-strip" id="cat-pills" style="margin-bottom:16px;">
            <button type="button" class="pill active" data-cat="all">全部</button>
            <button type="button" class="pill" data-cat="chatgpt">OpenAI (ChatGPT / Codex)</button>
            <button type="button" class="pill" data-cat="claude">Claude</button>
            <button type="button" class="pill" data-cat="gemini">Gemini</button>
            <button type="button" class="pill" data-cat="cursor">Cursor</button>
            <button type="button" class="pill" data-cat="grok">Grok</button>
            <button type="button" class="pill" data-cat="muse">Muse</button>
            <button type="button" class="pill" data-cat="domestic">国模 (DeepSeek / GLM / Kimi / MiniMax)</button>
            <button type="button" class="pill" data-cat="creative">创作与工具</button>
          </div>

          <div class="toolbar">
            <select id="f-tier" class="ctrl-select" aria-label="订阅档位">
              <option value="all">全部订阅档位</option>
            </select>
            <select id="f-delivery" class="ctrl-select" aria-label="交付形态">
              <option value="all">全部形态</option>
              <option value="dedicated_topup">官网代充</option>
              <option value="dedicated_account">独享成品</option>
              <option value="cdk_code">卡密 CDK</option>
              <option value="shared_pool">家庭组 / 拼车</option>
              <option value="aux_tool">接码 / 过 KYC</option>
              <option value="trial_short">短期体验</option>
              <option value="official_direct">官方直购</option>
            </select>
            <select id="f-merchant" class="ctrl-select" aria-label="商家">
              <option value="all">全部号商</option>
            </select>
            <select id="f-risk" class="ctrl-select" aria-label="稳健度">
              <option value="all">全部稳健度</option>
              <option value="stable">稳健 82+</option>
              <option value="safe_or_caution">一般及以上 65+</option>
            </select>
            <select id="f-sort" class="ctrl-select" aria-label="排序">
              <option value="price">价格最低</option>
              <option value="risk">稳健优先</option>
              <option value="price_desc">价格最高</option>
            </select>
            <input type="search" id="f-q" class="ctrl-input" placeholder="搜产品、档位或商家..." />
            <label class="ctrl-check"><input type="checkbox" id="f-instock" checked /> 仅看有货</label>
          </div>
        </div>

        <div id="offers-table-view">
          <div class="table-card">
            <table class="clean-table">
              <thead>
                <tr>
                  <th>商品</th>
                  <th>渠道与形态</th>
                  <th class="num-right">价格</th>
                  <th>稳健度</th>
                  <th class="num-right">直达</th>
                </tr>
              </thead>
              <tbody id="offers-tbody">
                <tr><td colspan="5" class="empty-state">加载中...</td></tr>
              </tbody>
            </table>
          </div>
          <div class="expand-bar" id="offers-expand-bar"></div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; font-size:12.5px; color:var(--muted);">
            <span>共 <strong id="offer-result-count" style="color:var(--ink);">—</strong> 条在售报价（含家庭组、接码、过 KYC 与各档位）</span>
            <div style="display:flex; align-items:center; gap:14px;">
              <label class="ctrl-check" style="font-size:12px; color:var(--muted);"><input type="checkbox" id="f-clean-only" /> 仅看标准月卡</label>
              <button type="button" class="btn btn-sm btn-soft" id="reset-offers-btn">重置</button>
            </div>
          </div>
        </div>

        <div id="offers-merchants-view" class="hidden">
          <div class="pill-strip" id="shop-plat-pills" style="margin-bottom:20px;">
            <button type="button" class="pill active" data-splat="all">全部号商</button>
            <button type="button" class="pill" data-splat="catfk-shop">云猫寄售</button>
            <button type="button" class="pill" data-splat="shop-16688">16688</button>
            <button type="button" class="pill" data-splat="ldxp-shop">链动小铺</button>
            <button type="button" class="pill" data-splat="acg-faka">异次元发卡</button>
            <button type="button" class="pill" data-splat="indie">独立站 / 独角数卡</button>
          </div>
          <div class="grid-3" id="cardshop-merchants-grid"></div>
          <div class="expand-bar" id="shops-expand-bar"></div>
        </div>
      </div>
    </section>
  `

  const scriptHtml = `<script>
  (function(){
    const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const $ = (id) => document.getElementById(id);

    // Carousel Engine
    const track = $('carousel-track');
    const slideCount = track ? track.children.length : 0;
    let slideIdx = 0;
    let autoTimer = null;

    function goSlide(idx) {
      if (!slideCount) return;
      slideIdx = (idx + slideCount) % slideCount;
      track.style.transform = 'translateX(-' + (slideIdx * 100) + '%)';
      document.querySelectorAll('#carousel-dots .carousel-dot').forEach((d, i) => d.classList.toggle('active', i === slideIdx));
    }
    function startAuto() {
      if (slideCount <= 1) return;
      clearInterval(autoTimer);
      autoTimer = setInterval(() => goSlide(slideIdx + 1), 5200);
    }
    if ($('carousel-prev')) $('carousel-prev').addEventListener('click', () => { goSlide(slideIdx - 1); startAuto(); });
    if ($('carousel-next')) $('carousel-next').addEventListener('click', () => { goSlide(slideIdx + 1); startAuto(); });
    if ($('carousel-dots')) $('carousel-dots').addEventListener('click', (e) => {
      const dot = e.target.closest('.carousel-dot');
      if (dot) { goSlide(Number(dot.dataset.slide)); startAuto(); }
    });
    if ($('carousel-viewport')) {
      $('carousel-viewport').addEventListener('mouseenter', () => clearInterval(autoTimer));
      $('carousel-viewport').addEventListener('mouseleave', startAuto);
    }
    startAuto();

    // Offers Filter State
    const TIER_GROUPS = [
      {
        cat: 'chatgpt',
        label: 'OpenAI (ChatGPT / Codex)',
        tiers: [
          ['chatgpt-plus', 'ChatGPT Plus ($20)'],
          ['chatgpt-go', 'ChatGPT Go ($8)'],
          ['chatgpt-pro-5x', 'ChatGPT Pro 5x ($100)'],
          ['chatgpt-pro-20x', 'ChatGPT Pro 20x ($200)'],
          ['chatgpt-team', 'ChatGPT Team / Business'],
          ['openai-codex', 'Codex 接码 / 额度'],
        ],
      },
      {
        cat: 'claude',
        label: 'Claude',
        tiers: [
          ['claude-pro', 'Claude Pro ($20)'],
          ['claude-max-5x', 'Claude Max 5x ($100)'],
          ['claude-max-20x', 'Claude Max 20x ($200)'],
          ['claude-kyc', 'Claude KYC 认证'],
        ],
      },
      {
        cat: 'gemini',
        label: 'Gemini',
        tiers: [
          ['gemini-pro', 'Gemini Pro / Google One'],
          ['gemini-ultra', 'Gemini Ultra ($100–$250)'],
        ],
      },
      {
        cat: 'cursor',
        label: 'Cursor',
        tiers: [
          ['cursor-pro', 'Cursor Pro / Pro+'],
          ['cursor-ultra', 'Cursor Ultra ($200)'],
        ],
      },
      {
        cat: 'grok',
        label: 'Grok',
        tiers: [
          ['supergrok', 'SuperGrok / Plus'],
          ['supergrok-heavy', 'SuperGrok Heavy'],
        ],
      },
      {
        cat: 'muse',
        label: 'Muse',
        tiers: [['muse-plan', 'Muse 会员 / 成品 / 助力']],
      },
      {
        cat: 'domestic',
        label: '国模',
        tiers: [
          ['domestic-deepseek', 'DeepSeek'],
          ['domestic-glm', '智谱 GLM Coding Plan'],
          ['domestic-kimi', 'Kimi 会员'],
          ['domestic-minimax', 'MiniMax 会员'],
        ],
      },
      {
        cat: 'creative',
        label: '创作与辅助',
        tiers: [
          ['midjourney', 'Midjourney / 生图视频'],
          ['aux-tool', '短信接码 / 过 KYC / 邮箱'],
        ],
      },
    ];

    const urlParams = new URLSearchParams(location.search);
    const state = {
      view: 'table',
      category: urlParams.get('category') || 'all',
      vendor: urlParams.get('vendor') || 'all',
      tierKey: urlParams.get('tier') || 'all',
      delivery: urlParams.get('delivery') || 'all',
      merchantId: urlParams.get('merchant') || 'all',
      risk: 'all',
      sort: 'price',
      q: urlParams.get('q') || '',
      inStock: true,
      includeNoise: true,
    };
    if (state.q) $('f-q').value = state.q;
    if (state.delivery !== 'all') $('f-delivery').value = state.delivery;

    function rebuildTierSelect() {
      const sel = $('f-tier');
      if (!sel) return;
      const groups = state.category === 'all' ? TIER_GROUPS : TIER_GROUPS.filter((g) => g.cat === state.category);
      let html = '<option value="all">全部订阅档位</option>';
      if (groups.length === 1) {
        html += groups[0].tiers.map(([k, lbl]) => '<option value="' + esc(k) + '">' + esc(lbl) + '</option>').join('');
      } else {
        html += groups.map((g) => '<optgroup label="' + esc(g.label) + '">' + g.tiers.map(([k, lbl]) => '<option value="' + esc(k) + '">' + esc(lbl) + '</option>').join('') + '</optgroup>').join('');
      }
      sel.innerHTML = html;
      const valid = Array.from(sel.options).some((o) => o.value === state.tierKey);
      sel.value = valid ? state.tierKey : 'all';
    }

    function syncVisualState() {
      document.querySelectorAll('#cat-pills .pill').forEach((b) => b.classList.toggle('active', b.dataset.cat === state.category));
      document.querySelectorAll('.deal-card').forEach((c) => c.classList.toggle('active', c.dataset.tierKey === state.tierKey));
      $('clear-tier-btn').classList.toggle('hidden', state.tierKey === 'all');
      rebuildTierSelect();
    }

    function scoreTag(score, tier) {
      const s = Number.isFinite(Number(score)) ? Number(score) : 70;
      if (tier === 'stable' || s >= 82) return '<span class="tag tag-ok"><span class="dot dot-ok"></span>' + s + '</span>';
      if (tier === 'elevated' || s < 65) return '<span class="tag tag-danger"><span class="dot dot-danger"></span>' + s + '</span>';
      return '<span class="tag tag-warn"><span class="dot dot-warn"></span>' + s + '</span>';
    }

    function probeStrip(points) {
      const list = Array.isArray(points) && points.length ? points.slice(-16) : [];
      if (!list.length) return '';
      return '<div class="probe-strip">' + list.map((p) => '<span class="probe-pip ' + (p.ok ? '' : 'fail') + '"></span>').join('') + '</div>';
    }

    const PAGE_SIZE = 20;
    let currentOffers = [];
    let offerLimit = PAGE_SIZE;
    let staticOffersCache = null;
    let staticMerchantsCache = null;

    function renderExpandBar(el, shown, total, unit, onMore, onAll, onCollapse) {
      if (!el) return;
      if (total <= PAGE_SIZE) { el.innerHTML = ''; return; }
      const rem = Math.max(0, total - shown);
      const nextStep = Math.min(PAGE_SIZE, rem);
      let html = '<span class="expand-meta">已展示 ' + shown + ' / ' + total + ' ' + unit + '</span>';
      if (rem > 0) {
        html += '<button type="button" class="btn btn-sm btn-soft" data-exp="more">展开更多 (+' + nextStep + ')</button>';
        if (rem > PAGE_SIZE) html += '<button type="button" class="btn btn-sm" data-exp="all">展开全部 (' + total + ')</button>';
      }
      if (shown > PAGE_SIZE) {
        html += '<button type="button" class="btn btn-sm" data-exp="collapse">收起至前 ' + PAGE_SIZE + ' ' + unit + '</button>';
      }
      el.innerHTML = html;
      el.onclick = (e) => {
        const b = e.target.closest('button[data-exp]');
        if (!b) return;
        const act = b.dataset.exp;
        if (act === 'more') onMore();
        else if (act === 'all') onAll();
        else if (act === 'collapse') onCollapse();
      };
    }

    function filterStaticOffers(all) {
      const qLow = state.q.trim().toLowerCase();
      let list = all.filter((o) => {
        if (state.inStock && !o.inStock) return false;
        if (!state.includeNoise && !o.isCleanComparable) return false;
        if (state.category !== 'all') {
          if (state.category === 'chatgpt') {
            if (!(o.category === 'chatgpt' || o.category === 'codex' || String(o.vendor || '').toLowerCase() === 'openai')) return false;
          } else if (state.category === 'cn_model') {
            const hay = (String(o.vendor || '') + ' ' + String(o.title || '') + ' ' + String(o.product || '')).toLowerCase();
            if (!(o.category === 'cn_model' || /deepseek|glm|zhipu|智谱|kimi|moonshot|minimax|qwen|千问/.test(hay))) return false;
          } else if (state.category === 'muse') {
            const hay = (String(o.vendor || '') + ' ' + String(o.title || '') + ' ' + String(o.product || '')).toLowerCase();
            if (!(o.category === 'muse' || /muse/.test(hay))) return false;
          } else if (o.category !== state.category) {
            return false;
          }
        }
        if (state.vendor !== 'all' && String(o.vendor || '').toLowerCase() !== state.vendor.toLowerCase()) return false;
        if (state.tierKey !== 'all' && o.tierKey !== state.tierKey) return false;
        if (state.delivery !== 'all') {
          if (state.delivery === 'dedicated') {
            if (!['dedicated_topup', 'dedicated_account', 'cdk_code'].includes(o.deliveryTier)) return false;
          } else if (o.deliveryTier !== state.delivery) {
            return false;
          }
        }
        if (state.merchantId !== 'all' && o.merchantId !== state.merchantId) return false;
        if (state.risk !== 'all' && o.riskTier !== state.risk) return false;
        if (qLow) {
          const hay = (String(o.title || '') + ' ' + String(o.merchantName || '') + ' ' + String(o.product || '') + ' ' + String(o.vendor || '')).toLowerCase();
          if (!hay.includes(qLow)) return false;
        }
        return true;
      });
      if (state.sort === 'risk') {
        list = list.slice().sort((a, b) => (Number(b.riskScore) || 0) - (Number(a.riskScore) || 0) || (Number(a.priceCny) || 99999) - (Number(b.priceCny) || 99999));
      } else if (state.sort === 'price_desc') {
        list = list.slice().sort((a, b) => (Number(b.priceCny) || 0) - (Number(a.priceCny) || 0));
      } else {
        list = list.slice().sort((a, b) => (Number(a.priceCny) || 99999) - (Number(b.priceCny) || 99999));
      }
      return list;
    }

    function renderOfferRows() {
      const tbody = $('offers-tbody');
      if (!currentOffers.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">暂无符合条件的报价</td></tr>';
        renderExpandBar($('offers-expand-bar'), 0, 0, '条');
        return;
      }
      const slice = currentOffers.slice(0, offerLimit);
      tbody.innerHTML = slice.map((o) => {
        const refText = o.officialRefCny
          ? '官价 ¥' + esc(o.officialRefCny) + (o.priceDeviationPct !== null && o.priceDeviationPct !== undefined ? ' · ' + (o.priceDeviationPct > 0 ? '+' : '') + esc(o.priceDeviationPct) + '%' : '')
          : (o.billingCycle || '');
        const formCls = o.deliveryTier === 'shared_pool' ? 'tag-warn' : 'tag-muted';
        return '<tr>' +
          '<td><div class="row-title">' + esc(o.title) + '</div><div class="sub-text">' + esc(o.vendor) + ' · ' + esc(o.product) + (o.inStock ? '' : ' · 缺货') + '</div></td>' +
          '<td><div style="font-weight:500;">' + esc(o.merchantName) + '</div><div style="margin-top:4px;"><span class="tag ' + formCls + '">' + esc(o.deliveryLabel || '独享') + '</span></div></td>' +
          '<td class="num-right"><div class="price-val">¥' + esc(o.priceCny) + '</div>' + (refText ? '<div class="sub-text mono">' + esc(refText) + '</div>' : '') + '</td>' +
          '<td>' + scoreTag(o.riskScore, o.riskTier) + (o.warranty ? '<div class="sub-text">' + esc(o.warranty.slice(0, 22)) + '</div>' : '') + '</td>' +
          '<td class="num-right">' + (o.url ? '<a class="row-link" href="' + esc(o.url) + '" target="_blank" rel="noopener noreferrer">去看看</a>' : '—') + '</td>' +
        '</tr>';
      }).join('');
      renderExpandBar(
        $('offers-expand-bar'),
        slice.length,
        currentOffers.length,
        '条',
        () => { offerLimit += PAGE_SIZE; renderOfferRows(); },
        () => { offerLimit = currentOffers.length; renderOfferRows(); },
        () => { offerLimit = PAGE_SIZE; renderOfferRows(); $('offers').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      );
    }

    async function loadOffers() {
      offerLimit = PAGE_SIZE;
      const tbody = $('offers-tbody');
      try {
        if (!window.__BURNLESS_STATIC__) {
          const params = new URLSearchParams();
          if (state.category !== 'all') params.set('category', state.category);
          if (state.vendor !== 'all') params.set('vendor', state.vendor);
          if (state.tierKey !== 'all') params.set('tier_key', state.tierKey);
          if (state.delivery !== 'all') params.set('delivery_tier', state.delivery);
          if (state.merchantId !== 'all') params.set('merchant_id', state.merchantId);
          if (state.risk !== 'all') params.set('risk_tier', state.risk);
          if (state.q.trim()) params.set('q', state.q.trim());
          params.set('sort', state.sort);
          params.set('in_stock', state.inStock ? '1' : '0');
          params.set('include_noise', state.includeNoise ? '1' : '0');
          const res = await fetch('/api/offers?' + params.toString());
          if (res.ok) {
            const data = await res.json();
            currentOffers = data.offers || [];
            $('offer-result-count').textContent = data.count || currentOffers.length;
            renderOfferRows();
            return;
          }
        }
        if (!staticOffersCache) {
          const sr = await fetch('./data/offers.json');
          const sj = await sr.json();
          staticOffersCache = sj.offers || [];
        }
        currentOffers = filterStaticOffers(staticOffersCache);
        $('offer-result-count').textContent = currentOffers.length;
        renderOfferRows();
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">加载失败：' + esc(e.message) + '</td></tr>';
      }
    }

    let allCardShops = [];
    let shopPlatFilter = 'all';
    let shopLimit = PAGE_SIZE;

    function platLabel(eng) {
      if (eng === 'catfk-shop') return '云猫寄售';
      if (eng === 'ldxp-shop') return '链动小铺';
      if (eng === 'shop-16688') return '16688';
      if (eng === 'acg-faka') return '异次元发卡';
      if (String(eng || '').startsWith('dujiaoka')) return '独角数卡';
      return '独立站';
    }

    function updatePlatPillCounts() {
      const counts = {
        all: allCardShops.length,
        'catfk-shop': allCardShops.filter((m) => m.engine === 'catfk-shop').length,
        'shop-16688': allCardShops.filter((m) => m.engine === 'shop-16688').length,
        'ldxp-shop': allCardShops.filter((m) => m.engine === 'ldxp-shop').length,
        'acg-faka': allCardShops.filter((m) => m.engine === 'acg-faka').length,
        indie: allCardShops.filter((m) => !['catfk-shop', 'ldxp-shop', 'shop-16688', 'acg-faka'].includes(m.engine)).length,
      };
      const labels = { all: '全部号商', 'catfk-shop': '云猫寄售', 'shop-16688': '16688', 'ldxp-shop': '链动小铺', 'acg-faka': '异次元发卡', indie: '独立站 / 独角数卡' };
      document.querySelectorAll('#shop-plat-pills .pill').forEach((b) => {
        const k = b.dataset.splat;
        if (labels[k]) b.textContent = labels[k] + ' (' + (counts[k] || 0) + ')';
      });
    }

    function renderShopCards() {
      const list = allCardShops.filter((m) => {
        if (shopPlatFilter === 'all') return true;
        if (shopPlatFilter === 'indie') return !['catfk-shop', 'ldxp-shop', 'shop-16688', 'acg-faka'].includes(m.engine);
        return m.engine === shopPlatFilter;
      });
      if (!list.length) {
        $('cardshop-merchants-grid').innerHTML = '<div class="empty-state" style="grid-column:1/-1;">暂无该平台号商</div>';
        renderExpandBar($('shops-expand-bar'), 0, 0, '家');
        return;
      }
      const slice = list.slice(0, shopLimit);
      $('cardshop-merchants-grid').innerHTML = slice.map((m) =>
        '<article class="site-card">' +
          '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">' +
            '<div><div class="row-title" style="font-size:15px;">' + esc(m.name) + '</div><div class="sub-text">' + esc(platLabel(m.engine)) + ' · ' + esc(m.activeItemCount) + ' 条在售 · 7日 ' + esc(m.uptime7d ?? 100) + '%</div></div>' +
            scoreTag(m.stabilityScore, m.stabilityTier) +
          '</div>' +
          probeStrip(m.probePoints) +
          '<div class="sub-text">' + esc((m.paymentMethods || []).join(' / ') || '在线支付') + (m.avgLatencyMs ? ' · ' + esc(m.avgLatencyMs) + 'ms' : '') + '</div>' +
          '<div style="display:flex; gap:8px; margin-top:auto; padding-top:6px;">' +
            '<button type="button" class="btn btn-sm btn-primary pick-shop" data-mid="' + esc(m.id) + '">看报价</button>' +
            (m.homepage ? '<a class="btn btn-sm" href="' + esc(m.homepage) + '" target="_blank" rel="noopener noreferrer">官网</a>' : '') +
          '</div>' +
        '</article>'
      ).join('');
      renderExpandBar(
        $('shops-expand-bar'),
        slice.length,
        list.length,
        '家',
        () => { shopLimit += PAGE_SIZE; renderShopCards(); },
        () => { shopLimit = list.length; renderShopCards(); },
        () => { shopLimit = PAGE_SIZE; renderShopCards(); }
      );
    }

    async function loadMerchants() {
      try {
        let merchants = null;
        if (!window.__BURNLESS_STATIC__) {
          const res = await fetch('/api/merchants?kind=cardshop&sort=stability');
          if (res.ok) {
            const data = await res.json();
            merchants = data.merchants || [];
          }
        }
        if (!merchants) {
          if (!staticMerchantsCache) {
            const sr = await fetch('./data/merchants.json');
            staticMerchantsCache = await sr.json();
          }
          merchants = staticMerchantsCache.cardshops || [];
        }
        allCardShops = merchants;
        $('merchant-count-badge').textContent = allCardShops.length;
        updatePlatPillCounts();
        const sel = $('f-merchant');
        sel.innerHTML = '<option value="all">全部号商 (' + allCardShops.length + ')</option>' +
          allCardShops.map((m) => '<option value="' + esc(m.id) + '">' + esc(m.name) + ' (' + esc(m.activeItemCount) + ')</option>').join('');
        if (state.merchantId !== 'all') sel.value = state.merchantId;
        renderShopCards();
      } catch {}
    }

    $('shop-plat-pills').addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      shopPlatFilter = btn.dataset.splat;
      shopLimit = PAGE_SIZE;
      document.querySelectorAll('#shop-plat-pills .pill').forEach((b) => b.classList.toggle('active', b === btn));
      renderShopCards();
    });

    function switchView(v) {
      state.view = v;
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
      $('offers-table-view').classList.toggle('hidden', v !== 'table');
      $('offers-controls').classList.toggle('hidden', v !== 'table');
      $('offers-merchants-view').classList.toggle('hidden', v !== 'merchants');
    }

    document.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));

    $('carousel-track').addEventListener('click', (e) => {
      const card = e.target.closest('.deal-card');
      if (!card) return;
      state.tierKey = state.tierKey === card.dataset.tierKey ? 'all' : card.dataset.tierKey;
      state.category = 'all';
      state.vendor = 'all';
      switchView('table');
      syncVisualState();
      loadOffers();
      $('offers').scrollIntoView({ behavior: 'smooth' });
    });

    $('clear-tier-btn').addEventListener('click', () => { state.tierKey = 'all'; syncVisualState(); loadOffers(); });

    $('cat-pills').addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      state.category = btn.dataset.cat;
      state.vendor = 'all';
      state.tierKey = 'all';
      syncVisualState();
      loadOffers();
    });

    $('cardshop-merchants-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.pick-shop');
      if (!btn) return;
      state.merchantId = btn.dataset.mid;
      state.tierKey = 'all';
      state.category = 'all';
      $('f-merchant').value = state.merchantId;
      switchView('table');
      syncVisualState();
      loadOffers();
    });

    $('f-tier').addEventListener('change', (e) => { state.tierKey = e.target.value; syncVisualState(); loadOffers(); });
    $('f-delivery').addEventListener('change', (e) => { state.delivery = e.target.value; loadOffers(); });
    $('f-merchant').addEventListener('change', (e) => { state.merchantId = e.target.value; loadOffers(); });
    $('f-risk').addEventListener('change', (e) => { state.risk = e.target.value; loadOffers(); });
    $('f-sort').addEventListener('change', (e) => { state.sort = e.target.value; loadOffers(); });
    $('f-instock').addEventListener('change', (e) => { state.inStock = e.target.checked; loadOffers(); });
    $('f-clean-only').addEventListener('change', (e) => { state.includeNoise = !e.target.checked; loadOffers(); });

    let qTimer = null;
    $('f-q').addEventListener('input', (e) => {
      state.q = e.target.value;
      clearTimeout(qTimer);
      qTimer = setTimeout(loadOffers, 180);
    });

    $('reset-offers-btn').addEventListener('click', () => {
      Object.assign(state, { category: 'all', vendor: 'all', tierKey: 'all', delivery: 'all', merchantId: 'all', risk: 'all', sort: 'price', q: '', inStock: true, includeNoise: true });
      $('f-tier').value = 'all'; $('f-delivery').value = 'all'; $('f-merchant').value = 'all'; $('f-risk').value = 'all'; $('f-sort').value = 'price'; $('f-q').value = '';
      $('f-instock').checked = true; $('f-clean-only').checked = false;
      syncVisualState();
      loadOffers();
    });

    syncVisualState();
    loadMerchants();
    loadOffers();
  })();
  </script>`

  return renderShell({
    activePage: 'home',
    title: '卡网比价',
    description: '实时汇总全网 AI 订阅卡网与号商价格，今日稳健最低价一目了然。',
    overview,
    bodyHtml,
    scriptHtml,
    staticMode,
  })
}

/* ============================================================================
 * PAGE 2: RELAYS (/relays) — 中转站导航与精确单价（价目表 / 全部站点双视图）
 * ============================================================================ */
function renderRelaysPage({ overview, staticMode = false }) {
  const s = overview.summary || {}
  const welfareSites = overview.welfareSites || []

  const welfareHtml = welfareSites.length
    ? welfareSites
        .map(
          (w) => `
        <div class="site-card" style="padding:18px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong style="font-size:14px;">${esc(w.name)}</strong>
            ${w.apiOnline ? `<span class="tag tag-ok">${esc(w.latencyMs || '')}ms</span>` : `<span class="tag tag-muted">离线</span>`}
          </div>
          <div class="sub-text">${esc(w.creditSummary || w.subtitle || '以站点规则为准')}</div>
          <div style="margin-top:auto;"><a class="row-link" href="${esc(w.homeUrl)}" target="_blank" rel="noopener noreferrer">前往</a></div>
        </div>`
        )
        .join('')
    : ''

  const bodyHtml = `
    <section class="page-header">
      <div class="container page-header-row">
        <div>
          <h1 class="page-title">中转站</h1>
          <p class="page-lead">已实时接入 ${esc(s.totalRelayCount || 0)} 家中转站与官方基线，直接核对输入、输出与缓存读取单价。</p>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <div class="segmented" id="relay-view-tabs">
            <button type="button" class="seg-btn active" data-rview="prices">精确价目 (${esc(s.relayModelsCount || 0)})</button>
            <button type="button" class="seg-btn" data-rview="sites">全部站点 (${esc(s.totalRelayCount || 0)})</button>
          </div>
          <button type="button" class="btn btn-soft" id="toggle-calc-btn">按任务算账</button>
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="calc-drawer hidden" id="cost-calc-box">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
            <strong style="font-size:15px;">多维真实成本核算</strong>
            <div class="pill-strip" id="calc-presets">
              <button type="button" class="pill active" data-in="15" data-cw="15" data-cr="120" data-out="6">Coding Agent</button>
              <button type="button" class="pill" data-in="30" data-cw="30" data-cr="60" data-out="4">长文档分析</button>
              <button type="button" class="pill" data-in="5" data-cw="5" data-cr="15" data-out="3">多轮对话</button>
              <button type="button" class="pill" data-in="10" data-cw="0" data-cr="0" data-out="15">无缓存批量</button>
            </div>
          </div>
          <div class="calc-grid">
            <div class="calc-field"><label for="calc-in">新输入（万 tokens）</label><input type="number" id="calc-in" min="0" step="1" value="15" /></div>
            <div class="calc-field"><label for="calc-cw">缓存写入（万 tokens）</label><input type="number" id="calc-cw" min="0" step="1" value="15" /></div>
            <div class="calc-field"><label for="calc-cr">缓存读取（万 tokens）</label><input type="number" id="calc-cr" min="0" step="1" value="120" /></div>
            <div class="calc-field"><label for="calc-out">输出（万 tokens）</label><input type="number" id="calc-out" min="0" step="1" value="6" /></div>
          </div>
          <div class="calc-summary">
            <div id="calc-selected-label" style="font-size:13px; color:var(--ink-2);">点击下方任意模型的「算账」套入真实单价</div>
            <div id="calc-total-price" class="price-val" style="color:var(--accent);">—</div>
          </div>
        </div>

        <div id="relay-prices-pane">
          <div class="pill-strip" id="relay-vendor-pills" style="margin-bottom:16px;">
            <button type="button" class="pill active" data-vendor="all">全部</button>
            <button type="button" class="pill" data-vendor="anthropic">Claude</button>
            <button type="button" class="pill" data-vendor="google">Gemini</button>
            <button type="button" class="pill" data-vendor="openai">OpenAI / Codex</button>
            <button type="button" class="pill" data-vendor="deepseek">DeepSeek</button>
            <button type="button" class="pill" data-vendor="xai">Grok</button>
            <button type="button" class="pill" data-vendor="cn">国产模型</button>
          </div>

          <div class="toolbar">
            <select id="r-family" class="ctrl-select" aria-label="类型">
              <option value="all">全部类型</option>
              <option value="coding_agent">编程 / Agent</option>
              <option value="chat_flagship">综合对话</option>
              <option value="reasoning">深度推理</option>
              <option value="fast_budget">高速轻量</option>
              <option value="image_gen">生图</option>
              <option value="video_gen">视频</option>
            </select>
            <select id="r-kind" class="ctrl-select" aria-label="来源">
              <option value="all">中转与官方</option>
              <option value="relay">仅中转站</option>
              <option value="official">仅官方原价</option>
            </select>
            <select id="r-provider" class="ctrl-select" aria-label="站点">
              <option value="all">全部站点</option>
            </select>
            <select id="r-sort" class="ctrl-select" aria-label="排序">
              <option value="blended">综合最低</option>
              <option value="multiplier">倍率最低</option>
              <option value="input">输入最低</option>
              <option value="output">输出最低</option>
              <option value="cached">缓存读最低</option>
              <option value="stability">稳健优先</option>
            </select>
            <input type="search" id="r-q" class="ctrl-input" placeholder="搜模型名或站点..." />
            <label class="ctrl-check"><input type="checkbox" id="r-cache-only" /> 公开缓存价</label>
          </div>

          <div class="table-card">
            <table class="clean-table">
              <thead>
                <tr>
                  <th>模型与分组</th>
                  <th>站点</th>
                  <th class="num-right">倍率</th>
                  <th class="num-right">输入 (¥/1M)</th>
                  <th class="num-right">输出 (¥/1M)</th>
                  <th class="num-right">缓存读 (¥/1M)</th>
                  <th class="num-right">操作</th>
                </tr>
              </thead>
              <tbody id="relays-tbody">
                <tr><td colspan="7" class="empty-state">加载中...</td></tr>
              </tbody>
            </table>
          </div>
          <div class="expand-bar" id="relays-expand-bar"></div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; font-size:12.5px; color:var(--muted);">
            <span>匹配 <strong id="relay-result-count" style="color:var(--ink);">—</strong> 条价目</span>
            <button type="button" class="btn btn-sm btn-soft" id="reset-relays-btn">重置</button>
          </div>
        </div>

        <div id="relay-sites-pane" class="hidden">
          <div class="pill-strip" id="relay-dir-pills" style="margin-bottom:22px;">
            <button type="button" class="pill active" data-rfilter="all">全部站点</button>
            <button type="button" class="pill" data-rfilter="sub2api">Sub2API</button>
            <button type="button" class="pill" data-rfilter="new-api">New-API</button>
            <button type="button" class="pill" data-rfilter="priced">公开价目</button>
            <button type="button" class="pill" data-rfilter="login">登录后查价</button>
          </div>
          <div class="grid-3" id="relay-merchants-grid"></div>
          <div class="expand-bar" id="relay-sites-expand-bar"></div>
          ${
            welfareHtml
              ? `<details style="margin-top:36px;">
                   <summary style="cursor:pointer; font-size:14px; font-weight:500; color:var(--ink-2);">免费试用 / 公益额度站 (${esc(s.welfareOnlineCount || 0)} 家在线)</summary>
                   <div class="grid-4" style="margin-top:18px;">${welfareHtml}</div>
                 </details>`
              : ''
          }
        </div>
      </div>
    </section>
  `

  const scriptHtml = `<script>
  (function(){
    const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const $ = (id) => document.getElementById(id);
    const urlParams = new URLSearchParams(location.search);

    const state = {
      rview: urlParams.get('tab') === 'sites' ? 'sites' : 'prices',
      dirFilter: 'all',
      vendor: urlParams.get('vendor') || 'all',
      family: urlParams.get('family') || 'all',
      kind: urlParams.get('kind') || 'all',
      provider: urlParams.get('provider') || 'all',
      sort: 'blended',
      cacheOnly: false,
      q: urlParams.get('q') || '',
      allRelays: [],
      currentModels: [],
      selectedModel: null,
    };

    if (state.q) $('r-q').value = state.q;
    if (state.family !== 'all') $('r-family').value = state.family;
    if (state.kind !== 'all') $('r-kind').value = state.kind;

    function switchRView(v) {
      state.rview = v;
      document.querySelectorAll('#relay-view-tabs .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.rview === v));
      $('relay-prices-pane').classList.toggle('hidden', v !== 'prices');
      $('relay-sites-pane').classList.toggle('hidden', v !== 'sites');
    }

    function fmtPrice(v) {
      if (v === null || v === undefined || v === '') return '<span style="color:var(--muted);">—</span>';
      const n = Number(v);
      if (!Number.isFinite(n)) return '—';
      if (n === 0) return '<span class="tag tag-ok">免费</span>';
      return '¥' + (n < 0.01 ? n.toFixed(4) : n < 1 ? n.toFixed(3) : n.toFixed(2));
    }

    function engineTag(eng) {
      if (eng === 'sub2api' || eng === '66code') return 'Sub2API';
      if (eng === 'new-api') return 'New-API';
      if (eng === 'relay-probe') return '登录查价';
      return '聚合路由';
    }

    function scoreTag(score, isOfficial) {
      if (isOfficial) return '<span class="tag tag-muted">官方</span>';
      const s = Number.isFinite(Number(score)) ? Number(score) : 70;
      if (s >= 80) return '<span class="tag tag-ok"><span class="dot dot-ok"></span>' + s + '</span>';
      if (s < 65) return '<span class="tag tag-danger"><span class="dot dot-danger"></span>' + s + '</span>';
      return '<span class="tag tag-warn"><span class="dot dot-warn"></span>' + s + '</span>';
    }

    const PAGE_SIZE = 20;
    let modelLimit = PAGE_SIZE;
    let siteLimit = PAGE_SIZE;
    let staticModelsCache = null;
    let staticRelaysCache = null;

    function renderExpandBar(el, shown, total, unit, onMore, onAll, onCollapse) {
      if (!el) return;
      if (total <= PAGE_SIZE) { el.innerHTML = ''; return; }
      const rem = Math.max(0, total - shown);
      const nextStep = Math.min(PAGE_SIZE, rem);
      let html = '<span class="expand-meta">已展示 ' + shown + ' / ' + total + ' ' + unit + '</span>';
      if (rem > 0) {
        html += '<button type="button" class="btn btn-sm btn-soft" data-exp="more">展开更多 (+' + nextStep + ')</button>';
        if (rem > PAGE_SIZE) html += '<button type="button" class="btn btn-sm" data-exp="all">展开全部 (' + total + ')</button>';
      }
      if (shown > PAGE_SIZE) {
        html += '<button type="button" class="btn btn-sm" data-exp="collapse">收起至前 ' + PAGE_SIZE + ' ' + unit + '</button>';
      }
      el.innerHTML = html;
      el.onclick = (e) => {
        const b = e.target.closest('button[data-exp]');
        if (!b) return;
        const act = b.dataset.exp;
        if (act === 'more') onMore();
        else if (act === 'all') onAll();
        else if (act === 'collapse') onCollapse();
      };
    }

    function renderRelayCards() {
      const grid = $('relay-merchants-grid');
      const list = state.allRelays.filter((m) => {
        if (state.dirFilter === 'sub2api') return m.engine === 'sub2api' || m.engine === '66code';
        if (state.dirFilter === 'new-api') return m.engine === 'new-api';
        if (state.dirFilter === 'priced') return m.activeItemCount > 0;
        if (state.dirFilter === 'login') return m.engine === 'relay-probe' || m.activeItemCount === 0;
        return true;
      });
      if (!list.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">暂无匹配站点</div>';
        renderExpandBar($('relay-sites-expand-bar'), 0, 0, '家');
        return;
      }
      const slice = list.slice(0, siteLimit);
      grid.innerHTML = slice.map((m) => {
        const pts = (m.probePoints || []).slice(-14).map((p) => '<span class="probe-pip ' + (p.ok ? '' : 'fail') + '"></span>').join('');
        return '<article class="site-card">' +
          '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">' +
            '<div><div class="row-title" style="font-size:15px;">' + esc(m.name) + '</div><div class="sub-text">' + esc(engineTag(m.engine)) + (m.activeItemCount > 0 ? ' · ' + esc(m.activeItemCount) + ' 款模型' : '') + '</div></div>' +
            scoreTag(m.stabilityScore, false) +
          '</div>' +
          (pts ? '<div class="probe-strip">' + pts + '</div>' : '') +
          '<div class="sub-text">' + (m.uptime7d !== null ? '7日在线 ' + esc(m.uptime7d) + '%' : '') + (m.avgLatencyMs ? ' · ' + esc(m.avgLatencyMs) + 'ms' : '') + '</div>' +
          '<div style="display:flex; gap:8px; margin-top:auto; padding-top:4px;">' +
            (m.activeItemCount > 0 ? '<button type="button" class="btn btn-sm btn-primary pick-relay-btn" data-pid="' + esc(m.id) + '">看价目</button>' : '<span class="tag tag-warn">登录后查价</span>') +
            (m.homepage ? '<a class="btn btn-sm" href="' + esc(m.homepage) + '" target="_blank" rel="noopener noreferrer" style="margin-left:auto;">官网</a>' : '') +
          '</div>' +
        '</article>';
      }).join('');
      renderExpandBar(
        $('relay-sites-expand-bar'),
        slice.length,
        list.length,
        '家',
        () => { siteLimit += PAGE_SIZE; renderRelayCards(); },
        () => { siteLimit = list.length; renderRelayCards(); },
        () => { siteLimit = PAGE_SIZE; renderRelayCards(); }
      );
    }

    function updateCalc() {
      const m = state.selectedModel || state.currentModels.find((x) => x.inputCnyPer1M !== null && x.outputCnyPer1M !== null);
      if (!m) {
        $('calc-selected-label').textContent = '当前列表暂无按 Token 计费模型';
        $('calc-total-price').textContent = '—';
        return;
      }
      if (m.perRequestCny !== null && m.perRequestCny > 0 && m.inputCnyPer1M === null) {
        $('calc-selected-label').innerHTML = '<strong>' + esc(m.canonicalModel) + '</strong> · ' + esc(m.providerName) + ' · 按次 ¥' + esc(m.perRequestCny) + ' × 20';
        $('calc-total-price').textContent = '¥' + (m.perRequestCny * 20).toFixed(2);
        return;
      }
      const inW = Math.max(0, Number($('calc-in').value) || 0);
      const cwW = Math.max(0, Number($('calc-cw').value) || 0);
      const crW = Math.max(0, Number($('calc-cr').value) || 0);
      const outW = Math.max(0, Number($('calc-out').value) || 0);
      const inR = Number(m.inputCnyPer1M) || 0;
      const outR = Number(m.outputCnyPer1M) || 0;
      const hasCr = m.cachedCnyPer1M !== null && m.cachedCnyPer1M !== undefined;
      const crR = hasCr ? Number(m.cachedCnyPer1M) : inR * 0.1;
      const total = (inW / 100) * inR + (cwW / 100) * (inR * 1.25) + (crW / 100) * crR + (outW / 100) * outR;
      $('calc-selected-label').innerHTML = '<strong>' + esc(m.canonicalModel) + '</strong> · ' + esc(m.providerName) +
        '<div class="sub-text">输入 ¥' + ((inW / 100) * inR).toFixed(2) + ' · 缓存写 ¥' + ((cwW / 100) * inR * 1.25).toFixed(2) +
        ' · 缓存读 ¥' + ((crW / 100) * crR).toFixed(2) + (hasCr ? '' : '（按1折估）') + ' · 输出 ¥' + ((outW / 100) * outR).toFixed(2) + '</div>';
      $('calc-total-price').textContent = '¥' + total.toFixed(2);
    }

    function filterStaticModels(all) {
      const qLow = state.q.trim().toLowerCase();
      let list = all.filter((m) => {
        const cm = String(m.canonicalModel || '').toLowerCase();
        if (state.vendor !== 'all') {
          if (state.vendor === 'openai' && !(cm.includes('gpt') || cm.includes('codex') || cm.startsWith('o3') || cm.startsWith('o4') || cm.includes('sora'))) return false;
          if (state.vendor === 'anthropic' && !cm.includes('claude')) return false;
          if (state.vendor === 'google' && !(cm.includes('gemini') || cm.includes('veo') || cm.includes('banana'))) return false;
          if (state.vendor === 'deepseek' && !cm.includes('deepseek')) return false;
          if (state.vendor === 'xai' && !cm.includes('grok')) return false;
          if (state.vendor === 'cn' && !(cm.includes('glm') || cm.includes('kimi') || cm.includes('qwen') || cm.includes('minimax') || cm.includes('hy4') || cm.includes('seed'))) return false;
        }
        if (state.family !== 'all' && m.modelFamily !== state.family) return false;
        if (state.kind !== 'all' && m.providerKind !== state.kind) return false;
        if (state.provider !== 'all' && m.providerId !== state.provider) return false;
        if (state.cacheOnly && !(Number(m.cachedCnyPer1M) > 0)) return false;
        if (qLow) {
          const hay = (String(m.model || '') + ' ' + cm + ' ' + String(m.providerName || '')).toLowerCase();
          if (!hay.includes(qLow)) return false;
        }
        return true;
      });
      const numOr = (v, fb) => (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : fb);
      if (state.sort === 'multiplier') {
        list = list.slice().sort((a, b) => {
          const av = numOr(a.multiplierValue, 99999);
          const bv = numOr(b.multiplierValue, 99999);
          return av !== bv ? av - bv : numOr(a.blendedCnyPer1M ?? a.perRequestCny, 99999) - numOr(b.blendedCnyPer1M ?? b.perRequestCny, 99999);
        });
      } else if (state.sort === 'input') {
        list = list.slice().sort((a, b) => numOr(a.inputCnyPer1M ?? a.perRequestCny, 99999) - numOr(b.inputCnyPer1M ?? b.perRequestCny, 99999));
      } else if (state.sort === 'output') {
        list = list.slice().sort((a, b) => numOr(a.outputCnyPer1M ?? a.perRequestCny, 99999) - numOr(b.outputCnyPer1M ?? b.perRequestCny, 99999));
      } else if (state.sort === 'cached') {
        list = list.slice().sort((a, b) => {
          const ah = a.cachedCnyPer1M != null ? 0 : 1;
          const bh = b.cachedCnyPer1M != null ? 0 : 1;
          return ah !== bh ? ah - bh : numOr(a.cachedCnyPer1M, 99999) - numOr(b.cachedCnyPer1M, 99999);
        });
      } else if (state.sort === 'stability') {
        list = list.slice().sort((a, b) => numOr(b.providerStability, 70) - numOr(a.providerStability, 70) || numOr(a.blendedCnyPer1M ?? a.perRequestCny, 99999) - numOr(b.blendedCnyPer1M ?? b.perRequestCny, 99999));
      } else {
        list = list.slice().sort((a, b) => numOr(a.blendedCnyPer1M ?? a.perRequestCny, 99999) - numOr(b.blendedCnyPer1M ?? b.perRequestCny, 99999));
      }
      return list;
    }

    function renderModelRows() {
      const tbody = $('relays-tbody');
      if (!state.currentModels.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">暂无匹配价目</td></tr>';
        renderExpandBar($('relays-expand-bar'), 0, 0, '条');
        updateCalc();
        return;
      }
      const slice = state.currentModels.slice(0, modelLimit);
      tbody.innerHTML = slice.map((m, idx) => {
        const isReq = m.perRequestCny !== null && m.perRequestCny > 0 && m.inputCnyPer1M === null;
        const unit = m.category === 'video' ? '次' : '张';
        const cacheHtml = m.cachedCnyPer1M !== null && m.cachedCnyPer1M !== undefined
          ? '<span class="mono" style="color:var(--ok); font-weight:600;">' + fmtPrice(m.cachedCnyPer1M) + '</span>'
          : '<span style="color:var(--muted);">—</span>';
        const toneCls = m.multiplierTone === 'ok' ? 'tag-ok' : m.multiplierTone === 'warn' ? 'tag-warn' : 'tag-muted';
        const multHtml = '<span class="tag ' + toneCls + ' mono">' + esc(m.multiplierLabel || '—') + '</span>' +
          (m.multiplierSub ? '<div class="sub-text mono">' + esc(m.multiplierSub) + '</div>' : '');
        const cleanNote = String(m.note || '')
          .replace(/\\([\\d.]+×\\)/g, '')
          .replace(/(?:\\s*·\\s*)?汇率\\s*¥[\\d.]+\\/\\$1/g, '')
          .replace(/^\\s*·\\s*|\\s*·\\s*$/g, '')
          .trim();
        return '<tr>' +
          '<td><div class="row-title">' + esc(m.canonicalModel) + '</div>' + (cleanNote ? '<div class="sub-text">' + esc(cleanNote) + '</div>' : '') + '</td>' +
          '<td><div style="font-weight:500;">' + esc(m.providerName) + '</div><div style="margin-top:4px;">' + scoreTag(m.providerStability, m.providerKind === 'official') + '</div></td>' +
          '<td class="num-right">' + multHtml + '</td>' +
          '<td class="num-right mono">' + (isReq ? '<span class="price-val">¥' + esc(m.perRequestCny) + '/' + unit + '</span>' : fmtPrice(m.inputCnyPer1M)) + '</td>' +
          '<td class="num-right mono">' + (isReq ? '<span class="sub-text">按次</span>' : fmtPrice(m.outputCnyPer1M)) + '</td>' +
          '<td class="num-right">' + (isReq ? '—' : cacheHtml) + '</td>' +
          '<td class="num-right" style="white-space:nowrap;">' +
            '<button type="button" class="btn btn-sm btn-soft calc-pick" data-idx="' + idx + '" style="margin-right:6px;">算账</button>' +
            (m.homepage ? '<a class="row-link" href="' + esc(m.homepage) + '" target="_blank" rel="noopener noreferrer">官网</a>' : '') +
          '</td>' +
        '</tr>';
      }).join('');
      renderExpandBar(
        $('relays-expand-bar'),
        slice.length,
        state.currentModels.length,
        '条',
        () => { modelLimit += PAGE_SIZE; renderModelRows(); },
        () => { modelLimit = state.currentModels.length; renderModelRows(); },
        () => { modelLimit = PAGE_SIZE; renderModelRows(); }
      );
      updateCalc();
    }

    async function loadRelayMerchants() {
      try {
        let merchants = null;
        if (!window.__BURNLESS_STATIC__) {
          const res = await fetch('/api/merchants?kind=relay&sort=stability');
          if (res.ok) {
            const data = await res.json();
            merchants = data.merchants || [];
          }
        }
        if (!merchants) {
          if (!staticRelaysCache) {
            const sr = await fetch('./data/merchants.json');
            staticRelaysCache = await sr.json();
          }
          merchants = staticRelaysCache.relays || [];
        }
        state.allRelays = merchants;
        renderRelayCards();
        const sel = $('r-provider');
        sel.innerHTML = '<option value="all">全部站点 (' + state.allRelays.length + ')</option>' +
          state.allRelays.filter((m) => m.activeItemCount > 0).map((m) => '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>').join('');
        if (state.provider !== 'all') sel.value = state.provider;
      } catch {}
    }

    async function loadModels() {
      modelLimit = PAGE_SIZE;
      const tbody = $('relays-tbody');
      try {
        if (!window.__BURNLESS_STATIC__) {
          const params = new URLSearchParams();
          if (state.vendor !== 'all') params.set('vendor', state.vendor);
          if (state.family !== 'all') params.set('family', state.family);
          if (state.kind !== 'all') params.set('provider_kind', state.kind);
          if (state.provider !== 'all') params.set('provider', state.provider);
          if (state.cacheOnly) params.set('cache_only', '1');
          if (state.q.trim()) params.set('q', state.q.trim());
          params.set('sort', state.sort);
          const res = await fetch('/api/relays/models?' + params.toString());
          if (res.ok) {
            const data = await res.json();
            state.currentModels = data.models || [];
            $('relay-result-count').textContent = data.count || state.currentModels.length;
            renderModelRows();
            return;
          }
        }
        if (!staticModelsCache) {
          const sr = await fetch('./data/relay-models.json');
          const sj = await sr.json();
          staticModelsCache = sj.models || [];
        }
        state.currentModels = filterStaticModels(staticModelsCache);
        $('relay-result-count').textContent = state.currentModels.length;
        renderModelRows();
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">加载失败：' + esc(e.message) + '</td></tr>';
      }
    }

    $('relay-view-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.seg-btn');
      if (b) switchRView(b.dataset.rview);
    });
    $('relay-dir-pills').addEventListener('click', (e) => {
      const b = e.target.closest('.pill');
      if (!b) return;
      state.dirFilter = b.dataset.rfilter;
      siteLimit = PAGE_SIZE;
      document.querySelectorAll('#relay-dir-pills .pill').forEach((x) => x.classList.toggle('active', x === b));
      renderRelayCards();
    });
    $('relay-merchants-grid').addEventListener('click', (e) => {
      const b = e.target.closest('.pick-relay-btn');
      if (!b) return;
      state.provider = b.dataset.pid;
      state.kind = 'relay';
      $('r-provider').value = state.provider;
      $('r-kind').value = 'relay';
      switchRView('prices');
      loadModels();
    });
    $('relay-vendor-pills').addEventListener('click', (e) => {
      const b = e.target.closest('.pill');
      if (!b) return;
      state.vendor = b.dataset.vendor;
      document.querySelectorAll('#relay-vendor-pills .pill').forEach((x) => x.classList.toggle('active', x === b));
      loadModels();
    });

    $('r-family').addEventListener('change', (e) => { state.family = e.target.value; loadModels(); });
    $('r-kind').addEventListener('change', (e) => { state.kind = e.target.value; loadModels(); });
    $('r-provider').addEventListener('change', (e) => { state.provider = e.target.value; loadModels(); });
    $('r-sort').addEventListener('change', (e) => { state.sort = e.target.value; loadModels(); });
    $('r-cache-only').addEventListener('change', (e) => { state.cacheOnly = e.target.checked; loadModels(); });
    let qTimer = null;
    $('r-q').addEventListener('input', (e) => { state.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(loadModels, 180); });

    $('reset-relays-btn').addEventListener('click', () => {
      Object.assign(state, { vendor: 'all', family: 'all', kind: 'all', provider: 'all', sort: 'blended', cacheOnly: false, q: '' });
      $('r-family').value = 'all'; $('r-kind').value = 'all'; $('r-provider').value = 'all'; $('r-sort').value = 'blended'; $('r-cache-only').checked = false; $('r-q').value = '';
      document.querySelectorAll('#relay-vendor-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.vendor === 'all'));
      loadModels();
    });

    $('toggle-calc-btn').addEventListener('click', () => {
      const hidden = $('cost-calc-box').classList.toggle('hidden');
      $('toggle-calc-btn').textContent = hidden ? '按任务算账' : '收起计算器';
      if (!hidden) updateCalc();
    });
    $('calc-presets').addEventListener('click', (e) => {
      const b = e.target.closest('.pill');
      if (!b) return;
      document.querySelectorAll('#calc-presets .pill').forEach((x) => x.classList.toggle('active', x === b));
      $('calc-in').value = b.dataset.in; $('calc-cw').value = b.dataset.cw; $('calc-cr').value = b.dataset.cr; $('calc-out').value = b.dataset.out;
      updateCalc();
    });
    ['calc-in', 'calc-cw', 'calc-cr', 'calc-out'].forEach((id) => $(id).addEventListener('input', updateCalc));

    $('relays-tbody').addEventListener('click', (e) => {
      const b = e.target.closest('.calc-pick');
      if (!b) return;
      state.selectedModel = state.currentModels[Number(b.dataset.idx)];
      $('cost-calc-box').classList.remove('hidden');
      $('toggle-calc-btn').textContent = '收起计算器';
      updateCalc();
      $('cost-calc-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    switchRView(state.rview);
    loadRelayMerchants();
    loadModels();
  })();
  </script>`

  return renderShell({
    activePage: 'relays',
    title: '中转站',
    description: '实时监测全网 AI 中转站在线率、分组倍率、输入输出与缓存读取精确单价。',
    overview,
    bodyHtml,
    scriptHtml,
    staticMode,
  })
}

/* ============================================================================
 * PAGE 3: MODELS (/models & /benchmarks) — 各家模型 × 多权威榜单分数 + 官方价格
 * ============================================================================ */
function renderModelsPage({ overview, staticMode = false }) {
  const aa = overview.aaBenchSnapshot || {}
  const fx = overview.usdToCny || 7.25
  const guides = overview.officialGuides?.guides || []
  const learnBase = pageHref('learn', staticMode)
  const relaysBase = pageHref('relays', staticMode)
  const guideAnchorByVendor = Object.fromEntries(guides.map((g) => [g.vendor.toLowerCase(), `${learnBase}#${g.id}`]))

  const vendorBadgeSvg = (v) => {
    const k = String(v || '').toLowerCase()
    if (k.includes('anthropic') || k.includes('claude')) {
      return '<span class="vendor-emblem" style="color:#EA7A52; border-color:rgba(234,122,82,.35); background:rgba(234,122,82,.12);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4L4.5 20h3.6l1.7-3.8h4.4L15.9 20h3.6L12 4z"/><path d="M10.4 13.5L12 9.8l1.6 3.7h-3.2z"/></svg></span>'
    }
    if (k.includes('openai') || k.includes('chatgpt') || k.includes('gpt')) {
      return '<span class="vendor-emblem" style="color:#10B981; border-color:rgba(16,185,129,.35); background:rgba(16,185,129,.12);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="12 2.5 20 7 20 17 12 21.5 4 17 4 7"/><circle cx="12" cy="12" r="3.2"/></svg></span>'
    }
    if (k.includes('google') || k.includes('gemini')) {
      return '<span class="vendor-emblem" style="color:#3B82F6; border-color:rgba(59,130,246,.35); background:rgba(59,130,246,.12);"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.7 5.2 4.8 9.3 10 10-5.2.7-9.3 4.8-10 10-.7-5.2-4.8-9.3-10-10 5.2-.7 9.3-4.8 10-10z"/></svg></span>'
    }
    if (k.includes('cursor')) {
      return '<span class="vendor-emblem" style="color:#A855F7; border-color:rgba(168,85,247,.35); background:rgba(168,85,247,.12);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4l14 7.5-6.2 2.3L10.5 20 5 4z"/></svg></span>'
    }
    if (k.includes('xai') || k.includes('grok')) {
      return '<span class="vendor-emblem" style="color:#E5E7EB; border-color:rgba(148,163,184,.35); background:rgba(148,163,184,.14);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></span>'
    }
    return '<span class="vendor-emblem" style="color:#F59E0B; border-color:rgba(245,158,11,.35); background:rgba(245,158,11,.12);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg></span>'
  }

  const officialCardsHtml = (overview.officialQuickLinks || [])
    .map((item) => {
      const approx = Math.round((item.cnyRef / 7.25) * fx)
      const gHref = guideAnchorByVendor[item.vendor.toLowerCase()] || '/learn'
      return `
        <article class="off-mini">
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              ${vendorBadgeSvg(item.vendor)}
              <div style="font-size:11px; font-weight:600; color:var(--muted); letter-spacing:0.05em; text-transform:uppercase;">${esc(item.vendor)}</div>
            </div>
            <div class="row-title" style="margin-top:8px;">${esc(item.name)}</div>
            <div class="mono" style="font-size:13.5px; font-weight:600; color:var(--accent); margin-top:6px;">${esc(item.priceText)}</div>
            <div class="sub-text">约 ¥${esc(approx)}/月起</div>
          </div>
          <div style="display:flex; gap:10px; font-size:12.5px; padding-top:8px; border-top:1px solid var(--line);">
            <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--ink-2);">官网</a>
            <a href="${esc(gHref)}" style="color:var(--accent); margin-left:auto;">开通教程 →</a>
          </div>
        </article>`
    })
    .join('')

  const totalCatalog = aa.totalCatalogModels || (aa.llmTop || []).length
  const sweCount = (aa.sweBench?.verified || []).length

  const bodyHtml = `
    <section class="page-header">
      <div class="container page-header-row">
        <div>
          <h1 class="page-title">前沿模型榜单与能力图谱</h1>
          <p class="page-lead">实时追踪 ${esc(totalCatalog)} 款主流大模型在 Artificial Analysis 14 项核心基准、SWE-bench 工程编码与 5 大多模态竞技场的公开成绩，直连官方定价与中转比价。快照：${esc(aa.snapshotDate || '定时同步')}。</p>
        </div>
        <a class="btn btn-soft" href="${relaysBase}">对比中转站实时价 →</a>
      </div>
    </section>

    <section class="section-tight" id="frontier-viz">
      <div class="container">
        <div class="viz-deck">
          <article class="viz-card">
            <div class="viz-head">
              <div>
                <h2 class="viz-title">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 16l4-5 4 2 5-7"/><circle cx="20" cy="6" r="2" fill="var(--accent)"/></svg>
                  帕累托性价比前沿（能力 × API 单价）
                </h2>
                <div class="viz-sub">横轴为官方综合单价（对数坐标，越左越省），虚线连接当前最优性价比前沿；悬停看详情、点击直达中转比价</div>
              </div>
              <div class="pill-strip" id="pareto-metric-pills">
                <button type="button" class="pill active" data-pm="intelligenceIndex" style="padding:5px 11px; font-size:12px;">综合智商</button>
                <button type="button" class="pill" data-pm="terminalBench" style="padding:5px 11px; font-size:12px;">终端编码</button>
                <button type="button" class="pill" data-pm="gpqa" style="padding:5px 11px; font-size:12px;">GPQA 科学</button>
                <button type="button" class="pill" data-pm="hle" style="padding:5px 11px; font-size:12px;">前沿 HLE</button>
                <button type="button" class="pill" data-pm="speedTps" style="padding:5px 11px; font-size:12px;">速度 tok/s</button>
              </div>
            </div>
            <div class="viz-stage" id="pareto-stage">
              <div class="viz-tooltip" id="pareto-tooltip"></div>
            </div>
            <div class="radar-chips" id="pareto-legend" style="padding-top:2px;"></div>
          </article>

          <article class="viz-card">
            <div class="viz-head">
              <div>
                <h2 class="viz-title">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--ok)" stroke-width="2" stroke-linejoin="round"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7"/><polygon points="12 7 17 10 17 15 12 18 7 15 7 10"/></svg>
                  旗舰多维能力雷达对比
                </h2>
                <div class="viz-sub">6 大主流维度实时叠加，点击芯片可移除或下拉自由替换对比模型</div>
              </div>
              <select id="radar-add-select" class="ctrl-select" style="height:32px; font-size:12px; max-width:190px;">
                <option value="">+ 添加对比模型...</option>
              </select>
            </div>
            <div class="radar-chips" id="radar-selected-chips"></div>
            <div class="viz-stage" id="radar-stage" style="min-height:275px;"></div>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-divider" id="leaderboards">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">14 大主流公开权威榜单明细</h2>
            <div class="section-meta" style="margin-top:4px;">覆盖综合智商、SWE-bench 工程编码、Terminal-Bench、τ²-Bench、GPQA Diamond、HLE、MMMU-Pro、SciCode、IFBench、AA-LCR、GDPval、防幻觉、速度及视觉/语音竞技场</div>
          </div>
        </div>

        <div class="pill-strip" id="board-tabs" style="margin-bottom:18px;">
          <button type="button" class="pill board-tab-pill active" data-board="intelligence"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"/></svg>综合智商</button>
          <button type="button" class="pill board-tab-pill" data-board="swebench"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>SWE-bench 编码${sweCount ? ` (${sweCount})` : ''}</button>
          <button type="button" class="pill board-tab-pill" data-board="terminalBench"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>Terminal-Bench</button>
          <button type="button" class="pill board-tab-pill" data-board="tau2Bench"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09"/></svg>τ²-Bench 工具</button>
          <button type="button" class="pill board-tab-pill" data-board="gpqa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6.5L5.2 19a1.5 1.5 0 0 0 1.3 2.2h11a1.5 1.5 0 0 0 1.3-2.2L14 9.5V3"/></svg>GPQA 科学</button>
          <button type="button" class="pill board-tab-pill" data-board="hle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>前沿推理 HLE</button>
          <button type="button" class="pill board-tab-pill" data-board="mmmuPro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>多模态 MMMU-Pro</button>
          <button type="button" class="pill board-tab-pill" data-board="scicode"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>科学编程 SciCode</button>
          <button type="button" class="pill board-tab-pill" data-board="ifbench"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>指令遵循 IFBench</button>
          <button type="button" class="pill board-tab-pill" data-board="longContextLcr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>长文本 AA-LCR</button>
          <button type="button" class="pill board-tab-pill" data-board="gdpVal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>办公产出 GDPval</button>
          <button type="button" class="pill board-tab-pill" data-board="nonHallucination"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>防幻觉率</button>
          <button type="button" class="pill board-tab-pill" data-board="speedValue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>极速与性价比</button>
          <button type="button" class="pill board-tab-pill" data-board="image"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><path d="M12 2a10 10 0 1 0 0 20 2 2 0 0 0 2-2v-.5a2 2 0 0 1 2-2h1.5a4.5 4.5 0 0 0 0-9"/></svg>文生图 / 改图 ELO</button>
          <button type="button" class="pill board-tab-pill" data-board="video"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>视频 / 语音 ELO</button>
        </div>

        <div class="toolbar" id="llm-filter-bar">
          <div class="pill-strip" id="creator-pills">
            <button type="button" class="pill active" data-creator="all">全部厂商</button>
            <button type="button" class="pill" data-creator="Anthropic">Anthropic</button>
            <button type="button" class="pill" data-creator="OpenAI">OpenAI</button>
            <button type="button" class="pill" data-creator="Google">Google</button>
            <button type="button" class="pill" data-creator="DeepSeek">DeepSeek</button>
            <button type="button" class="pill" data-creator="xAI">xAI</button>
            <button type="button" class="pill" data-creator="Meta">Meta</button>
            <button type="button" class="pill" data-creator="Alibaba">Alibaba</button>
            <button type="button" class="pill" data-creator="Z AI">智谱 GLM</button>
            <button type="button" class="pill" data-creator="Moonshot">Kimi</button>
            <button type="button" class="pill" data-creator="MiniMax">MiniMax</button>
            <button type="button" class="pill" data-creator="Mistral">Mistral</button>
          </div>
          <label class="ctrl-check" style="margin-left:auto;">
            <input type="checkbox" id="dedupe-series" checked />
            同系列仅看最强档
          </label>
          <input type="search" id="model-search" class="ctrl-input" placeholder="搜模型名称或厂商..." style="width:190px;" />
        </div>

        <div id="board-single-view">
          <div class="table-card">
            <table class="clean-table">
              <thead id="models-thead"></thead>
              <tbody id="models-tbody"></tbody>
            </table>
          </div>
          <div class="expand-bar" id="models-expand-bar"></div>
        </div>

        <div id="board-multi-arena" class="hidden"></div>
      </div>
    </section>

    <section class="section section-divider">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">各大厂商官方订阅价参考</h2>
          <span class="section-meta">参考汇率 1 USD = ¥${esc(fx)}</span>
        </div>
        <div class="grid-6">${officialCardsHtml}</div>
      </div>
    </section>
  `

  const payload = safeJsonForScript({
    fx,
    relaysBase,
    llmTop: aa.llmTop || [],
    sweBench: aa.sweBench || { verified: [], multilingual: [], multimodal: [] },
    imageTop: aa.imageTop || [],
    imageEditTop: aa.imageEditTop || [],
    videoTop: aa.videoTop || [],
    imageToVideoTop: aa.imageToVideoTop || [],
    ttsTop: aa.ttsTop || [],
  })

  const scriptHtml = `<script>
  (function(){
    const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const DATA = ${payload};
    const RELAYS_URL = DATA.relaysBase || '/relays';
    const PAGE_SIZE = 20;
    const $ = (id) => document.getElementById(id);
    let activeBoard = 'intelligence';
    let creator = 'all';
    let q = '';
    let dedupeSeries = true;
    let modelsLimit = PAGE_SIZE;
    let paretoMetric = 'intelligenceIndex';
    let radarSlugs = [];

    const VENDOR_STYLES = [
      { key: 'anthropic', label: 'Anthropic', color: '#EA7A52', svg: '<path d="M12 4L4.5 20h3.6l1.7-3.8h4.4L15.9 20h3.6L12 4z"/><path d="M10.4 13.5L12 9.8l1.6 3.7h-3.2z"/>' },
      { key: 'openai', label: 'OpenAI', color: '#10B981', svg: '<polygon points="12 2.5 20 7 20 17 12 21.5 4 17 4 7"/><circle cx="12" cy="12" r="3.2"/>' },
      { key: 'google', label: 'Google', color: '#3B82F6', svg: '<path fill="currentColor" stroke="none" d="M12 2c.7 5.2 4.8 9.3 10 10-5.2.7-9.3 4.8-10 10-.7-5.2-4.8-9.3-10-10 5.2-.7 9.3-4.8 10-10z"/>' },
      { key: 'deepseek', label: 'DeepSeek', color: '#6366F1', svg: '<path d="M3 15c2.5-6 6.5-9 11-9 3.5 0 6 2.2 7 5-2 1.2-4 1.5-6 1 1 2 1.5 4 0 6-3 1.2-8.5 1-12-3z"/><circle cx="14.5" cy="9.5" r="1" fill="currentColor"/>' },
      { key: 'meta', label: 'Meta', color: '#06B6D4', svg: '<path d="M4.5 15.5c0-4 2.5-7 4.8-7 2 0 3.3 2 4.7 4.2 1.4 2.2 2.7 3.8 4.2 3.8 1.6 0 2.8-1.6 2.8-4 0-3.2-1.8-6-4-6-2 0-3.3 1.8-4.7 4.2-1.4 2.3-2.6 4.8-4.6 4.8-1.9 0-3.2-1.4-3.2-3.5z"/>' },
      { key: 'xai', label: 'xAI', color: '#94A3B8', svg: '<path d="M5 5l14 14M19 5L5 19"/>' },
      { key: 'alibaba', label: 'Alibaba / Qwen', color: '#F59E0B', svg: '<polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>' },
      { key: 'z ai', label: '智谱 GLM', color: '#8B5CF6', svg: '<polygon points="12 2 21 12 12 22 3 12"/><circle cx="12" cy="12" r="2.5"/>' },
      { key: 'moonshot', label: 'Moonshot / Kimi', color: '#EC4899', svg: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>' },
      { key: 'minimax', label: 'MiniMax', color: '#14B8A6', svg: '<path d="M3 16l4-8 5 7 5-9 4 10"/>' },
      { key: 'mistral', label: 'Mistral', color: '#F97316', svg: '<path d="M4 19V5l4 4 4-4 4 4 4-4v14"/>' },
      { key: 'xiaomi', label: 'Xiaomi', color: '#FB7185', svg: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 15V9h5v6M16 9v6"/>' },
    ];

    function getVendorStyle(creatorName) {
      const k = String(creatorName || '').toLowerCase();
      for (const s of VENDOR_STYLES) {
        if (k.includes(s.key) || (s.key === 'z ai' && (k.includes('zhipu') || k.includes('glm'))) || (s.key === 'alibaba' && k.includes('qwen')) || (s.key === 'moonshot' && k.includes('kimi'))) {
          return s;
        }
      }
      return { key: 'other', label: creatorName || 'Other', color: '#9CA3AF', svg: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>' };
    }

    function vendorIconHtml(creatorName) {
      const s = getVendorStyle(creatorName);
      return '<span class="vendor-emblem" style="color:' + s.color + '; border-color:' + s.color + '44; background:' + s.color + '1a;" title="' + esc(creatorName) + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + s.svg + '</svg>' +
      '</span>';
    }

    function baseSeriesOf(m) {
      if (m.baseSeries) return m.baseSeries;
      return String(m.name || '').split('(')[0].trim() || String(m.name || '');
    }

    function dedupeModels(list, metricKey) {
      const best = new Map();
      for (const m of list) {
        const key = (String(m.creator || '') + '::' + baseSeriesOf(m)).toLowerCase();
        const score = valOf(m, metricKey);
        const cur = best.get(key);
        if (!cur || score > valOf(cur, metricKey)) best.set(key, m);
      }
      return Array.from(best.values());
    }

    function valOf(m, k) {
      const map = {
        intelligence: m.intelligenceIndex ?? m.intelligence,
        intelligenceIndex: m.intelligenceIndex ?? m.intelligence,
        terminalBench: m.terminalBench,
        tau2Bench: m.tau2Bench,
        gpqa: m.gpqa,
        hle: m.hle,
        mmmuPro: m.mmmuPro,
        scicode: m.scicode,
        ifbench: m.ifbench,
        longContextLcr: m.longContextLcr ?? m.longContext,
        gdpVal: m.gdpVal ?? m.gdpval,
        nonHallucination: m.nonHallucination,
        speedValue: m.valueScore ?? m.speedTps,
        speedTps: m.speedTps,
      };
      const n = Number(map[k]);
      return Number.isFinite(n) ? n : -999;
    }

    function fmtScore(v, suffix) {
      if (v === null || v === undefined || !Number.isFinite(Number(v))) return '<span style="color:var(--muted);">—</span>';
      return '<span class="mono">' + esc(v) + (suffix || '') + '</span>';
    }

    function barCell(v, max, accentCls, suffix) {
      if (v === null || v === undefined || !Number.isFinite(Number(v))) return '<span style="color:var(--muted);">—</span>';
      const pct = Math.max(6, Math.min(100, Math.round((Number(v) / max) * 100)));
      return '<span class="score-bar"><span class="score-track"><span class="score-fill ' + (accentCls || '') + '" style="width:' + pct + '%"></span></span><span class="mono" style="font-weight:600;">' + esc(v) + (suffix || '') + '</span></span>';
    }

    function rankHtml(i) {
      const n = i + 1;
      const cls = n === 1 ? ' r1' : n === 2 ? ' r2' : n === 3 ? ' r3' : '';
      return '<span class="rank-badge' + cls + '">' + String(n).padStart(2, '0') + '</span>';
    }

    function fmtOfficialPrice(m) {
      const inUsd = m.inputUsd1M;
      const outUsd = m.outputUsd1M;
      if (inUsd !== null && inUsd !== undefined && outUsd !== null && outUsd !== undefined) {
        const inCny = Math.round(inUsd * DATA.fx * 10) / 10;
        const outCny = Math.round(outUsd * DATA.fx * 10) / 10;
        return '<div class="mono" style="font-weight:600;">$' + esc(inUsd) + ' / $' + esc(outUsd) + '</div><div class="sub-text mono">约 ¥' + inCny + ' / ¥' + outCny + '</div>';
      }
      if (m.blendedUsd1M !== null && m.blendedUsd1M !== undefined) {
        return '<div class="mono">$' + esc(m.blendedUsd1M) + '</div>';
      }
      return '<span style="color:var(--muted);">—</span>';
    }

    /* ---------- CHART 1: INTERACTIVE SVG PARETO EFFICIENCY FRONTIER ---------- */
    function renderParetoChart() {
      const stage = $('pareto-stage');
      const tooltip = $('pareto-tooltip');
      const legend = $('pareto-legend');
      const deduped = dedupeModels(DATA.llmTop || [], paretoMetric);
      const pts = deduped
        .filter((m) => Number(m.blendedUsd1M) > 0 && valOf(m, paretoMetric) > 0)
        .map((m) => ({
          m,
          xVal: Number(m.blendedUsd1M),
          yVal: valOf(m, paretoMetric),
          style: getVendorStyle(m.creator),
        }))
        .sort((a, b) => a.xVal - b.xVal);

      if (!pts.length) {
        stage.innerHTML = '<div class="empty-state">当前维度暂无同时含定价与分数的模型</div>';
        return;
      }

      const W = 620, H = 310;
      const padL = 48, padR = 24, padT = 18, padB = 40;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const minXLog = Math.log10(Math.max(0.08, Math.min.apply(null, pts.map((p) => p.xVal)) * 0.8));
      const maxXLog = Math.log10(Math.max(25, Math.max.apply(null, pts.map((p) => p.xVal)) * 1.15));
      const rawMinY = Math.min.apply(null, pts.map((p) => p.yVal));
      const rawMaxY = Math.max.apply(null, pts.map((p) => p.yVal));
      const minY = Math.max(0, Math.floor(rawMinY * 0.88));
      const maxY = Math.ceil(rawMaxY * 1.06);

      const xPos = (v) => padL + ((Math.log10(v) - minXLog) / (maxXLog - minXLog || 1)) * plotW;
      const yPos = (v) => padT + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

      // Compute Pareto efficiency frontier (ascending cost, strictly increasing max Y)
      const frontier = [];
      let bestY = -Infinity;
      for (const p of pts) {
        if (p.yVal > bestY + 0.25) {
          bestY = p.yVal;
          frontier.push(p);
        }
      }

      const xTicks = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20].filter((t) => Math.log10(t) >= minXLog - 0.05 && Math.log10(t) <= maxXLog + 0.05);
      const yTickCount = 4;
      const yUnit = paretoMetric === 'speedTps' ? '' : paretoMetric === 'intelligenceIndex' ? '' : '%';
      let gridSvg = '';
      for (let i = 0; i <= yTickCount; i++) {
        const val = minY + ((maxY - minY) * i) / yTickCount;
        const y = yPos(val);
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-dasharray="3 4"/>';
        gridSvg += '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" fill="var(--muted)" font-size="10.5" font-family="var(--font-mono)">' + Math.round(val) + yUnit + '</text>';
      }
      for (const t of xTicks) {
        const x = xPos(t);
        gridSvg += '<line x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (H - padB) + '" stroke="var(--line)" stroke-dasharray="3 4"/>';
        gridSvg += '<text x="' + x.toFixed(1) + '" y="' + (H - padB + 16) + '" text-anchor="middle" fill="var(--muted)" font-size="10.5" font-family="var(--font-mono)">$' + t + '</text>';
      }
      gridSvg += '<text x="' + (padL + plotW / 2) + '" y="' + (H - 6) + '" text-anchor="middle" fill="var(--muted)" font-size="11">官方综合 API 单价 USD / 1M Tokens（对数轴 · 越左越便宜）</text>';

      let frontierSvg = '';
      if (frontier.length >= 2) {
        const dLine = frontier.map((p, idx) => (idx === 0 ? 'M' : 'L') + xPos(p.xVal).toFixed(1) + ' ' + yPos(p.yVal).toFixed(1)).join(' ');
        const dArea = dLine + ' L' + xPos(frontier[frontier.length - 1].xVal).toFixed(1) + ' ' + (H - padB) + ' L' + xPos(frontier[0].xVal).toFixed(1) + ' ' + (H - padB) + ' Z';
        frontierSvg = '<defs><linearGradient id="paretoAreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#EA7A52" stop-opacity="0.22"/><stop offset="100%" stop-color="#EA7A52" stop-opacity="0.01"/></linearGradient></defs>' +
          '<path d="' + dArea + '" fill="url(#paretoAreaGrad)"/>' +
          '<path d="' + dLine + '" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" opacity="0.88"/>';
      }

      const frontierSet = new Set(frontier.map((f) => f.m.slug));
      let nodesSvg = '';
      pts.forEach((p, idx) => {
        const cx = xPos(p.xVal).toFixed(1);
        const cy = yPos(p.yVal).toFixed(1);
        const isF = frontierSet.has(p.m.slug);
        const r = isF ? 6.2 : 4.6;
        nodesSvg += '<g class="viz-node" data-pidx="' + idx + '">' +
          (isF ? '<circle cx="' + cx + '" cy="' + cy + '" r="10.5" fill="' + p.style.color + '" opacity="0.18"/>' : '') +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + p.style.color + '" stroke="var(--surface)" stroke-width="1.6"/>' +
        '</g>';
      });

      // Annotate up to 5 well-spaced frontier leaders directly on chart
      let labelsSvg = '';
      let lastLx = -999;
      frontier.forEach((p) => {
        const cx = xPos(p.xVal);
        const cy = yPos(p.yVal);
        if (cx - lastLx < 78) return;
        lastLx = cx;
        const shortName = baseSeriesOf(p.m).slice(0, 16);
        const anchor = cx > W - 120 ? 'end' : 'start';
        const dx = anchor === 'end' ? -9 : 9;
        labelsSvg += '<text x="' + (cx + dx).toFixed(1) + '" y="' + (cy - 7).toFixed(1) + '" text-anchor="' + anchor + '" fill="var(--ink)" font-size="10.5" font-weight="600" style="pointer-events:none;">' + esc(shortName) + '</text>';
      });

      stage.innerHTML = '<svg class="viz-svg" viewBox="0 0 ' + W + ' ' + H + '">' + gridSvg + frontierSvg + nodesSvg + labelsSvg + '</svg>';
      stage.appendChild(tooltip);

      // Legend of active top vendors
      const seenVendors = new Map();
      pts.forEach((p) => { if (!seenVendors.has(p.style.key)) seenVendors.set(p.style.key, p.style); });
      legend.innerHTML = Array.from(seenVendors.values()).slice(0, 8).map((s) =>
        '<span class="sub-text" style="display:inline-flex; align-items:center; gap:5px;"><span style="width:8px; height:8px; border-radius:50%; background:' + s.color + '; display:inline-block;"></span>' + esc(s.label) + '</span>'
      ).join('') + '<span class="sub-text" style="margin-left:auto;">虚线 = 帕累托最优前沿</span>';

      stage.querySelectorAll('.viz-node').forEach((el) => {
        const p = pts[Number(el.dataset.pidx)];
        el.addEventListener('mouseenter', () => {
          const m = p.m;
          const cny = Math.round(p.xVal * DATA.fx * 10) / 10;
          tooltip.innerHTML =
            '<div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">' + vendorIconHtml(m.creator) +
              '<div><div style="font-weight:600; font-size:13px; color:var(--ink);">' + esc(m.name) + '</div><div class="sub-text">' + esc(m.creator) + '</div></div>' +
            '</div>' +
            '<div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; padding-top:6px; border-top:1px solid var(--line);" class="mono">' +
              '<div><span class="sub-text">当前得分</span><div style="font-weight:700; color:var(--accent);">' + esc(p.yVal) + yUnit + '</div></div>' +
              '<div><span class="sub-text">综合单价</span><div style="font-weight:600;">$' + esc(p.xVal) + ' (¥' + cny + ')</div></div>' +
              '<div><span class="sub-text">输出速度</span><div>' + (m.speedTps ? esc(m.speedTps) + ' tok/s' : '—') + '</div></div>' +
              '<div><span class="sub-text">综合智商</span><div>' + (m.intelligenceIndex ?? '—') + '</div></div>' +
            '</div>' +
            '<div style="margin-top:7px; font-size:11px; color:var(--accent);">点击节点直达中转站实时比价 →</div>';
          const box = stage.getBoundingClientRect();
          const nb = el.getBoundingClientRect();
          let left = nb.left - box.left + 14;
          let top = nb.top - box.top - 16;
          if (left + 250 > box.width) left = Math.max(8, nb.left - box.left - 245);
          if (top + 145 > box.height) top = Math.max(6, box.height - 150);
          if (top < 6) top = 6;
          tooltip.style.left = left + 'px';
          tooltip.style.top = top + 'px';
          tooltip.classList.add('show');
        });
        el.addEventListener('mouseleave', () => tooltip.classList.remove('show'));
        el.addEventListener('click', () => {
          const sq = encodeURIComponent(baseSeriesOf(p.m).split(' ').slice(0, 2).join(' '));
          location.href = RELAYS_URL + '?q=' + sq;
        });
      });
    }

    /* ---------- CHART 2: INTERACTIVE SVG MULTI-MODEL RADAR COMPARISON ---------- */
    const RADAR_AXES = [
      { key: 'intelligenceIndex', label: '综合智商', max: 68 },
      { key: 'hle', label: '前沿 HLE', max: 82 },
      { key: 'gpqa', label: 'GPQA 科学', max: 100 },
      { key: 'agentScore', label: 'Agent / 终端', max: 100 },
      { key: 'longContextLcr', label: '长文本 LCR', max: 100 },
      { key: 'nonHallucination', label: '防幻觉率', max: 100 },
    ];
    const RADAR_COLORS = ['#EA7A52', '#10B981', '#3B82F6', '#A855F7'];

    function radarAxisNorm(m, axis) {
      let raw = null;
      if (axis.key === 'agentScore') {
        const vals = [m.terminalBench, m.tau2Bench, m.apexAgents, m.ifbench].filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v)));
        raw = vals.length ? vals.reduce((a, b) => a + Number(b), 0) / vals.length : (m.intelligenceIndex ? Math.min(92, m.intelligenceIndex * 1.35) : null);
      } else {
        raw = m[axis.key];
      }
      if (raw === null || raw === undefined || !Number.isFinite(Number(raw))) {
        return { pct: 22, missing: true, raw: null };
      }
      return { pct: Math.max(10, Math.min(100, (Number(raw) / axis.max) * 100)), missing: false, raw: Math.round(Number(raw) * 10) / 10 };
    }

    function initRadarDefaults() {
      const pool = dedupeModels(DATA.llmTop || [], 'intelligence');
      const pick = (re) => pool.find((m) => re.test(String(m.creator || '') + ' ' + String(m.name || '')) && (m.gpqa || m.hle || m.longContextLcr));
      const picks = [
        pick(/anthropic/i),
        pick(/openai/i),
        pick(/google/i),
        pick(/deepseek|alibaba|qwen|z ai|minimax|moonshot/i),
      ].filter(Boolean);
      const unique = [];
      for (const p of picks) {
        if (!unique.some((u) => u.slug === p.slug)) unique.push(p);
      }
      for (const m of pool) {
        if (unique.length >= 4) break;
        if (!unique.some((u) => u.slug === m.slug)) unique.push(m);
      }
      radarSlugs = unique.slice(0, 4).map((m) => m.slug);

      const sel = $('radar-add-select');
      sel.innerHTML = '<option value="">+ 添加对比模型...</option>' +
        pool.slice(0, 50).map((m) => '<option value="' + esc(m.slug) + '">' + esc(baseSeriesOf(m)) + ' (' + esc(m.creator) + ')</option>').join('');
    }

    function renderRadarChart() {
      const chipsEl = $('radar-selected-chips');
      const stage = $('radar-stage');
      const bySlug = new Map((DATA.llmTop || []).map((m) => [m.slug, m]));
      const models = radarSlugs.map((s) => bySlug.get(s)).filter(Boolean);

      chipsEl.innerHTML = models.map((m, idx) => {
        const color = RADAR_COLORS[idx % RADAR_COLORS.length];
        return '<button type="button" class="radar-chip" data-rslug="' + esc(m.slug) + '" title="点击移除">' +
          '<span class="swatch" style="background:' + color + ';"></span>' +
          '<span>' + esc(baseSeriesOf(m).slice(0, 18)) + '</span>' +
          '<span style="color:var(--muted); margin-left:2px;">×</span>' +
        '</button>';
      }).join('');

      const W = 400, H = 285, cx = 200, cy = 144, R = 102;
      const n = RADAR_AXES.length;
      const pt = (i, frac) => {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        return [cx + Math.cos(ang) * R * frac, cy + Math.sin(ang) * R * frac];
      };

      let grid = '';
      for (const frac of [0.25, 0.5, 0.75, 1]) {
        const poly = RADAR_AXES.map((_, i) => pt(i, frac).map((v) => v.toFixed(1)).join(',')).join(' ');
        grid += '<polygon points="' + poly + '" fill="none" stroke="var(--line)" stroke-width="' + (frac === 1 ? 1.2 : 0.8) + '"/>';
      }
      RADAR_AXES.forEach((ax, i) => {
        const [x2, y2] = pt(i, 1);
        const [lx, ly] = pt(i, 1.2);
        const anchor = Math.abs(lx - cx) < 12 ? 'middle' : lx > cx ? 'start' : 'end';
        grid += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="var(--line)"/>';
        grid += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="' + anchor + '" fill="var(--ink-2)" font-size="11.5" font-weight="500">' + esc(ax.label) + '</text>';
      });

      let polys = '';
      models.forEach((m, mIdx) => {
        const color = RADAR_COLORS[mIdx % RADAR_COLORS.length];
        const coords = RADAR_AXES.map((ax, i) => {
          const v = radarAxisNorm(m, ax);
          const [x, y] = pt(i, v.pct / 100);
          return { x, y, v, ax };
        });
        const pointsStr = coords.map((c) => c.x.toFixed(1) + ',' + c.y.toFixed(1)).join(' ');
        polys += '<polygon points="' + pointsStr + '" fill="' + color + '" fill-opacity="0.14" stroke="' + color + '" stroke-width="2" stroke-linejoin="round"/>';
        coords.forEach((c) => {
          polys += '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="3.4" fill="' + (c.v.missing ? 'var(--surface)' : color) + '" stroke="' + color + '" stroke-width="1.6"><title>' + esc(baseSeriesOf(m) + ' · ' + c.ax.label + ': ' + (c.v.raw !== null ? c.v.raw : '暂缺')) + '</title></circle>';
        });
      });

      stage.innerHTML = '<svg class="viz-svg" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:420px;">' + grid + polys + '</svg>';
    }

    function renderArenaCard(title, rows, relayFamily, unitLabel, maxVal) {
      const body = rows.length
        ? rows.slice(0, 20).map((r, i) =>
            '<tr>' +
              '<td style="width:44px;">' + rankHtml(i) + '</td>' +
              '<td><div style="display:flex; align-items:center; gap:10px;">' + vendorIconHtml(r.creator || r.org) +
                '<div><div class="row-title">' + esc(r.name) + '</div><div class="sub-text">' + esc(r.creator || r.org || '') + (r.date ? ' · ' + esc(r.date) : '') + '</div></div>' +
              '</div></td>' +
              '<td class="num-right">' + barCell(r.elo ?? r.resolved, maxVal || 1400, unitLabel === '%' ? 'ok' : 'accent', unitLabel || '') + '</td>' +
            '</tr>'
          ).join('')
        : '<tr><td colspan="3" class="empty-state">暂无数据</td></tr>';
      return '<div class="table-card">' +
        '<div style="padding:18px 20px; border-bottom:1px solid var(--line); display:flex; justify-content:space-between; align-items:center;">' +
          '<strong style="font-family:var(--font-serif); font-size:17px;">' + esc(title) + '</strong>' +
          (relayFamily ? '<a class="sub-text" href="' + RELAYS_URL + '?family=' + encodeURIComponent(relayFamily) + '" style="color:var(--accent);">查中转价 →</a>' : '') +
        '</div>' +
        '<table class="clean-table"><thead><tr><th>#</th><th>模型 / 方案</th><th class="num-right">' + (unitLabel === '%' ? '解决率' : 'ELO') + '</th></tr></thead><tbody>' + body + '</tbody></table>' +
      '</div>';
    }

    function render() {
      const isSpecial = activeBoard === 'image' || activeBoard === 'video' || activeBoard === 'swebench';
      $('llm-filter-bar').classList.toggle('hidden', isSpecial);
      $('board-single-view').classList.toggle('hidden', isSpecial);
      $('board-multi-arena').classList.toggle('hidden', !isSpecial);

      if (activeBoard === 'swebench') {
        const swe = DATA.sweBench || {};
        $('board-multi-arena').innerHTML =
          '<div class="grid-2">' +
            renderArenaCard('SWE-bench Verified（权威真实仓库修 Bug 榜）', swe.verified || [], 'coding', '%', 90) +
            '<div style="display:flex; flex-direction:column; gap:20px;">' +
              renderArenaCard('SWE-bench Multilingual（多语言工程榜）', swe.multilingual || [], 'coding', '%', 90) +
              renderArenaCard('SWE-bench Multimodal（前端/视觉修 Bug 榜）', swe.multimodal || [], 'coding', '%', 60) +
            '</div>' +
          '</div>';
        return;
      }
      if (activeBoard === 'image') {
        $('board-multi-arena').innerHTML = '<div class="grid-2">' +
          renderArenaCard('AI 文生图排行 (Text-to-Image)', DATA.imageTop, 'image_gen', '', 1400) +
          renderArenaCard('AI 改图编辑排行 (Image Editing)', DATA.imageEditTop, 'image_gen', '', 1400) +
        '</div>';
        return;
      }
      if (activeBoard === 'video') {
        $('board-multi-arena').innerHTML = '<div class="grid-3">' +
          renderArenaCard('文生视频 (Text-to-Video)', DATA.videoTop, 'video_gen', '', 1400) +
          renderArenaCard('图生视频 (Image-to-Video)', DATA.imageToVideoTop, 'video_gen', '', 1400) +
          renderArenaCard('语音合成 (Text-to-Speech)', DATA.ttsTop, '', '', 1400) +
        '</div>';
        return;
      }

      const boardMeta = {
        intelligence: { col: '综合智商', max: 68, cls: 'accent', suffix: '' },
        terminalBench: { col: 'Terminal-Bench', max: 85, cls: 'blue', suffix: '%' },
        tau2Bench: { col: 'τ²-Bench', max: 100, cls: 'violet', suffix: '%' },
        gpqa: { col: 'GPQA 科学', max: 100, cls: 'blue', suffix: '%' },
        hle: { col: '前沿 HLE', max: 82, cls: 'accent', suffix: '%' },
        mmmuPro: { col: 'MMMU-Pro', max: 100, cls: 'violet', suffix: '%' },
        scicode: { col: 'SciCode', max: 75, cls: 'blue', suffix: '%' },
        ifbench: { col: 'IFBench', max: 100, cls: 'ok', suffix: '%' },
        longContextLcr: { col: 'AA-LCR', max: 100, cls: 'ok', suffix: '%' },
        gdpVal: { col: 'GDPval', max: 100, cls: 'accent', suffix: '%' },
        nonHallucination: { col: '防幻觉率', max: 100, cls: 'ok', suffix: '%' },
        speedValue: { col: '性价比指数', max: 120, cls: 'ok', suffix: '' },
      };
      const bm = boardMeta[activeBoard] || boardMeta.intelligence;

      const thead = $('models-thead');
      const tbody = $('models-tbody');
      thead.innerHTML = '<tr><th>#</th><th>模型与厂商</th><th>' + esc(bm.col) + '</th><th>综合智商</th><th>Terminal</th><th>GPQA</th><th>HLE</th><th>长文本 / 防幻觉</th><th>速度</th><th class="num-right">官方 API</th><th class="num-right">中转</th></tr>';

      let rows = (DATA.llmTop || [])
        .filter((m) => creator === 'all' || String(m.creator || '').toLowerCase().includes(creator.toLowerCase()))
        .filter((m) => !q || (String(m.name) + ' ' + String(m.creator)).toLowerCase().includes(q));

      if (activeBoard !== 'intelligence') {
        rows = rows.filter((m) => valOf(m, activeBoard) > -900);
      }
      if (dedupeSeries) {
        rows = dedupeModels(rows, activeBoard);
      }
      rows = rows.slice().sort((a, b) => valOf(b, activeBoard) - valOf(a, activeBoard));

      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="11" class="empty-state">当前筛选条件下暂无该榜单成绩</td></tr>';
        $('models-expand-bar').innerHTML = '';
        return;
      }

      const slice = rows.slice(0, modelsLimit);
      tbody.innerHTML = slice.map((m, i) => {
        const searchQ = encodeURIComponent(baseSeriesOf(m).split(' ').slice(0, 2).join(' '));
        const primaryVal = valOf(m, activeBoard);
        const primaryCell = primaryVal > -900 ? barCell(primaryVal, bm.max, bm.cls, bm.suffix) : '<span style="color:var(--muted);">—</span>';
        const lcr = m.longContextLcr ?? m.longContext;
        const nh = m.nonHallucination;
        const lcrNhHtml = '<div class="mono" style="font-size:12.5px;">' + (lcr != null ? esc(lcr) + '%' : '—') + '</div><div class="sub-text mono">' + (nh != null ? '防幻觉 ' + esc(nh) + '%' : '—') + '</div>';
        const speedHtml = m.speedTps ? '<div class="mono" style="font-weight:600; color:var(--ok);">' + esc(m.speedTps) + ' <span style="font-weight:400; font-size:11px; color:var(--muted);">t/s</span></div>' + (m.ttftSec ? '<div class="sub-text mono">TTFT ' + esc(m.ttftSec) + 's</div>' : '') : '<span style="color:var(--muted);">—</span>';
        return '<tr>' +
          '<td>' + rankHtml(i) + '</td>' +
          '<td><div style="display:flex; align-items:center; gap:10px;">' + vendorIconHtml(m.creator) +
            '<div><div class="row-title">' + esc(m.name) + '</div><div class="sub-text">' + esc(m.creator) + (m.reasoningModel ? ' · 推理' : '') + '</div></div>' +
          '</div></td>' +
          '<td>' + primaryCell + '</td>' +
          '<td>' + fmtScore(m.intelligenceIndex ?? m.intelligence, '') + '</td>' +
          '<td>' + fmtScore(m.terminalBench, '%') + '</td>' +
          '<td>' + fmtScore(m.gpqa, '%') + '</td>' +
          '<td>' + fmtScore(m.hle, '%') + '</td>' +
          '<td>' + lcrNhHtml + '</td>' +
          '<td>' + speedHtml + '</td>' +
          '<td class="num-right">' + fmtOfficialPrice(m) + '</td>' +
          '<td class="num-right"><a class="row-link" href="' + RELAYS_URL + '?q=' + searchQ + '">比价</a></td>' +
        '</tr>';
      }).join('');

      const bar = $('models-expand-bar');
      if (rows.length <= PAGE_SIZE) {
        bar.innerHTML = '';
      } else {
        const rem = Math.max(0, rows.length - slice.length);
        const step = Math.min(PAGE_SIZE, rem);
        let bHtml = '<span class="expand-meta">已展示 ' + slice.length + ' / ' + rows.length + ' 款模型</span>';
        if (rem > 0) {
          bHtml += '<button type="button" class="btn btn-sm btn-soft" data-mexp="more">展开更多 (+' + step + ')</button>';
          if (rem > PAGE_SIZE) bHtml += '<button type="button" class="btn btn-sm" data-mexp="all">展开全部 (' + rows.length + ')</button>';
        }
        if (slice.length > PAGE_SIZE) {
          bHtml += '<button type="button" class="btn btn-sm" data-mexp="collapse">收起至前 ' + PAGE_SIZE + ' 款</button>';
        }
        bar.innerHTML = bHtml;
        bar.onclick = (e) => {
          const b = e.target.closest('button[data-mexp]');
          if (!b) return;
          if (b.dataset.mexp === 'more') modelsLimit += PAGE_SIZE;
          else if (b.dataset.mexp === 'all') modelsLimit = rows.length;
          else modelsLimit = PAGE_SIZE;
          render();
        };
      }
    }

    $('pareto-metric-pills').addEventListener('click', (e) => {
      const b = e.target.closest('.pill');
      if (!b) return;
      paretoMetric = b.dataset.pm;
      document.querySelectorAll('#pareto-metric-pills .pill').forEach((x) => x.classList.toggle('active', x === b));
      renderParetoChart();
    });

    $('radar-selected-chips').addEventListener('click', (e) => {
      const b = e.target.closest('.radar-chip');
      if (!b || radarSlugs.length <= 2) return;
      radarSlugs = radarSlugs.filter((s) => s !== b.dataset.rslug);
      renderRadarChart();
    });

    $('radar-add-select').addEventListener('change', (e) => {
      const slug = e.target.value;
      e.target.value = '';
      if (!slug || radarSlugs.includes(slug)) return;
      if (radarSlugs.length >= 4) radarSlugs.shift();
      radarSlugs.push(slug);
      renderRadarChart();
    });

    $('board-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.pill');
      if (!b) return;
      activeBoard = b.dataset.board;
      modelsLimit = PAGE_SIZE;
      document.querySelectorAll('#board-tabs .pill').forEach((x) => x.classList.toggle('active', x === b));
      render();
    });
    $('creator-pills').addEventListener('click', (e) => {
      const b = e.target.closest('.pill');
      if (!b) return;
      creator = b.dataset.creator;
      modelsLimit = PAGE_SIZE;
      document.querySelectorAll('#creator-pills .pill').forEach((x) => x.classList.toggle('active', x === b));
      render();
    });
    $('dedupe-series').addEventListener('change', (e) => { dedupeSeries = e.target.checked; modelsLimit = PAGE_SIZE; render(); });
    $('model-search').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); modelsLimit = PAGE_SIZE; render(); });

    initRadarDefaults();
    renderParetoChart();
    renderRadarChart();
    render();
  })();
  </script>`

  return renderShell({
    activePage: 'models',
    title: '模型榜单',
    description: '各家大模型 14 大主流公开基准分数、SWE-bench 编码榜、帕累托性价比前沿散点图、多维雷达图与官方定价一览。',
    overview,
    bodyHtml,
    scriptHtml,
    staticMode,
  })
}

/* ============================================================================
 * PAGE 4: LEARN (/learn & /guides) — 每日精选：AIHOT · 开通教程 · YouTube · Agent · GitHub · X 案例
 * ============================================================================ */
function renderLearnPage({ overview, staticMode = false }) {
  const guideBundle = overview.officialGuides || {}
  const guides = guideBundle.guides || []
  const fx = guideBundle.usdToCny || overview.usdToCny || 7.25
  const daily = overview.dailyCurated || {}
  const aihot = daily.aihot || {}
  const aihotDaily = aihot.daily || null
  const aihotHotTopics = Array.isArray(aihot.hotTopics) ? aihot.hotTopics : []
  const aihotItems = Array.isArray(aihot.items) ? aihot.items : []
  const videos = daily.youtube || []
  const repos = daily.githubRepos || []
  const cases = daily.communityCases || []
  const playbooks = daily.agentPlaybooks || []

  const aihotDailyCardHtml = aihotDaily
    ? `<article class="aihot-daily-card">
         <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
           <span class="tag tag-accent"><span class="live-dot" style="background:var(--accent); box-shadow:none;"></span>AIHOT 每日日报 · ${esc(aihotDaily.date || '最新')}</span>
           <span class="sub-text mono">每日 08:00 自动出刊</span>
         </div>
         <h3 style="margin:0; font-family:var(--font-serif); font-size:21px; font-weight:600; line-height:1.38; color:var(--ink);">${esc(aihotDaily.leadTitle || '今日 AI 行业热点摘要')}</h3>
         <p style="margin:0; font-size:14px; color:var(--ink-2); line-height:1.7;">${esc(aihotDaily.leadParagraph || '')}</p>
         ${
           aihotDaily.sections?.length
             ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:4px;">
                  ${aihotDaily.sections.map((s) => `<span class="tag tag-muted">${esc(s.label)} · ${esc(s.count)}</span>`).join('')}
                </div>`
             : ''
         }
         <div style="display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-top:auto; padding-top:8px;">
           <a class="btn btn-sm btn-primary" href="${esc(aihotDaily.aihotUrl || 'https://aihot.news')}" target="_blank" rel="noopener noreferrer">阅读完整 AIHOT 日报 →</a>
           <a class="btn btn-sm" href="https://aihot.news" target="_blank" rel="noopener noreferrer">访问 aihot.news</a>
         </div>
       </article>`
    : `<article class="aihot-daily-card">
         <span class="tag tag-accent">AIHOT 每日日报</span>
         <h3 style="margin:0; font-family:var(--font-serif); font-size:19px;">AIHOT 实时热点流同步中</h3>
         <p style="margin:0; font-size:13.5px; color:var(--ink-2);">已接入 AIHOT 公开只读 API v2.0.0，将在下一次定时同步自动更新当日精编日报与实时热榜。</p>
         <div style="margin-top:auto;"><a class="btn btn-sm btn-primary" href="https://aihot.news" target="_blank" rel="noopener noreferrer">直达 AIHOT →</a></div>
       </article>`

  const aihotHotTopicsHtml = aihotHotTopics.length
    ? `<div class="hot-rank-card">
         <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:0 10px 6px;">
           <div style="font-family:var(--font-serif); font-size:16px; font-weight:600;">当前热点榜 Top ${aihotHotTopics.length}</div>
           <span class="sub-text">多信源聚合热度</span>
         </div>
         <div class="hot-rank-list">
           ${aihotHotTopics
             .map(
               (t) => `
             <a class="hot-rank-item" href="${esc(t.storyUrl || t.aihotUrl || 'https://aihot.news')}" target="_blank" rel="noopener noreferrer">
               <span class="hot-rank-num${t.rank <= 3 ? ' top3' : ''}">${String(t.rank).padStart(2, '0')}</span>
               <span class="hot-rank-title">${esc(t.title)}</span>
               <span class="hot-rank-meta">${esc(t.sourceCount)} 源${t.participantCount ? ' · ' + esc(t.participantCount) + ' 讨论' : ''}</span>
             </a>`
             )
             .join('')}
         </div>
       </div>`
    : `<div class="hot-rank-card"><div class="empty-state">AIHOT 热点榜将在下次同步后刷新</div></div>`

  const aihotCatOrder = ['model', 'pricing', 'agent', 'case', 'benchmark']
  const aihotCatLabelMap = {
    model: '模型更新',
    pricing: '模型价格',
    agent: 'Agent 动态',
    case: '实战案例',
    benchmark: '模型测评',
  }
  const presentAihotCats = aihotCatOrder.filter((c) => aihotItems.some((it) => it.category === c))
  const aihotCatPillsHtml = [
    `<button type="button" class="pill active" data-aihotcat="all">全部精选 (${aihotItems.length})</button>`,
    ...presentAihotCats.map((c) => {
      const cnt = aihotItems.filter((it) => it.category === c).length
      return `<button type="button" class="pill" data-aihotcat="${esc(c)}">${esc(aihotCatLabelMap[c] || c)} (${cnt})</button>`
    }),
  ].join('')

  const aihotItemsHtml = aihotItems.length
    ? aihotItems
        .map(
          (it, idx) => `
        <article class="site-card aihot-item-card${idx >= 20 ? ' hidden aihot-extra' : ''}" data-aihotcat="${esc(it.category)}" data-idx="${idx}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="tag ${it.category === 'model' || it.category === 'benchmark' ? 'tag-accent' : it.category === 'pricing' || it.category === 'case' ? 'tag-ok' : 'tag-muted'}">${esc(it.categoryLabel || aihotCatLabelMap[it.category] || '模型更新')}</span>
            <span class="sub-text mono">${it.score ? 'AIHOT ' + esc(it.score) + '分 · ' : ''}${esc(it.publishedAt || '')}</span>
          </div>
          <a href="${esc(it.originalUrl || it.aihotUrl)}" target="_blank" rel="noopener noreferrer" style="font-family:var(--font-serif); font-size:17px; font-weight:600; line-height:1.42; color:var(--ink);">${esc(it.title)}</a>
          ${it.summary ? `<p style="margin:0; font-size:13.5px; color:var(--ink-2); line-height:1.65;">${esc(it.summary)}</p>` : ''}
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:auto; padding-top:6px; font-size:12px; color:var(--muted);">
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(it.sourceName || 'AIHOT')}</span>
            <span style="display:inline-flex; gap:10px; flex-shrink:0;">
              <a class="row-link" href="${esc(it.aihotUrl)}" target="_blank" rel="noopener noreferrer">摘要</a>
              <a class="row-link" href="${esc(it.originalUrl || it.aihotUrl)}" target="_blank" rel="noopener noreferrer">原文 →</a>
            </span>
          </div>
        </article>`
        )
        .join('')
    : '<div class="empty-state" style="grid-column:1/-1;">AIHOT 精选快讯将在下次同步后刷新</div>'

  const guidesHtml = guides
    .map((g, idx) => {
      const plansText = (g.plans || []).map((p) => `${p.name} $${p.usd} (≈¥${p.approxCny})`).join(' · ')
      const stepsHtml = (g.steps || []).map((st) => `<li>${esc(st)}</li>`).join('')
      const pitfallsHtml = (g.pitfalls || []).map((pf) => `<li>${esc(pf)}</li>`).join('')
      const compareLine = g.cheapestDedicated
        ? `<div style="margin-top:16px; padding:12px 16px; border-radius:10px; background:var(--ok-soft); color:var(--ok); font-size:13px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px;">
             <span>站内独享渠道最低 ¥${esc(g.cheapestDedicated.price_cny)}（${esc(g.cheapestDedicated.merchant_name)} · ${esc(g.cheapestDedicated.delivery_label)}）</span>
             <a href="${pageHref('home', staticMode)}?vendor=${encodeURIComponent(g.vendor)}" style="font-weight:600; text-decoration:underline;">去卡网对比 →</a>
           </div>`
        : ''

      return `
        <details class="guide-item" id="${esc(g.id)}"${idx === 0 ? ' open' : ''}>
          <summary class="guide-summary">
            <div>
              <div style="font-size:11.5px; font-weight:600; color:var(--muted); letter-spacing:0.05em; text-transform:uppercase;">${esc(g.vendor)}</div>
              <div style="font-family:var(--font-serif); font-size:19px; font-weight:600; margin-top:2px;">${esc(g.product)}</div>
              <div class="sub-text mono" style="margin-top:4px;">${esc(plansText)}</div>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
              ${g.officialPageStatus === 'online' ? '<span class="tag tag-ok"><span class="dot dot-ok"></span>官网连通</span>' : ''}
              <span class="btn btn-sm btn-soft">展开步骤</span>
            </div>
          </summary>
          <div class="guide-body">
            ${compareLine}
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:16px;">
              ${(g.supportedPayments || []).map((p) => `<span class="tag tag-muted">${esc(p)}</span>`).join('')}
            </div>
            <ol class="guide-steps">${stepsHtml}</ol>
            ${
              pitfallsHtml
                ? `<div style="margin-top:16px; padding:14px 16px; border-radius:10px; background:var(--warn-soft); color:var(--warn); font-size:12.5px;">
                     <strong>避坑提示</strong>
                     <ul style="margin:6px 0 0; padding-left:18px;">${pitfallsHtml}</ul>
                   </div>`
                : ''
            }
            <div style="display:flex; gap:10px; margin-top:18px;">
              <a class="btn btn-sm btn-primary" href="${esc(g.officialPricingUrl)}" target="_blank" rel="noopener noreferrer">官网订阅页</a>
              <a class="btn btn-sm" href="${esc(g.helpUrl)}" target="_blank" rel="noopener noreferrer">官方账单帮助</a>
            </div>
          </div>
        </details>`
    })
    .join('')

  const videosHtml = videos.length
    ? videos
        .map(
          (v) => `
        <a class="video-card" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">
          <div class="video-thumb">
            <img src="${esc(v.thumbnail)}" alt="${esc(v.title)}" loading="lazy" />
          </div>
          <div class="video-body">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:12px; color:var(--muted);">
              <span style="font-weight:600; color:var(--ink-2);">${esc(v.channel)}</span>
              <span class="mono">${esc(v.publishedAt)}</span>
            </div>
            <div class="video-title">${esc(v.title)}</div>
          </div>
        </a>`
        )
        .join('')
    : '<div class="empty-state" style="grid-column:1/-1;">每日视频流将在下次同步后更新</div>'

  const playbooksHtml = playbooks
    .map(
      (p) => `
      <article class="card" style="display:flex; flex-direction:column; gap:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="tag tag-accent">${esc(p.vendor)}</span>
        </div>
        <h3 style="margin:0; font-family:var(--font-serif); font-size:18px; font-weight:600; line-height:1.4;">${esc(p.title)}</h3>
        <p style="margin:0; font-size:13.5px; color:var(--ink-2);">${esc(p.summary)}</p>
        <ul style="margin:4px 0 0; padding-left:18px; font-size:13px; color:var(--muted); line-height:1.7;">
          ${(p.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}
        </ul>
        ${
          p.url
            ? `<div style="margin-top:auto; padding-top:8px;">
                 <a class="row-link" href="${esc(p.url === '/relays' ? pageHref('relays', staticMode) : p.url === '/models' ? pageHref('models', staticMode) : p.url === '/' ? pageHref('home', staticMode) : p.url)}"${p.url.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(p.cta || '查看详情')} →</a>
               </div>`
            : ''
        }
      </article>`
    )
    .join('')

  const repoCategories = [...new Set(repos.map((r) => r.category).filter(Boolean))]
  const repoCatPillsHtml = [
    `<button type="button" class="pill active" data-ghcat="all">全部开源 (${repos.length})</button>`,
    ...repoCategories.map((cat) => {
      const cnt = repos.filter((r) => r.category === cat).length
      return `<button type="button" class="pill" data-ghcat="${esc(cat)}">${esc(cat)} (${cnt})</button>`
    }),
  ].join('')

  const reposHtml = repos.length
    ? repos
        .map((r, idx) => {
          const stars = r.stars >= 1000 ? `${(r.stars / 1000).toFixed(1)}k` : String(r.stars)
          return `
            <a class="site-card gh-repo-card${idx >= 20 ? ' hidden' : ''}" data-ghcat="${esc(r.category)}" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                <div class="row-title mono" style="font-size:14px;">${esc(r.fullName)}</div>
                <span class="tag tag-muted mono">★ ${esc(stars)}</span>
              </div>
              <div style="font-size:13.5px; color:var(--ink-2); line-height:1.6;">${esc(r.summary)}</div>
              ${r.useCase ? `<div style="margin-top:2px;"><span class="tag tag-accent">${esc(r.useCase)}</span></div>` : ''}
              <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto; padding-top:6px; font-size:12px; color:var(--muted);">
                <span>${esc(r.category)} · ${esc(r.language)}</span>
                <span class="mono">${esc(r.updatedAt)}</span>
              </div>
            </a>`
        })
        .join('')
    : '<div class="empty-state" style="grid-column:1/-1;">GitHub 精选仓库将在下次同步后刷新</div>'

  const curatedCases = cases.filter((c) => Boolean(c.summary))
  const liveDiscussCases = cases.filter((c) => !c.summary)

  const curatedCasesHtml = curatedCases.length
    ? `<div class="grid-2" style="margin-bottom:24px;">${curatedCases
        .map(
          (c) => `
        <a class="card" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer" style="display:flex; flex-direction:column; gap:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span class="tag tag-accent">${esc(c.tag || c.source)}</span>
            <span class="sub-text mono">▲ ${esc(c.points)}</span>
          </div>
          <h3 style="margin:0; font-family:var(--font-serif); font-size:17px; font-weight:600; line-height:1.4;">${esc(c.title)}</h3>
          <p style="margin:0; font-size:13.5px; color:var(--ink-2); line-height:1.65;">${esc(c.summary)}</p>
          <div class="sub-text" style="margin-top:auto; padding-top:4px;">${esc(c.source)} · 查看原文 →</div>
        </a>`
        )
        .join('')}</div>`
    : ''

  const casesHtml = liveDiscussCases.length
    ? liveDiscussCases
        .map(
          (c) => `
        <tr>
          <td><span class="tag ${c.source.includes('X') ? 'tag-accent' : 'tag-muted'}">${esc(c.source)}</span></td>
          <td>
            <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer" class="row-title" style="display:block;">${esc(c.title)}</a>
            <div class="sub-text mono">${esc(c.publishedAt)} · ${esc(c.comments)} 讨论</div>
          </td>
          <td class="num-right mono" style="color:var(--ink-2); font-weight:600;">▲ ${esc(c.points)}</td>
          <td class="num-right"><a class="row-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">阅读</a></td>
        </tr>`
        )
        .join('')
    : '<tr><td colspan="4" class="empty-state">社区实时讨论将在下次同步后刷新</td></tr>'

  const bodyHtml = `
    <section class="page-header">
      <div class="container page-header-row">
        <div>
          <h1 class="page-title">每日精选</h1>
          <p class="page-lead">实时同步 AIHOT 热点日报、各厂商会员开通教程、YouTube 实战视频、Agent 工作流技巧与 GitHub 开源项目。</p>
        </div>
        <span class="section-meta">实时汇率 1 USD = ¥${esc(fx)} · 更新于 ${esc(formatTimeShort(aihot.fetchedAt || daily.updatedAt || overview.lastSyncedAt))}</span>
      </div>
      <div class="container" style="margin-top:24px;">
        <div class="pill-strip" id="learn-tabs">
          <button type="button" class="pill active" data-ltab="all">全部精选</button>
          <button type="button" class="pill" data-ltab="aihot">AIHOT 热讯 (${aihotItems.length + aihotHotTopics.length})</button>
          <button type="button" class="pill" data-ltab="guides">开通教程 (${guides.length})</button>
          <button type="button" class="pill" data-ltab="youtube">YouTube 视频 (${videos.length})</button>
          <button type="button" class="pill" data-ltab="agent">Agent 技巧 (${playbooks.length})</button>
          <button type="button" class="pill" data-ltab="github">GitHub 热门 (${repos.length})</button>
          <button type="button" class="pill" data-ltab="cases">X 与社区案例 (${cases.length})</button>
        </div>
      </div>
    </section>

    <section class="section-tight learn-block" data-lsec="aihot" id="sec-aihot">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">AIHOT 今日热榜与精选资讯</h2>
          <span class="section-meta">仅保留模型更新 / 模型价格 / Agent 动态 / 实战案例 / 模型测评 · 数据源 <a href="https://aihot.news" target="_blank" rel="noopener noreferrer" style="color:var(--accent); text-decoration:underline;">AIHOT API v2</a></span>
        </div>
        <div class="aihot-top-grid">
          ${aihotDailyCardHtml}
          ${aihotHotTopicsHtml}
        </div>
        ${
          aihotItems.length
            ? `<div class="pill-strip" id="aihot-cat-pills" style="margin-bottom:20px;">${aihotCatPillsHtml}</div>`
            : ''
        }
        <div class="grid-2" id="aihot-items-grid">${aihotItemsHtml}</div>
        ${
          aihotItems.length > 20
            ? `<div class="expand-bar">
                 <span class="expand-meta" id="aihot-expand-meta">已展示 20 / ${aihotItems.length} 条精选</span>
                 <button type="button" class="btn btn-sm btn-soft" id="aihot-more-btn">展开全部 (${aihotItems.length})</button>
               </div>`
            : ''
        }
      </div>
    </section>

    <section class="section section-divider learn-block" data-lsec="guides" id="sec-guides">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">各厂商会员多路径开通教程</h2>
          <span class="section-meta">按当前实时汇率自动折算人民币</span>
        </div>
        <div class="guide-accordion">${guidesHtml}</div>
      </div>
    </section>

    <section class="section section-divider learn-block" data-lsec="youtube" id="sec-youtube">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">YouTube 精选实战与官方频道</h2>
          <span class="section-meta">自动追踪 Anthropic / OpenAI / DeepMind / Karpathy / Fireship</span>
        </div>
        <div class="grid-3">${videosHtml}</div>
      </div>
    </section>

    <section class="section section-divider learn-block" data-lsec="agent" id="sec-agent">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">Agent 与工具实战技巧</h2>
          <span class="section-meta">Claude Code · Codex · Cursor · MCP · 缓存降本</span>
        </div>
        <div class="grid-2">${playbooksHtml}</div>
      </div>
    </section>

    <section class="section section-divider learn-block" data-lsec="github" id="sec-github">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">GitHub 极品开源 AI / Agent 项目精选</h2>
          <span class="section-meta">中文深度简介 · 实时同步 Stars 与近期活跃度</span>
        </div>
        <div class="pill-strip" id="gh-cat-pills" style="margin-bottom:20px;">${repoCatPillsHtml}</div>
        <div class="grid-2" id="gh-repo-grid">${reposHtml}</div>
        ${
          repos.length > 20
            ? `<div class="expand-bar" id="gh-expand-bar">
                 <span class="expand-meta" id="gh-expand-meta">已展示 20 / ${repos.length} 个项目</span>
                 <button type="button" class="btn btn-sm btn-soft" id="gh-more-btn">展开全部 (${repos.length})</button>
               </div>`
            : ''
        }
      </div>
    </section>

    <section class="section section-divider learn-block" data-lsec="cases" id="sec-cases">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">X 与社区实战案例精析</h2>
          <span class="section-meta">高密度中文拆解 + 实时社区热议</span>
        </div>
        ${curatedCasesHtml}
        <div class="table-card">
          <table class="clean-table">
            <thead>
              <tr><th>来源</th><th>实时社区讨论</th><th class="num-right">热度</th><th class="num-right">原文</th></tr>
            </thead>
            <tbody>${casesHtml}</tbody>
          </table>
        </div>
      </div>
    </section>
  `

  const scriptHtml = `<script>
  (function(){
    const tabs = document.getElementById('learn-tabs');
    const blocks = document.querySelectorAll('.learn-block');
    tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      const target = btn.dataset.ltab;
      tabs.querySelectorAll('.pill').forEach((b) => b.classList.toggle('active', b === btn));
      blocks.forEach((sec) => sec.classList.toggle('hidden', target !== 'all' && sec.dataset.lsec !== target));
    });
    const PAGE_SIZE = 20;
    const aihotPills = document.getElementById('aihot-cat-pills');
    const aihotMoreBtn = document.getElementById('aihot-more-btn');
    const aihotMeta = document.getElementById('aihot-expand-meta');
    let aihotCat = 'all';
    let aihotExpanded = false;
    function syncAihotCards() {
      const cards = document.querySelectorAll('.aihot-item-card');
      let shown = 0;
      let totalMatched = 0;
      cards.forEach((card) => {
        const match = aihotCat === 'all' || card.dataset.aihotcat === aihotCat;
        if (match) totalMatched += 1;
        const limitReached = !aihotExpanded && shown >= PAGE_SIZE;
        const hide = !match || limitReached;
        card.classList.toggle('hidden', hide);
        if (!hide) shown += 1;
      });
      if (aihotMoreBtn) {
        const showBtn = totalMatched > PAGE_SIZE;
        aihotMoreBtn.classList.toggle('hidden', !showBtn);
        aihotMoreBtn.textContent = aihotExpanded ? '收起至前 ' + PAGE_SIZE + ' 条' : '展开全部 (' + totalMatched + ')';
      }
      if (aihotMeta) {
        aihotMeta.classList.toggle('hidden', totalMatched <= PAGE_SIZE);
        aihotMeta.textContent = '已展示 ' + shown + ' / ' + totalMatched + ' 条精选';
      }
    }
    if (aihotPills) {
      aihotPills.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill');
        if (!btn) return;
        aihotCat = btn.dataset.aihotcat || 'all';
        aihotExpanded = false;
        aihotPills.querySelectorAll('.pill').forEach((b) => b.classList.toggle('active', b === btn));
        syncAihotCards();
      });
    }
    if (aihotMoreBtn) {
      aihotMoreBtn.addEventListener('click', () => {
        aihotExpanded = !aihotExpanded;
        syncAihotCards();
      });
    }
    const ghPills = document.getElementById('gh-cat-pills');
    const ghMoreBtn = document.getElementById('gh-more-btn');
    const ghMeta = document.getElementById('gh-expand-meta');
    let ghCat = 'all';
    let ghExpanded = false;
    function syncGhCards() {
      const cards = document.querySelectorAll('.gh-repo-card');
      let shown = 0;
      let totalMatched = 0;
      cards.forEach((card) => {
        const match = ghCat === 'all' || card.dataset.ghcat === ghCat;
        if (match) totalMatched += 1;
        const limitReached = !ghExpanded && shown >= PAGE_SIZE;
        const hide = !match || limitReached;
        card.classList.toggle('hidden', hide);
        if (!hide) shown += 1;
      });
      if (ghMoreBtn) {
        const showBtn = totalMatched > PAGE_SIZE;
        ghMoreBtn.classList.toggle('hidden', !showBtn);
        ghMoreBtn.textContent = ghExpanded ? '收起至前 ' + PAGE_SIZE + ' 个' : '展开全部 (' + totalMatched + ')';
      }
      if (ghMeta) {
        ghMeta.classList.toggle('hidden', totalMatched <= PAGE_SIZE);
        ghMeta.textContent = '已展示 ' + shown + ' / ' + totalMatched + ' 个项目';
      }
    }
    if (ghPills) {
      ghPills.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill');
        if (!btn) return;
        ghCat = btn.dataset.ghcat || 'all';
        ghExpanded = false;
        ghPills.querySelectorAll('.pill').forEach((b) => b.classList.toggle('active', b === btn));
        syncGhCards();
      });
    }
    if (ghMoreBtn) {
      ghMoreBtn.addEventListener('click', () => {
        ghExpanded = !ghExpanded;
        syncGhCards();
      });
    }
    syncAihotCards();
    syncGhCards();
    // If navigated with #guide-xxx anchor, automatically open that vendor guide accordion
    if (location.hash && location.hash.startsWith('#guide-')) {
      const el = document.querySelector(location.hash);
      if (el && el.tagName === 'DETAILS') {
        document.querySelectorAll('.guide-item').forEach((d) => { d.open = d === el; });
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      }
    }
  })();
  </script>`

  return renderShell({
    activePage: 'learn',
    title: '每日精选',
    description: '每日自动更新的海外 AI 会员开通教程、YouTube 精选视频、Agent 技巧、GitHub 热门仓库与社区实战案例。',
    overview,
    bodyHtml,
    scriptHtml,
    staticMode,
  })
}

/* ============================================================================
 * PAGE 5: SUBMIT (/submit) — 极简商家收录与联系方式
 * ============================================================================ */
function renderSubmitPage({ overview, staticMode = false }) {
  const bodyHtml = `
    <section class="page-header">
      <div class="container">
        <h1 class="page-title">商家收录</h1>
        <p class="page-lead">免费收录公开透明的卡网号商与 API 中转站，不设竞价排名。</p>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="grid-2" style="align-items:start;">
          <div class="card" style="padding:28px;">
            <form id="submit-form">
              <div class="form-grid">
                <div class="form-field">
                  <label for="s-kind">类型</label>
                  <select id="s-kind" required>
                    <option value="relay">AI 中转站</option>
                    <option value="cardshop">卡网 / 号商</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="s-name">商家名称</label>
                  <input id="s-name" required maxlength="60" placeholder="站点或店铺名" />
                </div>
                <div class="form-field full">
                  <label for="s-home">官网地址</label>
                  <input id="s-home" type="url" required placeholder="https://..." />
                </div>
                <div class="form-field full">
                  <label for="s-endpoint">公开价目接口（选填）</label>
                  <input id="s-endpoint" type="url" placeholder="例如 /api/pricing 或 /api/v1/model-plaza" />
                </div>
                <div class="form-field">
                  <label for="s-engine">站点程序</label>
                  <input id="s-engine" placeholder="Sub2API / New-API / 发卡" />
                </div>
                <div class="form-field">
                  <label for="s-pay">支付方式</label>
                  <input id="s-pay" placeholder="支付宝 / 微信 / USDT" />
                </div>
                <div class="form-field full">
                  <label for="s-warranty">售后说明</label>
                  <input id="s-warranty" placeholder="质保期、翻车赔付或计费口径" />
                </div>
                <div class="form-field full">
                  <label for="s-contact">联系方式（不公开）</label>
                  <input id="s-contact" placeholder="Telegram / 微信 / 邮箱" />
                </div>
              </div>
              <div style="margin-top:20px;">
                <button type="submit" class="btn btn-primary" id="submit-btn">提交并自动检测连通性</button>
              </div>
              <div class="notice" id="submit-notice"></div>
            </form>
          </div>

          <div style="display:flex; flex-direction:column; gap:20px;">
            <div class="card">
              <h2 class="section-title" style="font-size:18px; margin-bottom:12px;">联系站长 / 渠道对接</h2>
              <p class="sub-text" style="margin:0 0 14px; line-height:1.7;">商家收录、报错纠偏、数据接口对接或交流合作，均可通过以下方式直接联系：</p>
              <div class="contact-row">
                <a class="contact-chip" href="${CONTACT_TG_URL}" target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                  Telegram ${CONTACT_TG}
                </a>
                <button type="button" class="contact-chip copy-qq-btn" data-qq="${CONTACT_QQ}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  <span class="qq-label">QQ ${CONTACT_QQ}</span>
                </button>
                <a class="contact-chip" href="${GITHUB_REPO_URL}/issues/new" target="_blank" rel="noopener noreferrer">
                  GitHub Issue 提交 →
                </a>
              </div>
            </div>

            <div class="card">
              <h2 class="section-title" style="font-size:18px; margin-bottom:12px;">收录与稳健度标准</h2>
              <ul style="margin:0; padding-left:18px; color:var(--ink-2); font-size:13.5px; line-height:1.85;">
                <li>页面或公开接口可稳定访问，价格与交付形态表述清晰。</li>
                <li>稳健分由 7 日实测在线率、延迟与价格透明度自动算出。</li>
                <li>大小站点平等收录，不收上架费，不支持付费置顶或改分。</li>
              </ul>
            </div>

            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                <h2 class="section-title" style="font-size:18px;">审核队列</h2>
                <span class="tag tag-muted" id="sub-queue-count">0</span>
              </div>
              <div id="sub-queue-list" class="sub-text">加载中...</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `

  const scriptHtml = `<script>
  (function(){
    const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const $ = (id) => document.getElementById(id);

    async function loadQueue() {
      if (window.__BURNLESS_STATIC__) {
        $('sub-queue-count').textContent = '开源托管版';
        $('sub-queue-list').innerHTML = '<div style="padding:10px 0; color:var(--muted); line-height:1.7;">当前为静态托管站，提交表单后将自动生成 GitHub Issue 登记单，或直接联系 Telegram <a href="${CONTACT_TG_URL}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">${CONTACT_TG}</a> / QQ ${CONTACT_QQ}。</div>';
        return;
      }
      try {
        const res = await fetch('/api/submissions');
        const data = await res.json();
        const items = data.submissions || [];
        $('sub-queue-count').textContent = items.length + ' 条';
        if (!items.length) {
          $('sub-queue-list').innerHTML = '<div style="padding:14px 0; color:var(--muted);">暂无待审核记录</div>';
          return;
        }
        $('sub-queue-list').innerHTML = items.slice(0, 10).map((it) => {
          const st = it.status === 'approved' ? '<span class="tag tag-ok">已通过</span>' : it.status === 'rejected' ? '<span class="tag tag-danger">未通过</span>' : '<span class="tag tag-warn">待审</span>';
          return '<div style="padding:12px 0; border-bottom:1px solid var(--line); display:flex; justify-content:space-between; gap:10px;">' +
            '<div><strong style="color:var(--ink);">' + esc(it.name) + '</strong><div class="sub-text">' + esc(it.homepage) + '</div></div>' + st +
          '</div>';
        }).join('');
      } catch {}
    }

    $('submit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('submit-btn');
      const notice = $('submit-notice');
      const payload = {
        kind: $('s-kind').value,
        name: $('s-name').value.trim(),
        homepage: $('s-home').value.trim(),
        pricingEndpoint: $('s-endpoint').value.trim(),
        engineHint: $('s-engine').value.trim(),
        paymentMethods: $('s-pay').value.trim(),
        warrantyPolicy: $('s-warranty').value.trim(),
        contact: $('s-contact').value.trim(),
      };
      if (window.__BURNLESS_STATIC__) {
        const title = encodeURIComponent('[商家收录] ' + (payload.kind === 'relay' ? '中转站' : '卡网号商') + '：' + payload.name);
        const body = encodeURIComponent('类型：' + payload.kind + '\\n名称：' + payload.name + '\\n官网：' + payload.homepage + '\\n公开接口：' + (payload.pricingEndpoint || '无') + '\\n程序：' + (payload.engineHint || '未填') + '\\n支付方式：' + (payload.paymentMethods || '未填') + '\\n售后说明：' + (payload.warrantyPolicy || '未填'));
        const issueUrl = '${GITHUB_REPO_URL}/issues/new?title=' + title + '&body=' + body;
        notice.className = 'notice ok';
        notice.innerHTML = '已为你生成收录登记单：<a href="' + issueUrl + '" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; font-weight:600;">点击前往 GitHub 提交收录 →</a>，或直接发给 Telegram ${CONTACT_TG} / QQ ${CONTACT_QQ}。';
        return;
      }
      btn.disabled = true;
      btn.textContent = '检测并提交中...';
      notice.className = 'notice';
      try {
        const res = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          notice.className = 'notice err';
          notice.textContent = data.error || '提交失败';
        } else {
          notice.className = 'notice ok';
          notice.textContent = data.message;
          $('submit-form').reset();
          loadQueue();
        }
      } catch (err) {
        notice.className = 'notice err';
        notice.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = '提交并自动检测连通性';
      }
    });

    loadQueue();
  })();
  </script>`

  return renderShell({
    activePage: 'submit',
    title: '商家收录',
    description: '免费申请收录卡网号商与 AI API 中转站。',
    overview,
    bodyHtml,
    scriptHtml,
    staticMode,
  })
}

export function renderPageHtml(pageKey, ctx) {
  const normalized = ctx && ctx.overview ? ctx : { overview: ctx || {} }
  switch (pageKey) {
    case 'relays':
      return renderRelaysPage(normalized)
    case 'models':
    case 'benchmarks':
      return renderModelsPage(normalized)
    case 'learn':
    case 'guides':
      return renderLearnPage(normalized)
    case 'submit':
      return renderSubmitPage(normalized)
    case 'home':
    default:
      return renderHomePage(normalized)
  }
}

export function renderNavigationAppHtml(ctx) {
  return renderPageHtml('home', ctx)
}

export function renderPriceRadarHtml(ctx) {
  return renderPageHtml('home', ctx)
}
