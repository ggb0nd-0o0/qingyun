# 项目约定

## 项目：青云 — Atoms 风格 Demo（AI 创作工坊）
- 目标：Atoms 风格可运行 Demo：6–8h 核心闭环 + 延展能力「运行可观测」，交付免注册在线链接。产品名「青云」，副标「AI 创作工坊」；**不只做网页应用**：产物分四种——网页应用 / PPT 演示 / 文档 / 表格。视觉 = Proma 三栏壳 + 豆瓣纸感与绿色。
- 形态（已定）：单 Next.js 应用 + Neon Postgres + Vercel Hobby（函数上限 300s，SSE 可用）；生成物为单文件 HTML，放 `sandbox="allow-scripts"` iframe 预览。
- 红线：**平台不内置任何模型**（BYOK，用户自带 OpenAI 兼容 Key，可配多个模型）；Key 仅服务端调用、AES-256-GCM 加密存库，绝不进前端、日志、项目数据或 Git；示例项目为真实生成快照，访客无 Key 也能浏览；分享页只读且不触发模型调用。**临时例外（2026-12-24 起，后续会删）**：`lib/builtin.js` 存一份用 APP_SECRET 加密的「临时默认模型」钥匙（DeepSeek `deepseek-flash`），用户自己没连模型时才回落使用，连了就用用户的；明文钥匙绝不入库/前端/日志，`/api/me` 只回模型名与地址；关闭设 `QD_BUILTIN_OFF=1` 或清空 `keyEnc`（见 docs/05）。
- 安全红线：所有用户文本（起手/首句/自选「其他」/修改要求）先过 `lib/guard.js` 的 `checkUserInput`（拒绝给大白话，反诈/科普放行）；生成或修改的 HTML 一律经 `hardenHtml` 注入 CSP（`default-src 'none'`）后才入库/预览/分享，`meta.security = securitySummary(html)` 展示在验收页；旧数据由 `backfillSecurity` 在 `/api/me` 补齐；接口用 `lib/ratelimit.js` 限流；站点级安全响应头在 `next.config.mjs` 的 `headers()`；依据与边界见 `docs/04`，交付说明见 `docs/05`。
- 文案红线：界面面向所有用户，**不出现技术术语**（统一说：访问钥匙 / 服务地址 / 安全预览 / 大约多少字 / 做了几步）；英文工具名只在「开发者」视图显示。对照表见 `docs/02` 第三节。
- 不做（Demo 范围外）：云沙箱执行命令/终端、真部署/支付/OAuth、多租户 RBAC、计费积分、常驻异步任务（Vercel Hobby 无常驻进程）。
- 目录：`docs/` 设计文档（01 功能清单 / 02 原型大纲 / 03 技术方案 / 04 安全 / 05 交付说明 / 06 范围取舍）；`prototype/` 高保真静态原型（不参与构建，可跳 11 个页面/状态）；**应用代码在仓库根**：`app/api/*` 接口、`app/s/[token]` 只读分享页、`lib/` 服务端逻辑（runtime / llm / store / flow / templates / guard / ratelimit / builtin / react / sandbox / verify / quota 等）、`public/` 免构建前端（app.html + app.js + styles.css，`/` 重定向到 `/app.html`）。
- 对话前端约定：澄清题答案可以是选项下标或用户自填文字（≤60 字，用 `answerText(q,v)` 取值）；整条时间线留在 `timelineHTML`，刷新用 `qd_last_conv` 回原对话；计划可增删改（`PLAN_MAX=8`）并整份传给模型。
- 界面形态：顶栏只有 首页 / 模板；无独立「我的项目」页（项目在左栏）；首页无示例作品，只有 Hero + 模型提示 + 四种产物入口；模板独立页 22 个（网页应用 6 / PPT 6 / 文档 5 / 表格 5）；左栏 = ＋新建项目 + 项目→对话（折叠/切换/＋新对话/重命名/删除）；右栏页签 = 预览/代码/变更/验收/版本/运行记录；顶部无步骤条；新建项目不跳首页、只给输入框；右栏无产物时整块不显示，有产物后可收起；「简洁 / 开发者」视图切换。
- 详细决策见 `memory/atoms-demo.md`（工作区 memory，经 MEMORY.md 索引）。

## 常用命令
- 原型预览：直接打开 `prototype/index.html`（无依赖、无构建）
- Node 不在 PATH：先 `export PATH="/c/Users/28748/AppData/Local/Programs/nodejs:$PATH"`（node v26 / npm 11）
- 应用：`npm install`；`npm run dev`（http://localhost:3000）；`npm run build` + `npx next start -p 3111`；不配 `DATABASE_URL` 时数据存 `.data/db.json`（已 gitignore）
- 本地无真钥匙验证全流程：环境变量 `QD_TEST_LLM=mock`（假模型 + 假模型清单，仅本地用）；后台任务在 PowerShell 要用 `$env:X='v';` 语法
- 部署：GitHub → Vercel Import → 环境变量 `DATABASE_URL`（Neon）+ `APP_SECRET`；表首次访问自动建（步骤见 README）
- 复测反馈三件（2026-12-24，细节见 docs/05）：数据走 localStorage（`buildPreviewDoc` 注入 `__QD_INIT__`+shim → `PUT …/state`，表 `qd_art_state`）；点名 React 走 `lib/react.js`；`lib/verify.js` 声明式验收（探控件→模型出 steps→`runSteps` 真断言→`persistCheck` 验刷新，写 `meta.verification`，`POST …/verify` 再验一遍，acceptance 的 pass 是真结果）；`lib/quota.js` 临时钥匙配额（`qd_quota` 全局日 80 / 单 IP 时 8，`QD_BUILTIN_DAILY`、`QD_QUOTA_OFF=1`）；版本历史 `qd_versions`（成功快照 ≤10，`/versions`、`[vid]` GET+restore，右栏「版本」页签）；CI `npm test`。

<!-- proma:memory:start -->
## 记忆维护

- **个人层（常驻）**：[user_profile.md](<C:\Users\28748\.proma\memory\user_profile.md>)，跨项目共享，仅记录换个项目也成立的个人背景与稳定偏好。
- **项目护栏层（常驻）**：本文件（AGENTS.md，预算 ≤4000 非空白字符），仅保留不看就会在本项目犯错的子项目结构、常用命令与全局红线；具体模块细节、排障经过和某日状态快照一律下沉到项目 memory/。
- **专题手册层（按需）**：[MEMORY.md](<C:\Users\28748\.proma\agent-workspaces\default\memory\MEMORY.md>) 仅维护一行一条的场景路由索引（预算 ≤3500 字符，不写长篇结论摘要），详细主题按索引按需读取；过期或已合并的存量文件（含历史 project-preferences.md）通过可恢复归档移出有效入口。读取不等于核验，不编造用户事实。
<!-- proma:memory:end -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
