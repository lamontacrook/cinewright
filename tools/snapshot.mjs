#!/usr/bin/env node
// Static snapshot of every audited page, for the Lighthouse and design-detector gates.
//
//   npm run snapshot                 starts its own Playground (npm run wp:serve), snapshots, stops it by process id
//   CW_SNAPSHOT_USE_RUNNING=1 npm run snapshot   uses a server already running on CW_PORT (default 9400); it is not stopped
//   node tools/snapshot.mjs --only=index,spain   only these slugs (used by the test)
//
// Writes dist/snapshot/<slug>/index.html for every page in tests/wp/audit-pages.mjs (the home page is
// dist/snapshot/index/index.html), copies the theme assets and uploads the pages reference to
// dist/snapshot/wp-content/..., rewrites those URLs and the links between snapshotted pages to relative paths, and writes
// dist/snapshot/pages.json: [{ slug, url, file, title, template }].
// Nothing else is removed or changed: the JSON-LD, meta tags, canonical and Open Graph URLs stay as rendered.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { request as pwRequest } from 'playwright';
import { auditPages, setReal } from '../tests/wp/audit-pages.mjs';
import { buildStandIns } from './standins.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist', 'snapshot');
const PORT = Number(process.env.CW_PORT || 9400);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);

/** Starts the Playground server and resolves with the child (its pid is what stops it). */
function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn('npm', ['run', 'wp:serve'], { cwd: ROOT, env: { ...process.env, CW_PORT: String(PORT) }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => { stopServer(child); reject(new Error('Playground did not start in 240s')); }, 240_000);
    const onData = (buf) => {
      if (/WordPress is running on/.test(buf.toString())) { clearTimeout(timer); resolve(child); }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', (code) => { clearTimeout(timer); reject(new Error(`server exited early (${code})`)); });
  });
}

/** Stops the server by process id: the whole group, since npm starts a child. */
function stopServer(child) {
  if (!child || !child.pid) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { /* already gone */ }
}

