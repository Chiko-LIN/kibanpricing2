# Kibanpricing 前端执行计划（PCB 裸板比价，日本向）

> 给执行者（新会话/新模型）：按本文件从上到下执行即可。背景决策已定，不要再重新讨论。
> 分支：`claude/clever-feynman-oknrg7`。完成每个阶段后 commit + push。

## 0. 已定决策
- 对标 pcbshopper.com：首页即报价表单 → 结果对比 → 跳转厂商下单。
- **只做 PCB 裸板**（不做 PCBA/钢网）。**日语为主**，默认币种 **JPY**（可切 USD）。英文版以后再做。
- **暂不盈利**，但预留：`/go/?v=slug` 跳转、`affiliate_url`、`sponsored`(显示「PR」)、广告位 include、GA4 事件。
- 技术：继续 Jekyll（站点本体是 TeXt 主题），比价相关页面使用**独立布局 `_layouts/kp.html`**，纯 CSS + 原生 JS，不引框架，不用 TeXt 的 CSS/JS。
- 沙箱已能访问 pcbshopper.com（白名单已加），参考截图：首页表单字段 = 尺寸+单位、层数(1/2/4/6/8/10 分段按钮)、数量、阻焊色(色块按钮)、丝印、表面处理、板厚、铜厚、最小线宽/线距、最小孔径、金手指、钢网、认证、拼板数、配送国、到货天数。

## 1. 已完成（已提交）
| 文件 | 内容 |
|---|---|
| `_data/vendors.yml` | 6 家厂商唯一数据源：jlcpcb, pcbway, pcbgogo, elecrow, pcbcart, fusionpcb。字段：slug, name, aliases, country, city, url, affiliate_url(空), sponsored(false), quoting, color, japanese_site, summary, capabilities{}, payments[] |
| `_vendors/*.md` | 每家一个，front matter 只有 `vendor: <slug>`，正文写介绍 |
| `_config.yml` | 新增 `collections.vendors`（permalink `/vendors/:name/`，默认 layout `kp-vendor`）与 `kp:` 配置块（ga_id, ads_enabled, default_currency, fallback_rate） |
| `_layouts/kp.html` | 独立基础布局：header（logo、导航、¥/$ 切换按钮 `[data-currency]`、手机菜单按钮 `[data-nav-toggle]`）、footer（站点链接/免责/隐私/运营者）、注入 `window.KP = {vendors, defaultCurrency, fallbackRate, base}` 与 `window.kpTrack(name, params)`；加载 `/assets/kp/kp.css`、`/assets/kp/kp-common.js`，以及 front matter `scripts:` 列表中的脚本。front matter 支持 title, description, noindex, nav(compare/vendors/methodology), body_class |
| `_includes/kp/logo.svg` | 品牌 logo（绿色圆角方块+电路走线+金色焊盘） |
| `_includes/kp/ad-slot.html` | 广告位，`site.kp.ads_enabled` 为 false 时不输出 |

## 2. 视觉设计规范（写进 `assets/kp/kp.css`）
- 色彩（CSS 变量）：`--ink:#0d2233`（深海军蓝，标题/header 背景）、`--text:#24323d`、`--muted:#5d6b73`、`--brand:#0f8a63`（PCB 绿，主按钮/选中态）、`--brand-dark:#0a6e4f`、`--brand-tint:#e7f6f0`、`--gold:#f5b83d`（「最安」徽章，联想 ENIG 金）、`--blue:#2f6fd6`（「最速」徽章）、`--danger:#c0392b`、`--bg:#f5f7f6`、`--card:#fff`、`--line:#e2e8e5`、圆角 `--r:12px`、阴影 `0 1px 2px rgba(13,34,51,.06),0 4px 16px rgba(13,34,51,.06)`。
- 字体：`"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic UI",Meiryo,system-ui,sans-serif`；数字/价格用 `font-variant-numeric: tabular-nums`。正文 15px，行高 1.7。
- 布局：`.wrap{max-width:1160px;margin:auto;padding:0 20px}`。断点 ≤860px 单栏，header 导航折叠成汉堡。
- Header：深蓝 `--ink` 背景、白字，当前项下方绿色细线；币种切换为胶囊分段按钮。
- Hero（首页）：深蓝背景 + 淡绿色 SVG 电路走线纹理（CSS background 内联 SVG，透明度约 .12），白色大标题；表单卡片白底、上移叠压在 hero 下沿（负 margin）。
- 表单控件：分段按钮（层数、丝印、板厚可用）、色块按钮（阻焊色，带真实颜色小方块）、数量输入+快捷 chip（5/10/20/50/100）、尺寸两个输入+mm/inch 分段切换。选中态 = 绿底白字。每个字段标签旁 `?` 提示（`title` 或小 tooltip）。高级选项放 `<details class="advanced">`。
- 按钮：主按钮绿底白字 48px 高、圆角 10px；次按钮白底绿框。
- 结果行（卡片式表格）：左侧厂商 monogram 圆（用 vendors.yml 的 color + 首字母）+ 名称 + 「中国・深圳」+ 日本語サイト tag；中间两个 select（PCB 选项、配送方式）；右侧大号合计价、单价、到货预估、「メーカーサイトで確認 →」按钮。徽章：最安(金)、最速(蓝)、コスパ(绿)、PR(灰描边)。手机端改为纵向堆叠。
- 骨架屏：灰色 shimmer 条；进度文字「3 / 6 社 取得済み」。
- 可访问性：焦点环 `outline:3px solid #8fd9bd`；色块按钮要有文字标签；对比度 ≥4.5。

