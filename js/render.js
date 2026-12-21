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
    KS.text.draw(ctx,el,s);
  }

  // Resolution-independent decoration geometry, shared by editing, printing and e-cards.
  function cardDecoration(ctx,w,h,d){
    const min=Math.min(w,h),pad=min*d.inset/100,stroke=min*.003*d.width;
    const x=w/2-pad,y=h/2-pad;
    ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
    ctx.strokeStyle=d.color;ctx.lineWidth=stroke;ctx.lineCap='round';ctx.lineJoin='round';
    const frame=(inset=0,radius=0)=>{
      const a=x-inset,b=y-inset;if(a<=0||b<=0)return;
      roundRect(ctx,-a,-b,2*a,2*b,radius);ctx.stroke()
    };
    if(d.frame==='single')frame();
    if(d.frame==='double'){frame();frame(Math.max(stroke*2.5,min*.013))}
    if(d.frame==='rounded')frame(0,min*.065);
    if(d.frame==='dashed'){ctx.setLineDash([min*.018,min*.012]);frame();ctx.setLineDash([])}
    if(d.frame==='ornate'){
      frame(min*.014);const l=min*.115;
      for(const sx of [-1,1])for(const sy of [-1,1]){
        ctx.save();ctx.translate(sx*x,sy*y);ctx.scale(-sx,-sy);
        ctx.beginPath();ctx.moveTo(0,l);ctx.lineTo(0,l*.22);ctx.quadraticCurveTo(0,0,l*.22,0);ctx.lineTo(l,0);ctx.stroke();
        ctx.beginPath();ctx.moveTo(l*.18,l*.68);ctx.bezierCurveTo(l*.38,l*.28,l*.65,l*.16,l*.86,l*.24);ctx.stroke();
        ctx.fillStyle=d.accent;ctx.beginPath();ctx.arc(l*.18,l*.68,stroke*1.5,0,2*Math.PI);ctx.fill();ctx.restore()
      }
    }
    // Local coordinates follow the perimeter clockwise with positive Y toward the panel.
    if(['pine','flower','vine','candy','beads','lace','wave','deco','quilt','post','twist','spark'].includes(d.frame)){
      const u=min*.01,kind=d.frame;
      if(['deco','spark','beads','flower','lace'].includes(kind))frame(kind==='deco'?u*2:0);
      for(const [a,b,angle,len] of [[-x,-y,0,2*x],[x,-y,Math.PI/2,2*y],[x,y,Math.PI,2*x],[-x,y,-Math.PI/2,2*y]]){
        ctx.save();ctx.translate(a,b);ctx.rotate(angle);
        const n=Math.max(4,Math.round(len/(u*({pine:7,flower:10,vine:5,beads:3.3,quilt:4,post:7,spark:8}[kind]||6)))),step=len/n;
        const dot=(X,Y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(X,Y,r,0,Math.PI*2);ctx.fill()};
        const line=(X,Y,A,B)=>{ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(A,B);ctx.stroke()};
        if(kind==='deco'){
          line(0,0,len,0);ctx.strokeStyle=d.accent;line(0,5*u,5*u,5*u);line(5*u,5*u,5*u,0);line(0,8*u,8*u,0);
        }else for(let i=0;i<n;i++){
          ctx.save();ctx.translate(i*step,0);const m=step/2,col=i%2?d.accent:d.color;
          if(kind==='pine'||kind==='vine'){
            line(0,0,step,0);
            for(const side of [-1,1])for(let j=0;j<(kind==='pine'?4:1);j++){
              ctx.save();ctx.translate(j*step/4,0);ctx.rotate(side*.54);
              if(kind==='pine')line(0,0,2.8*u,0);
              else{ctx.beginPath();ctx.ellipse(1.6*u,0,1.7*u,.64*u,0,0,Math.PI*2);ctx.fillStyle=col;ctx.fill()}ctx.restore()
            }
            if(kind==='pine'){dot(m,0,.8*u,d.accent);dot(m+u,u,.63*u,d.accent)}
          }else if(kind==='flower'){
            for(let j=0;j<6;j++)dot(m+1.34*u*Math.cos(j*Math.PI/3),1.34*u*Math.sin(j*Math.PI/3),.9*u,d.color);
            dot(m,0,.85*u,d.accent)
          }else if(kind==='beads')dot(m,0,Math.min(m*.85,u*.72+stroke*.5),col);
          else if(kind==='wave'||kind==='twist'||kind==='lace'){
            for(const sign of kind==='twist'?[1,-1]:[1]){
              ctx.strokeStyle=sign===1?d.color:d.accent;ctx.beginPath();ctx.moveTo(0,0);
              if(kind==='lace'){ctx.quadraticCurveTo(m,4*u,step,0);dot(m,.8*u,.38*u,d.accent)}
              else ctx.bezierCurveTo(m*.7,sign*3.8*u,m*1.3,-sign*3.8*u,step,0);ctx.stroke()
            }
          }else if(kind==='spark'){
            ctx.translate(m,0);ctx.beginPath();for(let k=0;k<8;k++){const r=k%2?.52*u:2.1*u;ctx.lineTo(Math.cos(k*Math.PI/4)*r,Math.sin(k*Math.PI/4)*r)}ctx.closePath();ctx.fillStyle=col;ctx.fill()
          }else{
            const t=u*.85+stroke;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,t);ctx.lineTo(kind==='quilt'?m:t,-t);ctx.lineTo(kind==='quilt'?step:step*.78,-t);ctx.lineTo(kind==='quilt'?m:step*.78-t,t);ctx.closePath();ctx.fill();
            if(kind==='candy'){ctx.strokeStyle=col;line(0,t,step,t);line(0,-t,step,-t)}
          }
          ctx.restore()
        }
        ctx.restore()
      }
    }
    if(d.motif==='none'){ctx.restore();return}
    const r=min*d.scale/100,edge=Math.max(pad+min*.012,r*1.1);
    const ax=Math.max(0,w/2-edge),ay=Math.max(0,h/2-edge);
    function mark(px,py,size,rot=0,alt=false){
      ctx.save();ctx.translate(px,py);ctx.rotate(rot);ctx.scale(size,size);ctx.fillStyle=alt?d.accent:d.color;ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.085;
      if(d.motif==='stars'){
        ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?.43:1;const xx=Math.cos(a)*q,yy=Math.sin(a)*q;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath();ctx.fill()
      }else if(d.motif==='hearts'){
        ctx.beginPath();ctx.moveTo(0,.97);ctx.bezierCurveTo(-.9,.32,-1.22,-.26,-.76,-.65);ctx.bezierCurveTo(-.46,-.93,-.15,-.78,0,-.43);ctx.bezierCurveTo(.15,-.78,.46,-.93,.76,-.65);ctx.bezierCurveTo(1.22,-.26,.9,.32,0,.97);ctx.fill()
      }else if(d.motif==='leaves'){
        ctx.strokeStyle=d.color;ctx.beginPath();ctx.moveTo(-.8,.85);ctx.quadraticCurveTo(-.12,-.35,.85,-.84);ctx.stroke();
        for(let i=0;i<4;i++)for(const side of [-1,1]){
          ctx.save();ctx.translate(-.60+i*.39,.53-i*.40);ctx.rotate(side*.8-.6);ctx.fillStyle=i%2?d.accent:d.color;
          ctx.beginPath();ctx.ellipse(0,side*.27,.14,.35,0,0,2*Math.PI);ctx.fill();ctx.restore()
        }
      }else if(d.motif==='snowflakes'){
        for(let i=0;i<6;i++){ctx.save();ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-1);ctx.moveTo(-.25,-.62);ctx.lineTo(0,-.38);ctx.lineTo(.25,-.62);ctx.stroke();ctx.restore()}
      }else if(d.motif==='diamonds'){
        ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(.65,0);ctx.lineTo(0,1);ctx.lineTo(-.65,0);ctx.closePath();ctx.fill()
      }else{
        for(let i=0;i<3;i++){ctx.fillStyle=i%2?d.accent:d.color;ctx.beginPath();ctx.arc(Math.cos(i*2.1)*.5,Math.sin(i*2.1)*.5,.21+i*.045,0,2*Math.PI);ctx.fill()}
      }
      ctx.restore()
    }
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const a=Math.atan2(-sy,-sx)+Math.PI/4;mark(sx*ax,sy*ay,r,a,sy>0);
      if(d.placement==='scatter'||d.placement==='corners'){
        mark(sx*Math.max(0,ax-r*1.65),sy*ay,r*.44,a,true);
        mark(sx*ax,sy*Math.max(0,ay-r*1.65),r*.35,a,false);
      }
    }
    if(d.placement!=='corners'){
      const n=Math.max(1,Math.min(10,Math.floor(ax*2/(r*3.3))-1));
      for(const sy of [-1,1])for(let i=1;i<=n;i++){
        const q=i/(n+1),k=d.placement==='scatter'?(i%3===0?.8:.40):.68;
        mark(-ax+2*ax*q,sy*(ay-(d.placement==='scatter'&&i%2?r*.9:0)),r*k,sy>0?Math.PI:0,i%2===0)
      }
      if(d.placement==='edges'||d.placement==='scatter'){
        const m=Math.max(1,Math.min(12,Math.floor(ay*2/(r*3.3))-1));
        for(const sx of [-1,1])for(let i=1;i<=m;i++){
          const q=i/(m+1);mark(sx*(ax-(d.placement==='scatter'&&i%2?r*.8:0)),-ay+2*ay*q,r*(i%2?.6:.42),sx*Math.PI/2,i%2===0)
        }
      }
    }
    ctx.restore()
  }

  // Nine-slice the complete image. The inner writing area expands or contracts
  // independently of the outer footprint. Original pixels are never replaced.
  // With all edge thickness values at 100%, use a single unchanged drawImage.
  function borderGeometry(w,h,iw,ih,photo,layout){
    const d=KS.borderImageLayout(layout),fit=KS.borderImageFit(photo,d);
    const scale=Math.min(w/iw,h/ih);
    const bw=(fit==='contain'?iw*scale:w)*d.w/100,bh=(fit==='contain'?ih*scale:h)*d.h/100;
    const x=(w*d.x/100)-bw/2,y=(h*d.y/100)-bh/2;
    const ax=Math.max(1,Math.min(iw/2-.5,Math.round(iw*d.bandX/100))),ay=Math.max(1,Math.min(ih/2-.5,Math.round(ih*d.bandY/100)));
    const sx=[0,ax,iw-ax,iw],sy=[0,ay,ih-ay,ih];
    function target(n,portion,a,b){
      let l=portion*n*d.thickness/100*a/100,r=portion*n*d.thickness/100*b/100;
      const k=Math.min(1,n*.90/(l+r));l*=k;r*=k;
      return [0,l,n-r,n]
    }
    const dx=target(bw,ax/iw,d.left,d.right),dy=target(bh,ay/ih,d.top,d.bottom);
    return {x,y,w:bw,h:bh,sx,sy,dx,dy,warped:[d.left,d.right,d.top,d.bottom,d.thickness].some(v=>v!==100),
      inner:{x:x+dx[1],y:y+dy[1],w:dx[2]-dx[1],h:dy[2]-dy[1]}}
  }
  KS.borderImageGeometry=borderGeometry;
  function drawBorderImage(ctx,w,h,el,o){
    const img=o.getImage(el.photo.id,el.photo.filter||'none');if(!img||!img.width||!img.height)return;
    const g=borderGeometry(w,h,img.width,img.height,el.photo,el.imageLayout);
    ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(!g.warped||img.width<3||img.height<3){ctx.drawImage(img,g.x,g.y,g.w,g.h);ctx.restore();return}
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const sw=g.sx[i+1]-g.sx[i],sh=g.sy[j+1]-g.sy[j],dw=g.dx[i+1]-g.dx[i],dh=g.dy[j+1]-g.dy[j];
      if(sw>0&&sh>0&&dw>0&&dh>0)ctx.drawImage(img,g.sx[i],g.sy[j],sw,sh,g.x+g.dx[i],g.y+g.dy[j],dw,dh)
    }
    ctx.restore()
  }
  function drawVectorBorder(ctx,w,h,d){
    const q=KS.borderFrameLayout(d.frameLayout);
    ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
    ctx.translate(w*q.x/100,h*q.y/100);
    cardDecoration(ctx,w*q.w/100,h*q.h/100,d);
    ctx.restore()
  }

  function drawEl(ctx, el, s, o) {
    ctx.save();
    ctx.translate((el.x + el.w / 2) * s, (el.y + el.h / 2) * s);
    if (el.rot) ctx.rotate((el.rot * Math.PI) / 180);
    const w = el.w * s, h = el.h * s;
    if(el.borderImage)drawBorderImage(ctx,w,h,el,o);
    else if(el.type==='cardDecor')drawVectorBorder(ctx,w,h,el.decoration);
    else if(el.type==='insideArt'&&KS.paper?.isClassic(el.effect)){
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

    if (o.preview && o.sel && el.role === o.sel && !el.coverArtwork) {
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
