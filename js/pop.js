KS.pop=({S,h,btn,openModal,closeModal,toast,share,pushHistory,changed,saveEditable,templateTools})=>{
 const {motif,star}=KS.art;
 const P=KS.paper,names={...KS.art.names,...Object.fromEntries(Object.entries(P.designs).map(([k,d])=>[k,d.name]))};
 const effect=()=>S.project.settings.effect||'wings';
 const canvas=(width,height)=>h('canvas',{width,height});
 const heading=(title,exit=closeModal)=>h('div',{class:'sheet-head'},h('h3',null,title),btn('Close',exit,'small'));
 const hint=t=>h('p',{class:'hint'},t);
 const clamp=x=>Math.max(0,Math.min(1,x));
 const pause=()=>new Promise(r=>setTimeout(r,0));
 function panel(){
   const classic=S.project.type==='card';
   const choices=h('div',{class:'effects'}),designs=h('div',{class:'effects'});
   for(const [key,label] of Object.entries(names)){
     const traditional=P.isClassic(key);if(traditional&&!classic)continue;
     const icon=canvas(180,110),c=icon.getContext('2d');
     if(key==='plain'){c.fillStyle='#267480';c.font='60px Georgia';c.fillText('◇',64,73)}
     else motif(c,key,90,59,106);
     (traditional?designs:choices).append(h('button',{class:key===effect()?'on':'','aria-pressed':String(key===effect()),onclick:()=>{
       pushHistory();S.project.settings.effect=key;delete S.project.settings.popupLayers;changed(true)
     }},icon,label))
   }
   const actions=h('div',{class:'btn-row popup-actions'},btn('▷ Preview',()=>view(S.built,effect()),'primary'),btn('Paper kit',kit),classic?btn('Designer',()=>KS.designer.edit({S,openModal,closeModal,pushHistory,changed,toast})):null);
   return h('div',null,actions,templateTools?.(),classic?h('h4',{class:'panel-label'},'Traditional paper pop-ups'):null,classic?designs:null,h('h4',{class:'panel-label'},'Animated effects'),choices,
   hint('Choose an effect, design your own layers, or tap text on the card to edit your message.'))
 }
 // Only visible text and layout settings travel in a link. No database or photo references.
 function payload(){
   const {type,settings,content,extras}=S.project;
   if(settings.popupLayers?.some(l=>l.piece==='photo'))return null;
   const data={type,settings:{...settings,effect:effect()},content:{},extras:{}};
   for(const sf of S.built.surfaces){
     for(const e of sf.elements){
       if(e.photo?.id)return null;
       if(e.type==='text'&&content[e.role])data.content[e.role]={text:content[e.role].text,style:content[e.role].style,runs:content[e.role].runs,box:content[e.role].box}
     }
     const items=extras[sf.key]?.filter(e=>e.type==='text');
     if(items?.length)data.extras[sf.key]=items
   }
   return data
 }
 async function link(data){
   if(!data||!/^https?:$/.test(location.protocol))return '';
   let bytes=new TextEncoder().encode(JSON.stringify(data));
   if(bytes.length>32000)return '';
   let prefix='j';
   if(window.CompressionStream){
     bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());prefix='z'
   }
   const url=location.href.split(/[?#]/)[0]+'#open='+prefix+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
   return url.length<1950?url:''
 }
 async function decode(code){
   if(code.length>3000)throw Error();
   let bytes=Uint8Array.from(atob(code.slice(1).replaceAll('-','+').replaceAll('_','/')),v=>v.charCodeAt(0));
   if(code[0]==='z'){
     const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
     let a=[];
     for(;;){const r=await reader.read();if(r.done)break;if(a.length+r.value.length>32000){reader.cancel();throw Error()}a.push(...r.value)}
     bytes=new Uint8Array(a)
   }
   const p=JSON.parse(new TextDecoder().decode(bytes),(k,v)=>{
     if(['__proto__','prototype','constructor','photo'].includes(k))throw Error();return v
   });
   const s=p.settings;
   if(!['flat','card'].includes(p.type)||!Object.hasOwn(names,s.effect)||!Object.hasOwn(KS.THEMES,s.theme))throw Error();
   if(s.popupLayers!=null){
      if(!P.isClassic(s.effect)||!Array.isArray(s.popupLayers)||s.popupLayers.length>6)throw Error();
      for(const l of s.popupLayers){
       if(l.piece==='photo'||l.photoId)throw Error();KS.portable.layer(l)
      }
   }
   Object.assign(s,KS.portable.presentationSettings(p.type,s));
   for(const list of Object.values(p.extras)){
     if(!Array.isArray(list)||list.some(e=>e.type!=='text'||[e.fx,e.fy,e.fw,e.fh,e.rot||0].some(n=>!Number.isFinite(n)||Math.abs(n)>1000)))throw Error()
   }
   for(const val of Object.values(p.content)){
     if(typeof val.text!=='string'&&val.text!=null)throw Error();
     KS.portable.textFormatting(val);
     for(const [k,v] of Object.entries(val.style||{})){
       if(!['font','size','weight','align','italic','color','shadow','upper','valign','lh','underline','strike','fitText'].includes(k)||!['string','number','boolean'].includes(typeof v))throw Error()
     }
   }
   return p
 }
 const leave=()=>{history.replaceState(null,'',location.pathname);location.reload()};
 function receive(){
   addEventListener('hashchange',()=>location.reload());
   if(!location.hash.startsWith('#open='))return false;
   document.querySelector('#home').classList.add('hidden');
   decode(location.hash.slice(6)).then(async p=>{
     await Promise.race([KS.loadFonts(),new Promise(r=>setTimeout(r,900))]);
     await view(KS.build(p),p.settings.effect,true)
   }).catch(()=>document.body.append(h('div',{class:'viewer'},h('h2',null,'This card couldn’t open'),hint('Check the link or try a newer browser.'),btn('Go to Keepsake',leave))));
   return true
 }
 async function pages(b){
   const photos=new Map(),out={};
   for(const sf of b.surfaces){
     for(const el of sf.elements){
       if(!el.photo?.id)continue;
       const {id,filter='none'}=el.photo,key=id+'|'+filter;
       if(!photos.has(key))photos.set(key,await KS.photos.loadScaled(id,filter,1500));
       if(!photos.get(key))throw Error('A photo is missing. Replace it and try again.')
     }
     const scale=1500/Math.max(sf.w,sf.h),page=canvas(Math.round(sf.w*scale),Math.round(sf.h*scale));
     KS.drawSurface(page.getContext('2d'),sf,scale,{getImage:(id,f)=>photos.get(id+'|'+f)});
     out[sf.key]=page
   }
   if(out.inside){
     const src=out.inside;
     const sf=b.byKey.inside;
     const textOnLeft=sf.elements.some(e=>{
       if(e.type!=='text'||!e.text?.trim())return false;
       const a=(e.rot||0)*Math.PI/180,extent=(Math.abs(Math.cos(a))*e.w+Math.abs(Math.sin(a))*e.h)/2;
       return e.x+e.w/2-extent<sf.w/2-.01
     });
     if(textOnLeft)out.note=src;
     else{out.note=canvas(Math.floor(src.width/2),src.height);out.note.getContext('2d').drawImage(src,-out.note.width,0)}

   }
   if(out.inside)P.split(out);
   if(b.paper&&out.inside){
     const customPhotos=new Map();
     for(const l of b.paper)if(l.photoId&&!customPhotos.has(l.photoId)){
       const img=await KS.photos.loadScaled(l.photoId,'none',1500);
       if(!img)throw Error('A pop-up image is missing. Replace it in Designer.');
       customPhotos.set(l.photoId,img)
     }
     out.paperTextures=P.prepare(b.paper,customPhotos);
   }
   return out
 }
 // A flat, readable view of the entire relevant printed message.
 function readFrame(c,note){
   const W=c.canvas.width,H=c.canvas.height,k=Math.min(W*.94/note.width,H*.94/note.height),w=note.width*k,h=note.height*k;
   c.clearRect(0,0,W,H);c.save();c.shadowColor='#183b4050';c.shadowBlur=W*.015;c.shadowOffsetY=W*.006;c.drawImage(note,(W-w)/2,(H-h)/2,w,h);c.restore()
 }
 // Perspective projection around the spine. The two halves of the inner spread meet at x=0.
 function frame(c,p,id,t,back=false,cam,opts){
   if(!back&&P.isClassic(id)&&p.left&&p.paperTextures){P.frame(c,p,id,t,cam,opts);return}
   const W=c.canvas.width,H=c.canvas.height,ar=p.front.width/p.front.height;
   const u=clamp(t/.95),q=u*u*(3-2*u),a=q*Math.PI,cos=Math.cos(a),sin=Math.sin(a);
   const wide=!!p.inside&&!back;
   const w0=Math.min(W*.72,H*.78*ar),w=w0+(Math.min(W*.46,H*.73*ar)-w0)*(wide?q:0),height=w/ar;
   if(wide&&p.left){P.frame3D(c,p,id,t,cam)}else{
   c.clearRect(0,0,W,H);c.save();c.translate(W/2,H*.52);
   c.shadowBlur=W*.035;c.shadowColor='#4e26663b';c.shadowOffsetY=W*.02;
   if(back)c.drawImage(p.back,-w0/2,-w0/ar/2,w0,w0/ar);
   else if(wide){
     c.translate(-w*(1-q)/2,0);
     if(u>0)c.drawImage(p.inside,p.inside.width/2,0,p.inside.width/2,p.inside.height,0,-height/2,w,height);
     c.shadowColor='transparent';
     if(u===0)c.drawImage(p.front,0,-height/2,w,height);
     else if(u===1)c.drawImage(p.inside,0,0,p.inside.width/2,p.inside.height,-w,-height/2,w,height);
     else if(Math.abs(cos)>.005){
       const paper=cos>0?p.front:p.inside,n=64;
       for(let j=0;j<n;j++){
         const f=j/n,k=1/(1-.26*f*sin),x=w*f*cos*k,x2=w*(j+1)/n*cos/(1-.26*(j+1)/n*sin);
         const sw=paper.width/(cos>0?1:2)/n;
         c.drawImage(paper,(cos>0?j:n-j-1)*sw,0,sw,paper.height,Math.min(x,x2),-height*k/2,Math.abs(x2-x)+1,height*k)
       }
     }
     if(cos<0){
       const g=c.createLinearGradient(-w*.1,0,w*.1,0);g.addColorStop(0,'#39253e00');g.addColorStop(.5,'#39253e29');g.addColorStop(1,'#39253e00');
       c.fillStyle=g;c.fillRect(-w*.1,-height/2,w*.2,height)
     }
   }else{
     const width=w*Math.abs(cos);
     if(width>0)c.drawImage(cos<0&&p.back?p.back:p.front,-width/2,-height/2,width,height)
   }
   c.restore();}
   if(back||t<.55||id==='plain')return;
   const age=t-.55;
   if(id==='lights'){c.fillStyle='rgba(27,14,58,'+(.75*clamp(age*2)*clamp(4.8-age))+')';c.fillRect(0,0,W,H)}
   const count=id==='book'?1:id==='lights'?16:9;
   for(let i=count-1;i>=0;i--){
     const v=age-i*.092;if(v<=0)continue;
     const k=clamp(v/3.7),fly=1-Math.pow(1-k,3),dir=i%2?-1:1;
     let x=.5+dir*fly*(.22+.17*Math.sin(i*5+v*1.5)),y=.54-fly*(.30+.25*Math.cos(i*2+v*1.7))+.15*k;
     const depth=1-Math.exp(-4*v)*Math.cos(v*6);
     let size=(i===0?.29:.12+.053*Math.sin(i*4+v*2))*depth;
     if(id==='lights')size*=.53+.23*Math.sin(v*6);
     if(id==='love')y=.56-.6*k;
     if(id==='book'){x=.5;y=.51-.11*depth;size=.56*depth}
     c.save();c.globalAlpha=clamp((4-v)*2);
     c.shadowColor='#44255838';c.shadowBlur=8;c.shadowOffsetY=size*W*.08;
     motif(c,id,x*W,y*H,size*W,id==='book'?0:.5*Math.sin(i+v*2),i,.26+.74*Math.abs(Math.cos(v*7+i)));
     c.restore()
   }
   for(let i=0;i<18;i++){
     const k=clamp((age-i*.06)/3.5);
     star(c,W*(.5+.46*Math.cos(i*13)*Math.sqrt(k)),H*(.5+.42*Math.sin(i*7)*Math.sqrt(k)),W*.017*Math.sin(Math.PI*k)**2,'#ffbc43')
   }
 }
 async function view(b,id,recipient=false){
   let p;
   try{p=await pages(b)}catch(e){toast(e.message);return}
   const el=canvas(1200,1200),c=el.getContext('2d'),title=h('h2',null,'A card for you');
   const cam=P.camera();
   let raf,opened=false,reverse=false,reading=false,foldTime=6,foldFraction=1;
   const guide=h('p',{class:'orbit-hint'},'Drag to rotate · Pinch or scroll to zoom');
   const controls=h('div',{class:'orbit-controls'});
   const foldSlider=h('input',{type:'range',min:0,max:100,step:1,value:100,'aria-label':'Card opening angle'});
   const foldControl=h('label',{class:'orbit-fold'},h('span',null,'Open angle'),foldSlider);
   foldSlider.oninput=()=>{foldFraction=Number(foldSlider.value)/100;foldTime=foldFraction*1.42;drawOrbit()};
   function orbitVisible(show){controls.classList.toggle('hidden',!show);guide.classList.toggle('hidden',!show);el.classList.toggle('orbit-active',show);foldControl.classList.toggle('hidden',!show||!p.left||!P.isClassic(id))}
   function setOpen(){opened=true;reverse=false;reading=false;open.textContent='Replay';title.textContent='';orbitVisible(true)}
   function drawOrbit(){
     cancelAnimationFrame(raf);if(!opened||reverse||reading)return;
     if(p.left)frame(c,p,id,P.isClassic(id)?foldTime:6,false,cam,P.isClassic(id)?{openFraction:foldFraction,fixedCamera:true}:undefined);
     else P.frame3D(c,{front:p.back||p.front,back:p.front},id,6,cam);
   }
   function play(){
     cancelAnimationFrame(raf);el.height=1200;el.style.aspectRatio='1';P.resetCamera(cam);foldTime=6;foldFraction=1;foldSlider.value=100;setOpen();
     const start=performance.now(),duration=P.isClassic(id)?1.45:6;
     function run(now){
       const t=Math.min(duration,(now-start)/1000);
       if(P.isClassic(id)){foldTime=t;const q=Math.min(t/1.42,1);foldFraction=q*q*(3-2*q);foldSlider.value=Math.round(foldFraction*100)}
       frame(c,p,id,t,false,cam);if(t<duration)raf=requestAnimationFrame(run);else if(!p.left)drawOrbit();
     }
     if(matchMedia('(prefers-reduced-motion: reduce)').matches&&open.dataset.tried!=='1')drawOrbit();
     else raf=requestAnimationFrame(run);
     open.dataset.tried='1'
   }
   const open=btn('Open card',play,'primary');
   function still(t,back=false){cancelAnimationFrame(raf);el.height=1200;el.style.aspectRatio='1';P.resetCamera(cam);frame(c,p,id,t,back,cam);reverse=back;reading=false;opened=t>0;open.textContent=opened?'Replay':'Open card';title.textContent=opened?'':'A card for you';orbitVisible(opened&&!reverse)}
   function closeCard(){
     if(!P.isClassic(id)||!p.left||!opened||reverse||reading){still(0);return}
     cancelAnimationFrame(raf);
     const first=foldFraction,start=performance.now(),duration=Math.max(220,1000*first);
     function run(now){
       const q=Math.min(1,(now-start)/duration),e=first*(1-q*q*(3-2*q));
       foldFraction=e;foldTime=e*1.42;foldSlider.value=Math.round(e*100);
       frame(c,p,id,foldTime,false,cam,{openFraction:e,cameraBlend:1-q});
       if(q<1)raf=requestAnimationFrame(run);else still(0)
     }
     raf=requestAnimationFrame(run)
   }
   el.onclick=()=>{if(!opened||reverse||reading)play()};
   el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&(!opened||reverse||reading)){e.preventDefault();play()}});
   const change=P.orbit(el,cam,drawOrbit,{active:()=>opened&&!reverse&&!reading});
   const rotateLeft=btn('↶',()=>change('ArrowLeft'),'small'),rotateRight=btn('↷',()=>change('ArrowRight'),'small'),zoomOut=btn('−',()=>change('-'),'small'),zoomIn=btn('+',()=>change('+'),'small');
   for(const [node,label] of [[rotateLeft,'Rotate left'],[rotateRight,'Rotate right'],[zoomOut,'Zoom out'],[zoomIn,'Zoom in']]){node.setAttribute('aria-label',label);node.title=label}
   controls.append(rotateLeft,rotateRight,zoomOut,zoomIn,btn('Reset view',()=>change('Home'),'small'));
   const read=btn('Read',()=>{cancelAnimationFrame(raf);title.textContent='';opened=true;reading=true;reverse=false;open.textContent='Replay';orbitVisible(false);el.height=Math.min(1900,Math.max(650,Math.round(1200*p.note.height/p.note.width+60)));el.style.aspectRatio='1200/'+el.height;readFrame(c,p.note)});
   const box=h('div',{class:'viewer'},h('img',{src:'icons/brand.png',width:42,height:42,alt:'Keepsake'}),title,el,guide,controls,foldControl,h('div',{class:'btn-row viewer-actions'},open,p.note?read:null,btn('Cover',closeCard),p.back?btn(p.inside?'Back':'Note',()=>still(6,true)):null,
     btn(recipient?'Make a card':'Done',()=>{cancelAnimationFrame(raf);box.remove();if(recipient)leave()})),!recipient&&P.isClassic(id)&&S.project?btn('Edit pop-up pieces',()=>{cancelAnimationFrame(raf);box.remove();KS.designer.edit({S,openModal,closeModal,pushHistory,changed,toast})},'small'):null);
   document.body.append(box);still(0);open.focus()

 }
 function demo(){
   view(KS.build({type:'card',settings:{...KS.DEFAULTS.card,theme:'garden',insideLeft:'art',front:'art',effect:'wings'}}),'wings')
 }
 // GIF89a with a local LZW dictionary per frame. Keep generation on-device.
 async function makeGif(p,id,status){
   const n=480,el=canvas(n,n),c=el.getContext('2d',{willReadFrequently:true});
   const chunks=[],word=x=>[x&255,x>>8],put=(...a)=>chunks.push(new Uint8Array(a));
   put(...new TextEncoder().encode('GIF89a'),...word(n),...word(n),247,0,0);
   for(let i=0;i<216;i++)put(Math.floor(i/36)*51,Math.floor(i/6)%6*51,i%6*51);
   for(let i=0;i<40;i++){let k=255*i/39;put(k,k,k)}
   put(33,255,11,...new TextEncoder().encode('NETSCAPE2.0'),3,1,0,0,0);
   for(let f=0;f<=60;f++){
     if(!status.isConnected)return;
     status.textContent='Creating GIF · '+Math.round(f/60*100)+'%';
     await pause();
     if(f===60&&p.note)readFrame(c,p.note);else frame(c,p,id,f/10);
     c.globalCompositeOperation='destination-over';c.fillStyle='#e9f1ed';c.fillRect(0,0,n,n);c.globalCompositeOperation='source-over';
     const pix=c.getImageData(0,0,n,n).data;
     put(33,249,4,4,...word(f===60?400:f===59?120:f===0?130:10),0,0,44,0,0,0,0,...word(n),...word(n),0,8);
     let dict=new Map(),next=258,bits=9,buf=0,count=0,block=[],prefix=-1;
     function code(value){
       buf|=value<<count;count+=bits;
       while(count>=8){
         block.push(buf&255);buf>>>=8;count-=8;
         if(block.length===255){put(255,...block);block=[]}
       }
     }
     code(256);
     for(let i=0;i<pix.length;i+=4){
       const r=pix[i],g=pix[i+1],b=pix[i+2];
       const k=Math.max(r,g,b)-Math.min(r,g,b)<20?216+Math.round((r+g+b)*13/255):36*Math.round(r/51)+6*Math.round(g/51)+Math.round(b/51);
       if(prefix<0){prefix=k;continue}
       const key=prefix*256+k,found=dict.get(key);
       if(found!==undefined){prefix=found;continue}
       code(prefix);
       if(next===1<<bits&&bits<12)bits++;
       if(next===4096){code(256);dict.clear();bits=9;next=258}
       else dict.set(key,next++);
       prefix=k
     }
     code(prefix);if(next===1<<bits&&bits<12)bits++;code(257);
     if(count)block.push(buf&255);
     if(block.length)put(block.length,...block);
     put(0)
   }
   put(59);return new File(chunks,'Keepsake.gif',{type:'image/gif'})
 }
 async function send(){
   const data=payload(),b=S.built,id=effect(),links=h('div'),gif=btn('Create animated GIF',async()=>{
     gif.disabled=true;
     try{
       const file=await makeGif(await pages(b),id,gif);
       if(!file)return;
       gif.textContent='Save or share GIF · '+(file.size/1e6).toFixed(1)+' MB';
       const ready=gif.cloneNode(true);ready.disabled=false;ready.onclick=()=>share([file]);gif.replaceWith(ready)
     }catch(e){toast(e.message);gif.disabled=false;gif.textContent='Try again'}
   },'wide');
   openModal(h('div',{class:'sheet'},heading('Send a card'),KS.text.overflows(b).length?h('p',{class:'warn'},'Some text is too large for its box and may be clipped. Adjust the text before sending.'):null,btn('▷ Preview opening',()=>view(b,id),'primary wide'),links,gif,btn('Share editable card file',()=>saveEditable(S.project),'wide'),
   hint('The GIF plays automatically in many messaging apps. It shows the cover and opening at reduced resolution. Use Print for the complete high-resolution card.')));
   const url=await link(data).catch(()=>'');
   if(!url){links.append(hint(!data?'For a card with photos, share a GIF or an editable card file.':'Interactive links need a short card on a hosted site. You can still send a GIF.'));return}
   const body=encodeURIComponent('A card for you 💌 '+url);
   const row=h('div',{class:'btn-row'});
   if(navigator.share)row.append(btn('Share',async()=>{try{await navigator.share({title:'Keepsake',text:'A card for you 💌',url})}catch(e){if(e.name!=='AbortError')toast('Use Copy link instead.')}}));
   row.append(h('a',{class:'btn',href:'sms:'+(/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?')+'body='+body},'Text'),
   h('a',{class:'btn',href:'mailto:?subject=A%20card%20for%20you&body='+body},'Email'),
   btn('Copy link',async()=>{try{await navigator.clipboard.writeText(url);toast('Link copied')}catch{prompt('Copy your link',url)}}));
   links.append(h('h3',null,'Interactive link'),row,hint('Anyone with the link can open all sides of this card. Your words are encoded in the link. Some carriers split long texts.'))
 }
 function kit(){
   if(P.isClassic(effect())&&S.project.type==='card')return KS.designer.kit({S,openModal,closeModal,share,toast});
   let id=effect()==='plain'?'wings':effect();
   const preview=canvas(1700,2200),c=preview.getContext('2d');
   preview.style.cssText='display:block;width:100%;max-height:47dvh;object-fit:contain;background:#eeeaf3';
   const options=h('select',{'aria-label':'Cutout design',onchange:e=>{id=e.target.value;draw()}},Object.entries(KS.art.names).filter(([key])=>key!=='plain').map(([key,name])=>h('option',{value:key,selected:key===id},name)));
   const outline=h('input',{type:'checkbox',onchange:draw});
   function draw(){
     c.setTransform(2,0,0,2,0,0);c.fillStyle='white';c.fillRect(0,0,850,1100);
     const label=(t,x,y,size=17)=>{c.fillStyle='#39274b';c.font=size+'px Arial';c.fillText(t,x,y)};
     label('KEEPSAKE    /    PAPER EXTRAS',55,69,15);label(names[id]+' pop-up kit',55,114,34);
     label('Cut solid lines   •   Fold dashed lines   •   Print on Letter at 100%   •   One mount per shape',55,152);
     for(let i=0;i<3;i++){
       const x=175+i*250;
       // Outline the actual artwork by expanding its opaque silhouette.
       const tile=canvas(500,500),tc=tile.getContext('2d');
       tc.scale(2,2);motif(tc,id,125,125,205,0,i);
       const pixels=tc.getImageData(0,0,500,500),d=pixels.data;
       for(let j=0;j<d.length;j+=4){d[j]=d[j+1]=d[j+2]=0;d[j+3]=d[j+3]>125?255:0}
       tc.putImageData(pixels,0,0);
       for(const r of [6,4.9]){
         tc.globalCompositeOperation='source-in';tc.fillStyle=r===6?'#372952':'white';tc.fillRect(0,0,250,250);
         for(let a=0;a<6.29;a+=.09)c.drawImage(tile,x-125+r*Math.cos(a),175+r*Math.sin(a),250,250)
       }
       if(!outline.checked)motif(c,id,x,300,205,0,i);
       const left=x-100;
       c.strokeStyle='#312544';c.lineWidth=1.2;c.strokeRect(left,445,200,85);
       for(let j=0;j<4;j++){
         c.save();c.translate(left+j*50+30,515);c.rotate(-Math.PI/2);label(['Glue A','Art','Side','Glue B'][j],0,0,14);c.restore();
         if(j){c.setLineDash([5,4]);c.beginPath();c.moveTo(left+j*50,445);c.lineTo(left+j*50,530);c.stroke();c.setLineDash([])}
       }
     }
     label('Build the pop-up',55,604,27);
     const steps=[
       '1. Cut out a shape and a strip. Score all three dashed lines with a blunt edge.',
       '2. Fold the strip into a square tube, printed labels facing out. Leave the ends free.',
       '3. Hold the card open at a right angle. Place both free ends at the center crease.',
       '4. Glue A flat to the left page and B to the right. Keep glue off the two raised faces.',
       '5. Pinch the raised corner outward as you close the card. Let it dry closed.',
       '6. Open halfway. Attach the cutout to the Art face only. Test before gluing so it',
       '    clears the fold, words and edges. Space additional mounts vertically.'
     ];steps.forEach((v,i)=>label(v,55,650+i*32,18));
     label('Top view',55,920,20);
     c.lineWidth=4;c.strokeStyle='#322548';c.beginPath();c.moveTo(189,897);c.lineTo(189,1025);c.lineTo(335,1025);c.stroke();
     c.lineWidth=6;c.strokeStyle='#9571bc';c.strokeRect(195,941,78,78);
     label('A',167,988);label('B',225,1048);label('Art',222,929);label('Side',289,983);
     label('For a flat card, fold a separate sheet',385,926);label('for the mount. Stick the card to its cover.',385,952);
     label('Size check',385,1016);c.fillStyle='#342744';c.fillRect(495,1010,100,3);label('1 inch',610,1016)
   }
   draw();
   const save=btn('Save or share stencil PDF',async()=>{
     save.disabled=true;
     try{
       const blob=await KS.toBlob(preview,'image/jpeg',.96);
       const pdf=KS.pdf.make([{w:8.5,h:11,pxW:1700,pxH:2200,buf:await blob.arrayBuffer()}]);
       share([new File([pdf],'Keepsake-'+id+'.pdf',{type:'application/pdf'})])
     }finally{save.disabled=false}
   },'primary wide');
   openModal(h('div',{class:'sheet'},heading('Paper pop-ups'),h('div',{class:'btn-row'},options,h('label',null,outline,' Outline only')),preview,save,hint('Print separately on Letter paper. Use lightweight cardstock, scissors, glue and a ruler.')))
 }
 return {panel,send,receive,demo,kit}
}
