import { CITIES, localTime, sunTimes, daylight, tempAt } from './cities.js';
import { fetchLive, fetchPool, liveCity, findPlaces } from './live.js';
import { HOME, POOL, pick, suggest } from './pool.js';
import { position as whereAmI, cityAt, mapTiles, near } from './place.js';
import { createTrick } from './trick.js';
import { createSky, sceneParams, blend } from './sky.js';
import { paintCard } from './card.js';
import { weather, ui, horizon } from './icons.js';
import { createSheet } from './sheet.js';
import { createMap } from './map.js';
import { dict, clock, LANGS } from './i18n.js';

const $ = s => document.querySelector(s);
const ID = 'weather-pwa', VERSION = '1.6.0';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${ID}:${k}`)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(`${ID}:${k}`, JSON.stringify(v)); } catch { /* private mode */ } };

const cfg = { lang: 'en', today: null, lo: 19, hi: 26, icon: 'cs', live: true, here: false, ...read('settings', {}) };
const saveCfg = () => write('settings', cfg);
const trick = createTrick({ home: () => ids[0] });
const byId = Object.fromEntries([HOME, ...POOL].map(c => [c.id, c]));
/** The city that should come first: where the phone was last located, or Barcelona. */
const goal = () => (cfg.here && read('place', null)) || HOME;
let cities = CITIES, ids = CITIES.map(c => c.id);   // the eight on show: Barcelona, then Monday to Sunday
let t = dict(cfg.lang);
let page = 0, open = null;      // open = the screen covering the weather, or null

/* ---------- What each city shows ---------- */
const RAINY = ['lr', 'hr', 'th', 'scr'];
let live = read('live2', null);
if (live?.home) byId[live.home.id] = live.home;
const alive = c => liveCity(c, live, localTime(c.tz));
/** Take the chosen cities when their forecasts are good for all eight, else the built-in ones. */
function seat() {
  const chosen = cfg.live && live?.ids?.map(id => byId[id]);
  cities = chosen?.length === 8 && chosen.every(c => c && alive(c)) ? chosen : CITIES;
  ids = cities.map(c => c.id);
}
const lastGood = new Map();
function current(c) {
  if (cities === CITIES) return c;
  const now = alive(c);
  if (now) lastGood.set(c.id, now);
  return now || lastGood.get(c.id);   // only runs out if midnight passes mid-trick on the last stored day
}
const regions = new Map();
/** [city, country] in the current language. */
function named(id) {
  if (t.cities[id]) return t.cities[id];
  const { names, cc } = byId[id], key = cfg.lang + cc;
  if (!regions.has(key)) regions.set(key, new Intl.DisplayNames(cfg.lang, { type: 'region', style: cc === 'HK' ? 'short' : 'long' }).of(cc));
  return [names[cfg.lang], regions.get(key)];
}
const nightly = { sun: 'moon', cs: 'cm', scr: 'lr' };
const wetKind = i => ({ lr: 'rain', hr: 'rain', scr: 'rain', th: 'storm', snow: 'snow' }[i]);
/** One hour of the built-in forecast, which only has daily figures. */
function invented(c, day, k, h, hourNow) {
  const wet = RAINY.includes(day.icon), wind = Math.round(c.wind * 3.6 * (.75 + .35 * Math.sin((h + k * 5) / 24 * 2 * Math.PI - 2)));
  return { icon: (k === 0 && c.now[h - hourNow]) || day.icon, temp: tempAt(day, h), feels: tempAt(day, h), wet: wet ? .3 : 0, pop: day.pop, wind, gust: Math.round(wind * 1.7), dir: c.dir, hum: Math.round(c.hum + 8 * Math.cos(h / 24 * 2 * Math.PI)), uv: Math.round(Math.max(0, 6 * Math.sin(Math.PI * (h - 7) / 13))), vis: wet ? 12 : 24 };
}
/** Everything a page, a card or a sheet needs to know about one city. `extra` is a searched place outside the trick. */
function report(base, extra = null, honest = false) {
  const c = extra || current(base), lt = localTime(c.tz), sun = sunTimes(c);
  const today = cfg.today ?? lt.weekday;
  const force = { icon: cfg.icon, lo: cfg.lo, hi: cfg.hi, pop: [...RAINY, 'snow'].includes(cfg.icon) ? 40 : 0 };
  const days = extra || honest ? c.days : trick.days(c.id, c.days, today, force);
  const isDay = m => m >= sun.rise && m < sun.set, own = c.days, forced = k => days[k] !== own[k];
  const made = new Map();
  const hoursFor = k => {
    if (!made.has(k)) made.set(k, Array.from({ length: 24 }, (_, h) => {
      const d = days[k], x = c.hour ? c.hour(k, h) : invented(c, k ? d : own[0], k, h, lt.hour);
      if (forced(k) && !k) {
        // The weather right now stays real: only the hours around it lean towards the forced low and high
        const o = own[0], was = Math.max(o.lo, Math.min(o.hi, x.temp)), near = Math.min(1, Math.abs(h - lt.hour) / 4);
        const fit = d.lo + (was - o.lo) / (o.hi - o.lo || 1) * (d.hi - d.lo);
        const temp = Math.max(d.lo, Math.min(d.hi, Math.round(was + (fit - was) * near)));
        Object.assign(x, { temp, feels: x.feels + temp - was });
        if (h > lt.hour) Object.assign(x, { icon: d.icon, pop: d.pop, wet: d.pop && h > 10 && h < 18 ? .4 : 0 });
      // Any other forced day has to agree with itself in every view, so its hours are redrawn to fit
      } else if (forced(k)) Object.assign(x, { icon: d.icon, temp: tempAt(d, h), feels: tempAt(d, h), pop: d.pop, wet: d.pop && h > 10 && h < 18 ? .4 : 0 });
      else x.temp = Math.max(d.lo, Math.min(d.hi, x.temp));
      if (!isDay(k === 0 && h === lt.hour ? lt.minutes : h * 60)) x.icon = nightly[x.icon] ?? x.icon;
      return { h, ...x };
    }));
    return made.get(k);
  };
  const hours = [...hoursFor(0).slice(lt.hour), ...hoursFor(1)].slice(0, 25), at = hours[0], day = daylight(lt.minutes, sun);
  const scene = c.sky === 'cloudy' && RAINY.includes(at.icon) ? 'rain' : c.sky;
  const [name, country] = extra ? [c.name, c.country] : named(c.id);
  return {
    c, days, today, hours, hoursFor, forced, sun, day, name, country, date: lt.date, minutes: lt.minutes, temp: at.temp, feels: at.feels, vis: at.vis,
    dew: Math.round(at.temp - (100 - at.hum) / 5), cond: t.sky[c.sky][isDay(lt.minutes) ? 0 : 1],
    scene, day, params: sceneParams(scene, day),
  };
}
/** Up to three plain sentences about the next five days. */
function highlights(r) {
  const say = t.hl, out = [], on = k => t.when(k, t.full[(r.today + k) % 7]), hour = h => clock(cfg.lang, h * 60, false, false);
  const wet = wetKind(r.hours[0].icon), next = r.hours.findIndex(x => (wet ? !wetKind(x.icon) : wetKind(x.icon)));
  const later = r.days.slice(1, 5).findIndex(d => wetKind(d.icon)) + 1;
  if (wet) out.push([r.hours[0].icon, next > 0 ? say.ends(say.words[wet], hour(r.hours[next].h)) : say.on(say.words[wet], on(0))]);
  else if (next > 0) out.push([r.hours[next].icon, say.starts(say.words[wetKind(r.hours[next].icon)], hour(r.hours[next].h))]);
  else if (later) out.push([r.days[later].icon, say.on(say.words[wetKind(r.days[later].icon)], on(later))]);
  else out.push([r.hours[0].icon, say.dry]);
  // Never point at the forced day
  const swing = [1, 2, 3, 4].filter(k => !r.forced(k) && !r.forced(0)).map(k => [r.days[k].hi - r.days[0].hi, k]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0];
  if (swing && Math.abs(swing[0]) >= 3) out.push(['temp', say[swing[0] > 0 ? 'warm' : 'cool'](r.days[swing[1]].hi, on(swing[1]))]);
  const gusts = [0, 1, 2, 3, 4].map(k => [Math.max(...r.hoursFor(k).map(x => x.gust)), k]).sort((a, b) => b[0] - a[0])[0];
  if (gusts[0] >= 50) out.push(['wind', say.gust(gusts[0], on(gusts[1]))]);
  // As on the iPhone, the card is only there when something is worth saying. A dry spell alone is not.
  if (wet || next > 0 || later) return out;
  return gusts[0] >= 50 || (swing && Math.abs(swing[0]) >= 6) ? out.slice(1) : [];
}

const heat = v => { // temperature to colour, for the bars and the map
  const s = [[-10, 90, 120, 220], [0, 90, 190, 240], [10, 90, 205, 190], [15, 140, 210, 100], [20, 245, 210, 60], [26, 245, 160, 45], [32, 238, 95, 45], [40, 210, 40, 50]];
  const i = Math.max(1, s.findIndex(x => x[0] >= v) === -1 ? s.length - 1 : s.findIndex(x => x[0] >= v));
  const a = s[i - 1], b = s[i], k = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0])));
  return `rgb(${[1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k)).join(' ')})`;
};

/* ---------- Page markup ---------- */
const h2 = (icon, text) => `<h2>${ui[icon]}${text}</h2>`;
const VIEWS = { cond: 'clouds', rain: 'drop', wind: 'wind' };

/** The next 24 hours, with sunrise and sunset slotted in where they fall. */
function hourRow(r, view) {
  const top = Math.max(20, ...r.hours.map(x => x.gust)), cells = [];
  r.hours.forEach((x, i) => {
    const label = i ? clock(cfg.lang, x.h * 60) : t.now, night = x.h * 60 < r.sun.rise || x.h * 60 >= r.sun.set;
    if (view === 'cond') cells.push(`<div><b>${label}</b>${weather(x.icon)}<span>${x.temp}°</span></div>`);
    if (view === 'rain') cells.push(`<div><b>${label}</b><span class="tank ${night ? 'dk' : ''}"><i style="height:${x.wet ? Math.min(100, 12 + x.wet * 22) : 0}%"></i></span><em class="${x.pop >= 10 ? 'on' : ''}">${x.pop >= 10 ? ui.drop : ''}${Math.round(x.pop / 5) * 5}%</em></div>`);
    if (view === 'wind') cells.push(`<div class="w"><b>${label}</b><span>${x.wind}<small>km/h</small></span></div>`);
    for (const k of ['rise', 'set']) {
      const m = r.sun[k], from = i ? x.h * 60 : r.minutes;
      if (m > from && m <= x.h * 60 + 59) cells.push(`<div class="${view === 'wind' ? 'w' : ''}"><b>${clock(cfg.lang, m, true)}</b>${horizon(k === 'rise')}<span class="sn">${k === 'rise' ? t.sunrise : t.sunset}</span></div>`);
    }
  });
  if (view !== 'wind') return cells.join('');
  // The wind ribbon runs under all the columns
  const w = cells.length * 54.8, n = r.hours.length, x = i => i / (n - 1) * w, y = v => 46 - v / top * 40;
  const line = f => r.hours.map((h, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(f(h)).toFixed(1)}`).join('');
  return `${cells.join('')}<svg class="ribbon" style="width:${w}px" viewBox="0 0 ${w} 46" preserveAspectRatio="none"><path d="${line(h => h.gust)}L${w} 46H0Z" fill="#2fa39b" opacity=".5"/><path d="${line(h => h.wind)}" fill="none" stroke="#2ad0d6" stroke-width="3"/></svg>`;
}
function dayRows(r, view) {
  const min = Math.min(...r.days.map(d => d.lo)), max = Math.max(...r.days.map(d => d.hi)), pc = v => ((v - min) / (max - min || 1)) * 100;
  const rise = r.sun.rise / 60, set = r.sun.set / 60, now = r.minutes / 60;
  return r.days.map((d, k) => {
    const wd = (r.today + k) % 7, open = `<button class="day ${view}" data-k="${k}" data-wd="${wd}"><span>${k ? t.days[wd] : t.todayRow}</span>`;
    if (view === 'cond') {
      const a = pc(d.lo), b = pc(d.hi), dot = k ? '' : `<u style="left:${Math.max(a + 3, Math.min(b - 3, pc(r.temp)))}%"></u>`;
      return `${open}<span class="i">${weather(d.icon)}${d.pop ? `<b>${d.pop}%</b>` : ''}</span><span class="lo">${d.lo}°</span><span class="track"><i style="left:${a}%;right:${100 - b}%;background:linear-gradient(90deg,${heat(d.lo)},${heat(d.hi)})"></i>${dot}</span><span class="hi">${d.hi}°</span></button>`;
    }
    const hrs = r.hoursFor(k);
    if (view === 'rain') {
      const mm = Math.round(hrs.reduce((s, h) => s + h.wet, 0)), pop = Math.round(Math.max(...hrs.map(h => h.pop)) / 5) * 5;
      const bars = Array.from({ length: 12 }, (_, i) => { const v = hrs[i * 2].wet + hrs[i * 2 + 1].wet, dk = i * 2 + 1 < rise || i * 2 + 1 > set; return `<i class="${dk ? 'dk' : ''} ${!k && Math.floor(now / 2) === i ? 'nw' : ''}"><u style="height:${v ? Math.min(100, 12 + v * 14) : 0}%"></u></i>`; }).join('');
      return `${open}<span class="bars">${bars}</span><span class="${mm ? '' : 'dim'}">${mm} mm</span><span class="p ${pop >= 30 ? 'on' : 'dim'}">${pop >= 30 ? ui.drop : ''}${pop}%</span></button>`;
    }
    const top = Math.max(35, ...hrs.map(h => h.gust)), y = v => 22 - v / top * 20, line = f => hrs.map((h, i) => `${i ? 'L' : 'M'}${(i / 23 * 92).toFixed(1)} ${y(f(h)).toFixed(1)}`).join('');
    return `${open}<svg class="spark" viewBox="0 0 92 24"><path d="M0 1H92V23H0Z" fill="#000" opacity=".13"/><path d="M${rise / 24 * 92} 1H${set / 24 * 92}V23H${rise / 24 * 92}Z" fill="#fff" opacity=".13"/><path d="${line(h => h.gust)}L92 23H0Z" fill="#2fa39b" opacity=".5"/><path d="${line(h => h.wind)}" fill="none" stroke="#2ad0d6" stroke-width="2"/>${k ? '' : `<circle cx="${now / 24 * 92}" cy="${y(hrs[Math.floor(now)].wind)}" r="2.5" fill="#fff"/>`}</svg><span class="hi">${Math.min(...hrs.map(h => h.wind))} - ${Math.max(...hrs.map(h => h.wind))} <small>km/h</small></span></button>`;
  }).join('');
}
function sunCard(r) {
  const up = r.minutes >= r.sun.rise && r.minutes < r.sun.set;
  const [a, b] = up ? ['sunset', 'sunrise'] : ['sunrise', 'sunset'], at = { sunrise: r.sun.rise, sunset: r.sun.set };
  // Sun height as a cosine around solar noon, with the horizon where it crosses sunrise
  const noon = (r.sun.rise + r.sun.set) / 2, y = m => 32 - 26 * Math.cos((m - noon) / 1440 * 2 * Math.PI), hz = y(r.sun.rise);
  const pts = Array.from({ length: 49 }, (_, i) => `${(i / 48 * 150).toFixed(1)} ${y(i * 30).toFixed(1)}`).join('L');
  return `<div class="card sq" data-s="sun">${h2('rise', t[a])}<div class="num">${clock(cfg.lang, at[a], true)}</div>
    <svg class="arc" viewBox="0 0 150 64"><path d="M${pts}" fill="none" stroke="rgb(255 255 255/.32)" stroke-width="4"/><path d="M0 ${hz}H150" stroke="rgb(255 255 255/.45)"/><circle cx="${r.minutes / 1440 * 150}" cy="${y(r.minutes)}" r="5" fill="${up ? '#fff' : '#667'}" stroke="rgb(255 255 255/.7)"/></svg>
    <p>${t[b]}: ${clock(cfg.lang, at[b], true)}</p></div>`;
}
function windCard(r) {
  const x = r.hours[0], [n, e, s, w] = t.compass, points = [n, n + e, e, s + e, s, s + w, w, n + w];
  const ticks = Array.from({ length: 72 }, (_, i) => `<path d="M0-54V-47" transform="rotate(${i * 5})" opacity="${i % 18 ? .3 : .9}"/>`).join('');
  const letters = t.compass.map((c, i) => { const a = i * Math.PI / 2; return `<text x="${Math.sin(a) * 38}" y="${-Math.cos(a) * 38 + 4}">${c}</text>`; }).join('');
  return `<div class="card wind" data-s="wind">${h2('wind', t.wind)}<div class="cols"><div class="rows"><p><span>${t.wind}</span><span>${x.wind} km/h</span></p><p><span>${t.gusts}</span><span>${x.gust} km/h</span></p><p><span>${t.direction}</span><span>${x.dir}° ${points[Math.round(x.dir / 45) % 8]}</span></p></div>
    <svg class="dial" viewBox="-58 -58 116 116" fill="#fff" stroke="none" font-size="11" font-weight="600" text-anchor="middle"><g stroke="#fff">${ticks}</g><g opacity=".75">${letters}</g>
    <g transform="rotate(${x.dir + 180})" stroke="#fff" stroke-width="2.4" fill="none"><path d="M0 50V21M0-21V-50"/><path d="M-5-43L0-54 5-43z" fill="#fff"/><circle cy="50" r="4" fill="#fff"/></g><text y="3" font-size="19">${x.wind}</text><text y="15" font-size="10">km/h</text></svg></div></div>`;
}
function body(r, view, news) {
  const c = r.c, uv = r.hours[0].uv, lv = c.aqi <= 50 ? 0 : c.aqi <= 100 ? 1 : 2;
  const image = c.id.startsWith('at') ? mapTiles(c) : `url(${new URL(`./maps/${c.id}.jpg`, document.baseURI)}) center/cover`, mapped = `<div class="card" data-map>${h2('temp', t.temperature)}<div class="mapbox" style="--map:${image};--heat:${heat(r.temp)}"><b>${r.temp}°<small>${r.days[0].lo}<em>${r.days[0].hi}</em></small></b><span>${r.name}</span></div></div>`;
  return `${news.length ? `<div class="card hl" data-s="cond"><h3>${t.highlights}</h3>${news.map(([i, x]) => `<p>${i === 'temp' || i === 'wind' ? `<span class="wi">${ui[i]}</span>` : weather(i)}<span>${x}</span></p>`).join('')}<small>${t.based}</small></div>` : ''}
  <div class="card hourly"><div class="ttl"><div><h3>${t.views[view][0]}</h3><small>${t.views[view][1]}</small></div><div class="seg">${Object.entries(VIEWS).map(([v, i]) => `<button data-v="${v}" class="${v === view ? 'on' : ''}" aria-label="${t.views[v][0]}">${ui[i]}</button>`).join('')}</div></div><div class="hours ${view}" data-s="${view}">${hourRow(r, view)}</div></div>
  <div class="card days">${dayRows(r, view)}</div>${mapped}
  <div class="card" data-s="aqi">${h2('air', t.air)}<div class="num">${c.aqi}</div><div class="sub">${t.airLevels[lv]}</div><div class="scale"><u style="left:${Math.min(97, c.aqi / 3)}%"></u></div><p class="tx">${t.airText(c.aqi)}</p></div>
  ${windCard(r)}
  <div class="grid">
    <div class="card sq" data-s="uv">${h2('uv', t.uv)}<div class="num">${uv}</div><div class="sub">${t.uvLevels[uv < 3 ? 0 : uv < 6 ? 1 : 2]}</div><div class="scale uvs"><u style="left:${Math.max(3, Math.min(97, uv * 9))}%"></u></div><p>${uv < 3 ? t.uvText : t.uvDay}</p></div>
    ${sunCard(r)}
    <div class="card sq" data-s="feels">${h2('temp', t.feels)}<div class="num">${r.feels}°</div><p>${Math.abs(r.feels - r.temp) < 3 ? t.feelsText : t.feelsMore[r.feels > r.temp ? 0 : 1]}</p></div>
    <div class="card sq" data-s="hum">${h2('hum', t.humidity)}<div class="num">${r.hours[0].hum}%</div><p>${t.dew(r.dew)}</p></div>
    <div class="card sq" data-s="rain">${h2('drop', t.rainfall)}<div class="num">${c.fell ?? 0} mm</div><div class="sub">${t.last24}</div><p>${t.next24(c.rain)}</p></div>
    <div class="card sq" data-s="vis">${h2('eye', t.vis)}<div class="num">${r.vis} km</div><p>${t.visText[r.vis >= 20 ? 0 : r.vis >= 8 ? 1 : 2]}</p></div>
  </div><div class="foot"><p class="peek"></p><button data-s="about">${t.about}</button></div>`;
}

