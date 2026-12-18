/* True 3D paper geometry, perspective camera and touch orbit.
   Local WebGL with a Canvas 2D projection fallback; no external library. */
(()=>{
 const P=KS.paper,TAU=2*Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
 const V={
  add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),
  mul:(a,t)=>a.map(x=>x*t),dot:(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  unit(a){return V.mul(a,1/(Math.hypot(...a)||1))}
 };
 const camera=()=>({yaw:-.23,pitch:.52,zoom:1.08});
 const reset=o=>Object.assign(o,camera());
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const blank=canvas(2,2);blank.getContext('2d').fillStyle='#fff';blank.getContext('2d').fillRect(0,0,2,2);
 let gpu=null,attempted=false;
 function engine(){
  if(attempted)return gpu;attempted=true;
  try{
   const cv=canvas(1,1),gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
   if(!gl){console.info('Keepsake 3D: canvas projection');return null;}
   const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
   const pr=gl.createProgram();
   gl.attachShader(pr,compile(gl.VERTEX_SHADER,'attribute vec4 aPos; attribute vec2 aUV; varying vec2 vUV; void main(){gl_Position=aPos;vUV=aUV;}'));
   gl.attachShader(pr,compile(gl.FRAGMENT_SHADER,'precision mediump float; uniform sampler2D uTex; uniform vec3 uTint; varying vec2 vUV; void main(){vec4 p=texture2D(uTex,vUV);if(p.a<0.35)discard;gl_FragColor=vec4(p.rgb*uTint,p.a);}'));
   gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
   const buf=gl.createBuffer(),pos=gl.getAttribLocation(pr,'aPos'),uv=gl.getAttribLocation(pr,'aUV'),tint=gl.getUniformLocation(pr,'uTint'),textures=new Map();
   function texture(src){
    let t=textures.get(src);if(t){textures.delete(src);textures.set(src,t);return t}
    t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    textures.set(src,t);if(textures.size>90){const k=textures.keys().next().value;gl.deleteTexture(textures.get(k));textures.delete(k)}return t
   }
   cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null});
   gpu={draw(c,meshes,proj){
    if(gl.isContextLost())return false;
    const w=c.canvas.width,h=c.canvas.height;
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(pos,4,gl.FLOAT,false,24,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,24,16);
    for(const m of meshes){
      const q=m.pts.map(proj.clip),u=m.uv||[[0,0],[1,0],[1,1],[0,1]],data=[];
      for(const i of [0,1,2,0,2,3])data.push(...q[i],...u[i]);
      gl.bindTexture(gl.TEXTURE_2D,texture(m.tex));gl.uniform3fv(tint,m.tint);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);
    }
    c.drawImage(cv,0,0);return true
   }};
   return gpu
  }catch(e){console.warn('Keepsake 3D: using canvas projection',e);return null}
 }
 // Canvas fallback subdivides each perspective surface into textured triangles.
 function fallback(c,meshes,proj){
  const tris=[],n=7;
  const bilerp=(p,s,t)=>V.add(V.mul(V.add(V.mul(p[0],1-s),V.mul(p[1],s)),1-t),V.mul(V.add(V.mul(p[3],1-s),V.mul(p[2],s)),t));
  for(const m of meshes){
   const uv=m.uv||[[0,0],[1,0],[1,1],[0,1]];
   const u=(s,t)=>bilerp(uv,s,t).map((v,i)=>v*(i?m.tex.height:m.tex.width));
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=x/n,b=y/n,d=(x+1)/n,e=(y+1)/n,coords=[[a,b],[d,b],[d,e],[a,e]];
    const q=coords.map(([s,t])=>proj.screen(bilerp(m.pts,s,t))),s=coords.map(([s,t])=>u(s,t));
    for(const ii of [[0,1,2],[0,2,3]])tris.push({q:ii.map(i=>q[i]),s:ii.map(i=>s[i]),z:ii.reduce((a,i)=>a+q[i][2],0)/3,m})
   }
  }
  tris.sort((a,b)=>b.z-a.z);
  for(const {q,s,m} of tris){
   const [a,b,d]=s,[A,B,D]=q,ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],det=ux*vy-uy*vx;
   if(Math.abs(det)<.0001)continue;
   const x1=B[0]-A[0],x2=D[0]-A[0],y1=B[1]-A[1],y2=D[1]-A[1],aa=(x1*vy-x2*uy)/det,cc=(x2*ux-x1*vx)/det,bb=(y1*vy-y2*uy)/det,dd=(y2*ux-y1*vx)/det;
   c.save();c.beginPath();const center=[(A[0]+B[0]+D[0])/3,(A[1]+B[1]+D[1])/3];
   q.forEach((p,i)=>{const k=.45/(Math.hypot(p[0]-center[0],p[1]-center[1])||1),pt=[p[0]+(p[0]-center[0])*k,p[1]+(p[1]-center[1])*k];i?c.lineTo(...pt):c.moveTo(...pt)});c.closePath();c.clip();
   if(m.tex===blank){c.fillStyle='rgb('+m.tint.map(v=>Math.round(v*255)).join(',')+')';c.fill()}
   else {c.transform(aa,bb,cc,dd,A[0]-aa*a[0]-cc*a[1],A[1]-bb*a[0]-dd*a[1]);c.filter='brightness('+m.tint[0]+')';c.drawImage(m.tex,0,0)}
   c.restore()
  }
 }
 function frame(c,p,id,t,cam=camera(),back=false){
   const W=c.canvas.width,H=c.canvas.height,ratio=p.front.height/p.front.width;
   const folded=!!p.left&&!back,q=clamp(t/1.42,0,1),e=q*q*(3-2*q);
   const strength=clamp((e-.14)/.83,0,1),rise=strength*strength*(3-2*strength);
   const angle=folded?e*(Math.PI-.035):0,co=Math.cos(angle),si=Math.sin(angle);
   const yaw=folded?mix(0,cam.yaw,e):cam.yaw, pitch=folded?mix(1.48,cam.pitch,e):clamp(cam.pitch+.45,.16,1.54);
   const target=folded?[mix(.5,.04,e),0,mix(0,.31,e)]:[.5,0,0];
   const distance=(folded?mix(2.1,3.15,e):2.2)/cam.zoom;
   const eye=V.add(target,[Math.sin(yaw)*Math.cos(pitch)*distance,-Math.cos(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance]);
   const f=V.unit(V.sub(target,eye)),right=V.unit(V.cross(f,[0,0,1])),up=V.cross(right,f);
   const scale=Math.min(W,H)*1.18,near=.06,far=30,proj={
     clip(v){const a=V.sub(v,eye),d=V.dot(a,f);return [V.dot(a,right)*scale*2/W,V.dot(a,up)*scale*2/H,(far+near)/(far-near)*d-2*far*near/(far-near),d]},
     screen(v){const a=this.clip(v),d=Math.max(.03,a[3]);return [(a[0]/d+1)*W/2,(1-a[1]/d)*H/2,d]}
   };
   const meshes=[],yTop=ratio/2,yBottom=-ratio/2;
   const rgb=(r,g,b)=>[r/255,g/255,b/255],paper=rgb(228,213,184);
   const quad=(pts,tex=blank,tint=[1,1,1],uv)=>meshes.push({pts,tex,tint,uv});
   const rect=(x0,x1,y0,y1,z)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
   const edge=(a,b,z=.012)=>quad([a,b,V.add(b,[0,0,-z]),V.add(a,[0,0,-z])],blank,paper);
   const page=rect(0,1,yTop,yBottom,0);
   const rightPaper=back?(p.back||p.front):(folded?p.right:p.front);
   for(let i=0;i<4;i++)edge(page[i],page[(i+1)%4]);
   quad(page,rightPaper);
   if(folded){
     // The hinged cover has two distinct printed sides and a paper-thickness rim.
     const normal=[-si,0,co],cover=(x,y,z)=>[co*x+normal[0]*z,y,si*x+normal[2]*z+.018];
     const outside=[cover(0,yTop,.008),cover(1,yTop,.008),cover(1,yBottom,.008),cover(0,yBottom,.008)];
     const inside=[cover(1,yTop,-.008),cover(0,yTop,-.008),cover(0,yBottom,-.008),cover(1,yBottom,-.008)];
     for(let j=0;j<4;j++){const k=(j+1)%4;quad([outside[j],outside[k],inside[[1,0,3,2][k]],inside[[1,0,3,2][j]]],blank,paper)}
     // Depth testing resolves occlusion; avoid painting the reverse face through a closed cover.
     const facing=V.dot(normal,V.sub(eye,outside[0]));
     if(facing>=0)quad(outside,p.front,[.99,.99,.99]);else quad(inside,p.left,[.96,.97,.96]);
     quad(rect(-.007,.007,yTop,yBottom,.009),blank,rgb(179,161,125));
     if(e>.12){
      const sprites=p.paperTextures||[];
      for(let i=0;i<sprites.length;i++){
       const l=sprites[i],img=l.tex,r=img.height/img.width,ww=l.size*.83,hh=ww*r;
       const x=l.x+.045,y=(.5-l.y)*ratio*.75-.035-(l.depth-.18)*.23;
       const lifting=clamp(rise*1.1-i*.025,0,1),phi=lifting*Math.PI/2;
       const base=.035+l.depth*.11*lifting,high=hh*Math.sin(phi),lean=hh*Math.cos(phi)*.8;
       const fold=l.piece==='photo'||l.piece==='drawn'?0:.038*lifting;
       const a=[x-ww/2,y+lean,base+high],b=[x,y+lean+fold,base+high],d=[x+ww/2,y+lean,base+high];
       const A=[x-ww/2,y,base],B=[x,y+fold,base],D=[x+ww/2,y,base];
       const tabw=Math.min(.14,ww*.27),mount=Math.max(.07,l.depth*.42),tabz=base+.065*lifting;
       quad([[x-tabw/2,y,tabz],[x+tabw/2,y,tabz],[x+tabw/2,y+mount,0.008],[x-tabw/2,y+mount,0.008]],blank,rgb(226,212,182));
       quad([[x-tabw/2,y+fold,.009],[x+tabw/2,y+fold,.009],[x+tabw/2,y+mount,.009],[x-tabw/2,y+mount,.009]],blank,rgb(238,225,200));
       quad([a,b,B,A],img,[1,1,1],[[0,0],[.5,0],[.5,1],[0,1]]);
       quad([b,d,D,B],img,[.91,.93,.92],[[.5,0],[1,0],[1,1],[.5,1]]);
      }
     }
   }else if(p.back){
     quad(rect(0,1,yTop,yBottom,-.014).map(v=>v),p.back,[.93,.93,.93],[[1,0],[0,0],[0,1],[1,1]])
   }
   c.clearRect(0,0,W,H);
   // Soft cast shadow under the whole card, follows the camera.
   const sh=[[-(folded?Math.max(0,-co):0),yTop,-.024],[1,yTop,-.024],[1,yBottom,-.024],[-(folded?Math.max(0,-co):0),yBottom,-.024]].map(proj.screen.bind(proj));
   c.save();c.shadowColor='#263d3c55';c.shadowBlur=Math.min(W,H)*.035;c.shadowOffsetY=Math.min(W,H)*.025;
   c.fillStyle='#354c3925';c.beginPath();sh.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.closePath();c.fill();c.restore();
   let rendered=false;try{rendered=!!engine()?.draw(c,meshes,proj)}catch(err){console.warn('Keepsake 3D: switched to canvas projection',err);gpu=null}
   if(!rendered)fallback(c,meshes,proj)
 }
 // One reusable orbit controller for the recipient viewer and designer preview.
 function orbit(el,cam,onChange,{active=()=>true,tap=()=>{}}={}){
  const pointers=new Map();let moved=false,initial=null;
  const distance=()=>{const [a,b]=pointers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
  const redraw=()=>onChange();
  el.style.touchAction='none';el.tabIndex=0;
  el.setAttribute('aria-label','Interactive 3D card. Drag to rotate, pinch or use plus and minus to zoom, arrow keys to turn, Home to reset.');
  el.addEventListener('pointerdown',ev=>{
   if(!active())return;if(ev.pointerType==='mouse'&&ev.button!==0)return;
   if(!pointers.size){moved=false;initial={x:ev.clientX,y:ev.clientY}}
   pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});if(pointers.size>1)moved=true;
   el.setPointerCapture(ev.pointerId);el.classList.add('orbit-dragging');ev.preventDefault()
  });
  el.addEventListener('pointermove',ev=>{
   if(!pointers.has(ev.pointerId))return;
   const prev=pointers.get(ev.pointerId),old=distance();pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
   if(!moved&&Math.hypot(ev.clientX-initial.x,ev.clientY-initial.y)<5)return;
   moved=true;
   if(pointers.size>1){const now=distance();if(old>4&&now>4)cam.zoom=clamp(cam.zoom*now/old,.65,1.75)}
   else {const k=4.7/Math.max(220,el.getBoundingClientRect().width);cam.yaw=(cam.yaw-(ev.clientX-prev.x)*k)%TAU;cam.pitch=clamp(cam.pitch+(ev.clientY-prev.y)*k,.12,1.49)}
   redraw();ev.preventDefault()
  });
  const end=ev=>{if(!pointers.has(ev.pointerId))return;pointers.delete(ev.pointerId);if(!pointers.size){el.classList.remove('orbit-dragging');if(!moved&&ev.type==='pointerup')tap()}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
  el.addEventListener('wheel',ev=>{if(!active())return;ev.preventDefault();cam.zoom=clamp(cam.zoom*Math.exp(-ev.deltaY*.0014),.65,1.75);redraw()},{passive:false});
  const change=(key)=>{
    switch(key){case 'ArrowLeft':cam.yaw+=.24;break;case 'ArrowRight':cam.yaw-=.24;break;case 'ArrowUp':cam.pitch=clamp(cam.pitch+.16,.12,1.49);break;case 'ArrowDown':cam.pitch=clamp(cam.pitch-.16,.12,1.49);break;case '+':case '=':cam.zoom=clamp(cam.zoom*1.16,.65,1.75);break;case '-':cam.zoom=clamp(cam.zoom/1.16,.65,1.75);break;case 'Home':reset(cam);break;default:return false}
    redraw();return true
  };
  el.addEventListener('keydown',ev=>{if(active()&&change(ev.key))ev.preventDefault()});
  return change
 }
 P.camera=camera;P.resetCamera=reset;P.orbit=orbit;P.frame3D=frame;
})();