## 3. 待办（按顺序执行）

### 3.1 `assets/kp/kp.css`
按第 2 节实现所有组件：reset、header/nav/汉堡、hero、form（`.field`, `.seg`, `.swatch`, `.chips`, `.advanced`）、按钮、卡片、徽章、结果行 `.q-row`、骨架、筛选侧栏 `.filters`、厂商卡网格 `.vendor-grid`、厂商详情 `.spec-table`、FAQ `<details>`、prose 页面 `.prose`、footer、`.sr-only`、`.skip-link`、`.demo-banner`（黄色醒目条）。

### 3.2 `assets/kp/kp-common.js`
- 汉堡菜单开关（`[data-nav-toggle]` 切换 `aria-expanded` 与 `.site-nav.is-open`）。
- 币种：`localStorage.kp_currency`，默认 `KP.defaultCurrency`；点击 `[data-currency]` 更新 `aria-pressed`，并 `dispatchEvent(new CustomEvent('kp:currency',{detail}))`。
- 汇率：`KP.getRate()` → `GET /api/exchange-rate?from=USD&to=JPY`，失败用 `KP.fallbackRate`；缓存到 sessionStorage。
- 工具函数挂到 `window.KP`：`esc(str)`（HTML 转义，从 `tools/pcb-quote.html` 的 `esc` 复制）、`fmtMoney(usd)`（JPY 四舍五入 `¥12,345`，USD `$12.34`）、`vendorFor(name)`（把后端厂商名小写去非字母数字后与 slug/aliases 匹配；没匹配到返回 `{name, slug:null, color:'#6b7a83'}`）、`goUrl(slug)` → `/go/?v=slug`。

### 3.3 `_includes/kp/quote-form.html`（首页与结果页共用）
- `<form id="quote-form" action="/compare/" method="get">`，**用 GET 提交**，这样结果页 URL 可分享。
- 字段 name（= URL 参数名，也是发后端的参数名）与默认值：
  - `length`=100, `width`=100（数字），`unit`=mm|inch（分段，隐藏 input）
  - `layer`=2（1/2/4/6/8/10 分段）
  - `qty`=10（数字 + chips）
  - `thickness`=1.6（0.4/0.6/0.8/1.0/1.2/1.6/2.0）
  - 高级 `<details>`：`color`=Green（Green/Red/Blue/Black/White/Yellow 色块）、`silkscreen`=White（White/Black/None）、`surface_finish`=HASL Lead Free（HASL Lead Free/HASL with Lead/ENIG/OSP）、`outer_cu`=1（0.5/1/2/3 oz）、`line_weight`=6/6mil（3/3,4/4,5/5,6/6,8/8 mil）
  - 只读显示「配送先：日本」。
- 分段按钮/色块用 `<input type="radio">` + `<label>` 实现（无 JS 也能工作）。
- 选项值必须与现有后端一致（参见 `tools/pcb-quote.html` 的 `<option value>`）。
- 页面传 `include.compact=true` 时（结果页「条件を変更」区）不显示 hero 文案。