/* ---------- Pager ---------- */
const pager = $('#pager');
seat();
const pages = cities.map(c => {
  const el = document.createElement('article');
  el.className = 'page';
  el.innerHTML = '<div class="head"><div class="mine"></div><h1></h1><div class="t"></div><div class="c"></div><div class="r"></div><div class="mini"></div></div><div class="scroll"></div>';
  pager.append(el);
  const p = { c, el, view: 'cond', scroll: el.querySelector('.scroll'), h: Object.fromEntries(['h1', '.mine', '.t', '.c', '.r', '.mini'].map(k => [k, el.querySelector(k)])) };
  wireVertical(p);
  return p;
});

function render(p) {
  const r = p.r = report(p.c), keep = p.scroll.scrollTop, hs = p.scroll.querySelector('.hours')?.scrollLeft || 0, was = p.scroll.querySelector('.hours')?.dataset.s;
  p.h['.mine'].textContent = p.c.id === ids[0] ? t.mine : '';
  p.h.h1.textContent = r.name;
  p.h['.t'].innerHTML = `${r.temp}<i>°</i>`;
  p.h['.c'].textContent = r.cond;
  p.h['.r'].innerHTML = `<span>${t.hi}:${r.days[0].hi}°</span><span>${t.lo}:${r.days[0].lo}°</span>`;
  p.h['.mini'].innerHTML = `${r.temp}°<i></i>${r.cond}`;
  const news = highlights(r); p.el.classList.toggle('plain', !news.length);
  const grey = ['cloudy', 'rain', 'snow', 'fog'].includes(r.c.sky);
  p.el.style.setProperty('--card', r.day > .5 ? (grey ? 'rgb(58 72 92 / .42)' : 'rgb(5 98 186 / .32)') : 'rgb(70 84 120 / .28)');
  p.el.style.setProperty('--soft', r.day > .5 && !grey ? '#a6dbff' : 'rgb(235 240 255 / .6)');
  p.scroll.innerHTML = body(r, p.view, news);
  p.scroll.scrollTop = keep; if (was === p.view) p.scroll.querySelector('.hours').scrollLeft = hs;
  peek(p);
}
/** The small print names this city. On home, and at the end on every page, it names the spectator's city instead. */
const peek = p => { p.scroll.querySelector('.peek').textContent = t.data.replace('{city}', named(trick.lockedCity || (p === pages[0] && trick.choice) || p.c.id)[0]); };
const renderAll = () => { pages.forEach((p, i) => { p.c = cities[i]; render(p); }); dots(); };

