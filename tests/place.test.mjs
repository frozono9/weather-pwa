import test from 'node:test';
import assert from 'node:assert/strict';
import { cityAt, position, mapTiles, near, km } from '../src/place.js';
import { POOL, HOME, pick } from '../src/pool.js';

const osm = (...replies) => { const urls = []; return Object.assign(async u => { urls.push(u); return { ok: true, json: async () => replies[urls.length - 1] }; }, { urls }); };

test('close to a famous city its own name is used and nothing is sent', async () => {
  const get = osm();
  assert.equal((await cityAt({ lat: 51.5, lon: -0.15 }, 'Europe/London', get)).id, 'london');
  assert.equal(await cityAt({ lat: 41.4, lon: 2.15 }, 'Europe/Madrid', get), HOME);
  assert.equal(get.urls.length, 0);
});
test('elsewhere the town comes from OpenStreetMap, in three languages', async () => {
  const c = await cityAt({ lat: 39.47, lon: -.38 }, 'Europe/Madrid', osm({ addresstype: 'city', name: 'Valencia', namedetails: { name: 'València', 'name:en': 'Valencia', 'name:es': 'Valencia' }, address: { country_code: 'es' } }));
  assert.deepEqual(c.names, { en: 'Valencia', es: 'Valencia', ca: 'València' }); assert.equal(c.cc, 'ES'); assert.equal(c.tz, 'Europe/Madrid');
});
test('a county is looked up again, official prefixes go, other alphabets use the English name', async () => {
  const get = osm({ addresstype: 'county', name: 'X' }, { addresstype: 'town', name: 'London Borough of Croydon', namedetails: { name: 'London Borough of Croydon' } });
  assert.equal((await cityAt({ lat: 51.37, lon: -.1 }, 'Europe/London', get)).names.en, 'Croydon'); assert.equal(get.urls.length, 2);
  assert.equal((await cityAt({ lat: 43.06, lon: 141.35 }, 'Asia/Tokyo', osm({ addresstype: 'city', name: 'Sapporo', namedetails: { name: '札幌市' } }))).names.ca, 'Sapporo');
});
test('position is rounded, and a refusal is told apart from a failure', async () => {
  assert.deepEqual(await position({ getCurrentPosition: ok => ok({ coords: { latitude: 40.416775, longitude: -3.70379 } }) }), { lat: 40.42, lon: -3.7 });
  await assert.rejects(position({ getCurrentPosition: (_, no) => no({ code: 1 }) }), /denied/);
  await assert.rejects(position({ getCurrentPosition: (_, no) => no({ code: 3 }) }), /lost/);
});
test('the city you are in is never also one of the seven', () => {
  const london = POOL.find(c => c.id === 'london'), temps = Object.fromEntries(POOL.map(c => [c.id, [{ lo: 10, hi: 20 }]]));
  temps.london = [{ lo: 19, hi: 26 }];
  assert.ok(pick(temps, { lo: 19, hi: 26 }).ids.includes('london'));
  const { ids } = pick(temps, { lo: 19, hi: 26 }, ['london'], c => near(c, london, 60));
  assert.ok(!ids.includes('london')); assert.equal(new Set(ids).size, 7);
});
test('map tiles and distance', () => {
  assert.ok(Math.abs(km({ lat: 41.39, lon: 2.17 }, { lat: 40.42, lon: -3.7 }) - 505) < 6);
  assert.equal(mapTiles({ lat: 40.42, lon: -3.7 }).split('url(').length, 36);
});
