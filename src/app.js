import { CITIES, localTime, sunTimes, daylight, tempAt } from './cities.js';
import { fetchLive, fetchPool, liveCity } from './live.js';
import { HOME, POOL, pick, suggest } from './pool.js';
import { createTrick } from './trick.js';
import { createSky, sceneParams, blend } from './sky.js';
import { weather, ui } from './icons.js';
import { dict, clock, LANGS } from './i18n.js';

const $ = s => document.querySelector(s);
const ID = 'weather-pwa';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${ID}:${k}`)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(`${ID}:${k}`, JSON.stringify(v)); } catch { /* private mode */ } };

const cfg = { lang: 'en', today: null, lo: 19, hi: 26, icon: 'cs', lock: 10, live: true, ...read('settings', {}) };
const saveCfg = () => write('settings', cfg);
const trick = createTrick({ lockMs: () => cfg.lock * 1000, load: () => read('trick', null), save: s => write('trick', s) });
const byId = Object.fromEntries([HOME, ...POOL].map(c => [c.id, c]));
let cities = CITIES, ids = CITIES.map(c => c.id);   // the eight on show: Barcelona, then Monday to Sunday
let t = dict(cfg.lang);
let page = 0, open = null;      // open = the screen covering the weather, or null

/* ---------- What each city shows ---------- */
const RAINY = ['lr', 'hr', 'th', 'scr'];
let live = read('live', null);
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
function report(base) {
  const c = current(base), lt = localTime(c.tz), sun = sunTimes(c);
  const today = cfg.today ?? lt.weekday;
  const force = { icon: cfg.icon, lo: cfg.lo, hi: cfg.hi, pop: [...RAINY, 'snow'].includes(cfg.icon) ? 40 : 0 };
  const days = trick.days(c.id, c.days, today, force);
  const isDay = m => m >= sun.rise && m < sun.set;
  const hours = Array.from({ length: 24 }, (_, i) => {
    const h = (lt.hour + i) % 24, day = lt.hour + i < 24 ? 0 : 1, real = c.hours?.[i];
    let icon = real?.icon ?? c.now[i] ?? c.days[day].icon;
    if (!isDay(i ? h * 60 : lt.minutes)) icon = { sun: 'moon', cs: 'cm', scr: 'lr' }[icon] ?? icon;
    // A forced day must agree with its own hours, so its temperatures are redrawn to fit
    return { h, icon, temp: real && days[day] === c.days[day] ? Math.max(days[day].lo, Math.min(days[day].hi, real.temp)) : tempAt(days[day], h) };
  });
  const kind = i => ({ sun: 'sun', moon: 'moon', cs: 'cloud', cm: 'cloud', cloud: 'cloud', snow: 'snow', th: 'storm' }[i] ?? 'rain');
  const first = kind(hours[0].icon);
  // Sunset alone is not a change of weather
  const same = k => k === first || (k === 'sun' && first === 'moon') || (k === 'moon' && first === 'sun');
  const turn = hours.find(x => !same(kind(x.icon)));
  const day = daylight(lt.minutes, sun);
  return {
    c, days, today, hours, sun, day, minutes: lt.minutes, temp: hours[0].temp,
    name: named(c.id)[0], country: named(c.id)[1],
    cond: t.sky[c.sky][isDay(lt.minutes) ? 0 : 1],
    text: turn ? t.turns(t.kinds[kind(turn.icon)], clock(cfg.lang, turn.h * 60)) : t.stays(t.kinds[first]),
    brief: turn ? t.turns(t.kinds[kind(turn.icon)], clock(cfg.lang, turn.h * 60)) : t.sky[c.sky][isDay(lt.minutes) ? 0 : 1],
    params: sceneParams(c.sky === 'cloudy' && RAINY.includes(hours[0].icon) ? 'rain' : c.sky, day),
  };
}

const heat = v => { // temperature to colour, for the bars and the map
  const s = [[-10, 90, 120, 220], [0, 90, 190, 240], [10, 90, 205, 190], [15, 140, 210, 100], [20, 245, 210, 60], [26, 245, 160, 45], [32, 238, 95, 45], [40, 210, 40, 50]];
  const i = Math.max(1, s.findIndex(x => x[0] >= v) === -1 ? s.length - 1 : s.findIndex(x => x[0] >= v));
  const a = s[i - 1], b = s[i], k = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0])));
  return `rgb(${[1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k)).join(' ')})`;
};

/* ---------- Page markup ---------- */
const h2 = (icon, text) => `<h2>${ui[icon]}${text}</h2>`;
function dayRows(r) {
  const min = Math.min(...r.days.map(d => d.lo)), max = Math.max(...r.days.map(d => d.hi)), pc = v => ((v - min) / (max - min || 1)) * 100;
  return r.days.map((d, i) => {
    const wd = (r.today + i) % 7, a = pc(d.lo), b = pc(d.hi);
    const dot = i ? '' : `<u style="left:${Math.max(a, Math.min(b, pc(r.temp)))}%"></u>`;
    return `<button class="day" data-wd="${wd}"><span>${t.days[wd]}</span><span class="i">${weather(d.icon)}${d.pop ? `<b>${d.pop}%</b>` : ''}</span><span class="lo">${d.lo}°</span><span class="track"><i style="left:${a}%;right:${100 - b}%;background:linear-gradient(90deg,${heat(d.lo)},${heat(d.hi)})"></i>${dot}</span><span class="hi">${d.hi}°</span></button>`;
  }).join('');
}
function sunCard(r) {
  const up = r.minutes >= r.sun.rise && r.minutes < r.sun.set;
  const [a, b] = up ? ['sunset', 'sunrise'] : ['sunrise', 'sunset'], at = { sunrise: r.sun.rise, sunset: r.sun.set };
  // Sun height as a cosine around solar noon, horizon where it crosses sunrise
  const noon = (r.sun.rise + r.sun.set) / 2, y = m => 32 - 26 * Math.cos((m - noon) / 1440 * 2 * Math.PI), hz = y(r.sun.rise);
  const pts = Array.from({ length: 49 }, (_, i) => `${(i / 48 * 150).toFixed(1)} ${y(i * 30).toFixed(1)}`).join('L');
  return `<div class="card sq">${h2('rise', t[a])}<div class="num">${clock(cfg.lang, at[a], true)}</div>
    <svg class="arc" viewBox="0 0 150 64"><path d="M${pts}" fill="none" stroke="rgb(0 0 0/.35)" stroke-width="4"/><path d="M0 ${hz}H150" stroke="rgb(255 255 255/.45)"/><circle cx="${r.minutes / 1440 * 150}" cy="${y(r.minutes)}" r="4.5" fill="${up ? '#fff' : '#556'}" stroke="rgb(255 255 255/.7)"/></svg>
    <p>${t[b]}: ${clock(cfg.lang, at[b], true)}</p></div>`;
}
function windCard(c) {
  const ticks = Array.from({ length: 72 }, (_, i) => `<path d="M0-54V-48" transform="rotate(${i * 5})" opacity="${i % 18 ? .35 : .9}"/>`).join('');
  const L = t.compass.map((s, i) => { const a = i * Math.PI / 2; return `<text x="${Math.sin(a) * 38}" y="${-Math.cos(a) * 38 + 4}">${s}</text>`; }).join('');
  return `<div class="card sq">${h2('wind', t.wind)}<svg class="dial" viewBox="-60 -58 120 116" fill="#fff" stroke="none" font-size="12" font-weight="600" text-anchor="middle"><g stroke="#fff">${ticks}</g><g opacity=".7">${L}</g>
    <g transform="rotate(${c.dir})" stroke="#fff" stroke-width="2.2" fill="none"><path d="M0 54V20M0-20V-50"/><path d="M-5-44L0-54 5-44z" fill="#fff"/><circle cy="52" r="3" fill="#333"/></g><text y="4" font-size="21">${c.wind}</text><text y="15" font-size="10">m/s</text></svg></div>`;
}
function body(c, r) {
  const uv = c.uv ?? Math.round((c.sky === 'cloudy' ? 2 : 5) * r.day * Math.max(0, Math.sin(Math.PI * (r.minutes - r.sun.rise) / (r.sun.set - r.sun.rise))));
  const dew = Math.round(r.temp - (100 - c.hum) / 5);
  return `<div class="card now"><p>${r.text}</p><div class="hours">${r.hours.map((x, i) => `<div><span>${i ? clock(cfg.lang, x.h * 60) : t.now}</span>${weather(x.icon)}<span>${x.temp}°</span></div>`).join('')}</div></div>
  <div class="card">${h2('calendar', t.forecast)}<div class="days">${dayRows(r)}</div></div>
  <div class="card">${h2('air', t.air)}<div class="big">${c.aqi} - ${t.airLevels[c.aqi <= 50 ? 0 : c.aqi <= 100 ? 1 : 2]}</div><p style="font-size:16px;margin-top:4px">${t.airText(c.aqi)}</p><div class="scale"><u style="left:${Math.min(97, c.aqi / 2.5)}%"></u></div><div class="more">${t.more}${ui.chev}</div></div>
  <div class="card">${h2('temp', t.temperature)}<div class="mapbox" style="background-image:url(./maps/${c.id}.jpg);--heat:${heat(r.temp)}"><b>${r.temp}</b></div><div class="more">${t.more}${ui.chev}</div></div>
  <div class="grid">
    <div class="card sq">${h2('uv', t.uv)}<div class="num">${uv}</div><div class="sub">${t.uvLevels[uv < 3 ? 0 : uv < 6 ? 1 : 2]}</div><div class="scale uvs"><u style="left:${Math.max(3, uv * 9)}%"></u></div><p>${uv < 3 ? t.uvText : t.uvDay}</p></div>
    ${sunCard(r)}${windCard(c)}
    <div class="card sq">${h2('drop', t.rainfall)}<div class="num">${c.fell ?? (RAINY.includes(c.now[0]) ? 2 : 0)} mm</div><div class="sub">${t.last24}</div><p>${t.next24(c.rain)}</p></div>
    <div class="card sq">${h2('temp', t.feels)}<div class="num">${r.temp}°</div><p>${t.feelsText}</p></div>
    <div class="card sq">${h2('hum', t.humidity)}<div class="num">${c.hum}%</div><p>${t.dew(dew)}</p></div>
  </div><div class="peek"></div><div class="under"></div>`;
}

/* ---------- Pager ---------- */
const pager = $('#pager');
seat();
const pages = cities.map(c => {
  const el = document.createElement('article');
  el.className = 'page';
  el.innerHTML = '<div class="head"><h1></h1><div class="t"></div><div class="c"></div><div class="r"></div><div class="mini"></div></div><div class="scroll"></div>';
  pager.append(el);
  const p = { c, el, scroll: el.querySelector('.scroll'), h: Object.fromEntries(['h1', '.t', '.c', '.r', '.mini'].map(k => [k, el.querySelector(k)])) };
  wireVertical(p);
  return p;
});

function render(p) {
  const r = p.r = report(p.c), keep = p.scroll.scrollTop, hs = p.scroll.querySelector('.hours')?.scrollLeft || 0;
  p.h.h1.textContent = r.name;
  p.h['.t'].innerHTML = `${r.temp}<i>°</i>`;
  p.h['.c'].textContent = r.cond;
  p.h['.r'].innerHTML = `<span>${t.hi}:${r.days[0].hi}°</span><span>${t.lo}:${r.days[0].lo}°</span>`;
  p.h['.mini'].textContent = `${r.temp}°  |  ${r.cond}`;
  p.el.style.setProperty('--card', r.day > .5 ? (['cloudy', 'rain', 'snow', 'fog'].includes(r.c.sky) ? 'rgb(45 52 62 / .42)' : 'rgb(34 72 150 / .42)') : 'rgb(50 60 85 / .34)');
  p.scroll.innerHTML = body(r.c, r);
  p.scroll.scrollTop = keep; p.scroll.querySelector('.hours').scrollLeft = hs;
  peek(p);
}
const peek = p => { p.scroll.querySelector('.peek').textContent = trick.lockedCity ? named(trick.lockedCity)[0] : ''; };
const renderAll = () => { pages.forEach((p, i) => { p.c = cities[i]; render(p); }); dots(); };

/** Collapse the header on scroll, and hide the peek again once the finger lifts. */
function wireVertical(p) {
  const s = p.scroll, fade = (k, a, b) => { p.h[k].style.opacity = Math.max(0, Math.min(1, 1 - (s.scrollTop - a) / (b - a))); };
  let touching = false, timer;
  const settle = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const rest = s.scrollHeight - s.clientHeight - 106;      // peek height + its margin
      if (!touching && rest > 0 && s.scrollTop > rest + 1) s.scrollTo({ top: rest, behavior: 'smooth' });
    }, 90);
  };
  s.addEventListener('scroll', () => {
    fade('.r', 5, 40); fade('.c', 30, 65); fade('.t', 62, 135);
    p.h['.mini'].style.opacity = Math.max(0, Math.min(1, (s.scrollTop - 150) / 40));
    p.h.h1.style.transform = p.h['.mini'].style.transform = `translateY(${-Math.min(38, Math.max(0, s.scrollTop) * .3)}px)`;
    settle();
  }, { passive: true });
  s.addEventListener('touchstart', () => { touching = true; clearTimeout(timer); }, { passive: true });
  for (const e of ['touchend', 'touchcancel']) s.addEventListener(e, () => { touching = false; settle(); }, { passive: true });
  s.addEventListener('click', e => {
    const row = e.target.closest('.day');
    if (row && p === pages[0] && trick.force(+row.dataset.wd, p.c.id)) renderAll();
  });
}

const position = () => Math.max(0, Math.min(ids.length - 1, pager.scrollLeft / (pager.clientWidth || 1)));
let moving;
pager.addEventListener('scroll', () => {
  const i = Math.round(position());
  if (i !== page) { page = i; dots(); }
  clearTimeout(moving);
  moving = setTimeout(() => { moving = null; }, 120);
  requestDraw();
}, { passive: true });
function goTo(i) { page = i; pager.scrollTo({ left: i * pager.clientWidth, behavior: 'instant' }); dots(); requestDraw(); }
function dots() { document.querySelectorAll('#dots i').forEach((d, i) => { d.classList.toggle('on', i === page); d.classList.toggle('set', trick.phase === 'forced' && i === (trick.day || 7)); }); }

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
  const b = p.slice(3, 6).map(v => Math.round(v * 255 * .86 + 8));
  $('#bar').style.setProperty('--barbg', `rgb(${b.join(' ')} / .93)`);
  behind(`rgb(${b.join(' ')})`);
}

/* ---------- The clock behind the trick ---------- */
function beat() {
  trick.show(open || document.hidden || moving ? null : ids[page]);
  if (trick.tick()) { dots(); pages.forEach(p => (p.c.id === trick.lockedCity ? peek(p) : render(p))); }   // the dot dimming again is the sign that a city is locked
}
setInterval(beat, 200);
let minute = new Date().getMinutes();
setInterval(() => { const m = new Date().getMinutes(); if (m !== minute && !moving) { minute = m; renderAll(); } }, 1000);
document.addEventListener('visibilitychange', () => { beat(); if (!document.hidden) { renderAll(); requestDraw(); } });

/* ---------- Live weather ---------- */
let fresh = null, asking = false, tried = 0;
const calm = () => trick.phase === 'idle' && !moving;
function useLive(data) { live = data; fresh = null; write('live', data); seat(); }
const wish = () => `${cfg.lo}/${cfg.hi}`, unfit = () => live?.wish !== wish();
/** New numbers only appear between performances. A forecast that changed mid-trick would give it away. */
async function refresh(force = false) {
  if (!cfg.live || asking || !navigator.onLine) return;
  if (!force && (trick.phase !== 'idle' || Date.now() - tried < 6e4 || (!unfit() && Date.now() - (live?.at || 0) < 18e5))) return;
  asking = true; tried = Date.now();
  try {
    // Look for better cities twice a day, or at once when the force values change
    let choice = { ids: live?.ids, off: live?.off, wish: live?.wish, chosen: live?.chosen };
    if (unfit() || !choice.ids || Date.now() - choice.chosen > 432e5) {
      const goal = wish(), { ids: seven, off } = pick(await fetchPool(POOL), { lo: cfg.lo, hi: cfg.hi }, live?.ids?.slice(1));
      choice = { ids: [HOME.id, ...seven], off, wish: goal, chosen: Date.now() };
    }
    fresh = { ...await fetchLive(choice.ids.map(id => byId[id])), ...choice };
  } catch { /* keep what we have */ }
  asking = false; settleLive();
  if (open === 'settings') drawSettings();
}
function settleLive() { if (fresh && calm()) { useLive(fresh); renderAll(); requestDraw(); if (open === 'settings') drawSettings(); if (open === 'list') openList(); } }
setInterval(() => { settleLive(); refresh(); }, 5000);
addEventListener('online', () => refresh());
// Stored forecasts can run out while the app stays open
setInterval(() => { if (calm() && cities !== CITIES && !cities.every(alive)) { seat(); renderAll(); } }, 6e4);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

/* ---------- Screens ---------- */
function show(name) { open = name; for (const s of ['list', 'settings']) $(`#${s}`).classList.toggle('off', s !== name && !(name === 'settings' && s === 'list')); if (name) behind('#000'); requestDraw(); beat(); }
function restart() { trick.reset(); if (fresh) useLive(fresh); renderAll(); pages.forEach(p => { p.scroll.scrollTop = 0; }); goTo(0); }

