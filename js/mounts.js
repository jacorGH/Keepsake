/* Fold planning for the original mount, a symmetric two-tab V-fold, and a woven
   paper spring. All dimensions are relative to a single card leaf's width. */
(()=>{
 const P=KS.paper,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),a=Math.SQRT1_2,b=a;
 const mounts={
  strip:{label:'Original strip',short:'Strip',description:'Flexible placement with the original four-panel strip.'},
  vfold:{label:'Edge-anchored V-fold',short:'V-fold',description:'Two wide glue tabs, one per page. The artwork folds at its center and rises as the card opens. Slides along the spine; depth controls tab width.'},
  spring:{label:'Paper spring',short:'Spring',description:'Two interwoven paper strips lift a light, uncreased cutout from one page. The spring compresses when closed; depth controls spring width.'}
 };
 const mountType=l=>Object.hasOwn(mounts,l.mount)?l.mount:'strip';
 // V-fold: the two hinge rays are at 45° to the spine. The perpendicular
 // center crease is the normalized cross product of the rays, including
 // its finite closed-angle limit. Wing lengths never stretch.
 function plan(l,ratio,r,limit=Infinity){
  const type=mountType(l),ww=l.size*.83;
  if(type==='vfold'){
   const w=Math.min(ww,.94,.93/(a*.5+b*r),(ratio-.12)/(b*.5+a*r),limit),h=w*r;
   const tab=Math.min(.13,l.depth*.42,w*.24),rail=Math.min(h*.40,.13,Math.max(.035,h*.22));
   const lo=-ratio/2+Math.max(h*a,tab*a)+.035,hi=ratio/2-w*b/2-.035;
   const y=clamp((.5-l.y)*ratio*.75,lo,hi);
   return {type,w,h,tab,rail,y,x:0}
  }
  if(type==='spring'){
   const w=Math.min(ww,.90,(ratio-.09)/r,limit),h=w*r;
   const spring=Math.min(.145,l.depth*.42,w*.30,h*.30),length=spring*7;
   const x=clamp(Math.abs(l.x+.045),w/2+.035,1-w/2-.035),y=clamp((.5-l.y)*ratio*.75,-ratio/2+h/2+.035,ratio/2-h/2-.035);
   return {type,w,h,spring,length,x,y,side:l.x<-.045?'left':'right'}
  }
  return {type,w:ww,h:ww*r}
 }
 const add=(u,v)=>u.map((x,i)=>x+v[i]),mul=(u,k)=>u.map(x=>x*k),unit=u=>mul(u,1/(Math.hypot(...u)||1));
 function geometry(l,ratio,e,seconds=6){
  const opt=plan(l,ratio,l.tex.height/l.tex.width),type=opt.type;
  if(type==='strip')return null;
  const A=e*Math.PI,co=Math.cos(A),si=Math.sin(A),supports=[];
  const push=(pts,color)=>supports.push({pts,color});
  if(type==='vfold'){
   const {w,h,tab,rail,y}=opt,O=[0,y,.006],r=[a,b,0],left=[a*co,b,a*si],v=unit([b*Math.cos(A/2),-a*Math.cos(A/2),b*Math.sin(A/2)]);
   const R=add(O,mul(r,w/2)),L=add(O,mul(left,w/2)),top=p=>add(p,mul(v,h)),up=p=>add(p,mul(v,rail));
   // Full-width lower backing strip has a living center hinge. Glue tabs
   // remain coplanar with the respective card leaves throughout opening.
   const nR=[b,-a,0],nL=[b*co,-a,b*si];
   push([O,R,add(R,mul(nR,tab)),add(O,mul(nR,tab))],[229,215,181]);
   push([L,O,add(O,mul(nL,tab)),add(L,mul(nL,tab))],[218,201,164]);
   push([up(L),up(O),O,L],[220,205,173]);push([up(O),up(R),R,O],[231,219,192]);
   return {faces:[[top(L),top(O),O,L],[top(O),top(R),R,O]],supports,anchor:O,ratio,angle:A,plan:opt}
  }
  const {w,h,spring:s,x,y,side}=opt,isLeft=side==='left';
  const gap=A<Math.PI/2?Math.max(0,Math.tan(A)*(x-w/2)*.78):Infinity;
  // A spring releases when freed, rather than requiring two-page linkage.
  // Brief damped wobble on replay; a fixed-angle inspection is static.
  const bounce=seconds<2.8&&seconds>1.1?1+.13*Math.exp(-3*(seconds-1.1))*Math.sin((seconds-1.1)*18):1;
  const z=Math.min(s*2.15*Math.sin(A/2)*bounce,gap);
  const pt=(u,v,k)=>isLeft?[u*co+k*si,v,u*si-k*co+.009]:[u,v,k+.005];
  const q=(u,v,k)=>pt(x+u,y+v,k);
  const square=k=>[q(-s/2,-s/2,k),q(s/2,-s/2,k),q(s/2,s/2,k),q(-s/2,s/2,k)];
  push(square(0),[223,204,165]);
  // Alternating hinged bands suggest the square woven accordion.
  const n=12;
  for(let i=0;i<n;i++){
   const lo=i*z/n,hi=(i+1)*z/n,dir=i%4;
   if(dir===0)push([q(-s/2,-s/2,lo),q(-s/2,s/2,lo),q(s/2,s/2,hi),q(s/2,-s/2,hi)],[202,174,116]);
   if(dir===1)push([q(-s/2,s/2,lo),q(s/2,s/2,lo),q(s/2,-s/2,hi),q(-s/2,-s/2,hi)],[231,216,180]);
   if(dir===2)push([q(s/2,s/2,lo),q(s/2,-s/2,lo),q(-s/2,-s/2,hi),q(-s/2,s/2,hi)],[202,174,116]);
   if(dir===3)push([q(s/2,-s/2,lo),q(-s/2,-s/2,lo),q(-s/2,s/2,hi),q(s/2,s/2,hi)],[231,216,180])
  }
  push(square(z),[237,224,198]);
  // Read upright on either page when fully open.
  const u=(u,v)=>q((isLeft?-1:1)*u,v,z+.002),tl=u(-w/2,h/2),tc=u(0,h/2),tr=u(w/2,h/2),bl=u(-w/2,-h/2),bc=u(0,-h/2),br=u(w/2,-h/2);
  return {faces:[[tl,tc,bc,bl],[tc,tr,br,bc]],supports,anchor:q(0,0,z),ratio,angle:A,plan:opt}
 }
 Object.assign(P,{mounts,mountType,mountPlan:plan,mountGeometry:geometry});
})();

