#!/usr/bin/env node
/**
 * 想不到！生产静态服务器
 * - 为 dist/ 提供静态资源与 SPA 回退
 * - 监听 Railway 注入的 PORT（默认 3000），绑定 0.0.0.0
 * - 内置 gzip、缓存头、ETag 与 /healthz 健康检查
 * 仅使用 Node.js 内置模块，生产镜像无需安装 node_modules。
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createAnswerApi } from './server/answers.mjs';

const DIST_DIR = resolve(fileURLToPath(new URL('./dist', import.meta.url)));
const RAW_PORT = process.env.PORT ?? '3000';
const PORT = Number.parseInt(RAW_PORT, 10);
const HOST = process.env.HOST || '0.0.0.0';

if (!existsSync(resolve(DIST_DIR, 'index.html'))) {
  console.error(`[xiangbudao] dist/index.html not found in ${DIST_DIR}. Run "pnpm build" first.`);
  process.exit(1);
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error(`[xiangbudao] Invalid PORT "${RAW_PORT}".`);
  process.exit(1);
}

const answerApi = createAnswerApi();

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
]);

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt', '.xml', '.map']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/** @type {Map<string, { body: Buffer, gzip: Buffer | null, type: string, etag: string }>} */
const assetCache = new Map();

function loadAsset(relativePath) {
  if (assetCache.has(relativePath)) return assetCache.get(relativePath);

  const absolutePath = resolve(DIST_DIR, relativePath);
  if (absolutePath !== DIST_DIR && !absolutePath.startsWith(DIST_DIR + sep)) {
    return null;
  }

  let stats;
  try {
    stats = statSync(absolutePath);
  } catch {
    return null;
  }
  if (!stats.isFile()) {
    return null;
  }

  const extension = extname(absolutePath).toLowerCase();
  const body = readFileSync(absolutePath);
  const entry = {
    body,
    gzip: COMPRESSIBLE.has(extension) ? gzipSync(body, { level: 9 }) : null,
    type: MIME_TYPES.get(extension) ?? 'application/octet-stream',
    etag: `W/"${stats.size.toString(16)}-${Math.trunc(stats.mtimeMs).toString(16)}"`,
  };
  assetCache.set(relativePath, entry);
  return entry;
}

function cacheControlFor(relativePath, isFallback) {
  if (isFallback || relativePath === 'index.html') return 'no-cache';
  if (relativePath.startsWith('assets/')) return 'public, max-age=31536000, immutable';
  if (/\.(png|jpe?g|webp|svg|ico)$/i.test(relativePath)) return 'public, max-age=604800';
  return 'public, max-age=3600';
}

function sendText(res, status, text, extraHeaders = {}) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendEntry(req, res, entry, cacheControl) {
  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': entry.type,
    'Cache-Control': cacheControl,
    ETag: entry.etag,
  };

  if (entry.gzip) headers.Vary = 'Accept-Encoding';

  const ifNoneMatch = req.headers['if-none-match'];
  if (ifNoneMatch && ifNoneMatch.split(',').some((tag) => tag.trim() === entry.etag)) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  const encodings = String(req.headers['accept-encoding'] ?? '').toLowerCase().split(',');
  const gzip = encodings.find((item) => item.trim().split(';')[0].trim() === 'gzip');
  const acceptsGzip = Boolean(entry.gzip && gzip && !/;\s*q\s*=\s*0(?:\.0*)?\s*$/u.test(gzip));
  const body = acceptsGzip ? entry.gzip : entry.body;
  if (acceptsGzip) headers['Content-Encoding'] = 'gzip';
  headers['Content-Length'] = body.length;

  res.writeHead(200, headers);
  if (req.method === 'HEAD') res.end();
  else res.end(body);
}

const server = createServer((req, res) => {
  try {
    const method = req.method ?? 'GET';
    let url;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      sendText(res, 400, 'Bad Request');
      return;
    }

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      void answerApi.handle(req, res, url);
      return;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      sendText(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
      return;
    }

    if (url.pathname === '/healthz') {
      const payload = JSON.stringify({
        ok: true, service: 'xiangbudao', answerStorage: answerApi.storageAvailable, uptime: Math.round(process.uptime()),
      });
      const body = Buffer.from(payload, 'utf8');
      const headers = {
        ...SECURITY_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
      };
      res.writeHead(200, headers);
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      sendText(res, 400, 'Bad Request');
      return;
    }

    if (pathname.includes('\0') || pathname.split('/').some((part) => part === '..')) {
      sendText(res, 404, 'Not Found');
      return;
    }

    let relativePath = pathname.replace(/^\/+/, '');
    if (relativePath === '') relativePath = 'index.html';

    const isPrivate = relativePath.split('/').some((part) => part.startsWith('.')) || relativePath === '_redirects';
    if (isPrivate) {
      sendText(res, 404, 'Not Found');
      return;
    }

    let entry = loadAsset(relativePath);
    let isFallback = false;

    if (!entry) {
      const lastSegment = relativePath.split('/').pop() ?? '';
      const looksLikeFile = relativePath.startsWith('assets/') || lastSegment.includes('.');
      if (looksLikeFile) {
        sendText(res, 404, 'Not Found');
        return;
      }
      entry = loadAsset('index.html');
      isFallback = true;
      if (!entry) {
        sendText(res, 500, 'index.html is missing');
        return;
      }
    }

    sendEntry(req, res, entry, cacheControlFor(relativePath, isFallback));
  } catch (error) {
    console.error('[xiangbudao] request failed:', error);
    if (!res.headersSent) sendText(res, 500, 'Internal Server Error');
    else res.end();
  }
});

server.on('error', (error) => {
  console.error('[xiangbudao] server error:', error);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`[xiangbudao] listening on http://${HOST}:${PORT}`);
  // 预热首页与核心入口文件，避免首次请求时的磁盘读取与压缩延迟。
  loadAsset('index.html');
  for (const file of ['favicon.svg', 'site.webmanifest', 'og-cover.png']) {
    loadAsset(file);
  }
});

function shutdown(signal) {
  console.log(`[xiangbudao] received ${signal}, shutting down...`);
  answerApi.stop();
  server.close((error) => {
    process.exit(error ? 1 : 0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
