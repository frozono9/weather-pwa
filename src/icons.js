/* Hand-drawn weather and interface icons (inline SVG). */
const rays = (cx, cy, r1, r2, n = 8) => Array.from({ length: n }, (_, i) => {
  const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a);
  return `M${(cx + c * r1).toFixed(2)} ${(cy + s * r1).toFixed(2)}L${(cx + c * r2).toFixed(2)} ${(cy + s * r2).toFixed(2)}`;
}).join('');
const B = '#5ac8fa';
const cloud = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" class="wc" d="M7.2 19.5A5.7 5.7 0 0 1 6.6 8.2 8.2 8.2 0 0 1 22 7.1a6.3 6.3 0 0 1 1.1 12.4z"/>`;
const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" class="wy"/><path d="${rays(x, y, r * 1.45, r * 1.95)}" class="wr" stroke-width="${r * .34}" stroke-linecap="round"/>`;
const moon = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" class="wm" d="M9.4.6A9.6 9.6 0 1 0 19.4 13 8 8 0 0 1 9.4.6z"/>`;
const drops = (pts, len, w = 1.6) => `<path stroke="${B}" stroke-width="${w}" stroke-linecap="round" d="${pts.map(([x, y]) => `M${x} ${y}l${-len * .45} ${len}`).join('')}"/>`;
const W = {
  sun: sun(16, 16, 5.6),
  moon: moon(6.5, 6, 1),
  cs: sun(21.5, 11, 4.3) + `<g stroke="rgba(0,0,0,0)">${cloud(0.5, 7, .92)}</g>`,
  cm: moon(17, 3.5, .62) + cloud(0.5, 7, .92),
  lr: cloud(1.8, 1.5, 1) + drops([[10, 24], [16, 24], [22, 24], [13, 28], [19, 28]], 1.6, 1.8),
  hr: cloud(1.8, 0, 1) + drops([[9.5, 22.5], [14, 22.5], [18.5, 22.5], [23, 22.5]], 7, 1.7),
  cloud: cloud(1.2, 3.5, 1),
  snow: cloud(1.8, 1, 1) + `<path class="ws" stroke-width="2.6" stroke-linecap="round" d="M9 24.5h.01M15.5 24.5h.01M22 24.5h.01M12.2 28.8h.01M18.8 28.8h.01"/>`,
  th: cloud(1.8, 1, 1) + `<path class="wy" d="M17.4 18.5l-5.2 6.6h3.5l-1.6 5.6 5.7-7.2h-3.6z"/>`,
  scr: sun(22, 8.5, 3.9) + cloud(0.5, 3, .92) + drops([[8.5, 24], [14, 24], [19.5, 24]], 4.2, 1.7),
};
export const weather = id => `<svg class="wi" viewBox="0 0 32 32" fill="none">${W[id]}</svg>`;