/* Original vector-style illustrations and actual-size printable support patterns. */
(()=>{
 const P=KS.paper,ink='#183e48',amber='#b68b45',shade='#e7eee9',blue='#91c5c6';
 const text=(c,s,x,y,size=17,max)=>{c.save();c.fillStyle=ink;c.font=size+'px Arial';c.fillText(s,x,y,max??Math.max(20,c.canvas.width/2-x-36));c.restore()};
 const center=(c,s,x,y,size=15,max=200)=>{c.save();c.textAlign='center';text(c,s,x,y,size,max);c.restore()};
 function line(c,a,b,dash=false,color=ink,width=1.5){
  c.save();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash?[5,4]:[]);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.restore()
 }
 function poly(c,pts,fill=null,stroke=ink,width=1.5){
  c.save();c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}c.restore()
 }
 function arrow(c,a,b){line(c,a,b,false,amber,3);const t=Math.atan2(b[1]-a[1],b[0]-a[0]);poly(c,[b,[b[0]-12*Math.cos(t-.5),b[1]-12*Math.sin(t-.5)],[b[0]-12*Math.cos(t+.5),b[1]-12*Math.sin(t+.5)]],amber,amber)}
 function rect(c,x,y,w,h,fill='#fff'){poly(c,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill)}
 function vTemplate(c,x,y,w,rail,tab){
  const mid=x+w/2,j=Math.min(w*.07,tab*.42),base=y+rail,bot=base+tab;
  poly(c,[[x,y],[x+w,y],[x+w,base],[x+w-j,bot],[mid+j,bot],[mid,base],[mid-j,bot],[x+j,bot],[x,base]],'#fff');
  poly(c,[[x,base],[x+j,bot],[mid-j,bot],[mid,base]],shade,null);
  poly(c,[[mid,base],[mid+j,bot],[x+w-j,bot],[x+w,base]],shade,null);
  line(c,[mid,y],[mid,base],true,ink);line(c,[x,base],[x+w,base],true,ink);
  if(rail>18){center(c,'ART A',x+w/4,y+rail/2+5,Math.min(13,rail*.65),w/2-6);center(c,'ART B',x+w*3/4,y+rail/2+5,Math.min(13,rail*.65),w/2-6)}
  if(tab>15){center(c,'GLUE A',x+w/4,base+tab/2+4,Math.min(12,tab*.65),w/2-6);center(c,'GLUE B',x+w*3/4,base+tab/2+4,Math.min(12,tab*.65),w/2-6)}
 }
 function springTemplate(c,x,y,s){
  const length=7*s;
  for(let k=0;k<2;k++){
   const Y=y+k*(s+14);rect(c,x,Y,length,s,'#fff');
   for(let i=0;i<7;i++){
    if(i===0||i===6){c.save();c.fillStyle=shade;c.fillRect(x+i*s+1,Y+1,s-2,s-2);c.restore()}
    if(i>0)line(c,[x+i*s,Y],[x+i*s,Y+s],true);
   }
   center(c,k?'B':'A',x+s/2,Y+s/2+4,Math.min(13,s*.6),s-2);
   if(s>25)center(c,'GLUE',x+6.5*s,Y+s/2+4,Math.min(11,s*.46),s-3)
  }
 }
 function vGuide(c,W,H){
  const m=42;
  [
   '1. Cut out the artwork and its matching two-wing backing.',
   '2. Score the artwork at its center from the back; fold it gently.',
   '3. Score the backing on its center and both tab hinges. Fold tabs out.',
   '4. Glue the lower back of each artwork half onto its ART wing.',
   '     Keep the center crease and both base hinges free of glue.',
   '5. Mark the indicated distance from the top on the card spine.',
   '6. With the card open flat, align the two tab hinges to mirrored',
   '     45° lines toward the top. Glue A to the left page.',
   '7. Apply glue to B, fold the card shut gently, and press until set.',
   '8. Open slowly. Trim or reposition any piece that catches.'
  ].forEach((s,i)=>text(c,s,m,180+i*26,17));
  const col=(W-2*m-24)/2,Y=463;
  center(c,'Backing + artwork',m+col/2,Y,18,col);center(c,'Glue to both pages',m+col+24+col/2,Y,18,col);
  const x=m+col*.13,y=Y+25,w=col*.74,rail=60,tab=34;
  vTemplate(c,x,y,w,rail,tab);line(c,[x+w/2,y-14],[x+w/2,y],true);text(c,'Center fold',x+8,y+rail+tab+27,14,col);
  const px=m+col+24,py=Y+30,pw=col,ph=164,cx=px+pw/2,cy=py+ph*.72;
  rect(c,px,py,pw,ph,'#faf7ec');line(c,[cx,py],[cx,py+ph],true,ink,2);
  const d=62,t=22;poly(c,[[cx,cy],[cx-d,cy-d],[cx-d-t,cy-d+t],[cx-t,cy+t]],shade);
  poly(c,[[cx,cy],[cx+d,cy-d],[cx+d+t,cy-d+t],[cx+t,cy+t]],shade);
  line(c,[cx,cy],[cx-d,cy-d],false,amber,3);line(c,[cx,cy],[cx+d,cy-d],false,amber,3);
  center(c,'A',cx-d-7,cy-d+23,16,30);center(c,'B',cx+d+7,cy-d+23,16,30);center(c,'45°',cx-29,cy-12,13,38);center(c,'45°',cx+29,cy-12,13,38);
  center(c,'Spine point',cx,py+ph+23,15,col);
  // Oblique open-card diagram with the two wings lifted.
  const ox=W*.5,oy=867;
  poly(c,[[ox,oy],[ox-200,oy-53],[ox-141,oy-106],[ox,oy-54]],'#f9f3e5');
  poly(c,[[ox,oy],[ox+200,oy-53],[ox+141,oy-106],[ox,oy-54]],'#fbf5e7');
  poly(c,[[ox,oy-35],[ox-79,oy-61],[ox-92,oy-52],[ox-9,oy-26]],shade);
  poly(c,[[ox,oy-35],[ox+79,oy-61],[ox+92,oy-52],[ox+9,oy-26]],shade);
  poly(c,[[ox-79,oy-61],[ox,oy-35],[ox,oy-149],[ox-79,oy-174]],'#d0ded3');
  poly(c,[[ox,oy-35],[ox+79,oy-61],[ox+79,oy-174],[ox,oy-149]],'#b2ccc6');
  line(c,[ox,oy-35],[ox,oy-149],true,ink,2);
  center(c,'The free center crease rises as the pages open.',ox,oy+27,16,W-85);
  text(c,'Keep the hinges intact; trim only unused upper backing corners if needed.',m,H-97,15,W-2*m);
 }
 function springGuide(c,W,H){
  const m=42;
  [
   'Use ordinary lightweight paper for the spring strips, not thick cardstock.',
   '1. Cut the equal strips A and B for your numbered artwork.',
   '2. Cross the first end squares at 90° and glue that overlap.',
   '3. Fold the strip underneath over the other; alternate A and B.',
   '     Continue one square at a time, keeping the folds aligned.',
   '4. When the strips end, secure the last overlap with a dab of glue.',
   '5. Glue the bottom square to the marked page position and the',
   '     opposite end to the back of a small, lightweight cutout.',
   '6. Press the spring flat and close the card gently. Release slowly.',
   '     Do not glue between the woven folds.'
  ].forEach((s,i)=>text(c,s,m,180+i*26,17));
  const col=(W-2*m-24)/2,y=467,X=m+col*.5,X2=m+col+24+col*.5;
  center(c,'A. Cross and glue',X,y,18,col);center(c,'B. Alternate folds',X2,y,18,col);
  const s=26,k=5,sy=y+21;
  rect(c,X-70,sy,s*k,s,'#ded0a9');rect(c,X-70,sy,s,s*k,blue);rect(c,X-70,sy,s,s,shade);
  center(c,'A',X+35,sy+18,14,24);center(c,'B',X-57,sy+101,14,24);
  for(let i=1;i<k;i++){line(c,[X-70+i*s,sy],[X-70+i*s,sy+s],true);line(c,[X-70,sy+i*s],[X-70+s,sy+i*s],true)}
  rect(c,X2-60,sy+15,135,s,'#ded0a9');rect(c,X2-60,sy+15,s,105,blue);
  rect(c,X2-60,sy+15,s,s,shade);arrow(c,[X2-19,sy+85],[X2-19,sy+21]);arrow(c,[X2+42,sy+5],[X2-28,sy+5]);
  center(c,'Fold one square at a time',X2,sy+140,14,col);
  const yy=695;
  center(c,'C. Secure the stack',X,yy,18,col);center(c,'D. Attach both ends',X2,yy,18,col);
  for(let i=0;i<6;i++)rect(c,X-32,yy+64-i*5,64,25,i%2?'#ded0a9':blue);
  center(c,'Compressed',X,yy+115,14,col);
  rect(c,X2-80,yy+112,160,18,'#f5ead2');
  for(let i=0;i<6;i++){
   const z=yy+106-i*12;
   poly(c,[[X2-24,z],[X2+25,z-8],[X2+25,z-14],[X2-24,z-6]],i%2?'#ded0a9':blue)
  }
  rect(c,X2-28,yy+38,56,10,shade);poly(c,[[X2-60,yy+35],[X2+35,yy+18],[X2+65,yy+33],[X2-30,yy+49]],'#c9ded8');
  center(c,'Artwork on top · base glued below',X2,yy+152,14,col);
  text(c,'Trace or reprint the strips on thin paper if the artwork is on cardstock.',m,H-120,15,W-2*m);
  text(c,'Spring strength varies with paper, fold sharpness and artwork weight.',m,H-97,15,W-2*m);
 }
 function legacyGuide(c,W,H){
  const m=42;
  ['1. Cut the original strip and score its three dashed lines.',
   '2. Fold the four faces into a small reverse-fold support.',
   '3. Glue A to the left page and B to the right, starting at the spine.',
   '4. Bond the artwork to the ART face. Leave the FREE face unglued.',
   '5. Close gently and let the glue dry. Test-fasten before final gluing.'].forEach((s,i)=>text(c,s,m,184+i*30,18));
  const x=W/2-220,y=400;
  for(let i=0;i<4;i++){rect(c,x+i*110,y,110,77,i===0||i===3?shade:'#fff');center(c,['GLUE A','ART','FREE','GLUE B'][i],x+i*110+55,y+44,16,104)}
  for(let i=1;i<4;i++)line(c,[x+i*110,y],[x+i*110,y+77],true,ink,2);
  center(c,'Keep folds free of glue',W/2,y+120,19,W-85)
 }
 Object.assign(P,{mountPrint:{vTemplate,springTemplate,vGuide,springGuide,legacyGuide,line,text,poly,rect,center}});
})();
