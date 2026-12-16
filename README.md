# 想不到！ XIANGBUDAO

> 你以为你很小众？来，试试。

面向大众社交传播的中文知识竞猜网页游戏首发前端。7 道题、约 3 分钟、无需登录；写下第一个蹦出来的答案，答案越冷门，分数越高。

- 官方网站：<https://xiangbudao.online>
- 首发版本：v0.1
- 技术栈：React 19 + TypeScript + Vite 7 + 原生 CSS；生产环境使用零依赖 Node 静态服务器，内置 Dockerfile，可直接部署 Railway
- 本题库与稀有度为**预设估算**（演示数据），页面内已明确标注；接入真实答题统计后按同一数据结构替换即可。

![五屏产品预览](preview/all-five.png)

> 预览物料位于 `preview/`：五张桌面端界面截图、完整长图、1080×1350 分享卡片，以及 `preview/mobile/` 下的移动端截图。

---

## 五个界面与路由

| 界面 | 路由 | 说明 |
| --- | --- | --- |
| 首页 | `/` | 品牌主视觉、当日挑战入口、三步玩法、续玩/查看成绩状态 |
| 答题页 | `/play` | 7 题进度、28 秒倒计时、自由中文输入、Enter/按钮提交、超时自动交卷 |
| 单题反馈页 | `/feedback` | 有效/无效反馈、0—100 分、稀有度刻度、参考答案参考与趣味文案 |
| 结算页 | `/result` | 总分 700、今日人格、最冷答案、逐题脑回路清单、分享入口 |
| 分享卡片页 | `/share` | 不剧透答案的 4:5 分享海报、保存 PNG、系统分享/复制文案/复制链接、二维码 |

答题流程：首页 → 答题 → 单题反馈 → 下一题 → … → 第 7 题反馈 → 交卷 → 结算 → 分享卡片。

---

## 快速开始

环境要求：Node.js ≥ 22.13（推荐 24 LTS，仓库附带 `.nvmrc`）与 pnpm 11（`packageManager: pnpm@11.28.5`）。

```bash
pnpm install
pnpm dev        # 开发：http://localhost:5173
pnpm build      # 类型检查 + 生产构建，产物在 dist/
pnpm start      # 生产模式：node server.mjs，默认 http://localhost:3000
pnpm preview    # Vite 预览构建产物：http://localhost:4173
```

生产服务器支持 `PORT`（Railway 自动注入，默认 `3000`）与 `HOST`（默认 `0.0.0.0`）环境变量；`/healthz` 返回 `{ "ok": true }` 作为健康检查。

仓库内已随附最新生产构建 `dist/`；`preview/` 为验收截图与分享卡片物料。


---

## 已实现的产品细节

### 游戏机制
- 每日 7 题，每题 28 秒，每题仅可提交一次；未提交时时间到自动记为超时。
- 每题 0—100 分：有效答案按预设稀有度计算 `round(100 − 2.9 × 预估占比)`，保底 20 分；无效或超时 0 分；满分 700。
- 稀有度分层：万里挑一（≤1%）、小众脑回路（≤5%）、有点想法（≤12%）、正常发挥（≤20%）、全员撞车（>20%）。
- 答案识别支持：全半角与大小写归一、去空格标点、常见前缀「一种/一个/我觉得是…」、别名（如「番茄」不等于「紫番茄」）、每题专属“差一点就对了”的提示文案。
- 进度写入 `localStorage`，刷新、暂存离开后可继续；每日按北京时间切换。
- 不虚构排名与实时百分比；反馈页、结算页、分享卡片均标注「预设稀有度估算」。

### 视觉与交互
- 品牌色：明黄 `#FCE553`、橙红 `#FF593D`、浅紫 `#D9D0FF`、浅绿 `#C9EDB5`、炭黑 `#202020`、米白 `#F8F7F2`。
- 展示字体为得意黑（Smiley Sans），数字与英文小标为 Space Grotesk，正文使用系统中文字体。
- 自绘「小想」问号小人 SVG，按 `curious / wow / smug / meh / sleepy` 切换表情与动作。
- 主要动效：首页票根悬浮与贴纸、字母滚动条、反馈分数数字滚动与稀有度标尺、结算逐题入场、高分解锁彩带、移动端自适应布局；完整支持 `prefers-reduced-motion`。
- 键盘可用：Enter 提交（处理中文输入法合成状态）、可见焦点样式、语义化标签与 `aria-live` 提示。

### 分享卡片
- 海报设计稿固定 400×500 逻辑像素，按 2.7 倍导出 **1080×1350 PNG**（4:5，适配朋友圈、小红书）。
- 卡片只包含：品牌、日期、分数、今日人格、最冷占比、核心统计、7 题得分柱状图、二维码与引导语；**不包含任何具体答案**。
- 二维码指向 `https://xiangbudao.online`，使用本地 `qrcode` 生成，不依赖外部图片服务。
- 保存图片由 `html-to-image` 在浏览器本地完成；系统分享在支持的设备上调用 `navigator.share`，否则自动降级为复制文案。
- 已通过实际点击验证：导出图片尺寸为 1080×1350，中文字体与二维码均正确嵌入。

