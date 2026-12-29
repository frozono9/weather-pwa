/* The detail sheet that opens from any card: ten days to choose from, a chart you can drag along, and a summary. */
import { weather, ui } from './icons.js';
import { clock } from './i18n.js';

const range = a => [Math.min(...a), Math.max(...a)];
export const KINDS = {
  cond: { icon: 'cloudr', of: h => h.temp, unit: '°', color: ['var(--hot)', 'var(--mild)', 'var(--cool)'] },
  rain: { icon: 'drop', of: h => h.pop, unit: '%', span: [0, 100], color: ['#64d2ff', '#40a9ff', '#0a84ff'] },
  wind: { icon: 'wind', of: h => h.wind, also: h => h.gust, unit: ' km/h', floor: 0, color: ['#30e0c8', '#30d5c8', '#20b8c8'] },
  uv: { icon: 'uv', of: h => h.uv, unit: '', span: [0, 11], color: ['#bf5af2', 'var(--hot)', '#30d158'] },
  hum: { icon: 'hum', of: h => h.hum, unit: '%', span: [0, 100], color: ['#40c8e0', '#40c8e0', '#30a0c0'] },
  feels: { icon: 'temp', of: h => h.feels, unit: '°', color: ['var(--hot)', 'var(--mild)', 'var(--cool)'] },
};
const W = 344, H = 210, TOP = 34, BOT = 186, RIGHT = 306;

