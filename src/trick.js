/* The method, with no DOM in it, so it can be tested on its own.
 *
 *  idle      every city shows its own forecast
 *  entering  a weekday was entered on its dot; it can be entered again on another dot, and nothing on screen changes
 *  forced    the phone is back on home: the day's first occurrence shows the force values in every city but home
 *  locked    the performer has the phone back: only the spectator's city keeps the force
 *
 * Home (the first city) always tells the truth: people there know the weather, so it is never
 * forced and never the spectator's city.
 *
 * There is no countdown. The force stays everywhere while the spectator has the phone, so they can change
 * their mind at any time. Their city is the last one they stayed on.
 *
 * Nothing is stored here: leaving the app ends the trick. */

const STAY = 3000, GLANCE = 1000;   // a stay counts as a choice; a glance only when there was no stay at all

export function createTrick({ home = () => 'barcelona', now = Date.now } = {}) {
  const fresh = () => ({ phase: 'idle', day: null, stayed: null, best: null, city: null });
  let s = fresh();
  let current = null;   // city on screen, null while the list, map or settings covers it
  let visit = null;     // { city, ms, since } for the city being looked at

  const spent = () => (visit ? visit.ms + (visit.since === null ? 0 : now() - visit.since) : 0);
  /** What the current visit adds to what is known so far. */
  const judged = () => {
    const ms = spent();
    if (ms >= STAY) return { stayed: visit.city, best: s.best };
    return { stayed: s.stayed, best: ms >= GLANCE && ms > (s.best?.ms || 0) ? { city: visit.city, ms } : s.best };
  };

  return {
    get phase() { return s.phase; },
    get day() { return s.day; },
    get lockedCity() { return s.phase === 'locked' ? s.city : null; },
    /** The spectator's city as far as anyone can tell now, or null. */
    get choice() { if (s.phase === 'locked') return s.city; const j = judged(); return j.stayed || j.best?.city || null; },
    /** True once someone has really stayed on a city. */
    get sure() { return s.phase === 'locked' || !!judged().stayed; },

    /** Enter the named weekday (0 = Sunday), or correct it, until the phone is back on home. */
    enter(day) {
      if (s.phase !== 'idle' && s.phase !== 'entering') return false;
      s = { ...fresh(), phase: 'entering', day };
      return true;
    },

    /** The phone is back on home: from here the cities show the force. Returns true when that has just begun. */
    ready() {
      if (s.phase !== 'entering') return false;
      s.phase = 'forced'; visit = null;
      return true;
    },

    /** Tell the engine which city is on screen, or null when none is. */
    show(city) {
      if (city === current) return;
      if (visit) { Object.assign(s, judged()); visit = { city: visit.city, ms: spent(), since: null }; }
      current = city;
      if (city === null) return;   // covered for a moment: the same visit can go on afterwards
      if (s.phase !== 'forced' || city === home()) visit = null;
      else visit = { city, ms: visit?.city === city ? visit.ms : 0, since: now() };
    },

    /** The performer has the phone back. Returns false while nobody has looked at a city yet. */
    finish() {
      const city = s.phase === 'forced' && this.choice;
      if (!city) return false;
      s.phase = 'locked'; s.city = city; visit = null;
      return true;
    },

    reset() { s = fresh(); visit = null; },

    /** Ten forecast days for a city, with the force applied where it belongs. */
    days(city, base, todayIndex, forceDay) {
      const applies = city !== home() && (s.phase === 'forced' || (s.phase === 'locked' && s.city === city));
      if (!applies) return base;
      const at = (s.day - todayIndex + 7) % 7;
      // When the named day is today, the row says "Today", so the one a week on must match too
      return base.map((d, i) => (i === at || (at === 0 && i === 7) ? { ...d, ...forceDay } : d));
    },

    /** City list order: the spectator's city always sits third. */
    order(ids) {
      if (s.phase !== 'locked') return [...ids];
      const rest = ids.filter(id => id !== s.city);
      return [...rest.slice(0, 2), s.city, ...rest.slice(2)];
    },
  };
}
