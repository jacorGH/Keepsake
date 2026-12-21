/* Keepsake — templates: paper sizes, themes, layouts and project builders.
   Every project "builds" into:
     surfaces: editable panels (Front, Inside, Page...) with elements in inches
     sheets:   physical printer pages that place surfaces (with rotation for folded cards)
*/
(function () {
  const KS = (window.KS = window.KS || {});

  KS.PAPERS = {
    letter: { w: 8.5, h: 11, label: 'Letter 8.5×11' },
    a4: { w: 8.27, h: 11.69, label: 'A4' },
    '4x6': { w: 4, h: 6, label: '4×6 photo' },
    '5x7': { w: 5, h: 7, label: '5×7' },
    '8x10': { w: 8, h: 10, label: '8×10' },
    sq8: { w: 8, h: 8, label: '8×8 square' },
  };

  KS.PRINT_SIZES = {
    '4x6': [4, 6, '4×6'],
    '5x7': [5, 7, '5×7'],
    '3.5x5': [3.5, 5, '3½×5'],
    wallet: [2.5, 3.5, 'Wallet'],
    '3x3': [3, 3, '3×3'],
    '2x2': [2, 2, '2×2'],
  };

  KS.FONTS = ['Playfair Display', 'Lora', 'Montserrat', 'Pacifico', 'Dancing Script', 'Caveat', 'Bebas Neue', 'Georgia', 'Helvetica'];

  KS.THEMES = {
    nativity: {label:'Holy Night',bg:'#eaf0f0',panel:'#f6f0df',ink:'#153a51',accent:'#c08f36',title:{font:'Georgia',italic:true},body:{font:'Georgia'},sample:{title:'O Holy Night',sub:'Peace on earth',msg:'May the peace of Christ fill your heart and home.',back:'Made with love',quote:'Glory to God in the highest',collage:'Christmas',pc:'Merry Christmas'}},
    garden:{label:'Garden',bg:'#fff9ed',panel:'#fffaf1',ink:'#492958',accent:'#b3678e',title:{font:'Georgia',weight:400,italic:true},body:{font:'Georgia'},sample:{title:'Just for you',sub:'With love',msg:'You make the world a little brighter. I’m so glad you’re in mine.',back:'Made with love',quote:'With love',pc:'Thinking of you',collage:'Together'}},
    classic: {
      label: 'Classic', bg: '#ffffff', panel: '#ffffff', ink: '#26221f', accent: '#a08155',
      title: { font: 'Playfair Display', weight: 700 }, body: { font: 'Lora', weight: 400 },
      sample: { title: 'Thinking of You', sub: '', msg: 'Sending you warm wishes and a little sunshine today.\n\nWith love,', back: 'Handmade with love', collage: 'Our Favorite Moments', quote: '“The best things in life are the people we love.”', pc: 'Wish you were here!' },
    },
    birthday: {
      label: 'Birthday', bg: '#fff6e9', panel: '#fffaf3', ink: '#3a2a2a', accent: '#ff5a7a',
      title: { font: 'Pacifico', weight: 400 }, body: { font: 'Montserrat', weight: 400 },
      sample: { title: 'Happy Birthday!', sub: '', msg: 'Wishing you a year full of laughter, adventure, and cake.\n\nHappy birthday!', back: 'Made with love', collage: 'Happy Birthday!', quote: 'Make a wish!', pc: 'Happy birthday from all of us!' },
    },
    holiday: {
      label: 'Holiday', bg: '#f7f1e6', panel: '#fbf7ef', ink: '#1f3d2b', accent: '#b3202f',
      title: { font: 'Dancing Script', weight: 700 }, body: { font: 'Lora', weight: 400 },
      sample: { title: 'Merry & Bright', sub: 'Season’s Greetings', msg: 'Wishing you peace, joy, and all the warmth of the season.\n\nMerry Christmas & Happy New Year!', back: 'Made with love', collage: 'Merry & Bright', quote: 'Joy to the world', pc: 'Warmest wishes this holiday season!' },
    },
    love: {
      label: 'Love', bg: '#fff1f4', panel: '#fff7f9', ink: '#8a1c3c', accent: '#e0436b',
      title: { font: 'Dancing Script', weight: 700 }, body: { font: 'Lora', weight: 400, italic: true },
      sample: { title: 'With All My Love', sub: '', msg: 'You make every ordinary day feel like something worth celebrating.\n\nForever yours,', back: 'xoxo', collage: 'Us', quote: 'You & me', pc: 'Thinking of you!' },
    },
    thanks: {
      label: 'Thank You', bg: '#f3f6f1', panel: '#f8faf6', ink: '#2f4a3a', accent: '#6f9a6a',
      title: { font: 'Playfair Display', weight: 400, italic: true }, body: { font: 'Montserrat', weight: 400 },
      sample: { title: 'Thank You', sub: 'for everything', msg: 'Your kindness meant more than you know. Thank you, truly.\n\nWith gratitude,', back: 'With gratitude', collage: 'Thank You', quote: 'Grateful for you', pc: 'Thank you so much!' },
    },
    modern: {
      label: 'Modern', bg: '#ffffff', panel: '#ffffff', ink: '#111111', accent: '#ff5a1f',
      title: { font: 'Bebas Neue', weight: 400, upper: true }, body: { font: 'Montserrat', weight: 400 },
      sample: { title: 'Hello', sub: 'Just because', msg: 'Just a little note to say I’m thinking of you.', back: 'Made by hand', collage: 'Good Times', quote: 'Good vibes only', pc: 'Hello from here!' },
    },
    notebook: {
      label: 'Handwritten', bg: '#fdfbf5', panel: '#fdfbf5', ink: '#2b3a55', accent: '#4a6fa5',
      title: { font: 'Caveat', weight: 700 }, body: { font: 'Caveat', weight: 400 },
      sample: { title: 'Hi there!', sub: '', msg: 'Just wanted to send a little note your way. Hope your day is a great one!\n\nTalk soon,', back: 'Made with love', collage: 'Memories', quote: 'Little things, big smiles', pc: 'Having a great time!' },
    },
  };

  const grid = (c, r) => { const a = []; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) a.push([i / c, j / r, 1 / c, 1 / r]); return a; };
  const transpose = (a) => a.map((r) => [r[1], r[0], r[3], r[2]]);
  const T3 = 1 / 3;

  // Layouts are defined for portrait; landscape uses the transposed version.
  KS.LAYOUTS = [
    { id: 'single', p: [[0, 0, 1, 1]] },
    { id: 'two', p: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] },
    { id: 'three', p: [[0, 0, 1, 0.6], [0, 0.6, 0.5, 0.4], [0.5, 0.6, 0.5, 0.4]] },
    { id: 'three-row', p: grid(1, 3) },
    { id: 'grid4', p: grid(2, 2) },
    { id: 'four-hero', p: [[0, 0, 1, 0.62], [0, 0.62, T3, 0.38], [T3, 0.62, T3, 0.38], [2 * T3, 0.62, T3, 0.38]] },
    { id: 'five', p: [[0, 0, 0.5, 0.34], [0.5, 0, 0.5, 0.34], [0, 0.34, 1, 0.32], [0, 0.66, 0.5, 0.34], [0.5, 0.66, 0.5, 0.34]] },
    { id: 'grid6', p: grid(2, 3) },
    { id: 'mosaic6', p: [[0, 0, 2 * T3, 2 * T3], [2 * T3, 0, T3, T3], [2 * T3, T3, T3, T3], [0, 2 * T3, T3, T3], [T3, 2 * T3, T3, T3], [2 * T3, 2 * T3, T3, T3]] },
    { id: 'grid8', p: grid(2, 4) },
    { id: 'grid9', p: grid(3, 3) },
    { id: 'grid12', p: grid(3, 4) },
    { id: 'strip', p: grid(1, 4) },
    { id: 'scatter', scatter: [[0.3, 0.2, 0.52, -7], [0.72, 0.3, 0.46, 6], [0.3, 0.62, 0.48, 5], [0.7, 0.75, 0.46, -5], [0.52, 0.46, 0.42, -1]] },
  ];
  KS.layoutRects = (L, orient) => (orient === 'landscape' ? transpose(L.p) : L.p);
  KS.layoutCount = (L) => (L.scatter ? L.scatter.length : L.p.length);

  KS.DEFAULTS = {
    collage: { paper: 'letter', orient: 'portrait', layout: 'grid4', gap: 0.12, margin: 0.3, radius: 0, frame: 'none', bg: '#ffffff', title: false, theme: 'classic' },
    card: { fold: 'half', paper: 'letter', theme: 'birthday', front: 'framed', coverInset: 0, coverOverlays: false, insideLeft: 'blank', guides: true },
    flat: { size: '5x7', orient: 'portrait', theme: 'classic', front: 'framed', coverInset: 0, coverOverlays: false, back: 'note', printOn: 'exact' },
    prints: { size: '4x6', paper: 'letter', mode: 'different', border: false, cut: true },
  };

  KS.TYPES = {
    collage: { label: 'Collage', blurb: 'Grids, mosaics & scattered snapshots' },
    card: { label: 'Folded card', blurb: 'Birthday, holiday & thank-you cards' },
    flat: { label: 'Flat card / postcard', blurb: '4×6 or 5×7, with a note or postcard back' },
    prints: { label: 'Photo prints', blurb: '4×6, 5×7, wallets on one sheet' },
  };

  // ---------- element helpers ----------
  const P = (role, x, y, w, h, extra) => Object.assign({ type: 'photo', role, x, y, w, h, rot: 0, radius: 0, frame: 'none' }, extra);
  const R = (x, y, w, h, extra) => Object.assign({ type: 'rect', x, y, w, h, rot: 0 }, extra);
  function T(role, x, y, w, h, style, text, extra) {
    return Object.assign({
      type: 'text', role, x, y, w, h, rot: 0, text: text || '',
      font: style.font, weight: style.weight || 400, italic: !!style.italic, upper: !!style.upper,
      size: 12, color: '#222', align: 'center', valign: 'middle', shadow: false, underline: false, strike: false, fitText: true, lh: 1.2,
    }, extra);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const theme = (k) => KS.THEMES[k] || KS.THEMES.classic;

  function paperDims(key, orient) {
    const p = KS.PAPERS[key] || KS.PAPERS.letter;
    let w = p.w, h = p.h;
    if (orient === 'landscape' && w < h) [w, h] = [h, w];
    return { w, h };
  }
  KS.paperDims = paperDims;

  function isDark(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return false;
    const n = parseInt(m[1], 16);
    const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b < 110;
  }
  KS.isDark = isDark;

  function packCopies(SW, SH, cw, ch, m, g) {
    let cols = Math.floor((SW - 2 * m + g) / (cw + g));
    let rows = Math.floor((SH - 2 * m + g) / (ch + g));
    cols = Math.max(1, cols); rows = Math.max(1, rows);
    const tw = cols * cw + (cols - 1) * g, th = rows * ch + (rows - 1) * g;
    const x0 = (SW - tw) / 2, y0 = (SH - th) / 2, rects = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) rects.push({ x: x0 + i * (cw + g), y: y0 + j * (ch + g), w: cw, h: ch });
    return { rects, fits: cw <= SW - 2 * m + 0.001 && ch <= SH - 2 * m + 0.001 };
  }

  function cropMarks(SW, SH, rects) {
    const xs = [...new Set(rects.flatMap((r) => [r.x, r.x + r.w]).map((v) => +v.toFixed(4)))];
    const ys = [...new Set(rects.flatMap((r) => [r.y, r.y + r.h]).map((v) => +v.toFixed(4)))];
    const minX = Math.min(...rects.map((r) => r.x)), maxX = Math.max(...rects.map((r) => r.x + r.w));
    const minY = Math.min(...rects.map((r) => r.y)), maxY = Math.max(...rects.map((r) => r.y + r.h));
    const L = 0.3, o = 0.06, lines = [];
    xs.forEach((x) => {
      if (minY - o > 0.05) lines.push([x, Math.max(0, minY - o - L), x, minY - o]);
      if (SH - (maxY + o) > 0.05) lines.push([x, maxY + o, x, Math.min(SH, maxY + o + L)]);
    });
    ys.forEach((y) => {
      if (minX - o > 0.05) lines.push([Math.max(0, minX - o - L), y, minX - o, y]);
      if (SW - (maxX + o) > 0.05) lines.push([maxX + o, y, Math.min(SW, maxX + o + L), y]);
    });
    return lines;
  }

  // ---------- shared panel designs ----------
  function frontEls(style, W, H, th, effect, settings={}) {
    if(style==='cover'){
      const m=[0,.125,.25].includes(settings.coverInset)?settings.coverInset:0;
      return [P('front-cover',m,m,W-2*m,H-2*m,{coverArtwork:true})];
    }
    const mn = Math.min(W, H), m = mn * 0.08, els = [], S = th.sample;
    const tSize = mn * 72 * 0.12, sSize = mn * 72 * 0.05;
    const land = W > H * 1.15;
    if(style==='art')return [{type:'art',x:0,y:0,w:W,h:H,effect:effect||'wings'},T('front-title',W*.09,H*.44,W*.82,H*.22,th.title,S.title,{size:tSize*1.2,color:th.ink}),T('front-sub',W*.12,H*.67,W*.76,H*.12,th.body,S.sub,{size:sSize,color:th.ink})];
    if (style === 'full' || style === 'clean') {
      els.push(P('front-photo', 0, 0, W, H));
      if(style==='art')return [{type:'art',x:0,y:0,w:W,h:H,effect:effect||'wings'},T('front-title',W*.09,H*.44,W*.82,H*.22,th.title,S.title,{size:tSize*1.2,color:th.ink}),T('front-sub',W*.12,H*.67,W*.76,H*.12,th.body,S.sub,{size:sSize,color:th.ink})];
    if (style === 'full') {
        els.push({ type: 'grad', x: 0, y: H * 0.45, w: W, h: H * 0.55, rot: 0, from: 'rgba(0,0,0,0)', to: 'rgba(0,0,0,0.6)' });
        els.push(T('front-title', m, H * 0.62, W - 2 * m, H * 0.22, th.title, S.title, { size: tSize, color: '#ffffff', shadow: true, valign: 'bottom' }));
        els.push(T('front-sub', m, H * 0.85, W - 2 * m, H * 0.1, th.body, S.sub, { size: sSize, color: '#ffffff', shadow: true, valign: 'top' }));
      }
    } else if (style === 'framed') {
      if (land) {
        const pw = W * 0.58, tx = pw + m * 0.8, tw = W - tx - m;
        els.push(P('front-photo', m, m, pw - m, H - 2 * m));
        els.push(T('front-title', tx, m, tw, H * 0.55 - m, th.title, S.title, { size: tSize * 0.85, color: th.ink, valign: 'bottom' }));
        els.push(R(tx + tw / 2 - tw * 0.15, H * 0.585, tw * 0.3, 0.025, { fill: th.accent }));
        els.push(T('front-sub', tx, H * 0.62, tw, H * 0.38 - m, th.body, S.sub, { size: sSize, color: th.ink, valign: 'top' }));
      } else {
        els.push(P('front-photo', m, m, W - 2 * m, H * 0.66 - m));
        els.push(T('front-title', m, H * 0.68, W - 2 * m, H * 0.17, th.title, S.title, { size: tSize, color: th.ink }));
        els.push(R(W / 2 - W * 0.08, H * 0.86, W * 0.16, 0.025, { fill: th.accent }));
        els.push(T('front-sub', m, H * 0.875, W - 2 * m, H * 0.125 - m * 0.4, th.body, S.sub, { size: sSize, color: th.ink }));
      }
    } else if (style === 'trio') {
      const g = m * 0.35;
      if (land) {
        const ph = H * 0.66 - m, cw = (W - 2 * m - 2 * g) / 3;
        ['front-photo', 'front-photo2', 'front-photo3'].forEach((r, i) => els.push(P(r, m + i * (cw + g), m, cw, ph)));
        const ty = m + ph + g * 0.5;
        els.push(T('front-title', m, ty, W - 2 * m, (H - m * 0.6 - ty) * 0.68, th.title, S.title, { size: tSize * 0.8, color: th.ink }));
        els.push(T('front-sub', m, ty + (H - m * 0.6 - ty) * 0.68, W - 2 * m, (H - m * 0.6 - ty) * 0.32, th.body, S.sub, { size: sSize, color: th.ink }));
      } else {
        const bh = H * 0.42, sh = H * 0.24, cw = (W - 2 * m - g) / 2;
        els.push(P('front-photo', m, m, W - 2 * m, bh));
        els.push(P('front-photo2', m, m + bh + g, cw, sh));
        els.push(P('front-photo3', m + cw + g, m + bh + g, cw, sh));
        const ty = m + bh + g + sh + g * 0.6, avail = H - m * 0.6 - ty;
        els.push(T('front-title', m, ty, W - 2 * m, avail * 0.66, th.title, S.title, { size: tSize, color: th.ink }));
        els.push(T('front-sub', m, ty + avail * 0.66, W - 2 * m, avail * 0.34, th.body, S.sub, { size: sSize, color: th.ink }));
      }
    } else {
      // text only
      els.push(R(m * 0.6, m * 0.6, W - 1.2 * m, H - 1.2 * m, { stroke: th.accent, sw: 0.025 }));
      els.push(T('front-title', m * 1.4, H * 0.2, W - 2.8 * m, H * 0.42, th.title, S.title, { size: tSize * 1.25, color: th.ink }));
      els.push(R(W / 2 - W * 0.1, H * 0.655, W * 0.2, 0.03, { fill: th.accent }));
      els.push(T('front-sub', m * 1.4, H * 0.69, W - 2.8 * m, H * 0.13, th.body, S.sub, { size: sSize * 1.2, color: th.ink }));
    }
    return els;
  }

  function insideEls(left, PW, PH, th,effect) {
    const mn = Math.min(PW, PH), m = mn * 0.1, els = [];
    if(left==='art')els.push({type:'insideArt',x:0,y:0,w:PW,h:PH,effect:effect||'wings'});
    if(effect==='village-deluxe'||effect==='nativity-deluxe')els.push({type:'insideArt',x:PW,y:0,w:PW,h:PH,effect});
    if (left === 'photo') els.push(P('inside-photo', m, m, PW - 2 * m, PH - 2 * m, { frame: 'border' }));
    else if (left === 'quote') els.push(T('inside-quote', m, m, PW - 2 * m, PH - 2 * m, th.title, th.sample.quote, { size: mn * 72 * 0.085, color: th.accent }));
    els.push(T('inside-msg', PW + m, m, PW - 2 * m, PH - 2 * m, th.body, th.sample.msg, { size: mn * 72 * (left==='art'?.081:.06), color: th.ink }));
    return els;
  }

  function backEls(PW, PH, th) {
    const mn = Math.min(PW, PH), m = mn * 0.1;
    return [
      R(PW / 2 - 0.2, PH * 0.83, 0.4, 0.015, { fill: th.accent }),
      T('back-text', m, PH * 0.845, PW - 2 * m, PH * 0.07, th.body, th.sample.back, { size: mn * 72 * 0.035, color: th.accent }),
    ];
  }

  function postcardBack(W, H, th) {
    const mn = Math.min(W, H), m = mn * 0.07, els = [], line = '#b9b2a8';
    const sw = Math.min(0.85, mn * 0.2), sh = sw * 1.18;
    const stamp = (x, y) => {
      els.push(R(x, y, sw, sh, { stroke: line, sw: 0.014, dash: true }));
      els.push(T(null, x, y, sw, sh, { font: 'Montserrat', weight: 700 }, 'PLACE\nSTAMP', { size: Math.max(5, sw * 72 * 0.11), color: line }));
    };
    if (W >= H) {
      const dx = W * 0.56;
      els.push(T('pc-msg', m, m, dx - 1.6 * m, H - 2 * m, th.body, th.sample.pc, { size: mn * 72 * 0.06, color: th.ink, align: 'left', valign: 'top' }));
      els.push(R(dx, m * 1.2, 0.014, H - 2.4 * m, { fill: line }));
      stamp(W - m - sw, m);
      const lx = dx + m, lw = W - m - lx;
      for (let i = 0; i < 4; i++) els.push(R(lx, H * 0.5 + i * H * 0.11, lw, 0.012, { fill: line }));
    } else {
      const dy = H * 0.48;
      els.push(T('pc-msg', m, m, W - 2 * m, dy - 1.6 * m, th.body, th.sample.pc, { size: mn * 72 * 0.06, color: th.ink, align: 'left', valign: 'top' }));
      els.push(R(m * 1.2, dy, W - 2.4 * m, 0.014, { fill: line }));
      stamp(W - m - sw, dy + m);
      const y0 = dy + m + sh + 0.2, step = (H - m - y0) / 4;
      for (let i = 0; i < 4; i++) els.push(R(m, y0 + i * step + step * 0.6, W - 2 * m, 0.012, { fill: line }));
    }
    return els;
  }

  function noteBack(W, H, th) {
    const mn = Math.min(W, H), m = mn * 0.1;
    return [T('note-msg', m, m, W - 2 * m, H - 2 * m, th.body, th.sample.msg, { size: mn * 72 * 0.065, color: th.ink })];
  }

  // ---------- builders ----------
  function buildCollage(pr) {
    const s = pr.settings, th = theme(s.theme);
    const orient = s.paper === 'sq8' ? 'portrait' : s.orient;
    const { w: W, h: H } = paperDims(s.paper, orient);
    const m = s.margin, g = s.gap, els = [];
    let top = m, availH = H - 2 * m;
    if (s.title) {
      const tH = Math.max(0.45, H * 0.1);
      els.push(T('title', m, m, W - 2 * m, tH, th.title, th.sample.collage, { size: tH * 72 * 0.6, color: isDark(s.bg) ? '#ffffff' : th.ink }));
      top = m + tH + Math.max(g, 0.08);
      availH = H - top - m;
    }
    const L = KS.LAYOUTS.find((l) => l.id === s.layout) || KS.LAYOUTS[4];
    if (L.scatter) {
      const Aw = W - 2 * m, Ah = availH, mn = Math.min(Aw, Ah);
      let items = L.scatter;
      if (orient === 'landscape') items = items.map(([cx, cy, sz, r]) => [cy, cx, sz, r]);
      items.forEach(([cx, cy, sz, r], i) => {
        const w = sz * mn, h = w * 1.18;
        const x = clamp(m + cx * Aw - w / 2, m, m + Aw - w), y = clamp(top + cy * Ah - h / 2, top, top + Ah - h);
        els.push(P('slot-' + i, x, y, w, h, { rot: r, frame: 'polaroid' }));
      });
    } else {
      const rects = KS.layoutRects(L, orient);
      const ax = m - g / 2, ay = top - g / 2, aw = W - 2 * m + g, ah = availH + g;
      rects.forEach((r, i) => els.push(P('slot-' + i, ax + r[0] * aw + g / 2, ay + r[1] * ah + g / 2, r[2] * aw - g, r[3] * ah - g, { radius: s.radius, frame: s.frame })));
    }
    return {
      surfaces: [{ key: 'page', label: 'Page', w: W, h: H, bg: s.bg, elements: els }],
      sheets: [{ label: (KS.PAPERS[s.paper] || {}).label || 'Page', w: W, h: H, placements: [{ key: 'page', x: 0, y: 0, rot: 0 }], guides: [] }],
    };
  }

  function buildCard(pr) {
    const s = pr.settings, th = theme(s.theme);
    const P0 = KS.PAPERS[s.paper] || KS.PAPERS.letter;
    const quarter = s.fold === 'quarter';
    const PW = quarter ? P0.w / 2 : P0.h / 2;
    const PH = quarter ? P0.h / 2 : P0.w;
    const surfaces = [
      { key: 'front', label: 'Front', w: PW, h: PH, bg: s.front==='cover'?'#ffffff':th.bg, elements: frontEls(s.front, PW, PH, th,s.effect,s) },
      { key: 'inside', label: 'Inside', w: PW * 2, h: PH, bg: th.panel, elements: insideEls(s.insideLeft, PW, PH, th,s.effect) },
      { key: 'back', label: 'Back', w: PW, h: PH, bg: th.panel, elements: backEls(PW, PH, th) },
    ];
    let sheets;
    if (quarter) {
      const W = P0.w, H = P0.h, t = 0.22;
      const guides = s.guides ? [[PW, 0, PW, t], [PW, H - t, PW, H], [0, PH, t, PH], [W - t, PH, W, PH]] : [];
      // Quarter fold: covers on the top half, upside-down; inside spread upright on the bottom half.
      sheets = [{ label: 'One sheet · one side', w: W, h: H, guides, placements: [
        { key: 'front', x: 0, y: 0, rot: 180 },
        { key: 'back', x: PW, y: 0, rot: 180 },
        { key: 'inside', x: 0, y: PH, rot: 0 },
      ] }];
    } else {
      const W = P0.h, H = P0.w, t = 0.22;
      const guides = s.guides ? [[PW, 0, PW, t], [PW, H - t, PW, H]] : [];
      sheets = [
        { label: 'Page 1 · outside', w: W, h: H, guides, placements: [{ key: 'back', x: 0, y: 0, rot: 0 }, { key: 'front', x: PW, y: 0, rot: 0 }] },
        { label: 'Page 2 · inside', w: W, h: H, guides, placements: [{ key: 'inside', x: 0, y: 0, rot: 0 }] },
      ];
    }
    return { surfaces, sheets };
  }

  function buildFlat(pr) {
    const s = pr.settings, th = theme(s.theme);
    const { w: W, h: H } = paperDims(s.size, s.orient);
    const surfaces = [{ key: 'front', label: 'Front', w: W, h: H, bg: s.front==='cover'?'#ffffff':th.bg, elements: frontEls(s.front, W, H, th,s.effect,s) }];
    if (s.back !== 'none') surfaces.push({ key: 'back', label: 'Back', w: W, h: H, bg: th.panel, elements: s.back === 'postcard' ? postcardBack(W, H, th) : noteBack(W, H, th) });
    let sheets;
    if (s.printOn === 'letter') {
      const L = KS.PAPERS.letter, { rects } = packCopies(L.w, L.h, W, H, 0.3, 0.25);
      sheets = surfaces.map((sf) => ({ label: sf.label + ' · Letter', w: L.w, h: L.h, placements: rects.map((r) => ({ key: sf.key, x: r.x, y: r.y, rot: 0 })), guides: cropMarks(L.w, L.h, rects) }));
    } else {
      sheets = surfaces.map((sf) => ({ label: sf.label + ' · ' + (KS.PAPERS[s.size] || {}).label, w: W, h: H, placements: [{ key: sf.key, x: 0, y: 0, rot: 0 }], guides: [] }));
    }
    return { surfaces, sheets };
  }

  function buildPrints(pr) {
    const s = pr.settings;
    const Pp = KS.PAPERS[s.paper] || KS.PAPERS.letter, SW = Pp.w, SH = Pp.h;
    const [a, b] = KS.PRINT_SIZES[s.size] || KS.PRINT_SIZES['4x6'];
    const m = 0.25, g = s.cut ? 0.2 : 0.1;
    const o1 = packCopies(SW, SH, a, b, m, g), o2 = packCopies(SW, SH, b, a, m, g);
    const best = o2.fits && (!o1.fits || o2.rects.length > o1.rects.length) ? o2 : o1;
    const els = best.rects.map((r, i) => P(s.mode === 'repeat' ? 'slot-0' : 'slot-' + i, r.x, r.y, r.w, r.h, { frame: s.border ? 'border' : 'none' }));
    return {
      surfaces: [{ key: 'page', label: 'Sheet', w: SW, h: SH, bg: '#ffffff', elements: els }],
      sheets: [{ label: Pp.label, w: SW, h: SH, placements: [{ key: 'page', x: 0, y: 0, rot: 0 }], guides: s.cut ? cropMarks(SW, SH, best.rects) : [] }],
    };
  }

  const BUILDERS = { collage: buildCollage, card: buildCard, flat: buildFlat, prints: buildPrints };

  // Template visibility operates only on the built-in objects, never added items.
  const cardTypes=['card','flat'];
  const templateRoles={
    front:['front-title','front-sub','front-photo','front-photo2','front-photo3'],
    inside:['inside-msg','inside-quote','inside-photo'],
    back:['back-text','note-msg','pc-msg']
  };
  KS.templateHiddenKeys=Object.entries(templateRoles).flatMap(([side,roles])=>['art','text',...roles].map(r=>side+':'+r));
  KS.templateGroupKeys=['front:art','front:text','inside:art','inside:text','back:art','back:text'];
  KS.cardDecorPanels={front:'Front', 'inside-left':'Inside left', 'inside-right':'Inside right', back:'Back'};
  KS.decorFrames=[['none','None'],['single','Single line'],['double','Double line'],['dashed','Dashed'],['rounded','Rounded'],['ornate','Corner flourishes'],['pine','Evergreen & berries'],['flower','Wildflowers'],['vine','Laurel vine'],['candy','Candy stripe'],['beads','Pearls'],['lace','Scalloped lace'],['wave','Ocean waves'],['deco','Art Deco'],['quilt','Patchwork'],['post','Airmail'],['twist','Braided ribbon'],['spark','Starlight']];
  KS.decorMotifs=[['none','None'],['stars','Stars'],['hearts','Hearts'],['leaves','Leaf sprigs'],['snowflakes','Snowflakes'],['dots','Confetti'],['diamonds','Diamonds']];
  KS.decorPlacements=[['corners','Four corners'],['edges','Around the edges'],['top-bottom','Top & bottom'],['scatter','Scattered edge accents']];
  KS.decorDefault={frame:'none',motif:'none',placement:'corners',color:'#b68b43',accent:'#29705c',width:1,inset:5,scale:4,bg:null};
  // Border geometry is normalized to each individual card panel. Older saved
  // projects retain their original fit, compositing and full-panel geometry.
  KS.borderFrameDefaults={w:100,h:100,x:0,y:0};
  KS.borderImageDefaults={...KS.borderFrameDefaults,thickness:100,left:100,right:100,top:100,bottom:100,bandX:23,bandY:23,fit:'original',layer:'original'};
  KS.borderImageLayout=v=>({...KS.borderImageDefaults,...(v||{})});
  KS.borderFrameLayout=v=>({...KS.borderFrameDefaults,...(v||{})});
  KS.borderImageFit=(p,v)=>v?.fit&&v.fit!=='original'?v.fit:p?.fit==='contain'?'contain':'stretch';
  KS.borderImageLayer=(p,v)=>v?.layer&&v.layer!=='original'?v.layer:p?.fit==='contain'?'behind':'over';
  KS.decorPanelBounds=(sf,key)=>sf.key==='inside'?{x:key==='inside-right'?sf.w/2:0,y:0,w:sf.w/2,h:sf.h}:{x:0,y:0,w:sf.w,h:sf.h};
  KS.decorKeys=sf=>sf.key==='inside'?['inside-left','inside-right']:[sf.key];
  KS.isTemplateVisible=(sf,el,settings)=>{
    const hidden=settings.templateHidden||[];
    if(el.extra||el.coverArtwork)return true;
    if(el.role&&hidden.includes(sf.key+':'+el.role))return false;
    if(el.type==='text')return !hidden.includes(sf.key+':text');
    // A personal photo placed into a template spot is not starter artwork.
    if(el.type==='photo'&&el.photo?.id)return true;
    return !hidden.includes(sf.key+':art');
  };
  function decorateCard(sf,settings,c){
    const backgrounds=[],borders=[],paperBorders=[];
    for(const key of KS.decorKeys(sf)){
      const cfg=settings.cardDecor?.[key];if(!cfg)continue;
      const d={...KS.decorDefault,...cfg},bounds=KS.decorPanelBounds(sf,key);
      const photo=c['border-'+key]?.photo;
      if(photo?.id)(KS.borderImageLayer(photo,d.imageLayout)==='behind'?paperBorders:borders).push({type:'photo',...bounds,photo,customDecoration:true,borderImage:true,imageLayout:d.imageLayout});
      if(d.bg)backgrounds.push(R(bounds.x,bounds.y,bounds.w,bounds.h,{fill:d.bg,customDecoration:true}));
      if(d.frame!=='none'||d.motif!=='none')borders.push({type:'cardDecor',...bounds,decoration:d,customDecoration:true});
    }
    // Art and photo slots are below the new frame; personal additions remain topmost.
    const firstExtra=sf.elements.findIndex(e=>e.extra),i=firstExtra<0?sf.elements.length:firstExtra;
    const base=sf.elements.slice(0,i),idx=base.findIndex(el=>el.type==='text'||el.coverArtwork);
    const splitAt=idx<0?base.length:idx;
    sf.elements=[...backgrounds,...base.slice(0,splitAt),...paperBorders,...base.slice(splitAt),...borders,...sf.elements.slice(i)];
  }

  // Build a project and merge the user's per-role content (photos, text, style overrides).
  KS.build = function (pr) {
    const b = BUILDERS[pr.type](pr);
    const c = pr.content || {};
    const th = theme(pr.settings.theme);
    // User-added photos & text boxes (stored as fractions of the surface so they survive size changes)
    b.surfaces.forEach((sf) => {
      if(sf.key==='front'&&pr.settings.front==='cover'&&!pr.settings.coverOverlays)return;
      ((pr.extras || {})[sf.key] || []).forEach((it) => {
        const role = 'x-' + it.id, x = it.fx * sf.w, y = it.fy * sf.h, w = it.fw * sf.w, h = it.fh * sf.h;
        if (it.type === 'photo') sf.elements.push(P(role, x, y, w, h, { rot: it.rot || 0, extra: true }));
        else sf.elements.push(T(role, x, y, w, h, th.body, '', { rot: it.rot || 0, extra: true, size: 18, color: isDark(sf.bg) ? '#ffffff' : th.ink }));
      });
    });
    b.surfaces.forEach((sf) => {
      sf.elements = sf.elements.map((el) => {
        const o = el.role && c[el.role];
        if (!o) return el;
        const n = Object.assign({}, el, o.style || {});
        if (el.type === 'text') {
          if(o.text != null)n.text=o.text;
          if(o.runs)n.runs=o.runs;
          if(o.box&&!el.extra){const r=o.box;Object.assign(n,{x:r.fx*sf.w,y:r.fy*sf.h,w:r.fw*sf.w,h:r.fh*sf.h,rot:r.rot||0})}
        }
        if (el.type === 'photo' && o.photo) n.photo = o.photo;
        return n;
      });
    });
    if(cardTypes.includes(pr.type))for(const sf of b.surfaces){
      sf.elements=sf.elements.filter(el=>KS.isTemplateVisible(sf,el,pr.settings));
      if(!(sf.key==='front'&&pr.settings.front==='cover'&&!pr.settings.coverOverlays))decorateCard(sf,pr.settings,c);
    }
    b.paper = KS.paper?.isClassic(pr.settings.effect) ? KS.paper.layersFor(pr.settings.effect,pr.settings) : null;
    b.byKey = Object.fromEntries(b.surfaces.map((s) => [s.key, s]));
    return b;
  };
})();