/** Collapse the header on scroll, and answer every tap. */
function wireVertical(p) {
  const s = p.scroll, fade = (k, a, b) => { p.h[k].style.opacity = Math.max(0, Math.min(1, 1 - (s.scrollTop - a) / (b - a))); };
  s.addEventListener('scroll', () => {
    fade('.r', 0, 30); fade('.c', 22, 52); fade('.t', 55, 125);
    p.h['.mini'].style.opacity = Math.max(0, Math.min(1, (s.scrollTop - 118) / 28));
    const lift = `translateY(${-Math.min(28, Math.max(0, s.scrollTop) * .22)}px)`;
    for (const k of ['.mine', 'h1', '.mini']) p.h[k].style.transform = lift;
  }, { passive: true });
  s.addEventListener('click', e => {
    const x = e.target.closest('[data-v],[data-k],[data-s],[data-map]');
    if (!x) return;
    if (x.dataset.v) { p.view = x.dataset.v; return render(p); }
    if ('map' in x.dataset) return openMap();
    if (x.dataset.k) return sheet.open(p.view, p.r, +x.dataset.k, t, cfg.lang);
    sheet.open(x.dataset.s, p.r, 0, t, cfg.lang);
  });
}

const position = () => Math.max(0, Math.min(ids.length - 1, pager.scrollLeft / (pager.clientWidth || 1)));
let moving;
pager.addEventListener('scroll', () => {
  const i = Math.round(position());
  if (i !== page) { page = i; dots(); }
  if (position() < .02) arm();   // at once, however quickly the phone is handed over
  clearTimeout(moving);
  moving = setTimeout(() => { moving = null; }, 120);
  requestDraw();
}, { passive: true });
function goTo(i) { page = i; pager.scrollTo({ left: i * pager.clientWidth, behavior: 'instant' }); dots(); requestDraw(); }
function dots() { const r = pages[page].r; $('#dots').classList.toggle('blue-sky', r.day > .5 && !['cloudy', 'rain', 'snow', 'fog'].includes(r.c.sky)); document.querySelectorAll('#dots i').forEach((d, i) => { d.classList.toggle('on', i === page); d.classList.toggle('set', ['entering', 'forced'].includes(trick.phase) && !trick.sure && i === (trick.day || 7)); }); }

