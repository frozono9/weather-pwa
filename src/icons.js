/* Hand-drawn weather and interface icons (inline SVG). */
const rays = (cx, cy, r1, r2, n = 8) => Array.from({ length: n }, (_, i) => {
  const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a);
  return `M${(cx + c * r1).toFixed(2)} ${(cy + s * r1).toFixed(2)}L${(cx + c * r2).toFixed(2)} ${(cy + s * r2).toFixed(2)}`;
}).join('');
const Y = '#ffd53d', B = '#5ac8fa';
const cloud = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" fill="#fff" d="M7.2 19.5A5.7 5.7 0 0 1 6.6 8.2 8.2 8.2 0 0 1 22 7.1a6.3 6.3 0 0 1 1.1 12.4z"/>`;
const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${Y}"/><path d="${rays(x, y, r * 1.45, r * 1.95)}" stroke="${Y}" stroke-width="${r * .34}" stroke-linecap="round"/>`;
const moon = (x, y, k, f = '#fff') => `<path transform="translate(${x} ${y}) scale(${k})" fill="${f}" d="M9.4.6A9.6 9.6 0 1 0 19.4 13 8 8 0 0 1 9.4.6z"/>`;
const drops = (pts, len, w = 1.6) => `<path stroke="${B}" stroke-width="${w}" stroke-linecap="round" d="${pts.map(([x, y]) => `M${x} ${y}l${-len * .45} ${len}`).join('')}"/>`;
const W = {
  sun: sun(16, 16, 5.6),
  moon: moon(6.5, 6, 1),
  cs: sun(21.5, 11, 4.3) + `<g stroke="rgba(0,0,0,0)">${cloud(0.5, 7, .92)}</g>`,
  cm: moon(17, 3.5, .62) + cloud(0.5, 7, .92),
  lr: cloud(1.8, 1.5, 1) + drops([[10, 24], [16, 24], [22, 24], [13, 28], [19, 28]], 1.6, 1.8),
  hr: cloud(1.8, 0, 1) + drops([[9.5, 22.5], [14, 22.5], [18.5, 22.5], [23, 22.5]], 7, 1.7),
  cloud: cloud(1.2, 3.5, 1),
  snow: cloud(1.8, 1, 1) + `<path stroke="#fff" stroke-width="2.6" stroke-linecap="round" d="M9 24.5h.01M15.5 24.5h.01M22 24.5h.01M12.2 28.8h.01M18.8 28.8h.01"/>`,
  th: cloud(1.8, 1, 1) + `<path fill="${Y}" d="M17.4 18.5l-5.2 6.6h3.5l-1.6 5.6 5.7-7.2h-3.6z"/>`,
  scr: sun(22, 8.5, 3.9) + cloud(0.5, 3, .92) + drops([[8.5, 24], [14, 24], [19.5, 24]], 4.2, 1.7),
};
export const weather = id => `<svg class="wi" viewBox="0 0 32 32" fill="none">${W[id]}</svg>`;

const L = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ui = {
  map: L('<path d="M3 6.2l6-2.4 6 2.4 6-2.4v14l-6 2.4-6-2.4-6 2.4zM9 3.8v14M15 6.2v14"/>'),
  list: L('<path d="M8.5 5.5H21M8.5 12H21M8.5 18.5H21"/><path stroke-width="2.4" d="M3.6 5.5h.01M3.6 12h.01M3.6 18.5h.01"/>'),
  loc: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 2.4L2.2 10.6c-.9.4-.8 1.6.2 1.7l8.3.9.9 8.3c.1 1 1.4 1.1 1.7.2z"/></svg>',
  more: L('<circle cx="12" cy="12" r="9.5"/><path stroke-width="2.3" d="M7.7 12h.01M12 12h.01M16.3 12h.01"/>'),
  search: L('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'),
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
  globe: L('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>'),
  cloudr: L('<path d="M7 15a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1A3.6 3.6 0 0 1 17 15zM8 18l-1 2M12 18l-1 2M16 18l-1 2"/>'),
  timer: L('<circle cx="12" cy="13" r="8"/><path d="M12 9v4.5l2.5 1.5M10 2.5h4"/>'),
  photo: L('<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3.5 16.5l5-5 4 4 2.5-2.5 5.5 5"/><circle cx="15.5" cy="9" r="1.3"/>'),
  phone: L('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.8h3"/>'),
  target: L('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>'),
  share: L('<path d="M12 15V3M8.5 6L12 2.8 15.5 6M8 9.5H6v11h12v-11h-2"/>'),
  heart: L('<path d="M12 20S3.5 15 3.5 8.8A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8.5 2C20.5 15 12 20 12 20z"/>'),
  info: L('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path stroke-width="2.3" d="M12 7.8h.01"/>'),
  trash: L('<path d="M4 6.5h16M9 6V3.8h6V6M6 6.5l1 14h10l1-14M10 10v7M14 10v7"/>'),
  library: L('<rect x="3" y="8.5" width="18" height="11.5" rx="2"/><path d="M5 5.8h14M7 3.2h10"/>'),
};
