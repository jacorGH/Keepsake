/* Keepsake — canvas renderer. One renderer for the editor preview, thumbnails, PDF and print,
   so what you see is exactly what prints. All geometry is in inches; `s` = pixels per inch. */
(function () {
  const KS = (window.KS = window.KS || {});

  const GENERIC = { 'Playfair Display': 'serif', Lora: 'serif', Georgia: 'serif', Pacifico: 'cursive', 'Dancing Script': 'cursive', Caveat: 'cursive' };
  function fontStr(el, px) {
    return `${el.italic ? 'italic ' : ''}${el.weight || 400} ${px}px "${el.font}", ${GENERIC[el.font] || 'sans-serif'}`;
  }
  KS.fontStr = fontStr;

  KS.loadFonts = function () {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const jobs = [];
    KS.FONTS.forEach((f) => ['400', '700', 'italic 400', 'italic 700'].forEach((v) => {
      const [it, w] = v.includes('italic') ? [true, v.split(' ')[1]] : [false, v];
      jobs.push(document.fonts.load(fontStr({ font: f, weight: w, italic: it }, 24)).catch(() => {}));
    }));
    return Promise.all(jobs);
  };

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Photo area inside an element's frame (inches, relative to element top-left).
  function inner(el) {
    if (el.frame === 'polaroid') {
      const p = Math.min(el.w, el.h) * 0.06, bottom = Math.min(el.w * 0.2, el.h * 0.18);
      return { x: p, y: p, w: el.w - 2 * p, h: el.h - p - bottom };
    }
    if (el.frame === 'border') {
      const p = Math.min(el.w, el.h) * 0.045;
      return { x: p, y: p, w: el.w - 2 * p, h: el.h - 2 * p };
    }
    return { x: 0, y: 0, w: el.w, h: el.h };
  }
  KS.innerRect = inner;

  // Geometry of a photo inside its slot. iw/ih = image pixel size (any scale; only aspect matters for inches).
  function geom(el, iw, ih) {
    const ir = inner(el), ph = el.photo || {};
    const r = (((ph.r || 0) % 360) + 360) % 360;
    const ew = r % 180 ? ih : iw, eh = r % 180 ? iw : ih;
    const base = ph.fit === 'contain' ? Math.min(ir.w / ew, ir.h / eh) : Math.max(ir.w / ew, ir.h / eh);
    const sc = base * (ph.zoom || 1);
    const dw = ew * sc, dh = eh * sc;
    const ox = Math.max(0, (dw - ir.w) / 2), oy = Math.max(0, (dh - ir.h) / 2);
    return { ir, r, sc, dw, dh, ox, oy, offX: ox * (ph.px || 0), offY: oy * (ph.py || 0) };
  }
  KS.photoGeom = geom;

  // scratch canvases for sticker outlines / shaped shadows
  const scratch = [null, null];
  function tmp(k, w, h) {
    let c = scratch[k] || (scratch[k] = document.createElement('canvas'));
    if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
    const x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, c.width, c.height);
    return c;
  }
  function paint(c2, el, img, x, y, iw, ih, s, radius) {
    c2.save();
    roundRect(c2, x, y, iw, ih, radius);
    c2.clip();
    const g = geom(el, img.width, img.height);
    c2.translate(x + iw / 2 + g.offX * s, y + ih / 2 + g.offY * s);
    if (g.r) c2.rotate((g.r * Math.PI) / 180);
    const dw = img.width * g.sc * s, dh = img.height * g.sc * s;
    c2.imageSmoothingEnabled = true;
    c2.imageSmoothingQuality = 'high';
    c2.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    c2.restore();
  }

  function drawPhoto(ctx, el, s, o) {
    const w = el.w * s, h = el.h * s;
    const ir = inner(el);
    const x = -w / 2 + ir.x * s, y = -h / 2 + ir.y * s, iw = ir.w * s, ih = ir.h * s;
    const radius = el.frame === 'polaroid' ? 0 : (el.radius || 0) * s * (el.frame === 'border' ? 0.6 : 1);
    const ph = el.photo;
    const img = ph && ph.id ? o.getImage(ph.id, ph.filter || 'none') : null;

    if (img && (el.frame === 'sticker' || el.frame === 'shadow')) {
      // outline/shadow that follows the picture's actual shape (great for cut-outs)
      const ow = el.frame === 'sticker' ? Math.max(1.5, 0.045 * s) : 0;
      const pad = Math.ceil(ow + 2), W = Math.ceil(iw) + 2 * pad, H = Math.ceil(ih) + 2 * pad;
      const A = tmp(0, W, H);
      paint(A.getContext('2d'), el, img, pad, pad, iw, ih, s, radius);
      let src = A;
      if (ow) {
        const Bc = tmp(1, W, H), b = Bc.getContext('2d');
        for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2; b.drawImage(A, 0, 0, W, H, Math.cos(t) * ow, Math.sin(t) * ow, W, H); }
        b.globalCompositeOperation = 'source-in';
        b.fillStyle = '#ffffff';
        b.fillRect(0, 0, W, H);
        b.globalCompositeOperation = 'source-over';
        b.drawImage(A, 0, 0, W, H, 0, 0, W, H);
        src = Bc;
      }
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = Math.max(3, 0.07 * s);
      ctx.shadowOffsetY = 0.025 * s;
      ctx.drawImage(src, 0, 0, W, H, x - pad, y - pad, W, H);
      ctx.restore();
      return;
    }

    if (el.frame === 'polaroid' || el.frame === 'border') {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = Math.max(2, 0.08 * s);
      ctx.shadowOffsetY = 0.025 * s;
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -w / 2, -h / 2, w, h, el.frame === 'border' ? (el.radius || 0) * s : 0.02 * s);
      ctx.fill();
      ctx.restore();
    }
    if (img) { paint(ctx, el, img, x, y, iw, ih, s, radius); return; }
    ctx.save();
    roundRect(ctx, x, y, iw, ih, radius);
    ctx.clip();
    if (o.preview) {
      ctx.fillStyle = ph && ph.id ? '#ded5c7' : '#e9e1d4';
      ctx.fillRect(x, y, iw, ih);
      if (!(ph && ph.id)) {
        const c = Math.min(iw, ih) * 0.16, cx = x + iw / 2, cy = y + ih / 2;
        ctx.strokeStyle = '#b3a593';
        ctx.lineWidth = Math.max(1.5, c * 0.12);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - c / 2, cy); ctx.lineTo(cx + c / 2, cy); ctx.moveTo(cx, cy - c / 2); ctx.lineTo(cx, cy + c / 2); ctx.stroke();
      }
    } else if (ph && ph.id) {
      ctx.fillStyle = '#eeeeee';
      ctx.fillRect(x, y, iw, ih);
    }
    ctx.restore();
  }

  function wrap(ctx, text, maxW) {
    const out = [];
    text.split('\n').forEach((para) => {
      if (!para.trim()) { out.push(''); return; }
      const words = para.split(/\s+/).filter(Boolean);
      let line = '';
      words.forEach((word) => {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width <= maxW || !line) {
          if (!line && ctx.measureText(word).width > maxW) {
            // break a single very long word
            let chunk = '';
            for (const ch of word) {
              if (ctx.measureText(chunk + ch).width > maxW && chunk) { out.push(chunk); chunk = ch; } else chunk += ch;
            }
            line = chunk;
          } else line = test;
        } else { out.push(line); line = word; }
      });
      out.push(line);
    });
    return out;
  }

  function drawText(ctx, el, s, o) {
    const w = el.w * s, h = el.h * s;
    let text = el.text || '';
    if (el.upper) text = text.toUpperCase();
    if (!text.trim()) {
      if (o.preview && el.role) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = ctx.fillStyle = el.color || '#786450';
        ctx.lineWidth = 1;
        ctx.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
        const px = Math.max(9, Math.min(h * 0.4, 14));
        ctx.font = `500 ${px}px -apple-system, system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Tap to add text', 0, 0, w - 8);
        ctx.restore();
      }
      return;
    }
    let px = ((el.size || 12) / 72) * s;
    const lh = el.lh || 1.2;
    let lines;
    for (let k = 0; k < 30; k++) {
      ctx.font = fontStr(el, px);
      lines = wrap(ctx, text, w * 0.98);
      const tall = lines.length * px * lh;
      const wide = Math.max(...lines.map((l) => ctx.measureText(l).width));
      if (tall <= h * 1.02 && wide <= w * 1.001) break;
      px *= 0.93;
    }
    const total = lines.length * px * lh;
    let y0 = el.valign === 'top' ? -h / 2 : el.valign === 'bottom' ? h / 2 - total : -total / 2;
    const align = el.align || 'center';
    const x = align === 'left' ? -w / 2 : align === 'right' ? w / 2 : 0;
    ctx.save();
    ctx.fillStyle = el.color || '#222';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if (el.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = px * 0.18;
      ctx.shadowOffsetY = px * 0.04;
    }
    lines.forEach((l, i) => ctx.fillText(l, x, y0 + (i + 0.5) * px * lh));
    ctx.restore();
  }

  function drawEl(ctx, el, s, o) {
    ctx.save();
    ctx.translate((el.x + el.w / 2) * s, (el.y + el.h / 2) * s);
    if (el.rot) ctx.rotate((el.rot * Math.PI) / 180);
    const w = el.w * s, h = el.h * s;
    if(el.type==='insideArt'&&KS.paper?.isClassic(el.effect)){
      KS.paper.decor(ctx,w,h,el.effect,true);
    }else if(el.type==='insideArt'){
      KS.art.motif(ctx,el.effect==='plain'?'love':el.effect,0,0,w*.64,-.09);
      for(const sign of [-1,1]){
        KS.art.star(ctx,sign*w*.22,sign*h*.19,w*.034);
        KS.art.star(ctx,-sign*w*.28,sign*h*.17,w*.02);
      }
    }else if(el.type==='art') KS.art.cover(ctx,w,h,el.effect); else if (el.type === 'rect') {
      roundRect(ctx, -w / 2, -h / 2, w, h, (el.radius || 0) * s);
      if (el.fill) { ctx.fillStyle = el.fill; ctx.fill(); }
      if (el.stroke) {
        ctx.strokeStyle = el.stroke;
        ctx.lineWidth = Math.max(0.75, (el.sw || 0.01) * s);
        if (el.dash) ctx.setLineDash([0.06 * s, 0.05 * s]);
        ctx.stroke();
      }
    } else if (el.type === 'grad') {
      const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, el.from); g.addColorStop(1, el.to);
      ctx.fillStyle = g;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    } else if (el.type === 'photo') drawPhoto(ctx, el, s, o);
    else if (el.type === 'text') drawText(ctx, el, s, o);

    if (o.preview && o.sel && el.role === o.sel) {
      ctx.save();
      ctx.strokeStyle = '#d4573b';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([]);
      ctx.strokeRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // Draw a surface with its origin at the current transform origin.
  KS.drawSurface = function (ctx, surf, s, o) {
    ctx.save();
    ctx.fillStyle = surf.bg || '#ffffff';
    ctx.fillRect(0, 0, surf.w * s, surf.h * s);
    surf.elements.forEach((el) => drawEl(ctx, el, s, o));
    ctx.restore();
  };

  KS.drawSheet = function (ctx, sheet, built, s, o) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheet.w * s, sheet.h * s);
    sheet.placements.forEach((p) => {
      const surf = built.byKey[p.key];
      if (!surf) return;
      ctx.save();
      ctx.translate((p.x + surf.w / 2) * s, (p.y + surf.h / 2) * s);
      if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
      ctx.translate((-surf.w / 2) * s, (-surf.h / 2) * s);
      ctx.beginPath(); ctx.rect(0, 0, surf.w * s, surf.h * s); ctx.clip();
      KS.drawSurface(ctx, surf, s, o);
      ctx.restore();
    });
    if (sheet.guides && sheet.guides.length) {
      ctx.strokeStyle = '#8f8a84';
      ctx.lineWidth = Math.max(0.6, 0.008 * s);
      ctx.beginPath();
      sheet.guides.forEach(([x1, y1, x2, y2]) => { ctx.moveTo(x1 * s, y1 * s); ctx.lineTo(x2 * s, y2 * s); });
      ctx.stroke();
    }
    ctx.restore();
  };
})();
