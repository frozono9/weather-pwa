/* Famous cities the app can choose from. Each time, the seven whose real forecast
 * sits closest to the force values take the seven places after home. */
import { CITIES } from './cities.js';

//  id, latitude, longitude, time zone, country, region, English | Spanish | Catalan (when different)
const ROWS = `
losangeles 34.05 -118.24 America/Los_Angeles US na Los Angeles|Los Ángeles|Los Angeles
lasvegas 36.17 -115.14 America/Los_Angeles US na Las Vegas
chicago 41.88 -87.63 America/Chicago US na Chicago
neworleans 29.95 -90.07 America/Chicago US na New Orleans|Nueva Orleans|Nova Orleans
miami 25.77 -80.19 America/New_York US na Miami
honolulu 21.31 -157.86 Pacific/Honolulu US pa Honolulu
mexicocity 19.43 -99.13 America/Mexico_City MX la Mexico City|Ciudad de México|Ciutat de Mèxic
cancun 21.16 -86.85 America/Cancun MX la Cancún
havana 23.13 -82.38 America/Havana CU la Havana|La Habana|L’Havana
bogota 4.65 -74.08 America/Bogota CO la Bogotá
lima -12.05 -77.04 America/Lima PE la Lima
rio -22.95 -43.2 America/Sao_Paulo BR la Rio de Janeiro|Río de Janeiro|Rio de Janeiro
saopaulo -23.55 -46.63 America/Sao_Paulo BR la São Paulo
buenosaires -34.6 -58.4 America/Argentina/Buenos_Aires AR la Buenos Aires
santiago -33.45 -70.66 America/Santiago CL la Santiago|Santiago de Chile|Santiago de Xile
lisbon 38.72 -9.14 Europe/Lisbon PT eu Lisbon|Lisboa|Lisboa
rome 41.9 12.49 Europe/Rome IT eu Rome|Roma|Roma
venice 45.44 12.33 Europe/Rome IT eu Venice|Venecia|Venècia
athens 37.98 23.73 Europe/Athens GR eu Athens|Atenas|Atenes
berlin 52.52 13.4 Europe/Berlin DE eu Berlin|Berlín|Berlín
vienna 48.21 16.37 Europe/Vienna AT eu Vienna|Viena|Viena
prague 50.08 14.43 Europe/Prague CZ eu Prague|Praga|Praga
dublin 53.35 -6.26 Europe/Dublin IE eu Dublin|Dublín|Dublín
stockholm 59.33 18.07 Europe/Stockholm SE eu Stockholm|Estocolmo|Estocolm
istanbul 41.01 28.97 Europe/Istanbul TR eu Istanbul|Estambul|Istanbul
cairo 30.04 31.24 Africa/Cairo EG af Cairo|El Cairo|El Caire
marrakech 31.63 -7.99 Africa/Casablanca MA af Marrakech|Marrakech|Marràqueix
capetown -33.92 18.42 Africa/Johannesburg ZA af Cape Town|Ciudad del Cabo|Ciutat del Cap
johannesburg -26.2 28.05 Africa/Johannesburg ZA af Johannesburg|Johannesburgo|Johannesburg
nairobi -1.29 36.82 Africa/Nairobi KE af Nairobi
dubai 25.2 55.27 Asia/Dubai AE as Dubai|Dubái|Dubai
mumbai 19.08 72.88 Asia/Kolkata IN as Mumbai|Bombay|Bombai
newdelhi 28.61 77.21 Asia/Kolkata IN as New Delhi|Nueva Delhi|Nova Delhi
bangkok 13.75 100.5 Asia/Bangkok TH as Bangkok
hanoi 21.03 105.85 Asia/Bangkok VN as Hanoi|Hanói|Hanoi
singapore 1.29 103.85 Asia/Singapore SG as Singapore|Singapur|Singapur
bali -8.65 115.22 Asia/Makassar ID as Bali
hongkong 22.3 114.17 Asia/Hong_Kong HK as Hong Kong
taipei 25.04 121.56 Asia/Taipei TW as Taipei|Taipéi|Taipei
shanghai 31.23 121.47 Asia/Shanghai CN as Shanghai|Shanghái|Xangai
beijing 39.9 116.4 Asia/Shanghai CN as Beijing|Pekín|Pequín
tokyo 35.68 139.76 Asia/Tokyo JP as Tokyo|Tokio|Tòquio
sydney -33.87 151.21 Australia/Sydney AU pa Sydney|Sídney|Sydney
melbourne -37.81 144.96 Australia/Melbourne AU pa Melbourne
perth -31.95 115.86 Australia/Perth AU pa Perth
auckland -36.85 174.76 Pacific/Auckland NZ pa Auckland`;
const own = { seoul: ['KR', 'as'], zurich: ['CH', 'eu'], paris: ['FR', 'eu'], newyork: ['US', 'na'], amsterdam: ['NL', 'eu'], london: ['GB', 'eu'], sanfrancisco: ['US', 'na'] };

export const HOME = CITIES[0];
export const POOL = [
  ...CITIES.slice(1).map(({ id, tz, lat, lon }) => ({ id, tz, lat, lon, cc: own[id][0], region: own[id][1] })),
  ...ROWS.trim().split('\n').map(r => {
    const [id, lat, lon, tz, cc, region, ...rest] = r.split(' '), names = rest.join(' ').split('|');
    return { id, tz, lat: +lat, lon: +lon, cc, region, names: { en: names[0], es: names[1] || names[0], ca: names[2] || names[0] } };
  }),
];

/** How far a forecast sits from the force, in degrees, averaged over its days. */
export const misfit = (days, f) => days.reduce((s, d) => s + (Math.abs(d.lo - f.lo) + Math.abs(d.hi - f.hi)) / 2, 0) / days.length;

const FITS = 5, WORTH = 1.5;
/** Choose seven. A city already in place stays there until it no longer fits and something clearly better exists. */
export function pick(temps, force, before = [], skip = () => false) {
  const off = Object.fromEntries(POOL.filter(c => temps[c.id] && !skip(c)).map(c => [c.id, misfit(temps[c.id], force)]));
  const at = Object.fromEntries(POOL.map(c => [c.id, c])), out = Array(7).fill(null);
  before.slice(0, 7).forEach((id, i) => { if (off[id] <= FITS) out[i] = id; });
  // Two per country at most, and a nudge away from filling the list with one region
  const best = () => {
    const chosen = out.filter(Boolean).map(id => at[id]), n = (k, c) => chosen.filter(x => x[k] === c[k]).length;
    return Object.keys(off).map(id => at[id]).filter(c => !chosen.includes(c) && n('cc', c) < 2)
      .map(c => [off[c.id] + n('cc', c) * 1.2 + n('region', c) * .5, c.id]).sort((a, b) => a[0] - b[0])[0]?.[1];
  };
  for (let i = 0; i < 7; i++) {
    if (out[i]) continue;
    const id = best(), old = before[i];
    out[i] = old && old in off && !out.includes(old) && (!id || off[old] - off[id] < WORTH) ? old : id;
  }
  return { ids: out, off: Object.fromEntries(out.map(id => [id, Math.round(off[id] * 10) / 10])) };
}

/** Force values that suit home's own forecast: its middle low and middle high. */
export function suggest(days) {
  const mid = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)], lo = mid(days.map(d => d.lo));
  return { lo, hi: Math.max(lo + 3, mid(days.map(d => d.hi))) };
}
