import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dayIcon, iconFor, fetchLive, liveCity } from '../src/live.js';
import { CITIES } from '../src/cities.js';
import { POOL, pick, misfit, suggest } from '../src/pool.js';
import { dict, LANGS } from '../src/i18n.js';

const N = 17, dates = Array.from({ length: N }, (_, i) => new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10));
const fill = f => Array.from({ length: N * 24 }, (_, i) => f(i));
const reply = CITIES.map((_, k) => ({
  daily: { time: dates, temperature_2m_max: dates.map((_, i) => 5.4 + i + k), temperature_2m_min: dates.map(() => -2.6), precipitation_probability_max: dates.map(() => null) },
  hourly: { temperature_2m: fill(i => i / 100), weather_code: fill(i => (i < 48 ? 3 : 0)), precipitation: fill(() => .1), uv_index: fill(() => null), relative_humidity_2m: fill(() => 70), wind_speed_10m: fill(() => 12.4) },
}));
const net = air => async url => ({ ok: !url.includes('air-quality') || air, json: async () => (url.includes('air-quality') ? CITIES.map(() => ({ current: { us_aqi: 21 } })) : structuredClone(reply)) });

test('reads the reply, starts at the local date, and survives losing air quality', async () => {
  const live = await fetchLive(CITIES, net(true)), c = liveCity(CITIES[0], live, { date: '2026-12-29', hour: 10 });
  assert.equal(c.days.length, 10); assert.deepEqual(c.days[0], { icon: 'cloud', lo: -3, hi: 6, pop: 0 });
  assert.equal(c.hour(0, 10).temp, 0); assert.equal(c.hour(1, 0).icon, 'sun'); assert.equal(c.hour(9, 23).wind, 12); assert.equal(c.hour(0, 3).uv, 0); assert.equal(c.hour(0, 3).hum, 70); assert.equal(c.sky, 'cloudy'); assert.equal(c.aqi, 21); assert.equal(c.rain, 2);
  assert.equal((await fetchLive(CITIES, net(false))).cities.paris.aqi, 51);
});
test('a forecast that has run out is not used', async () => {
  const live = await fetchLive(CITIES, net(true));
  assert.ok(liveCity(CITIES[0], live, { date: dates[7], hour: 23 }));
  assert.equal(liveCity(CITIES[0], live, { date: dates[8], hour: 0 }), null);
  assert.equal(liveCity(CITIES[0], null, { date: dates[1], hour: 0 }), null);
});
test('day icons follow the daytime, not one bad hour', () => {
  const day = (...c) => [...Array(8).fill(95), ...c, ...Array(4).fill(95)];
  assert.equal(dayIcon(day(...Array(12).fill(0))), 'sun');
  assert.equal(dayIcon(day(3, 3, 61, 2, 1, 1, 1, 2, 2, 2, 1, 1)), 'cs');
  assert.equal(dayIcon(day(3, 3, 61, 61, 63, 3, 3, 3, 3, 3, 3, 3)), 'lr');
  assert.equal(dayIcon(day(...Array(12).fill(73))), 'snow');
});
test('every icon and sky has words in every language', () => {
  for (const l of LANGS) { for (const c of [0, 1, 2, 3, 45, 61, 65, 73, 95]) assert.ok(dict(l).icons[iconFor(c)]); for (const s of ['rain', 'snow', 'fog', 'cloudy']) assert.equal(dict(l).sky[s].length, 2); assert.ok(dict(l).kinds.snow); }
});

const F = { lo: 19, hi: 26 }, flat = f => Object.fromEntries(POOL.map((c, i) => [c.id, Array.from({ length: 10 }, () => f(c, i))]));
test('picks seven different cities that fit, at most two per country', () => {
  const { ids } = pick(flat((c, i) => ({ lo: i, hi: i + 7 })), F);
  assert.equal(new Set(ids).size, 7); assert.ok(!ids.includes('barcelona'));
  for (const id of ids) assert.ok(misfit([{ lo: POOL.findIndex(c => c.id === id), hi: POOL.findIndex(c => c.id === id) + 7 }], F) < 8);
  const cc = ids.map(id => POOL.find(c => c.id === id).cc); for (const x of cc) assert.ok(cc.filter(y => y === x).length <= 2);
});
test('cities keep their place while they fit; only the ones that stop fitting change', () => {
  const before = POOL.slice(10, 17).map(c => c.id);
  assert.deepEqual(pick(flat(c => (before.includes(c.id) ? { lo: 15, hi: 22 } : { lo: 19, hi: 26 })), F, before).ids, before);
  const after = pick(flat(c => (c.id === before[3] ? { lo: 0, hi: 5 } : { lo: 18, hi: 25 })), F, before).ids;
  after.forEach((id, i) => assert.equal(id === before[i], i !== 3));
});
test('still seven cities when nothing fits or data is missing', () => {
  assert.equal(new Set(pick(flat(() => ({ lo: -30, hi: -20 })), F).ids).size, 7);
  const few = Object.fromEntries(Object.entries(flat(() => ({ lo: 19, hi: 26 }))).slice(0, 12));
  assert.ok(pick(few, F, ['sydney', 'rome']).ids.every(id => few[id]));
});
test('every pool city is complete', () => {
  assert.equal(new Set(POOL.map(c => c.id)).size, POOL.length);
  for (const c of POOL) { new Intl.DateTimeFormat('en', { timeZone: c.tz }); assert.ok(Math.abs(c.lat) < 90 && Math.abs(c.lon) <= 180); assert.ok(c.names?.en || dict('en').cities[c.id], c.id); assert.ok(existsSync(new URL(`../maps/${c.id}.jpg`, import.meta.url)), `map ${c.id}`); }
});
test('suggested values come from the middle of the home forecast', () => {
  assert.deepEqual(suggest([[8, 14], [10, 15], [3, 12], [9, 18], [9, 16]].map(([lo, hi]) => ({ lo, hi }))), { lo: 9, hi: 15 });
  assert.deepEqual(suggest([{ lo: 5, hi: 6 }]), { lo: 5, hi: 8 });
});
