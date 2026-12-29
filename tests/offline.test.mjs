import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url), sw = readFileSync(new URL('sw.js', root), 'utf8');
const assets = [...sw.matchAll(/^ {2}'\.\/(.*)',$/gm)].map(m => m[1]);
test('every cached file exists, and every app file is cached', () => {
  for (const a of assets) assert.ok(existsSync(new URL(a || 'index.html', root)), a);
  for (const dir of ['src', 'maps']) for (const f of readdirSync(new URL(dir, root))) assert.ok(assets.includes(`${dir}/${f}`), `${dir}/${f}`);
});
test('languages have the same keys', async () => {
  const { LANGS, dict } = await import('../src/i18n.js');
  for (const l of LANGS) assert.deepEqual(Object.keys(dict(l)).sort(), Object.keys(dict('en')).sort());
});