function chart(kind, hours, lang, now) {
  const K = KINDS[kind], v = hours.map(K.of), w = K.also ? hours.map(K.also) : null;
  let [a, b] = K.span || range([...v, ...(w || [])]);
  if (!K.span) { const pad = Math.max(2, (b - a) * .25); a = K.floor ?? Math.floor(a - pad); b = Math.ceil(b + pad); }
  const x = i => i / 24 * RIGHT, y = n => BOT - (n - a) / (b - a || 1) * (BOT - TOP);
  const smooth = s => { const e = s.map((n, i) => ((s[i - 1] ?? n) + 2 * n + (s[i + 1] ?? n)) / 4), p = [...e, e[23]].map((n, i) => [x(i), y(n)]); return p.slice(1).reduce((d, q, i) => { const o = p[i], m = (o[0] + q[0]) / 2; return `${d}C${m} ${o[1]} ${m} ${q[1]} ${q[0]} ${q[1]}`; }, `M${p[0]}`); };
  const line = smooth(v), marks = [0, 1, 2, 3, 4].map(i => a + (b - a) * i / 4);
  const [g1, g2] = K.span ? [TOP, BOT] : [y(Math.max(...v)), y(Math.min(...v)) + 1];   // colours follow the values, not the shape of the line
  const small = K.unit.trim() === 'km/h' ? '' : K.unit;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${g1}" y2="${g2}">${K.color.map((c, i) => `<stop offset="${i / 2}" style="stop-color:${c}"/>`).join('')}</linearGradient><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop style="stop-color:${K.color[1]}" stop-opacity=".45"/><stop offset="1" style="stop-color:${K.color[2]}" stop-opacity=".08"/></linearGradient></defs>
    ${marks.map(m => `<path d="M0 ${y(m)}H${RIGHT}" class="gl"/><text x="${RIGHT + 6}" y="${y(m) + 4}">${Math.round(m)}${small}</text>`).join('')}
    ${[0, 6, 12, 18].map(h => `<path d="M${x(h)} ${TOP - 12}V${BOT}" class="gl d"/><text x="${x(h) + 3}" y="${H - 6}">${clock(lang, h * 60, false, false)}</text>`).join('')}
    ${w ? `<path d="${smooth(w)}L${RIGHT} ${BOT}H0Z" fill="${K.color[0]}" opacity=".22"/>` : ''}
    <path d="${line}L${RIGHT} ${BOT}H0Z" fill="url(#f)"/><path d="${line}" fill="none" stroke="url(#g)" stroke-width="3.5" stroke-linecap="round"/>
    ${now == null ? '' : `<rect x="0" y="${TOP - 12}" width="${x(now)}" height="${BOT - TOP + 12}" class="past"/>`}
    <g class="cur" ${now == null ? 'visibility="hidden"' : ''}><path class="cl" d="M0 ${TOP - 12}V${BOT}"/><circle r="5.5"/></g></svg>`
    + (kind === 'cond' ? `<div class="icons">${hours.filter((_, i) => i % 3 === 1).map(h => weather(h.icon)).join('')}</div>` : '');
}

/** Builds and runs the sheet. `r` is a city report; `k` the day to open on. */
export function createSheet(el, { menu }) {
  let state = null;
  const box = document.createElement('div'); box.className = 'sheet'; el.append(box);
  const close = () => { if (!state) return; state = null; el.classList.remove('up'); };
  const head = (icon, title, sub = '') => `<div class="sh"><i></i><h3>${ui[icon] || ''}${title}</h3>${sub ? `<p>${sub}</p>` : ''}<button class="x glass" data-x aria-label="Close">${ui.close}</button></div>`;

  function days() {
    const { r, t, lang, kind, k } = state, K = KINDS[kind], hrs = r.hoursFor(k), v = hrs.map(K.of), [a, b] = range(v), d = r.days[k];
    const name = k ? t.full[(r.today + k) % 7] : t.todayRow, mm = Math.round(hrs.reduce((s, h) => s + h.wet, 0)), top = Math.max(...hrs.map(h => h.pop));
    const now = k ? null : r.minutes / 60, at = k ? null : hrs[Math.floor(now)];
    const big = {
      cond: () => (k ? `${weather(d.icon)}<b>${d.hi}°</b><b class="dim">${d.lo}°</b>` : `${weather(r.hours[0].icon)}<b>${r.temp}°</b>`),
      rain: () => `<b>${mm} mm</b>`, wind: () => `<b>${at ? at.wind : `${a}–${b}`}</b><em>km/h</em>`,
      uv: () => `<b>${at ? at.uv : b}</b><em>${t.uvLevels[(at ? at.uv : b) < 3 ? 0 : (at ? at.uv : b) < 6 ? 1 : 2]}</em>`,
      hum: () => `<b>${at ? at.hum : Math.round(v.reduce((s, x) => s + x, 0) / 24)}%</b>`, feels: () => `<b>${at ? r.feels : `${b}°`}${at ? '°' : ''}</b>`,
    }[kind]();
    const sub = { cond: `${t.hi}:${d.hi}° ${t.lo}:${d.lo}°`, rain: `${top}%`, wind: `${t.gusts}: ${Math.max(...hrs.map(h => h.gust))} km/h`, uv: '', hum: at ? t.dew(r.dew) : '', feels: `${t.hi}:${b}° ${t.lo}:${a}°` }[kind];
    const text = { cond: () => t.sums.cond(name, d.lo, d.hi), rain: () => t.sums.rain(name, mm, top), wind: () => t.sums.wind(name, a, b, Math.max(...hrs.map(h => h.gust))), uv: () => t.sums.uv(name, b), hum: () => t.sums.hum(name, Math.round(v.reduce((s, x) => s + x, 0) / 24)), feels: () => t.sums.feels(name, a, b) }[kind]();
    const date = new Date(`${r.date}T12:00:00Z`), on = i => new Date(+date + i * 864e5);
    const long = on(k).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    box.innerHTML = `${head(KINDS[kind].icon, t.views[kind][0], r.name)}<div class="scroll body">
      <div class="strip">${r.days.map((_, i) => `<button data-k="${i}" class="${i === k ? 'on' : ''} ${i ? '' : 'now'}"><span>${t.days[(r.today + i) % 7].slice(0, lang === 'en' ? 1 : 2)}</span><b>${on(i).getUTCDate()}</b></button>`).join('')}</div>
      <div class="date">${long}</div>
      <div class="read"><div><div class="bg">${big}</div><div class="sb">${sub}</div></div><button class="kind glass" data-kind aria-label="${t.views[kind][0]}">${ui[KINDS[kind].icon]}${ui.updown}</button></div>
      ${chart(kind, hrs, lang, now)}
      ${kind === 'cond' ? `<h4>${t.views.rain[0]}</h4>${chart('rain', hrs, lang, now).replace(/id="g"/, 'id="g2"').replace(/id="f"/, 'id="f2"').replace(/url\(#g\)/g, 'url(#g2)').replace(/url\(#f\)/g, 'url(#f2)')}` : ''}
      <h4>${t.summary}</h4><div class="panel">${text}</div></div>`;
    const strip = box.querySelector('.strip'), sel = strip.querySelector('.on'); strip.scrollLeft = sel.offsetLeft - strip.clientWidth / 2 + 20;
    box.querySelectorAll('.chart').forEach((c, i) => wire(c, i ? 'rain' : kind, hrs, now));
  }
  /** Drag along a chart to read any hour. */
  function wire(svg, kind, hrs, now) {
    const cur = svg.querySelector('.cur'), K = KINDS[kind], read = box.querySelector('.read'), was = read.innerHTML, { lang } = state;
    const vals = hrs.map(K.of), path = svg.querySelector('path[stroke]'), len = path.getTotalLength();
    const put = f => { let lo = 0, hi = len; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; path.getPointAtLength(m).x < f / 24 * RIGHT ? lo = m : hi = m; } const p = path.getPointAtLength(lo); cur.removeAttribute('visibility'); cur.setAttribute('transform', `translate(${p.x} 0)`); cur.lastElementChild.setAttribute('cy', p.y); };
    if (now != null) put(now);
    let on = false;
    const move = e => { const b = svg.getBoundingClientRect(), f = Math.max(0, Math.min(23.9, (e.clientX - b.left) / b.width * W / RIGHT * 24)), h = hrs[Math.floor(f)]; put(f); read.firstElementChild.innerHTML = `<div class="bg">${kind === 'cond' ? weather(h.icon) : ''}<b>${vals[Math.floor(f)]}${K.unit}</b></div><div class="sb">${clock(lang, Math.floor(f) * 60, true)}</div>`; };
    svg.addEventListener('pointerdown', e => { on = true; svg.setPointerCapture(e.pointerId); move(e); });
    svg.addEventListener('pointermove', e => { if (on) move(e); });
    for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { on = false; read.innerHTML = was; if (now != null) put(now); else cur.setAttribute('visibility', 'hidden'); });
  }
  function plain() {
    const { r, t, lang, kind } = state;
    if (kind === 'aqi') {
      const names = ['PM2.5', 'PM10', 'O₃', 'NO₂', 'SO₂', 'CO'], n = r.c.aqi, lv = n <= 50 ? 0 : n <= 100 ? 1 : 2;
      box.innerHTML = `${head('air', t.air, r.name)}<div class="scroll body"><div class="read"><div><div class="bg"><b>${n}</b></div><div class="sb">${t.airLevels[lv]}</div></div></div><div class="scale"><u style="left:${Math.min(97, n / 3)}%"></u></div>
        <h4>${t.healthTitle}</h4><div class="panel">${t.health[lv]}</div>${r.c.parts ? `<h4>${t.pollutants}</h4><div class="panel rows">${names.map((x, i) => (r.c.parts[i] == null ? '' : `<p><span>${x}</span><span>${Math.round(r.c.parts[i])} μg/m³</span></p>`)).join('')}</div>` : ''}</div>`;
    } else if (kind === 'sun') {
      const len = r.sun.set - r.sun.rise, up = r.minutes >= r.sun.rise && r.minutes < r.sun.set;
      box.innerHTML = `${head('rise', `${t.sunrise} · ${t.sunset}`, r.name)}<div class="scroll body"><div class="read"><div><div class="bg"><b>${clock(lang, up ? r.sun.set : r.sun.rise, true)}</b></div><div class="sb">${up ? t.sunset : t.sunrise}</div></div></div>
        <div class="panel rows"><p><span>${t.sunrise}</span><span>${clock(lang, r.sun.rise, true)}</span></p><p><span>${t.sunset}</span><span>${clock(lang, r.sun.set, true)}</span></p><p><span>${t.daylight}</span><span>${t.hm(Math.floor(len / 60), len % 60)}</span></p></div></div>`;
    } else if (kind === 'vis') {
      box.innerHTML = `${head('eye', t.vis, r.name)}<div class="scroll body"><div class="read"><div><div class="bg"><b>${r.vis} km</b></div></div></div><div class="panel">${t.visText[r.vis >= 20 ? 0 : r.vis >= 8 ? 1 : 2]}</div></div>`;
    } else {
      box.innerHTML = `${head('info', t.aboutData)}<div class="scroll body"><div class="panel"><p>${t.source}</p><p>${t.maps}</p></div></div>`;
    }
  }
  const draw = () => (KINDS[state.kind] ? days() : plain());

  el.addEventListener('click', e => {
    if (!state) return;
    if (e.target === el || e.target.closest('[data-x]')) return close();
    const day = e.target.closest('.strip button');
    if (day) { state.k = +day.dataset.k; draw(); }
    if (e.target.closest('[data-kind]')) menu(Object.keys(KINDS).map(x => [x, state.t.views[x][0], ui[KINDS[x].icon]]), state.kind, x => { if (state) { state.kind = x; draw(); } });
  });
  // Pull the sheet down to close it
  let from = null;
  box.addEventListener('touchstart', e => { const b = box.querySelector('.body'); if (e.target.closest('.sh') || (b.scrollTop <= 0 && !e.target.closest('.chart,.strip'))) from = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchmove', e => { if (from === null) return; const d = e.touches[0].clientY - from; if (d < 0 && !e.target.closest('.sh')) { from = null; box.style.transform = ''; return; } box.style.transition = 'none'; box.style.transform = `translateY(${Math.max(0, d)}px)`; }, { passive: true });
  box.addEventListener('touchend', e => { if (from === null) return; const d = e.changedTouches[0].clientY - from; from = null; box.style.transition = box.style.transform = ''; if (d > 110) close(); });

  return {
    open(kind, r, k, t, lang) { state = { kind, r, k, t, lang }; draw(); el.classList.add('up'); },
    close, get isOpen() { return !!state; },
  };
}