/* ---------- Full height ----------
 * As an installed app with a see-through status bar, iOS can report a height that is short by the
 * status bar and leave an empty strip at the bottom. When the gap is that small, use the whole screen. */
let height = innerHeight;
function fit() {
  const full = innerWidth < innerHeight ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height), gap = full - innerHeight;
  height = navigator.standalone && gap > 0 && gap <= 70 ? full : innerHeight;
  document.documentElement.style.setProperty('--h', `${height}px`);
  sky.resize(height);
}

/* ---------- Sky ---------- */
const canvas = $('#sky'), sky = createSky(canvas);
let last = 0, wanted = true;
/** The colour behind everything, so no strip of black can show below the toolbar. */
const behind = c => document.documentElement.style.setProperty('--behind', c);
const skyNow = () => { const x = position(), i = Math.floor(x), j = Math.min(ids.length - 1, i + 1); return blend(pages[i].r.params, pages[j].r.params, x - i); };
function requestDraw() { wanted = true; }
function frame(ms) {
  requestAnimationFrame(frame);
  if (open || document.hidden || (!wanted && ms - last < 48)) return;   // about 20 fps at rest, full speed while swiping
  wanted = false; last = ms;
  const p = skyNow();
  sky.draw(p, performance.now() / 1000 + 40);
  behind(`rgb(${p.slice(3, 6).map(v => Math.round(v * 255)).join(' ')})`);
}

