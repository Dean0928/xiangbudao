# 想不到！ XIANGBUDAO

> 你以为你很小众？来，试试。

面向大众社交传播的中文知识竞猜网页游戏。7 道题、约 3 分钟、无需登录；写下第一个蹦出来的答案，答案越冷门，分数越高。

- 官方网站：<https://xiangbudao.online>
- 首发版本：v0.1
- 技术栈：React 19、TypeScript、Vite 7、Node.js 与 SQLite。生产服务提供静态资源和答题 API。
- 北京时间午夜轮换七道题。普通版新增 21 道题，扩容至 49 道、49 天循环，相邻日期无重复。循环后仍按各自日期汇总答题数据。
- [万万想不到](https://xiangbudao.online/wanwan) 是同站的进阶模式，扩容至 35 道题、35 天循环，独立保存进度及统计成绩。
- 答案得分使用题库预设稀有度。结算页的真人散点来自当天完赛记录，分别展示总分和单题分布。

![五屏产品预览](preview/all-five.png)

> 预览物料位于 `preview/`：五张桌面端界面截图、完整长图、1080×1350 分享卡片，以及 `preview/mobile/` 下的移动端截图。

---

## 页面与路由

| 界面 | 路由 | 说明 |
| --- | --- | --- |
| 首页 | `/` | 品牌主视觉、当日挑战入口、三步玩法、续玩/查看成绩状态 |
| 答题页 | `/play` | 7 题进度、28 秒倒计时、自由中文输入、Enter/按钮提交、超时自动交卷 |
| 单题反馈页 | `/feedback` | 有效/无效反馈、0—100 分、稀有度刻度、参考答案参考与趣味文案 |
| 结算页 | `/result` | 从地面起飞的得分标记、真实玩家散点、与中位数的分差、总分和单题切换 |
| 分享卡片页 | `/share` | 不剧透答案的 4:5 分享海报、保存 PNG、系统分享/复制文案/复制链接、二维码 |
| 答案导出 | `/owner` | 按北京时间日期导出 CSV，需要服务端设置的访问密钥 |

答题流程：首页 → 答题 → 单题反馈 → 下一题 → … → 第 7 题反馈 → 交卷 → 结算 → 分享卡片。

---

## 快速开始

环境要求：Node.js ≥ 22.18（推荐 24 LTS，仓库附带 `.nvmrc`）与 pnpm 11（`packageManager: pnpm@11.28.5`）。

```bash
pnpm install
pnpm dev        # 开发：http://localhost:5173
pnpm build      # 类型检查 + 生产构建，产物在 dist/
pnpm start      # 生产模式：node server.mjs，默认 http://localhost:3000
pnpm preview    # Vite 预览构建产物：http://localhost:4173
```

生产服务器支持 `PORT`（Railway 自动注入，默认 `3000`）与 `HOST`（默认 `0.0.0.0`）环境变量；`/healthz` 返回 `{ "ok": true }` 作为健康检查。

生产构建由 `pnpm build` 生成。`preview/` 保留早期版截图和分享卡片。需要在 Vite 开发服务器上测试答题 API 时，同时启动 `pnpm start`，Vite 会把 `/api` 代理到本地 3000 端口。


---

## 已实现的产品细节

### 游戏机制
- 每日 7 题，每题 28 秒，每题仅可提交一次；未提交时时间到自动记为超时。
- 每题 0—100 分：有效答案按预设稀有度计算 `round(100 − 2.9 × 预估占比)`，保底 20 分；无效或超时 0 分；满分 700。
- 稀有度分层：万里挑一（≤1%）、小众脑回路（≤5%）、有点想法（≤12%）、正常发挥（≤20%）、全员撞车（>20%）。
- 答案识别支持：全半角与大小写归一、去空格标点、常见前缀「一种/一个/我觉得是…」、别名（如「番茄」不等于「紫番茄」）、每题专属“差一点就对了”的提示文案。
- 进度写入 `localStorage`，刷新、暂存离开后可继续；每日按北京时间切换。
- 结算图按分数映射垂直高度，横向错开同分或接近的散点。偏离值为玩家分数减样本中位数。每个浏览器当天首次完成的成绩进入分布，当前浏览器及重复挑战不进入比较样本。样本超过 200 局时，散点按分数排序后等距抽样，中位数仍按全量计算。

### 视觉与交互
- 品牌色：明黄 `#FCE553`、橙红 `#FF593D`、浅紫 `#D9D0FF`、浅绿 `#C9EDB5`、炭黑 `#202020`、米白 `#F8F7F2`。
- 展示字体为得意黑（Smiley Sans），数字与英文小标为 Space Grotesk，正文使用系统中文字体。
- 自绘「小想」问号小人 SVG，按 `curious / wow / smug / meh / sleepy` 切换表情与动作。
- 主要动效：首页票根悬浮与贴纸、字母滚动条、反馈分数数字滚动与稀有度标尺、玩家标记由地面升到对应分数、高分解锁彩带、移动端自适应布局；完整支持 `prefers-reduced-motion`。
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
    rotatingPacks.ts       三套轮换题及其标准答案
    lexicalAliases.ts      审核后的词网别名和繁体写法
  lib/
    roundSync.ts           作答补传与分布拉取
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
server.mjs                 生产服务器（SPA 回退 / gzip / 缓存 / 健康检查）
server/answers.mjs         SQLite 作答记录、真人分布、CSV 和 webhook
Dockerfile                 Railway 多阶段构建（Node 24 + pnpm 11）
.dockerignore              构建上下文裁剪
```

---

## 题库维护

首发题在 `src/data/questions.ts`，新增轮换题在 `src/data/rotatingPacks.ts`。前后端共享同一份按日期选题的逻辑。

```ts
a('紫薯', 17.6, ['紫地瓜', '紫番薯']) // 展示答案、预估想到人数占比、别名
```

- `pct` 为「预估有多少比例的玩家会想到该答案」，不是实时统计；相同答案取 `label` 与 `aliases` 中任一写法均可命中。
- `invalidNotes` 用于「差一点就对了」的吐槽，例如大熊猫、电风扇、蝙蝠等常见误区。
- 计分版本常量 `SCORE_VERSION = 'v1 · 预设稀有度'`，展示在分享海报页脚。

### 中文词网

`scripts/build-wordnet-aliases.mjs` 从固定版本的 [Chinese Open Wordnet](https://github.com/omwn/omw-data/tree/406bf83b3c507a3d1f26e88252d5d66893fd36bf/wns/cow) 提取审过的同义词，并用 OpenCC JS 1.0.5 从已知词生成繁体写法。评分只匹配题目内的标准答案和可核对的别名。显式配置优先，词网别名冲突时不自动判分。品牌、季节、颜色等具体条件仍由题库维护。

重新生成时，把固定版本的 `wn-data-cmn.tab` 和 OpenCC JS 包里的 `dist/esm/full.js` 传给脚本。产物已提交，部署时无需下载语料。

```bash
node scripts/build-wordnet-aliases.mjs /path/to/wn-data-cmn.tab /path/to/opencc-js/dist/esm/full.js
```

### 答题数据

- 浏览器逐题提交匿名作答，断线后重试。服务器共享题库重新评分，重复提交不产生重复记录。未收录答案同样保存，方便以后核对和补录。
- `GET /api/population?date=YYYY-MM-DD&version=5` 公开扩容版普通模式的分数和人数聚合数据，进阶模式使用 `version=museum-2`。旧客户端省略版本时始终读取旧版分布。原始回答仅能通过受保护的导出接口和站主配置的 webhook 读取。
- `/owner` 支持按北京时间日期下载 CSV，包含问题 ID、原始答复、命中词、分数、是否超时、写入时间、题库版本和新版实体 ID。后台也可按模式导出待审核词条。既有旧版浏览器记录保留本地成绩。
- 轮换版从 2026-12-17 开始。旧版在途存档和补传仍可完成原题；按题库版本划分统计样本。扩容从北京时间 2026-12-18 开始（普通版 5，进阶版 museum-2）。版本 2、3、4、museum-1 仍按原题表保存或查看；扩展排期需保留已发布日期的映射。

---

## 知识库审核

前后端使用同一份按题目限定的标准答案。新版把经审核的不同写法映射到同一个实体 ID。同一叫法跨实体时请玩家补充语义。`src/data/knowledgeAliases.ts` 记录映射与来源，进阶题题干和参考资料在 `src/data/museumPacks.ts`。

- `collect` 根据 Wikidata ID 与中文维基百科条目获取名称、别名、重定向与分类。可传入本地 CC-CEDICT 与 SUBTLEX-CH 文件，查看词义和字幕语料词频。词频供编辑参考。
- `review` 读取站主后台的「待审核答案」CSV。人按题核实后，可将候选补到知识库并启用新判题版本。
- `llm` 生成待审题目和候选答案。该命令需要 `OPENAI_API_KEY` 与 `XIANGBUDAO_LLM_MODEL`，输入为编辑指定的主题或题干。

```bash
python3 scripts/knowledge-workbench.py collect scripts/knowledge-seeds.json --cedict cedict.txt.gz --subtlex subtlexchwf.zip > candidates.json
python3 scripts/knowledge-workbench.py review xiangbudao-review-2026-12-17.csv
python3 scripts/knowledge-workbench.py llm --topic 科学史
```

来源：[Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing)、[中文维基百科](https://zh.wikipedia.org/)、[CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)、[SUBTLEX-CH](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch)。CC-CEDICT 由社区维护，采用 CC BY-SA 4.0。词频出处为 Cai & Brysbaert (2010), *Chinese Word and Character Frequencies Based on Film Subtitles*, DOI `10.1371/journal.pone.0010729`。

---

## 站主扩题

在 Railway 服务的 Variables 设置 `DEEPSEEK_API_KEY`。服务端通过 [DeepSeek Chat Completions](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion/) 调用 `deepseek-flash`，可用 `XIANGBUDAO_DEEPSEEK_MODEL` 覆盖。

在 `/owner` 选择 **Authorised access** 并输入站主密钥。「生成草稿」会保留候选及参考答案，题材可留空。「万万想不到」单独生成时每批最多 7 道，普通版或同时生成两个模式时每个模式最多 3 道。

人工勾选并点击「发布所选」后，选中的题立即进入当天的新开局。每局仍为七题。发布会保存一份题组，以便进行中的关卡继续使用原题和原成绩组。新版进阶题库 `museum-3` 包含 70 道常识题，旧版题组仍可完成和补传。只有生成草稿会调用 DeepSeek API。

---

## 部署到 Railway（推荐）

`Dockerfile` 使用 Node 24。Railway 命中根目录 Dockerfile 后负责构建和启动服务，`/healthz` 的 `answerStorage` 字段可以确认作答存储是否启用。

| 配置 | 作用 |
| --- | --- |
| 持久卷挂载到 `/data` | SQLite 保存于 Railway 注入的 `RAILWAY_VOLUME_MOUNT_PATH`。Railway 上缺少卷时，答题仍可继续，服务端会等存储可用。 |
| `RAILWAY_RUN_UID=0` | Railway 卷默认由 root 挂载，当前镜像以非 root 用户启动。按 [Railway 的卷权限说明](https://docs.railway.com/volumes#permissions) 设置此变量以允许写入。 |
| `ADMIN_ANSWERS_TOKEN` | 后台访问密钥，用于授权导出和扩题。 |
| `DEEPSEEK_API_KEY` | 站主扩题所用的服务端 DeepSeek API 密钥。 |
| `ANSWER_WEBHOOK_URL` | 可选的站主 HTTPS 接收地址。配置后，服务会逐批推送已收集的答复，失败自动重试。 |
| `ANSWER_WEBHOOK_TOKEN` | 可选的 webhook Bearer 密钥。由接收端校验。 |

Webhook 请求体为 `{"answers":[{"id","date","question","answer","accepted_as","score","timed_out","received_at","bank_version"}]}`，返回 HTTP 2xx 即确认。接收端可用每条记录的 `id` 去重。webhook 开启后也会发送尚未投递的历史作答。

本地默认把 SQLite 写入被 Git 忽略的 `.data/answers.sqlite`。可用 `XIANGBUDAO_DB_PATH` 覆盖路径。Railway 持久卷使用单副本。

### 方式 A：GitHub 自动部署（推荐）

1. 把本项目推送到 GitHub。如果仓库是整个工作区，请只把 `xiangbudao/` 作为仓库根目录，或在 Railway 服务设置的 **Root Directory** 填 `xiangbudao`。
2. Railway 控制台 → **New Project** → **Deploy from GitHub repo** → 选择仓库。已有服务可沿用连接到的部署分支。按上表挂载卷并设置变量。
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
- 静态托管只提供浏览器内的游戏。答题收集、真实分布、CSV 和 webhook 需要运行 Node 服务。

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
- 运行时依赖：React、React Router、qrcode、html-to-image。构建工具：Vite、TypeScript。生产服务使用 Node.js 的内置 HTTP 和 SQLite 模块。
- **Chinese Open Wordnet** — Francis Bond、Shan Wang。[许可](public/third-party/chinese-open-wordnet-LICENSE.txt)。

---

**玩法做减法，题库做加法，分享做乘法。**

让普通人能够轻松参与，让有趣的答案获得应有的奖励，让每一个真正与众不同的瞬间都值得被分享。
