/* Portable Keepsake documents: self-contained JSON with embedded original raster files.
   Imports are validated and committed atomically with new IDs; no existing records are replaced. */
(()=>{
 const KS=window.KS,P=KS.paper;
 const MAGIC='keepsake.portable',VERSION=1,MAX=180*1024*1024;
 const clone=o=>JSON.parse(JSON.stringify(o));
 const uid=p=>p+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
 const slug=s=>(s||'keepsake').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,72)||'keepsake';
 const goodObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const str=(x,n=120)=>typeof x==='string'&&x.length<=n;
 const num=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
 const valid=(test,msg='Invalid Keepsake file.')=>{if(!test)throw Error(msg)};
 const own=(o,k)=>Object.hasOwn(o,k);
 const color=x=>str(x,30)&&/^#[0-9a-f]{3,8}$/i.test(x);
 const ident=x=>str(x,150)&&/^[\w-]+$/.test(x);
 const safeName=x=>{valid(str(x,240)&&x.trim(),'Invalid design name.');return x.trim()};
 const refsProject=p=>[...Object.values(p.content||{}).map(v=>v.photo?.id),...(p.settings?.popupLayers||[]).map(l=>l.photoId)].filter(Boolean);
 const refsStencil=s=>[...(s.layers||[]).map(l=>l.photoId),s.artwork?.cover,...(s.artwork?.borders||[]),...Object.values(s.artwork?.panels||{})].filter(Boolean);
 function bytesTo64(data){const bytes=new Uint8Array(data),out=[];for(let i=0;i<bytes.length;i+=0x6000)out.push(btoa(String.fromCharCode(...bytes.subarray(i,i+0x6000))));return out.join('')}
 function decode64(s){
  valid(str(s,32*1024*1024)&&s.length%4===0&&/^[A-Za-z0-9+/]*={0,2}$/.test(s),'Invalid or oversized image data.');
  const out=new Uint8Array(Math.floor(s.length*3/4)-(s.endsWith('==')?2:s.endsWith('=')?1:0));let pos=0;
  for(let i=0;i<s.length;i+=0x8000){const a=atob(s.slice(i,i+0x8000));for(let j=0;j<a.length;j++)out[pos++]=a.charCodeAt(j)}
  return out.buffer
 }
 function layer(v){
  valid(goodObj(v)&&str(v.piece,40)&&num(v.x,...P.placement.x)&&num(v.y,...P.placement.y)&&num(v.size,.20,1.45)&&num(v.depth,.08,.34),'An invalid pop-up layer was found.');
  const out={piece:v.piece,x:v.x,y:v.y,size:v.size,depth:v.depth};
  if(v.mount!=null){valid(Object.hasOwn(P.mounts,v.mount),'Unknown paper mounting mechanism.');out.mount=v.mount}
  if(v.foldAngle!=null){valid(num(v.foldAngle,0,359),'Invalid local hinge angle.');out.foldAngle=v.foldAngle}
  if(v.piece==='photo'){
   valid(ident(v.photoId),'Missing image reference.');out.photoId=v.photoId;
   if(v.shape!=null){valid(['rectangle','oval','subject'].includes(v.shape));out.shape=v.shape}
  }else if(v.piece==='drawn'){
   valid(Array.isArray(v.points)&&v.points.length>=3&&v.points.length<=320&&v.points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(n=>num(n,0,1)))&&num(v.ratio,.4,1.65)&&color(v.color),'Invalid drawn stencil.');
   Object.assign(out,{points:v.points,ratio:v.ratio,color:v.color,label:str(v.label,80)?v.label:'Drawn shape'})
  }else valid(own(P.art,v.piece),'Unknown paper artwork. Update Keepsake first.');
  return out
 }
 const layers=v=>{valid(Array.isArray(v)&&v.length>=1&&v.length<=6,'A stencil needs 1–6 layers.');return v.map(layer)};
 const oneOf=(v,values)=>values.includes(v);
 function borderLayout(v,image=false){
  valid(goodObj(v),'Invalid border placement.');
  const d=image?KS.borderImageLayout(v):KS.borderFrameLayout(v),out={};
  const fields={w:[20,180],h:[20,180],x:[-50,50],y:[-50,50],...(image?{thickness:[25,180],left:[25,180],right:[25,180],top:[25,180],bottom:[25,180],bandX:[8,42],bandY:[8,42]}:{})};
  for(const [key,[lo,hi]] of Object.entries(fields)){valid(num(d[key],lo,hi),'Invalid border '+key+' setting.');out[key]=d[key]}
  if(image){valid(['original','contain','stretch'].includes(d.fit)&&['original','behind','over'].includes(d.layer),'Invalid border fit or layer.');out.fit=d.fit;out.layer=d.layer}
  return out
 }
 function presentationSettings(type,s){
  const out={};
  if(s.templateHidden!=null){
   valid(['card','flat'].includes(type)&&Array.isArray(s.templateHidden)&&s.templateHidden.length<=KS.templateHiddenKeys.length&&s.templateHidden.every(k=>KS.templateHiddenKeys.includes(k)),'Invalid template visibility settings.');
   out.templateHidden=[...new Set(s.templateHidden)]
  }
  if(s.cardDecor!=null){
   valid(['card','flat'].includes(type)&&goodObj(s.cardDecor)&&Object.keys(s.cardDecor).length<=4,'Invalid card decorations.');
   out.cardDecor={};
   for(const [key,v] of Object.entries(s.cardDecor)){
    valid(own(KS.cardDecorPanels,key)&&goodObj(v)&&(type==='card'||!key.startsWith('inside-')),'Invalid decoration panel.');
    const d={...KS.decorDefault,...v};
    valid(KS.decorFrames.some(([k])=>k===d.frame)&&KS.decorMotifs.some(([k])=>k===d.motif)&&KS.decorPlacements.some(([k])=>k===d.placement)&&color(d.color)&&color(d.accent)&&(d.bg==null||color(d.bg))&&num(d.width,.5,3)&&num(d.inset,2,14)&&num(d.scale,1.5,9),'Invalid border or accent style.');
    out.cardDecor[key]={frame:d.frame,motif:d.motif,placement:d.placement,color:d.color,accent:d.accent,width:d.width,inset:d.inset,scale:d.scale,bg:d.bg,...(d.imageLayout!=null?{imageLayout:borderLayout(d.imageLayout,true)}:{}),...(d.frameLayout!=null?{frameLayout:borderLayout(d.frameLayout)}:{})}
   }
  }
  return out
 }
 function settings(type,s){
  valid(goodObj(s));const d=KS.DEFAULTS[type],out={...d};
  const enums={paper:Object.keys(KS.PAPERS),orient:['portrait','landscape'],layout:KS.LAYOUTS.map(l=>l.id),frame:['none','border','polaroid'],theme:Object.keys(KS.THEMES),fold:['half','quarter'],front:['art','full','clean','framed','trio','text','cover'],insideLeft:['art','blank','photo','quote'],back:['none','note','postcard'],printOn:['exact','letter'],mode:['different','repeat'],size:type==='flat'?['4x6','5x7']:Object.keys(KS.PRINT_SIZES)};
  const bounds={gap:[0,.5],margin:[0,1],radius:[0,.6]};
  for(const k of Object.keys(d)){
   if(!own(s,k))continue;const v=s[k];
   if(enums[k])valid(oneOf(v,enums[k]),'Unknown '+k+' setting.');
   else if(k==='coverInset')valid([0,.125,.25].includes(v),'Invalid cover margin.');
   else if(bounds[k])valid(num(v,...bounds[k]));
   else if(k==='bg')valid(color(v));else if(typeof d[k]==='boolean')valid(typeof v==='boolean');
   out[k]=v
  }
  if(s.effect!=null){valid(own(P.designs,s.effect)||own(KS.art.names,s.effect),'Unknown card effect.');out.effect=s.effect}
  if(s.popupLayers!=null){valid(type==='card'&&P.isClassic(out.effect));out.popupLayers=Array.isArray(s.popupLayers)&&s.popupLayers.length===0?[]:layers(s.popupLayers)}
  return Object.assign(out,presentationSettings(type,s))
 }
 function styleValue(key,x){
   const opts={align:['left','center','right'],valign:['top','middle','bottom'],frame:['none','sticker','shadow','border','polaroid']};
   if(opts[key])valid(opts[key].includes(x));
   else if(key==='color')valid(color(x));
   else if(key==='font')valid(KS.FONTS.includes(x)||str(x,100));
   else if(key==='size')valid(num(x,0,1200));
   else if(['weight','lh','radius'].includes(key))valid(num(x,0,1200));
   else if(['italic','shadow','upper','underline','strike','fitText'].includes(key))valid(typeof x==='boolean');
   else return false;return true
 }
 function textFormatting(a){
   const out={};
   if(a.box!=null){
     const b=a.box;valid(goodObj(b)&&num(b.fx,0,1)&&num(b.fy,0,1)&&num(b.fw,.001,1)&&num(b.fh,.001,1)&&num(b.rot||0,-360,360)&&b.fx+b.fw<=1.00001&&b.fy+b.fh<=1.00001,'Invalid text box geometry.');
     out.box={fx:b.fx,fy:b.fy,fw:b.fw,fh:b.fh,rot:b.rot||0}
   }
   if(a.runs!=null){
     valid(str(a.text,20000)&&Array.isArray(a.runs)&&a.runs.length<=20000,'Invalid text formatting.');
     let prior=0;const outRuns=[];
     for(const r of a.runs){
       valid(goodObj(r)&&Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=prior&&r.end>r.start&&r.end<=a.text.length&&goodObj(r.style),'Invalid text selection range.');
       const style={};for(const [k,v] of Object.entries(r.style)){valid(KS.text.INLINE.includes(k)&&styleValue(k,v),'Invalid text range style.');style[k]=v}
       prior=r.end;outRuns.push({start:r.start,end:r.end,style})
     }out.runs=KS.text.normalize(outRuns,a.text.length)
   }
   return out
 }
 function project(v){
  valid(goodObj(v)&&ident(v.id)&&own(KS.TYPES,v.type),'Invalid project.');
  const out={id:v.id,name:safeName(v.name),type:v.type,settings:settings(v.type,v.settings),content:{},extras:{},print:{},updated:num(v.updated,0,1e14)?v.updated:Date.now(),thumb:null};
  valid(goodObj(v.content||{})&&Object.keys(v.content||{}).length<=250&&goodObj(v.extras||{}),'Too many card objects.');
  for(const [role,a] of Object.entries(v.content||{})){
   valid(ident(role)&&goodObj(a));const c={};
   if(a.text!=null){valid(str(a.text,20000),'Text is too long.');c.text=a.text}
   if(a.style!=null){
    valid(goodObj(a.style));const style={};
    for(const [key,x] of Object.entries(a.style)){
     if(styleValue(key,x))style[key]=x
    }c.style=style
   }
   Object.assign(c,textFormatting(a));
   if(a.photo!=null){
    const f=a.photo;valid(goodObj(f)&&ident(f.id),'Invalid photo reference.');const ph={id:f.id};
    for(const k of ['zoom','px','py','r'])if(f[k]!=null){valid(num(f[k],k==='zoom'?0:-10000,10000));ph[k]=f[k]}
    if(f.filter!=null){valid(KS.FILTERS.some(([id])=>id===f.filter));ph.filter=f.filter}
    if(f.fit!=null){valid(['contain','cover'].includes(f.fit));ph.fit=f.fit}c.photo=ph
   }out.content[role]=c
  }
  for(const [key,arr] of Object.entries(v.extras||{})){
   valid(['front','inside','back','page'].includes(key)&&Array.isArray(arr)&&arr.length<=120,'Invalid extra objects.');
   out.extras[key]=arr.map(it=>{valid(goodObj(it)&&ident(it.id)&&['text','photo'].includes(it.type)&&[it.fx,it.fy,it.fw,it.fh,it.rot||0].every(x=>num(x,-100,1000))&&it.fw>0&&it.fh>0);return {id:it.id,type:it.type,fx:it.fx,fy:it.fy,fw:it.fw,fh:it.fh,rot:it.rot||0}})
  }
  // Preserve bounded print preferences and safe raster thumbnails.
  for(const [k,x] of Object.entries(v.print||{}))if(ident(k)&&(typeof x==='boolean'||num(x,-10000,10000)||str(x,100)))out.print[k]=x;
  if(str(v.thumb,400000)&&/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(v.thumb))out.thumb=v.thumb;
  KS.build(out);return out
 }
 function stencil(v){
  valid(goodObj(v)&&ident(v.id)&&P.isClassic(v.base),'Invalid stencil.');
  let artwork;
  if(v.artwork!=null){
   const a=v.artwork;valid(goodObj(a)&&Array.isArray(a.borders)&&a.borders.length<=24&&a.borders.every(ident)&&goodObj(a.panels||{}),'Invalid artwork set.');
   artwork={borders:[...new Set(a.borders)],panels:{}};
   if(a.cover!=null){valid(ident(a.cover),'Invalid cover artwork reference.');artwork.cover=a.cover}
   if(a.fit!=null){valid(['contain','cover'].includes(a.fit));artwork.fit=a.fit}
   if(a.inset!=null){valid([0,.125,.25].includes(a.inset));artwork.inset=a.inset}
   for(const [k,id] of Object.entries(a.panels||{})){valid(own(KS.cardDecorPanels,k)&&artwork.borders.includes(id),'Invalid border assignment.');artwork.panels[k]=id}
   if(a.borderLayouts!=null){valid(goodObj(a.borderLayouts),'Invalid border layouts.');artwork.borderLayouts={};for(const [k,v] of Object.entries(a.borderLayouts)){valid(own(KS.cardDecorPanels,k),'Invalid border panel.');artwork.borderLayouts[k]=borderLayout(v,true)}}
  }
  const ls=Array.isArray(v.layers)&&v.layers.length===0&&artwork&&(artwork.cover||artwork.borders.length)?[]:layers(v.layers);
  return {id:v.id,name:safeName(v.name),base:v.base,layers:ls,...(artwork?{artwork}:{}),updated:num(v.updated,0,1e14)?v.updated:Date.now()}
 }
 async function exportFile(kind,selection){
  let snapshot;
  if(kind==='backup')snapshot=await KS.db.snapshot();
  else{
    const refs=[...new Set(kind==='card'?refsProject(selection):refsStencil(selection))];
    const photos=[];let rawSize=0;
    for(const id of refs){const rec=await KS.db.get('photos',id);if(rec){rawSize+=rec.data.byteLength;if(rawSize*1.34>MAX-1024*1024)throw Error('This design is too large to export.');photos.push(rec)}}
    snapshot={projects:[],stencils:[],photos,meta:refs.map(id=>KS.photos.meta.get(id)).filter(Boolean)};
  }
  const projects=kind==='backup'?snapshot.projects:kind==='card'?[clone(selection)]:[],stencils=kind==='backup'?snapshot.stencils:kind==='stencil'?[clone(selection)]:[];
  const imgs=new Map(snapshot.photos.map(x=>[x.id,x])),meta=new Map(snapshot.meta.map(x=>[x.id,x]));
  // A deleted source image represents a blank slot; keep remaining designs exportable.
  let missing=0;
  function prune(p,isStencil=false){
    if(!isStencil)for(const c of Object.values(p.content||{}))if(c.photo?.id&&!imgs.has(c.photo.id)){delete c.photo;missing++}
    if(isStencil&&p.artwork){
      const a=p.artwork;if(a.cover&&!imgs.has(a.cover)){delete a.cover;missing++}
      const keep=a.borders.filter(id=>imgs.has(id));missing+=a.borders.length-keep.length;a.borders=keep;
      for(const [k,id] of Object.entries(a.panels))if(!keep.includes(id))delete a.panels[k];
    }
    let ls=isStencil?p.layers:p.settings?.popupLayers;
    if(ls){const keep=ls.filter(l=>!l.photoId||imgs.has(l.photoId));missing+=ls.length-keep.length;
     if(isStencil)p.layers=keep.length||p.artwork?.cover||p.artwork?.borders?.length?keep:(P.layersFor(p.base).length?P.layersFor(p.base):[{piece:'heart',size:.65,x:0,y:.5,depth:.18}]);else p.settings.popupLayers=keep}
  }
  projects.forEach(x=>prune(x));stencils.forEach(x=>prune(x,true));
  const ids=kind==='backup'?[...imgs.keys()]:[...new Set([...projects.flatMap(refsProject),...stencils.flatMap(refsStencil)])];
  // Check estimated size first, before allocating the JSON.
  const raw=ids.reduce((n,id)=>n+(imgs.get(id)?.data?.byteLength||0),0);
  if(raw*1.34>MAX-1024*1024)throw Error('This backup is too large for one file (180 MB). Export individual designs instead.');
  const photos=[];
  for(const id of ids){
    const rec=imgs.get(id),m=meta.get(id);if(!rec)continue;
    photos.push({id,type:rec.type||'image/jpeg',data:bytesTo64(rec.data),added:m?.added||Date.now(),name:m?.name||''})
  }
  const data={format:MAGIC,version:VERSION,kind,created:new Date().toISOString(),projects,stencils,photos,missing};
  const name=kind==='backup'?'keepsake-backup-'+data.created.slice(0,10):slug(selection.name)+'.keepsake-'+kind;
  const file=new File([JSON.stringify(data)],name+'.json',{type:'application/json'});
  valid(file.size<=MAX,'The file exceeds 180 MB. Export smaller files instead.');
  return {file,missing}
 }
 async function read(file){
  valid(file&&file.size<=MAX,'Choose a Keepsake JSON file smaller than 180 MB.');
  let data;try{data=JSON.parse(await file.text(),(k,v)=>{if(['__proto__','prototype','constructor'].includes(k))throw Error();return v})}catch{throw Error('This is not a valid Keepsake JSON file.')}
  valid(goodObj(data)&&data.format===MAGIC,'This file is not a Keepsake card, stencil or backup.');
  valid(data.version===VERSION,'This file requires a different version of Keepsake.');
  valid(['card','stencil','backup'].includes(data.kind)&&Array.isArray(data.projects)&&Array.isArray(data.stencils)&&Array.isArray(data.photos),'Incomplete Keepsake document.');
  valid(data.projects.length<=2000&&data.stencils.length<=2000&&data.photos.length<=2000,'Too many items in this file.');
  if(data.kind==='card')valid(data.projects.length===1&&!data.stencils.length);if(data.kind==='stencil')valid(data.stencils.length===1&&!data.projects.length);
  const projects=data.projects.map(project),stencils=data.stencils.map(stencil),photoIds=new Set();
  for(const rec of data.photos){
   valid(goodObj(rec)&&ident(rec.id)&&!photoIds.has(rec.id)&&['image/jpeg','image/png'].includes(rec.type)&&str(rec.data,32*1024*1024),'Invalid image in file.');
   photoIds.add(rec.id)
  }
  for(const id of [...projects.flatMap(refsProject),...stencils.flatMap(refsStencil)])valid(photoIds.has(id),'A design references an image that was not included.');
  return {kind:data.kind,projects,stencils,photos:data.photos,size:file.size,missing:data.missing||0}
 }
 async function restore(data,onProgress=()=>{}){
  const map=new Map(),photos=[],meta=[];
  for(const [i,rec] of data.photos.entries()){
   onProgress('Preparing photo '+(i+1)+' of '+data.photos.length+'…');
   const id=uid('p'),buf=decode64(rec.data),b=new Uint8Array(buf);
   valid(rec.type==='image/png'?(b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71):(b[0]===255&&b[1]===216),'Invalid raster image.');
   const p=await KS.photos.preparePortable(id,buf,rec.type,num(rec.added,0,1e14)?rec.added:Date.now(),str(rec.name,200)?rec.name:'');
   map.set(rec.id,id);photos.push(p.photo);meta.push(p.meta)
  }
  const projects=clone(data.projects),stencils=clone(data.stencils);
  for(const p of projects){
   p.id=uid('j');p.updated=Date.now();
   Object.values(p.content).forEach(c=>{if(c.photo?.id)c.photo.id=map.get(c.photo.id)});
   (p.settings.popupLayers||[]).forEach(l=>{if(l.photoId)l.photoId=map.get(l.photoId)})
  }
  for(const s of stencils){s.id=uid('s');s.updated=Date.now();s.layers.forEach(l=>{if(l.photoId)l.photoId=map.get(l.photoId)});
    if(s.artwork){const a=s.artwork;if(a.cover)a.cover=map.get(a.cover);a.borders=a.borders.map(id=>map.get(id));for(const k of Object.keys(a.panels))a.panels[k]=map.get(a.panels[k])}
  }
  onProgress('Saving copies…');await KS.db.importBatch({photos,meta,projects,stencils});
  for(const m of meta)KS.photos.meta.set(m.id,m);
  return {projects,stencils,photos:photos.length}
 }
 KS.portable={exportFile,read,restore,uid,clone,refsProject,refsStencil,layer,layers,textFormatting,presentationSettings};
})();
