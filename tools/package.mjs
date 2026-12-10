// Zips wp-theme/cinewright into dist/cinewright.zip with a single top-level cinewright/ folder.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const zip = resolve(dist, 'cinewright.zip');

mkdirSync(dist, { recursive: true });
if (existsSync(zip)) rmSync(zip);

execFileSync(
  'zip',
  ['-r', '-X', zip, 'cinewright', '-x', '*/.*', '-x', '*/node_modules/*', '-x', '*/tests/*', '-x', '*.DS_Store'],
  { cwd: resolve(root, 'wp-theme'), stdio: 'inherit' },
);
console.log(`wrote ${zip}`);
