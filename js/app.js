/* Keepsake — app UI: home, editor, photo tray, design panel, text/photo editors, print & export. */
(function () {
  const KS = window.KS;
  const $ = (s) => document.querySelector(s);

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style') el.style.cssText = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(9).forEach((c) => { if (c == null || c === false) return; el.append(c.nodeType ? c : document.createTextNode(c)); });
    return el;
  }
  const btn = (label, onclick, cls) => h('button', { class: 'btn ' + (cls || ''), onclick }, label);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const inch = (v) => (v === 0 ? '0' : v.toFixed(2).replace(/0$/, '') + '″');
  const slug = (s) => (s || 'keepsake').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'keepsake';
  const coarse = matchMedia('(pointer: coarse)').matches;

  let toastT;
  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), ms || 2400);
  }

  const S = { project: null, built: null, surf: 0, sel: null, tab: 'photos', manage: false, dragInner: false, history: [], lastPush: { key: null, t: 0 } };

  // ================= HOME =================
  const TYPE_ICONS = {
    collage: '<svg viewBox="0 0 48 48"><rect x="6" y="6" width="20" height="22" rx="2"/><rect x="28" y="6" width="14" height="10" rx="2"/><rect x="28" y="18" width="14" height="10" rx="2"/><rect x="6" y="30" width="36" height="12" rx="2"/></svg>',
    card: '<svg viewBox="0 0 48 48"><path d="M8 10 L24 14 L24 42 L8 38 Z"/><path d="M24 14 L40 10 L40 38 L24 42 Z" opacity=".55"/></svg>',
    flat: '<svg viewBox="0 0 48 48"><rect x="6" y="12" width="36" height="25" rx="2"/><rect x="31" y="16" width="7" height="8" rx="1" opacity=".5"/></svg>',
    prints: '<svg viewBox="0 0 48 48"><rect x="7" y="6" width="15" height="20" rx="1.5"/><rect x="26" y="6" width="15" height="20" rx="1.5"/><rect x="7" y="29" width="15" height="13" rx="1.5" opacity=".55"/><rect x="26" y="29" width="15" height="13" rx="1.5" opacity=".55"/></svg>',
  };

  async function showHome() {
    if (S.project) await saveNow();
    S.project = null; S.built = null; S.sel = null;
    KS.photos.clearCache();
    $('#editor').classList.add('hidden');
    $('#home').classList.remove('hidden');
    KS.workbench?.refresh();
    const grid = $('#newGrid');
    grid.innerHTML = '';
    Object.entries(KS.TYPES).forEach(([k, t]) => grid.append(
      h('button', { class: 'new-card', onclick: () => newProject(k) },
        h('span', { class: 'new-ico', html: TYPE_ICONS[k] }),
        h('span', { class: 'new-txt' }, h('b', null, t.label), h('small', null, t.blurb)))
    ));
    const list = (await KS.db.all('projects')).sort((a, b) => b.updated - a.updated);
    const pl = $('#projectList');
    pl.innerHTML = '';
    if (!list.length) pl.append(h('p', { class: 'empty' }, 'No projects yet — pick one above to get started.'));
    list.forEach((p) => pl.append(
      h('div', { class: 'proj' },
        h('button', { class: 'proj-open', onclick: () => openProject(p) },
          h('span', { class: 'proj-thumb' }, p.thumb ? h('img', { src: p.thumb, alt: '' }) : null),
          h('span', { class: 'proj-meta' }, h('b', null, p.name), h('small', null, KS.TYPES[p.type].label + ' · ' + new Date(p.updated).toLocaleDateString()))),
        h('div', { class: 'proj-actions' },
          h('button', { class: 'mini', title: 'Share editable design', onclick: () => KS.workbench.exportDesign('card',p) }, 'Share'),
          h('button', { class: 'mini', title: 'Duplicate', onclick: () => duplicate(p) }, 'Copy'),
          h('button', { class: 'mini danger', title: 'Delete', onclick: () => delProject(p) }, 'Delete')))
    ));
  }

  async function newProject(type,pop=false) {
    const n = (await KS.db.all('projects')).filter((p) => p.type === type).length + 1;
    const p = { id: 'j' + Date.now().toString(36), name: KS.TYPES[type].label + ' ' + n, type, settings: Object.assign({}, KS.DEFAULTS[type]), content: {}, updated: Date.now(), thumb: null };
    if(pop){
      const id=pop===true?'wings':pop,d=KS.paper.designs[id];
      Object.assign(p.settings,{theme:d?.theme||'garden',insideLeft:'art',effect:id,front:'art'});
      if(d){
        p.name=d.name+' '+n;
        p.content={'front-title':{text:d.title},'front-sub':{text:d.sub},'inside-msg':{text:d.msg}};
      }
    }
    if(pop==='custom'){
      p.settings.templateHidden=[...KS.templateGroupKeys];
      p.settings.popupLayers=[];
    }
    await KS.db.put('projects', p);
    openProject(p);
    if(pop==='custom')KS.designer.edit({S,openModal,closeModal,pushHistory,changed,toast});
  }
  async function duplicate(p) {
    const c = JSON.parse(JSON.stringify(p));
    c.id = 'j' + Date.now().toString(36); c.name = p.name + ' (copy)'; c.updated = Date.now();
    await KS.db.put('projects', c);
    showHome();
  }
  async function delProject(p) {
    if (!confirm(`Delete “${p.name}”? Your photos stay in the library.`)) return;
    await KS.db.del('projects', p.id);
    showHome();
  }

  // ================= EDITOR =================
  function openProject(p) {
    S.project = p;
    $('#decorateCard').hidden=!['card','flat'].includes(p.type);
    $('#send').hidden=$('[data-tab="pop"]').hidden=!['flat','card'].includes(p.type);
    S.project.settings = Object.assign({}, KS.DEFAULTS[p.type], p.settings);
    S.project.content = p.content || {};
    S.project.extras = p.extras || {};
    S.project.print = p.print || {};
    S.history = []; S.surf = 0; S.sel = null; S.tab = p.settings.effect?'pop':'photos'; S.manage = false;
    $('#home').classList.add('hidden');
    $('#editor').classList.remove('hidden');
    $('#projName').textContent = p.name;
    updateUndo();
    rebuild();
    renderTabs();
    renderDock();
    resizeStage();
  }

  function rebuild() {
    S.built = KS.build(S.project);
    if (S.surf >= S.built.surfaces.length) S.surf = 0;
  }
  function changed(panel) {
    rebuild();
    if (S.sel && !selEl()) S.sel = null;
    requestRender();
    scheduleSave();
    if (panel) { renderTabs(); renderDock(); }
  }
  const curSurf = () => S.built.surfaces[S.surf];
  const selEl = () => (S.sel ? curSurf().elements.find((e) => e.role === S.sel) : null);
  function content(role) { return S.project.content[role] || (S.project.content[role] = {}); }

  // ---- history ----
  function pushHistory(key) {
    const now = Date.now();
    if (key && S.lastPush.key === key && now - S.lastPush.t < 1200) { S.lastPush.t = now; return; }
    S.history.push(JSON.stringify({ settings: S.project.settings, content: S.project.content, extras: S.project.extras }));
    if (S.history.length > 80) S.history.shift();
    S.lastPush = { key, t: now };
    updateUndo();
  }
  function undo() {
    const s = S.history.pop();
    if (!s) return;
    const o = JSON.parse(s);
    S.project.settings = o.settings; S.project.content = o.content; S.project.extras = o.extras || {};
    S.lastPush = { key: null, t: 0 };
    updateUndo();
    changed(true);
  }
  function updateUndo() { $('#btnUndo').disabled = !S.history.length; }

  // ---- saving ----
  let saveT, thumbT = 0;
  function scheduleSave() { clearTimeout(saveT); saveT = setTimeout(saveNow, 700); }
  async function saveNow() {
    clearTimeout(saveT);
    if (!S.project) return;
    S.project.updated = Date.now();
    if (Date.now() - thumbT > 2500 || !S.project.thumb) { thumbT = Date.now(); S.project.thumb = makeThumb(); }
    try { await KS.db.put('projects', S.project); } catch (e) { toast('Couldn’t save: ' + e.message); }
  }
  function makeThumb() {
    try {
      const sf = S.built.surfaces[0], s = 300 / Math.max(sf.w, sf.h);
      const c = document.createElement('canvas');
      c.width = Math.round(sf.w * s); c.height = Math.round(sf.h * s);
      KS.drawSurface(c.getContext('2d'), sf, s, { preview: false, getImage: (id, f) => KS.photos.get(id, f) });
      return c.toDataURL('image/jpeg', 0.75);
    } catch (e) { return S.project.thumb || null; }
  }

  // ---- surface tabs ----
  function renderTabs() {
    const nav = $('#surfaceTabs');
    nav.innerHTML = '';
    const sf = S.built.surfaces;
    nav.classList.toggle('hidden', sf.length < 2);
    $('#cardFront').hidden=!['card','flat'].includes(S.project.type)||curSurf().key!=='front';
    $('#cardFront').setAttribute('aria-pressed',String(S.project.settings.front==='cover'));
    sf.forEach((s, i) => nav.append(h('button', { class: i === S.surf ? 'on' : '', onclick: () => { S.surf = i; S.sel = null; renderTabs(); renderDock(); resizeStage(); } }, s.label)));
  }

  // ================= STAGE / CANVAS =================
  const canvas = $('#canvas'), ctx = canvas.getContext('2d');
  let view = { s: 1, ox: 0, oy: 0, cw: 0, ch: 0, dpr: 1 }, rafId = 0;

  function resizeStage() {
    const st = $('#stage'), r = st.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    view.cw = r.width; view.ch = r.height; view.dpr = dpr;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    requestRender();
  }
  function layoutView() {
    const sf = curSurf(), pad = Math.min(22, view.cw * 0.05), bottom = 58;
    const s = Math.min((view.cw - pad * 2) / sf.w, (view.ch - pad - bottom) / sf.h);
    view.s = s; view.ox = (view.cw - sf.w * s) / 2; view.oy = pad + (view.ch - pad - bottom - sf.h * s) / 2;
  }
  function requestRender() { if (!rafId) rafId = requestAnimationFrame(draw); }
  function draw() {
    rafId = 0;
    if (!S.built || !view.cw) return;
    layoutView();
    const sf = curSurf();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.cw, view.ch);
    ctx.save();
    ctx.shadowColor = 'rgba(60,40,20,0.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#fff';
    ctx.fillRect(view.ox, view.oy, sf.w * view.s, sf.h * view.s);
    ctx.restore();
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.beginPath(); ctx.rect(0, 0, sf.w * view.s, sf.h * view.s); ctx.clip();
    KS.drawSurface(ctx, sf, view.s, { preview: true, sel: S.sel, getImage: (id, f) => KS.photos.get(id, f) });
    // inside spread: show the fold line
    if (S.project.type === 'card' && sf.key === 'inside') {
      ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sf.w * view.s / 2, 0); ctx.lineTo(sf.w * view.s / 2, sf.h * view.s); ctx.stroke();
    }
    if (S.guides && S.guides.length) {
      ctx.save(); ctx.translate(view.ox, view.oy);
      ctx.strokeStyle = '#e0436b'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
      ctx.beginPath();
      S.guides.forEach(([k, v]) => { if (k === 'x') { ctx.moveTo(v * view.s, 0); ctx.lineTo(v * view.s, sf.h * view.s); } else { ctx.moveTo(0, v * view.s); ctx.lineTo(sf.w * view.s, v * view.s); } });
      ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    const se = selEl();
    if (movable(se)) drawHandles(se);
  }
  let decorationPreviewRefresh=null;
  KS.photos.onload = () => { requestRender(); decorationPreviewRefresh?.(); };

  function toSurface(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - view.ox) / view.s, y: (e.clientY - r.top - view.oy) / view.s, cx: e.clientX, cy: e.clientY };
  }
  function hits(pt) {
    const out = [], els = curSurf().elements;
    for (let i = els.length - 1; i >= 0; i--) {
      const el = els[i];
      if (!el.role || (el.type !== 'photo' && el.type !== 'text')) continue;
      let dx = pt.x - (el.x + el.w / 2), dy = pt.y - (el.y + el.h / 2);
      if (el.rot) { const a = (-el.rot * Math.PI) / 180; [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }
      if (Math.abs(dx) <= el.w / 2 && Math.abs(dy) <= el.h / 2) out.push(el);
    }
    return out;
  }
  const hasImg = (el) => el && el.type === 'photo' && el.photo && el.photo.id && KS.photos.has(el.photo.id);

  // ---- added items (extras) ----
  const itemOf = (role) => (S.project.extras[curSurf().key] || []).find((i) => 'x-' + i.id === role);
  const movable = el => !!(el&&(el.extra||el.type==='text'&&el.role));
  const placementOf = el => itemOf(el.role) || {fx:el.x/curSurf().w,fy:el.y/curSurf().h,fw:el.w/curSurf().w,fh:el.h/curSurf().h,rot:el.rot||0};
  const HANDLE_PX = 22;
  function localVec(el, pt) {
    let dx = pt.x - (el.x + el.w / 2), dy = pt.y - (el.y + el.h / 2);
    if (el.rot) { const a = (-el.rot * Math.PI) / 180; [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }
    return [dx, dy];
  }
  function handleAt(el, pt) {
    if (!movable(el)) return null;
    const [dx, dy] = localVec(el, pt), r = HANDLE_PX / view.s;
    if (Math.hypot(dx - el.w / 2, dy - el.h / 2) <= r) return 'resize';
    if (Math.hypot(dx - el.w / 2, dy + el.h / 2) <= r) return 'rotate';
    return null;
  }
  function drawHandles(el) {
    const s = view.s;
    ctx.save();
    ctx.translate(view.ox + (el.x + el.w / 2) * s, view.oy + (el.y + el.h / 2) * s);
    if (el.rot) ctx.rotate((el.rot * Math.PI) / 180);
    const w = el.w * s, hh = el.h * s;
    const dot = (x, y, glyph) => {
      ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 4; ctx.fill(); ctx.shadowBlur = 0;
      ctx.lineWidth = 2; ctx.strokeStyle = '#d4573b'; ctx.stroke();
      ctx.fillStyle = '#d4573b'; ctx.font = '700 14px -apple-system, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(glyph, x, y + 1);
    };
    dot(w / 2, hh / 2, '⤡');
    dot(w / 2, -hh / 2, '↻');
    ctx.restore();
  }
  function setItem(role, props, textScale, runs0) {
    const el=curSurf().elements.find(e=>e.role===role);if(!movable(el))return;
    const it=itemOf(role),c=content(role);
    if(it)Object.assign(it,props);
    else{
      const box={...placementOf(el),...props};
      box.fw=clamp(box.fw,.04,1);box.fh=clamp(box.fh,.035,1);
      box.fx=clamp(box.fx,0,1-box.fw);box.fy=clamp(box.fy,0,1-box.fh);
      c.box=box
    }
    if(textScale){c.style={...c.style,size:clamp(Math.round(textScale.size*textScale.factor*10)/10,5,200)};if(runs0)c.runs=runs0.map(r=>({...r,style:{...r.style,...(r.style.size==null?{}:{size:clamp(Math.round(r.style.size*textScale.factor*10)/10,5,200)})}}))}
    changed(false);S.textSync?.();
  }
  function addExtra(type) {
    const sf = curSurf();
    pushHistory();
    if(sf.key==='front'&&S.project.settings.front==='cover')S.project.settings.coverOverlays=true;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    let cx = 0.5;
    if (S.project.type === 'card' && sf.key === 'inside') cx = S.project.settings.insideLeft === 'blank' ? 0.25 : 0.75;
    const mn = Math.min(sf.w, sf.h);
    let w, h;
    if (type === 'photo') { w = mn * 0.45; h = w * 1.2; }
    else { w = Math.min(sf.key === 'inside' ? sf.w * 0.42 : sf.w * 0.8, mn * 0.85); h = mn * 0.16; }
    const n = (S.project.extras[sf.key] || []).length % 5, nudge = (n - 2) * 0.045;
    (S.project.extras[sf.key] = S.project.extras[sf.key] || []).push({ id, type, fx: cx + nudge * 0.6 - w / sf.w / 2, fy: (type === 'text' ? 0.8 : 0.5) + nudge - h / sf.h / 2, fw: w / sf.w, fh: h / sf.h, rot: 0 });
    const role = 'x-' + id;
    if (type === 'text') content(role).text = 'Your text here', content(role).style = { size: Math.round(mn * 72 * 0.07) };
    else content(role).style = { frame: 'none' };
    S.sel = role;
    changed(true);
    toast(type === 'photo' ? 'Pick a photo for it — drag to move, use the corner dots to resize & rotate' : 'Type your text below — drag the box to move it', 3200);
  }
  function dupExtra(el) {
    const it = itemOf(el.role);
    pushHistory();
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const n = Object.assign({}, it, { id, fx: it.fx + 0.04, fy: it.fy + 0.04 });
    S.project.extras[curSurf().key].push(n);
    S.project.content['x-' + id] = JSON.parse(JSON.stringify(S.project.content[el.role] || {}));
    S.sel = 'x-' + id;
    changed(true);
  }
  function delExtra(el) {
    pushHistory();
    const arr = S.project.extras[curSurf().key];
    arr.splice(arr.findIndex((i) => 'x-' + i.id === el.role), 1);
    delete S.project.content[el.role];
    S.sel = null;
    changed(true);
  }
  function layerExtra(el, dir) {
    const arr = S.project.extras[curSurf().key], i = arr.findIndex((x) => 'x-' + x.id === el.role), j = i + dir;
    if (j < 0 || j >= arr.length) { toast(dir > 0 ? 'Already on top' : 'Already at the back of the added items'); return; }
    pushHistory();
    [arr[i], arr[j]] = [arr[j], arr[i]];
    changed(false);
  }
  const extraActions = (el) => h('div', { class: 'btn-row' },
    btn('Duplicate', () => dupExtra(el)), btn('Forward', () => layerExtra(el, 1)), btn('Backward', () => layerExtra(el, -1)), btn('Delete', () => delExtra(el), 'danger'));

  const pointers = new Map();
  let gest = null;
  const dragsInner = (el) => el && el.extra && el.type === 'photo' && hasImg(el) && S.dragInner && S.sel === el.role;
  function select(role) { if (S.sel !== role) { S.sel = role; renderDock(); } }

  canvas.addEventListener('pointerdown', (e) => {
    if (!S.built || (e.pointerType==='mouse'&&e.button!==0)) return;
    e.preventDefault();
    if(window.getSelection()?.rangeCount && !window.getSelection().isCollapsed)window.getSelection().removeAllRanges();
    canvas.setPointerCapture(e.pointerId);
    const pt = toSurface(e);
    pointers.set(e.pointerId, pt);
    if (pointers.size === 1) {
      const sel = selEl(), hnd = handleAt(sel, pt), hs = hits(pt);
      const top = hnd ? sel : hs[0] || null;
      gest = { type: 'tap', start: pt, top, handle: hnd, moved: false, photo: top && movable(top) ? (dragsInner(top) ? top : null) : hs.find((x) => hasImg(x) && !x.extra) || null };
    } else if (gest) {
      // Do not let a second finger resize, zoom, pan or select an object.
      // Keep the whole gesture blocked until every finger is lifted.
      gest.type='blocked';gest.moved=true;S.guides=[];requestRender();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !gest) return;
    if(gest.type==='blocked'||pointers.size!==1)return;
    e.preventDefault();
    const pt = toSurface(e);
    pointers.set(e.pointerId, pt);
    const sf = curSurf();
    if (gest.type === 'tap' && Math.hypot(pt.cx - gest.start.cx, pt.cy - gest.start.cy) > 6) {
      gest.moved = true;
      const t = gest.top;
      if (gest.handle) {
        gest.type = gest.handle; gest.it0 = {...placementOf(t)}; gest.size0 = t.size; gest.el0 = t;
        pushHistory();
      } else if (movable(t) && !dragsInner(t)) {
        gest.type = 'move'; gest.it0 = {...placementOf(t)};
        pushHistory(); select(t.role);
      } else if (gest.photo) {
        gest.type = 'pan';
        const p = gest.photo.photo;
        gest.p0 = { px: p.px || 0, py: p.py || 0 };
        pushHistory('pan' + Date.now());
        select(gest.photo.role);
      }
    }
    if (gest.type === 'move') {
      const o = gest.it0, w = o.fw * sf.w, hh = o.fh * sf.h, thr = 9 / view.s;
      let cx = (o.fx + (pt.x - gest.start.x) / sf.w) * sf.w + w / 2, cy = (o.fy + (pt.y - gest.start.y) / sf.h) * sf.h + hh / 2;
      // snap centers to the page/panel middles and to other items' centers
      const gx = [sf.w / 2], gy = [sf.h / 2];
      if (S.project.type === 'card' && sf.key === 'inside') gx.push(sf.w / 4, (sf.w * 3) / 4);
      sf.elements.forEach((e) => { if (e.role && e.role !== gest.top.role && (e.type === 'photo' || e.type === 'text')) { gx.push(e.x + e.w / 2); gy.push(e.y + e.h / 2); } });
      S.guides = [];
      const bx = gx.reduce((best, g) => (Math.abs(cx - g) < Math.abs(cx - best) ? g : best), Infinity);
      const by = gy.reduce((best, g) => (Math.abs(cy - g) < Math.abs(cy - best) ? g : best), Infinity);
      if (Math.abs(cx - bx) < thr) { cx = bx; S.guides.push(['x', bx]); }
      if (Math.abs(cy - by) < thr) { cy = by; S.guides.push(['y', by]); }
      setItem(gest.top.role, { fx: (cx - w / 2) / sf.w, fy: (cy - hh / 2) / sf.h });
    } else if (gest.type === 'resize') {
      const o = gest.it0, el = gest.el0;
      const [lx, ly] = localVec(el, pt);
      const w = Math.max(0.3, Math.abs(lx) * 2), hh = Math.max(0.25, Math.abs(ly) * 2);
      const cx = (o.fx + o.fw / 2) * sf.w, cy = (o.fy + o.fh / 2) * sf.h;
      setItem(el.role, { fw: w / sf.w, fh: hh / sf.h, fx: (cx - w / 2) / sf.w, fy: (cy - hh / 2) / sf.h });
    } else if (gest.type === 'rotate') {
      const el = gest.el0, cx = el.x + el.w / 2, cy = el.y + el.h / 2;
      const base = (Math.atan2(-el.h / 2, el.w / 2) * 180) / Math.PI;
      let r = (Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI - base;
      r = ((r + 540) % 360) - 180;
      const snap = Math.round(r / 90) * 90;
      if (Math.abs(r - snap) < 5) r = snap;
      setItem(el.role, { rot: Math.round(r * 10) / 10 });
    } else if (gest.type === 'pan') {
      let dx = pt.x - gest.start.x, dy = pt.y - gest.start.y;
      const el = gest.photo;
      if (el.rot) { const a = (-el.rot * Math.PI) / 180; [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }
      const ph = (content(el.role).photo) || el.photo;
      const m = KS.photos.meta.get(ph.id), g = KS.photoGeom(Object.assign({}, el, { photo: ph }), m.w, m.h);
      const px = g.ox > 0.001 ? clamp(gest.p0.px + dx / g.ox, -1, 1) : 0;
      const py = g.oy > 0.001 ? clamp(gest.p0.py + dy / g.oy, -1, 1) : 0;
      setPhotoProp(el.role, { px, py });
    }
  });
  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (e.type === 'pointerup' && gest && gest.type === 'tap' && !gest.moved && pointers.size === 0 && !gest.handle) {
      const el = gest.top;
      S.sel = el ? el.role : null;
      renderDock();
      requestRender();
    }
    if (pointers.size === 0) { gest = null; if (S.guides && S.guides.length) { S.guides = []; requestRender(); } }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('lostpointercapture', endPointer);
  // Trackpad pinches and wheel gestures must not silently zoom artwork.
  canvas.addEventListener('wheel', (e) => { if(e.ctrlKey)e.preventDefault(); }, { passive: false });


  function setPhotoProp(role, props) {
    const c = content(role);
    if (!c.photo) return;
    c.photo = Object.assign({}, c.photo, props);
    changed(false);
    if (props.zoom != null) { const z = $('#zoomRange'); if (z) z.value = props.zoom; }
  }

  // ================= PHOTOS =================
  function usedIds() {
    const set = new Set();
    S.built.surfaces.forEach((sf) => sf.elements.forEach((el) => { if (el.photo && el.photo.id) set.add(el.photo.id); }));
    return set;
  }
  function emptySlots() {
    const order = [S.surf, ...S.built.surfaces.map((_, i) => i).filter((i) => i !== S.surf)];
    const roles = [];
    order.forEach((i) => S.built.surfaces[i].elements.forEach((el) => {
      if (el.type === 'photo' && el.role && !hasImg(el) && !roles.includes(el.role)) roles.push(el.role);
    }));
    return roles;
  }
  const newPhoto = (id) => ({ id, zoom: 1, px: 0, py: 0, r: 0, filter: 'none', fit: 'cover' });
  function assign(role, id) {
    const m = KS.photos.meta.get(id), p = newPhoto(id);
    if (role==='front-cover'||(m && m.alpha && !role.startsWith('x-'))) p.fit = 'contain';
    content(role).photo = p;
    if (role.startsWith('x-') && m) fitItemToPhoto(role, m);
  }
  // Make an added photo's box match the picture's shape (same area, same center).
  function fitItemToPhoto(role, m) {
    for (const sf of S.built.surfaces) {
      const it = (S.project.extras[sf.key] || []).find((i) => 'x-' + i.id === role);
      if (!it) continue;
      if (((content(role).style || {}).frame) === 'polaroid') return;
      const cx = (it.fx + it.fw / 2) * sf.w, cy = (it.fy + it.fh / 2) * sf.h, ar = m.w / m.h;
      let w = Math.sqrt(it.fw * sf.w * it.fh * sf.h * ar), hh = w / ar;
      const k = Math.min(1, (sf.w * 0.9) / w, (sf.h * 0.9) / hh);
      w *= k; hh *= k;
      Object.assign(it, { fw: w / sf.w, fh: hh / sf.h, fx: (cx - w / 2) / sf.w, fy: (cy - hh / 2) / sf.h });
      return;
    }
  }

  function pickPhoto(id) {
    const el = selEl();
    if (el && el.type === 'photo') { pushHistory(); assign(el.role, id); changed(true); return; }
    const slots = emptySlots();
    if (slots.length) { pushHistory(); assign(slots[0], id); changed(true); return; }
    toast('Tap a photo spot on the page first, then pick a photo to put there.');
  }
  function fillSlots(ids) {
    if (!ids.length) return 0;
    const el = selEl();
    pushHistory();
    let n = 0;
    if (el && el.type === 'photo' && (ids.length === 1||el.coverArtwork)) { assign(el.role, ids[0]); n = 1; }
    else {
      const slots = emptySlots();
      ids.forEach((id, i) => { if (slots[i]) { assign(slots[i], id); n++; } });
    }
    changed(true);
    return n;
  }
  function autoFill() {
    const used = usedIds();
    const ids = KS.photos.list().map((m) => m.id).filter((id) => !used.has(id));
    if (!emptySlots().length) { toast('Every spot already has a photo.'); return; }
    if (!ids.length) { toast('Add some photos first.'); return; }
    S.sel = null;
    fillSlots(ids);
  }

  async function importBlobs(blobs) {
    blobs = [...blobs].filter((b) => !b.type || b.type.startsWith('image/'));
    if (!blobs.length) return;
    const ids = [];
    for (let i = 0; i < blobs.length; i++) {
      toast(blobs.length > 1 ? `Adding photo ${i + 1} of ${blobs.length}…` : 'Adding photo…', 60000);
      try { ids.push((await KS.photos.import(blobs[i])).id); } catch (e) { toast(e.message || 'Couldn’t add that photo'); }
    }
    if (!S.project) return;
    const placed = fillSlots(ids);
    toast(placed ? `Added ${ids.length} photo${ids.length > 1 ? 's' : ''}` : `Added to your photos — tap a spot, then a photo`);
    renderDock();
  }

  async function pasteImage() {
    try {
      if (!navigator.clipboard || !navigator.clipboard.read) throw new Error('nope');
      const items = await navigator.clipboard.read();
      const blobs = [];
      for (const it of items) {
        const t = it.types.find((x) => x.startsWith('image/'));
        if (t) blobs.push(await it.getType(t));
      }
      if (!blobs.length) { toast('No image on the clipboard. Long-press a picture and choose “Copy”.', 3500); return; }
      importBlobs(blobs);
    } catch (e) {
      toast('Couldn’t read the clipboard here. Save the image to Photos and add it from your library.', 4000);
    }
  }

  async function deletePhoto(id) {
    if (!confirm('Remove this photo from your library? It will be removed from any project using it.')) return;
    await KS.photos.remove(id);
    changed(true);
  }

  function webModal() {
    const input = h('input', { type: 'url', placeholder: 'https://… image link', autocapitalize: 'off', autocorrect: 'off', inputmode: 'url' });
    const status = h('p', { class: 'hint' });
    const q = h('input', { type: 'search', placeholder: 'Search for… (e.g. “sunflowers”)' });
    const go = async () => {
      const url = input.value.trim();
      if (!/^https?:\/\//i.test(url)) { status.textContent = 'Paste a full link starting with https://'; return; }
      status.textContent = 'Downloading…';
      try {
        const r = await fetch(url, { mode: 'cors' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const b = await r.blob();
        if (!b.type.startsWith('image/')) throw new Error('not an image');
        closeModal();
        importBlobs([b]);
      } catch (e) {
        status.innerHTML = 'That site won’t let other apps download its pictures. Instead: open the picture, <b>long-press → Copy</b>, then come back and tap <b>Paste</b>. (Or “Save to Photos” and add it from your library.)';
      }
    };
    const search = (base) => { const t = q.value.trim(); window.open(base + encodeURIComponent(t || 'photo'), '_blank'); };
    openModal(h('div', { class: 'sheet' },
      h('div', { class: 'sheet-head' }, h('h3', null, 'Photos from the internet'), h('button', { class: 'icon-btn', onclick: closeModal }, '✕')),
      h('div', { class: 'field' }, h('label', null, 'Find a picture'), q,
        h('div', { class: 'btn-row' }, btn('Google Images', () => search('https://www.google.com/search?tbm=isch&q=')), btn('Unsplash (free)', () => search('https://unsplash.com/s/photos/')), btn('Pexels (free)', () => search('https://www.pexels.com/search/')))),
      h('ol', { class: 'steps' },
        h('li', null, 'Open the picture you like.'),
        h('li', null, 'Long-press it and choose ', h('b', null, 'Copy'), '.'),
        h('li', null, 'Come back here and tap ', h('b', null, 'Paste image'), '.')),
      btn('Paste image', () => { closeModal(); pasteImage(); }, 'primary wide'),
      h('div', { class: 'field' }, h('label', null, 'Or paste an image link'), input, btn('Add from link', go, 'wide')),
      status,
      h('p', { class: 'fine' }, 'Only use pictures you have permission to print.')));
  }

  // ================= DOCK =================
  function renderDock() {
    const body = $('#dockBody');
    S.textSync=null;S.textSelection=null;body.innerHTML = '';
    const el = selEl();
    $('#dock').classList.toggle('text-active',el?.type==='text');
    $('#dockTabs').classList.toggle('hidden', !!el);
    document.querySelectorAll('#dockTabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
    if (el && el.type === 'photo') body.append(photoEditor(el));
    else if (el && el.type === 'text') body.append(textEditor(el));
    else if (S.tab === 'photos') body.append(photosPanel());
    else if(S.tab==='pop')body.append(pop.panel()); else body.append(designPanel());
  }

  function tray(onPick, opts) {
    const used = usedIds(), list = KS.photos.list();
    const wrap = h('div', { class: 'tray' + (opts && opts.manage ? ' manage' : '') });
    wrap.append(h('button', { class: 'thumb add', onclick: () => $('#fileInput').click(), title: 'Add photos' }, '+'));
    list.forEach((m) => wrap.append(
      h('button', { class: 'thumb' + (used.has(m.id) ? ' used' : '') + (m.alpha ? ' alpha' : ''), onclick: () => (opts && opts.manage ? deletePhoto(m.id) : onPick(m.id)) },
        h('img', { src: KS.photos.thumbURL(m.id), alt: '', loading: 'lazy' }),
        opts && opts.manage ? h('span', { class: 'x' }, '×') : null)));
    return wrap;
  }

  function photoAssetsDesigner(ids=[]){
    if(S.project.type!=='card')return;
    KS.designer.edit({S,openModal,closeModal,pushHistory,changed,toast,openPhotoAssets:true,initialPhotoIds:ids})
  }
  function photosPanel() {
    const n = KS.photos.list().length, empties = emptySlots().length;
    return h('div', { class: 'panel' },
      h('div', { class: 'btn-row scroll' },
        btn('＋ Photo library', () => $('#fileInput').click(), 'primary'),
        btn('Camera', () => $('#camInput').click()),
        btn('Paste', pasteImage),
        btn('From web', webModal),
        n ? btn('Auto-fill', autoFill) : null,
        n ? btn(S.manage ? 'Done' : 'Manage', () => { S.manage = !S.manage; renderDock(); }, S.manage ? 'on' : '') : null),
      S.project.type==='card'?btn('Use photos as pop-ups',()=>photoAssetsDesigner(),'wide small'):null,
      n ? tray(pickPhoto, { manage: S.manage }) : h('div', { class: 'empty-tray' }, 'Add photos from your phone, camera, or the web. They’ll drop into the empty spots automatically.'),
      h('p', { class: 'hint' }, S.manage ? 'Tap a photo to remove it from your library.' :
        empties ? `${empties} empty spot${empties > 1 ? 's' : ''}. Tap a photo to fill the next one, or tap a spot on the page first to choose where it goes.` :
          'Tap a photo on the page to adjust or replace it. Want more pictures? Tap ＋ Photo on the page.'));
  }

  // Dedicated cover artwork uses a fixed physical page slot, so nothing
  // can accidentally drag or resize it out of alignment. Old artwork remains
  // in the project and can be restored by switching the front design.
  function cardFront(source=null){
    if(!isCard())return;
    pushHistory();
    const s=S.project.settings;
    if(s.front!=='cover'||source)s.coverOverlays=false;
    s.front='cover';
    if(source){
      content('front-cover').photo={...newPhoto(source.id),fit:'contain',r:source.r||0,filter:source.filter||'none'};
    }
    S.surf=S.built.surfaces.findIndex(sf=>sf.key==='front');
    S.sel='front-cover';S.manage=false;S.tab='design';
    changed(true);resizeStage();
  }
  function coverOptions(el){
    const s=S.project.settings,sf=curSurf(),photo=el.photo,meta=photo&&KS.photos.meta.get(photo.id);
    const fitted=photo?.fit==='cover'?'cover':'contain';
    const choice=(name,on,act)=>h('button',{class:'chip'+(on?' on':''),'aria-pressed':String(on),onclick:act},name);
    const upd=(k,v)=>{pushHistory();s[k]=v;changed(true)};
    const fit=(v)=>{pushHistory();setPhotoProp(el.role,{fit:v,zoom:1,px:0,py:0});renderDock()};
    const frame=el.w/el.h;
    const image=meta?((photo.r||0)%180?meta.h/meta.w:meta.w/meta.h):0;
    const mismatch=meta?Math.abs(Math.log(image/frame))>.012:false;
    const dimensions=h('p',{class:'cover-size'},'Card: '+inch(sf.w)+' × '+inch(sf.h)+' · '+Math.round(el.w*300)+' × '+Math.round(el.h*300)+' px at 300 dpi');
    return h('div',{class:'cover-options'},
      dimensions,
      photo?h('div',{class:'field'},h('label',null,'Artwork fit'),h('div',{class:'cover-fits'},
        choice('Fit whole artwork',fitted==='contain',()=>fit('contain')),
        choice('Fill cover (crop)',fitted==='cover',()=>fit('cover'))),
        h('p',{class:'hint'},mismatch?(fitted==='contain'?'The full design stays visible; white space may appear on two edges.':'Art fills the cover; some edges may be cropped.'):'Artwork keeps its original proportions.')):null,
      h('div',{class:'field'},h('label',null,'Print margin'),h('div',{class:'chips'},
        ...[[0,'None'],[.125,'⅛″'],[.25,'¼″']].map(([v,n])=>choice(n,(s.coverInset||0)===v,()=>upd('coverInset',v)))),
        h('p',{class:'hint'},'Use a margin if your printer cannot print to the paper edge.')),
      h('label',{class:'cover-overlay'},h('input',{type:'checkbox',checked:!!s.coverOverlays,onchange:e=>upd('coverOverlays',e.target.checked),'aria-label':'Show extra front elements'}),'Show extra front elements & borders'),
      h('p',{class:'hint'},'Existing cover photos, text boxes and borders can be shown again. Other card pages are unchanged.'));
  }
  // ---- design panel (schema-driven) ----
  const SCHEMA = {
    collage: [
      { k: 'paper', label: 'Paper size', type: 'chips', opts: () => ['letter', 'a4', '4x6', '5x7', '8x10', 'sq8'].map((k) => [k, KS.PAPERS[k].label]) },
      { k: 'orient', label: 'Orientation', type: 'chips', opts: [['portrait', 'Portrait'], ['landscape', 'Landscape']], hide: (s) => s.paper === 'sq8' },
      { k: 'layout', label: 'Layout', type: 'layouts' },
      { k: 'gap', label: 'Spacing', type: 'range', min: 0, max: 0.5, step: 0.02, fmt: inch, hide: (s) => s.layout === 'scatter' },
      { k: 'margin', label: 'Outer margin', type: 'range', min: 0, max: 1, step: 0.05, fmt: inch },
      { k: 'radius', label: 'Rounded corners', type: 'range', min: 0, max: 0.6, step: 0.02, fmt: inch, hide: (s) => s.layout === 'scatter' || s.frame === 'polaroid' },
      { k: 'frame', label: 'Photo frame', type: 'chips', opts: [['none', 'None'], ['border', 'White border'], ['polaroid', 'Instant photo']], hide: (s) => s.layout === 'scatter' },
      { k: 'bg', label: 'Background', type: 'color' },
      { k: 'title', label: 'Title', type: 'toggle' },
      { k: 'theme', label: 'Title style', type: 'themes', hide: (s) => !s.title },
    ],
    card: [
      { k: 'fold', label: 'Card type', type: 'chips', opts: [['half', 'Half-fold · 5½×8½ (2 pages)'], ['quarter', 'Quarter-fold · 4¼×5½ (1 page)']] },
      { k: 'theme', label: 'Theme', type: 'themes' },
      { k: 'front', label: 'Front design', type: 'chips', opts: [['cover','Card front artwork'],['art','Illustrated'],['full', 'Full photo'], ['framed', 'Framed photo'], ['trio', '3 photos'], ['text', 'Text only']] },
      { k: 'insideLeft', label: 'Inside left', type: 'chips', opts: [['art','Illustrated'],['blank', 'Blank'], ['photo', 'Photo'], ['quote', 'Quote']] },
      { k: 'paper', label: 'Paper', type: 'chips', opts: [['letter', 'Letter'], ['a4', 'A4']] },
      { k: 'guides', label: 'Fold marks', type: 'toggle' },
    ],
    flat: [
      { k: 'size', label: 'Size', type: 'chips', opts: [['4x6', '4×6'], ['5x7', '5×7']] },
      { k: 'orient', label: 'Orientation', type: 'chips', opts: [['portrait', 'Portrait'], ['landscape', 'Landscape']] },
      { k: 'theme', label: 'Theme', type: 'themes' },
      { k: 'front', label: 'Front design', type: 'chips', opts: [['cover','Card front artwork'],['art','Illustrated'],['full', 'Full photo'], ['clean', 'Photo only'], ['framed', 'Framed photo'], ['trio', '3 photos'], ['text', 'Text only']] },
      { k: 'back', label: 'Back', type: 'chips', opts: [['none', 'None'], ['note', 'Note'], ['postcard', 'Postcard']] },
      { k: 'printOn', label: 'Print on', type: 'chips', opts: [['exact', 'Card-size paper'], ['letter', 'Letter + cut marks']] },
    ],
    prints: [
      { k: 'size', label: 'Print size', type: 'chips', opts: () => Object.entries(KS.PRINT_SIZES).map(([k, v]) => [k, v[2]]) },
      { k: 'paper', label: 'Paper', type: 'chips', opts: [['letter', 'Letter'], ['a4', 'A4']] },
      { k: 'mode', label: 'Photos', type: 'chips', opts: [['different', 'Different photos'], ['repeat', 'Same photo repeated']] },
      { k: 'border', label: 'White border', type: 'toggle' },
      { k: 'cut', label: 'Cut marks', type: 'toggle' },
    ],
  };
  const SWATCHES = ['#ffffff', '#f7f1e6', '#f3e3d3', '#f8e1e4', '#dfe8dc', '#dde9f3', '#c9a77c', '#2b2b2b', '#111111'];

  function setSetting(k, v, live) {
    if(k==='front'&&v==='cover'){cardFront();return}
    pushHistory(live ? 'set-' + k : null);
    S.project.settings[k] = v;
    changed(!live);
  }

  function layoutSVG(L, orient) {
    const land = orient === 'landscape', W = land ? 40 : 30, H = land ? 30 : 40;
    let inner = '';
    if (L.scatter) {
      let items = L.scatter;
      if (land) items = items.map(([cx, cy, sz, r]) => [cy, cx, sz, r]);
      const mn = Math.min(W, H);
      items.forEach(([cx, cy, sz, r]) => {
        const w = sz * mn * 0.9, hh = w * 1.18;
        const x = clamp(cx * W - w / 2, 1, W - w - 1), y = clamp(cy * H - hh / 2, 1, H - hh - 1);
        inner += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" transform="rotate(${r} ${x + w / 2} ${y + hh / 2})" class="pol"/>`;
      });
    } else {
      KS.layoutRects(L, orient).forEach((r) => { inner += `<rect x="${r[0] * W + 1}" y="${r[1] * H + 1}" width="${r[2] * W - 2}" height="${r[3] * H - 2}" rx="1"/>`; });
    }
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${inner}</svg>`;
  }

  function control(def, s) {
    const cur = s[def.k];
    const row = h('div', { class: 'field' });
    const label = h('label', null, def.label);
    row.append(label);
    if (def.type === 'chips') {
      const opts = typeof def.opts === 'function' ? def.opts() : def.opts;
      row.append(h('div', { class: 'chips' }, opts.map(([v, l]) => h('button', { class: 'chip' + (cur === v ? ' on' : ''), onclick: () => setSetting(def.k, v) }, l))));
    } else if (def.type === 'range') {
      const val = h('span', { class: 'val' }, def.fmt ? def.fmt(cur) : cur);
      label.append(val);
      row.append(h('input', { type: 'range', min: def.min, max: def.max, step: def.step, value: cur, oninput: (e) => { const v = parseFloat(e.target.value); val.textContent = def.fmt ? def.fmt(v) : v; setSetting(def.k, v, true); } }));
    } else if (def.type === 'toggle') {
      row.classList.add('inline');
      row.append(h('button', { class: 'switch' + (cur ? ' on' : ''), role: 'switch', 'aria-checked': cur ? 'true' : 'false', onclick: () => setSetting(def.k, !cur) }, h('i')));
    } else if (def.type === 'color') {
      row.append(h('div', { class: 'swatches' },
        SWATCHES.map((c) => h('button', { class: 'sw' + (cur === c ? ' on' : ''), style: `background:${c}`, 'aria-label': c, onclick: () => setSetting(def.k, c) })),
        h('label', { class: 'sw custom', title: 'Custom color' }, h('input', { type: 'color', value: cur, onchange: (e) => setSetting(def.k, e.target.value) }))));
    } else if (def.type === 'layouts') {
      const orient = s.paper === 'sq8' ? 'portrait' : s.orient;
      row.append(h('div', { class: 'layouts' }, KS.LAYOUTS.map((L) => h('button', { class: 'lay' + (cur === L.id ? ' on' : ''), onclick: () => setSetting('layout', L.id), html: layoutSVG(L, orient) + `<small>${KS.layoutCount(L)}</small>` }))));
    } else if (def.type === 'themes') {
      row.append(h('div', { class: 'chips' }, Object.entries(KS.THEMES).map(([k, t]) => h('button', {
        class: 'chip theme' + (cur === k ? ' on' : ''), onclick: () => setSetting('theme', k),
        style: `font-family:'${t.title.font}';font-weight:${t.title.weight};${t.title.italic ? 'font-style:italic;' : ''}background:${t.bg};color:${t.ink};border-color:${cur === k ? t.accent : ''}`,
      }, t.label))));
    }
    return row;
  }

  const isCard=()=>['card','flat'].includes(S.project?.type);
  const templateName=r=>({'front-title':'Cover title','front-sub':'Cover subtitle','front-photo':'Cover photo spot','front-photo2':'Second photo spot','front-photo3':'Third photo spot','inside-msg':'Inside message','inside-quote':'Inside quote','inside-photo':'Inside photo spot','back-text':'Back signature','note-msg':'Back note','pc-msg':'Postcard message'}[r]||r);
  function setTemplateHidden(keys){
    S.project.settings.templateHidden=[...new Set(keys)];
  }
  function toggleTemplateKey(key,hide){
    const keys=new Set(S.project.settings.templateHidden||[]);
    if(hide)keys.add(key);else keys.delete(key);
    setTemplateHidden(keys)
  }
  function removeTemplateItem(el){
    pushHistory();toggleTemplateKey(curSurf().key+':'+el.role,true);S.sel=null;changed(true);toast('Template item removed. Restore it in Template elements.')
  }
  function surfacePreview(cv,sf,bounds=null,density=1){
    const r=bounds||{x:0,y:0,w:sf.w,h:sf.h},scale=Math.min(560/r.w,370/r.h)*density;
    cv.width=Math.max(1,Math.round(r.w*scale));cv.height=Math.max(1,Math.round(r.h*scale));
    const c=cv.getContext('2d');c.translate(-r.x*scale,-r.y*scale);KS.drawSurface(c,sf,scale,{preview:false,getImage:(id,f)=>KS.photos.get(id,f)})
  }
  function templateEditor(){
    if(!isCard())return;
    let side=curSurf().key;
    const preview=h('canvas',{class:'card-style-preview'}),tabs=h('div',{class:'chips style-tabs'}),controls=h('div',{class:'template-controls'}),status=h('p',{class:'hint','aria-live':'polite'});
    const body=h('div',{class:'sheet studio-sheet'},h('div',{class:'sheet-head'},h('h3',null,'Template elements'),btn('Done',closeModal,'primary small')),
      h('p',{class:'hint'},'Show or hide starter artwork and text. Your added photos, new text boxes and decorations are kept. Edited template text is hidden, not erased, and can be restored.'),tabs,preview,controls,
      h('div',{class:'btn-row'},btn('Clear starter design',()=>{
        pushHistory();setTemplateHidden([...S.project.settings.templateHidden||[],...KS.templateGroupKeys]);
        const settings=S.project.settings;
        if(S.project.type==='card'&&KS.paper.isClassic(settings.effect)&&settings.popupLayers==null)settings.popupLayers=[];
        else if(!settings.effect)settings.effect='plain';
        S.sel=null;changed(true);refresh();toast('Starter design cleared. Your own additions are kept.')
      },'danger'),btn('Restore template items',()=>{pushHistory();setTemplateHidden([]);changed(true);refresh();toast('Template artwork and text restored.')},'small')),
      status,h('p',{class:'hint'},'Use the Pop-up Designer to add or remove paper layers. Clearing starter artwork does not delete photos from your library.'));
    function refresh(){
      const sf=S.built.byKey[side]||curSurf(),hides=new Set(S.project.settings.templateHidden||[]),artKey=side+':art',textKey=side+':text';
      tabs.replaceChildren(...S.built.surfaces.map(s=>h('button',{class:'chip'+(s.key===side?' on':''),'aria-pressed':s.key===side?'true':'false',onclick:()=>{side=s.key;refresh()}},s.label)));
      surfacePreview(preview,sf);
      const source=KS.build({...S.project,settings:{...S.project.settings,templateHidden:[]}}).byKey[side];
      function check(key,label,on,disabled=false){
        const input=h('input',{type:'checkbox',checked:on,disabled,'aria-label':label,onchange:e=>{pushHistory();toggleTemplateKey(key,!e.target.checked);S.sel=null;changed(true);refresh()}});
        return h('label',{class:'template-option'},input,h('span',null,label));
      }
      controls.replaceChildren(check(artKey,'Show starter artwork, borders & empty photo spots',!hides.has(artKey)),check(textKey,'Show template text',!hides.has(textKey)));
      const roles=source.elements.filter(e=>e.role&&!e.extra&&!e.coverArtwork);
      if(roles.length){
        controls.append(h('h4',null,'Individual template items'));
        for(const el of roles){
          const groupHidden=el.type==='text'?hides.has(textKey):el.type==='photo'&&!el.photo?.id?hides.has(artKey):false;
          controls.append(check(side+':'+el.role,templateName(el.role),!groupHidden&&!hides.has(side+':'+el.role),groupHidden))
        }
      }
      if(S.project.type==='card'&&KS.paper.isClassic(S.project.settings.effect)){
        const n=KS.paper.layersFor(S.project.settings.effect,S.project.settings).length;
        const clear=btn('Remove all pop-up layers',()=>{pushHistory();S.project.settings.popupLayers=[];changed(true);refresh();toast('All pop-up layers removed.')},'small danger');clear.disabled=n===0;
        const restore=btn('Restore base pop-up layers',()=>{if(n&& !confirm('Replace your current paper layers with the original template layers?'))return;pushHistory();delete S.project.settings.popupLayers;changed(true);refresh()},'small');
        controls.append(h('h4',null,'Paper pop-ups'),h('p',{class:'hint'},n+' of 6 layers'),h('div',{class:'btn-row'},clear,restore));
      }
      status.textContent='Changes are saved to this design. Undo is available.';
    }
    refresh();openModal(body)
  }
  function decorationEditor(){
    if(!isCard())return;
    const panels=S.built.surfaces.flatMap(sf=>KS.decorKeys(sf));
    let panel=curSurf().key==='inside'?'inside-left':curSurf().key;
    const draft=JSON.parse(JSON.stringify(S.project.settings.cardDecor||{}));
    const preview=h('canvas',{class:'card-style-preview','aria-label':'Live border preview. Drag to move the border.',tabindex:0}),tabs=h('div',{class:'chips style-tabs'}),controls=h('div',{class:'decor-controls'});
    const borders={...S.project.content};
    let drag=null,dragTarget='imageLayout',linked={imageLayout:true,frameLayout:true},liveMap={};
    const guide=h('input',{type:'checkbox','aria-label':'Writing-area guide',onchange:()=>repaint()});
    const dragChoice=h('select',{'aria-label':'Drag moves',onchange:e=>{dragTarget=e.target.value}},h('option',{value:'imageLayout'},'Move image border'),h('option',{value:'frameLayout'},'Move built-in frame'));
    const guideRow=h('div',{class:'border-preview-tools'},h('label',null,guide,' Writing-area guide'),dragChoice);

    const presets={
      'Christmas garland':{frame:'pine',color:'#245a43',accent:'#bd3036',bg:'#fffbef'},
      'Peppermint':{frame:'candy',color:'#b92c39',accent:'#277459'},
      'Birthday blooms':{frame:'flower',color:'#ce5363',accent:'#f5ba43'},
      'Gilded Deco':{frame:'deco',color:'#cca65d',accent:'#ffe3a8',bg:'#163147'},
      'Love letters':{frame:'lace',motif:'hearts',color:'#a42e46',accent:'#c78561'},
      'Garden wedding':{frame:'vine',color:'#35694e',accent:'#8caa77'},
      'Air mail':{frame:'post',color:'#bb443b',accent:'#285382'},
      'Night sky':{frame:'spark',color:'#d9ad5d',accent:'#fff2c0',bg:'#142f46'},
      'Classic stars':{frame:'double',motif:'stars',placement:'corners',color:'#b68b43',accent:'#287263',scale:3.6},
      'Midnight sparkle':{frame:'single',motif:'stars',placement:'scatter',color:'#e8bc66',accent:'#f6dda1',scale:3,bg:'#17344a'},
      'Winter wonder':{frame:'double',motif:'snowflakes',placement:'edges',color:'#346879',accent:'#9dc4d3',scale:3.3},
      'Botanical':{frame:'ornate',motif:'leaves',placement:'corners',color:'#426e59',accent:'#b38f3c',scale:5},
      'Celebration':{frame:'dashed',motif:'dots',placement:'scatter',color:'#d35d52',accent:'#d6aa36',scale:4},
      'Romantic':{frame:'rounded',motif:'hearts',placement:'top-bottom',color:'#a04659',accent:'#d19187',scale:3.6},
      'Minimal':{frame:'single',motif:'none',color:'#436671',width:.9,scale:4}
    };
    const surfaceKey=()=>panel.startsWith('inside-')?'inside':panel;
    const current=()=>({...KS.decorDefault,...draft[panel]});
    const roleFor=()=> 'border-'+panel;
    const layoutFor=kind=>kind==='imageLayout'?KS.borderImageLayout(current().imageLayout):KS.borderFrameLayout(current().frameLayout);
    function repaint(){
      const b=KS.build({...S.project,content:borders,settings:{...S.project.settings,cardDecor:draft,coverOverlays:panel==='front'||S.project.settings.coverOverlays}}),sf=b.byKey[surfaceKey()];
      if(!sf)return;
      surfacePreview(preview,sf,KS.decorPanelBounds(sf,panel),2);
      const photo=borders[roleFor()]?.photo,meta=photo&&KS.photos.meta.get(photo.id);
      if(guide.checked && meta?.w && meta?.h){
        const g=KS.borderImageGeometry(preview.width,preview.height,meta.w,meta.h,photo,layoutFor('imageLayout')).inner,c=preview.getContext('2d');
        c.setTransform(1,0,0,1,0,0);c.save();c.translate(preview.width/2,preview.height/2);c.setLineDash([10,8]);c.lineWidth=3;c.strokeStyle='#006575';c.strokeRect(g.x,g.y,g.w,g.h);c.restore();
      }
    }
    function change(k,v){draft[panel]={...current(),[k]:v};repaint()}
    function setLayout(kind,patch){
      const d={...layoutFor(kind),...patch};
      draft[panel]={...current(),[kind]:d};
      for(const [k,{r,val}] of Object.entries(liveMap[kind]||{})){r.value=d[k];val.textContent=d[k]+'%'}
      repaint()
    }
    function move(kind,x,y){setLayout(kind,{x:Math.round(clamp(x,-50,50)),y:Math.round(clamp(y,-50,50))})}
    preview.addEventListener('pointerdown',e=>{
      if(!e.isPrimary){if(drag)drag.blocked=true;return}
      if(e.button!==0||dragChoice.hidden)return;
      const q=layoutFor(dragTarget),r=preview.getBoundingClientRect();
      drag={id:e.pointerId,kind:dragTarget,x:q.x,y:q.y,cx:e.clientX,cy:e.clientY,w:r.width,h:r.height};
      preview.setPointerCapture(e.pointerId);e.preventDefault()
    });
    preview.addEventListener('pointermove',e=>{
      if(!drag||drag.blocked||drag.id!==e.pointerId)return;
      move(drag.kind,drag.x+(e.clientX-drag.cx)/drag.w*100,drag.y+(e.clientY-drag.cy)/drag.h*100);e.preventDefault()
    });
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null});
    preview.addEventListener('keydown',e=>{
      if(dragChoice.hidden||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();const q=layoutFor(dragTarget),n=e.shiftKey?5:1;
      move(dragTarget,q.x+(e.key==='ArrowRight'?n:e.key==='ArrowLeft'?-n:0),q.y+(e.key==='ArrowDown'?n:e.key==='ArrowUp'?-n:0))
    });
    function geometryPanel(kind,photo){
      const image=kind==='imageLayout',q=layoutFor(kind),map=liveMap[kind]={};
      function slider(label,k,min,max,aria=label){
        const val=h('span',{class:'val'},q[k]+'%'),r=h('input',{type:'range','aria-label':aria,min,max,step:1,value:q[k],oninput:e=>{
          const value=+e.target.value,patch={[k]:value},old=layoutFor(kind);
          if(linked[kind]&&(k==='w'||k==='h')){const other=k==='w'?'h':'w';patch[other]=Math.round(clamp(old[other]*value/old[k],20,180))}
          setLayout(kind,patch)
        }});
        map[k]={r,val};return h('label',{class:'studio-field'},h('span',null,label,val),r)
      }
      function select(label,k,options,value){
        const n=h('select',{'aria-label':label,onchange:e=>setLayout(kind,{[k]:e.target.value})},options.map(([v,l])=>h('option',{value:v},l)));n.value=value;return h('label',{class:'studio-field'},h('span',null,label),n)
      }
      const link=h('input',{type:'checkbox',checked:linked[kind],'aria-label':image?'Link image width and height':'Link frame width and height',onchange:e=>linked[kind]=e.target.checked});
      return h('section',{class:'border-geometry'},
        h('h4',null,image?'Image border size & placement':'Built-in frame size & placement'),
        h('label',{class:'border-link-size'},link,' Keep width & height linked'),
        h('div',{class:'source-filter-grid'},slider('Width','w',20,180,image?'Image border width':'Built-in frame width'),slider('Height','h',20,180,image?'Image border height':'Built-in frame height')),
        h('div',{class:'source-filter-grid'},slider('Left / right','x',-50,50,image?'Image border horizontal position':'Built-in frame horizontal position'),slider('Up / down','y',-50,50,image?'Image border vertical position':'Built-in frame vertical position')),
        image?h('div',null,slider('Image edge thickness','thickness',25,180),
          h('p',{class:'hint'},'Thin or widen the artwork inward without changing the outside size.'),
          h('details',{class:'border-links border-edge-detail'},h('summary',null,'Individual edge thickness'),
            h('div',{class:'source-filter-grid'},slider('Left edge','left',25,180),slider('Right edge','right',25,180),slider('Top edge','top',25,180),slider('Bottom edge','bottom',25,180)),
            h('p',{class:'hint'},'Source edge zones tell the editor how much of the original image belongs to the frame. Adjust if the dashed writing-area guide misses the opening.'),
            h('div',{class:'source-filter-grid'},slider('Side edge zone','bandX',8,42),slider('Top/bottom edge zone','bandY',8,42))),
          h('div',{class:'source-filter-grid'},select('Image fit','fit',[['contain','Keep artwork shape'],['stretch','Fill panel shape']],KS.borderImageFit(photo,q)),select('Image layer','layer',[['behind','Behind text'],['over','Over template text']],KS.borderImageLayer(photo,q)))):null,
        h('div',{class:'btn-row'},btn('Center border',()=>setLayout(kind,{x:0,y:0}),'small'),btn(image?'Reset image adjustments':'Reset frame geometry',()=>{setLayout(kind,image?KS.borderImageDefaults:KS.borderFrameDefaults);refresh()},'small')))
    }
    function refresh(){
      tabs.replaceChildren(...panels.map(k=>h('button',{class:'chip'+(k===panel?' on':''),'aria-pressed':k===panel?'true':'false',onclick:()=>{panel=k;refresh()}},KS.cardDecorPanels[k])));
      liveMap={}; const d=current(),field=(label,node)=>h('label',{class:'studio-field'},h('span',null,label),node);
      const sel=(label,options,key)=>{const n=h('select',{'aria-label':label,onchange:e=>{change(key,e.target.value);if(key==='frame'||key==='motif'){const hasFrame=current().frame!=='none'||current().motif!=='none',photo=borders[roleFor()]?.photo;dragChoice.hidden=!photo&&!hasFrame;dragChoice.options[1].disabled=!hasFrame;if(!photo)dragTarget='frameLayout';else if(!hasFrame)dragTarget='imageLayout';dragChoice.value=dragTarget}}},options.map(([v,l])=>h('option',{value:v},l)));n.value=d[key];return field(label,n)};
      const color=(label,key,value=d[key])=>field(label,h('input',{type:'color','aria-label':label,value,oninput:e=>change(key,e.target.value)}));
      const range=(label,key,min,max,step)=>{const val=h('span',{class:'val'},String(d[key])),r=h('input',{type:'range','aria-label':label,min,max,step,value:d[key],oninput:e=>{val.textContent=e.target.value;change(key,+e.target.value)}});return h('label',{class:'studio-field'},h('span',null,label,val),r)};
      const preset=h('select',{'aria-label':'Decoration preset',onchange:e=>{if(e.target.value){draft[panel]={...KS.decorDefault,...presets[e.target.value],imageLayout:d.imageLayout,frameLayout:d.frameLayout};refresh()}}},h('option',{value:''},'Choose a preset…'),Object.keys(presets).map(k=>h('option',{value:k},k)));
      const bg=h('input',{type:'checkbox','aria-label':'Custom panel background',checked:!!d.bg,onchange:e=>{change('bg',e.target.checked?KS.THEMES[S.project.settings.theme].panel:null);refresh()}});
      const selectedPanel=panel,role='border-'+selectedPanel;
      const upload=h('input',{type:'file',accept:'image/png,image/svg+xml,image/webp,image/jpeg',hidden:true,'aria-label':'Choose border file',onchange:async e=>{
        const f=e.target.files[0];if(!f)return;
        try{
          const cv=await KS.studio.decode(f,2200),ctx=cv.getContext('2d'),data=ctx.getImageData(0,0,cv.width,cv.height),px=data.data;
          if(white.checked){for(let i=0;i<px.length;i+=4)if(Math.min(px[i],px[i+1],px[i+2])>=245)px[i+3]=0;ctx.putImageData(data,0,0)}
          const meta=await KS.photos.saveCanvas(cv,true,f.name);borders[role]={photo:{...newPhoto(meta.id),fit:'contain'}};draft[selectedPanel]??={...KS.decorDefault};refresh()
        }catch(err){toast(err.message)}
      }});
      const white=h('input',{type:'checkbox',checked:true});
      const pickSaved=()=>KS.photoAssets.pick({openModal,close:()=>{openModal(body);refresh()},toast,title:'Choose saved border art',actionLabel:'Use selected border',limit:1,onChoose:async ids=>{
        borders[role]={photo:{...newPhoto(ids[0]),fit:'contain'}};draft[selectedPanel]??={...KS.decorDefault};openModal(body);refresh()
      }});
      const resources=h('details',{class:'border-links'},h('summary',null,'Free border artwork'),h('p',{class:'hint'},'Download a frame, then choose Import border. Check the license on each page.'),
        ...[['Openclipart · Floral oval','https://openclipart.org/detail/192054/floral-decorative-frame-border-by-ohsoniftyvintagegraphics-192054'],['Openclipart · Flower banner','https://openclipart.org/detail/319053/flower-banner-border'],['Vintage ornament','https://publicdomainvectors.org/en/free-clipart/Vintage-symmetric-border/80278.html'],['Geometric frame','https://publicdomainvectors.org/en/free-clipart/Vector-image-of-symmetrical-shapes-decorative-border/30466.html'],['Wood frame','https://publicdomainvectors.org/en/free-clipart/Wooden-frame-vector/37328.html'],['Interlocking frames','https://publicdomainvectors.org/en/free-clipart/Interlocking-decorative-frames/70814.html'],['Browse more on Openclipart','https://openclipart.org/search/?query=border']].map(([label,href])=>h('a',{href,target:'_blank',rel:'noopener noreferrer'},label+' ↗')));
      const photo=borders[role]?.photo,hasFrame=d.frame!=='none'||d.motif!=='none';
      if(!photo)dragTarget='frameLayout';else if(!hasFrame)dragTarget='imageLayout';
      dragChoice.hidden=!photo&&!hasFrame;
      dragChoice.options[0].disabled=!photo;dragChoice.options[1].disabled=!hasFrame;dragChoice.value=dragTarget;
      guide.parentElement.hidden=!photo;
      controls.replaceChildren(...[
        photo?geometryPanel('imageLayout',photo):null,
        h('div',{class:'btn-row'},btn('Import border',()=>upload.click(),'small'),btn('Choose saved border',pickSaved,'small'),photo?btn('Remove image border',()=>{delete borders[role];refresh()},'small danger'):null),upload,
        h('label',{class:'template-option'},white,'Clear near-white pixels on import'),
        h('p',{class:'hint'},'PNG, SVG, JPEG or WebP. New artwork keeps its proportions behind text. Turn off clearing to keep white details.'),resources,
        h('details',{class:'border-links border-built-in',open:!photo},h('summary',null,'Built-in frames & accents'),
          field('Quick style',preset),
          h('div',{class:'source-filter-grid'},sel('Border style',KS.decorFrames,'frame'),sel('Accent design',KS.decorMotifs,'motif')),sel('Accent placement',KS.decorPlacements,'placement'),
          h('div',{class:'decor-colors'},color('Border & accent color','color'),color('Second accent color','accent')),
          h('div',{class:'source-filter-grid'},range('Border thickness','width',.5,3,.1),range('Edge spacing','inset',2,14,.5)),
          range('Accent size','scale',1.5,9,.5),geometryPanel('frameLayout')),
        h('label',{class:'template-option'},bg,'Custom panel background'),d.bg?color('Background color','bg'):null,
        h('div',{class:'btn-row'},btn('Copy to all panels',()=>{const v=current();for(const k of panels){draft[k]=JSON.parse(JSON.stringify(v));if(borders[role])borders['border-'+k]=borders[role];else delete borders['border-'+k]}refresh();toast('Decoration copied to every panel.')},'small'),btn('Remove decoration',()=>{delete draft[panel];delete borders[role];refresh()},'small danger')),
        h('p',{class:'hint'},'For a clean background, remove original artwork under Template elements.')
      ].filter(Boolean));
      repaint()
    }
    const body=h('div',{class:'sheet studio-sheet border-designer-sheet'},h('div',{class:'sheet-head'},h('h3',null,'Borders & accents'),btn('Cancel',closeModal,'small')),tabs,h('div',{class:'border-preview-pin'},preview,guideRow,h('p',{class:'hint border-drag-hint'},'Drag preview to move a border · use sliders for precision')),
      h('div',{class:'border-scroll'},controls),
      h('div',{class:'border-footer'},btn('Apply decorations',()=>{pushHistory();if(S.project.settings.front==='cover'&&(JSON.stringify(draft.front)!==JSON.stringify(S.project.settings.cardDecor?.front)||JSON.stringify(borders['border-front'])!==JSON.stringify(S.project.content['border-front'])))S.project.settings.coverOverlays=true;S.project.settings.cardDecor=draft;S.project.content=borders;changed(true);closeModal();toast('Decorations applied.')},'primary wide')));
    decorationPreviewRefresh=()=>{if(preview.isConnected)repaint()};
    refresh();openModal(body)
  }
  const templateTools=()=>h('div',{class:'btn-row template-tools'},btn('Template elements',templateEditor,'small'),btn('Borders & accents',decorationEditor,'small'));

  function designPanel() {
    const s = S.project.settings;
    return h('div', { class: 'panel' }, isCard()?templateTools():null, SCHEMA[S.project.type].filter((d) => !(d.hide && d.hide(s))).map((d) => control(d, s)),
      h('p', { class: 'hint' }, 'Tap any text on the page to edit it.'));
  }

  // ---- photo editor ----
  function photoEditor(el) {
    const ph = el.photo, ok = hasImg(el);
    const head = h('div', { class: 'ed-sub' }, h('b', null, el.coverArtwork?'Card front artwork':ok ? 'Photo' : 'Choose a photo for this spot'), btn('Done', () => { S.sel = null; renderDock(); requestRender(); }, 'primary small'));
    if (!ok) {
      return h('div', { class: 'panel' }, head,
        el.coverArtwork?h('p',{class:'hint'},'Choose your finished cover design. It will fit the card without any stretching or starter text.'):null,
        h('div', { class: 'btn-row scroll' }, btn(el.coverArtwork?'＋ Add cover artwork':'＋ Library', () => $('#fileInput').click(), 'primary'), btn('Camera', () => $('#camInput').click()), btn('Paste', pasteImage), btn('From web', webModal)),
        KS.photos.list().length ? tray(pickPhoto) : h('div', { class: 'empty-tray' }, 'No photos yet — add some above.'),
        el.coverArtwork?coverOptions(el):el.extra ? extraActions(el) : isCard()?btn('Remove photo spot',()=>removeTemplateItem(el),'danger small'):null);
    }
    const upd = (props, key) => { pushHistory(key); setPhotoProp(el.role, props); };
    const zoom = h('input', { id: 'zoomRange', type: 'range', min: 1, max: 5, step: 0.01, value: ph.zoom || 1, oninput: (e) => upd({ zoom: parseFloat(e.target.value) }, 'zoom-' + el.role) });
    const filt = KS.photos.thumbURL(ph.id);
    return h('div', { class: 'panel' }, head,
      el.coverArtwork?coverOptions(el):isCard()?btn('Use as card front',()=>cardFront(ph),'wide small'):null,
      S.project.type==='card'?btn('Use as pop-up',()=>photoAssetsDesigner([ph.id]),'primary wide small'):null,
      h('div', { class: 'field' }, h('label', null, 'Zoom'), zoom),
      h('div', { class: 'btn-row scroll' },
        btn('Crop photo', () => cropPhoto(el), 'primary'),
        btn('Rotate ⟳', () => { upd({ r: ((ph.r || 0) + 90) % 360, px: 0, py: 0 }); }),
        el.coverArtwork?null:btn(ph.fit === 'contain' ? 'Fill spot' : 'Fit whole photo', () => { upd({ fit: ph.fit === 'contain' ? 'cover' : 'contain', px: 0, py: 0 }); renderDock(); }),
        btn('✂︎ Remove background', () => cutoutModal(el), 'primary'),
        btn('Center', () => upd({ zoom: 1, px: 0, py: 0 })),
        btn('Remove', () => { pushHistory(); delete content(el.role).photo; changed(true); }, 'danger')),
      h('div', { class: 'field' }, h('label', null, 'Filter'),
        h('div', { class: 'filters' }, KS.FILTERS.map(([k, l, css]) => h('button', { class: 'filt' + ((ph.filter || 'none') === k ? ' on' : ''), onclick: () => { upd({ filter: k }); renderDock(); } },
          h('img', { src: filt, alt: '', style: css ? `filter:${css}` : '' }), h('small', null, l))))),
      el.coverArtwork?null:el.extra ? extraPhotoControls(el) : isCard()?btn('Remove photo spot',()=>removeTemplateItem(el),'small danger'):null,
      h('div', { class: 'field' }, h('label', null, 'Replace with'), tray((id) => { pushHistory(); assign(el.role, id); changed(true); })),
      h('p', { class: 'hint' }, el.coverArtwork?'Cover stays aligned to the page. Use the zoom slider or drag cropped artwork to reframe it.':el.extra ? 'Drag to move. Corner dots: ⤡ resize, ↻ rotate.' : 'Drag the photo on the page to reposition it; adjust zoom with the slider.'));
  }


  function extraPhotoControls(el) {
    const c = content(el.role);
    const setS = (k, v, live) => { pushHistory(live ? 'xs-' + k + el.role : null); c.style = Object.assign({}, c.style, { [k]: v }); changed(!live); };
    const rv = h('span', { class: 'val' }, inch(el.radius || 0));
    return h('div', null,
      h('div', { class: 'field' }, h('label', null, 'Dragging moves'),
        h('div', { class: 'chips' }, [[false, 'The whole picture'], [true, 'Photo inside its frame']].map(([v, l]) => h('button', { class: 'chip' + (S.dragInner === v ? ' on' : ''), onclick: () => { S.dragInner = v; renderDock(); } }, l)))),
      h('div', { class: 'field' }, h('label', null, 'Frame'),
        h('div', { class: 'chips' }, [['none', 'None'], ['sticker', 'Sticker outline'], ['shadow', 'Soft shadow'], ['border', 'White border'], ['polaroid', 'Instant photo']].map(([v, l]) => h('button', { class: 'chip' + ((el.frame || 'none') === v ? ' on' : ''), onclick: () => setS('frame', v) }, l)))),
      !['polaroid', 'sticker', 'shadow'].includes(el.frame) || KS.photos.meta.get(el.photo && el.photo.id)?.alpha === false ? h('div', { class: 'field' }, h('label', null, 'Rounded corners', rv),
        h('input', { type: 'range', min: 0, max: 1.5, step: 0.02, value: el.radius || 0, oninput: (e) => { const v = parseFloat(e.target.value); rv.textContent = inch(v); setS('radius', v, true); } })) : null,
      extraActions(el));
  }

  function cropPhoto(el) {
    const role=el.role,id=el.photo.id,meta=KS.photos.meta.get(id);
    KS.crop.edit({id,openModal,close:closeModal,toast,onApply:async cv=>{
      const m=await KS.photos.saveCanvas(cv,!!meta?.alpha,(meta?.name||'Photo')+' (cropped)');
      const previous=content(role).photo||{};pushHistory();assign(role,m.id);
      Object.assign(content(role).photo,{filter:previous.filter||'none',r:previous.r||0,fit:previous.fit||'cover'});
      closeModal();changed(true);toast('Cropped photo saved. Original kept.');
    }});
  }

  // ---- background remover ----
  async function cutoutModal(el) {
    const id = el.photo.id, role = el.role;
    const cv = h('canvas', { class: 'cut-view' });
    const status = h('p', { class: 'hint' }, 'Loading…');
    let tol = 38, enclosed = false, src = null, t = 0;
    const run = () => {
      if (!src) return;
      const out = KS.removeBackground(src, tol, enclosed);
      const k = Math.min(1, 300 / Math.max(out.width, out.height));
      cv.width = Math.round(out.width * k * 2); cv.height = Math.round(out.height * k * 2);
      cv.style.width = Math.round(out.width * k) + 'px'; cv.style.height = Math.round(out.height * k) + 'px';
      cv.getContext('2d').drawImage(out, 0, 0, cv.width, cv.height);
      out.width = out.height = 0;
      status.textContent = 'Checkered areas will be see-through.';
    };
    const later = () => { clearTimeout(t); t = setTimeout(run, 60); };
    const tv = h('span', { class: 'val' }, 'Medium');
    const label = (v) => (v < 25 ? 'Gentle' : v < 55 ? 'Medium' : v < 85 ? 'Strong' : 'Very strong');
    const apply = btn('Use this cut-out', async () => {
      apply.disabled = true; status.textContent = 'Cutting out at full size…';
      await new Promise((r) => setTimeout(r, 30));
      try {
        const full = await KS.photos.loadScaled(id, 'none', 2400);
        const out = KS.removeBackground(full, tol, enclosed);
        full.width = full.height = 0;
        const trimmed = KS.trimAlpha(out);
        if (trimmed !== out) out.width = out.height = 0;
        const m = await KS.photos.saveCanvas(trimmed, true);
        pushHistory();
        const keep = content(role).photo || {};
        assign(role, m.id);
        content(role).photo.filter = keep.filter || 'none';
        closeModal();
        changed(true);
        toast('Background removed — the original is still in your photos', 3000);
      } catch (e) { status.textContent = 'Couldn’t cut that one out: ' + e.message; apply.disabled = false; }
    }, 'primary wide');
    openModal(h('div', { class: 'sheet' },
      h('div', { class: 'sheet-head' }, h('h3', null, 'Remove background'), h('button', { class: 'icon-btn', onclick: closeModal }, '✕')),
      h('div', { class: 'cut-wrap' }, cv),
      status,
      h('div', { class: 'field' }, h('label', null, 'Strength', tv),
        h('input', { type: 'range', min: 8, max: 120, step: 1, value: tol, oninput: (e) => { tol = +e.target.value; tv.textContent = label(tol); later(); } })),
      h('div', { class: 'field inline' }, h('label', null, 'Also clear gaps inside (e.g. between arms)'),
        h('button', { class: 'switch', onclick: (e) => { enclosed = !enclosed; e.currentTarget.classList.toggle('on', enclosed); later(); } }, h('i'))),
      apply,
      h('p', { class: 'fine' }, 'Works best on plain or white backgrounds. For busy photos on iPhone: open the photo in Photos, long-press the subject → Copy, then tap Paste in Keepsake to get Apple’s cut-out.')));
    try { src = await KS.photos.loadScaled(id, 'none', 700); run(); } catch (e) { status.textContent = 'Couldn’t load the photo.'; }
  }
  // ---- text editor: inherited box styles + independent format ranges ----
  const TEXT_SWATCHES = ['#111111', '#ffffff', '#26221f', '#8a1c3c', '#b3202f', '#ff5a7a', '#1f3d2b', '#2b3a55', '#a08155', '#ff5a1f'];
  function textEditor(el) {
    const role=el.role,c=content(role),th=KS.THEMES[S.project.settings.theme]||KS.THEMES.classic;
    let range=null,scope='box',beforeEdit=null,oldText=el.text||'',paragraphs=[];
    const ta=h('textarea',{rows:3,value:oldText,maxlength:20000,'aria-label':'Card text',class:'rich-input'});
    const scopeSelect=h('select',{'aria-label':'Format scope'}),scopeNote=h('p',{class:'text-scope-note','aria-live':'polite'});
    const fitCheck=h('input',{type:'checkbox','aria-label':'Auto-fit text to box'}),fitNote=h('p',{class:'text-fit-note','aria-live':'polite'});
    const fontPick=h('select',{'aria-label':'Text font'},h('option',{value:''},'Mixed fonts / choose font'),KS.FONTS.map(f=>h('option',{value:f,style:`font-family:"${f}"`},f)));
    const sizeNumber=h('input',{type:'number',min:5,max:200,step:1,inputmode:'decimal','aria-label':'Font size (pt)',placeholder:'Mixed'});
    const sizeRange=h('input',{type:'range',min:5,max:200,step:1,'aria-label':'Font size'});
    const customColor=h('input',{type:'color','aria-label':'Custom text color'});
    const colors=[...new Set([th.ink,th.accent,...TEXT_SWATCHES])];
    const colorButtons=colors.map(col=>h('button',{class:'sw',style:`background:${col}`,title:col,'aria-label':'Text color '+col,onclick:()=>inline('color',col)}));
    const states={};
    const flags=[['weight','Bold','B'],['italic','Italic','I'],['underline','Underline','U'],['strike','Strikethrough','S'],['shadow','Shadow','Shadow'],['upper','Uppercase','AA']];
    const flagButtons=flags.map(([k,label,glyph])=>{const b=h('button',{class:'chip text-flag text-'+k,'aria-label':label,onclick:()=>inline(k,k==='weight'?(states[k]>=700?400:700):!states[k])},glyph);states[k]=false;return b});
    const alignButtons=['left','center','right'].map(a=>h('button',{class:'chip','aria-label':'Align '+a,onclick:()=>boxStyle('align',a)},a[0].toUpperCase()+a.slice(1)));
    const vertical=h('select',{'aria-label':'Vertical text alignment'},[['top','Top'],['middle','Middle'],['bottom','Bottom']].map(([v,l])=>h('option',{value:v},l)));
    const spacing=h('input',{type:'range',min:.9,max:2.2,step:.05,'aria-label':'Line spacing'}),spacingVal=h('span',{class:'val'});
    const liveEl=()=>curSurf().elements.find(e=>e.role===role)||el;
    function listScopes(){
      paragraphs=[];let start=0;
      // Blank lines distinguish message sections; if there are none, treat each line as a section.
      const sep=/\n\s*\n/.test(ta.value)?/\n[ \t]*\n+/g:/\n/g;
      for(const m of ta.value.matchAll(sep)){
        const end=m.index;if(ta.value.slice(start,end).trim())paragraphs.push({start,end});start=end+m[0].length
      }
      if(ta.value.slice(start).trim())paragraphs.push({start,end:ta.value.length});
      scopeSelect.replaceChildren(h('option',{value:'box'},'Entire text box'),h('option',{value:'selection'},'Highlighted text'),...paragraphs.slice(0,30).map((p,i)=>h('option',{value:'p'+i},'Section '+(i+1)+' · '+ta.value.slice(p.start,p.end).replace(/\s+/g,' ').slice(0,28))));
      if(![...scopeSelect.options].some(o=>o.value===scope))scope='box';
      scopeSelect.value=scope
    }
    function selected(){return scope==='box'||!range||range.start===range.end?null:range}
    function requireRange(){if(scope!=='box'&&!selected()){toast('Highlight some words above or choose a section.');return false}return true}
    function applyChange(k,v,live=false,whole=false){
      if(!whole&&!requireRange())return;
      const pick=whole?null:selected();
      pushHistory(live?'text-style-'+role+'-'+k+'-'+(pick?pick.start+'-'+pick.end:'box'):null);
      if(pick){c.text=ta.value;c.runs=KS.text.apply(ta.value,c.runs,pick.start,pick.end,{[k]:v})}
      else c.style={...c.style,[k]:v};
      // Manual size changes really change glyph size; an optional explicit fit remains available.
      if(k==='size')c.style={...c.style,fitText:false};
      changed(false);sync();
      if(k==='font'&&document.fonts){document.fonts.load(KS.fontStr({font:v,weight:700},24)).then(()=>{requestRender();if(S.sel===role)S.textSync?.()}).catch(()=>{})}
    }
    const inline=(k,v,live=false)=>applyChange(k,v,live);
    const boxStyle=(k,v,live=false)=>applyChange(k,v,live,true);
    function reset(){
      if(!requireRange())return;pushHistory();
      const pick=selected();
      if(pick){c.runs=KS.text.apply(ta.value,c.runs,pick.start,pick.end,{},true);if(!c.runs.length)delete c.runs}
      else {delete c.style;delete c.runs}
      changed(false);sync()
    }
    function captureSelection(ev){
      const a=ta.selectionStart,b=ta.selectionEnd;
      if(b>a){range={start:a,end:b};scope='selection';scopeSelect.value=scope;sync()}
      else if(document.activeElement===ta&&scope!=='box'&&['click','keyup'].includes(ev?.type)){range=null;scope='box';scopeSelect.value=scope;sync()}
    }
    // Native iOS selection, desktop selection and keyboard selection; retain the range after blur.
    for(const ev of ['select','keyup','click','pointerup','selectionchange'])ta.addEventListener(ev,captureSelection);
    S.textSelection=()=>{if(document.activeElement===ta)captureSelection()};
    ta.addEventListener('beforeinput',()=>{beforeEdit={start:ta.selectionStart,end:ta.selectionEnd}});
    ta.addEventListener('input',()=>{
      pushHistory('txt-'+role);const next=ta.value;
      c.runs=KS.text.edit(oldText,next,c.runs,beforeEdit);if(!c.runs.length)delete c.runs;
      c.text=next;oldText=next;beforeEdit=null;range=null;scope='box';listScopes();changed(false);sync()
    });
    scopeSelect.onchange=()=>{
      scope=scopeSelect.value;
      if(scope==='box'){range=null;try{ta.setSelectionRange(ta.selectionEnd,ta.selectionEnd)}catch{}}
      else if(scope.startsWith('p')){range={...paragraphs[Number(scope.slice(1))]};try{ta.setSelectionRange(range.start,range.end)}catch{}}
      else if(ta.selectionEnd>ta.selectionStart)range={start:ta.selectionStart,end:ta.selectionEnd};
      sync()
    };
    fontPick.onchange=()=>{if(fontPick.value)inline('font',fontPick.value)};
    sizeRange.oninput=()=>inline('size',+sizeRange.value,true);
    sizeNumber.onchange=()=>{if(sizeNumber.value!=='')inline('size',clamp(+sizeNumber.value,5,200))};
    customColor.onchange=()=>inline('color',customColor.value);
    fitCheck.onchange=()=>boxStyle('fitText',fitCheck.checked);
    vertical.onchange=()=>boxStyle('valign',vertical.value);
    spacing.oninput=()=>boxStyle('lh',+spacing.value,true);
    // Geometry sliders for every text box, including the original template message.
    const geomInputs={},geomFields=[],labels={fw:'Box width',fh:'Box height',fx:'Horizontal position',fy:'Vertical position',rot:'Rotation'};
    for(const key of Object.keys(labels)){
      const value=h('span',{class:'val'}),input=h('input',{type:'range',min:key==='rot'?-180:key==='fw'||key==='fh'?4:0,max:key==='rot'?180:100,step:1,'aria-label':labels[key]});
      geomInputs[key]={input,value};geomFields.push(h('label',{class:'layer-range'},h('span',null,labels[key],value),input));
      input.oninput=()=>{
        const p=placementOf(liveEl()),n=+input.value;pushHistory('text-box-'+role+'-'+key);
        const props=key==='fw'?{fw:n/100,fx:clamp(p.fx+(p.fw-n/100)/2,0,1-n/100)}:key==='fh'?{fh:n/100,fy:clamp(p.fy+(p.fh-n/100)/2,0,1-n/100)}:key==='fx'?{fx:(1-p.fw)*n/100}:key==='fy'?{fy:(1-p.fh)*n/100}:{rot:n};
        setItem(role,props)
      }
    }
    function sync(){
      if(!ta.isConnected&&S.sel!==role)return;
      const e=liveEl(),pick=selected(),v=pick?KS.text.common(ta.value,c.runs,e,pick.start,pick.end):e;
      scopeNote.textContent=pick?'Formatting only: “'+ta.value.slice(pick.start,pick.end).replace(/\s+/g,' ').slice(0,80)+(pick.end-pick.start>80?'…':'')+'”':scope==='box'?'Formatting the box defaults. Highlight words or choose a section for individual styling.':'Highlight words in the text above, or choose a section.';
      fontPick.value=KS.FONTS.includes(v.font)?v.font:'';fontPick.style.fontFamily=v.font||'inherit';
      if(document.activeElement!==sizeNumber)sizeNumber.value=v.size==null?'':Math.round(v.size*10)/10;
      sizeRange.value=v.size??e.size;customColor.value=/^#[a-f0-9]{6}$/i.test(v.color||'')?v.color:'#153a51';
      colorButtons.forEach((b,i)=>{b.classList.toggle('on',v.color===colors[i]);b.setAttribute('aria-pressed',String(v.color===colors[i]))});
      flags.forEach(([key],i)=>{states[key]=v[key];const on=key==='weight'?v.weight>=700:!!v[key];flagButtons[i].classList.toggle('on',on);flagButtons[i].setAttribute('aria-pressed',String(on))});
      alignButtons.forEach((b,i)=>{const on=(e.align||'center')===['left','center','right'][i];b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
      fitCheck.checked=e.fitText!==false;vertical.value=e.valign||'middle';spacing.value=e.lh||1.2;spacingVal.textContent=Number(e.lh||1.2).toFixed(2);
      const result=KS.text.layout(e);
      fitNote.classList.toggle('text-overflow',result.overflow);
      fitNote.textContent=result.overflow?'Text is too large for this box. Enlarge the box, reduce the size, or enable Auto-fit.':result.scale<.999?'Auto-fit: displaying at '+Math.round(result.scale*100)+'% of requested size. Turn off to use exact sizes.':'Text fits · '+(e.fitText===false?'exact size':'auto-fit on');
      const p=placementOf(e);
      for(const k of Object.keys(geomInputs)){
        const {input,value}=geomInputs[k];
        const n=k==='fx'?(1-p.fw>.001?p.fx/(1-p.fw)*100:0):k==='fy'?(1-p.fh>.001?p.fy/(1-p.fh)*100:0):k==='rot'?p.rot||0:p[k]*100;
        input.value=Math.round(clamp(n,k==='rot'?-180:0,k==='rot'?180:100));
        value.textContent=k==='fw'?inch(e.w):k==='fh'?inch(e.h):k==='rot'?Math.round(n)+'°':Math.round(n)+'%';
      }
    }
    const panel=h('div',{class:'panel text-panel'},
      h('div',{class:'ed-sub'},h('b',null,'Text'),!el.extra&&isCard()?btn('Remove text box',()=>removeTemplateItem(el),'danger small'):null,btn('Done',()=>{S.sel=null;renderDock();requestRender()},'primary small')),
      ta,
      h('div',{class:'text-scope'},h('label',null,'Format',scopeSelect),scopeNote),
      h('div',{class:'text-quick'},
        h('label',{class:'text-font'},'Font',fontPick),
        h('label',{class:'text-size'},'Size (pt)',sizeNumber)),
      sizeRange,
      h('div',{class:'text-fit'},h('label',{class:'text-fit-check'},fitCheck,' Auto-fit text to box'),fitNote),
      h('div',{class:'chips text-flags'},flagButtons),
      h('div',{class:'field'},h('label',null,'Color'),h('div',{class:'swatches'},colorButtons,h('label',{class:'sw custom',title:'Custom color'},customColor))),
      h('details',{class:'text-details'},h('summary',null,'Alignment & spacing (whole box)'),h('div',{class:'btn-row'},alignButtons),h('label',{class:'text-font'},'Vertical alignment',vertical),h('div',{class:'field'},h('label',null,'Line spacing',spacingVal),spacing)),
      h('details',{class:'text-details'},h('summary',null,'Text box position & size'),h('p',{class:'hint'},'Drag the text box to move it. Drag the corner handles to resize or rotate; use the font size field to scale the text.'),h('div',{class:'text-geometry'},geomFields),
       !el.extra?btn('Reset template position',()=>{pushHistory();delete c.box;changed(false);sync()},'small'):null),
      h('div',{class:'btn-row'},btn('Reset formatting',reset),btn('Clear text',()=>{pushHistory();c.text='';delete c.runs;ta.value=oldText='';range=null;scope='box';listScopes();changed(false);sync()})),
      el.extra?extraActions(el):null);
    listScopes();S.textSync=sync;sync();return panel
  }

  // ================= PRINT / EXPORT =================
  const INSTR = {
    collage: (s) => [`Paper: ${KS.PAPERS[s.paper].label}. In the print dialog pick the same paper size and 100% / “Actual size” scaling.`, 'For edge-to-edge photos, turn on “Borderless” if your printer offers it.'],
    card: (s) => s.fold === 'quarter'
      ? ['Print on one side of a single sheet — no double-sided printing needed.', 'Fold the sheet in half top-to-bottom with the printing on the outside, then fold it in half again so the front cover is on top.']
      : ['Card stock (65–110 lb) makes a sturdier card. After printing, fold in half.'],
    flat: (s) => [s.printOn === 'letter' ? 'Print on Letter paper, then cut along the marks.' : `Load ${s.size.replace('x', '×')} paper and choose that paper size in the print dialog.`],
    prints: () => ['Print on Letter/A4 photo paper at 100% scale, then cut along the marks.'],
  };
  const SIDE_NAMES = { card: ['outside', 'inside'], flat: ['front', 'back'] };

  const appleMobile = /iPad|iPhone|iPod/i.test(navigator.userAgent + ' ' + (navigator.platform || '')) ||
    (/Mac/i.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  let prep = { token: 0, res: null, imgs: null, dpi: 200, readyDpi: 200, pdfs: new Map(), pdfUrls: new Map() };

  // Release old rendering buffers. Give any open PDF viewer time to read its URL.
  function clearPreparedPrint() {
    ++prep.token;
    if (prep.imgs) prep.imgs.forEach(im => URL.revokeObjectURL(im.src));
    for (const url of prep.pdfUrls.values()) setTimeout(() => URL.revokeObjectURL(url), 5*60*1000);
    prep.res = null; prep.imgs = null; prep.pdfs = new Map(); prep.pdfUrls = new Map();
    $('#print-root').replaceChildren();
    $('#pageStyle').textContent = '';
  }
  const isDuplex = () => S.built.sheets.length === 2;
  function printOpts() {
    const po = S.project.print = S.project.print || {};
    if (po.flip2 == null) { const sh = S.built.sheets[1]; po.flip2 = !!(sh && sh.w > sh.h); }
    if (!po.mode) po.mode = 'auto';
    return po;
  }

  function sheetCanvas(sh, i, scale, getImage, built=S.built, flip=printOpts().flip2) {
    const c = document.createElement('canvas');
    c.width = Math.round(sh.w * scale); c.height = Math.round(sh.h * scale);
    const x = c.getContext('2d');
    if (i % 2 === 1 && built.sheets.length === 2 && flip) { x.translate(c.width, c.height); x.rotate(Math.PI); }
    KS.drawSheet(x, sh, built, scale, { preview: false, getImage });
    return c;
  }

  function openPrint() {
    saveNow();
    S.sel = null; renderDock(); requestRender();
    const po = printOpts(), duplex = isDuplex(), names = SIDE_NAMES[S.project.type] || ['side 1', 'side 2'];
    const body = h('div', { class: 'sheet tall print-sheet' });
    const render = () => {
      body.innerHTML = '';
      const previews = h('div', { class: 'sheet-previews' });
      S.built.sheets.forEach((sh, i) => {
        const sc = 220 / Math.max(sh.w, sh.h);
        const c = sheetCanvas(sh, i, sc * 2, (id, f) => KS.photos.get(id, f));
        c.className = 'sheet-prev';
        c.style.width = Math.round(sh.w * sc) + 'px'; c.style.height = Math.round(sh.h * sc) + 'px';
        previews.append(h('figure', null, c, h('figcaption', null, duplex ? `Side ${i + 1} · ${names[i]}` : sh.label)));
      });
      const missing = emptySlots().length;
      const B = (label, fn, cls) => { const b = btn(label, fn, cls); b.disabled = !prep.res; b.dataset.needs = '1'; return b; };
      const P = (label, idx) => B(label, () => doPrint(idx), 'primary wide');
      const V = (label, idx, cls='wide') => B(label, () => openPrintablePdf(idx), cls);
      const mobileHint = appleMobile ? h('p', { class: 'print-path hint' }, 'On iPhone or iPad, choose Print in the share sheet or PDF viewer. No need to save a file first.') : null;
      body.append(...[
        h('div', { class: 'sheet-head' }, h('h3', null, 'Print'), h('button', { class: 'icon-btn', 'aria-label':'Close print setup', onclick: closeModal }, '✕')),
        KS.text.overflows(S.built).length?h('p',{class:'warn'},'Some text is larger than its box and may be clipped. Enlarge the box or enable Auto-fit before printing.'):null,
        missing ? h('p', { class: 'warn' }, `${missing} photo spot${missing > 1 ? 's are' : ' is'} still empty — ${missing > 1 ? 'they' : 'it'}’ll print blank.`) : null,
        ['card','flat'].includes(S.project.type)?btn('Extras · Paper pop-up kit',pop.kit,'wide'):null, previews,
        h('ul', { class: 'steps' }, INSTR[S.project.type](S.project.settings).map((t) => h('li', null, t)))].filter(Boolean));
      if (duplex) {
        const setPo = (k, v, rerender) => { po[k] = v; scheduleSave(); render(); if (rerender) prepare(); };
        body.append(
          h('div', { class: 'field' }, h('label', null, 'Double-sided'),
            h('div', { class: 'chips' },
              h('button', { class: 'chip' + (po.mode === 'auto' ? ' on' : ''), onclick: () => setPo('mode', 'auto') }, 'My printer prints both sides'),
              h('button', { class: 'chip' + (po.mode === 'manual' ? ' on' : ''), onclick: () => setPo('mode', 'manual') }, 'One side at a time'))),
          h('div', { class: 'field inline' }, h('label', null, `Turn the ${names[1]} upside-down`),
            h('button', { class: 'switch' + (po.flip2 ? ' on' : ''), role:'switch', 'aria-label':`Turn the ${names[1]} upside-down`, 'aria-checked':String(po.flip2), onclick: () => setPo('flip2', !po.flip2, true) }, h('i'))),
          h('p', { class: 'hint' }, `If the ${names[1]} comes out upside-down, flip this switch and print again. This normally compensates for long-edge duplex printing on a landscape sheet. Printer settings can vary.`));
        if (po.mode === 'auto') {
          body.append(
            h('ol', { class: 'steps' },
              h('li', null, 'Tap ', h('b', null, 'Print'), appleMobile ? ' below.' : ' to open your browser’s print dialog.'),
              h('li', null, 'In Print Options, enable ', h('b', null, 'Double-sided'), ' if offered. Otherwise choose “One side at a time” above.')),
            statusEl(), P('Print', [0, 1]), mobileHint, V('Open printable PDF', [0, 1]), B('Save / share PDF', () => sharePdf([0, 1]), 'wide'), B('Save as images', () => shareImages([0, 1]), 'wide'));
        } else {
          body.append(
            h('ol', { class: 'steps' },
              h('li', null, h('b', null, `Print side 1 (${names[0]}).`)),
              h('li', null, 'Take the printed sheet and put it back in the paper tray so the ', h('b', null, 'blank side'), ' gets printed, with the ', h('b', null, 'same edge going in first'), '. Not sure which way? Draw an arrow on a scrap sheet, print side 1 on it, and see where it lands.'),
              h('li', null, h('b', null, `Print side 2 (${names[1]}).`))),
            statusEl(),
            P(`1 · Print ${names[0]}`, [0]),
            P(`2 · Print ${names[1]}`, [1]), mobileHint,
            h('div', { class:'btn-row' }, V(`Open ${names[0]} PDF`, [0], 'small'), V(`Open ${names[1]} PDF`, [1], 'small')),
            h('div', { class: 'btn-row' }, B(`PDF: ${names[0]}`, () => sharePdf([0])), B(`PDF: ${names[1]}`, () => sharePdf([1])), B('Images', () => shareImages([0, 1]))));
        }
      } else {
        body.append(statusEl(), P('Print', null), mobileHint, V('Open printable PDF', null), B('Save / share PDF', () => sharePdf(null), 'wide'), B('Save as images', () => shareImages(null), 'wide'));
      }
      body.append(h('div', { class: 'field' }, h('label', null, 'Quality'),
        h('div', { class: 'chips' }, [[150, 'Draft'], [200, 'Standard'], [300, 'Best']].map(([d, l]) => h('button', { class: 'chip' + (prep.dpi === d ? ' on' : ''), onclick: () => { prep.dpi = d; render(); prepare(); } }, l)))),
        h('p', { class: 'fine' }, (duplex && po.mode === 'manual' ? `If printing does not open, use Open ${names[0]} PDF or Open ${names[1]} PDF for the desired side. ` : 'If printing does not open, tap Open printable PDF. ') + 'In your PDF viewer use Share → Print or the print icon. Choose the document’s paper size and 100% / Actual size if offered.'));
    };
    const statusEl = () => h('p', { id: 'prepStatus', class: 'hint', role:'status', 'aria-live':'polite' }, prep.res ? readyText() : 'Preparing…');
    clearPreparedPrint();
    render();
    openModal(body);
    prepare();
  }
  const readyText = () => prep.res ? `Ready · ${prep.res.length} page${prep.res.length > 1 ? 's' : ''} at ${prep.readyDpi} dpi` : 'Preparing…';

  async function prepare() {
    clearPreparedPrint();
    const token = prep.token, built = S.built, dpi = prep.dpi, flip = printOpts().flip2;
    document.querySelectorAll('.print-sheet [data-needs]').forEach((b) => (b.disabled = true));
    const st = () => $('#prepStatus');
    if (st()) st().textContent = 'Preparing…';
    try {
      const res = await exportSheets(built, dpi, (i, n, what) => { if (token === prep.token && st()) st().textContent = `${what} ${i} of ${n}…`; }, flip, () => token !== prep.token);
      if (token !== prep.token) return;
      const imgs = res.map((r) => { const im = new Image(); im.src = URL.createObjectURL(r.blob); im.style.cssText = `width:${r.w}in;height:${r.h}in`; return im; });
      await Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
      if (token !== prep.token) { imgs.forEach(im => URL.revokeObjectURL(im.src)); return; }
      prep.res = res; prep.imgs = imgs; prep.readyDpi = dpi;
      // Decode and mount the printable document before the user initiates native printing.
      $('#print-root').replaceChildren(...imgs);
      $('#pageStyle').textContent = `@page { size: ${res[0].w}in ${res[0].h}in; margin: 0; }`;
      document.querySelectorAll('.print-sheet [data-needs]').forEach((b) => (b.disabled = false));
      if (st()) st().textContent = readyText();
    } catch (e) {
      if (token !== prep.token) return;
      console.error(e);
      if (st()) st().textContent = 'Something went wrong: ' + e.message + (dpi > 150 ? ' — try Draft quality.' : '');
    }
  }

  async function exportSheets(built, dpi, progress, flip, cancelled=()=>false) {
    const need = new Map();
    built.sheets.forEach((sh) => sh.placements.forEach((p) => {
      const sf = built.byKey[p.key];
      sf.elements.forEach((el) => {
        if (!hasImg(el)) return;
        const m = KS.photos.meta.get(el.photo.id), g = KS.photoGeom(el, m.w, m.h);
        const px = Math.min(Math.max(m.w, m.h), Math.max(g.dw, g.dh) * dpi * 1.05);
        const key = el.photo.id + '|' + (el.photo.filter || 'none');
        need.set(key, Math.max(need.get(key) || 0, px));
      });
    }));
    const imgs = new Map();
    try {
      let i = 0;
      for (const [key, px] of need) {
        if (cancelled()) return [];
        progress(++i, need.size, 'Loading photo');
        const [id, f] = key.split('|');
        imgs.set(key, await KS.photos.loadScaled(id, f, px));
      }
      const out = [];
      for (let k = 0; k < built.sheets.length; k++) {
        if (cancelled()) return [];
        progress(k + 1, built.sheets.length, 'Rendering page');
        const sh = built.sheets[k];
        const c = sheetCanvas(sh, k, dpi, (id, f) => imgs.get(id + '|' + (f || 'none')) || null, built, flip);
        try {
          const blob = await KS.toBlob(c, 'image/jpeg', 0.92);
          out.push({ w: sh.w, h: sh.h, pxW: c.width, pxH: c.height, blob, buf: await blob.arrayBuffer() });
        } finally { c.width = c.height = 0; }
      }
      return out;
    } finally { imgs.forEach(c => { if (c) c.width = c.height = 0; }); }
  }

  const pick = (arr, idx) => (idx ? idx.map((i) => arr[i]).filter(Boolean) : arr);
  const pdfKey = idx => (idx || prep.res.map((_, i) => i)).join(',');
  function preparedPdf(idx) {
    if (!prep.res?.length) return null;
    const key = pdfKey(idx);
    if (!prep.pdfs.has(key)) {
      const names = SIDE_NAMES[S.project.type] || ['side-1', 'side-2'];
      const suffix = idx && idx.length === 1 ? '-' + names[idx[0]] : '';
      prep.pdfs.set(key, new File([KS.pdf.make(pick(prep.res, idx))], slug(S.project.name) + suffix + '.pdf', { type: 'application/pdf' }));
    }
    return prep.pdfs.get(key);
  }

  function printStatus(message) {
    const st = $('#prepStatus');
    if (st) st.textContent = message;
  }

  function canSharePdf(file) {
    try { return !!(file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); }
    catch { return false; }
  }

  function openPrintablePdf(idx) {
    if (!prep.res) return;
    try {
      const key = pdfKey(idx), file = preparedPdf(idx);
      if (!prep.pdfUrls.has(key)) prep.pdfUrls.set(key, URL.createObjectURL(file));
      const url = prep.pdfUrls.get(key), win = window.open(url, '_blank');
      if (win) {
        try { win.opener = null; } catch {}
        printStatus('PDF opened. Use Share → Print or the PDF viewer’s print icon.');
      } else {
        const st = $('#prepStatus');
        if (st) st.replaceChildren(document.createTextNode('The PDF may have been blocked. '),
          h('a', {href:url,target:'_blank',rel:'noopener noreferrer'}, 'Tap here to open the printable PDF'), document.createTextNode('.'));
        else toast('Open printable PDF again or use Save / share PDF.');
      }
    } catch (e) { printStatus('Unable to open the PDF. Try Save / share PDF.'); }
  }

  function doPrint(idx) {
    if (!prep.res) return;
    const token = prep.token;
    // Safari and home-screen apps may ignore window.print(). Hand the exact-size PDF
    // to the native share sheet directly from the button click, retaining user activation.
    if (appleMobile) {
      let file;
      try { file = preparedPdf(idx); } catch (e) { printStatus('Could not prepare PDF. Try Draft quality and print again.'); return; }
      if (!canSharePdf(file)) { openPrintablePdf(idx); return; }
      const failure = e => {
        if (prep.token !== token) return;
        const names = SIDE_NAMES[S.project.type] || ['side 1', 'side 2'];
        const fallback = idx?.length === 1 ? 'Open ' + names[idx[0]] + ' PDF' : 'Open printable PDF';
        printStatus(e?.name === 'AbortError' ? readyText() : 'Could not open the share sheet. Tap ' + fallback + ' to print without saving.');
      };
      printStatus('Choose Print in the share sheet, then select your printer.');
      try {
        Promise.resolve(navigator.share({ files: [file], title: S.project.name || 'Keepsake' }))
          .then(() => {
            if (prep.token === token) printStatus(readyText());
          }, failure);
      } catch (e) { failure(e); }
      return;
    }
    // Desktop keeps the normal browser print dialog. PDF preview remains a fallback.
    const imgs = pick(prep.imgs || [], idx);
    if (!imgs.length || imgs.some(im => !im.complete || !im.naturalWidth) || typeof window.print !== 'function') {
      openPrintablePdf(idx); return;
    }
    $('#print-root').replaceChildren(...imgs);
    printStatus('Opening print dialog. If nothing opens, tap Open printable PDF.');
    try { window.print(); }
    catch { openPrintablePdf(idx); }
  }

  function download(file) {
    const a = h('a', { href: URL.createObjectURL(file), download: file.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 15000);
  }
  function share(files) {
    if (coarse && navigator.canShare && navigator.canShare({ files })) {
      navigator.share({ files, title: S.project?.name || 'Keepsake' }).catch((e) => { if (e.name !== 'AbortError') files.forEach(download); });
    } else files.forEach(download);
  }
  function sharePdf(idx) {
    const file = preparedPdf(idx);
    if (file) share([file]);
  }
  function shareImages(idx) {
    if (!prep.res) return;
    share(pick(prep.res, idx).map((r, i) => new File([r.blob], `${slug(S.project.name)}-${i + 1}.jpg`, { type: 'image/jpeg' })));
  }

  // ================= MODAL =================
  function openModal(node, dismiss = closeModal) {
    const m = $('#modal');
    if (m.querySelector('.print-sheet') && !node.classList.contains('print-sheet')) clearPreparedPrint();
    m.innerHTML = '';
    m.append(h('div', { class: 'backdrop', onclick: dismiss }), node);
    m.classList.remove('hidden');
  }
  function closeModal() { if ($('#modal').querySelector('.print-sheet')) clearPreparedPrint(); else ++prep.token; $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }

  const textTarget=node=>node instanceof Element&&!!node.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[data-selectable]');
  document.addEventListener('selectstart',e=>{if(!textTarget(e.target))e.preventDefault()});
  document.addEventListener('contextmenu',e=>{if(!textTarget(e.target)&&e.target.closest?.('#editor,#modal,.viewer,button,canvas'))e.preventDefault()});
  document.addEventListener('dragstart',e=>{if(!textTarget(e.target)&&e.target.closest?.('img,canvas,button'))e.preventDefault()});
  // WebKit sends proprietary gesture events on iOS. Ignore native zoom
  // gestures in the app; explicit camera / photo controls remain available.
  for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,e=>{if(!textTarget(e.target))e.preventDefault()},{passive:false});
  document.addEventListener('selectionchange',()=>S.textSelection?.());

  // ================= WIRING =================
  async function init() {
    try {
      await KS.db.open();
      await KS.photos.init();
    } catch (e) {
      toast('Storage unavailable (private browsing?). Projects won’t be saved.', 5000);
    }
    $('#btnBack').onclick = showHome;
    $('#btnUndo').onclick = undo;
    $('#btnPrint').onclick = openPrint;
    $('#addPhoto').onclick = () => addExtra('photo');
    $('#addText').onclick = () => addExtra('text');
    $('#decorateCard').onclick = decorationEditor;
    $('#cardFront').onclick = ()=>cardFront();
    $('#projName').onclick = () => {
      const n = prompt('Project name', S.project.name);
      if (n && n.trim()) { S.project.name = n.trim(); $('#projName').textContent = S.project.name; scheduleSave(); }
    };
    document.querySelectorAll('#dockTabs button').forEach((b) => (b.onclick = () => { S.tab = b.dataset.tab; S.sel = null; S.manage = false; renderDock(); requestRender(); }));
    const fi = $('#fileInput'), ci = $('#camInput');
    fi.onchange = () => { importBlobs(fi.files); fi.value = ''; };
    ci.onchange = () => { importBlobs(ci.files); ci.value = ''; };
    new ResizeObserver(resizeStage).observe($('#stage'));
    // desktop: drag & drop and Ctrl+V
    const stage = $('#stage');
    stage.addEventListener('dragover', (e) => { e.preventDefault(); });
    stage.addEventListener('drop', (e) => { e.preventDefault(); if (S.project) importBlobs(e.dataTransfer.files); });
    document.addEventListener('paste', (e) => {
      if (!S.project || /textarea|input/i.test(document.activeElement.tagName)) return;
      const files = [...(e.clipboardData ? e.clipboardData.files : [])];
      if (files.length) { e.preventDefault(); importBlobs(files); }
    });
    document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'z' && S.project && !/textarea|input/i.test(document.activeElement.tagName)) { e.preventDefault(); undo(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
    KS.loadFonts().then(()=>{requestRender();S.textSync?.()});
    if (document.fonts) document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', requestRender);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    showHome();
  }
  KS.workbench=KS.workbenchInit({S,h,btn,openModal,closeModal,toast,share,saveNow,showHome,openProject,pushHistory,changed});
  $('#openStencils').onclick=KS.workbench.stencils;
  $('#openAssets').onclick=()=>KS.workbench.assets();
  $('#openFiles').onclick=KS.workbench.toolsMenu;
  $('#openPrompt').onclick=()=>KS.workbench.promptStudio();
  $('#openSources').onclick=()=>KS.workbench.freeSources();
  $('#btnFiles').onclick=KS.workbench.projectMenu;
  const pop=KS.pop({S,h,btn,openModal,closeModal,toast,share,pushHistory,changed,renderDock,templateTools,saveEditable:(p)=>KS.workbench.exportDesign('card',p)});
  KS.art.hero($('#hero').getContext('2d'));
  $('#start').onclick=()=>$('#occasionTitle').scrollIntoView({behavior:'smooth'});
  $('#demo').onclick=pop.demo;
  $('#send').onclick=pop.send;
  (KS.paper.ready||Promise.resolve()).then(()=>{
    KS.designer.gallery($('#occasionGallery'),(id)=>newProject('card',id));
    if(!pop.receive())init();
  });
})();