/* ---------- The clock behind the trick ---------- */
function beat() {
  const on = open || document.hidden || moving ? null : ids[page];
  trick.show(on);
  if (on === ids[0]) { arm(); peek(pages[0]); }
  if (on && trick.phase === 'forced') seen.add(on);
  if (trick.sure !== sure) { sure = trick.sure; dots(); }   // the dot dimming again is the sign that their city is known
}
let sure = false;
/** Back on home with a day entered: every other city, all out of sight, takes the force. */
function arm() { if (trick.ready()) renderAll(); }
setInterval(beat, 200);
let minute = new Date().getMinutes();
setInterval(() => { const m = new Date().getMinutes(); if (m !== minute && !moving) { minute = m; renderAll(); } }, 1000);
/** Leaving the app is the same as Reset. It happens on the way out, so coming back never shows the old trick. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { $('#menu').hidden = true; restart(); show(null); } else { awake(); renderAll(); requestDraw(); }
});
// The screen going dark also counts as leaving, so keep it lit during a trick, until nobody has touched it for five minutes
let lit = null, asked = false, touched = Date.now();
addEventListener('pointerdown', () => { touched = Date.now(); }, true);
async function awake() {
  const want = trick.phase !== 'idle' && !document.hidden && Date.now() - touched < 3e5;
  if (!want) { lit?.release().catch(() => {}); lit = null; return; }
  if (asked || (lit && !lit.released) || !navigator.wakeLock) return;
  asked = true;
  try { lit = await navigator.wakeLock.request('screen'); } catch { /* low battery */ }
  asked = false;
}
setInterval(awake, 1000);

