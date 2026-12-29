import test from 'node:test';
import assert from 'node:assert/strict';
import { dayIcon, iconFor, fetchLive, liveCity, suggest } from '../src/live.js';
import { CITIES } from '../src/cities.js';
import { dict, LANGS } from '../src/i18n.js';

const N = 17, dates = Array.from({ length: N }, (_, i) => new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10));
const fill = f => Array.from({ length: N * 24 }, (_, i) => f(i));
const reply = CITIES.map((_, k) => ({
  daily: { time: dates, temperature_2m_max: dates.map((_, i) => 5.4 + i + k), temperature_2m_min: dates.map(() => -2.6), precipitation_probability_max: dates.map(() => null) },
  hourly: { temperature_2m: fill(i => i / 100), weather_code: fill(i => (i < 48 ? 3 : 0)), precipitation: fill(() => .1), uv_index: fill(() => null) },
  current: { relative_humidity_2m: 70, wind_speed_10m: 3.4, wind_direction_10m: 270 },
}));
const net = air => async url => ({ ok: !url.includes('air-quality') || air, json: async () => (url.includes('air-quality') ? CITIES.map(() => ({ current: { us_aqi: 21 } })) : structuredClone(reply)) });

test('reads the reply, starts at the local date, and survives losing air quality', async () => {
  const live = await fetchLive(CITIES, net(true)), c = liveCity(CITIES[0], live, { date: '2026-12-29', hour: 10 });
  assert.equal(c.days.length, 10); assert.deepEqual(c.days[0], { icon: 'cloud', lo: -3, hi: 6, pop: 0 });
  assert.equal(c.hours.length, 24); assert.equal(c.sky, 'cloudy'); assert.equal(c.aqi, 21); assert.equal(c.dir, 90); assert.equal(c.rain, 2);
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
test('every icon and sky has words in every language; suggested force is valid', () => {
  for (const l of LANGS) { for (const c of [0, 1, 2, 3, 45, 61, 65, 73, 95]) assert.ok(dict(l).icons[iconFor(c)]); for (const s of ['rain', 'snow', 'fog', 'cloudy']) assert.equal(dict(l).sky[s].length, 2); assert.ok(dict(l).kinds.snow); }
  const s = suggest(CITIES); assert.ok(s.lo < s.hi);
});
