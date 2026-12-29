/* The eight cities and their forecasts, taken from the concept videos.
 * Order matters: Barcelona first, then one city per weekday, Monday to Sunday.
 * A day is [icon, low, high, rain %]. Index 0 is always today. */
const D = rows => rows.map(([icon, lo, hi, pop = 0]) => ({ icon, lo, hi, pop }));

export const CITIES = [
  { id: 'barcelona', tz: 'Europe/Madrid', lat: 41.39, lon: 2.17, sky: 'mostlySunny', aqi: 51, wind: 3, dir: 200, hum: 64, rain: 0,
    now: ['sun', 'sun', 'sun', 'cs', 'cs'],
    days: D([['sun', 23, 30], ['sun', 23, 29], ['cs', 24, 27], ['cs', 23, 25], ['lr', 19, 25, 20], ['cs', 20, 26], ['cs', 22, 25], ['sun', 20, 25], ['sun', 20, 26], ['cs', 23, 28]]) },
  { id: 'seoul', tz: 'Asia/Seoul', lat: 37.55, lon: 126.99, sky: 'partlyCloudy', aqi: 92, wind: 2, dir: 250, hum: 94, rain: 4,
    now: ['cs', 'lr', 'hr', 'th', 'scr'],
    days: D([['sun', 15, 29], ['lr', 18, 27, 50], ['lr', 20, 25, 50], ['lr', 17, 25, 50], ['lr', 17, 25, 50], ['cs', 20, 26], ['sun', 20, 25], ['cs', 15, 24], ['sun', 17, 27], ['cs', 18, 28]]) },
  { id: 'zurich', tz: 'Europe/Zurich', lat: 47.37, lon: 8.54, sky: 'mostlyCloudy', aqi: 38, wind: 1, dir: 250, hum: 71, rain: 0,
    now: ['cs', 'cs', 'cs', 'cs', 'cs'],
    days: D([['cs', 18, 30], ['cs', 19, 32], ['cs', 19, 30], ['cs', 18, 31], ['cs', 19, 29], ['cs', 18, 32], ['sun', 19, 33], ['cs', 20, 34], ['cs', 20, 34], ['cs', 20, 35]]) },
  { id: 'paris', tz: 'Europe/Paris', lat: 48.86, lon: 2.35, sky: 'cloudy', aqi: 51, wind: 4, dir: 230, hum: 85, rain: 4,
    now: ['lr', 'lr', 'hr', 'lr', 'lr'],
    days: D([['lr', 16, 24, 60], ['lr', 15, 27, 40], ['cs', 17, 25], ['cs', 16, 26], ['lr', 17, 27, 30], ['lr', 18, 29, 40], ['sun', 21, 29], ['lr', 20, 26, 50], ['lr', 20, 31, 30], ['cs', 19, 26]]) },
  { id: 'newyork', tz: 'America/New_York', lat: 40.71, lon: -74.01, sky: 'partlyCloudy', aqi: 92, wind: 5, dir: 310, hum: 58, rain: 0,
    now: ['cs', 'sun', 'sun', 'sun', 'sun'],
    days: D([['sun', 21, 32], ['lr', 21, 30, 30], ['lr', 22, 30, 60], ['lr', 21, 30, 60], ['lr', 22, 29, 40], ['sun', 18, 30], ['sun', 21, 32], ['sun', 22, 30], ['lr', 22, 33, 30], ['lr', 25, 35, 60]]) },
  { id: 'amsterdam', tz: 'Europe/Amsterdam', lat: 52.37, lon: 4.9, sky: 'sunny', aqi: 44, wind: 6, dir: 270, hum: 74, rain: 0,
    now: ['sun', 'sun', 'sun', 'cs', 'cs'],
    days: D([['sun', 17, 24], ['sun', 15, 26], ['cs', 15, 22], ['cs', 16, 23], ['cs', 18, 21], ['cs', 17, 24], ['sun', 18, 24], ['cs', 16, 22], ['cs', 15, 21], ['sun', 16, 25]]) },
  { id: 'london', tz: 'Europe/London', lat: 51.51, lon: -0.13, sky: 'mostlySunny', aqi: 47, wind: 8, dir: 240, hum: 69, rain: 1,
    now: ['cs', 'sun', 'sun', 'cs', 'cs'],
    days: D([['sun', 16, 23], ['sun', 16, 22], ['lr', 13, 24, 40], ['cs', 14, 21], ['lr', 15, 20, 60], ['cs', 13, 21], ['sun', 14, 23], ['cs', 15, 24], ['lr', 14, 20, 50], ['cs', 13, 22]]) },
  { id: 'sanfrancisco', tz: 'America/Los_Angeles', lat: 37.77, lon: -122.42, sky: 'mostlyCloudy', aqi: 33, wind: 7, dir: 290, hum: 81, rain: 0,
    now: ['cs', 'cs', 'cs', 'cs', 'cs'],
    days: D([['cs', 13, 20], ['cs', 14, 20], ['sun', 17, 20], ['cs', 13, 19], ['sun', 14, 22], ['sun', 14, 23], ['cs', 13, 21], ['cs', 12, 19], ['sun', 13, 20], ['cs', 14, 21]]) },
];

/* ---- Local time, daylight and the temperature curve ---- */
const formatters = new Map();
export function localTime(tz, date = new Date()) {
  if (!formatters.has(tz)) formatters.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  const p = Object.fromEntries(formatters.get(tz).formatToParts(date).map(x => [x.type, +x.value]));
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  const offset = Math.round((wall - Math.floor(date / 60000) * 60000) / 60000);
  return { date: new Date(wall).toISOString().slice(0, 10), hour: p.hour, minutes: p.hour * 60 + p.minute, weekday: new Date(wall).getUTCDay(), offset };
}

/** Sunrise and sunset in local minutes after midnight (good to a few minutes). */
export function sunTimes({ tz, lat, lon }, date = new Date()) {
  const rad = Math.PI / 180;
  const n = Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000);
  const b = 2 * Math.PI * (n - 81) / 364;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10)) * rad;
  const cosH = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  const half = Math.acos(Math.max(-1, Math.min(1, cosH))) / rad * 4;
  const noon = 720 - 4 * lon - eot + localTime(tz, date).offset;
  return { rise: Math.round(noon - half), set: Math.round(noon + half) };
}

/** 0 at night, 1 by day, with a half-hour blend either side of sunrise and sunset. */
export function daylight(minutes, { rise, set }) {
  const ramp = x => Math.max(0, Math.min(1, (x + 30) / 60));
  return Math.min(ramp(minutes - rise), ramp(set - minutes));
}

/** Temperature at an hour: lowest near 5 AM, highest near 3 PM. */
export function tempAt(day, hour) {
  const k = hour >= 5 && hour <= 15 ? (1 - Math.cos(Math.PI * (hour - 5) / 10)) / 2
    : (1 + Math.cos(Math.PI * ((hour + 24 - 15) % 24) / 14)) / 2;
  return Math.round(day.lo + (day.hi - day.lo) * k);
}
