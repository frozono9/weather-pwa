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

const OPTS = { cache: 'no-store', referrerPolicy: 'no-referrer', credentials: 'omit' };
const HOURLY = { temp: 'temperature_2m', code: 'weather_code', wet: 'precipitation', uv: 'uv_index', pop: 'precipitation_probability', wind: 'wind_speed_10m', gust: 'wind_gusts_10m', dir: 'wind_direction_10m', hum: 'relative_humidity_2m', feels: 'apparent_temperature', vis: 'visibility' };
const TIDY = { wet: x => Math.round(x * 10) / 10, vis: x => Math.round(x / 1000) };
const AIR_PARTS = ['pm2_5', 'pm10', 'ozone', 'nitrogen_dioxide', 'sulphur_dioxide', 'carbon_monoxide'];

export async function fetchLive(cities, get = fetch) {
  const at = `latitude=${cities.map(c => c.lat).join()}&longitude=${cities.map(c => c.lon).join()}`;
  // One city comes back as an object, several as a list
  const json = async url => { const r = await get(url, OPTS); if (!r.ok) throw new Error(`weather ${r.status}`); const j = await r.json(); return Array.isArray(j) ? j : [j]; };
  const [w, air] = await Promise.all([
    json(`${API}?${at}&timezone=${cities.map(c => c.tz).join()}&past_days=1&forecast_days=16&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=${Object.values(HOURLY).join()}`),
    json(`${AIR}?${at}&current=us_aqi,${AIR_PARTS.join()}`).catch(() => null),
  ]);
  const out = { at: Date.now(), cities: {} };
  cities.forEach((c, i) => {
    const { daily: d, hourly: h } = w[i], a = air?.[i]?.current;
    out.cities[c.id] = {
      dates: d.time,
      days: d.time.map((_, k) => ({ icon: dayIcon(h.weather_code.slice(k * 24, k * 24 + 24)), lo: Math.round(d.temperature_2m_min[k]), hi: Math.round(d.temperature_2m_max[k]), pop: Math.round((d.precipitation_probability_max[k] || 0) / 5) * 5 })),
      ...Object.fromEntries(Object.entries(HOURLY).map(([k, name]) => [k, (h[name] || []).map(x => (x == null ? (k === 'temp' || k === 'code' ? null : 0) : (TIDY[k] || Math.round)(x)))])),
      aqi: a?.us_aqi ?? c.aqi ?? 42, parts: a ? AIR_PARTS.map(p => a[p] ?? null) : null,
    };
  });
  return out;
}

const SKY = { 0: 'sunny', 1: 'mostlySunny', 2: 'partlyCloudy', 3: 'cloudy', 45: 'fog', 48: 'fog' };
/** A city's data for this local date and hour, or null when the stored forecast has run out. */
export function liveCity(c, data, { date, hour }) {
  const L = data?.cities?.[c.id], k = L ? L.dates.indexOf(date) : -1;
  if (k < 0 || k + 10 > L.dates.length) return null;
  const start = k * 24, i = start + hour, sum = (a, b) => Math.round(L.wet.slice(Math.max(0, a), b).reduce((s, x) => s + x, 0));
  const days = L.days.slice(k, k + 10).map(d => ({ ...d, pop: ['sun', 'cs', 'cloud'].includes(d.icon) ? 0 : Math.max(10, d.pop) }));
  if (days.some(d => !Number.isFinite(d.lo) || !Number.isFinite(d.hi)) || L.temp[i] == null) return null;
  const icon = iconFor(L.code[i]);
  return {
    ...c, days, aqi: L.aqi, parts: L.parts, sky: SKY[L.code[i]] || (icon === 'snow' ? 'snow' : 'rain'),
    fell: sum(i - 24, i), rain: sum(i, i + 24),
    /** Everything known about hour h of day d (0 = today). */
    hour: (d, h) => { const n = start + d * 24 + h; return { icon: iconFor(L.code[n]), ...Object.fromEntries(['temp', 'wet', 'uv', 'pop', 'wind', 'gust', 'dir', 'hum', 'feels', 'vis'].map(f => [f, L[f][n]])) }; },
  };
}

/** Ten days of lows and highs for the whole pool, to choose the cities from. */
export async function fetchPool(pool, get = fetch) {
  const r = await get(`${API}?latitude=${pool.map(c => c.lat).join()}&longitude=${pool.map(c => c.lon).join()}&timezone=auto&forecast_days=10&daily=temperature_2m_max,temperature_2m_min`, OPTS);
  if (!r.ok) throw new Error(`weather ${r.status}`);
  const j = await r.json(), out = {};
  pool.forEach((c, i) => {
    const d = j[i].daily, days = d.time.map((_, k) => ({ lo: d.temperature_2m_min[k], hi: d.temperature_2m_max[k] })).filter(x => x.lo != null && x.hi != null);
    if (days.length >= 7) out[c.id] = days;
  });
  return out;
}

/** Any place in the world by name, for the search field. */
export async function findPlaces(text, lang, get = fetch) {
  const r = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(text)}&count=8&language=${lang}`, OPTS);
  if (!r.ok) throw new Error(`search ${r.status}`);
  return ((await r.json()).results || []).filter(p => p.timezone).map(p => ({ id: `geo${p.id}`, lat: p.latitude, lon: p.longitude, tz: p.timezone, name: p.name, country: [p.admin1, p.country].filter(Boolean).join(', ') }));
}

/** Temperature, rain and wind on a grid, for the coloured weather map. */
export async function fetchGrid(points, get = fetch) {
  const r = await get(`${API}?latitude=${points.map(p => p[0].toFixed(2)).join()}&longitude=${points.map(p => p[1].toFixed(2)).join()}&current=temperature_2m,precipitation,wind_speed_10m`, OPTS);
  if (!r.ok) throw new Error(`map ${r.status}`);
  return (await r.json()).map(x => ({ temp: x.current.temperature_2m, rain: x.current.precipitation, wind: x.current.wind_speed_10m }));
}
