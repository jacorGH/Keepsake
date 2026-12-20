/* Keepsake — storage (IndexedDB), photo import/cache/filters, and a tiny PDF writer. */
(function () {
  const KS = (window.KS = window.KS || {});

  // ---------------- IndexedDB ----------------
  let dbp = null;
  const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  KS.db = {
    open() {
      if (dbp) return dbp;
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open('keepsake', 2);
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('stencils')) d.createObjectStore('stencils', { keyPath: 'id' });
        };
        r.onsuccess = () => {r.result.onversionchange=()=>r.result.close();res(r.result)};
        r.onblocked = () => rej(new Error('Close other Keepsake tabs and reopen the app to upgrade storage.'));
        r.onerror = () => rej(r.error);
      });
      return dbp;
    },
    async tx(store, mode, fn) {
      const d = await this.open();
      return req(fn(d.transaction(store, mode).objectStore(store)));
    },
    get(store, id) { return this.tx(store, 'readonly', (s) => s.get(id)); },
    put(store, v) { return this.tx(store, 'readwrite', (s) => s.put(v)); },
    del(store, id) { return this.tx(store, 'readwrite', (s) => s.delete(id)); },
    all(store) { return this.tx(store, 'readonly', (s) => s.getAll()); },
    async importBatch(records) {
      const d=await this.open(),keys=Object.keys(records);
      return new Promise((res,rej)=>{
        const t=d.transaction(keys,'readwrite');
        t.oncomplete=()=>res();t.onabort=()=>rej(t.error||new Error('Could not restore the files.'));t.onerror=()=>{};
        try{for(const key of keys)for(const row of records[key])t.objectStore(key).add(row)}
        catch(e){t.abort();rej(e)}
      })
    },
    async snapshot(){
      const d=await this.open(),keys=['projects','stencils','photos','meta'];
      const tx=d.transaction(keys,'readonly');
      const photoRows=new Promise((resolve,reject)=>{
        const rows=[];let size=0,r=tx.objectStore('photos').openCursor();
        r.onerror=()=>reject(r.error);
        r.onsuccess=()=>{const cur=r.result;if(!cur){resolve(rows);return}
          const v=cur.value;size+=v.data?.byteLength||0;
          if(size>132*1024*1024){reject(new Error('This library is too large for a single mobile backup file. Export individual projects and stencils.'));try{tx.abort()}catch{}return}
          rows.push(v);cur.continue()
        }
      });
      const vals=await Promise.all(keys.map(k=>k==='photos'?photoRows:req(tx.objectStore(k).getAll())));
      return Object.fromEntries(keys.map((k,i)=>[k,vals[i]]))
    },
  };

  // ---------------- image helpers ----------------
  function loadImg(blob) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read that image')); };
      img.src = url;
    });
  }
  function scaleToCanvas(src, maxLong, white) {
    const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
    const k = Math.min(1, maxLong / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * k));
    c.height = Math.max(1, Math.round(h0 * k));
    const x = c.getContext('2d');
    if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function hasAlpha(c) {
    const t = scaleToCanvas(c, 220, false), d = t.getContext('2d').getImageData(0, 0, t.width, t.height).data;
    t.width = t.height = 0;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 240 && ++n > 20) return true;
    return false;
  }
  // Crop away fully transparent margins (keeps a small pad) so cut-outs hug their box.
  function trimAlpha(c) {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    const pad = Math.round(Math.max(w, h) * 0.012);
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const o = document.createElement('canvas');
    o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  KS.trimAlpha = trimAlpha;

  // Remove a plain/gradient background that touches the edges of the picture.
  // tol: how different from the background a pixel may be and still count as background.
  // enclosed: also clear background-colored holes that don't touch the edge (e.g. between an arm and a body).
  KS.removeBackground = function (src, tol, enclosed, strict = false) {
    const w = src.width, h = src.height;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const img = x.getImageData(0, 0, w, h), d = img.data, N = w * h;
    // background colour = median of the opaque border pixels
    const R = [], G = [], B = [], step = Math.max(1, Math.floor((w + h) / 400));
    const sample = (p) => { const i = p * 4; if (d[i + 3] > 200) { R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]); } };
    for (let i = 0; i < w; i += step) { sample(i); sample((h - 1) * w + i); }
    for (let j = 0; j < h; j += step) { sample(j * w); sample(j * w + w - 1); }
    const med = (a) => { if (!a.length) return 255; a.sort((p, q) => p - q); return a[a.length >> 1]; };
    const br = med(R), bg = med(G), bb = med(B);
    const dB = (i) => { const r = d[i] - br, g = d[i + 1] - bg, b = d[i + 2] - bb; return Math.sqrt(r * r + g * g + b * b); };
    const dP = (i, j) => { const r = d[i] - d[j], g = d[i + 1] - d[j + 1], b = d[i + 2] - d[j + 2]; return Math.sqrt(r * r + g * g + b * b); };
    const mask = new Uint8Array(N), q = new Int32Array(N);
    let qh = 0, qt = 0;
    const T = tol, Tl = Math.max(4, tol * 0.3), Tg = tol * 2.4;
    const isBg = (p, parent) => {
      const i = p * 4;
      if (d[i + 3] < 24) return true;
      const db = dB(i);
      if (db < T) return true;
      return !strict && parent >= 0 && db < Tg && dP(i, parent * 4) < Tl; // follow soft gradients / shadows
    };
    const seed = (p) => { if (!mask[p] && isBg(p, -1)) { mask[p] = 1; q[qt++] = p; } };
    for (let i = 0; i < w; i++) { seed(i); seed((h - 1) * w + i); }
    for (let j = 0; j < h; j++) { seed(j * w); seed(j * w + w - 1); }
    while (qh < qt) {
      const p = q[qh++], px = p % w, py = (p / w) | 0;
      if (px > 0 && !mask[p - 1] && isBg(p - 1, p)) { mask[p - 1] = 1; q[qt++] = p - 1; }
      if (px < w - 1 && !mask[p + 1] && isBg(p + 1, p)) { mask[p + 1] = 1; q[qt++] = p + 1; }
      if (py > 0 && !mask[p - w] && isBg(p - w, p)) { mask[p - w] = 1; q[qt++] = p - w; }
      if (py < h - 1 && !mask[p + w] && isBg(p + w, p)) { mask[p + w] = 1; q[qt++] = p + w; }
    }
    if (enclosed) for (let p = 0; p < N; p++) if (!mask[p] && dB(p * 4) < T * 0.9) mask[p] = 1;
    // clear background, soften + de-fringe the one-pixel edge
    for (let p = 0; p < N; p++) {
      const i = p * 4;
      if (mask[p]) { d[i + 3] = 0; continue; }
      const px = p % w, py = (p / w) | 0;
      const edge = (px > 0 && mask[p - 1]) || (px < w - 1 && mask[p + 1]) || (py > 0 && mask[p - w]) || (py < h - 1 && mask[p + w]);
      if (!edge) continue;
      const a = Math.min(1, Math.max(0.25, dB(i) / (T * 2 + 40)));
      if (a < 1) {
        d[i] = Math.max(0, Math.min(255, (d[i] - (1 - a) * br) / a));
        d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - (1 - a) * bg) / a));
        d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - (1 - a) * bb) / a));
        d[i + 3] = Math.round(d[i + 3] * a);
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  };

  const toBlob = (c, type, q) => new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Export failed — try a lower quality'))), type, q));
  KS.toBlob = toBlob;

  // ---------------- filters ----------------
  KS.FILTERS = [
    ['none', 'Original', ''], ['vivid', 'Vivid', 'saturate(1.5) contrast(1.08)'], ['warm', 'Warm', 'sepia(.25) saturate(1.2)'],
    ['cool', 'Cool', 'hue-rotate(-12deg) saturate(.95) brightness(1.03)'], ['bw', 'B&W', 'grayscale(1)'], ['noir', 'Noir', 'grayscale(1) contrast(1.4)'],
    ['sepia', 'Sepia', 'sepia(1)'], ['fade', 'Fade', 'saturate(.7) contrast(.85) brightness(1.08)'],
  ];
  function applyFilter(src, f) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      let r = p[i], g = p[i + 1], b = p[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      switch (f) {
        case 'bw': r = g = b = l; break;
        case 'noir': { const v = (l - 128) * 1.4 + 128; r = g = b = v; break; }
        case 'sepia': { const R = 0.393 * r + 0.769 * g + 0.189 * b, G = 0.349 * r + 0.686 * g + 0.168 * b, B = 0.272 * r + 0.534 * g + 0.131 * b; r = R; g = G; b = B; break; }
        case 'warm': r = r * 1.08 + 8; g = g * 1.02 + 2; b = b * 0.86; break;
        case 'cool': r = r * 0.9; g = g * 1.0 + 2; b = b * 1.08 + 10; break;
        case 'vivid': r = l + (r - l) * 1.45; g = l + (g - l) * 1.45; b = l + (b - l) * 1.45; r = (r - 128) * 1.08 + 128; g = (g - 128) * 1.08 + 128; b = (b - 128) * 1.08 + 128; break;
        case 'fade': r = l + (r - l) * 0.7; g = l + (g - l) * 0.7; b = l + (b - l) * 0.7; r = r * 0.82 + 34; g = g * 0.82 + 32; b = b * 0.82 + 36; break;
      }
      p[i] = r; p[i + 1] = g; p[i + 2] = b;
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  // ---------------- photo library ----------------
  const PREVIEW_MAX = 1400;
  const thumbs = new Map();
  KS.photos = {
    meta: new Map(),
    cache: new Map(),
    loading: new Set(),
    onload: null,

    async init() {
      const all = await KS.db.all('meta');
      all.forEach((m) => this.meta.set(m.id, m));
    },
    list() { return [...this.meta.values()].sort((a, b) => b.added - a.added); },
    has(id) { return this.meta.has(id); },
    thumbURL(id) {
      if (thumbs.has(id)) return thumbs.get(id);
      const m = this.meta.get(id);
      if (!m) return '';
      const u = URL.createObjectURL(new Blob([m.thumb], { type: m.alpha ? 'image/png' : 'image/jpeg' }));
      thumbs.set(id, u);
      return u;
    },

    async import(blob) {
      if (blob.type && !/^image\//.test(blob.type)) throw new Error('That file isn’t an image');
      const img = await loadImg(blob),name=typeof blob.name==='string'?blob.name:'';
      if (blob.type !== 'image/jpeg') {
        const c = scaleToCanvas(img, 2400, false);
        if (hasAlpha(c)) { const t = trimAlpha(c); if(t!==c)c.width=c.height=0; return this.saveCanvas(t,true,name); }
        c.width = c.height = 0;
      }
      return this.saveCanvas(scaleToCanvas(img, 3000, true), false, name);
    },
    // Store a canvas as a new library photo (PNG when it has transparency, JPEG otherwise).
    async saveCanvas(c, alpha, name) {
      const type = alpha ? 'image/png' : 'image/jpeg';
      const full = await toBlob(c, type, 0.9);
      const t = scaleToCanvas(c, 320, !alpha);
      const thumb = await toBlob(t, type, 0.8);
      const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const m = { id, w: c.width, h: c.height, added: Date.now(), alpha: !!alpha, thumb: await thumb.arrayBuffer() };
      if(name)m.name=String(name).slice(0,120);
      await KS.db.put('photos', { id, data: await full.arrayBuffer(), type });
      await KS.db.put('meta', m);
      this.meta.set(id, m);
      this.cache.set(id, { canvas: scaleToCanvas(c, PREVIEW_MAX), f: {} });
      c.width = c.height = 0; t.width = t.height = 0;
      return m;
    },

    // Validate a portable raster file, recreating only its thumbnail. Keep the original bytes.
    async preparePortable(id,data,type,added,name){
      const img=await loadImg(new Blob([data],{type}));
      if(!img.naturalWidth||!img.naturalHeight||Math.max(img.naturalWidth,img.naturalHeight)>3000)throw Error('A photo exceeds the supported 3000 px size.');
      const alpha=type==='image/png',t=scaleToCanvas(img,320,!alpha),thumb=await toBlob(t,alpha?'image/png':'image/jpeg',.8);
      const meta={id,w:img.naturalWidth,h:img.naturalHeight,added:added||Date.now(),alpha,thumb:await thumb.arrayBuffer()};
      if(name)meta.name=name;
      t.width=t.height=0;
      return {photo:{id,data,type},meta}
    },
    // Preview-quality image for the editor. Returns null while loading (calls onload when ready).
    get(id, filter) {
      const e = this.cache.get(id);
      if (!e) { this.load(id); return null; }
      if (!filter || filter === 'none') return e.canvas;
      return e.f[filter] || (e.f[filter] = applyFilter(e.canvas, filter));
    },
    async load(id) {
      if (this.loading.has(id) || !this.meta.has(id)) return;
      this.loading.add(id);
      try {
        const rec = await KS.db.get('photos', id);
        if (!rec) return;
        const img = await loadImg(new Blob([rec.data], { type: rec.type || 'image/jpeg' }));
        this.cache.set(id, { canvas: scaleToCanvas(img, PREVIEW_MAX), f: {} });
        this.onload && this.onload(id);
      } catch (e) { console.warn(e); } finally { this.loading.delete(id); }
    },
    // Print-quality image scaled to what the layout actually needs (keeps phone memory low).
    async loadScaled(id, filter, longPx) {
      const rec = await KS.db.get('photos', id);
      if (!rec) return null;
      const img = await loadImg(new Blob([rec.data], { type: rec.type || 'image/jpeg' }));
      const c = scaleToCanvas(img, Math.max(64, Math.ceil(longPx)));
      if (filter && filter !== 'none') { const f = applyFilter(c, filter); c.width = c.height = 0; return f; }
      return c;
    },
    clearCache() { this.cache.clear(); },
    async remove(id) {
      await KS.db.del('photos', id);
      await KS.db.del('meta', id);
      this.meta.delete(id);
      this.cache.delete(id);
      if (thumbs.has(id)) { URL.revokeObjectURL(thumbs.get(id)); thumbs.delete(id); }
    },
  };

  // ---------------- PDF (JPEG pages, exact page size) ----------------
  KS.pdf = {
    make(pages) {
      const enc = new TextEncoder(), chunks = [], offsets = [];
      let off = 0;
      const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); off += b.length; };
      const obj = (n, body) => { offsets[n] = off; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
      push('%PDF-1.4\n%âãÏÓ\n');
      const n = pages.length;
      obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
      obj(2, () => push(`<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}] /Count ${n} >>`));
      pages.forEach((p, i) => {
        const W = (p.w * 72).toFixed(2), H = (p.h * 72).toFixed(2);
        const pg = 3 + 3 * i, ct = 4 + 3 * i, im = 5 + 3 * i;
        obj(pg, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
        const cs = `q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
        obj(ct, () => { push(`<< /Length ${cs.length} >>\nstream\n`); push(cs); push('\nendstream'); });
        const data = new Uint8Array(p.buf);
        obj(im, () => {
          push(`<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n`);
          push(data);
          push('\nendstream');
        });
      });
      const xref = off, total = 3 + 3 * n;
      let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
      for (let k = 1; k < total; k++) x += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
      push(x);
      push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
      return new Blob(chunks, { type: 'application/pdf' });
    },
  };
})();
