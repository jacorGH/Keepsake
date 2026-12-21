/* Page-local pop-ups. A flat four-bar mechanism is driven by the book hinge;
   a spring-assisted flap is released by opening the cover. Coordinates in
   units of one leaf width. The spring is a visual/material approximation. */
(()=>{
 const P=KS.paper,originalPlan=P.mountPlan,originalGeometry=P.mountGeometry,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rad=Math.PI/180;
 P.mounts.linked={label:'Linked page lift',short:'Linked lift',description:'Upright, uncreased artwork on either page. A hinged link from the opposite page raises it as the card opens. Crease runs parallel to the spine.'};
 P.mounts.flap={label:'Free-angle spring hinge',short:'Spring hinge',description:'A local glue-down hinge and paper spring lift the uncreased artwork. Place it on either page and rotate the crease to any angle.'};
 const isLocal=l=>['linked','flap'].includes(P.mountType(l));
 const angle=l=>Number.isFinite(l.foldAngle)?((l.foldAngle%360)+360)%360:0;
 const sgn=l=>l.x<-.045?-1:1;
 const rawY=(l,ratio)=>(.5-l.y)*ratio*.75;
 function plan(l,ratio,r,limit=Infinity){
  const type=P.mountType(l);if(!isLocal(l))return originalPlan(l,ratio,r,limit);
  const want=Math.abs(l.x+.045),side=sgn(l)<0?'left':'right',ww=l.size*.83;
  if(type==='linked'){
   // Four-bar (O-P-T-Q): O book spine, P local pivot, Q driver on opposite leaf,
   // T end of riser arm. q = arm*d/(arm+2*d) yields flat closure and 90° rise.
   const d=clamp(want,.10,.87),w=Math.min(ww,.94,ratio-.09,(.965-d)/r,limit),h=w*r;
   const arm=Math.min(h*.74,Math.max(h*.30,l.depth*.60)),q=arm*d/(arm+2*d),link=d+arm-q;
   const tab=Math.min(.105,l.depth*.40,w*.24,d-.035),linkTab=Math.min(.09,w*.19,arm*.45);
   const linkWidth=Math.min(.13,w*.28,arm*.75);
   const y=clamp(rawY(l,ratio),-ratio/2+w/2+.035,ratio/2-w/2-.035);
   return {type,w,h,x:d,y,side,arm,q,link,tab,linkTab,linkWidth,foldAngle:90}
  }
  const theta=angle(l)*rad,u=[Math.cos(theta),Math.sin(theta)],v=[-Math.sin(theta),Math.cos(theta)];
  // Entire closed rectangular envelope (including the glue tab) fits on one leaf.
  const span=(a,b,k)=>Math.abs(a)+Math.abs(b)*(r+k);
  const w=Math.min(ww,.95,.93/span(u[0],v[0],.22),(ratio-.075)/span(u[1],v[1],.22),limit),h=w*r;
  const tab=Math.min(.11,l.depth*.4,w*.22),spring=Math.min(.135,l.depth*.38,w*.26,h*.23),length=spring*7;
  const distance=Math.min(h*.47,spring*1.55),rail=Math.min(h*.80,Math.max(h*.23,distance+spring*.5));
  const footprint=[[-w/2,-tab],[w/2,-tab],[w/2,h],[-w/2,h]].map(([a,b])=>[u[0]*a+v[0]*b,u[1]*a+v[1]*b]);
  const ax=footprint.map(p=>p[0]),ay=footprint.map(p=>p[1]),x=clamp(want,.035-Math.min(...ax),.965-Math.max(...ax)),y=clamp(rawY(l,ratio),-ratio/2+.035-Math.min(...ay),ratio/2-.035-Math.max(...ay));
  return {type,w,h,x,y,side,tab,spring,length,distance,rail,foldAngle:angle(l),u,v}
 }
 const mix=(a,b,t)=>a+(b-a)*t;
 function linkedPhi(d,q,r,L,A){
  if(A<1e-7)return 0;
  const cx=q*Math.cos(A)-d,cz=q*Math.sin(A),s=Math.hypot(cx,cz);
  return Math.max(0,Math.atan2(cz,cx)-Math.acos(clamp((r*r+s*s-L*L)/(2*r*s),-1,1)))
 }
 function geometry(l,ratio,e,seconds=6){
  if(!isLocal(l))return originalGeometry(l,ratio,e,seconds);
  const p=plan(l,ratio,l.tex.height/l.tex.width),{w,h,x,y,side}=p, A=e*Math.PI,co=Math.cos(A),si=Math.sin(A),left=side==='left',supports=[];
  const transform=(X,Y,Z)=>left?[X*co+Z*si,Y,X*si-Z*co+.008]:[X,Y,Z+.004];
  const push=(pts,color)=>supports.push({pts:pts.map(t=>transform(...t)),color});
  let hinge,top,phi;
  if(p.type==='linked'){
   phi=linkedPhi(x,p.q,p.arm,p.link,A);
   const r=Math.cos(phi),z=Math.sin(phi),at=(u,v)=>[x+v*r,y+u,v*z];
   const hingePoints=[at(-w/2,0),at(w/2,0)];
   push([hingePoints[0],hingePoints[1],[x-p.tab,y+w/2,0],[x-p.tab,y-w/2,0]],[219,206,175]);
   push([at(-w/2,p.arm),at(w/2,p.arm),hingePoints[1],hingePoints[0]],[232,220,193]);
   const q=(u,extra=0)=>[(p.q+extra)*co,y+u,(p.q+extra)*si],tw=p.linkWidth/2;
   push([q(-tw),q(tw),q(tw,p.linkTab),q(-tw,p.linkTab)],[207,190,150]);
   push([q(-tw),q(tw),at(tw,p.arm),at(-tw,p.arm)],[212,195,156]);
   // Glue B faces the rear of the backing and shares T's hinge.
   push([at(-tw,p.arm),at(tw,p.arm),at(tw,p.arm-p.linkTab),at(-tw,p.arm-p.linkTab)],[194,176,133]);
   hinge=transform(...at(0,0));top=(u,v)=>at((left?-1:1)*u,v)
  }else{
   const {u,v,tab,spring:s,distance:t,rail}=p;
   // Local art rises up to 74°. Restrict its rise in the narrow closing gap.
   // No claim of an exact material spring model: it bends between its glued ends.
   const corners=[-w/2,w/2].flatMap(a=>[0,h].map(b=>x+u[0]*a+v[0]*b));
   const minR=Math.max(.03,Math.min(...corners)),gap=A<Math.PI/2?Math.max(0,minR*Math.tan(A)*.85):Infinity;
   phi=Math.min(74*rad*Math.sin(A/2),Math.asin(clamp(gap/h,0,1)));
   const c=Math.cos(phi),z=Math.sin(phi),base=(a,b)=>[x+u[0]*a+v[0]*b,y+u[1]*a+v[1]*b,0];
   const at=(a,b)=>[x+u[0]*a+v[0]*b*c,y+u[1]*a+v[1]*b*c,b*z];
   push([base(-w/2,0),base(w/2,0),base(w/2,-tab),base(-w/2,-tab)],[220,205,173]);
   push([at(-w/2,rail),at(w/2,rail),at(w/2,0),at(-w/2,0)],[230,218,191]);
   const bottom=base(0,t),end=at(0,t),sq=(a,b,f)=>{
    const px=mix(bottom[0],end[0],f),py=mix(bottom[1],end[1],f),pz=mix(bottom[2],end[2],f),tilt=phi*f;
    return [px+a*u[0]+b*v[0]*Math.cos(tilt),py+a*u[1]+b*v[1]*Math.cos(tilt),pz+b*Math.sin(tilt)]
   },k=s/2,n=12;
   push([sq(-k,-k,0),sq(k,-k,0),sq(k,k,0),sq(-k,k,0)],[214,194,152]);
   for(let i=0;i<n;i++){
    const lo=i/n,hi=(i+1)/n,verts=[[-k,-k],[k,-k],[k,k],[-k,k]],j=i%4;
    push([sq(...verts[j],lo),sq(...verts[(j+1)%4],lo),sq(...verts[(j+2)%4],hi),sq(...verts[(j+3)%4],hi)],i%2?[230,218,184]:[193,164,110])
   }
   push([sq(-k,-k,1),sq(k,-k,1),sq(k,k,1),sq(-k,k,1)],[232,218,189]);
   hinge=transform(...at(0,0));top=(a,b)=>at((left?-1:1)*a,b);
  }
  const point=(u,v)=>transform(...top(u,v)),tl=point(-w/2,h),tc=point(0,h),tr=point(w/2,h),bl=point(-w/2,0),bc=point(0,0),br=point(w/2,0);
  return {faces:[[tl,tc,bc,bl],[tc,tr,br,bc]],supports,anchor:hinge,ratio,angle:A,plan:p,rise:phi}
 }
 // Common placement-drawing data: all points on the open spread (signed x).
 function marks(l,ratio,r,override=null){
  const p=override||plan(l,ratio,r),s=p.side==='left'?-1:1,shapes=[],add=(kind,pts)=>shapes.push({kind,pts}),xy=(u,v)=>[s*u,v],loop=(a,b,c,d)=>[a,b,c,d];
  let anchor,closed=null;
  if(p.type==='vfold'){
   anchor=[0,p.y];const d=p.w/2*Math.SQRT1_2,t=p.tab*Math.SQRT1_2;
   for(const sign of [-1,1]){
    const lines=[[0,p.y],[sign*d,p.y+d]],a=[sign*t,p.y-t],b=[sign*(d+t),p.y+d-t];
    add('glue',[...lines,b,a]);add('hinge',lines);
   }
   // Closed wing lies on the right in book-space. Bounds only, approximate for clearance map.
   const h=p.h*Math.SQRT1_2;closed=[[0,p.y],[d,p.y+d],[d+h,p.y+d-h],[h,p.y-h]]
  }else if(p.type==='spring'){
   anchor=xy(p.x,p.y);const k=p.spring/2;
   add('glue',loop(xy(p.x-k,p.y-k),xy(p.x+k,p.y-k),xy(p.x+k,p.y+k),xy(p.x-k,p.y+k)));
   closed=loop(xy(p.x-p.w/2,p.y-p.h/2),xy(p.x+p.w/2,p.y-p.h/2),xy(p.x+p.w/2,p.y+p.h/2),xy(p.x-p.w/2,p.y+p.h/2));
  }else if(p.type==='linked'){
   anchor=xy(p.x,p.y);const w=p.w/2,k=p.linkWidth/2,a=xy(p.x,p.y-w),b=xy(p.x,p.y+w),A=xy(p.x-p.tab,p.y-w),B=xy(p.x-p.tab,p.y+w);
   add('glue',[a,b,B,A]);add('hinge',[a,b]);
   const Q=[-s*p.q,p.y],qa=[Q[0],p.y-k],qb=[Q[0],p.y+k];add('glue',[qa,qb,[-s*(p.q+p.linkTab),p.y+k],[-s*(p.q+p.linkTab),p.y-k]]);add('hinge',[qa,qb]);add('link',[Q,anchor]);
   closed=loop(a,b,xy(p.x+p.h,p.y+w),xy(p.x+p.h,p.y-w));
   // Label driver separately on opposite page.
   add('driver',[Q]);
  }else if(p.type==='flap'){
   anchor=xy(p.x,p.y);const at=(a,b)=>xy(p.x+p.u[0]*a+p.v[0]*b,p.y+p.u[1]*a+p.v[1]*b),w=p.w/2,k=p.spring/2;
   add('glue',[at(-w,0),at(w,0),at(w,-p.tab),at(-w,-p.tab)]);
   add('hinge',[at(-w,0),at(w,0)]);
   add('glue',[at(-k,p.distance-k),at(k,p.distance-k),at(k,p.distance+k),at(-k,p.distance+k)]);
   closed=loop(at(-w,0),at(w,0),at(w,p.h),at(-w,p.h));
  }else{anchor=[clamp(l.x+.045,-.94,.94),clamp(rawY(l,ratio),-ratio/2+.04,ratio/2-.04)]}
  if(closed)add('footprint',closed);
  return {plan:p,anchor,shapes,closed}
 }
 // Conservative closed-footprint bounding-box check, not a collision solver.
 function check(rows){
  const boxes=rows.map(row=>{
   if(!row.closed)return null;
   const folded=row.closed.map(([x,y])=>[Math.abs(x),y]);
   const xs=folded.map(p=>p[0]),ys=folded.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
  }),pairs=[];
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(a&&b&&Math.min(a[2],b[2])-Math.max(a[0],b[0])>.02&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>.02)pairs.push([i+1,j+1])}
  return pairs
 }
 Object.assign(P,{mountPlan:plan,mountGeometry:geometry,mountMarks:marks,mountCheck:check,isLocalMount:isLocal,foldAngle:angle,linkedPhi});
})();

