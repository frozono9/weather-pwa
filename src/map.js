/* Full-screen weather map: OpenStreetMap tiles you can drag and pinch, under a colour layer drawn from live data. */
import { ui } from './icons.js';
import { fetchGrid } from './live.js';

const px = (lat, lon) => [(lon + 180) / 360, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2];
const back = (x, y) => [Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI, ((x % 1 + 1) % 1) * 360 - 180];
const SCALES = {
  temp: { icon: 'temp', unit: '°', stops: [[-40, 70, 40, 110], [-15, 80, 90, 210], [0, 70, 160, 240], [8, 110, 215, 215], [15, 165, 220, 120], [22, 250, 220, 80], [28, 250, 165, 60], [35, 240, 90, 60], [50, 150, 20, 40]], marks: [50, 30, 15, 0, -15, -40] },
  rain: { icon: 'drop', unit: '', stops: [[0, 235, 240, 245], [.2, 170, 215, 250], [1, 90, 170, 250], [4, 40, 100, 230], [10, 120, 60, 200]], marks: [10, 4, 1, 0] },
  wind: { icon: 'wind', unit: '', stops: [[0, 225, 235, 240], [10, 160, 225, 215], [25, 80, 200, 190], [45, 70, 130, 220], [80, 140, 60, 190]], marks: [80, 45, 25, 10, 0] },
};
const color = (stops, v) => { let i = stops.findIndex(s => s[0] >= v); if (i < 1) i = i ? stops.length - 1 : 1; const a = stops[i - 1], b = stops[i], k = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k)); };
const NX = 7, NY = 11;

