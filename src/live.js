/* Real forecasts from Open-Meteo (free, no key). Only the fixed coordinates of the
 * cities are sent. Sixteen days are kept, so it stays right for about six days offline. */
const API = 'https://api.open-meteo.com/v1/forecast', AIR = 'https://air-quality-api.open-meteo.com/v1/air-quality';

/** WMO weather code to icon, daytime version. */
export function iconFor(code) {
  if (code <= 1) return 'sun';
  if (code === 2) return 'cs';
  if (code <= 48) return 'cloud';
  if (code >= 95) return 'th';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return [65, 67, 82].includes(code) ? 'hr' : 'lr';
}
/** One icon for a day, from its hours between 8 AM and 8 PM. */
export function dayIcon(codes) {
  const day = codes.slice(8, 20), wet = day.filter(c => c >= 51);
  if (wet.length >= 3) {
    const n = {};
    for (const c of wet) n[iconFor(c)] = (n[iconFor(c)] || 0) + 1;
    return n.th ? 'th' : Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  }
  const cover = day.reduce((s, c) => s + Math.min(3, c), 0) / (day.length || 1);
  return cover < .9 ? 'sun' : cover < 2.6 ? 'cs' : 'cloud';
}

export async function fetchLive(cities, get = fetch) {
  const at = `latitude=${cities.map(c => c.lat).join()}&longitude=${cities.map(c => c.lon).join()}`;
  const json = async url => { const r = await get(url, { cache: 'no-store', referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw new Error(`weather ${r.status}`); return r.json(); };
  const [w, air] = await Promise.all([
    json(`${API}?${at}&timezone=${cities.map(c => c.tz).join()}&past_days=1&forecast_days=16&wind_speed_unit=ms&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=temperature_2m,weather_code,precipitation,uv_index&current=relative_humidity_2m,wind_speed_10m,wind_direction_10m`),
    json(`${AIR}?${at}&current=us_aqi`).catch(() => null),
  ]);
  const out = { at: Date.now(), cities: {} };
  cities.forEach((c, i) => {
    const { daily: d, hourly: h, current: n } = w[i];
    out.cities[c.id] = {
      dates: d.time,
      days: d.time.map((_, k) => ({ icon: dayIcon(h.weather_code.slice(k * 24, k * 24 + 24)), lo: Math.round(d.temperature_2m_min[k]), hi: Math.round(d.temperature_2m_max[k]), pop: Math.round((d.precipitation_probability_max[k] || 0) / 10) * 10 })),
      temp: h.temperature_2m.map(Math.round), code: h.weather_code, wet: h.precipitation.map(x => x || 0), uv: h.uv_index.map(x => Math.round(x || 0)),
      hum: n.relative_humidity_2m, wind: Math.round(n.wind_speed_10m), dir: (n.wind_direction_10m + 180) % 360, aqi: air?.[i]?.current?.us_aqi ?? c.aqi ?? 42,
    };
  });
  return out;
}

const SKY = { 0: 'sunny', 1: 'mostlySunny', 2: 'partlyCloudy', 3: 'cloudy', 45: 'fog', 48: 'fog' };
/** A city's data for this local date and hour, or null when the stored forecast has run out. */
export function liveCity(c, data, { date, hour }) {
  const L = data?.cities?.[c.id], k = L ? L.dates.indexOf(date) : -1;
  if (k < 0 || k + 10 > L.dates.length) return null;
  const i = k * 24 + hour, sum = (a, b) => Math.round(L.wet.slice(Math.max(0, a), b).reduce((s, x) => s + x, 0));
  const days = L.days.slice(k, k + 10).map(d => ({ ...d, pop: ['sun', 'cs', 'cloud'].includes(d.icon) ? 0 : Math.max(10, d.pop) }));
  if (days.some(d => !Number.isFinite(d.lo) || !Number.isFinite(d.hi)) || L.temp[i] == null) return null;
  const icon = iconFor(L.code[i]);
  return {
    ...c, days, aqi: L.aqi, hum: L.hum, wind: L.wind, dir: L.dir,
    sky: SKY[L.code[i]] || (icon === 'snow' ? 'snow' : 'rain'),
    hours: Array.from({ length: 24 }, (_, j) => ({ icon: iconFor(L.code[i + j]), temp: L.temp[i + j] })),
    uv: L.uv[i], fell: sum(i - 24, i), rain: sum(i, i + 24),
  };
}

/** Ten days of lows and highs for the whole pool, to choose the cities from. */
export async function fetchPool(pool, get = fetch) {
  const r = await get(`${API}?latitude=${pool.map(c => c.lat).join()}&longitude=${pool.map(c => c.lon).join()}&timezone=auto&forecast_days=10&daily=temperature_2m_max,temperature_2m_min`, { cache: 'no-store', referrerPolicy: 'no-referrer', credentials: 'omit' });
  if (!r.ok) throw new Error(`weather ${r.status}`);
  const j = await r.json(), out = {};
  pool.forEach((c, i) => {
    const d = j[i].daily, days = d.time.map((_, k) => ({ lo: d.temperature_2m_min[k], hi: d.temperature_2m_max[k] })).filter(x => x.lo != null && x.hi != null);
    if (days.length >= 7) out[c.id] = days;
  });
  return out;
}