---

## 目录结构

```text
src/
  main.tsx                 应用入口与样式装载
  App.tsx                  路由与滚动复位
  data/
    questions.ts           首发 7 题、答案别名、预设占比、纠错提示
  lib/
    scoring.ts             归一化、答案评估、分层、人格、汇总
    date.ts                北京时间日期与时长格式
  state/
    GameContext.tsx        游戏状态机 + localStorage 持久化
  components/
    Brand.tsx  Mascot.tsx  Icons.tsx  TopBar.tsx
    ProgressRail.tsx  CountUp.tsx  Confetti.tsx
  pages/
    HomePage.tsx  PlayPage.tsx  FeedbackPage.tsx
    ResultPage.tsx  SharePage.tsx
  styles/
    base.css  home.css  play.css  feedback.css  result.css  share.css
  assets/fonts/            本地打包字体
public/
  favicon.svg  apple-touch-icon.png  icon-192.png  icon-512.png
  og-cover.png  site.webmanifest  _redirects
server.mjs                 零依赖生产静态服务器（SPA 回退 / gzip / 缓存 / 健康检查）
Dockerfile                 Railway 多阶段构建（Node 24 + pnpm 11）
.dockerignore              构建上下文裁剪
```

---

## 题库维护

所有题目都在 `src/data/questions.ts`：

```ts
a('紫薯', 17.6, ['紫地瓜', '紫番薯']) // 展示答案、预估想到人数占比、别名
```

- `pct` 为「预估有多少比例的玩家会想到该答案」，不是实时统计；相同答案取 `label` 与 `aliases` 中任一写法均可命中。
- `invalidNotes` 用于「差一点就对了」的吐槽，例如大熊猫、电风扇、蝙蝠等常见误区。
- 计分版本常量 `SCORE_VERSION = 'v1 · 预设稀有度'`，展示在结算页与海报页脚。

### 接入后端时建议的数据契约

```ts
// 每日题目接口
GET /api/daily?date=YYYY-MM-DD
{
  "dayKey": "2026-12-16",
  "scoreVersion": "v1",
  "questions": [{ "id", "index", "category", "prompt", "helper", "placeholder", "timeLimit" }]
}

// 提交答案接口
POST /api/answer
{ "dayKey": "2026-12-16", "questionId": "purple-food", "answer": "紫薯" }
→ { "valid": true, "matchedLabel": "紫薯", "pct": 17.6, "score": 49, "tier": "common", "source": "estimated" }
```

前端 `Evaluation` 结构已经兼容以上字段；把 `evaluateAnswer` 替换为接口调用即可，界面无需改动。接入真实统计后，把 `source` 从 `estimated` 切换为 `live`，并同步调整页面脚注。

---

## 部署到 Railway（推荐）

项目已经按 Railway 的容器部署方式准备好，不需要数据库、不需要额外常驻进程：

- **`Dockerfile`**：多阶段构建。构建阶段安装 `pnpm@11.28.5`、执行 `pnpm install --frozen-lockfile` 与 `pnpm build`；运行阶段只保留 `dist/`、`server.mjs` 与 `package.json`，以非 root 用户 `node` 启动。
- **`server.mjs`**：零依赖 Node 静态服务器，绑定 `0.0.0.0:$PORT`；提供 SPA 回退（`/play`、`/feedback`、`/result`、`/share` 刷新均不 404）、gzip、ETag、长缓存与 `/healthz`。
- **无需手动配置环境变量**：Railway 会自动注入 `PORT`。如需覆盖监听地址，可添加 `HOST`（默认 `0.0.0.0`）。
- 不依赖已弃用的 `railway.toml` / `railway.json`：Railway 检测到仓库根目录的 `Dockerfile` 会直接用它构建；健康检查路径在服务面板设置即可。

### 方式 A：GitHub 自动部署（推荐）

1. 把本项目推送到 GitHub。如果仓库是整个工作区，请只把 `xiangbudao/` 作为仓库根目录，或在 Railway 服务设置的 **Root Directory** 填 `xiangbudao`。
2. Railway 控制台 → **New Project** → **Deploy from GitHub repo** → 选择仓库。Railway 会识别 `Dockerfile` 开始构建，无需填写 Build Command / Start Command。
3. 在服务 **Settings → Deploy → Healthcheck Path** 填 `/healthz`（推荐），超时保持默认即可。
4. 在 **Settings → Networking → Public Networking → Generate Domain** 生成临时 `*.up.railway.app` 域名，打开首页、完成一局并测试保存分享卡片。
5. 后续每次 `git push` 到部署分支，Railway 会自动重新构建并上线。

### 方式 B：Railway CLI 直接发布

```bash
# 首次使用安装并登录
npm i -g @railway/cli
railway login

# 在 xiangbudao 项目根目录执行
railway init          # 已有项目则改用：railway link
railway up            # 上传当前目录并构建部署
railway domain        # 生成 *.up.railway.app 临时域名（可选）
railway logs          # 查看部署 / 运行日志
```