let forcedAt = 0;
$('#b-list').onclick = () => {
  // On city 1-7 this button silently enters the weekday: Monday is the first dot, Sunday the last
  if (trick.phase === 'idle' && page > 0) { trick.force(page % 7, ids[page]); forcedAt = Date.now(); renderAll(); return; }
  if (Date.now() - forcedAt < 1200) return;      // a double tap must not open the list
  openList();
};

function openList() {
  const locked = trick.lockedCity, order = trick.order(ids);
  $('#list').innerHTML = `<div class="scroll"><div class="topline"><button id="b-more" aria-label="More">${ui.more}</button></div><div class="big-title">${t.weather}</div><div class="find">${ui.search}${t.search}</div>
    ${order.map(id => { const r = pages[ids.indexOf(id)].r; return `<button class="card-city" data-id="${id}"><canvas width="720" height="234"></canvas><span class="n">${r.name}</span><span class="s">${r.country}</span><span class="d">${r.brief}</span><span class="t">${r.temp}<i>°</i></span><span class="r">${t.hi}:${r.days[0].hi}°&nbsp; ${t.lo}:${r.days[0].lo}°</span></button>`; }).join('')}
    <div class="legal">${t.about}<br>${cfg.live ? `${t.source}<br>` : ''}${t.maps}</div></div>`;
  document.querySelectorAll('.card-city').forEach(b => {
    const i = ids.indexOf(b.dataset.id), p = pages[i].r.params;
    b.style.background = `rgb(${p.slice(3, 6).map(v => Math.round(v * 255)).join(' ')})`;
    sky.thumb(p, 60 + i * 37, b.querySelector('canvas'));
    b.onclick = () => {
      if (locked && b.dataset.id !== locked) return;    // only the third card works, and it resets
      if (locked) restart(); else goTo(i);
      show(null);
    };
  });
  $('#b-more').onclick = () => { drawSettings(); show('settings'); };
  show('list');
}

