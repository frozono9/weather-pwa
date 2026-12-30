import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrick } from '../src/trick.js';
import { CITIES, sunTimes, tempAt } from '../src/cities.js';

const ids = CITIES.map(c => c.id), F = { icon: 'cs', lo: 19, hi: 26, pop: 0 };
function rig() {
  let clock = 1e12;
  return { t: createTrick({ now: () => clock }), wait: ms => { clock += ms; } };
}
const shown = (t, id, today = 0) => t.days(id, CITIES.find(c => c.id === id).days, today, F);

test('idle: nothing is forced', () => {
  const { t } = rig();
  for (const c of CITIES) assert.equal(shown(t, c.id), c.days);
});

const base = id => CITIES.find(c => c.id === id).days;
/** Entered on a dot, then back on home and handed over. */
const ready = (t, day) => { t.show('seoul'); t.enter(day); t.show('barcelona'); t.ready(); };

test('forcing a day changes only its first occurrence (and next week when it is today), in every city but home', () => {
  for (let day = 0; day < 7; day++) for (let today = 0; today < 7; today++) {
    const { t } = rig(); ready(t, day);
    for (const c of CITIES) {
      const d = shown(t, c.id, today), at = (day - today + 7) % 7;
      d.forEach((x, i) => assert.deepEqual(x, (i === at || (at === 0 && i === 7)) && c.id !== 'barcelona' ? F : c.days[i]));
    }
  }
});

test('nothing changes anywhere, and the day can be corrected any number of times, until the phone is back on home', () => {
  const { t, wait } = rig(); t.show('zurich'); assert.ok(t.enter(2)); wait(60000);
  t.show('paris'); assert.ok(t.enter(3)); t.show('zurich'); assert.ok(t.enter(2)); t.show('paris'); assert.ok(t.enter(3)); wait(60000);
  for (const c of CITIES) assert.equal(shown(t, c.id, 3), c.days);
  assert.equal(t.choice, null); assert.equal(t.finish(), false);
  t.show('barcelona'); assert.equal(t.ready(), true); assert.equal(t.ready(), false); assert.equal(t.day, 3);
  assert.notEqual(shown(t, 'paris', 3), base('paris')); assert.equal(t.choice, null);
  assert.equal(t.enter(5), false); t.show('london'); assert.equal(t.enter(6), false); assert.equal(t.day, 3);
});

test('a change of mind, however late: the force is there and the last stay is their city', () => {
  const { t, wait } = rig(); ready(t, 3);
  t.show('newyork'); wait(120000); assert.equal(t.choice, 'newyork'); assert.ok(t.sure);
  t.show('london'); assert.notEqual(shown(t, 'london'), base('london')); wait(4000); assert.equal(t.choice, 'london');
  for (const id of ['amsterdam', 'newyork', 'paris', 'zurich', 'seoul']) { t.show(id); wait(900); }   // swiping back
  t.show('barcelona'); wait(60000); assert.equal(t.choice, 'london');
  assert.ok(t.finish()); assert.equal(t.lockedCity, 'london'); assert.equal(t.finish(), false);
});

test('a quick look counts only when nobody stayed anywhere, and a flick never does', () => {
  const { t, wait } = rig(); ready(t, 1);
  t.show('paris'); wait(500); t.show('barcelona'); assert.equal(t.choice, null); assert.equal(t.finish(), false);
  t.show('paris'); wait(2500); t.show('zurich'); wait(1200); t.show('barcelona');
  assert.equal(t.sure, false); assert.equal(t.choice, 'paris');
  t.show('london'); wait(3000); t.show('barcelona'); assert.equal(t.choice, 'london'); assert.ok(t.sure);
});

test('covering the weather pauses the visit, and coming back continues it', () => {
  const { t, wait } = rig(); ready(t, 1); t.show('paris'); wait(2000);
  t.show(null); wait(60000); assert.equal(t.sure, false);
  t.show('paris'); wait(1000); assert.ok(t.sure); assert.equal(t.choice, 'paris');
  t.show(null); t.show('london'); wait(2000); assert.equal(t.choice, 'paris');
});

test('at the end only their city keeps the force, and it is third in the list', () => {
  for (const id of ids.slice(1)) {
    const { t, wait } = rig(); ready(t, 3); t.show(id); wait(5000); t.show('barcelona');
    assert.deepEqual(t.order(ids), ids); assert.ok(t.finish());
    for (const c of CITIES) assert.equal(shown(t, c.id) !== c.days, c.id === id);
    const o = t.order(ids); assert.equal(o[2], id); assert.deepEqual([...o].sort(), [...ids].sort());
    assert.equal(t.enter(5), false); t.show('paris'); wait(9000); assert.equal(t.lockedCity, id);
    t.reset(); assert.equal(t.phase, 'idle'); assert.equal(t.choice, null); assert.deepEqual(t.order(ids), ids);
  }
});

test('home is never forced and never their city', () => {
  const { t, wait } = rig(); ready(t, 2); wait(60000); assert.equal(t.choice, null);
  assert.equal(shown(t, 'barcelona'), base('barcelona')); assert.equal(t.finish(), false);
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
