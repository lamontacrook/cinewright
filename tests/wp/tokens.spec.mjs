import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { NAMED_COLORS } from './css-named-colors.mjs';
import { generated, tokensPath, allProps } from '../../tools/build-tokens.mjs';

// These checks read files on disk; they do not use the WordPress server.
const root = process.cwd();
const css = (f) => fs.readFileSync(path.join(root, 'wp-theme/cinewright/assets/css', f), 'utf8');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'design/tokens/tokens.json'), 'utf8'));
const hexes = Object.values(tokens.color).map((c) => c.$value?.hex).filter(Boolean).map((h) => h.toLowerCase());
const toRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const palette = hexes.map(toRgb);
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('there are exactly eight captured hex colours', () => {
  expect(hexes).toHaveLength(8);
});

// Returns a list of palette violations in a CSS source string.
function checkCss(src) {
  const bad = [];
  const named = new RegExp(`(?<![\\w-])(${NAMED_COLORS.join('|')})(?![\\w-])`, 'i');
  const text = stripComments(src);
  for (const h of text.match(/#[0-9a-fA-F]{3,8}\b/g) || []) {
    if (!hexes.includes(h.toLowerCase())) bad.push(`hex ${h}`);
  }
  // The last declaration in a block may have no trailing semicolon.
  const decls = [...text.matchAll(/([\w-]+)\s*:\s*([^;{}]+?)\s*(?=;|\}|$)/g)].map((m) => [m[1], m[2]]);
  for (const [prop, val] of decls) {
    // Font names, url() paths and custom property names are not colours.
    const v = val.replace(/url\([^)]*\)/gi, '').replace(/"[^"]*"|'[^']*'/g, '').replace(/--[\w-]+/g, '');
    if (/(?<![\w-])(hsla?|oklch|oklab|lab|lch|hwb|color-mix|color)\(/i.test(v)) bad.push(`${prop}: non-rgb colour function in "${val}"`);
    if (named.test(v)) bad.push(`${prop}: named colour in "${val}"`);
    for (const m of v.matchAll(/rgba?\(([^)]*)\)/gi)) {
      const ch = m[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3);
      if (ch.length < 3 || ch.some((c) => !/^\d+$/.test(c))) {
        bad.push(`${prop}: rgb channels must be integers: ${m[0]}`);
        continue;
      }
      const n = ch.map(Number);
      const inPalette = palette.some((p) => p.every((x, i) => x === n[i]));
      // Black is allowed for shadow tokens only: black was a captured colour and
      // tokens.json (the approved source) uses black-alpha for the lift shadow.
      const blackShadow = n.every((x) => x === 0) && prop.startsWith('--') && prop.includes('shadow');
      if (!inPalette && !blackShadow) bad.push(`${prop}: rgb outside palette: ${m[0]}`);
    }
  }
  return bad;
}

test('palette checker self-test', () => {
  const violations = [
    'a{color: tomato}', 'a{color: rebeccapurple;}', 'a{background: crimson;}',
    'a{color: rgb(100% 0% 0%);}', 'a{color: rgb(200.5 10 10);}', 'a{color: red}',
    'a{color: rgb(200,10,10);}', 'a{color: rgba(0,0,0,.5);}', 'a{color: #ff0000;}', 'a{color: hsl(0 50% 50%);}',
  ];
  for (const css_ of violations) expect(checkCss(css_), css_).not.toHaveLength(0);
  const ok = [
    ':root{--x-shadow: rgba(0,0,0,.4)}', 'a{color: var(--color-safelight);}', 'a{color: transparent}',
    'a{border-color: currentColor;}', 'a{color: rgb(16 24 48 / 0.5)}',
  ];
  for (const css_ of ok) expect(checkCss(css_), css_).toHaveLength(0);
});

test('every stylesheet in assets/css contains no colour outside the palette', () => {
  const files = fs.readdirSync(path.join(root, 'wp-theme/cinewright/assets/css')).filter((f) => f.endsWith('.css'));
  // The shell files must be covered; later tasks add more.
  for (const f of ['tokens.css', 'base.css', 'shell.css']) expect(files).toContain(f);
  for (const f of files) expect(checkCss(css(f)), f).toEqual([]);
});

test('every emitted custom property equals its value in tokens.json, and every var() the stylesheets use is defined', () => {
  const emitted = [...css('tokens.css').matchAll(/(?<![\w-])(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
  expect(emitted.length).toBeGreaterThan(30);
  for (const [name, val] of emitted) expect(allProps.get(name), name).toBe(val);
  const defined = new Set(emitted.map(([n]) => n));
  const dir = path.join(root, 'wp-theme/cinewright/assets/css');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.css') && x !== 'tokens.css')) {
    const text = css(f);
    const local = new Set([...text.matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map((m) => m[1]));
    for (const m of text.matchAll(/var\((--[\w-]+)/g)) expect(defined.has(m[1]) || local.has(m[1]), `${f}: ${m[1]}`).toBe(true);
  }
  for (const n of ['--color-slate', '--color-safelight', '--font-heading', '--font-body']) expect(defined.has(n), n).toBe(true);
});

test('font files exist and are under 30 KB; @font-face is Montserrat 600/800, swap, Latin', () => {
  for (const w of [600, 800]) {
    const p = path.join(root, `wp-theme/cinewright/assets/fonts/montserrat-${w}.woff2`);
    expect(fs.existsSync(p), p).toBe(true);
    expect(fs.statSync(p).size).toBeLessThan(30 * 1024);
  }
  const faces = [...css('tokens.css').matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
  expect(faces).toHaveLength(2);
  const weights = [];
  for (const f of faces) {
    expect(f.match(/font-family:\s*([^;]+);/)[1].trim()).toBe('Montserrat');
    const w = f.match(/font-weight:\s*(\d+);/)[1];
    weights.push(w);
    expect(f.match(/src:\s*([^;]+);/)[1].trim()).toBe(`url(../fonts/montserrat-${w}.woff2) format("woff2")`);
    expect(f).toMatch(/font-display:\s*swap;/);
    expect(f).not.toContain('unicode-range');
  }
  expect(weights.sort()).toEqual(['600', '800']);
});

test('committed tokens.css matches freshly generated output', () => {
  expect(fs.readFileSync(tokensPath, 'utf8')).toBe(generated);
});
