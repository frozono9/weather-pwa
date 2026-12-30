import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrick } from '../src/trick.js';
import { CITIES, sunTimes, tempAt } from '../src/cities.js';

const ids = CITIES.map(c => c.id), F = { icon: 'cs', lo: 19, hi: 26, pop: 0 };
function rig() {
  let clock = 1e12;
  return { t: createTrick({ now: () => clock, lockMs: () => 10000 }), wait: ms => { clock += ms; } };
}
const shown = (t, id, today = 0) => t.days(id, CITIES.find(c => c.id === id).days, today, F);

test('idle: nothing is forced', () => {
  const { t } = rig();
  for (const c of CITIES) assert.equal(shown(t, c.id), c.days);
});

test('forcing a day changes only its first occurrence (and next week when it is today), in every city but home', () => {
  for (let day = 0; day < 7; day++) for (let today = 0; today < 7; today++) {
    const { t } = rig(); t.show('barcelona'); t.force(day, 'barcelona');
    for (const c of CITIES) {
      const d = shown(t, c.id, today), at = (day - today + 7) % 7;
      d.forEach((x, i) => assert.deepEqual(x, (i === at || (at === 0 && i === 7)) && c.id !== 'barcelona' ? F : c.days[i]));
    }
  }
});

test('the hand-over city never starts the clock', () => {
  const { t, wait } = rig(); t.show('barcelona'); t.force(1, 'barcelona');
  wait(60000); assert.equal(t.tick(), false);
  t.show('zurich'); wait(9900); assert.equal(t.tick(), false);
  wait(200); assert.equal(t.tick(), true);
  assert.equal(t.lockedCity, 'zurich'); assert.equal(t.tick(), false);
});

test('browsing restarts the clock; going back to the first city counts', () => {
  const { t, wait } = rig(); t.show('seoul'); t.force(1, 'seoul');
  t.show('paris'); wait(8000); t.show('london'); wait(8000); assert.equal(t.tick(), false);
  t.show('seoul'); wait(10000); assert.equal(t.tick(), true); assert.equal(t.lockedCity, 'seoul');
});

test('covering the weather pauses the clock', () => {
  const { t, wait } = rig(); t.show('barcelona'); t.force(1, 'barcelona'); t.show('paris'); wait(9000);
  t.show(null); wait(60000); assert.equal(t.tick(), false);
  t.show('paris'); wait(9000); assert.equal(t.tick(), false); wait(1000); assert.equal(t.tick(), true);
});

test('locked: only that city keeps the force, and it is third in the list', () => {
  for (const id of ids.slice(1)) {
    const { t, wait } = rig(), start = id === 'seoul' ? 'paris' : 'seoul';
    t.show(start); t.force(3, start); t.show(id); wait(10000); t.tick();
    for (const c of CITIES) assert.equal(shown(t, c.id) !== c.days, c.id === id);
    const o = t.order(ids); assert.equal(o[2], id); assert.deepEqual([...o].sort(), [...ids].sort());
    assert.equal(t.force(5, id), false);
    t.reset(); assert.equal(t.phase, 'idle'); assert.deepEqual(t.order(ids), ids);
  }
});

test('the day can be corrected before the phone moves, not after', () => {
  const { t } = rig(); t.show('barcelona');
  assert.ok(t.force(1, 'barcelona')); assert.ok(t.force(2, 'barcelona')); assert.equal(t.day, 2);
  t.show('paris'); assert.equal(t.force(4, 'barcelona'), false); assert.equal(t.day, 2);
});

test('data: ten days per city, and no city already shows the default force', () => {
  for (const c of CITIES) {
    assert.equal(c.days.length, 10);
    for (const d of c.days) { assert.ok(d.lo < d.hi, c.id); assert.ok(!(d.lo === 19 && d.hi === 26 && d.icon === 'cs') || c.id === 'paris'); }
  }
});

test('sun times and temperature curve are sensible', () => {
  const bcn = sunTimes(CITIES[0], new Date('2026-06-21T12:00Z'));
  assert.ok(Math.abs(bcn.rise - 378) < 6 && Math.abs(bcn.set - 1288) < 6, JSON.stringify(bcn));  // 06:18, 21:28
  const sf = sunTimes(CITIES[7], new Date('2026-12-21T20:00Z'));
  assert.ok(Math.abs(sf.rise - 442) < 6 && Math.abs(sf.set - 1015) < 6, JSON.stringify(sf));      // 07:22, 16:55
  assert.equal(tempAt({ lo: 19, hi: 26 }, 15), 26); assert.equal(tempAt({ lo: 19, hi: 26 }, 5), 19);
});

test('home is never forced or locked, and passing through it readies the entry city', () => {
  const { t, wait } = rig(); t.show('zurich'); t.force(2, 'zurich');
  t.show('barcelona'); wait(60000); assert.equal(t.tick(), false);
  t.show('zurich'); wait(10000); assert.equal(t.tick(), true); assert.equal(t.lockedCity, 'zurich');
});

test('the city where the day was entered shows no change until the phone has moved off it', () => {
  for (let day = 0; day < 7; day++) {
    const { t } = rig(), base = CITIES.find(c => c.id === 'paris').days;
    assert.equal(t.show('paris'), null); t.force(day, 'paris');
    assert.equal(shown(t, 'paris', 3), base); assert.notEqual(shown(t, 'seoul', 3), CITIES.find(c => c.id === 'seoul').days);
    assert.equal(t.show(null), null); assert.equal(shown(t, 'paris', 3), base);
    assert.equal(t.show('barcelona'), 'paris'); assert.notEqual(shown(t, 'paris', 3), base);
  }
});