/* ---------- Live weather ---------- */
let fresh = null, asking = false, tried = 0;
const calm = () => trick.phase === 'idle' && !moving;
try { for (const k of ['live', 'trick']) localStorage.removeItem(`${ID}:${k}`); } catch { /* older formats */ }
function useLive(data) { live = data; byId[data.home.id] = data.home; fresh = null; write('live2', data); seat(); }
const wish = () => `${cfg.lo}/${cfg.hi}`, unfit = () => live?.wish !== wish() || live.ids[0] !== goal().id;
/** New numbers only appear between performances. A forecast that changed mid-trick would give it away. */
async function refresh(force = false) {
  if (!cfg.live || asking || !navigator.onLine) return;
  if (!force && (trick.phase !== 'idle' || Date.now() - tried < 6e4 || (!unfit() && Date.now() - (live?.at || 0) < 18e5))) return;
  asking = true; tried = Date.now();
  const home = goal(), want = wish() + home.id;
  try {
    // Look for better cities twice a day, or at once when the force values change
    let choice = { ids: live?.ids, off: live?.off, wish: live?.wish, chosen: live?.chosen, home };
    if (unfit() || !choice.ids || Date.now() - choice.chosen > 432e5) {
      const aim = wish(), { ids: seven, off } = pick(await fetchPool(POOL), { lo: cfg.lo, hi: cfg.hi }, live?.ids?.slice(1), c => near(c, home, 60));
      choice = { ids: [home.id, ...seven], off, wish: aim, home, chosen: Date.now() };
    }
    fresh = { ...await fetchLive(choice.ids.map(id => (id === home.id ? home : byId[id]))), ...choice };
  } catch { /* keep what we have */ }
  asking = false; settleLive();
  if (open === 'settings') drawSettings();
  if (want !== wish() + goal().id) refresh(true);   // something was changed in Settings meanwhile
}
function settleLive() { if (fresh && calm()) { useLive(fresh); renderAll(); requestDraw(); if (open === 'settings') drawSettings(); if (open === 'list') openList(); } }
setInterval(() => { settleLive(); refresh(); }, 5000);
addEventListener('online', () => refresh());
// Stored forecasts can run out while the app stays open
setInterval(() => { if (calm() && cities !== CITIES && !cities.every(alive)) { seat(); renderAll(); } }, 6e4);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

/* ---------- Screens ---------- */
const sheet = createSheet($('#sheet'), { menu });
const map = createMap($('#map'), { close: () => show(null), pick: id => { goTo(ids.indexOf(id)); show(null); }, menu });
$('#map').addEventListener('click', e => map.act(e));
function openMap() {
  map.open(pages.map(p => { const r = outside(p); return { id: p.c.id, lat: p.c.lat, lon: p.c.lon, name: r.name, temp: r.temp, lo: r.days[0].lo, hi: r.days[0].hi }; }), ids[page], t);
  show('map');
}
function show(name) {
  open = name; sheet.close(); void $('#settings').firstElementChild?.offsetHeight;   // so Settings slides in
  for (const s of ['list', 'settings', 'map']) $(`#${s}`).classList.toggle('off', s !== name && !(name === 'settings' && s === 'list'));
  if (name) behind({ list: 'var(--listbg)', settings: 'var(--page)', map: '#789' }[name]); requestDraw(); beat();
}
/** Settings remembers the last chosen city, in case the app is left before the performer has seen it. */
const keep = () => { if (trick.choice) write('last', { id: trick.choice, at: Date.now() }); };
function restart() { keep(); trick.reset(); seen.clear(); if (fresh) useLive(fresh); renderAll(); pages.forEach(p => { p.view = 'cond'; p.scroll.scrollTop = 0; render(p); }); goTo(0); }

$('#b-list').onclick = () => {
  // On city 1-7 this button silently enters the weekday: Monday is the first dot, Sunday the last. Entering again
  // on another dot corrects it. Once the phone has been back on home, it only opens the list.
  if (page > 0 && trick.enter(page % 7)) return dots();
  // Opened from home after someone chose a city, it ends the trick: the other cities go back to their own forecasts
  if (page === 0) { beat(); if (trick.finish()) { keep(); renderAll(); } }
  openList();
};
$('#b-map').onclick = openMap;

/** How a city looks from outside its page. Until the end, the list and map keep the real numbers of every
 *  city nobody has opened yet, or seven cards in a row would read the same when the named day is today. */
