#!/usr/bin/env node
// Review the theme locally: starts the live Playground site (npm run wp:start: admin already logged in, theme
// mounted, so a file save shows on refresh), waits until it answers, opens the home page in the default browser.
// Ctrl-C stops the server. Honours CW_PORT (default 9400); CW_NO_OPEN=1 skips opening the browser.
// Before opening, it loads the real Cinewright pages with stand-in photos (as npm run snapshot does) and hides the
// test workshops from the lists; CW_REVIEW_FIXTURES=1 skips that and shows the raw test fixtures.
import { spawn, execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { request as pwRequest } from 'playwright';
import { buildStandIns } from './standins.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.CW_PORT || 9400);
const URL_HOME = `http://127.0.0.1:${PORT}/`;

// detached: npm starts a child, so the whole process group is stopped by one signal.
const server = spawn('npm', ['run', 'wp:start'], { cwd: ROOT, env: { ...process.env, CW_PORT: String(PORT) }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  try { process.kill(-server.pid, 'SIGTERM'); } catch { /* already gone */ }
  setTimeout(() => process.exit(code), 1500);
}
process.on('SIGINT', () => { console.log('\nStopping the server.'); stop(0); });
process.on('SIGTERM', () => stop(0));

const ready = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Playground did not start in 240 seconds')), 240_000);
  const onData = (buf) => {
    process.stdout.write(buf);
    if (/WordPress is running on/.test(buf.toString())) { clearTimeout(timer); resolve(); }
  };
  server.stdout.on('data', onData);
  server.stderr.on('data', (b) => process.stderr.write(b));
  server.on('exit', (code) => { clearTimeout(timer); reject(new Error(`server exited early (${code})`)); });
});

try {
  await ready;
  // A logged-in Playground answers a request with no cookie by redirecting to itself, so any answer (200 or 302) means it is up.
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(URL_HOME, { redirect: 'manual' }); if (r.status < 500) break; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!process.env.CW_REVIEW_FIXTURES) {
    console.log('\nLoading the real Cinewright pages and stand-in photos (a minute or two)...');
    const ctx = await pwRequest.newContext({ baseURL: URL_HOME, timeout: 180_000 });
    const standIns = buildStandIns();
    for (const img of [...standIns.images, ...(standIns.video ? [standIns.video] : [])]) {
      const q = new URLSearchParams({ cw_test_sideload: '1', name: img.rel });
      if (img.role) q.set('role', img.role);
      if (img.plain) q.set('plain', '1');
      const res = await ctx.post(`/?${q}`, { data: fs.readFileSync(img.file), headers: { 'content-type': 'application/octet-stream' } });
      const text = await res.text(); // the admin blueprint shows PHP notices, which can precede the JSON
      const at = text.indexOf('{"ok"');
      if (at > 0) console.warn(`sideload ${img.rel} printed: ${text.slice(0, at).replace(/<[^>]+>/g, '').trim().slice(0, 300)}`);
      const json = JSON.parse(at >= 0 ? text.slice(at) : text);
      if (!json.ok) throw new Error(`sideload ${img.rel}: ${JSON.stringify(json)}`);
    }
    const real = await (await ctx.get('/?cw_test_real=on', { timeout: 180_000 })).text();
    if (!real.includes('"ok":true')) throw new Error(`cw_test_real=on: ${real.slice(0, 500)}`);
    await ctx.get('/?cw_test_review=on');
    await ctx.dispose();
  }
  console.log(`\nCinewright is running at ${URL_HOME} (logged in as admin). Press Ctrl-C to stop.`);
  if (!process.env.CW_NO_OPEN) {
    const opener = process.platform === 'darwin' ? ['open', [URL_HOME]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', URL_HOME]] : ['xdg-open', [URL_HOME]];
    execFile(opener[0], opener[1], () => {});
  }
  await new Promise(() => {}); // run until Ctrl-C
} catch (e) {
  console.error(e.message);
  stop(1);
}