如果构建失败，优先看 `railway logs --build`；Docker 构建阶段出现网络/镜像拉取错误时，重新部署一次即可。

### 绑定自定义域名 xiangbudao.online

1. 服务 **Settings → Networking → Custom Domain** 输入 `xiangbudao.online`。
2. Railway 会给出 **CNAME 目标**（通常是 `*.up.railway.app`）和一条 **TXT 域名归属验证记录**。两条记录都必须添加到域名 DNS 服务商处；缺少 TXT 记录时，即使 CNAME 已生效，访问自定义域名仍会返回 404。
3. 如果面板要求选择 **Target Port**，选择应用实际监听的端口：以部署日志中的 `[xiangbudao] listening on http://0.0.0.0:<端口>` 为准（Railway 注入 `PORT` 时使用注入值；本地或未覆盖时默认 `3000`）。
4. 根域名（apex）的 DNS 服务商需要支持 **CNAME Flattening / ALIAS / ANAME**：Cloudflare、DNSimple、Namecheap、bunny.net 等可直接添加 `@` 的 CNAME/ALIAS。服务商不支持时，推荐把域名 NS 迁移到 Cloudflare 后再加 CNAME；或先把站点挂在 `www.xiangbudao.online`，再将根域名 301 跳转到 `www`。
5. 如果使用 Cloudflare 代理（橙色小黄云），按 Railway 文档将 SSL/TLS 模式设为 **Full**，不要使用 Full (strict)；未使用代理时 Railway 会自动签发并续期 Let's Encrypt 证书。
6. 等 Railway 面板出现绿色验证通过、DNS 生效后，用无痕窗口访问 `https://xiangbudao.online`、`https://xiangbudao.online/play` 验证 HTTPS 与 SPA 回退。

> 域名生效后，请同步更新公众号/社交平台里的分享地址；页面内二维码与 `canonical` 已固定指向 `https://xiangbudao.online`，无需改动代码。
>
> 参考：[Railway 自定义域名文档](https://docs.railway.com/networking/domains/working-with-domains)、[Railway CLI 文档](https://docs.railway.com/cli)、[Railway 构建文档](https://docs.railway.com/builds)。

### 本地验证生产镜像的行为

```bash
pnpm build
PORT=3000 pnpm start
curl -i http://127.0.0.1:3000/healthz
curl -i http://127.0.0.1:3000/play
curl -I http://127.0.0.1:3000/assets/$(ls dist/assets | grep '\.css$' | head -1)
```

### 其他托管方式（备用）

- **Vercel**：导入仓库，Build Command `pnpm build`，Output Directory `dist`；项目已附 `vercel.json`。
- **Netlify 等**：发布目录 `dist`，`public/_redirects` 已包含 `/* /index.html 200`。
- **自有 Nginx**：把 `dist/` 作为静态目录并配置 `try_files $uri $uri/ /index.html;`。
- 以上静态托管方式与 Railway 的 Node 服务器互不冲突，按实际使用的平台选择即可。

---

## 验收记录

- `tsc --noEmit` 与 `vite build` 通过（Vite 7.3.8）。
- 桌面端 1440×900：首页 → 答题 → 单题反馈 ×7 → 结算 → 分享卡片全流程通过，无运行时报错；逐题刷新、反馈页刷新状态保持。
- 移动端 390×844：全流程通过，无横向溢出。
- 边界验证：28 秒超时自动提交且只记账一次；别名/空格/标点/前缀归一；常见误区提示；全错 0 分成绩与兜底分享海报；重新挑战重置进度；未开局访问深层路由自动回首页；剪贴板复制文案/链接成功。
- 导出图片尺寸：1080×1350（桌面端与移动端一致）。
- 320 / 360 / 390 / 1440 宽度下首页无横向滚动；移动端票面贴纸、倒计时、输入区与反馈卡片已逐项校对。
- Railway 生产形态：`server.mjs` 实测通过（`/healthz` 200、深层路由 200、`.css`/`.js`/`.woff2` 正确 MIME 与 gzip/immutable 缓存、缺失资源 404、非 GET/HEAD 405、目录穿越与隐藏文件拦截、ETag 304）；`pnpm install --frozen-lockfile` 在空目录验证通过；Dockerfile 多阶段构建与 Linux 依赖（`@rollup/rollup-linux-x64-gnu`、`@esbuild/linux-x64`）已在锁文件中确认。

---

## 字体与第三方库许可

- **得意黑 Smiley Sans** — Atelier Anchor，SIL Open Font License 1.1；通过 `@fontsource/smiley-sans` 获取 woff2 子集。
- **Space Grotesk** — Florian Karsten，SIL Open Font License 1.1；通过 `@fontsource-variable/space-grotesk` 获取 woff2。
- 运行时依赖：React、React Router、qrcode、html-to-image。构建工具：Vite、TypeScript。生产静态服务器仅使用 Node.js 内置模块。

---

**玩法做减法，题库做加法，分享做乘法。**

让普通人能够轻松参与，让有趣的答案获得应有的奖励，让每一个真正与众不同的瞬间都值得被分享。
