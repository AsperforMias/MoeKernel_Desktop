import { resolve } from 'node:path';

const rawNodeEnv = process.env['NODE_ENV'];
const NODE_ENV = rawNodeEnv ?? 'development';
const isProduction = NODE_ENV === 'production';
const shouldUseLocalDevDb =
  !isProduction &&
  !process.env['TURSO_DATABASE_URL'] &&
  !process.env['TURSO_AUTH_TOKEN'];

const LOCAL_DB_PATH = resolve(process.cwd(), '.data/moekernel-dev.db');
const LOCAL_DB_URL = `file:${LOCAL_DB_PATH}`;
const DEV_DEFAULT_ADMIN_PASSWORD_HASH =
  '$2b$10$9Fp.924OdwQuR0KxGkhyF.REjAkXsYvTd1donP3dxgK9J6m3HDpIO'; // admin123
const DEV_DEFAULT_JWT_SECRET = 'dev-local-jwt-secret-please-change-in-production-123456';

const TURSO_DATABASE_URL = process.env['TURSO_DATABASE_URL']
  ?? (shouldUseLocalDevDb ? LOCAL_DB_URL : undefined);
const TURSO_AUTH_TOKEN = process.env['TURSO_AUTH_TOKEN']
  ?? (shouldUseLocalDevDb ? '' : undefined);
const ADMIN_PASSWORD = process.env['ADMIN_PASSWORD']
  ?? (shouldUseLocalDevDb ? DEV_DEFAULT_ADMIN_PASSWORD_HASH : undefined);
const JWT_SECRET = process.env['JWT_SECRET']
  ?? (shouldUseLocalDevDb ? DEV_DEFAULT_JWT_SECRET : undefined);

// ── 必需变量校验（启动时全量收集，一次性报告所有缺失项）───────────────────
const missing: string[] = [];
if (!TURSO_DATABASE_URL) missing.push('TURSO_DATABASE_URL');
if (!TURSO_AUTH_TOKEN && !shouldUseLocalDevDb) missing.push('TURSO_AUTH_TOKEN');
// ADMIN_PASSWORD 必须是 bcrypt 哈希（$2b$ 开头），不可存储明文。
// 使用 `pnpm hash-password` 脚本从当前明文密码生成哈希后更新此值。
if (!ADMIN_PASSWORD)     missing.push('ADMIN_PASSWORD');
if (!JWT_SECRET)         missing.push('JWT_SECRET');

if (missing.length > 0) {
  throw new Error(
    `[env] 缺少以下必需的环境变量，请在部署平台或 .env 文件中配置：\n` +
    missing.map(k => `  - ${k}`).join('\n'),
  );
}

if (!!process.env['TURSO_DATABASE_URL'] !== !!process.env['TURSO_AUTH_TOKEN']) {
  throw new Error('[env] TURSO_DATABASE_URL 和 TURSO_AUTH_TOKEN 必须同时提供，或在本地开发时同时留空');
}

// JWT_SECRET 过短会导致签名被暴力破解，要求至少 32 个字符
if (JWT_SECRET!.length < 32) {
  throw new Error('[env] JWT_SECRET 长度必须 ≥ 32 个字符，请使用强随机字符串');
}

// ── NODE_ENV：宽松校验 ─────────────────────────────────────────────────────
// 非 'production' 均视为开发环境，不 throw；未设置或值不规范时给出警告。
if (NODE_ENV !== 'production' && NODE_ENV !== 'development') {
  console.warn(
    `[env] NODE_ENV="${NODE_ENV}" 不是标准值（production/development），将视为开发环境处理。`,
  );
}

// ── COOKIE_DOMAIN：可选 ────────────────────────────────────────────────────
// 留空 = Cookie 绑定到当前主机（Host-only，最安全的默认值）。
// 跨子域名共享时填写 ".yoursite.com"（注意前导点）。
const COOKIE_DOMAIN = process.env['COOKIE_DOMAIN'] ?? '';

if (shouldUseLocalDevDb) {
  console.warn(
    `[env] 未检测到 Turso 配置，开发环境将使用本地数据库：${LOCAL_DB_PATH}\n` +
    '[env] 默认管理员密码：admin123（仅限本地开发）',
  );
}

export const env = {
  TURSO_DATABASE_URL: TURSO_DATABASE_URL!,
  TURSO_AUTH_TOKEN:   TURSO_AUTH_TOKEN!,
  ADMIN_PASSWORD:     ADMIN_PASSWORD!,
  JWT_SECRET:         JWT_SECRET!,
  NODE_ENV,
  COOKIE_DOMAIN,
  IS_LOCAL_DEV_DB: shouldUseLocalDevDb,
  LOCAL_DB_PATH,
} as const;