const seen = new Set();
const outside = p => (trick.phase === 'forced' && !seen.has(p.c.id) ? report(p.c, null, true) : p.r);
const cityCard = (id, r, mine) => `<button class="card-city${r.day < .5 ? ' night' : ''}" data-id="${id}"><canvas></canvas><span class="n">${r.name}</span><span class="s">${mine ? t.mine : clock(cfg.lang, r.minutes, true, false)}</span><span class="d">${r.cond}</span><span class="t">${r.temp}<i>°</i></span><span class="r">${t.hi}:${r.days[0].hi}°&nbsp; ${t.lo}:${r.days[0].lo}°</span></button>`;
function openList() {
  const locked = trick.lockedCity, tone = pages[0].r.params.slice(3, 6).map(v => Math.round(v * 255 * .5)).join(' ');
  document.documentElement.style.setProperty('--tone', tone);
  $('#list').innerHTML = `<div class="scroll"><div class="top"><div class="big-title">${t.weather}</div><button id="b-more" class="glass" aria-label="More">${ui.dots}</button></div>
    <div class="cards">${trick.order(ids).map(id => cityCard(id, outside(pages[ids.indexOf(id)]), id === ids[0])).join('')}</div><div class="found"></div></div>
    <label class="find glass">${ui.search}<input type="search" placeholder="${t.search}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button class="cancel" aria-label="Close">${ui.close}</button>${ui.mic}</label>`;
  const k = Math.min(3, devicePixelRatio || 1);
  document.querySelectorAll('.card-city').forEach(b => {
    const i = ids.indexOf(b.dataset.id), r = outside(pages[i]), c = b.querySelector('canvas');
    c.width = Math.round((innerWidth - 32) * k); c.height = Math.round(103.33 * k);
    paintCard(c, r.scene, r.day, i + 1, 20 * k);
    b.onclick = () => { if (b.dataset.id === locked) restart(); else goTo(i); show(null); };   // their city, always third, also resets
  });
  // Tap for an ordinary menu. Hold for the settings, so nobody finds them by accident.
  const more = $('#b-more'); let hold, held = false;
  more.onpointerdown = () => { held = false; hold = setTimeout(() => { held = true; expanded = false; spot = installed = ''; drawSettings(); show('settings'); }, 650); };
  more.onpointerup = more.onpointerleave = more.onpointercancel = () => clearTimeout(hold);
  more.onclick = () => { if (!held) menu([['refresh', t.refresh], ['about', t.aboutData]], null, k => (k === 'refresh' ? refresh(true) : sheet.open('about', pages[0].r, 0, t, cfg.lang))); };
  search();
  show('list'); badge(); seek();
}
/** Search works for any place in the world. Results open in a sheet and never touch the trick. */
function search() {
  const list = $('#list'), input = list.querySelector('input'), found = list.querySelector('.found');
  let asked = 0, wait, places = [];
  const on = v => { list.classList.toggle('searching', v); if (!v) { input.value = ''; input.blur(); found.innerHTML = ''; } };
  input.onfocus = () => on(true);
  list.querySelector('.cancel').onclick = e => { e.preventDefault(); on(false); };
  input.oninput = () => {
    clearTimeout(wait); const q = input.value.trim(), id = ++asked;
    if (q.length < 2) { found.innerHTML = ''; return; }
    wait = setTimeout(async () => {
      try { places = await findPlaces(q, cfg.lang); } catch { places = null; }
      if (id === asked) found.innerHTML = places?.length ? places.map((p, i) => `<button data-i="${i}"></button>`).join('') : `<p>${places ? t.noResults : t.offline}</p>`;
      if (id === asked && places) found.querySelectorAll('button').forEach((b, i) => { b.textContent = [places[i].name, places[i].country].filter(Boolean).join(', '); });
    }, 280);
  };
  input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
  found.onclick = async e => {
    const p = places?.[e.target.closest('button')?.dataset.i]; if (!p) return;
    input.blur();
    try {
      const data = await fetchLive([p]), c = liveCity(p, data, localTime(p.tz));
      if (c && open === 'list') { const r = report(p, c), safe = document.createElement('i'); safe.textContent = p.name; r.name = safe.innerHTML; sheet.open('cond', r, 0, t, cfg.lang); }
    } catch { found.innerHTML = `<p>${t.offline}</p>`; }
  };
}

/* ---------- App version ---------- */
let registration = null, installed = '', sought = 0;       // installed = the message under the button, '…' while looking
const waiting = () => (navigator.serviceWorker?.controller ? registration?.waiting : null);
/** The dot stays away while a trick is running. */
const badge = () => $('#b-more')?.classList.toggle('news', !!waiting() && trick.phase === 'idle');
async function seek(asked = false) {
  if (!registration || (!asked && Date.now() - sought < 6e4)) return;
  sought = Date.now();
  try { await registration.update(); return !!(registration.installing || registration.waiting); } catch { return null; }
}
async function appButton() {
  const w = waiting();
  if (w) {
    installed = t.updating; drawSettings();
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    w.postMessage('install'); setTimeout(() => location.reload(), 5000);
    return;
  }
  installed = '…'; drawSettings();
  const found = await seek(true);
  if (!found) installed = found === false ? t.latest : t.offline;
  if (waiting()) installed = '';
  if (open === 'settings') drawSettings();
}

