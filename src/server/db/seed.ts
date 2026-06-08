/**
 * @file src/server/db/seed.ts
 * 初始化脚本：将默认数据同步写入当前配置的数据库（Turso 或本地 dev DB）。
 *
 * 策略：onConflictDoUpdate — 每次运行都将此文件的最新值覆盖写入 DB。
 *   适合开发阶段反复调整默认值后重新同步。
 *
 * 运行命令：pnpm db:seed
 *
 * 注意：
 *   - blog.config.ts 使用 Vite ?raw 导入，不兼容 Node.js 运行时。
 *     此处改用 fs.readFileSync 读取同一批 .md 文件，内容完全一致。
 *   - mascots 的 label 字段与 pets.config.ts 保持一致（值为单个空格 ' '）。
 *   - 数组类型（system_tray_icons）在存入前 JSON.stringify，取用时 JSON.parse。
 */

import { sql } from 'drizzle-orm';
import { db } from './client';
import {
  BLOG_POSTS_SEED,
  DESKTOP_ICONS_SEED,
  MASCOTS_SEED,
  SITE_SETTINGS_SEED,
} from './default-data';
import { blogPosts, desktopIcons, mascots, siteSettings } from './schema';

// ── 1. 站点设置（对应 theme.config.ts）────────────────────────────────────────

// ── 写入 ──────────────────────────────────────────────────────────────────────

async function seed() {
  console.log('[seed] 开始同步初始数据到 Turso...\n');

  // site_settings
  await db
    .insert(siteSettings)
    .values(SITE_SETTINGS_SEED)
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value: sql`excluded.value` },
    });
  console.log(`[seed] ✅ site_settings   ${SITE_SETTINGS_SEED.length} 条`);

  // blog_posts — 保留原始 createdAt，不随每次 seed 覆盖
  await db
    .insert(blogPosts)
    .values(BLOG_POSTS_SEED)
    .onConflictDoUpdate({
      target: blogPosts.id,
      set: {
        title:           sql`excluded.title`,
        content:         sql`excluded.content`,
        category:        sql`excluded.category`,
        icon:            sql`excluded.icon`,
        backgroundImage: sql`excluded.background_image`,
        bgOpacity:       sql`excluded.bg_opacity`,
        order:           sql`excluded."order"`,
        // createdAt 不更新，保留首次插入时的时间戳
      },
    });
  console.log(`[seed] ✅ blog_posts      ${BLOG_POSTS_SEED.length} 条`);

  // desktop_icons
  await db
    .insert(desktopIcons)
    .values(DESKTOP_ICONS_SEED)
    .onConflictDoUpdate({
      target: desktopIcons.id,
      set: {
        label:   sql`excluded.label`,
        src:     sql`excluded.src`,
        order:   sql`excluded."order"`,
        visible: sql`excluded.visible`,
      },
    });
  console.log(`[seed] ✅ desktop_icons   ${DESKTOP_ICONS_SEED.length} 条`);

  // mascots
  await db
    .insert(mascots)
    .values(MASCOTS_SEED)
    .onConflictDoUpdate({
      target: mascots.id,
      set: {
        label:   sql`excluded.label`,
        iconSrc: sql`excluded.icon_src`,
        petSrc:  sql`excluded.pet_src`,
        size:    sql`excluded.size`,
        order:   sql`excluded."order"`,
      },
    });
  console.log(`[seed] ✅ mascots         ${MASCOTS_SEED.length} 条`);

  console.log('\n[seed] 全部完成。');
  process.exit(0);
}

seed().catch((err: unknown) => {
  console.error('[seed] 写入失败：', err);
  process.exit(1);
});
