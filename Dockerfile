# ---------- 构建阶段 ----------
FROM node:24-bookworm-slim AS build

WORKDIR /app

# 锁定与本地开发一致的 pnpm 版本（packageManager: pnpm@11.28.5）
RUN npm install -g pnpm@11.28.5 --no-fund --no-audit

# 先只拷贝依赖清单，最大化利用 Docker 构建缓存
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# ---------- 运行阶段 ----------
FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0

WORKDIR /app

# 生产服务器与浏览器共用题库和计分规则，无需安装运行时 npm 依赖。
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/server.mjs ./server.mjs
COPY --from=build /app/server ./server
COPY --from=build /app/src/data ./src/data
COPY --from=build /app/src/lib/date.ts /app/src/lib/scoring.ts ./src/lib/
COPY --from=build /app/dist ./dist
RUN mkdir -p /app/.data && chown node:node /app/.data

EXPOSE 3000

USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/healthz').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.mjs"]
