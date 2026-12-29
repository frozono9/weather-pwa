/* Where "My Location" is. Only ever runs from a tap in Settings, because the phone may ask for permission. */
import { HOME, POOL } from './pool.js';

const RAD = Math.PI / 180;
/** Kilometres between two places. */
export const km = (a, b) => 12742 * Math.asin(Math.sqrt(Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2));
export const near = (a, b, reach) => km(a, b) <= reach;

/** The phone's position, rounded to about a kilometre. Rejects with 'denied' or 'lost'. */
export const position = (geo = navigator.geolocation) => new Promise((ok, no) => {
  if (!geo) return no(new Error('lost'));
  geo.getCurrentPosition(p => ok({ lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }),
    e => no(new Error(e.code === 1 ? 'denied' : 'lost')), { maximumAge: 6e5, timeout: 15000 });
});

const plain = s => s.replace(/[<>&"]/g, '').slice(0, 60).replace(/^(The )?(London Borough|Royal Borough|City|Municipality|Town) of /i, '');
/** Turn a position into a city: a famous one when it is close, otherwise the name of the town on OpenStreetMap. */
export async function cityAt(at, tz = Intl.DateTimeFormat().resolvedOptions().timeZone, get = fetch) {
  const known = [HOME, ...POOL].map(c => [km(at, c), c]).sort((a, b) => a[0] - b[0])[0];
  if (known[0] <= 12) return known[1];
  const ask = async zoom => {
    const r = await get(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${at.lat}&lon=${at.lon}&zoom=${zoom}&namedetails=1&accept-language=en`, { credentials: 'omit' });
    if (!r.ok) throw new Error('lost');
    return r.json();
  };
  let p = await ask(10);
  if (!['city', 'town', 'village', 'municipality', 'suburb', 'city_district'].includes(p.addresstype)) p = await ask(12);
  const n = p.namedetails || {}, name = n.name || p.name;
  if (!name) throw new Error('lost');
  // Outside the Latin alphabet the English name reads better than the local one
  const local = /^[\p{Script=Latin}\P{L}]+$/u.test(name) ? name : p.name;
  return { id: `at${at.lat},${at.lon}`, ...at, tz, cc: (p.address?.country_code || '').toUpperCase(), names: { en: plain(n['name:en'] || local), es: plain(n['name:es'] || local), ca: plain(n['name:ca'] || local) } };
}

/** Map of any place as CSS backgrounds: OpenStreetMap tiles at half size, with the place under the pin. */
export function mapTiles({ lat, lon }, z = 11, S = 128) {
  const n = 2 ** z, x = (lon + 180) / 360 * n, y = (1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2 * n, out = [];
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
    const tx = Math.floor(x) + i, ty = Math.floor(y) + j;
    if (ty >= 0 && ty < n) out.push(`url(https://tile.openstreetmap.org/${z}/${(tx + n) % n}/${ty}.png) calc(50% + ${Math.round((tx + .5 - x) * S)}px) calc(50% + ${Math.round((ty + .5 - y) * S)}px)/${S}px ${S}px no-repeat`);
  }
  return out.join();
}