### 3.4 首页 `index.html`（替换现有 `layout: home`）
front matter：`layout: kp`, `nav: compare`, `title` 留空, `scripts: [/assets/kp/kp-home.js]`。区块依次为：
1. Hero：h1「PCB基板の価格を、まとめて比較。」+ 副标题「{{ quoting 厂商数 }}社の見積もりを一度に取得。送料込みの合計で比べて、仕様や納期に合う製造メーカーを見つけられます。」+ 3 个小卖点（無料・登録不要／送料込みで比較／日本向け表示）。
2. 表单卡片（include quote-form），右侧（桌面）「比較対象メーカー」列表：循环 `site.data.vendors`，monogram + 名称 + 日本語サイト tag。
3. 「よく使われる仕様」快捷卡片：每张是 `/compare/?...` 链接，例如 2層 100×100mm 10枚 / 2層 50×50mm 5枚 / 4層 100×100mm 10枚 / 2層 ENIG 100×80mm 20枚。
4. 「使い方」3 步：仕様を入力 → 価格を比較 → メーカーを選ぶ。
5. FAQ（`<details>`）5 条：海外メーカーはなぜ安い？ / 関税・消費税は？（个人进口一般需缴消费税，写「目安」并链接到 methodology）/ 届くまでの日数は？ / 表示価格と実際の価格が違う？ / 料金はかかる？。同时输出 FAQPage JSON-LD。
6. `{% include kp/ad-slot.html position="home-bottom" %}`。
- `kp-home.js`：只做表单交互增强（unit 切换时把数值 mm↔inch 换算、chips 填数量、提交时 `kpTrack('quote_submit', params)`）。可以和结果页共用一份 `kp-form.js`。

### 3.5 结果页 `compare/index.html` + `assets/kp/kp-compare.js`
front matter：`layout: kp`, `nav: compare`, `title: 見積もり比較結果`, `noindex: true`, `scripts: [/assets/kp/kp-form.js, /assets/kp/kp-compare.js]`。
页面结构：
- 顶部摘要条：把参数格式化为「2層・100×100mm・10枚・1.6mm・緑/HASL」+「条件を変更」按钮（展开 compact 表单）+「URLをコピー」按钮。
- `.demo-banner`（只在 `?demo=1` 时显示）：「デモ表示：実際の価格ではありません」。
- 左侧筛选/排序：排序 radio（合計が安い順［默认］/ 到着が早い順 / 単価が安い順）、「到着まで最大 N 日」select（指定なし/7/10/14/21）、「送料込みのみ表示」checkbox。
- 右侧：进度条 + 结果列表 + 「取得できなかったメーカー」折叠区 + 免责一行 + 汇率说明（「1 USD = ¥xxx（取得時刻）」，fallback 时注明「目安レート」）。
JS 逻辑：
1. 从 `location.search` 读取参数并填回表单；没有必填参数就显示「条件を入力してください」+ 表单。
2. 把 inch 换算为 mm 后组装 `params = {thickness, qty, length, width, layer, outer_cu, color, surface_finish, line_weight}`（类型与 `tools/pcb-quote.html` 一致：thickness float, qty/layer int, length/width float mm, 其余字符串）。
3. `POST /api/get-quotes` body `{params}` → `{request_id}`；然后每 1.5s `GET /api/quotes?request_id=...`，最多 60 次。响应 `{status:'pending'|'processing'|'completed'|'failed', quotes}`。**如果 pending 时已有部分 quotes 也立即渲染**（逐家出现），未返回的厂商（vendors.yml 中 quoting:true）显示骨架行。
4. 后端 quotes 结构（按厂商名作 key）：
   ```
   { "JLCPCB": { "PCB": [{type, price_usd, delivery_days}], "logistic": {"carriers":[{name, money, days}]}, "error": "..." } }
   ```
   `money` 也按 USD 处理；`days`/`delivery_days` 可能是数字或 "3-5 business days"，取其中最大数字作为天数。
5. 每家生成一行：默认选最便宜的 PCB 选项 + 最便宜的配送；两个 select 可切换，切换后重算。合计 = PCB 价格 + 运费；单价 = 合计 / qty；到货 = 今天 + (制造天数 + 运输天数) 个工作日，显示「12/18(水)頃」。无 carriers 时运费显示「購入時に計算」，合计标注「送料別」。
6. 徽章：在可比较行（有合计）中，合计最小 =「最安」，到货最早 =「最速」，(合计 × 天数) 最小且不是前两者 =「コスパ」；`sponsored:true` 显示「PR」。
7. 无 PCB 且无 carriers 的厂商 → 放入「取得できなかったメーカー」并显示 error。
8. 「メーカーサイトで確認」按钮：`href = KP.goUrl(slug)`，`target=_blank rel="noopener"`，点击 `kpTrack('vendor_click', {vendor, total_usd})`。结果全部返回后 `kpTrack('quote_result_view', {count})`。
9. 监听 `kp:currency` 重新渲染价格。
10. 错误：503 → 「現在見積もりサービスを準備中です」；422 → 显示后端 error 文本（转义）；超时 → 「時間がかかっています。再読み込みしてください」+ 重试按钮。
11. **`?demo=1`**：不请求后端，用脚本内置的明显虚构的演示数据（6 家，逐个延迟 300–1500ms 返回，其中 1 家返回 error），用于设计预览和开发。演示数据必须只在 demo 模式出现，并显示 demo-banner。
12. 所有来自后端的字符串插入 DOM 前都要经过 `KP.esc`。

