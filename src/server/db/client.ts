import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import { env } from '../env';
import { ensureDatabaseReady } from './bootstrap';
import * as schema from './schema';

if (env.IS_LOCAL_DEV_DB) {
  mkdirSync(dirname(env.LOCAL_DB_PATH), { recursive: true });
}

export const libsql = createClient({
  url: env.TURSO_DATABASE_URL,
  ...(env.TURSO_AUTH_TOKEN ? { authToken: env.TURSO_AUTH_TOKEN } : {}),
});

export const db = drizzle(libsql, { schema });
export const dbReady = ensureDatabaseReady(libsql);
