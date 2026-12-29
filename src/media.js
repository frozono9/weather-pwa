/* Pictures for the Photos reveal. They stay on this phone, in IndexedDB. */
const DB = 'weather-pwa', STORE = 'media';
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
let db;
async function run(mode, fn) {
  db ||= open();
  const tx = (await db).transaction(STORE, mode), req = fn(tx.objectStore(STORE));
  return new Promise((ok, no) => { tx.oncomplete = () => ok(req?.result); tx.onerror = tx.onabort = () => no(tx.error); });
}
const put = (k, v) => run('readwrite', s => s.put(v, k));
const del = k => run('readwrite', s => s.delete(k));

async function shrink(file, max) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
// Raw bytes, not Blobs: WebKit refuses to store Blobs in some modes
const jpeg = c => new Promise((ok, no) => c.toBlob(b => (b ? ok(b.arrayBuffer()) : no(new Error('encode'))), 'image/jpeg', .88));

/** url(key) for every stored picture: home, card:<city>, fill:<n>. */
export const media = {
  urls: new Map(),
  async load() {
    const keys = await run('readonly', s => s.getAllKeys()), blobs = await run('readonly', s => s.getAll());
    this.urls.forEach(u => URL.revokeObjectURL(u));
    this.urls = new Map(keys.map((k, i) => [k, URL.createObjectURL(new Blob([blobs[i]], { type: 'image/jpeg' }))]));
  },
  url(k) { return this.urls.get(k); },
  fillers() { return [...this.urls.keys()].filter(k => k.startsWith('fill:')).sort().map(k => this.urls.get(k)); },
  async setHome(file) {
    const c = await shrink(file, 2800), x = c.getContext('2d');
    // iOS draws its own clock and battery on top, so wipe the ones in the screenshot
    const bar = Math.round(c.width * .135);
    const s = document.createElement('canvas'); s.width = 10; s.height = 1;
    s.getContext('2d').drawImage(c, 0, bar, c.width, 6, 0, 0, 10, 1);   // ten averaged colours, then stretched smoothly
    x.imageSmoothingQuality = 'high';
    x.drawImage(s, .5, 0, 9, 1, 0, 0, c.width, bar);
    await put('home', await jpeg(c)); await this.load();
  },
  async setCard(city, file) { await put(`card:${city}`, await jpeg(await shrink(file, 1800))); await this.load(); },
  async addFillers(files) {
    let i = Date.now();
    for (const f of files) await put(`fill:${String(i++).padStart(16, '0')}`, await jpeg(await shrink(f, 1400)));
    await this.load();
  },
  async remove(prefix) { for (const k of [...this.urls.keys()]) if (k.startsWith(prefix)) await del(k); await this.load(); },
};