### 3.6 厂商页
- `vendors/index.html`：layout kp, nav vendors, title「PCBメーカー一覧」。卡片网格：monogram、名称、国・都市、summary、tag（日本語サイト / 見積もり対応 or 見積もり対応予定）、按钮「詳細を見る」和「このメーカーで比較」(`/compare/?` 默认参数)。
- `_layouts/kp-vendor.html`（`layout: kp`）：`{% assign v = site.data.vendors | where: "slug", page.vendor | first %}`；标题「{{ v.name }} の価格・特徴」；概要表（所在地、日本語サイト、見積もり対応、公式サイト链接走 `/go/`）、能力表（capabilities 为空时显示「情報準備中」）、支払い方法、正文 `{{ content }}`、CTA「{{ v.name }} を含めて価格を比較する」。输出 Organization JSON-LD。

### 3.7 跳转页 `go/index.html`
layout 用一个极简 HTML（可直接 `layout: null` 写完整 HTML），`noindex`。JS：读 `?v=`，在内嵌的 `{{ site.data.vendors | jsonify }}` 中查找，`location.replace(v.affiliate_url || v.url)`；未知 slug 跳回 `/vendors/`。页面显示「{{name}} のサイトへ移動しています…」+ 手动链接。

### 3.8 静态说明页（layout kp，正文用 `.prose`）
- `methodology/index.html`：价格来源（各社公开见积）、合计的算法、汇率来源与 fallback、未包含的费用（关税・消费税・支付手续费・汇款手续费）、更新频率、中立性（排序不受付费影响；如有 PR 会明示）。
- `disclaimer/index.html`：参考价、不保证准确、链接外部站点的责任。
- `privacy/index.html`：GA4 使用说明（如启用）、Cookie、联系方式（占位）。
- `about.md`：改成 layout kp 的运营者信息页（占位：运营者名、联系邮箱写 `TODO`，不要编造）。

### 3.9 清理与导航
- 删除 `_pages/test.md`、`_pages/test-1.md`（两份重复的旧表单页）。
- `tools/pcb-quote.html` 改为跳转页：`<meta http-equiv="refresh" content="0; url=/compare/">` + 链接（保留 permalink `/tools/pcb-quote/`）。
- `_data/navigation.yml`（TeXt 页面如 archive 用）改为：見積もり比較 `/`、メーカー一覧 `/vendors/`、価格の見方 `/methodology/`、更新情報 `/archive.html`、運営者情報 `/about/`（ja + en 标题）。
- 把 `PLAN-frontend.md` 加进 `_config.yml` 的 `exclude`。

## 4. 验证（必须做）
1. `bundle install`（已装过可跳过）后：`bundle exec jekyll build -d /tmp/site`，无报错。
2. `cd /tmp/site && python3 -m http.server 4000`（后台运行），用 Playwright（已预装，`require('playwright')`，`chromium.launch()`）截图：
   - `/`（1366 宽 + iPhone 13）
   - `/compare/?demo=1&length=100&width=100&unit=mm&layer=2&qty=10&thickness=1.6`（等 3 秒让演示数据全部出现；测试切换币种、排序、select 切换后合计变化）
   - `/compare/?length=100&width=100&layer=2&qty=10&thickness=1.6`（本地无 /api，应显示友好错误而不是空白）
   - `/vendors/`、`/vendors/jlcpcb/`、`/go/?v=pcbway`（检查跳转目标）
3. 浏览器控制台无报错。截图用 SendUserFile 发给用户确认视觉。
4. commit（中文或英文说明均可）并 `git push -u origin claude/clever-feynman-oknrg7`。

## 5. 后续（本轮不做）
运费/到货估算细化、热门规格 SEO 落地页、指南文章、英文版 `/en/`、PCBA/钢网、价格历史、启用联盟链接/广告。