export function createMap(el, { close, pick, menu }) {
  let x = .5, y = .4, z = 5, layer = 'temp', spots = [], t, tiles = new Map(), field = null, loading = 0, timer, pins, land, veil;
  const wide = () => el.clientWidth || innerWidth, high = () => el.clientHeight || innerHeight;

  function draw() {
    const size = 256 * 2 ** z, iz = Math.max(2, Math.min(12, Math.round(z + .35))), n = 2 ** iz, ts = size / n, w = wide(), h = high();
    y = Math.max(h / 2 / size, Math.min(1 - h / 2 / size, y));
    const ox = w / 2 - x * size, oy = h / 2 - y * size, need = new Set();
    for (let i = Math.floor(-ox / ts); i * ts + ox < w; i++) for (let j = Math.max(0, Math.floor(-oy / ts)); j * ts + oy < h && j < n; j++) {
      const key = `${iz}/${i}/${j}`; need.add(key);
      let im = tiles.get(key);
      if (!im) { im = new Image(); im.alt = ''; im.onload = () => { im.style.opacity = 1; }; im.src = `https://tile.openstreetmap.org/${iz}/${(i % n + n) % n}/${j}.png`; tiles.set(key, im); land.append(im); }
      im.style.width = im.style.height = `${ts + .6}px`; im.style.transform = `translate3d(${i * ts + ox}px,${j * ts + oy}px,0)`;
    }
    for (const [k, im] of tiles) if (!need.has(k)) { im.remove(); tiles.delete(k); }
    if (field) { const b = field.box; veil.style.cssText = `width:${(b[2] - b[0]) * size}px;height:${(b[3] - b[1]) * size}px;transform:translate3d(${b[0] * size + ox}px,${b[1] * size + oy}px,0)`; }
    [...pins.children].forEach((p, i) => { const [sx, sy] = spots[i].at; p.style.transform = `translate3d(${sx * size + ox}px,${sy * size + oy}px,0) translate(-50%,-50%)`; });
    clearTimeout(timer); timer = setTimeout(survey, 450);
  }
  /** Ask for a grid a little larger than the screen, only when the current one no longer covers it. */
  async function survey() {
    const size = 256 * 2 ** z, hw = wide() / 2 / size, hh = high() / 2 / size;
    if (field && x - hw >= field.box[0] && x + hw <= field.box[2] && y - hh >= field.box[1] && y + hh <= field.box[3] && z - field.z < 1.3) return;
    const id = ++loading, box = [x - hw * 1.7, Math.max(.02, y - hh * 1.5), x + hw * 1.7, Math.min(.98, y + hh * 1.5)], at = z, pts = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) pts.push(back(box[0] + (box[2] - box[0]) * (i + .5) / NX, box[1] + (box[3] - box[1]) * (j + .5) / NY));
    try { const data = await fetchGrid(pts); if (id === loading) { field = { box, data, z: at }; paint(); draw(); } } catch { /* plain map without a connection */ }
  }
  function paint() {
    if (!field) return;
    let a = document.createElement('canvas'); a.width = NX; a.height = NY;
    const c = a.getContext('2d'), im = c.createImageData(NX, NY);
    field.data.forEach((d, i) => { im.data.set([...color(SCALES[layer].stops, d[layer]), 255], i * 4); });
    c.putImageData(im, 0, 0);
    for (const k of [4, 4]) { const b = document.createElement('canvas'); b.width = a.width * k; b.height = a.height * k; const q = b.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, b.width, b.height); a = b; }
    veil.width = a.width; veil.height = a.height; veil.getContext('2d').drawImage(a, 0, 0);
  }
  function legend() {
    const S = SCALES[layer], [lo, hi] = [S.marks.at(-1), S.marks[0]], stops = S.marks.map((m, i) => `rgb(${color(S.stops, m).join(' ')}) ${i / (S.marks.length - 1) * 100}%`);
    el.querySelector('.legend').innerHTML = `<b>${t.views[layer][0]}</b><div><i style="background:linear-gradient(${stops.join()})"></i><p>${S.marks.map(m => `<span>${m}${S.unit}</span>`).join('')}</p></div>`;
    return [lo, hi];
  }

  /* Drag with one finger, pinch with two, double-tap to zoom */
  const touches = new Map(); let last = 0, moved = 0;
  const zoomAt = (cx, cy, dz) => { const s0 = 256 * 2 ** z, nz = Math.max(2.5, Math.min(10, z + dz)), s1 = 256 * 2 ** nz, dx = cx - wide() / 2, dy = cy - high() / 2; x += dx / s0 - dx / s1; y += dy / s0 - dy / s1; z = nz; };
  function down(e) { if (e.target.closest('button')) return; touches.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; }
  function move(e) {
    const p = touches.get(e.pointerId); if (!p) return;
    const size = 256 * 2 ** z, now = [e.clientX, e.clientY], other = [...touches].find(([k]) => k !== e.pointerId)?.[1];
    if (other) { const d = q => Math.hypot(q[0] - other[0], q[1] - other[1]); zoomAt((now[0] + other[0]) / 2, (now[1] + other[1]) / 2, Math.log2(Math.max(20, d(now)) / Math.max(20, d(p)))); }
    const share = other ? .5 : 1; x -= (now[0] - p[0]) * share / size; y -= (now[1] - p[1]) * share / size;
    moved += Math.hypot(now[0] - p[0], now[1] - p[1]); touches.set(e.pointerId, now); draw();
  }
  function up(e) {
    if (!touches.delete(e.pointerId) || moved > 8 || e.type === 'pointercancel') return;
    if (Date.now() - last < 320) { zoomAt(e.clientX, e.clientY, 1); draw(); last = 0; } else last = Date.now();
  }
  el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, -e.deltaY / 300); draw(); }, { passive: false });

  const go = s => { [x, y] = s.at; z = 5.5; draw(); };
  return {
    open(list, id, words) {
      t = words; spots = list.map(s => ({ ...s, at: px(s.lat, s.lon) })); field = null; loading++; tiles = new Map(); touches.clear();
      el.innerHTML = `<div class="land"></div><canvas class="veil"></canvas><div class="pins">${spots.map(s => `<button data-id="${s.id}" class="${s.id === id ? 'main' : ''}"><b>${s.temp}${s.id === id ? '°' : ''}</b>${s.id === id ? `<small>${s.lo}<em>${s.hi}</em></small>` : ''}<span>${s.name}</span></button>`).join('')}</div>
        <button class="glass x" data-do="close" aria-label="Close">${ui.close}</button><div class="legend glass"></div>
        <div class="tools"><div class="glass"><button data-do="layers" aria-label="Layers">${ui.layers}</button><button data-do="home" aria-label="My Location">${ui.arrow}</button></div><button class="glass" data-do="cities" aria-label="Cities">${ui.list}</button></div><div class="credit">© OpenStreetMap</div>`;
      land = el.querySelector('.land'); veil = el.querySelector('.veil'); pins = el.querySelector('.pins');
      legend(); go(spots.find(s => s.id === id));
    },
    act(e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.id) return pick(b.dataset.id);
      ({ close, home: () => go(spots[0]), cities: () => menu(spots.map(s => [s.id, s.name]), null, id => go(spots.find(s => s.id === id))),
        layers: () => menu(Object.keys(SCALES).map(k => [k, t.views[k][0], ui[SCALES[k].icon]]), layer, k => { layer = k; legend(); paint(); draw(); }) })[b.dataset.do]();
    },
    redraw: () => land && draw(),
  };
}
