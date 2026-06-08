import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { sql } from 'drizzle-orm';
import { env } from '../env';
import {
  BLOG_POSTS_SEED,
  DESKTOP_ICONS_SEED,
  MASCOTS_SEED,
  SITE_SETTINGS_SEED,
} from './default-data';
import { blogPosts, desktopIcons, mascots, siteSettings } from './schema';

const createTableStatements = [
  `CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS blog_posts (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL,
    icon TEXT NOT NULL,
    background_image TEXT NOT NULL DEFAULT '',
    bg_opacity REAL NOT NULL DEFAULT 1,
    "order" INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS desktop_icons (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL,
    src TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS mascots (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    icon_src TEXT NOT NULL,
    pet_src TEXT NOT NULL,
    size INTEGER NOT NULL DEFAULT 80,
    "order" INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    ip_hash TEXT NOT NULL,
    is_pinned INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS media_tracks (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    artist TEXT NOT NULL DEFAULT '',
    src TEXT NOT NULL DEFAULT '',
    bvid TEXT,
    cover TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'audio',
    "order" INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS portfolio_items (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    tech_stack TEXT NOT NULL DEFAULT '',
    link TEXT,
    image_url TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    icon_src TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    bg_url TEXT NOT NULL DEFAULT '',
    bg_opacity REAL NOT NULL DEFAULT 0.12,
    "order" INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1
  )`,
];

async function seedDefaults(client: Client) {
  const localDb = drizzle(client);

  const settingsRows =
    await localDb.select({ count: sql<number>`count(*)` }).from(siteSettings);
  const settingsCount = settingsRows[0]?.count ?? 0;
  if (settingsCount === 0) {
    await localDb
      .insert(siteSettings)
      .values(SITE_SETTINGS_SEED)
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: sql`excluded.value` },
      });
  }

  const blogRows =
    await localDb.select({ count: sql<number>`count(*)` }).from(blogPosts);
  const blogCount = blogRows[0]?.count ?? 0;
  if (blogCount === 0) {
    await localDb
      .insert(blogPosts)
      .values(BLOG_POSTS_SEED)
      .onConflictDoUpdate({
        target: blogPosts.id,
        set: {
          title: sql`excluded.title`,
          content: sql`excluded.content`,
          category: sql`excluded.category`,
          icon: sql`excluded.icon`,
          backgroundImage: sql`excluded.background_image`,
          bgOpacity: sql`excluded.bg_opacity`,
          order: sql`excluded."order"`,
        },
      });
  }

  const iconRows =
    await localDb.select({ count: sql<number>`count(*)` }).from(desktopIcons);
  const iconCount = iconRows[0]?.count ?? 0;
  if (iconCount === 0) {
    await localDb
      .insert(desktopIcons)
      .values(DESKTOP_ICONS_SEED)
      .onConflictDoUpdate({
        target: desktopIcons.id,
        set: {
          label: sql`excluded.label`,
          src: sql`excluded.src`,
          order: sql`excluded."order"`,
          visible: sql`excluded.visible`,
        },
      });
  }

  const mascotRows =
    await localDb.select({ count: sql<number>`count(*)` }).from(mascots);
  const mascotCount = mascotRows[0]?.count ?? 0;
  if (mascotCount === 0) {
    await localDb
      .insert(mascots)
      .values(MASCOTS_SEED)
      .onConflictDoUpdate({
        target: mascots.id,
        set: {
          label: sql`excluded.label`,
          iconSrc: sql`excluded.icon_src`,
          petSrc: sql`excluded.pet_src`,
          size: sql`excluded.size`,
          order: sql`excluded."order"`,
        },
      });
  }
}

export async function ensureDatabaseReady(client: Client) {
  if (!env.IS_LOCAL_DEV_DB) return;

  await mkdir(dirname(env.LOCAL_DB_PATH), { recursive: true });
  await client.batch(createTableStatements, 'write');
  await seedDefaults(client);
}
