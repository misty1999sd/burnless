# 氪省 BurnLess — 公开透明 AI 渠道比价与前沿模型榜单

> 全网 AI 渠道底价，少烧每一分算力钱。定时直采全网发卡号商与 API 中转站公开报价，把订阅档位、计费倍率、缓存读单价与多维模型榜单摊开比对——不卖号、无竞价排名。

- **Netlify 主站（免费第三方托管）**：https://burnless.netlify.app/
- **GitHub Pages 备用镜像**：https://misty1999sd.github.io/burnless/
- **开源仓库**：https://github.com/misty1999sd/burnless
- **联系站长 / 渠道收录 / 报错反馈**：
  - Telegram：[@lucious21](https://t.me/lucious21)
  - QQ：`2065591258`

## 核心功能

1. **卡网比价（首页）**
   - 实时监测 **265+ 家**发卡号商（覆盖 16688、链动小铺、云猫寄售、异次元发卡、独角数卡与独立站），聚合 **2,800+ 条**实时在售 AI 报价。
   - 顶部自动轮播展示「今日稳健最低价」，支持按厂商（OpenAI ChatGPT/Codex、Claude、Gemini、Cursor、Grok、Muse、国产模型等）、订阅档位、交付形态（独享代充/成品/家庭组/接码/KYC）筛选，默认展示前 20 条按需展开。
2. **中转站倍率与单价监控（`/relays`）**
   - 收录 **159 家**公开可探活 API 中转站（Sub2API / New-API / 聚合路由），覆盖 **3,400+ 条**实时模型价目。
   - **独立「倍率」列与「倍率最低」排序**，统一归一化充值汇率与分组倍率，清晰呈现输入、输出与 Prompt Caching 缓存读单价，并内置「按任务算账」真实费用计算器。
3. **前沿模型榜单与能力图谱（`/models`）**
   - 聚合 Artificial Analysis **14 项主流公开基准**（综合智商、Terminal-Bench Hard、τ²-Bench、GPQA Diamond、HLE、MMMU-Pro、SciCode、IFBench、AA-LCR、GDPval、防幻觉率、输出速度与性价比）+ **SWE-bench Verified / Multilingual / Multimodal** + **5 大生图/视频/语音 ELO 竞技场**。
   - 内置交互式 **SVG 帕累托性价比前沿散点图**与 **6 维旗舰能力雷达对比图**。
4. **每日精选（`/learn`）**
   - 接入 AIHOT Public API v2，严格过滤并仅保留五大 AI 核心主题：**模型更新、模型价格、Agent 动态、实战案例、模型测评**。
   - 同步汇总各厂商会员多路径开通教程、YouTube 精选频道、Agent 实战技巧与 38 个高星中文注释 GitHub 开源项目。
5. **默认深色模式 + 浅色切换**
   - 黑曜石暗黑杂志风默认主题，顶栏一键切换暖象牙浅色模式。

## 本地运行与开发

需要 **Node.js 24+**（零外部 npm 依赖，原生 `node:sqlite` + 原生 `fetch`）。

```bash
# 1. 运行全量单元测试（14 项）
npm test

# 2. 启动本地动态服务（默认 http://127.0.0.1:4173/）
node --use-env-proxy bin/serve.mjs

# 3. 导出静态托管包到 web/（含 web/data/*.json）
npm run build:web
```

## 开源与免责声明

- 本项目仅采集公开可访问的网页与只读接口，**不售卖任何账号或额度，不设竞价排名**。
- AIHOT 公开 API 数据归属 [aihot.news](https://aihot.news)，遵循其 [使用条款](https://aihot.news/terms)（个人与非商业用途免费）。
- 第三方号商与中转站服务存在平台风控与波动风险，下单前请务必核实商家页面售后与质保条款。
