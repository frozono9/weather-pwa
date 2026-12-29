import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url), sw = readFileSync(new URL('sw.js', root), 'utf8');
const assets = [...sw.matchAll(/^ {2}'\.\/(.*)',$/gm)].map(m => m[1]);
test('every cached file exists, and every app file is cached', () => {
  for (const a of assets) assert.ok(existsSync(new URL(a || 'index.html', root)), a);
  for (const f of readdirSync(new URL('src', root))) assert.ok(assets.includes(`src/${f}`), f);
});
test('languages have the same keys', async () => {
  const { LANGS, dict } = await import('../src/i18n.js');
  for (const l of LANGS) assert.deepEqual(Object.keys(dict(l)).sort(), Object.keys(dict('en')).sort());
});
test('the version shown in Settings is the real one', () => {
  const app = readFileSync(new URL('src/app.js', root), 'utf8'), { version } = JSON.parse(readFileSync(new URL('package.json', root)));
  assert.ok(app.includes(`VERSION = '${version}'`));
});
