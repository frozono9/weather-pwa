/* The method, with no DOM in it, so it can be tested on its own.
 *
 *  idle    every city shows its own forecast
 *  forced  a weekday was named: its first occurrence shows the force values in every city but home
 *  locked  the spectator stayed on one city for `lockMs`: only that city keeps the force
 *
 * Home (Barcelona) always tells the truth: people there know the weather, so it is never
 * forced and never locked.
 *
 * The clock only starts once the phone has moved off the city where the day was
 * entered. Otherwise a slow hand-over would lock the performer's own screen. */
const STALE_MS = 30 * 60 * 1000;

export function createTrick({ home = 'barcelona', now = Date.now, lockMs = () => 10000, load = () => null, save = () => {} } = {}) {
  const fresh = () => ({ phase: 'idle', day: null, startCity: null, moved: false, city: null, at: now() });
  let s = load();
  if (!s || !['forced', 'locked'].includes(s.phase) || now() - s.at > STALE_MS) s = fresh();
  let current = null;   // city on screen, null while the list or settings covers it
  let since = null;     // when the current dwell started
  const commit = () => { s.at = now(); save({ ...s }); };

  return {
    get phase() { return s.phase; },
    get day() { return s.day; },
    get lockedCity() { return s.phase === 'locked' ? s.city : null; },

    /** Enter the named weekday (0 = Sunday). Allowed again until the phone has moved on. */
    force(day, city) {
      if (s.phase === 'locked' || (s.phase === 'forced' && s.moved)) return false;
      s = { ...fresh(), phase: 'forced', day, startCity: city };
      since = null;
      commit();
      return true;
    },

    /** Tell the engine which city is on screen, or null when none is. */
    show(city) {
      if (city === current) return;
      current = city;
      since = city === null || city === home ? null : now();
      if (s.phase === 'forced' && city !== null && city !== s.startCity && !s.moved) { s.moved = true; commit(); }
    },

    /** Call regularly. Returns true at the moment a city gets locked. */
    tick() {
      if (s.phase !== 'forced' || !s.moved || since === null || now() - since < lockMs()) return false;
      s.phase = 'locked';
      s.city = current;
      commit();
      return true;
    },

    reset() { s = fresh(); since = null; commit(); },

    /** Ten forecast days for a city, with the force applied where it belongs. */
    days(city, base, todayIndex, forceDay) {
      const applies = city !== home && (s.phase === 'forced' || (s.phase === 'locked' && s.city === city));
      if (!applies) return base;
      const at = (s.day - todayIndex + 7) % 7;
      // When the named day is today, the row says "Today", so the one a week on must match too
      return base.map((d, i) => (i === at || (at === 0 && i === 7) ? { ...d, ...forceDay } : d));
    },

    /** City list order: the locked city always sits third. */
    order(ids) {
      if (s.phase !== 'locked') return [...ids];
      const rest = ids.filter(id => id !== s.city);
      return [...rest.slice(0, 2), s.city, ...rest.slice(2)];
    },
  };
}