/* ---------- Settings ---------- */
let pressed = null;
addEventListener('pointerdown', e => { pressed = e.target.closest('button'); }, true);
/** A small menu that opens from the button that was pressed. */
function menu(options, value, pick) {
  const m = $('#menu');
  m.innerHTML = `<div class="scroll">${options.map(([v, label, icon]) => `<button class="${v === value ? 'on' : ''}">${label}${icon || ''}</button>`).join('')}</div>`;
  m.hidden = false;
  m.onclick = e => { const b = e.target.closest('button'); m.hidden = true; if (b) pick(options[[...b.parentNode.children].indexOf(b)][0]); };
  const box = m.firstChild, at = pressed?.isConnected && pressed.getBoundingClientRect();
  if (at) { box.style.left = `${Math.max(16, Math.min(innerWidth - 16, at.right) - box.offsetWidth)}px`; box.style.top = `${Math.max(16, Math.min(height - box.offsetHeight - 30, at.top))}px`; }
  const on = m.querySelector('.on'); if (on) on.parentNode.scrollTop = on.offsetTop - on.parentNode.offsetTop - 100;
}
const choose = (options, key, after) => menu(options, cfg[key], v => { cfg[key] = v; after?.(v); saveCfg(); t = dict(cfg.lang); document.documentElement.lang = cfg.lang; drawSettings(); renderAll(); if (key === 'lo' || key === 'hi') refresh(true); });
let expanded = false;
function drawSettings() {
  const row = (id, icon, label, value = '', cls = '') => `<button data-k="${id}" class="${cls}"><span class="ic">${icon ? ui[icon] : ''}</span><span class="lb">${label}</span><span class="vl">${value}</span><span class="chv">${ui.chev}</span></button>`;
  const last = read('last', null), when = at => new Date(at).toLocaleString(cfg.lang, { ...(Date.now() - at > 432e5 && { weekday: 'short' }), hour: 'numeric', minute: '2-digit' });
  const tip = suggest(current(cities[0]).days);
  let note = '';
  if (cfg.live && unfit() && navigator.onLine) note = t.choosing;
  else if (cities !== CITIES) {
    const [worst, off] = Object.entries(live.off).sort((a, b) => b[1] - a[1])[0];
    note = `${t.fits.replace('{f}', live.wish.replace('/', '° / ') + '°').replace('{list}', ids.slice(1).map(id => named(id)[0]).join(', '))}${off > 5 ? ` ${t.weak.replace('{city}', named(worst)[0]).replace('{n}', Math.round(off))}` : ''} ${t.updated}: ${new Date(live.at).toLocaleString(cfg.lang, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`;
  }
  const news = !!waiting(), says = installed === '…' ? t.checking : installed || (news ? t.ready : '');
  const app = `<div class="group">${row('app', 'update', news ? t.update : t.check, news ? '<i class="blue"></i>' : VERSION)}</div>${says ? `<div class="note">${says}</div>` : ''}`;
  const el = $('#settings'), top = el.querySelector('.scroll')?.scrollTop || 0;
  el.innerHTML = `<div class="scroll"><button class="backlink" data-k="back">${ui.back}${t.back}</button><div class="big-title">${t.settings}</div>
    ${news ? app : ''}<div class="group">${row('lang', 'globe', t.language, t.lang)}${row('today', 'calendar', t.today, cfg.today === null ? t.auto : t.days[cfg.today])}${row('values', 'temp', t.values, expanded ? '' : `${cfg.lo}° / ${cfg.hi}°`)}
      ${expanded ? row('lo', '', t.min, `${cfg.lo}°`, 'sub') + row('hi', '', t.max, `${cfg.hi}°`, 'sub') : ''}${row('icon', 'cloudr', t.icon, weather(cfg.icon))}</div>
    ${last && byId[last.id] ? `<div class="group"><button><span class="ic">${ui.timer}</span><span class="lb">${t.last}</span><span class="vl">${named(last.id)[0]}, ${when(last.at)}</span></button></div>` : ''}
    <div class="group"><button data-k="here"><span class="ic">${ui.loc}</span><span class="lb">${t.here}</span><span class="sw ${cfg.here ? 'on' : ''}"></span></button>${cfg.here ? row('update', 'refresh', t.hereNow, nameOf(goal())) : ''}</div>${spot ? `<div class="note">${spot}</div>` : ''}
    <div class="group"><button data-k="live"><span class="ic">${ui.cloudr}</span><span class="lb">${t.live}</span><span class="sw ${cfg.live ? 'on' : ''}"></span></button>${row('suggest', 'temp', t.suggested, `${tip.lo}° / ${tip.hi}°`)}</div><div class="note">${t.fromHome.replace('{home}', named(ids[0])[0])}${note ? `<br>${note}` : ''}</div>
    ${news ? '' : app}<button class="resetb" data-k="reset">${t.reset}</button></div>`;
  el.firstChild.scrollTop = top;
}
const nameOf = c => t.cities[c.id]?.[0] || c.names[cfg.lang];
let spot = '';       // what to say about the location, if anything
/** Find out where the phone is. Only from a tap, so the permission question can never appear mid-performance. */
async function locate() {
  spot = t.finding; drawSettings();
  try { write('place', await cityAt(await whereAmI())); spot = ''; refresh(true); }
  catch (e) { spot = e.message === 'denied' ? t.denied : t.lost; if (!read('place', null)) { cfg.here = false; saveCfg(); } }
  if (open === 'settings') drawSettings();
}
const degrees = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [b - i, `${b - i}°`]);
$('#settings').onclick = e => {
  const k = e.target.closest('[data-k]')?.dataset.k;
  if (!k) return;
  if (k === 'back') return openList();
  if (k === 'lang') return choose(LANGS.map(l => [l, dict(l).lang]), 'lang');
  if (k === 'today') return choose([[null, t.auto], ...t.days.map((d, i) => [i, d])], 'today');
  if (k === 'values') { expanded = !expanded; return drawSettings(); }
  if (k === 'lo') return choose(degrees(-25, cfg.hi - 1), 'lo');
  if (k === 'hi') return choose(degrees(cfg.lo + 1, 48), 'hi');
  if (k === 'icon') return choose(Object.entries(t.icons).map(([i, n]) => [i, n, weather(i)]), 'icon');
  if (k === 'here') { cfg.here = !cfg.here; spot = ''; saveCfg(); if (cfg.here) return locate(); refresh(true); return drawSettings(); }
  if (k === 'update') return locate();
  if (k === 'app') return appButton();
  if (k === 'live') { cfg.live = !cfg.live; saveCfg(); if (trick.phase !== 'idle') { trick.reset(); seen.clear(); } seat(); renderAll(); refresh(true); return drawSettings(); }
  if (k === 'suggest') { Object.assign(cfg, suggest(current(cities[0]).days)); saveCfg(); renderAll(); refresh(true); return drawSettings(); }
  if (k === 'reset') { restart(); show(null); }
};

/* ---------- Start ---------- */
$('#b-map').innerHTML = ui.map; $('#b-list').innerHTML = ui.list;
$('#dots').innerHTML = ids.map((_, i) => `<i>${i ? '' : ui.loc}</i>`).join('');
document.documentElement.lang = cfg.lang;
renderAll(); fit(); dots();
goTo(0);
addEventListener('resize', () => { if (document.activeElement?.tagName === 'INPUT') return; fit(); goTo(page); map.redraw(); });
addEventListener('pageshow', () => { fit(); requestDraw(); });
document.addEventListener('gesturestart', e => e.preventDefault());
requestAnimationFrame(frame);
refresh();
indexedDB?.deleteDatabase?.(ID);   // pictures stored by the first version

/* ---------- Updates ----------
 * A new version downloads quietly and then waits. A blue dot on the list's menu button says so, and Settings
 * installs it. If the button is never used, it takes over the next time the app is started from closed. */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(r => {
    registration = r; badge();
    r.addEventListener('updatefound', () => {
      const w = r.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' || w.state === 'redundant') { if (installed === '…') installed = w.state === 'redundant' && !waiting() ? t.offline : ''; badge(); if (open === 'settings') drawSettings(); } });
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) seek(true); });
  }).catch(() => {});
}
