/* Local contact-sheet detection and touch-friendly region editor. No remote processing. */
(()=>{
 const el=(tag,attrs={},...children)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k==='value')e.value=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}for(const x of children.flat())if(x!=null)e.append(x.nodeType?x:document.createTextNode(x));return e};
 const btn=(t,f,cls='')=>el('button',{type:'button',class:'btn '+cls,onclick:f},t);
 const canvas=(w,h)=>el('canvas',{width:w,height:h});
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const layout={1:[1,1],2:[2,1],3:[3,1],4:[2,2],5:[3,2],6:[3,2],v2:[1,2],v3:[1,3],v6:[2,3],8:[4,2],v8:[2,4],9:[3,3],12:[4,3],v12:[3,4],16:[4,4],20:[5,4],v20:[4,5],24:[6,4],v24:[4,6]};
 const MAX_REGIONS=24;
 const options=[['auto','Auto-detect pieces'],['1','One piece'],['2','2 across'],['v2','2 down'],['3','3 across'],['v3','3 down'],['4','2 × 2 (4 pieces)'],['5','3 × 2 (5 pieces)'],['6','3 × 2 (6 pieces)'],['v6','2 × 3 (6 pieces)'],['8','4 × 2 (8 pieces)'],['v8','2 × 4 (8 pieces)'],['9','3 × 3 (9 pieces)'],['12','4 × 3 (12 pieces)'],['v12','3 × 4 (12 pieces)'],['16','4 × 4 (16 pieces)'],['20','5 × 4 (20 pieces)'],['v20','4 × 5 (20 pieces)'],['24','6 × 4 (24 pieces)'],['v24','4 × 6 (24 pieces)']];
 const whole=src=>[{x:0,y:0,w:src.width,h:src.height}];
 function gridRegions(src,key,align=true){
  const [cols,rows]=layout[key]||layout[1],n=key==='5'?5:cols*rows;
  if(n===1)return whole(src);
  const probe=inspect(src),xs=lines(probe.x,cols,src.width,align),ys=lines(probe.y,rows,src.height,align);
  return Array.from({length:n},(_,i)=>{const a=i%cols,b=Math.floor(i/cols);return {x:xs[a],y:ys[b],w:xs[a+1]-xs[a],h:ys[b+1]-ys[b]}});
 }
 function inspect(src){
  const k=Math.min(1,600/Math.max(src.width,src.height)),w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k)),c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0,w,h);const d=ctx.getImageData(0,0,w,h).data;
  const x=new Float32Array(w),y=new Float32Array(h),sat=new Uint32Array((w+1)*(h+1));let border=0,blank=0,ink=0;
  for(let i=0;i<h;i++){let row=0;for(let j=0;j<w;j++){const p=(i*w+j)*4,a=d[p+3],v=a>75&&Math.min(d[p],d[p+1],d[p+2])<232&&(!((d[p]+d[p+1]+d[p+2])/3>245))?1:0;
    // White or transparent sheet margins are blank; dark/color artwork counts as foreground.
    if(a<75||Math.min(d[p],d[p+1],d[p+2])>=232){if(i===0||j===0||i===h-1||j===w-1)blank++}
    if(i===0||j===0||i===h-1||j===w-1)border++;
    row+=v;ink+=v;x[j]+=v/h;y[i]+=v/w;sat[(i+1)*(w+1)+j+1]=sat[i*(w+1)+j+1]+row;
  }}
  // White artwork on a transparent background is still artwork.
  let alpha=0;for(let p=3;p<d.length;p+=4)if(d[p]<75)alpha++;
  if(alpha>w*h*.04){x.fill(0);y.fill(0);sat.fill(0);ink=0;for(let i=0;i<h;i++){let row=0;for(let j=0;j<w;j++){const v=d[(i*w+j)*4+3]>75?1:0;row+=v;ink+=v;x[j]+=v/h;y[i]+=v/w;sat[(i+1)*(w+1)+j+1]=sat[i*(w+1)+j+1]+row}}}
  return {x,y,w,h,sat,blank:border?blank/border:0,ink};
 }
 function lines(scores,n,real,align=true){
  const size=scores.length,out=[0],cell=size/n;
  for(let i=1;i<n;i++){const mid=cell*i;let best=Math.round(mid),cost=Infinity;
   if(align)for(let j=Math.max(1,Math.floor(mid-cell*.21));j<=Math.min(size-2,Math.ceil(mid+cell*.21));j++){
    const v=(scores[j-1]+2*scores[j]+scores[j+1])/4+Math.abs(j-mid)/cell*.022;
    if(v<cost){cost=v;best=j}
   }
   out.push(Math.round(best/size*real))
  }return [...out,real]
 }
 function detect(src){
  const p=inspect(src),{w,h,x,y,sat}=p;
  if(p.blank<.67||p.ink<w*h*.035||w<32||h<32)return whole(src);
  const rectInk=(l,t,r,b)=>sat[b*(w+1)+r]-sat[t*(w+1)+r]-sat[b*(w+1)+l]+sat[t*(w+1)+l];
  // Require true blank gutters and foreground in every occupied cell. Avoid splitting ordinary images.
  const clean=(s,l,real)=>l.slice(1,-1).every(v=>{const j=clamp(Math.round(v/real*s.length),1,s.length-2);return Math.max(s[j-1],s[j],s[j+1])<.022});
  for(const [cols,rows] of [[6,4],[4,6],[5,4],[4,5],[4,4],[4,3],[3,4],[3,3],[4,2],[2,4],[3,2],[2,3],[2,2],[3,1],[1,3],[2,1],[1,2]]){
   const xs=lines(x,cols,w,true),ys=lines(y,rows,h,true);if(!clean(x,xs,w)||!clean(y,ys,h))continue;
   const regions=[];let missed=false;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const l=xs[c],t=ys[r],rr=xs[c+1],bb=ys[r+1],area=(rr-l)*(bb-t),ink=rectInk(l,t,rr,bb);
    if(ink<area*.025){if(cols===3&&rows===2&&r===1&&c===2&&ink<area*.008)continue;missed=true;continue}
    // Reject very small stray marks and blank cells.
    regions.push({x:Math.round(l/w*src.width),y:Math.round(t/h*src.height),w:Math.round(rr/w*src.width)-Math.round(l/w*src.width),h:Math.round(bb/h*src.height)-Math.round(t/h*src.height)})
   }
   if(!missed&&regions.length>=2)return regions
  }
  return whole(src)
 }
 function drawRegions(cv,src,regions,active=-1){
  const ctx=cv.getContext('2d'),sx=cv.width/src.width,sy=cv.height/src.height;ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(src,0,0,cv.width,cv.height);
  const unit=cv.width/Math.max(1,cv.getBoundingClientRect().width||cv.width);
  regions.forEach((r,i)=>{const x=r.x*sx,y=r.y*sy,w=r.w*sx,h=r.h*sy,on=i===active,co=on?'#007d8a':'#51737e';ctx.fillStyle=on?'rgba(0,115,130,.08)':'rgba(40,80,95,.025)';ctx.fillRect(x,y,w,h);ctx.strokeStyle=co;ctx.lineWidth=(on?2.5:1.5)*unit;ctx.setLineDash(on?[]:[5*unit,3*unit]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);const z=22*unit;ctx.fillStyle=co;ctx.fillRect(x+2*unit,y+2*unit,z,z);ctx.fillStyle='#fff';ctx.font='bold '+13*unit+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,x+2*unit+z/2,y+2*unit+z/2);
    if(on){ctx.fillStyle='#fff';for(const [a,b] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){ctx.beginPath();ctx.arc(a,b,5*unit,0,Math.PI*2);ctx.fill();ctx.stroke()}}
  })
 }
 function edit({source,regions,openModal,close,onApply,title='Slice artwork'}){
  const src=source,cv=canvas(1,1);cv.className='slice-canvas';cv.setAttribute('aria-label','Artwork slice preview. Drag a region or its corners, or draw a new region.');
  const k=Math.min(1,900/Math.max(src.width,src.height));cv.width=Math.max(1,Math.round(src.width*k));cv.height=Math.max(1,Math.round(src.height*k));cv.style.aspectRatio=cv.width+'/'+cv.height;cv.style.width='min(100%, '+Math.round(350*cv.width/cv.height)+'px)';
  let rects=(regions?.length?regions:detect(src)).map(r=>({...r})),active=0,draw=false,drag=null,busy=false,history=[];
  const startRects=rects.map(r=>({...r}));
  const status=el('p',{class:'hint','aria-live':'polite'}),pick=el('select',{'aria-label':'Slice layout'},[['current','Current regions'],...options].map(([v,t])=>el('option',{value:v},t))),list=el('div',{class:'slice-region-list'}),preview=canvas(180,100);preview.className='slice-mini';
  const checkpoint=()=>{history.push(rects.map(r=>({...r})));if(history.length>20)history.shift()};
  const add=btn('Draw new region',()=>{draw=!draw;paint()},'small'),del=btn('Delete region',()=>{if(!rects[active])return;checkpoint();rects.splice(active,1);active=Math.max(0,active-1);paint()},'small danger'),undo=btn('Undo',()=>{if(!history.length)return;rects=history.pop();active=clamp(active,0,Math.max(0,rects.length-1));paint()},'small');
  const apply=btn('Use slices',async()=>{if(!rects.length||busy)return;busy=true;apply.disabled=true;try{await onApply(rects.map(r=>({...r})));}catch(e){status.textContent=e.message;busy=false;apply.disabled=false}},'primary wide');
  const controls={};
  for(const [key,label] of [['x','Left'],['y','Top'],['w','Width'],['h','Height']]){
   const f=el('input',{type:'range',min:0,max:1000,step:1,'aria-label':'Slice '+label});f.onpointerdown=checkpoint;f.onkeydown=checkpoint;
   f.oninput=()=>{const r=rects[active];if(!r)return;const dim=key==='x'||key==='w'?src.width:src.height;r[key]=Math.round(+f.value/1000*dim);constrain(r);paint(false)};
   controls[key]=el('label',{class:'studio-field'},label,f);
  }
  function constrain(r){r.w=clamp(r.w,Math.min(8,src.width),src.width);r.h=clamp(r.h,Math.min(8,src.height),src.height);r.x=clamp(r.x,0,src.width-r.w);r.y=clamp(r.y,0,src.height-r.h)}
  function paint(rebuild=true){
   drawRegions(cv,src,rects,active);const r=rects[active],ctx=preview.getContext('2d');ctx.clearRect(0,0,180,100);
   if(r){const s=Math.min(174/r.w,94/r.h);ctx.drawImage(src,r.x,r.y,r.w,r.h,(180-r.w*s)/2,(100-r.h*s)/2,r.w*s,r.h*s)}
   status.textContent=draw?'Draw a box around the next piece.':rects.length+' region'+(rects.length===1?'':'s')+(r?' · selected '+(active+1)+' · '+Math.round(r.w)+' × '+Math.round(r.h)+' px':'');
   add.classList.toggle('on',draw);add.textContent=draw?'Cancel drawing':'Draw new region';add.disabled=!draw&&rects.length>=MAX_REGIONS;del.disabled=!r;undo.disabled=!history.length;apply.disabled=busy||!rects.length;
   if(rebuild){list.replaceChildren(...rects.map((_,i)=>btn('Piece '+(i+1),()=>{active=i;draw=false;paint()},'small'+(active===i?' on':''))))}
   for(const [key,l] of Object.entries(controls)){const f=l.querySelector('input');f.disabled=!r;if(r)f.value=Math.round(r[key]/(key==='x'||key==='w'?src.width:src.height)*1000)}
  }
  const point=e=>{const b=cv.getBoundingClientRect();return {x:clamp((e.clientX-b.left)*src.width/b.width,0,src.width),y:clamp((e.clientY-b.top)*src.height/b.height,0,src.height)}};
  cv.onpointerdown=e=>{
   if(busy||drag||e.pointerType==='mouse'&&e.button!==0)return;const p=point(e),b=cv.getBoundingClientRect(),tx=18*src.width/b.width,ty=18*src.height/b.height;
   if(draw&&rects.length<MAX_REGIONS){checkpoint();active=rects.length;rects.push({x:p.x,y:p.y,w:1,h:1});drag={p,id:e.pointerId,newRect:true};draw=false}
   else{let idx=-1,corner=null,best=Infinity;
    const r=rects[active];if(r)for(const [a,c] of [[0,0],[1,0],[0,1],[1,1]]){const d=Math.hypot((p.x-r.x-a*r.w)/tx,(p.y-r.y-c*r.h)/ty);if(d<1&&d<best){best=d;corner=[a,c];idx=active}}
    if(idx<0)for(let i=rects.length-1;i>=0;i--){const r=rects[i];if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){idx=i;break}}
    if(idx<0)return;active=idx;checkpoint();drag={p,id:e.pointerId,r:{...rects[idx]},corner}
   }
   cv.setPointerCapture(e.pointerId);paint();e.preventDefault()
  };
  cv.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;const p=point(e),d=drag,dx=p.x-d.p.x,dy=p.y-d.p.y;let r;
   if(d.newRect)r={x:Math.min(p.x,d.p.x),y:Math.min(p.y,d.p.y),w:Math.abs(dx),h:Math.abs(dy)};
   else if(d.corner){const [a,b]=d.corner,o=d.r,ax=o.x+(1-a)*o.w,ay=o.y+(1-b)*o.h,ex=a?clamp(o.x+o.w+dx,ax+8,src.width):clamp(o.x+dx,0,ax-8),ey=b?clamp(o.y+o.h+dy,ay+8,src.height):clamp(o.y+dy,0,ay-8);r={x:Math.min(ax,ex),y:Math.min(ay,ey),w:Math.abs(ex-ax),h:Math.abs(ey-ay)}}
   else r={...d.r,x:d.r.x+dx,y:d.r.y+dy};
   constrain(r);rects[active]=r;paint(false);e.preventDefault()
  };
  const stop=e=>{if(drag?.id!==e.pointerId)return;drag=null;paint()};cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=stop;
  const reset=()=>{checkpoint();rects=pick.value==='current'?startRects.map(r=>({...r})):pick.value==='auto'?detect(src):gridRegions(src,pick.value,true);active=0;draw=false;paint()};pick.onchange=reset;
  pick.value='current';
  const body=el('div',{class:'sheet studio-sheet slice-sheet'},el('div',{class:'sheet-head'},el('h3',{},title),btn('Cancel',()=>{if(!busy)close()},'small')),
   el('div',{class:'slice-toolbar'},pick,btn('Reset layout',reset,'small')),el('div',{class:'slice-stage'},cv),status,
   el('div',{class:'slice-region-tools'},add,del,undo),list,el('div',{class:'slice-selection'},preview,el('div',{class:'slice-sliders'},...Object.values(controls))),
   el('p',{class:'hint'},'Tap a numbered region to select it. Drag inside to move, drag its corners to resize, or draw a new region. Draw up to 24 regions. Each box becomes a separate cutout; your original file is unchanged.'),el('div',{class:'slice-footer'},apply));
  openModal(body,()=>{if(!busy)close()});paint();requestAnimationFrame(()=>paint())
 }
 KS.slice={detect,gridRegions,drawRegions,edit,options};
})();
