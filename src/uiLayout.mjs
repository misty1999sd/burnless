export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}

export function formatTimeShort(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const NAV_ITEMS = [
  { key: 'home', href: '/', label: '卡网比价' },
  { key: 'relays', href: '/relays', label: '中转站' },
  { key: 'models', href: '/models', label: '模型榜单' },
  { key: 'learn', href: '/learn', label: '每日精选' },
  { key: 'submit', href: '/submit', label: '商家收录' },
]

export const BRAND_NAME = '氪省'
export const BRAND_EN = 'BurnLess'
export const CONTACT_TG = '@lucious21'
export const CONTACT_TG_URL = 'https://t.me/lucious21'
export const CONTACT_QQ = '2065591258'
export const GITHUB_REPO_URL = 'https://github.com/misty1999sd/burnless'

export function pageHref(key, staticMode = false) {
  if (staticMode) {
    if (key === 'home') return './'
    if (key === 'relays') return './relays.html'
    if (key === 'models' || key === 'benchmarks') return './models.html'
    if (key === 'learn' || key === 'guides') return './learn.html'
    if (key === 'submit') return './submit.html'
    return './'
  }
  if (key === 'home') return '/'
  if (key === 'relays') return '/relays'
  if (key === 'models' || key === 'benchmarks') return '/models'
  if (key === 'learn' || key === 'guides') return '/learn'
  if (key === 'submit') return '/submit'
  return '/'
}

export const SHARED_CSS = `
/* Default Dark Mode (Obsidian & Warm Ivory Editorial) */
:root,
[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0C0D10;
  --surface: #14161C;
  --surface-tint: #1B1E27;
  --surface-tint-hover: #242834;
  --surface-warm: #19181C;
  --surface-table-head: rgba(255, 255, 255, 0.025);
  --surface-row-hover: rgba(255, 255, 255, 0.032);
  --topbar-bg: rgba(12, 13, 16, 0.84);
  --guide-body-bg: #101218;
  --ink: #F2F1EC;
  --ink-2: #B6BAC4;
  --muted: #7C8291;
  --btn-primary-bg: #F2F1EC;
  --btn-primary-ink: #0C0D10;
  --nav-hover-bg: rgba(242, 241, 236, 0.07);
  --dot-track: rgba(242, 241, 236, 0.18);
  --line: rgba(242, 241, 236, 0.085);
  --line-strong: rgba(242, 241, 236, 0.17);
  --accent: #EA7A52;
  --accent-soft: rgba(234, 122, 82, 0.15);
  --accent-glow: rgba(234, 122, 82, 0.13);
  --ok: #34D399;
  --ok-soft: rgba(52, 211, 153, 0.13);
  --warn: #FBBF24;
  --warn-soft: rgba(251, 191, 36, 0.13);
  --danger: #F87171;
  --danger-soft: rgba(248, 113, 113, 0.14);
  --shadow-card: 0 1px 0 rgba(255, 255, 255, 0.03) inset, 0 18px 40px -24px rgba(0, 0, 0, 0.65);
  --shadow-hover: 0 1px 0 rgba(255, 255, 255, 0.06) inset, 0 24px 52px -22px rgba(0, 0, 0, 0.82);
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --radius-sm: 10px;
  --radius: 16px;
  --radius-lg: 22px;
  --font-sans: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-serif: 'Source Han Serif SC', 'Noto Serif SC', 'Songti SC', Georgia, serif;
  --font-mono: 'JetBrains Mono', 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

/* Optional Warm Ivory Light Mode */
[data-theme="light"] {
  color-scheme: light;
  --bg: #F6F4EF;
  --surface: #FFFFFF;
  --surface-tint: #F1EEE7;
  --surface-tint-hover: #E7E2D8;
  --surface-warm: #FAF6F0;
  --surface-table-head: rgba(246, 244, 239, 0.55);
  --surface-row-hover: rgba(246, 244, 239, 0.65);
  --topbar-bg: rgba(246, 244, 239, 0.86);
  --guide-body-bg: #FCFAF6;
  --ink: #141413;
  --ink-2: #524E49;
  --muted: #8C867D;
  --btn-primary-bg: #141413;
  --btn-primary-ink: #FAF8F5;
  --nav-hover-bg: rgba(20, 20, 19, 0.05);
  --dot-track: rgba(20, 20, 19, 0.14);
  --line: rgba(20, 20, 19, 0.08);
  --line-strong: rgba(20, 20, 19, 0.16);
  --accent: #C85532;
  --accent-soft: rgba(200, 85, 50, 0.09);
  --accent-glow: rgba(200, 85, 50, 0.08);
  --ok: #1B6B52;
  --ok-soft: rgba(27, 107, 82, 0.09);
  --warn: #A16207;
  --warn-soft: rgba(161, 98, 7, 0.09);
  --danger: #B42318;
  --danger-soft: rgba(180, 35, 24, 0.08);
  --shadow-card: 0 1px 2px rgba(20, 20, 19, 0.03), 0 16px 36px -24px rgba(20, 20, 19, 0.14);
  --shadow-hover: 0 4px 12px rgba(20, 20, 19, 0.05), 0 24px 48px -24px rgba(20, 20, 19, 0.18);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background-color: var(--bg);
  background-image: radial-gradient(ellipse 78% 460px at 50% -90px, var(--accent-glow), transparent 72%);
  background-repeat: no-repeat;
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  transition: background-color 0.25s var(--ease), color 0.25s var(--ease);
}

a { color: inherit; text-decoration: none; }
button, input, select, textarea { font-family: inherit; font-size: inherit; }
select option, select optgroup { background-color: var(--surface); color: var(--ink); }

.container {
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 32px;
}

/* Minimalist Airy Topbar */
.topbar {
  position: sticky;
  top: 0;
  z-index: 60;
  background: var(--topbar-bg);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border-bottom: 1px solid var(--line);
}
.topbar-inner {
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 32px;
  height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.brand-mark {
  width: 31px;
  height: 31px;
  border-radius: 9px;
  background: linear-gradient(135deg, var(--accent) 0%, #D95E38 100%);
  color: #FFFFFF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 15px;
  box-shadow: 0 6px 16px -6px rgba(234, 122, 82, 0.55);
}
.brand-name {
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.brand-en {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
  letter-spacing: 0.04em;
  margin-left: 2px;
}
.nav-links {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.nav-links::-webkit-scrollbar { display: none; }
.nav-link {
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--ink-2);
  white-space: nowrap;
  transition: background 0.2s var(--ease), color 0.2s var(--ease);
}
.nav-link:hover { color: var(--ink); background: var(--nav-hover-bg); }
.nav-link.active { background: var(--btn-primary-bg); color: var(--btn-primary-ink); }

.topbar-right {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.nav-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
  flex-shrink: 0;
}
.theme-toggle {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s var(--ease);
  padding: 0;
}
.theme-toggle:hover {
  color: var(--ink);
  border-color: var(--ink);
  transform: translateY(-1px);
}
.theme-toggle svg { width: 15px; height: 15px; display: block; }
[data-theme="dark"] .icon-moon { display: none; }
[data-theme="light"] .icon-sun { display: none; }

/* Home Editorial Mission Banner */
.home-banner {
  padding: 36px 0 8px;
}
.banner-card {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background:
    radial-gradient(ellipse 60% 120% at 92% 0%, var(--accent-soft), transparent 65%),
    linear-gradient(145deg, var(--surface) 0%, var(--surface-warm) 100%);
  padding: 38px 42px;
  box-shadow: var(--shadow-card);
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 0.9fr);
  gap: 32px;
  align-items: center;
}
@media (max-width: 860px) {
  .banner-card { grid-template-columns: 1fr; padding: 28px 24px; gap: 22px; }
}
.banner-kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  margin-bottom: 16px;
}
.banner-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(28px, 3.4vw, 40px);
  font-weight: 700;
  line-height: 1.24;
  letter-spacing: -0.02em;
  color: var(--ink);
}
.banner-lead {
  margin: 14px 0 0;
  font-size: 14.5px;
  line-height: 1.75;
  color: var(--ink-2);
  max-width: 580px;
}
.banner-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
}
.banner-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.banner-metric {
  padding: 18px 20px;
  border-radius: 14px;
  background: var(--bg);
  border: 1px solid var(--line);
}
.banner-metric-val {
  font-family: var(--font-mono);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 1.2;
}
.banner-metric-lbl {
  font-size: 12px;
  color: var(--muted);
  margin-top: 6px;
}
.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ok);
  box-shadow: 0 0 0 3px var(--ok-soft);
  display: inline-block;
}

/* Spacious Editorial Page Header */
.page-header {
  padding: 52px 0 32px;
}
.page-header-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px 28px;
}
.page-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(28px, 3.4vw, 40px);
  font-weight: 600;
  line-height: 1.22;
  letter-spacing: -0.02em;
  color: var(--ink);
}
.page-lead {
  margin: 10px 0 0;
  font-size: 15px;
  color: var(--ink-2);
  max-width: 580px;
}

/* Section Rhythm */
.section {
  padding: 36px 0 56px;
  scroll-margin-top: 84px;
}
.section-tight { padding: 12px 0 48px; }
.section-divider { border-top: 1px solid var(--line); }
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px 24px;
  margin-bottom: 24px;
}
.section-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -0.015em;
}
.section-meta {
  font-size: 13px;
  color: var(--muted);
}

/* Hero Carousel (Home Top Lowest Deals) */
.carousel-stage {
  position: relative;
  padding: 28px 0 12px;
}
.carousel-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}
.carousel-kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-2);
}
.carousel-controls {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.icon-circle-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  transition: all 0.2s var(--ease);
}
.icon-circle-btn:hover { background: var(--btn-primary-bg); color: var(--btn-primary-ink); border-color: var(--btn-primary-bg); }
.carousel-viewport {
  overflow: hidden;
  margin: -10px 0 -18px;
  padding: 10px 0 18px;
}
.carousel-track {
  display: flex;
  transition: transform 0.65s var(--ease);
  will-change: transform;
}
.carousel-slide {
  flex: 0 0 100%;
  min-width: 100%;
  padding: 0 2px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}
.deal-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: 24px 26px;
  box-shadow: var(--shadow-card);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  transition: transform 0.28s var(--ease), box-shadow 0.28s var(--ease), border-color 0.28s var(--ease);
}
.deal-card:hover, .deal-card.active {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
  border-color: rgba(200, 85, 50, 0.35);
}
.deal-eyebrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}
.deal-save {
  color: var(--ok);
  background: var(--ok-soft);
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  letter-spacing: 0;
  text-transform: none;
}
.deal-title {
  margin: 6px 0 0;
  font-family: var(--font-serif);
  font-size: 20px;
  font-weight: 600;
  color: var(--ink);
}
.deal-price-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.deal-price {
  font-family: var(--font-mono);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: -0.03em;
  color: var(--accent);
}
.deal-official {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--muted);
  text-decoration: line-through;
}
.deal-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
  font-size: 12.5px;
  color: var(--ink-2);
}
.carousel-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 18px;
}
.carousel-dot {
  width: 22px;
  height: 4px;
  border-radius: 999px;
  border: none;
  background: var(--dot-track);
  cursor: pointer;
  padding: 0;
  transition: all 0.25s var(--ease);
}
.carousel-dot.active { width: 42px; background: var(--ink); }

/* Surfaces, Buttons, Pills & Controls */
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--shadow-card);
}
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  padding: 0 16px;
  border-radius: 10px;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.18s var(--ease);
}
.btn:hover { border-color: var(--ink); }
.btn-primary {
  background: var(--btn-primary-bg);
  border-color: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
}
.btn-primary:hover { background: var(--accent); border-color: var(--accent); color: #FFFFFF; }
.btn-soft {
  background: var(--surface-tint);
  border-color: transparent;
  color: var(--ink);
}
.btn-soft:hover { background: var(--surface-tint-hover); }
.btn-sm { height: 32px; padding: 0 12px; font-size: 12.5px; border-radius: 8px; }

.segmented {
  display: inline-flex;
  background: var(--surface-tint);
  padding: 4px;
  border-radius: 12px;
  gap: 2px;
}
.seg-btn {
  padding: 7px 16px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--ink-2);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s var(--ease);
  white-space: nowrap;
}
.seg-btn.active {
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.14);
}

.pill-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.pill {
  padding: 7px 15px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-2);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.18s var(--ease);
  white-space: nowrap;
}
.pill:hover { border-color: var(--line-strong); color: var(--ink); }
.pill.active { background: var(--btn-primary-bg); border-color: var(--btn-primary-bg); color: var(--btn-primary-ink); }

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}
.ctrl-select, .ctrl-input {
  height: 38px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink);
  font-size: 13px;
  outline: none;
  transition: border-color 0.18s var(--ease);
}
.ctrl-select:focus, .ctrl-input:focus { border-color: var(--ink); }
.ctrl-input { min-width: 220px; flex: 1 1 220px; max-width: 320px; }
.ctrl-check {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--ink-2);
  cursor: pointer;
  user-select: none;
}

/* Clean Quiet Status Tags */
.tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}
.tag-ok { background: var(--ok-soft); color: var(--ok); }
.tag-warn { background: var(--warn-soft); color: var(--warn); }
.tag-danger { background: var(--danger-soft); color: var(--danger); }
.tag-accent { background: var(--accent-soft); color: var(--accent); }
.tag-muted { background: var(--surface-tint); color: var(--ink-2); }
.dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
.dot-ok { background: var(--ok); }
.dot-warn { background: var(--warn); }
.dot-danger { background: var(--danger); }

/* Airy Editorial Tables */
.table-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  overflow-x: auto;
  box-shadow: var(--shadow-card);
}
table.clean-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}
table.clean-table th {
  text-align: left;
  padding: 15px 18px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
  background: var(--surface-table-head);
}
table.clean-table td {
  padding: 16px 18px;
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
}
table.clean-table tbody tr:last-child td { border-bottom: none; }
table.clean-table tbody tr { transition: background 0.15s ease; }
table.clean-table tbody tr:hover { background: var(--surface-row-hover); }
.mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
.num-right { text-align: right; white-space: nowrap; }
.price-val { font-family: var(--font-mono); font-size: 16px; font-weight: 600; color: var(--ink); white-space: nowrap; }
.sub-text { font-size: 12px; color: var(--muted); margin-top: 3px; line-height: 1.45; }
.row-title { font-weight: 600; color: var(--ink); line-height: 1.45; }
.row-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--line-strong);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink);
  transition: all 0.16s var(--ease);
  white-space: nowrap;
}
.row-link:hover { background: var(--btn-primary-bg); border-color: var(--btn-primary-bg); color: var(--btn-primary-ink); }

/* Responsive Grids */
.grid-6 { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }

@media (max-width: 1040px) {
  .grid-6 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 860px) {
  .carousel-slide { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 740px) {
  .container, .topbar-inner { padding: 0 18px; }
  .grid-6, .grid-4, .grid-3, .grid-2, .carousel-slide { grid-template-columns: 1fr; }
  .nav-status { display: none; }
}

/* Merchant Directory Cards */
.site-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 22px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: transform 0.22s var(--ease), box-shadow 0.22s var(--ease);
}
.site-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); }
.probe-strip { display: flex; align-items: flex-end; gap: 3px; height: 14px; }
.probe-pip { width: 4px; height: 12px; border-radius: 2px; background: var(--ok); opacity: 0.78; }
.probe-pip.fail { height: 7px; background: var(--danger); opacity: 0.82; }

/* Calculator Drawer */
.calc-drawer {
  background: var(--surface-warm);
  border: 1px solid rgba(200, 85, 50, 0.18);
  border-radius: var(--radius-lg);
  padding: 24px 26px;
  margin-bottom: 22px;
}
.calc-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-top: 16px;
  align-items: end;
}
@media (max-width: 780px) { .calc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.calc-field label { display: block; font-size: 12px; color: var(--ink-2); margin-bottom: 6px; }
.calc-field input {
  width: 100%;
  height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink);
  font-family: var(--font-mono);
}
.calc-summary {
  margin-top: 16px;
  padding: 14px 18px;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

/* Official Quick Cards on /models */
.off-mini {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  transition: transform 0.2s var(--ease), box-shadow 0.2s var(--ease);
}
.off-mini:hover { transform: translateY(-2px); box-shadow: var(--shadow-card); }

/* Frontier Intelligence Visualizations (/models) */
.viz-deck {
  display: grid;
  grid-template-columns: minmax(0, 1.22fr) minmax(0, 0.92fr);
  gap: 20px;
  margin-bottom: 30px;
  align-items: stretch;
}
@media (max-width: 980px) {
  .viz-deck { grid-template-columns: 1fr; }
}
.viz-card {
  position: relative;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: 22px 24px 20px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
}
.viz-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(460px 200px at 95% 0%, var(--accent-soft), transparent 72%);
  pointer-events: none;
}
.viz-card > * { position: relative; z-index: 1; }
.viz-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 14px;
}
.viz-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
  color: var(--ink);
  display: flex;
  align-items: center;
  gap: 8px;
}
.viz-sub {
  font-size: 12.5px;
  color: var(--muted);
  margin-top: 2px;
}
.viz-stage {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 290px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.viz-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}
.viz-node {
  cursor: pointer;
  transition: transform 0.16s var(--ease), opacity 0.16s ease;
  transform-box: fill-box;
  transform-origin: center;
}
.viz-node:hover { transform: scale(1.38); }
.viz-tooltip {
  position: absolute;
  pointer-events: none;
  z-index: 20;
  min-width: 210px;
  max-width: 270px;
  background: var(--surface-elevated);
  border: 1px solid var(--line-strong);
  border-radius: 12px;
  padding: 11px 13px;
  box-shadow: var(--shadow-hover);
  font-size: 12px;
  color: var(--ink);
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.14s ease, transform 0.14s ease;
}
.viz-tooltip.show { opacity: 1; transform: translateY(0); }
.radar-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.radar-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 500;
  border: 1px solid var(--line-strong);
  background: var(--surface-tint);
  color: var(--ink);
  cursor: pointer;
  transition: all 0.15s ease;
}
.radar-chip:hover { border-color: var(--accent); }
.radar-chip .swatch {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.vendor-emblem {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid var(--line);
  background: var(--surface-tint);
}
.vendor-emblem svg { width: 16px; height: 16px; display: block; }
.board-tab-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.board-tab-pill svg { width: 13px; height: 13px; flex-shrink: 0; opacity: 0.85; }
.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 22px;
  padding: 0 6px;
  border-radius: 7px;
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--muted);
  background: var(--surface-tint);
}
.rank-badge.r1 { background: rgba(234, 179, 8, 0.18); color: #FACC15; border: 1px solid rgba(234, 179, 8, 0.34); }
.rank-badge.r2 { background: rgba(148, 163, 184, 0.18); color: #CBD5E1; border: 1px solid rgba(148, 163, 184, 0.34); }
.rank-badge.r3 { background: rgba(234, 122, 82, 0.18); color: #EA7A52; border: 1px solid rgba(234, 122, 82, 0.34); }
[data-theme="light"] .rank-badge.r1 { color: #A16207; }
[data-theme="light"] .rank-badge.r2 { color: #475569; }
[data-theme="light"] .rank-badge.r3 { color: #C85532; }

/* Score Bar */
.score-bar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.score-track {
  width: 82px;
  height: 6px;
  border-radius: 999px;
  background: var(--surface-tint);
  overflow: hidden;
}
.score-fill { height: 100%; border-radius: 999px; background: var(--ink); transition: width 0.35s var(--ease); }
.score-fill.accent { background: linear-gradient(90deg, #D95F38, #F59E0B); }
.score-fill.ok { background: linear-gradient(90deg, #10B981, #34D399); }
.score-fill.blue { background: linear-gradient(90deg, #3B82F6, #06B6D4); }
.score-fill.violet { background: linear-gradient(90deg, #8B5CF6, #EC4899); }

/* Curated Magazine Cards (/learn) */
.video-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  transition: transform 0.25s var(--ease), box-shadow 0.25s var(--ease);
}
.video-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-hover); }
.video-thumb {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #1C1B1A;
  overflow: hidden;
}
.video-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.4s var(--ease);
}
.video-card:hover .video-thumb img { transform: scale(1.03); }
.video-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.video-title {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* AIHOT Daily Digest & Hot Topics (/learn) */
.aihot-top-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: 20px;
  margin-bottom: 28px;
  align-items: stretch;
}
@media (max-width: 920px) {
  .aihot-top-grid { grid-template-columns: 1fr; }
}
.aihot-daily-card {
  position: relative;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: 26px 28px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.aihot-daily-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(480px 220px at 100% 0%, var(--accent-soft), transparent 72%);
  pointer-events: none;
}
.aihot-daily-card > * { position: relative; z-index: 1; }
.hot-rank-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: 20px 22px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
}
.hot-rank-list {
  display: flex;
  flex-direction: column;
  margin-top: 8px;
}
.hot-rank-item {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 9px 10px;
  border-radius: 10px;
  border-bottom: 1px solid var(--line);
  transition: background 0.16s var(--ease);
}
.hot-rank-item:last-child { border-bottom: none; }
.hot-rank-item:hover { background: var(--row-hover); }
.hot-rank-num {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--muted);
  min-width: 22px;
  flex-shrink: 0;
}
.hot-rank-num.top3 { color: var(--accent); }
.hot-rank-title {
  flex: 1;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--ink);
  line-height: 1.45;
}
.hot-rank-meta {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.guide-accordion {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}
.guide-item + .guide-item { border-top: 1px solid var(--line); }
.guide-summary {
  list-style: none;
  cursor: pointer;
  padding: 22px 26px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  transition: background 0.16s ease;
}
.guide-summary::-webkit-details-marker { display: none; }
.guide-summary:hover { background: var(--surface-row-hover); }
.guide-body {
  padding: 0 26px 26px;
  border-top: 1px solid var(--line);
  background: var(--guide-body-bg);
}
.guide-steps {
  margin: 16px 0 0;
  padding-left: 20px;
  color: var(--ink-2);
  line-height: 1.8;
}
.guide-steps li + li { margin-top: 8px; }

/* Form (/submit) */
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
.form-field { display: flex; flex-direction: column; gap: 6px; }
.form-field.full { grid-column: 1 / -1; }
.form-field label { font-size: 12.5px; font-weight: 500; color: var(--ink-2); }
.form-field input, .form-field select, .form-field textarea {
  padding: 10px 13px;
  border-radius: 10px;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink);
  outline: none;
}
.form-field input, .form-field select { height: 42px; }
.form-field input:focus, .form-field select:focus, .form-field textarea:focus { border-color: var(--ink); }
.notice {
  margin-top: 16px;
  padding: 13px 16px;
  border-radius: 10px;
  font-size: 13px;
  display: none;
}
.notice.ok { display: block; background: var(--ok-soft); color: var(--ok); }
.notice.err { display: block; background: var(--danger-soft); color: var(--danger); }

/* Expand / Pagination Footer Bar */
.expand-bar {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.expand-meta {
  font-size: 12.5px;
  color: var(--muted);
}

/* Contact Pills */
.contact-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.contact-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink-2);
  font-size: 12px;
  font-family: var(--font-mono);
  cursor: pointer;
  transition: all 0.16s var(--ease);
}
.contact-chip:hover {
  border-color: var(--accent);
  color: var(--ink);
  background: var(--accent-soft);
}
.contact-chip svg { width: 13px; height: 13px; flex-shrink: 0; }

/* Minimal Footer */
.site-footer {
  margin-top: 72px;
  border-top: 1px solid var(--line);
  padding: 36px 0 48px;
  color: var(--muted);
  font-size: 12.5px;
}
.footer-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px 32px;
}
.footer-contact-bar {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
}
.footer-links { display: flex; flex-wrap: wrap; gap: 20px; }
.footer-links a:hover { color: var(--ink); }
.empty-state { padding: 48px 20px; text-align: center; color: var(--muted); }
.hidden { display: none !important; }
`

export function renderShell({ activePage, title, description, overview, bodyHtml, scriptHtml = '', staticMode = false }) {
  const s = overview?.summary || {}
  const synced = formatTimeShort(overview?.lastSyncedAt)
  const fx = overview?.usdToCny || 7.25

  const navHtml = NAV_ITEMS.map(
    (it) => `<a class="nav-link${it.key === activePage ? ' active' : ''}" href="${pageHref(it.key, staticMode)}">${esc(it.label)}</a>`
  ).join('')

  const liveShops = Number(s.liveCardShopCount || 0)
  const totalShops = Number(s.totalCardShopCount || liveShops)
  const liveRelays = Number(s.liveRelayCount || 0)
  const totalRelays = Number(s.totalRelayCount || liveRelays)
  const shopPill = liveShops === totalShops ? `${totalShops} 号商在线` : `${liveShops}/${totalShops} 号商在线`
  const relayPill = liveRelays === totalRelays ? `${totalRelays} 中转在线` : `${liveRelays}/${totalRelays} 中转在线`

  return `<!doctype html>
<html lang="zh-CN" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)} · ${BRAND_NAME} ${BRAND_EN}</title>
  <meta name="description" content="${esc(description)}" />
  <script>window.__BURNLESS_STATIC__=${staticMode ? 'true' : 'false'};(function(){try{var t=localStorage.getItem('burnless_theme')||localStorage.getItem('motan_theme');document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();</script>
  <style>${SHARED_CSS}</style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="${pageHref('home', staticMode)}">
        <span class="brand-mark">氪</span>
        <span class="brand-name">${BRAND_NAME}</span>
        <span class="brand-en">${BRAND_EN}</span>
      </a>
      <nav class="nav-links" aria-label="主导航">
        ${navHtml}
      </nav>
      <div class="topbar-right">
        <div class="nav-status" title="实时在线数 / 总收录数 · 上次同步 ${esc(synced)}">
          <span class="live-dot"></span>
          <span id="nav-status-text">${esc(shopPill)} · ${esc(relayPill)}</span>
        </div>
        <button type="button" class="theme-toggle" id="theme-toggle" aria-label="切换深色/浅色主题" title="切换深色 / 浅色模式">
          <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
      </div>
    </div>
  </header>

  <main>${bodyHtml}</main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-row">
        <div>${BRAND_NAME} ${BRAND_EN} · 更新于 ${esc(synced)} · 汇率 1 USD = ¥${esc(fx)} · 公开数据定时抓取，无竞价排名</div>
        <div class="footer-links">
          <a href="${pageHref('home', staticMode)}">卡网比价</a>
          <a href="${pageHref('relays', staticMode)}">中转站</a>
          <a href="${pageHref('models', staticMode)}">模型榜单</a>
          <a href="${pageHref('learn', staticMode)}">每日精选</a>
          <a href="${pageHref('submit', staticMode)}">商家收录</a>
        </div>
      </div>
      <div class="footer-contact-bar">
        <div class="contact-row">
          <span style="color:var(--muted);">渠道收录 / 报错反馈 / 联系站长：</span>
          <a class="contact-chip" href="${CONTACT_TG_URL}" target="_blank" rel="noopener noreferrer" title="Telegram 联系站长">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            Telegram ${CONTACT_TG}
          </a>
          <button type="button" class="contact-chip copy-qq-btn" data-qq="${CONTACT_QQ}" title="点击复制 QQ 号">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span class="qq-label">QQ ${CONTACT_QQ}</span>
          </button>
        </div>
        <div class="contact-row">
          <a class="contact-chip" href="${GITHUB_REPO_URL}" target="_blank" rel="noopener noreferrer" title="访问 GitHub 开源仓库">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>
            GitHub 开源
          </a>
        </div>
      </div>
    </div>
  </footer>

  <script>(function(){var btn=document.getElementById('theme-toggle');if(btn){btn.addEventListener('click',function(){var cur=document.documentElement.getAttribute('data-theme')==='light'?'light':'dark';var next=cur==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',next);try{localStorage.setItem('burnless_theme',next);}catch(e){}});}document.querySelectorAll('.copy-qq-btn').forEach(function(b){b.addEventListener('click',function(){var qq=b.getAttribute('data-qq')||'';var lbl=b.querySelector('.qq-label');if(navigator.clipboard&&qq){navigator.clipboard.writeText(qq).then(function(){if(lbl){lbl.textContent='已复制 QQ '+qq;setTimeout(function(){lbl.textContent='QQ '+qq;},1800);}}).catch(function(){});}});});})();</script>
  ${scriptHtml}
</body>
</html>`
}
