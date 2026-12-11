import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Task 15: tools/snapshot.mjs on two pages (the home page and a converted workshop page). Starts and stops its own
// Playground, so it is kept out of the default `npm test`: run `npm run test:snapshot`.
const ROOT = process.cwd();
const OUT = path.join(ROOT, 'dist', 'snapshot');

test('a snapshot of two pages opens from disk: files exist, no absolute local asset references', () => {
  execFileSync('node', ['tools/snapshot.mjs', '--only=index,spain'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, CW_PORT: process.env.CW_SNAPSHOT_PORT || '9431' } });

  const pages = JSON.parse(fs.readFileSync(path.join(OUT, 'pages.json'), 'utf8'));
  expect(pages.map((p) => p.slug).sort()).toEqual(['index', 'spain']);
  for (const p of pages) {
    expect(Object.keys(p).sort()).toEqual(['file', 'slug', 'template', 'title', 'url']);
    expect(p.title.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(OUT, p.file)), p.file).toBe(true);
  }
  expect(pages.find((p) => p.slug === 'spain').template).toBe('templates/workshop.php');

  for (const p of pages) {
    const html = fs.readFileSync(path.join(OUT, p.file), 'utf8');
    // No local-server URL in any asset position (src, href of stylesheets/preloads/icons, srcset, poster, CSS url()).
    const assetUrls = [];
    for (const m of html.matchAll(/<(?:script|img|source|video|iframe)\b[^>]*?\s(?:src|poster|srcset)\s*=\s*"([^"]*)"/gi)) assetUrls.push(m[1]);
    for (const m of html.matchAll(/<link\b[^>]*\brel="(?:stylesheet|preload|icon|apple-touch-icon|modulepreload)[^>]*>/gi)) assetUrls.push(m[0]);
    for (const m of html.matchAll(/url\(([^)]*)\)/gi)) assetUrls.push(m[1]);
    expect(assetUrls.filter((u) => /http:\/\/127\.0\.0\.1/.test(u)), `${p.slug}: absolute local asset references`).toEqual([]);
    // Every relative asset reference exists on disk.
    const rel = [];
    for (const m of html.matchAll(/(?:src|href)="(\.\.\/wp-content\/[^"?#]+)/g)) rel.push(m[1]);
    for (const m of html.matchAll(/url\((\.\.\/wp-content\/[^)"']+)\)/g)) rel.push(m[1]);
    expect(rel.length, `${p.slug} references theme assets`).toBeGreaterThan(0);
    for (const r of new Set(rel)) expect(fs.existsSync(path.join(OUT, p.slug, decodeURIComponent(r))), `${p.slug}: ${r}`).toBe(true);
    // Rendered metadata is untouched.
    expect(html).toContain('application/ld+json');
    expect(html).toMatch(/<link rel="canonical" href="http:\/\/127\.0\.0\.1:\d+\//);
  }
  expect(fs.existsSync(path.join(OUT, 'wp-content/themes/cinewright/assets/js/motion.js'))).toBe(true);
});
