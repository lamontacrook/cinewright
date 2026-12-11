// Test-only stand-in images for the Lighthouse gate and the snapshot.
//
// Playground has no Media Library, so the real uploads of the live site do not exist. No original photo is captured on
// disk, only full-page screenshots (stardust/current/assets/screenshots, read-only evidence). This module builds
// stand-ins from them with ffmpeg: for every uploads URL the converted content (and the testimonial posters) point at,
// a JPEG or PNG of the same file name and a plausible original size, cut from a photographic region of a captured
// screenshot. The logo video is a still of the captured logo (stardust/current/assets/logo.png).
// They are written to dist/standins/ (git-ignored) and sideloaded into the Playground Media Library by tools/snapshot.mjs,
// so WordPress makes its own sizes and the theme's own srcset, sizes and WebP code is what gets measured.
// Nothing is downloaded from the live site.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'stardust/current/assets/screenshots');
const CONTENT = path.join(ROOT, 'wp-theme/cinewright/content');
export const OUT = path.join(ROOT, 'dist', 'standins');

// Photographic regions of buenos-aires.png (1440 px wide): x, y, w, h.
const POOL = [
  { name: 'sofa', src: 'buenos-aires.png', box: [155, 5164, 1160, 620] },
  { name: 'alley', src: 'buenos-aires.png', box: [150, 3780, 700, 480] },
  { name: 'sky', src: 'buenos-aires.png', box: [0, 240, 1440, 440] },
];
// PNG files on the live site are festival badges and screenshots, flat graphics: a photograph saved as PNG would weigh ten
// times too much. PNG stand-ins are cut from the white-on-black title lettering of the same screenshot (text on a flat
// colour) and reduced to a small palette. Their real weight is not known; measure it on staging.
const FLAT = 'split[a][b];[a]palettegen=max_colors=32[p];[b][p]paletteuse=dither=none';
const TITLE = { name: 'title', src: 'buenos-aires.png', box: [700, 2200, 740, 420] };
const BLACK = { name: 'black', src: 'buenos-aires.png', box: [0, 1900, 1440, 760] };

/** Every uploads file the content refers to, once: [{ rel, w, h, ext }]. */
export function neededImages() {
  const found = new Map();
  const sized = new Map(); // URL path with a -WxH suffix (or an editor suffix) -> { rel, w, h }
  const files = fs.readdirSync(CONTENT).filter((f) => /\.(html|json)$/.test(f) && f !== 'manifest.json');
  for (const f of files) {
    const text = fs.readFileSync(path.join(CONTENT, f), 'utf8').replace(/\\\//g, '/');
    for (const m of text.matchAll(/https?:\/\/(?:www\.)?cinewright\.com\/wp-content\/uploads\/(\d{4}\/\d{2}\/[^"'\s)<>\\]+?\.(jpe?g|png|gif|webp))/gi)) {
      const url = m[1];
      let rel = url;
      let w = 0;
      let h = 0;
      const size = /-(\d+)x(\d+)(\.[a-z0-9]+)$/i.exec(rel);
      if (size) {
        w = Number(size[1]);
        h = Number(size[2]);
        rel = rel.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, '$1');
      }
      rel = rel.replace(/-e\d{10,}(\.[a-z0-9]+)$/i, '$1');
      if (size) sized.set(url, { rel: url, w, h, ext: m[2].toLowerCase() });
      if (!found.has(rel)) found.set(rel, { rel, w, h, ext: m[2].toLowerCase() });
      else if (!found.get(rel).w && w) Object.assign(found.get(rel), { w, h });
    }
  }
  // Original size: the largest size seen doubled (capped), else 2560 wide for -scaled, else 1200x800.
  const originals = [...found.values()].map((i) => {
    let { w, h } = i;
    if (/-scaled\.[a-z]+$/i.test(i.rel) || (!w && /-scaled/.test(i.rel))) { w = 2560; h = 1707; }
    else if (w) { const k = Math.min(2, (i.ext === 'png' ? 1600 : 2000) / w); h = Math.round(h * k); w = Math.round(w * k); }
    else { w = 1200; h = 800; }
    return { ...i, w, h };
  });
  return { originals, sized: [...sized.values()] };
}

function ffmpeg(args) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
}

/** Cuts a region of a screenshot to the aspect of w x h, scales it to w x h and writes it. */
function cut(tile, w, h, out) {
  const [x, y, tw, th] = tile.box;
  const a = (w / h).toFixed(5);
  const flat = /\.png$/i.test(out) ? `,${FLAT}` : '';
  const vf = `crop=${tw}:${th}:${x}:${y},crop='min(iw,ih*${a})':'min(ih,iw/${a})',scale=${w}:${h}:flags=lanczos${flat}`;
  const q = /\.jpe?g$/i.test(out) ? ['-q:v', '3'] : [];
  ffmpeg(['-i', path.join(SHOTS, tile.src), '-vf', vf, '-frames:v', '1', ...q, out]);
}

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Builds every stand-in. Returns { images: [{ rel, file, w, h, role?, standIn }], video: {rel, file} | null }.
 * Hero and panel photos for the home page (theme mods) have roles hero_1..3 and panel_1..3.
 */
export function buildStandIns() {
  fs.mkdirSync(OUT, { recursive: true });
  const images = [];
  const { originals, sized } = neededImages();
  const tileFor = (i) => (i.ext === 'gif' ? BLACK : i.ext === 'png' ? TITLE : POOL[hash(i.rel.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, '$1')) % POOL.length]);
  for (const i of originals) {
    const tile = tileFor(i);
    const file = path.join(OUT, i.rel.replace(/\//g, '_'));
    cut(tile, i.w, i.h, file);
    images.push({ ...i, file, standIn: tile.name });
  }
  // The sized files the content links to by name (the live site has them as real files; WordPress here makes its own
  // sizes under other names), written as plain files so every src in the snapshot resolves.
  for (const i of sized) {
    const tile = tileFor(i);
    const file = path.join(OUT, i.rel.replace(/\//g, '_'));
    cut(tile, i.w, i.h, file);
    images.push({ ...i, file, standIn: tile.name, plain: true });
  }
  // The home hero and panel photos are theme mods; the owner picks them from the Media Library. Same stand-ins, owned names.
  const home = [
    ['hero_1', 'sky', 2400, 1350], ['hero_2', 'alley', 2400, 1350], ['hero_3', 'sofa', 2400, 1350],
    ['panel_1', 'alley', 1600, 1067], ['panel_2', 'sofa', 1600, 1067], ['panel_3', 'sky', 1600, 1067],
  ];
  for (const [role, name, w, h] of home) {
    const tile = POOL.find((t) => t.name === name);
    const rel = `2026/12/cw-standin-${role.replace('_', '-')}.jpg`;
    const file = path.join(OUT, rel.replace(/\//g, '_'));
    cut(tile, w, h, file);
    images.push({ rel, file, w, h, ext: 'jpg', role, standIn: name });
  }
  // The logo video: a three second still of the captured logo.
  let video = null;
  try {
    const file = path.join(OUT, 'Cinewright-logo-slow.mp4');
    ffmpeg(['-loop', '1', '-i', path.join(ROOT, 'stardust/current/assets/logo.png'), '-t', '3', '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=white,format=yuv420p', '-c:v', 'libx264', '-r', '10', '-an', file]);
    video = { rel: '2022/04/Cinewright-logo-slow.mp4', file };
  } catch (e) {
    console.warn(`standins: no logo video (${String(e.message).split('\n')[0]})`);
  }
  return { images, video };
}
