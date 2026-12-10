import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// These checks read files on disk; they do not use the WordPress server.
const root = process.cwd();
const css = (f) => fs.readFileSync(path.join(root, 'wp-theme/cinewright/assets/css', f), 'utf8');

test('tokens.css uses only the eight captured hex values', () => {
  const tokens = JSON.parse(fs.readFileSync(path.join(root, 'design/tokens/tokens.json'), 'utf8'));
  const allowed = Object.values(tokens.color)
    .map((c) => c.$value && c.$value.hex)
    .filter(Boolean)
    .map((h) => h.toLowerCase());
  expect(allowed).toHaveLength(8);
  for (const f of ['tokens.css', 'base.css']) {
    const hexes = css(f).match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    for (const h of hexes) expect(allowed, `${f}: ${h}`).toContain(h.toLowerCase());
  }
  expect(css('tokens.css').match(/#[0-9a-fA-F]{6}\b/g) || []).not.toHaveLength(0);
});

test('tokens.css defines every custom property in the prototype :root', () => {
  const proto = fs.readFileSync(path.join(root, 'stardust/prototypes/index-cinematic.html'), 'utf8');
  const block = proto.match(/:root\s*\{([\s\S]*?)\n\}/)[1];
  const names = [...block.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
  expect(names.length).toBeGreaterThan(50);
  const out = css('tokens.css');
  for (const n of names) expect(out, n).toMatch(new RegExp(`${n}\\s*:`));
});

test('font files exist and are under 30 KB; font-face is swap and Latin only', () => {
  for (const w of [600, 800]) {
    const p = path.join(root, `wp-theme/cinewright/assets/fonts/montserrat-${w}.woff2`);
    expect(fs.existsSync(p), p).toBe(true);
    expect(fs.statSync(p).size).toBeLessThan(30 * 1024);
  }
  const out = css('tokens.css');
  expect(out.match(/@font-face/g)).toHaveLength(2);
  expect(out.match(/font-display:\s*swap/g)).toHaveLength(2);
  expect(out).toContain('../fonts/montserrat-600.woff2');
  expect(out).toContain('../fonts/montserrat-800.woff2');
  expect(out).toContain('unicode-range');
});