const L = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ui = {
  map: L('<path d="M3 6.2l6-2.4 6 2.4 6-2.4v14l-6 2.4-6-2.4-6 2.4zM9 3.8v14M15 6.2v14"/>'),
  list: L('<path d="M8.5 5.5H21M8.5 12H21M8.5 18.5H21"/><path stroke-width="2.4" d="M3.6 5.5h.01M3.6 12h.01M3.6 18.5h.01"/>'),
  loc: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 2.4L2.2 10.6c-.9.4-.8 1.6.2 1.7l8.3.9.9 8.3c.1 1 1.4 1.1 1.7.2z"/></svg>',
  more: L('<circle cx="12" cy="12" r="9.5"/><path stroke-width="2.3" d="M7.7 12h.01M12 12h.01M16.3 12h.01"/>'),
  search: L('<circle cx="10.2" cy="10.2" r="6.9"/><path d="M15.4 15.4L20.6 20.6"/>', 'style="stroke-width:2.3"'),
  mic: L('<rect x="8.9" y="3.4" width="6.2" height="11" rx="3.1"/><path d="M6 11.2v.8a6 6 0 0 0 12 0v-.8M12 18v2.6M8.9 20.6h6.2"/>', 'class="mic"'),
  back: L('<path stroke-width="2.4" d="M15 4l-8 8 8 8"/>'),
  chev: L('<path stroke-width="2.2" d="M9 5l7 7-7 7"/>'),
  calendar: L('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v3M16 3v3"/>'),
  air: L('<path stroke-width="2.4" d="M12 4h.01M7 7h.01M17 7h.01M12 9.5h.01M4.5 12h.01M9.5 12h.01M14.5 12h.01M19.5 12h.01M12 14.5h.01M7 17h.01M17 17h.01M12 20h.01"/>'),
  temp: L('<path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0zM12 9v8"/>'),
  uv: L(`<circle cx="12" cy="12" r="3.8"/><path d="${rays(12, 12, 6.8, 9)}"/>`),
  rise: L('<path d="M3 18h18M6.5 14.5a5.5 5.5 0 0 1 11 0M12 3v4M9.8 5L12 3l2.2 2"/>'),
  wind: L('<path d="M3 9h11a2.7 2.7 0 1 0-2.5-3.7M3 13h15a2.7 2.7 0 1 1-2.5 3.7M3 17h7"/>'),
  drop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5S5.5 10 5.5 15a6.5 6.5 0 0 0 13 0c0-5-6.5-12.5-6.5-12.5z"/></svg>',
  hum: L('<path d="M3 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 12.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'),
  refresh: L('<path d="M20 11a8 8 0 10-2.3 6.3M20 4v7h-7"/>'),
  update: L('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9M8.2 13l3.8 3.8 3.8-3.8"/>'),
  globe: L('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>'),
  cloudr: L('<path d="M7 15a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1A3.6 3.6 0 0 1 17 15zM8 18l-1 2M12 18l-1 2M16 18l-1 2"/>'),
  timer: L('<circle cx="12" cy="13" r="8"/><path d="M12 9v4.5l2.5 1.5M10 2.5h4"/>'),
  dots: L('<path stroke-width="3" d="M5.5 12h.01M12 12h.01M18.5 12h.01"/>'),
  close: L('<path stroke-width="2.2" d="M6 6l12 12M18 6L6 18"/>'),
  updown: L('<path stroke-width="2.2" d="M8 9.5L12 5.5l4 4M8 14.5l4 4 4-4"/>'),
  layers: L('<path fill="currentColor" d="M12 3.6l8.6 4.6-8.6 4.6-8.6-4.6z"/><path fill="currentColor" d="M3.4 14.2l2.6-1.4 6 3.2 6-3.2 2.6 1.4-8.6 4.6z"/>'),
  arrow: L('<path d="M20.4 3.6L3.8 10.7l7.2 2.3 2.3 7.2z"/>'),
  eye: L('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  info: L('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path stroke-width="2.3" d="M12 7.8h.01"/>'),
  clouds: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 18.5a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.3 1.3A3.9 3.9 0 0 1 17.5 18.5z"/><path opacity=".7" d="M17 6.5a4 4 0 0 1 5.5 4.7 4 4 0 0 1-1.3 2 5.5 5.5 0 0 0-2.7-3.5A7 7 0 0 0 15.5 7z"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M6 4h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-5l-4.5 3.8V17H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm5 2.8v4.7h2V6.8zm0 6v2h2v-2z"/></svg>',
};
/** Yellow half sun with an arrow, for sunrise and sunset in the hourly row. */
export const horizon = up => `<svg class="wi" viewBox="0 0 32 32" fill="none" stroke="#ffd53d" stroke-width="2" stroke-linecap="round"><path d="M9.5 22a6.5 6.5 0 0 1 13 0z" fill="#ffd53d" stroke="none"/><path d="M5.5 21.5l-2-.3M26.5 21.5l2-.3M8 15.5l-1.6-1.3M24 15.5l1.6-1.3"/><path stroke="#fff" d="M4 25.5h24M16 5v6.5M${up ? '13.5 7.5L16 5l2.5 2.5' : '13.5 9L16 11.5 18.5 9'}"/></svg>`;
