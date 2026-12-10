import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { generated, tokensPath } from '../../tools/build-tokens.mjs';

// These checks read files on disk; they do not use the WordPress server.
const root = process.cwd();
const css = (f) => fs.readFileSync(path.join(root, 'wp-theme/cinewright/assets/css', f), 'utf8');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'design/tokens/tokens.json'), 'utf8'));
const hexes = Object.values(tokens.color).map((c) => c.$value?.hex).filter(Boolean).map((h) => h.toLowerCase());
const toRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const palette = hexes.map(toRgb);
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

// Declarations as [property, value] pairs, so a rule can depend on the property name.
function declarations(src) {
  return [...stripComments(src).matchAll(/([\w-]+)\s*:\s*([^;{}]+);/g)].map((m) => [m[1], m[2]]);
}

test('there are exactly eight captured hex colours', () => {
  expect(hexes).toHaveLength(8);
});

test('tokens.css and base.css contain no colour outside the palette', () => {
  const named = /\b(red|blue|green|black|white|gray|grey|orange|yellow|purple|pink|brown|cyan|magenta|navy|teal|silver|gold|lime|maroon|olive|aqua|fuchsia)\b/i;
  for (const f of ['tokens.css', 'base.css']) {
    const src = stripComments(css(f));
    for (const h of src.match(/#[0-9a-fA-F]{3,8}\b/g) || []) expect(hexes, `${f}: ${h}`).toContain(h.toLowerCase());
    expect(src, `${f}: hsl/oklch/lab/color-mix/color()`).not.toMatch(/\b(hsla?|oklch|oklab|lab|lch|hwb|color-mix|color)\(/i);
    for (const [prop, val] of declarations(src)) {
      // Font names and url() paths are not colours.
      const v = val.replace(/--[\w-]+/g, '').replace(/url\([^)]*\)/g, '').replace(/"[^"]*"/g, '');
      if (!/^(--)?(color|background|border|outline|box-shadow|text-shadow|accent|caret|fill|stroke|scrollbar|--[\w-]+)/.test(prop)) continue;
      if (prop.startsWith('--font') || prop.startsWith('--body-font')) continue;
      expect(v, `${f}: ${prop}: ${val}`).not.toMatch(named);
    }
    for (const [prop, val] of declarations(src)) {
      for (const m of val.matchAll(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/gi)) {
        const ch = [+m[1], +m[2], +m[3]];
        const inPalette = palette.some((p) => p.every((v, i) => v === ch[i]));
        // Black is allowed for shadow tokens only: black was a captured colour and
        // tokens.json (the approved source) uses black-alpha for the lift shadow.
        const blackShadow = ch.every((v) => v === 0) && prop.startsWith('--') && prop.includes('shadow');
        expect(inPalette || blackShadow, `${f}: ${prop}: ${m[0]}`).toBe(true);
      }
    }
  }
});

test('tokens.css defines every custom property in the prototype :root', () => {
  const proto = fs.readFileSync(path.join(root, 'stardust/prototypes/index-cinematic.html'), 'utf8');
  const block = proto.match(/:root\s*\{([\s\S]*?)\n\}/)[1];
  const names = [...block.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
  expect(names.length).toBeGreaterThan(50);
  const defined = new Set([...css('tokens.css').matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map((m) => m[1]));
  for (const n of names) expect(defined.has(n), n).toBe(true);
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
    expect(f).toContain('unicode-range');
  }
  expect(weights.sort()).toEqual(['600', '800']);
});

test('committed tokens.css matches freshly generated output', () => {
  expect(fs.readFileSync(tokensPath, 'utf8')).toBe(generated);
});
