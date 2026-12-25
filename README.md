# 青云 · AI 创作工坊

[![CI](https://github.com/ggb0nd-0o0/qingyun/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ggb0nd-0o0/qingyun/actions/workflows/ci.yml)

> **在线地址**：https://qingyun-iota.vercel.app （Vercel + Neon，免注册；访客可直接打开，无需任何钥匙就能浏览示例项目）

一句话，做成能用的东西：**网页应用、PPT 演示、文档、表格**。
一个可以真实运行、真实保存、可在线访问的 Atoms 风格 AI 创作平台（Demo）。

- 不用注册：打开链接就给一个匿名会话，首次访问自带一份已经做好的示例项目（周末市集报名页）。
- **平台自己不提供任何模型**：在「模型」里填上你自己的访问钥匙（OpenAI 兼容的模型服务，例如 DeepSeek / OpenAI / 通义千问 / Kimi / OpenRouter / 自定义），可以连多个并设默认。
> **临时说明（2026-12-24 起，临时配置、后续会删）**：线上体验版内置了一把临时默认模型钥匙（DeepSeek `deepseek-flash`），没自带钥匙的访客可以直接开工；连上自己的模型后优先用你自己的。钥匙只以 AES-256-GCM 密文存在 `lib/builtin.js`（密钥由 `APP_SECRET` 派生），明文不入库、不进前端、不进日志。撤掉：清空 `lib/builtin.js` 的 `keyEnc` 后重新部署，或设环境变量 `QD_BUILTIN_OFF=1`。详见 `docs/05`。
- 一条完整闭环：说一句话（或从 22 个模板里挑一个）→ 回答 3 个选择题 → 一页确认单 → 可改的执行计划 → 实时看到每一步在做什么 → 预览里直接点着试 → 接着说哪里要改 → 只读分享。
- 延展能力「运行可观测」：每一步的角色、做了什么、花了多久、问了几次模型、大约多少字，都可回看；顶栏切到「开发者」还能看到原始记录。

## 本机跑起来

需要 Node.js 20.9 以上。

```bash
npm install
npm run dev          # 打开 http://localhost:3000
```

不配任何环境变量也能跑：数据存在 `.data/db.json`（自动创建），不填访问钥匙也能打开左边的示例项目。

想填环境变量就复制 `.env.example` 为 `.env.local`，至少设一下 `APP_SECRET`（随便一串长随机字符）。

> 想在没有真实模型钥匙的情况下验证整条流水线：`QD_TEST_LLM=mock npm run dev`（假模型只用于本地测试，界面上不会出现）。

## 部署到线上（Vercel + Neon，免费）

1. 把本仓库推到 GitHub（新建空仓库后 `git remote add origin … && git push -u origin main`）。
2. 打开 vercel.com → Add New → Project → 选这个仓库 → Framework 会自动识别为 Next.js → 先别点 Deploy，去配数据库。
3. 打开 neon.tech → 新建一个项目 → 复制连接串（形如 `postgresql://user:pwd@ep-xxx.neon.tech/neondb?sslmode=require`）。
4. 回到 Vercel 项目的 Environment Variables：
   - `DATABASE_URL` = 上面的连接串
   - `APP_SECRET` = 一串足够长的随机字符（例如 `openssl rand -hex 32`）
5. Deploy。首次打开时表会自动建好；之后把 `https://<你的项目>.vercel.app` 作为在线访问链接。

> 没有 `DATABASE_URL` 时线上会用不了文件存储（Vercel 的文件系统是只读的），所以线上必须配 Neon。
> 换掉 `APP_SECRET` 后，之前保存的访问钥匙会解不开，需要重新填一次。

## 功能地图

| 位置 | 能做什么 |
|---|---|
| 左栏 | 项目 → 对话 树：＋新建项目（直接建，不跳页）、点对话切换、＋新对话、项目与对话双击或点 ✎ 就地重命名 |
| 首页 | 一句话起手、四种产物入口（点进去是模板页对应分类）、模型连接提示 |
| 模板页 | 22 个实例模板：网页应用 6 / PPT 演示 6 / 文档 5 / 表格 5，可按类型筛选；点一张卡直接开始 |
| 对话里 | 3 个选择题（每题可选选项，也可在「其他」里自己写 → 可「你来定」）→ 一页确认单（原话锚点，自己写的会标注）→ 可改的计划（点文字改措辞、可「＋加一步」自己补步骤、可去掉某一步，最多 8 步）+ **可勾选的「这次要做到的功能」清单**（3–8 条，勾了的会写进要求里）→ 每一步的活动卡 → 交付卡；**整条历史一直留在对话里**（原话、确认单、计划、每轮执行与交付都能往上翻着看，刷新后也会回到刚才那条对话）；之后接着说想法即可继续改 |
| 右栏 | 预览（沙箱隔离，桌面/手机切换）｜文件｜变更（人话摘要 + 默认收着的逐行对比）｜验收（**自动验收步骤逐步真断言** + 刷新后数据 + 安全检查 + 沙箱实跑）｜**版本**（每次成功生成/修改存快照，只读查看旧版、一键恢复）｜运行记录（可观测）｜预览里浏览器报错时弹出红条提醒；生成中可随时点 ■ 停下 |
| 安全 | 输入把关（钓鱼/盗取/恶意程序/偷发数据等直接拒绝，防御性内容放行）→ 生成后自动给文件加安全策略（CSP）并静态扫描 → 结果写进「验收」页与交付卡；细节见 `docs/04-安全调研与设计.md` |
| 模型 | 可连多个模型；先试再存；只显示钥匙后四位；可设默认、换钥匙、移除（另有平台临时默认模型，见上方临时说明） |
| 生成物数据持久化 | 生成出来的页面用 `localStorage` 存数据；预览运行时自动注入一层兼容存储：页面写的数据经 postMessage 存到服务端（`/api/conversations/<id>/state`，Neon），**刷新不丢、换设备也在**；下载成独立文件后走浏览器原生 `localStorage` |
| 技术栈 | 普通单文件 HTML；**用户点名要 React 时**：模型写 `App.jsx`（页面稍复杂会自动拆成 `App.jsx` + `components/*.jsx` 多文件，用 `[[FILE:路径]]` 标记），服务端用 esbuild 把多文件和 React 19 运行时打成同一个自包含单文件 HTML（`lib/react.js`）；代码页签有**工程文件树**，可分别看每个 `.jsx` 或打包后的 `index.html`，也能 **下载工程包 (.zip)**（`GET /api/conversations/[id]/zip`：源码 + index.html + README，`lib/zip.js` 自写标准 ZIP） |
| 自检 | 静态检查（`validateHtml`）+ 服务端沙箱冒烟（`lib/sandbox.js`）+ **声明式验收**（`lib/verify.js`：探控件 → 模型出 `fill/click/expect/count/key` 步骤 → jsdom 逐步执行断言 → 带着 localStorage 数据重开验「刷新后还在」），结果写 `meta.verification`，验收清单的通过/未通过都是真结果；「再验一遍」走 `POST /api/conversations/[id]/verify` |
| 成本护栏 | 临时默认模型（平台那把钥匙）有配额：全局每日 80 次、单 IP 每小时 8 次（`lib/quota.js`，表 `qd_quota`，原子计数；`QD_BUILTIN_DAILY` / `QD_BUILTIN_IP_HOURLY` 可调，`QD_QUOTA_OFF=1` 关）；用户自己的模型不占额度；`/api/me` 回 `quota.remaining` |
| 版本历史 | 每次成功生成/修改存快照（`qd_versions`，每对话最多 10 个）：`/api/conversations/[id]/versions` 列表、`/versions/[vid]` 全文、POST restore 恢复；恢复也记一条，旧版本不删 |
| 分享 | 一键生成只读链接（`/s/<token>`，7 天有效）：不用登录、不能改、不会消耗作者的模型 |
| 取消 / 幂等 | 生成中可随时停下：点 ■ 会 POST `/api/conversations/[id]/cancel` 写一个「取消标记」（`qd_flags`，带时间戳），正在跑的那一轮每 0.8 秒读一次并在每次调模型前后检查，看到就中断模型请求，状态回到开跑前、不留半成品、不存版本（线上 Serverless 里浏览器断开不一定传得进去，所以用数据库标记而不是只靠断开连接；本地直连时断开也会立即中止）；每轮带 `requestId`，同一个 id 重发只回放结果，不重复生成、不重复扣额度（`meta.lastRequestId`，响应头 `X-QD-Dup: 1`） |
| 可观测 / 运维 | `GET /api/health`（状态 / 库类型 / 临时模型剩余额度，不含钥匙）；服务端结构化日志 `lib/log.js` 一行一条 JSON（`run.start / run.done / run.aborted / run.fail / run.dup / quota.blocked` 等，sid 只记指纹）；预览运行时若浏览器报错，预览上方弹红条并写明错误（shim 监听 error / unhandledrejection → postMessage） |

## 技术一览

- 一个 Next.js 16 应用：`public/` 是免构建的原生前端（`app.html` + `app.js` + `styles.css`），`app/api/*` 是服务端接口；数据层 `lib/store.js` 线上用 Neon Postgres（HTTP 驱动），本地退回 JSON 文件。
- 四种产物最终都是**一个自包含的 HTML 文件**（幻灯片带翻页、表格可编辑可算、文档带打印样式），统一放进 `sandbox="allow-scripts"` 的 iframe 预览与分享。
- 生成流水线（`lib/runtime.js`）：读确认单 → 让模型先出结构大纲 → 让模型写完整文件 → 本地静态自检（不通过带着问题再试一次）→ 交付；每步通过 SSE 推给前端。单次调用 90 秒超时，超时 / 429 / 5xx 自动重试 1 次；钥匙错、余额不足等不重试，直接给人话提示。失败不会覆盖已经做好的页面。
- 模型兼容：DeepSeek 官方接口的思考型模型（`deepseek-flash` / `deepseek-v4-pro`）默认「先思考再写正文」，额度设小会把额度全花在思考上、正文为空；青云调用 DeepSeek 官方接口时显式传 `thinking:{type:"disabled"}` 关掉思考，直接要正文（旧模型不认这个参数会自动退回普通请求）。其他服务的思考型模型若出现「空正文 + 长度用尽」，会自动把额度放大 4 倍（上限 32K）再要一次，仍不行就给明确人话提示。
- 访问钥匙：AES-256-GCM 加密存库，只在服务端解密使用；不进前端、不进日志、不进作品、不进分享。
- 安全（`lib/guard.js`、`lib/ratelimit.js`）：输入把关（9 类越界请求，大白话说明原因）→ 生成后自动注入 CSP 并静态扫描（外链、外发请求、表单外提、cookie、跳转等）→ 结果写进 `meta.security`，展示在交付卡与验收页；接口限流（单会话 10 分钟 40 轮、首句 60 次/分钟）。 模型服务地址只允许公网 https（`lib/llm.js` 的 `assertSafeBaseUrl`：挡本机 / 内网 / 云元数据、DNS 复查、不跟随重定向，防 SSRF）；`/api/credentials/test` 必须带会话并限流；容量护栏（会话 60 项目 / 项目 30 对话 / 10 个模型、示例项目按 IP 每天 30 份）；线上没配 `APP_SECRET` 直接报错；预览部署不启用平台临时默认钥匙。依据与边界见 `docs/04-安全调研与设计.md`。
- 数据持久化 & 技术栈 & 沙箱 & 自动验收 & 配额 & 版本 & 多文件 React / 工程包 / 功能清单 / 取消 / 幂等 / 健康检查 / 日志（`qd_art_state` / `qd_quota` / `qd_versions`、`lib/verify.js`、`lib/quota.js`、`lib/react.js`、`lib/sandbox.js`、`lib/zip.js`、`lib/log.js`、`scripts/api-check.mjs`）：见 `docs/05` 的「复测反馈与改进」「三项补齐」「P1 五项」。
- CI：`.github/workflows/ci.yml`（`npm ci` → `npm test`（`scripts/ci-check.mjs`，12 组纯函数 / 管线断言，不联网）→ `npm run build`（mock）→ `node scripts/api-check.mjs`（`npm run test:api`：真起 `next start`，14 组接口集成断言：全流程 / 取消 / 幂等 / 版本 / ZIP / 多文件 React / 日志，不联网、不连库））。
- 详细设计见 `docs/03-技术方案.md`；产品范围与原型见 `docs/01`、`docs/02`，安全见 `docs/04`，交付与路线图见 `docs/05`，动手前的 113 条能力盘点与取舍见 `docs/06-范围取舍与功能清单.md`，`prototype/` 是可点击的高保真原型（不参与构建）。

```
app/            页面与接口（app/api/…、app/s/[token] 只读分享页）
lib/            服务端逻辑：templates（22 个模板）、runtime（生成流水线）、llm（模型调用）、store（数据）、crypto、session、flow、guard（安全把关与加固）、ratelimit、builtin（临时默认模型）、react（多文件 App.jsx → 单文件打包）、sandbox（沙箱冒烟）、verify（声明式验收）、quota（临时钥匙配额）、zip（ZIP 工程包）、log（结构化日志）
scripts/        ci-check.mjs（不联网的自检：校验/把关/React 打包/沙箱/验收/ZIP）；api-check.mjs（起服务走接口的集成测试）
.github/        workflows/ci.yml
public/         前端：app.html / app.js / styles.css
docs/           01 功能清单 · 02 原型大纲 · 03 技术方案 · 04 安全调研与设计 · 05 交付说明与路线图 · 06 范围取舍与功能清单 · diagrams/功能清单思维导图、操作流程图
prototype/      高保真原型（静态、演示用）
```

## 已知边界（如实说明）

- 安全侧：内容把关是「规则 + 提示词 + 静态扫描」，不是审核大模型，换个说法的绕过拦不住；CSP 拦得住联网与外发，拦不住页面自己跳转（它跑在独立小窗里）；限流是单实例内存计数，Serverless 多实例不共享。详见 `docs/04`。
- 免注册 = 匿名会话靠浏览器 Cookie：换浏览器或设备看不到之前的项目；项目不能被他人编辑（分享只读）。
- 平台不内置任何模型：没配钥匙时只能浏览示例项目；生成速度与质量取决于你接的模型。
- 修改直接覆盖当前页面，不保留历史版本（路线图）。
- 产物是单文件 HTML：数据持久化靠 `localStorage`（预览时自动存到服务端）；分享页是只读的，访客在分享页里的操作不会保存；导出 .pptx / .xlsx 放路线图。
- 服务端沙箱是 jsdom 无头 DOM（不是容器；Vercel 上没有容器），能抓脚本报错和渲染结果，不覆盖真实的布局/样式渲染。
- 没有「关掉网页继续在后台跑」：单轮生成受 Vercel 函数 300 秒上限约束，期间请留在页面。
- 不做：计费 / 积分、团队协作、企业版、移动端重操作。