/* ---------- Settings ---------- */
function menu(options, value, pick) {
  const m = $('#menu');
  m.innerHTML = `<div class="scroll">${options.map(([v, label, icon]) => `<button class="${v === value ? 'on' : ''}">${label}${icon || ''}</button>`).join('')}</div>`;
  m.hidden = false;
  m.onclick = e => { const b = e.target.closest('button'); m.hidden = true; if (b) pick(options[[...b.parentNode.children].indexOf(b)][0]); };
  const on = m.querySelector('.on'); if (on) on.parentNode.scrollTop = on.offsetTop - on.parentNode.offsetTop - 100;
}
const choose = (options, key, after) => menu(options, cfg[key], v => { cfg[key] = v; after?.(v); saveCfg(); t = dict(cfg.lang); document.documentElement.lang = cfg.lang; drawSettings(); renderAll(); if (key === 'lo' || key === 'hi') refresh(true); });
let expanded = false;
function drawSettings() {
  const row = (id, icon, label, value = '', cls = '') => `<button data-k="${id}" class="${cls}"><span class="ic">${icon ? ui[icon] : ''}</span><span class="lb">${label}</span><span class="vl">${value}</span><span class="chv">${ui.chev}</span></button>`;
  const tip = suggest(current(cities[0]).days);
  let note = '';
  if (cfg.live && unfit() && navigator.onLine) note = t.choosing;
  else if (cities !== CITIES) {
    const [worst, off] = Object.entries(live.off).sort((a, b) => b[1] - a[1])[0];
    note = `${t.fits.replace('{f}', live.wish.replace('/', '° / ') + '°').replace('{list}', ids.slice(1).map(id => named(id)[0]).join(', '))}${off > 5 ? ` ${t.weak.replace('{city}', named(worst)[0]).replace('{n}', Math.round(off))}` : ''} ${t.updated}: ${new Date(live.at).toLocaleString(cfg.lang, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`;
  }
  const el = $('#settings'), top = el.querySelector('.scroll')?.scrollTop || 0;
  el.innerHTML = `<div class="scroll"><button class="backlink" data-k="back">${ui.back}${t.back}</button><div class="big-title">${t.settings}</div>
    <div class="group">${row('lang', 'globe', t.language, t.lang)}${row('today', 'calendar', t.today, cfg.today === null ? t.auto : t.days[cfg.today])}${row('values', 'temp', t.values, expanded ? '' : `${cfg.lo}° / ${cfg.hi}°`)}
      ${expanded ? row('lo', '', t.min, `${cfg.lo}°`, 'sub') + row('hi', '', t.max, `${cfg.hi}°`, 'sub') : ''}${row('icon', 'cloudr', t.icon, weather(cfg.icon))}${row('lock', 'timer', t.lock, t.seconds(cfg.lock))}</div>
    <div class="group"><button data-k="live"><span class="ic">${ui.cloudr}</span><span class="lb">${t.live}</span><span class="sw ${cfg.live ? 'on' : ''}"></span></button>${row('suggest', 'temp', t.suggested, `${tip.lo}° / ${tip.hi}°`)}</div><div class="note">${t.based.replace('{home}', named(HOME.id)[0])}${note ? `<br>${note}` : ''}</div>
    <button class="resetb" data-k="reset">${t.reset}</button></div>`;
  el.firstChild.scrollTop = top;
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
  if (k === 'lock') return choose([5, 8, 10, 15, 20].map(n => [n, t.seconds(n)]), 'lock');
  if (k === 'live') { cfg.live = !cfg.live; saveCfg(); if (trick.phase !== 'idle') trick.reset(); seat(); renderAll(); refresh(true); return drawSettings(); }
  if (k === 'suggest') { Object.assign(cfg, suggest(current(cities[0]).days)); saveCfg(); renderAll(); refresh(true); return drawSettings(); }
  if (k === 'reset') { restart(); show(null); }
};

/* ---------- Start ---------- */
$('#b-map').innerHTML = ui.map; $('#b-list').innerHTML = ui.list;
$('#dots').innerHTML = ids.map((_, i) => `<i>${i ? '' : ui.loc}</i>`).join('');
document.documentElement.lang = cfg.lang;
renderAll(); fit(); dots();
goTo(trick.lockedCity ? ids.indexOf(trick.lockedCity) : 0);
addEventListener('resize', () => { fit(); goTo(page); });
addEventListener('pageshow', () => { fit(); requestDraw(); });
document.addEventListener('gesturestart', e => e.preventDefault());
requestAnimationFrame(frame);
refresh();
indexedDB?.deleteDatabase?.(ID);   // pictures stored by the first version

if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then(r => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
  let done = false;
  // Take an update only between performances
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done && trick.phase === 'idle' && !open) { done = true; location.reload(); } });
}