/* Overhead fold map and actual-size transfer guides use one set of marks. */
(()=>{
 const P=KS.paper,mp=P.mountPrint,ink='#123944',teal='#087c89',amber='#b48a47';
 const palette=['#006676','#ab5837','#42659b','#78639a','#3b8261','#996b23'];
 function drawMarks(c,rows,toPix,{selected=-1,footprints=true,guide=false}={}){
  const draw=(pts,close)=>{c.beginPath();pts.map(toPix).forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath()};
  rows.forEach((row,i)=>{
   const color=palette[i%palette.length],active=selected===i;
   for(const shape of row.shapes){
    const {kind,pts}=shape;if(kind==='driver'||kind==='footprint'&&!footprints)continue;
    c.save();c.strokeStyle=color;c.fillStyle=color;c.lineWidth=guide?1.3:active?3:1.8;
    c.setLineDash(kind==='hinge'?[7,4]:kind==='link'?[4,7]:kind==='footprint'?[3,6]:[]);
    if(kind==='glue'){draw(pts,true);c.fillStyle=color+(guide?'28':active?'35':'1c');c.fill();c.stroke()}
    else{draw(pts,kind==='footprint');if(kind==='footprint'){c.globalAlpha=.46;c.stroke()}else c.stroke()}
    c.restore()
   }
  });
  // Labels remain above overlapping fold marks; driver anchors have distinct labels.
  rows.forEach((row,i)=>{
   const color=palette[i%palette.length],active=selected===i,k=guide?8:active?16:12;
   const badge=(pt,label)=>{const [x,y]=toPix(pt);c.save();c.fillStyle=color;c.beginPath();c.arc(x,y,k,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='bold '+(guide?10:active?16:13)+'px Arial';c.fillText(label,x,y);c.restore()};
   badge(row.anchor,String(i+1));
   for(const sh of row.shapes)if(sh.kind==='driver')badge(sh.pts[0],(i+1)+'A')
  })
 }
 function mapDraw(c,p,layers,{selected=-1,grid=false,footprints=true,cardW=5.5}={}){
  const W=c.canvas.width,H=c.canvas.height,ratio=p.front.height/p.front.width,scale=Math.min((W-110)/2,(H-84)/ratio),cx=W/2,cy=H/2+8;
  const rows=layers.map(l=>P.mountMarks(l,ratio,l.tex.height/l.tex.width));
  const toPix=([x,y])=>[cx+x*scale,cy-y*scale],fromPix=(px,py)=>[(px-cx)/scale,(cy-py)/scale];
  const x=cx-scale,y=cy-ratio*scale/2,w=2*scale,h=ratio*scale;
  c.clearRect(0,0,W,H);c.fillStyle='#e7efe9';c.fillRect(0,0,W,H);
  c.save();c.shadowColor='#1d3c4930';c.shadowBlur=12;c.shadowOffsetY=5;c.fillStyle='#fffdf5';c.fillRect(x,y,w,h);c.restore();
  if(p.left){c.globalAlpha=.18;c.drawImage(p.left,x,y,scale,h);c.drawImage(p.right,cx,y,scale,h);c.globalAlpha=1}
  if(grid){
   const s=scale*.25/cardW;c.save();c.strokeStyle='#6eaaa249';c.lineWidth=1;
   if(s>3){for(let a=cx;a<x+w;a+=s){c.beginPath();c.moveTo(a,y);c.lineTo(a,y+h);c.stroke()}for(let a=cx-s;a>x;a-=s){c.beginPath();c.moveTo(a,y);c.lineTo(a,y+h);c.stroke()}for(let a=y;a<y+h;a+=s){c.beginPath();c.moveTo(x,a);c.lineTo(x+w,a);c.stroke()}}
   c.restore()
  }
  c.strokeStyle='#a0aba2';c.lineWidth=1.5;c.strokeRect(x,y,w,h);mp.line(c,[cx,y],[cx,y+h],true,'#526d6e',2);
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();drawMarks(c,rows,toPix,{selected,footprints});c.restore();
  c.fillStyle=ink;c.font='bold 15px Arial';c.textAlign='center';c.fillText('LEFT PAGE',cx-scale/2,y-10);c.fillText('RIGHT PAGE',cx+scale/2,y-10);c.textAlign='start';
  return {ratio,rows,toPix,fromPix,pick(px,py){
   let best=Infinity,i=null;
   rows.forEach((r,j)=>{const [ax,ay]=toPix(r.anchor),d=Math.hypot(px-ax,py-ay);if(d<best){best=d;i=j}});
   // A tolerance larger than the marker supports touch. Only hinges/mount markers move.
   return best<38?i:null
  }}
 }
 function transfer(c,rows,ratio,fw,side,x,y){
  const left=side==='left',offset=left?1:0,toPix=([u,v])=>[x+(u+offset)*fw,y+(ratio/2-v)*fw],h=ratio*fw;
  c.save();c.beginPath();c.rect(x,y,fw,h);c.clip();drawMarks(c,rows,toPix,{guide:true,footprints:true});c.restore();
  c.save();c.strokeStyle=ink;c.lineWidth=1.5;c.strokeRect(x,y,fw,h);c.restore();
  const spine=left?x+fw:x;mp.line(c,[spine,y],[spine,y+h],true,teal,2);
  mp.center(c,'SPINE EDGE',spine+(left?-45:45),y+18,12,86);
  mp.center(c,'TOP',x+fw/2,y+18,12,70)
 }
 Object.assign(P,{mountMap:mapDraw,drawMountMarks:drawMarks,mountTransfer:transfer});
})();

/* Printable cuts, scores and original assembly diagrams for page-local mounts. */
(()=>{
 const P=KS.paper,mp=P.mountPrint,shade='#e7eee9',paper='#f5ead2',blue='#c5ded9',ink='#183e48',gold='#b68b45';
 const {line,poly,rect,text,center}=mp;
 function backing(c,x,y,w,h,tab){
  rect(c,x,y,w,h+tab,'#fff');c.save();c.fillStyle=shade;c.fillRect(x+1,y+h+1,w-2,tab-2);c.restore();line(c,[x,y+h],[x+w,y+h],true);
  if(h>20)center(c,'ART BACKING',x+w/2,y+h/2+4,Math.min(13,h*.55),w-6);
  if(tab>17)center(c,'GLUE TO PAGE',x+w/2,y+h+tab/2+4,Math.min(12,tab*.6),w-6)
 }
 function linkTemplate(c,x,y,length,tab,width){
  rect(c,x,y,length+2*tab,width,'#fff');
  c.save();c.fillStyle=shade;c.fillRect(x+1,y+1,tab-2,width-2);c.fillRect(x+tab+length+1,y+1,tab-2,width-2);c.restore();
  line(c,[x+tab,y],[x+tab,y+width],true);line(c,[x+tab+length,y],[x+tab+length,y+width],true);
  if(width>15){center(c,'A',x+tab/2,y+width/2+4,Math.min(12,width*.6),tab-4);center(c,'LINK — NO GLUE',x+tab+length/2,y+width/2+4,Math.min(13,width*.62),length-6);center(c,'B',x+tab+length+tab/2,y+width/2+4,Math.min(12,width*.6),tab-4)}
 }
 function linkedGuide(c,W,H){
  const m=42;
  [
   '1. Cut the numbered art, backing and the two-ended link.',
   '2. Score the backing base hinge and link folds A and B.',
   '3. Glue the artwork to the front of its backing, bottoms aligned.',
   '4. On the selected page, align the local hinge with the transfer guide.',
   '     Glue only the backing tab (toward the spine).',
   '5. Glue link tab A at the opposite-page mark, facing away from spine.',
   '6. Nearly close the card; lay the artwork outward along its page.',
   '     Match B’s hinge to the backing top edge; tape-test, then glue B behind.',
   '7. Allow glue to dry; open slowly. Do not glue the free link or hinges.',
   '8. If the link binds or the card buckles, remove and adjust the mock-up.'
  ].forEach((s,i)=>text(c,s,m,180+i*26,17));
  const col=(W-2*m-24)/2,yy=475,xa=m+col/2,xb=m+col+24+col/2;
  center(c,'Hinge, backing and driver link',xa,yy,18,col);
  backing(c,xa-col*.32,yy+25,col*.64,62,28);
  linkTemplate(c,xa-col*.43,yy+137,col*.63,col*.115,34);
  center(c,'Two score lines on the link',xa,yy+195,15,col);
  center(c,'Open spread (top view)',xb,yy,18,col);
  rect(c,xb-col/2,yy+25,col,166,paper);line(c,[xb,yy+25],[xb,yy+191],true,ink,2);
  const q=xb-46,d=xb+81,y=yy+106;
  rect(c,q-14,y-13,14,26,shade);rect(c,d-16,y-41,16,82,shade);
  line(c,[q,y-13],[q,y+13],true,ink,2);line(c,[d,y-41],[d,y+41],true,ink,2);line(c,[q,y],[d,y],true,gold,3);
  center(c,'A',q-7,y+36,15,30);center(c,'Hinge',d,y+60,15,64);
  center(c,'Both hinge axes parallel to spine',xb,yy+214,14,col);
  // Cross-section of open four bar; book is flat, art upright at its page-local hinge.
  const cx=W/2,by=858,rx=cx+170,qx=cx-74,top=by-125;
  line(c,[cx-282,by],[cx+282,by],false,ink,4);
  poly(c,[[rx-8,by],[rx+8,by],[rx+8,top],[rx-8,top]],blue);
  line(c,[qx,by],[rx,top],false,gold,10);
  rect(c,qx-24,by-3,24,8,shade);rect(c,rx-28,by-3,28,8,shade);
  c.save();c.fillStyle=ink;for(const [x,y] of [[cx,by],[rx,by],[qx,by],[rx,top]]){c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()}c.restore();
  center(c,'Opposite anchor A',qx,by+25,14,155);center(c,'Local hinge',rx,by+25,14,155);
  text(c,'B',rx+14,top+9,15,45);center(c,'The opening leaf drives the paper link.',cx,by+62,16,W-84);
  text(c,'Test with scrap paper first. The paper must fold at the scored hinges, not stretch.',m,H-97,15,W-2*m)
 }
 function flapGuide(c,W,H){
  const m=42;
  [
   '1. Cut the numbered artwork, hinge backing and spring strips.',
   '2. Score the hinge at the backing tab. Glue artwork onto the backing.',
   '     The art should remain uncreased; align its lower edge to the hinge.',
   '3. Use the fold/anchor guide to position and rotate the hinge tab.',
   '     Glue the tab flat on the chosen page, leaving the artwork hinged.',
   '4. Weave strips A + B as shown in the separate paper spring guide.',
   '5. Bond the base of the spring to the marked square on the page.',
   '6. Compress the spring with the flap lying flat. Bond its top end',
   '     to the rear of the backing. Use light, flexible paper for the spring.',
   '7. Let glue dry. Gently close the card; opening releases the flap.'
  ].forEach((s,i)=>text(c,s,m,180+i*26,17));
  const col=(W-2*m-24)/2,ya=475,xa=m+col/2,xb=m+col+24+col/2;
  center(c,'Rotated local crease',xa,ya,18,col);rect(c,xa-col*.43,ya+26,col*.86,190,paper);
  c.save();c.translate(xa,ya+122);c.rotate(-.55);rect(c,-85,-12,170,24,shade);line(c,[-85,-12],[85,-12],true,ink,2);rect(c,-20,-68,40,40,blue);c.setLineDash([5,5]);c.strokeStyle='#69948f';c.strokeRect(-85,-110,170,98);c.restore();
  center(c,'Glue rail and spring square',xa,ya+240,15,col);
  center(c,'Hinged artwork lifts',xb,ya,18,col);
  const by=ya+207;
  line(c,[xb-150,by],[xb+150,by],false,ink,4);
  rect(c,xb-92,by-5,40,10,shade);
  const end=[xb+20,by-143],base=[xb-52,by];
  poly(c,[[base[0]-4,by],[base[0]+4,by],[end[0]+7,end[1]+2],[end[0]-1,end[1]-3]],blue);
  for(let i=0;i<7;i++){const s=i/7,x=xb+20-s*40,y=by-12-s*62;line(c,[x-18,y],[x+18,y-8],false,i%2?gold:'#789b93',6)}
  center(c,'Flexible spring pushes the flap',xb,ya+240,14,col);
  center(c,'Closed card — side view',W/2,ya+300,18,W-84);
  const cx=W/2,sy=ya+341;
  line(c,[cx-200,sy],[cx+200,sy],false,ink,4);line(c,[cx-200,sy-23],[cx+200,sy-23],false,ink,4);
  rect(c,cx-70,sy-14,175,5,blue);rect(c,cx-22,sy-9,38,6,shade);
  center(c,'Artwork and spring flatten into the page.',cx,sy+34,15,W-84);
  text(c,'A spring releases the flap; its strength and final angle depend on the paper.',m,H-97,15,W-2*m)
 }
 Object.assign(P.mountPrint,{backing,linkTemplate,linkedGuide,flapGuide});
})();
