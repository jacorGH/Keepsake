/* Local, non-destructive crop editor for card photos, pop-up photos and sheets. */
(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const el=(tag,attrs={},...children)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k==='value')n.value=v;else if(v!=null)n.setAttribute(k,v)}for(const item of children.flat())if(item!=null)n.append(item.nodeType?item:document.createTextNode(item));return n};
 const btn=(label,fn,cls='')=>el('button',{class:'btn '+cls,type:'button',onclick:fn},label);
 const ratios=[['free','Free crop'],['original','Original ratio'],['1','Square (1:1)'],['0.8','Portrait (4:5)'],['1.5','Landscape (3:2)'],['1.3333333333','Photo (4:3)'],['1.7777777778','Wide (16:9)'],['0.5625','Story (9:16)']];
 function output(src,r){
   const x=clamp(Math.round(r.x),0,src.width-1),y=clamp(Math.round(r.y),0,src.height-1),w=clamp(Math.round(r.w),1,src.width-x),h=clamp(Math.round(r.h),1,src.height-y);
   const cv=make(w,h);cv.getContext('2d').drawImage(src,x,y,w,h,0,0,w,h);return cv
 }
 async function edit({id=null,source=null,openModal,close,onApply,toast,title='Crop photo'}){
   const cv=make(1,1);cv.className='crop-canvas';cv.setAttribute('aria-label','Crop photo preview. Drag inside to move, drag a corner to resize.');
   const ctx=cv.getContext('2d'),status=el('p',{class:'hint','aria-live':'polite'},'Loading photo…'),aspect=el('select',{'aria-label':'Crop aspect ratio'},ratios.map(([v,l])=>el('option',{value:v},l))),apply=btn('Use crop',save,'primary wide');
   const sizeLabel=el('p',{class:'crop-size','aria-live':'polite'});
   let original=null,src=null,r=null,rotation=0,drag=null,busy=false;
   const slider=(key,name)=>{
     const input=el('input',{type:'range',min:0,max:1000,step:1,value:0,'aria-label':name});
     input.oninput=()=>{
       if(!src||busy)return;const n=Number(input.value)/1000;
       if(key==='x')r.x=n*(src.width-r.w);else if(key==='y')r.y=n*(src.height-r.h);
       else if(key==='w'||key==='h'){
        const a=ratio(),cx=r.x+r.w/2,cy=r.y+r.h/2;
        if(key==='w'){r.w=Math.min(src.width,Math.max(minW(),n*src.width));if(a)r.h=r.w/a}
        else {r.h=Math.min(src.height,Math.max(minH(),n*src.height));if(a)r.w=r.h*a}
        if(a){const f=Math.min(1,src.width/r.w,src.height/r.h);r.w*=f;r.h*=f}
        r.x=cx-r.w/2;r.y=cy-r.h/2;constrain()
       }
       paint();
     };
     return [input,el('label',{class:'layer-range'},name,input)]
   };
   const [sx,xfield]=slider('x','Horizontal position'),[sy,yfield]=slider('y','Vertical position'),[sw,wfield]=slider('w','Crop width'),[sh,hfield]=slider('h','Crop height');
   const ratio=()=>aspect.value==='free'?null:aspect.value==='original'?src.width/src.height:Number(aspect.value);
   const minW=()=>Math.min(src.width,Math.max(1,src.width*.035)),minH=()=>Math.min(src.height,Math.max(1,src.height*.035));
   function constrain(){
     r.w=clamp(r.w,Math.min(1,src.width),src.width);r.h=clamp(r.h,Math.min(1,src.height),src.height);
     r.x=clamp(r.x,0,src.width-r.w);r.y=clamp(r.y,0,src.height-r.h)
   }
   function resetRect(){r={x:0,y:0,w:src.width,h:src.height};fitRatio()}
   function fitRatio(){
     if(!src)return;const a=ratio();if(a){const cx=r.x+r.w/2,cy=r.y+r.h/2;let w=Math.min(r.w,r.h*a),h=w/a;r={x:cx-w/2,y:cy-h/2,w,h};constrain()}paint()
   }
   aspect.onchange=fitRatio;
   function rotate(dir){
     if(!original||busy)return;rotation=(rotation+dir+4)%4;
     const w=original.width,h=original.height;src=make(rotation%2?h:w,rotation%2?w:h);
     const c=src.getContext('2d');c.translate(src.width/2,src.height/2);c.rotate(rotation*Math.PI/2);c.drawImage(original,-w/2,-h/2);resetRect()
   }
   function paint(){
     if(!src)return;const k=Math.min(1,840/Math.max(src.width,src.height));
     const w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
     cv.style.aspectRatio=w+'/'+h;cv.style.width='min(100%, '+Math.round(340*w/h)+'px)';cv.style.maxHeight='340px';
     const kx=w/src.width,ky=h/src.height,x=r.x*kx,y=r.y*ky,W=r.w*kx,H=r.h*ky;
     ctx.clearRect(0,0,w,h);ctx.drawImage(src,0,0,w,h);ctx.fillStyle='rgba(12,24,29,.58)';
     ctx.fillRect(0,0,w,y);ctx.fillRect(0,y,x,H);ctx.fillRect(x+W,y,w-x-W,H);ctx.fillRect(0,y+H,w,h-y-H);
     const bounds=cv.getBoundingClientRect(),unit=w/Math.max(1,bounds.width);
     ctx.strokeStyle='#fff';ctx.lineWidth=1.3*unit;ctx.strokeRect(x,y,W,H);ctx.globalAlpha=.65;
     ctx.beginPath();for(const a of [1/3,2/3]){ctx.moveTo(x+W*a,y);ctx.lineTo(x+W*a,y+H);ctx.moveTo(x,y+H*a);ctx.lineTo(x+W,y+H*a)}ctx.stroke();ctx.globalAlpha=1;
     const d=Math.min(15*unit,W/3,H/3);ctx.strokeStyle='#fff';ctx.lineWidth=3*unit;ctx.lineCap='square';
     for(const [cx,cy,dx,dy] of [[x,y,1,1],[x+W,y,-1,1],[x+W,y+H,-1,-1],[x,y+H,1,-1]]){ctx.beginPath();ctx.moveTo(cx+dx*d,cy);ctx.lineTo(cx,cy);ctx.lineTo(cx,cy+dy*d);ctx.stroke()}
     const px=Math.round(r.w),py=Math.round(r.h);sizeLabel.textContent=px+' × '+py+' px';
     sx.value=src.width-r.w>.1?Math.round(r.x/(src.width-r.w)*1000):0;sy.value=src.height-r.h>.1?Math.round(r.y/(src.height-r.h)*1000):0;sw.value=Math.round(r.w/src.width*1000);sh.value=Math.round(r.h/src.height*1000);
     sx.disabled=src.width-r.w<.1;sy.disabled=src.height-r.h<.1
   }
   const point=e=>{const b=cv.getBoundingClientRect();return [(e.clientX-b.left)*src.width/b.width,(e.clientY-b.top)*src.height/b.height]};
   cv.onpointerdown=e=>{
     if(!src||busy||drag||e.pointerType==='mouse'&&e.button!==0)return;
     const [x,y]=point(e),b=cv.getBoundingClientRect(),tx=24*src.width/b.width,ty=24*src.height/b.height;
     let corner=null,best=Infinity;
     for(const [ix,iy] of [[0,0],[1,0],[0,1],[1,1]]){
       const dx=(x-r.x-ix*r.w)/tx,dy=(y-r.y-iy*r.h)/ty,d=Math.hypot(dx,dy);if(d<1.3&&d<best){corner=[ix,iy];best=d}
     }
     if(!corner&&(x<r.x||x>r.x+r.w||y<r.y||y>r.y+r.h))return;
     drag={id:e.pointerId,x,y,r:{...r},corner};cv.setPointerCapture(e.pointerId);e.preventDefault()
   };
   cv.onpointermove=e=>{
     if(!drag||e.pointerId!==drag.id)return;const [x,y]=point(e),d=drag,dx=x-d.x,dy=y-d.y,b=d.r;
     if(!d.corner){r={...b,x:b.x+dx,y:b.y+dy};constrain()}
     else{
       const [ix,iy]=d.corner,ax=b.x+(1-ix)*b.w,ay=b.y+(1-iy)*b.h,sx=ix?1:-1,sy=iy?1:-1;
       const mw=ix?src.width-ax:ax,mh=iy?src.height-ay:ay;
       let w=clamp(b.w+dx*sx,Math.min(minW(),mw),mw),h=clamp(b.h+dy*sy,Math.min(minH(),mh),mh);
       const a=ratio();if(a){w=Math.abs(dx)/Math.max(1,b.w)>Math.abs(dy)/Math.max(1,b.h)?w:h*a;w=clamp(w,Math.min(minW(),minH()*a,mw,mh*a),Math.min(mw,mh*a));h=w/a}
       r={x:ix?ax:ax-w,y:iy?ay:ay-h,w,h};constrain()
     }paint();e.preventDefault()
   };
   const stop=e=>{if(drag?.id===e.pointerId)drag=null};cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=stop;
   async function save(){
     if(!src||busy)return;busy=true;apply.disabled=true;status.textContent='Saving your crop…';
     try{await onApply(output(src,r));}catch(e){status.textContent=e.message||'The crop could not be saved.';busy=false;apply.disabled=false}
   }
   const body=el('div',{class:'sheet crop-sheet'},el('div',{class:'sheet-head'},el('h3',{},title),btn('Cancel',()=>{if(!busy)close()},'small')),
     el('div',{class:'crop-toolbar'},aspect,btn('Rotate ↶',()=>rotate(-1),'small'),btn('Rotate ↷',()=>rotate(1),'small')),
     el('div',{class:'crop-preview'},cv),sizeLabel,el('p',{class:'hint'},'Drag the corners to resize the crop. Drag inside to move it.'),el('div',{class:'crop-adjust'},wfield,hfield,xfield,yfield),status,
     el('div',{class:'btn-row'},btn('Reset crop',()=>{if(!original||busy)return;aspect.value='free';rotation=0;src=original;resetRect()},'small'),apply),el('p',{class:'fine'},source?'Only the cropped copy is used. Your downloaded image is unchanged.':'Only the cropped copy is used. Your original photo stays in the library.'));
   apply.disabled=true;openModal(body,()=>{if(!busy)close()});
   try{original=source||await KS.photos.loadScaled(id,'none',3000);if(!original)throw Error('This image is missing.');src=original;resetRect();apply.disabled=false;status.textContent='';requestAnimationFrame(paint)}
   catch(e){status.textContent=e.message;toast?.(e.message)}
 }
 KS.crop={edit,output};
})();