const ATTR = (tag, name) => new RegExp(`(\\s${name}\\s*=\\s*)(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag);

/** Rewrites one attribute value of a tag string with fn(value) -> new value. */
function mapAttr(tag, name, fn) {
  const m = ATTR(tag, name);
  if (!m) return tag;
  const value = m[2] !== undefined ? m[2] : m[3];
  const next = fn(value);
  return next === value ? tag : tag.replace(m[0], `${m[1]}"${next.replace(/"/g, '&quot;')}"`);
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&#038;/g, '&');

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const useRunning = !!process.env.CW_SNAPSHOT_USE_RUNNING;
  const server = useRunning ? null : await startServer();
  let ctx;
  try {
    ctx = await pwRequest.newContext({ baseURL: ORIGIN, timeout: 120_000 });
    // Real files for the Media Library first (the importer maps image blocks to attachments by URL), then the real content.
    const standIns = buildStandIns();
    await ctx.get('/?cw_test_real=off');
    let n = 0;
    for (const img of [...standIns.images, ...(standIns.video ? [standIns.video] : [])]) {
      const q = new URLSearchParams({ cw_test_sideload: '1', name: img.rel });
      if (img.role) q.set('role', img.role);
      if (img.plain) q.set('plain', '1');
      const res = await ctx.post(`/?${q}`, { data: fs.readFileSync(img.file), headers: { 'content-type': 'application/octet-stream' }, timeout: 180_000 });
      const json = await res.json();
      if (!json.ok) throw new Error(`sideload ${img.rel}: ${JSON.stringify(json)}`);
      n++;
    }
    console.log(`snapshot: ${n} stand-in files sideloaded (photos cut from captured screenshots, logo video from the captured logo)`);
    await setReal(ctx, true);
    await ctx.get('/?cw_test_contact=reset');

    let pages = auditPages();
    if (only.length) pages = pages.filter((p) => only.includes(p.slug));
    if (!pages.length) throw new Error('no pages selected');

    // Pass 1: fetch every page's HTML.
    const fetched = [];
    for (const p of pages) {
      const url = p.resolve ? await p.resolve(ctx) : p.url;
      const res = await ctx.get(url);
      fetched.push({ ...p, url, status: res.status(), html: await res.text() });
    }
    // Links between snapshotted pages: pathname (pages without a query string) -> slug.
    const bySlugPath = new Map();
    for (const f of fetched) if (!f.url.includes('?')) bySlugPath.set(new URL(f.url, ORIGIN).pathname, f.slug);

    const assets = new Set(); // pathnames under the origin
    const rel = '../'; // every page is at <slug>/index.html, one level below the snapshot root
    const toAsset = (value) => {
      const v = decode(value.trim());
      if (!v.startsWith(ORIGIN + '/')) return null;
      const u = new URL(v);
      assets.add(u.pathname);
      return rel + u.pathname.slice(1);
    };
    const srcset = (value) => value.split(',').map((part) => {
      const [u, ...d] = part.trim().split(/\s+/);
      const r = toAsset(u);
      return [r || u, ...d].join(' ');
    }).join(', ');

    const pagesJson = [];
    for (const f of fetched) {
      let html = f.html;
      html = html.replace(/<(link|a|script|img|source|video|audio|iframe)\b[^>]*>/gi, (tag, name) => {
        name = name.toLowerCase();
        if (name === 'link') {
          const relM = ATTR(tag, 'rel') || [];
          const relAttr = relM[2] ?? relM[3] ?? '';
          if (!/\b(stylesheet|preload|modulepreload|icon|apple-touch-icon)\b/i.test(relAttr)) return tag;
          return mapAttr(tag, 'href', (v) => toAsset(v) || v);
        }
        if (name === 'a') {
          return mapAttr(tag, 'href', (v) => {
            const d = decode(v);
            if (!d.startsWith(ORIGIN + '/') && d !== ORIGIN) return v;
            const u = new URL(d);
            if (u.pathname.startsWith('/wp-content/')) return toAsset(v) || v;
            const slug = bySlugPath.get(u.pathname);
            return slug && !u.search ? `${rel}${slug}/index.html${u.hash}` : v;
          });
        }
        let out = tag;
        for (const attr of ['src', 'poster']) out = mapAttr(out, attr, (v) => toAsset(v) || v);
        out = mapAttr(out, 'srcset', srcset);
        return out;
      });
      // CSS url(...) in inline <style> blocks and style attributes.
      html = html.replace(/url\(\s*(["']?)([^)"']+)\1\s*\)/gi, (all, q, u) => {
        const r = toAsset(u);
        return r ? `url(${q}${r}${q})` : all;
      });

      const dir = path.join(OUT, f.slug);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), html);
      const title = ((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(f.html) || [])[1] || '').replace(/\s+/g, ' ').trim();
      const body = (/<body[^>]*class="([^"]*)"/i.exec(f.html) || [])[1] || '';
      const tpl = (/page-template-templates-([a-z]+)-php/.exec(body) || [])[1];
      pagesJson.push({ slug: f.slug, url: f.url, file: `${f.slug}/index.html`, title, template: tpl ? `templates/${tpl}.php` : (f.template || '') });
    }

    // Copy the assets the pages reference.
    // The converted pages point at uploads that live in the live site's Media Library, not in Playground. WordPress answers
    // those with its HTML 404 page, so an upload that is not an image is replaced by a 1x1 slate PNG (browsers sniff the type),
    // and counted below. Everything else under wp-content is a real theme file.
    const missing = [];
    const placeholder = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQkDAAAACUAFlCqWdLAAAAAElFTkSuQmCC', 'base64');
    for (const pathname of [...assets].sort()) {
      const res = await ctx.get(pathname);
      const file = path.join(OUT, decodeURIComponent(pathname));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const isHtml = /text\/html/i.test(res.headers()['content-type'] || '');
      if (res.ok() && !isHtml) {
        fs.writeFileSync(file, await res.body());
      } else if (/\.(jpe?g|png|gif|webp|avif)$/i.test(pathname)) {
        fs.writeFileSync(file, placeholder);
        missing.push(pathname);
      } else {
        console.warn(`snapshot: ${res.status()} ${pathname} is not available`);
      }
    }
    fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify(pagesJson, null, 2) + '\n');
    await ctx.get('/?cw_test_contact=reset');
    console.log(`snapshot: ${pagesJson.length} pages, ${assets.size} assets in ${path.relative(ROOT, OUT)}`);
    if (missing.length) console.log(`snapshot: ${missing.length} images are not in the Playground Media Library and are 1x1 placeholders (the real ones are on the live site)`);
  } finally {
    if (ctx) {
      try { await setReal(ctx, false); } catch { /* the server is going away */ }
      await ctx.dispose();
    }
    stopServer(server);
  }
}

// Give the stopped server's process group a moment to go before exiting.
const done = (code) => setTimeout(() => process.exit(code), 3000);
main().then(() => done(0), (e) => { console.error(e); done(1); });
