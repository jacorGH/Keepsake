/* Traditional card gallery, local pop-up layer editor and print-at-home construction kits. */
(()=>{
 const P=KS.paper;
 const el=(tag,attrs={},...children)=>{const node=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){
  if(k==='class')node.className=v;else if(k.startsWith('on'))node.addEventListener(k.slice(2),v);else if(k==='value')node.value=v;else if(v!==false&&v!=null)node.setAttribute(k,v===true?'':v)
 }for(const child of children.flat(5)){if(child==null||child===false)continue;node.append(child.nodeType?child:document.createTextNode(child))}return node};
 const btn=(name,fn,cls='')=>el('button',{class:'btn '+cls,onclick:fn,type:'button'},name);
 const hint=t=>el('p',{class:'hint'},t);
 const head=(title,close)=>el('div',{class:'sheet-head'},el('h3',{},title),btn('Close',close,'small'));
 const canvas=(w,h)=>el('canvas',{width:w,height:h});
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Shared mobile photo library picker: selects original photo IDs (no duplication).
 function pickAssets({openModal,close,toast,onChoose,onEdit=null,initialIds=[],limit=6,capacity=null,usedIds=[],allowUpload=true,title='Photo art assets',actionLabel='Add selected as pop-ups'}){
  const selected=new Set(initialIds.filter(id=>KS.photos.has(id)).slice(0,limit)),used=new Set(usedIds);
  const q=el('input',{type:'search',placeholder:'Search photos by name','aria-label':'Search photo assets'}),filter=el('select',{'aria-label':'Photo asset type'},el('option',{value:'all'},'All images'),el('option',{value:'alpha'},'Transparent cutouts'),el('option',{value:'opaque'},'Photos'));
  const placement=capacity==null?null:el('select',{'aria-label':'Photo placement'},el('option',{value:'add'},'Add to current layers'),el('option',{value:'replace'},'Replace current layers'));
  const tiles=el('div',{class:'photo-asset-grid'}),status=el('p',{class:'hint','aria-live':'polite'}),warning=el('p',{class:'hint asset-warning hidden',role:'status'});
  const upload=el('input',{type:'file',accept:'image/*',multiple:true,hidden:true,'aria-label':'Upload photo art assets'});
  let busy=false;
  const exit=()=>{if(!busy)close()},uploadBtn=btn('Upload photos',()=>{if(!busy)upload.click()},'small'),clearBtn=btn('Clear selection',()=>{selected.clear();render()},'small');
  const apply=btn(actionLabel,async()=>{
    if(busy||!selected.size||placement?.value==='add'&&selected.size>capacity)return;
    busy=true;sync();setWarning('');
    status.textContent='Preparing selected photos…';
    try{await onChoose([...selected],placement?.value||'add',()=>{busy=false;openModal(body,exit);render()})}
    catch(e){busy=false;setWarning(e.message||'Could not add images.');sync()}
  },'primary wide');
  const editSelected=onEdit?btn('Edit / slice selected artwork',async()=>{
    if(busy||!selected.size)return;busy=true;sync();setWarning('');
    try{await onEdit([...selected],placement?.value||'add',()=>{busy=false;openModal(body,exit);render()})}catch(e){busy=false;setWarning(e.message);sync()}
  },'wide'):null;
  function setWarning(v){warning.textContent=v;warning.classList.toggle('hidden',!v)}
  function sync(){
    const n=selected.size,over=placement?.value==='add'&&n>capacity;
    apply.disabled=busy||!n||over;if(editSelected)editSelected.disabled=busy||!n;uploadBtn.disabled=busy||n>=limit;upload.disabled=uploadBtn.disabled;clearBtn.disabled=busy||!n;q.disabled=busy;filter.disabled=busy;if(placement)placement.disabled=busy;
    status.textContent=n+' selected · '+limit+' maximum'+(placement?' · '+capacity+' free layer slot'+(capacity===1?'':'s'):'')+(over?'. Deselect images or choose Replace.':'');
    for(const tile of tiles.querySelectorAll('button'))tile.disabled=busy;
  }
  function render(){
    const query=q.value.trim().toLowerCase(),all=KS.photos.list(),order=[...selected];
    tiles.replaceChildren();
    for(const [i,m] of all.entries()){
      const label=m.name||('Photo '+(all.length-i));
      if(query&&!label.toLowerCase().includes(query)||filter.value==='alpha'&&!m.alpha||filter.value==='opaque'&&m.alpha)continue;
      const on=selected.has(m.id);
      const b=el('button',{class:'photo-asset'+(on?' on':''),type:'button','aria-label':label,'aria-pressed':String(on),title:label,onclick:()=>{
        if(busy)return;if(selected.has(m.id))selected.delete(m.id);else if(selected.size>=limit){toast('Select up to '+limit+' images.');return}else selected.add(m.id);
        render()
      }},el('div',{class:'photo-asset-picture'},el('img',{src:KS.photos.thumbURL(m.id),alt:'',loading:'lazy'}),on?el('span',{class:'photo-asset-index'},String(order.indexOf(m.id)+1)):null),
        el('span',{class:'photo-asset-name'},label),el('small',{},(m.alpha?'Transparent':'Photo')+(used.has(m.id)?' · In design':'')));
      tiles.append(b)
    }
    if(!tiles.children.length)tiles.append(el('p',{class:'hint asset-empty'},all.length?'No photos match these filters.':(allowUpload?'No uploaded photos yet. Upload a few to start.':'No saved photos yet. Go back to choose files from your device.')));
    clearBtn.disabled=!selected.size;sync()
  }
  q.oninput=render;filter.onchange=render;if(placement)placement.onchange=sync;
  upload.onchange=async()=>{
    const files=Array.from(upload.files||[]);if(!files.length||busy)return;
    const room=limit-selected.size,batch=files.slice(0,room),errors=[];busy=true;sync();setWarning('');
    if(files.length>room)errors.push((files.length-room)+' extra image(s) not added. Selection limit is '+limit+'.');
    try{
      for(const [i,f] of batch.entries()){
        status.textContent='Uploading '+(i+1)+' of '+batch.length+'…';
        try{const m=await KS.photos.import(f);selected.add(m.id)}catch(e){errors.push(f.name+': '+e.message)}
      }
    }finally{upload.value='';busy=false;q.value='';filter.value='all';setWarning(errors.join(' '));render()}
  };
  const body=el('div',{class:'sheet studio-sheet photo-asset-sheet'},head(title,exit),
    hint('Use photos already saved in Keepsake. Select '+(limit===1?'one photo':'one or more photos')+' in the order you want.'),upload,el('div',{class:'btn-row'},allowUpload?uploadBtn:null,clearBtn),
    el('div',{class:'asset-filters'},q,filter),tiles,warning,placement?el('label',{class:'studio-field'},'Add or replace layers',placement):null,status,apply,editSelected,
    hint('Original photos stay in your library. Pop-up layers can be moved, cropped and resized separately.'));
  openModal(body,exit);render()
 }
 KS.photoAssets={pick:pickAssets};

 function gallery(root,create){
  const categories=['Birthday','Valentine’s Day','Christmas','Custom'],tabs=el('div',{class:'occasion-tabs',role:'group','aria-label':'Card occasion'}),grid=el('div',{class:'occasion-grid'});
  const thumbs=new Map();
  function select(category){
    [...tabs.children].forEach(b=>{const on=b.textContent===category;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
    grid.replaceChildren();
    for(const [id,d] of Object.entries(P.designs)){
      if(d.group!==category)continue;
      if(!thumbs.has(id))thumbs.set(id,P.thumb(id,420,345));
      const card=el('button',{class:'occasion-card',onclick:()=>create(id)},el('div',{class:'occasion-art','data-occasion':d.group},thumbs.get(id)),el('div',{class:'occasion-caption'},el('strong',{},d.name),el('span',{},d.difficulty==='Layered'?'Multiple layers':d.difficulty==='Custom'?'Make it your own':'Easy paper craft')));
      grid.append(card)
    }
    if(category==='Custom')grid.append(el('div',{class:'occasion-create'},el('h3',{},'Your own paper creation'),el('p',{},'Choose original art or personal photos, arrange layers, and preview the opening.'),btn('Open designer',()=>create('custom'),'primary')))
  }
  categories.forEach(k=>tabs.append(btn(k,()=>select(k),'small')));
  root.replaceChildren(tabs,grid);select('Birthday')
 }
 function edit({S,openModal,closeModal,pushHistory,changed,toast,standalone=false,stencilName='',onApply=null,openPhotoAssets=false,initialPhotoIds=[]}){
  const classic=P.isClassic(S.project.settings.effect);
  let base=classic?S.project.settings.effect:'custom',draft=classic||standalone?P.layersFor(base,S.project.settings):[],selected=0;
  const imgs=new Map(),tex=new Map(),preview=canvas(860,640),ctx=preview.getContext('2d');
  let paper=standalone?P.sample(base):P.fromProject(S.project,base),fraction=1,mode='move',scene=null,mapScene=null,dragging=null,lastMove=null,fitView=true,playToken=0,playing=false;const cam=P.camera();
  const body=el('div',{class:'sheet designer-sheet placement-sheet'}),list=el('div',{class:'layer-list'}),controls=el('div',{class:'layer-controls'}),count=el('span',{class:'hint'});
  const basePick=el('select',{'aria-label':'Starter design'},Object.entries(P.designs).map(([k,d])=>el('option',{value:k},d.name)));basePick.value=base;
  const piecePick=el('select',{'aria-label':'Paper artwork'},Object.values(P.art).map(a=>el('option',{value:a.id},a.title)));
  async function load(id){
    if(imgs.has(id))return;
    const c=await KS.photos.loadScaled(id,'none',900);if(c)imgs.set(id,c);else toast('An image is missing. You can replace its layer.');
  }
  function renderPreview(){
   paper.paperTextures=draft.map(l=>{
      const key=l.piece==='photo'?'photo:'+l.photoId+':'+(l.shape||'rectangle'):l.piece==='drawn'?'drawn:'+JSON.stringify([l.points,l.color,l.ratio]):l.piece;
      if(!tex.has(key)||l.piece==='photo'&&imgs.has(l.photoId)&&tex.get(key).width===0)tex.set(key,P.texture(l,imgs));
      return {...l,tex:tex.get(key)}
   });
   const cardW=S.built?.byKey?.front?.w||5.5,ratio=paper.front.height/paper.front.width;
   if(mode==='map'){
    scene=null;mapScene=P.mountMap(ctx,paper,paper.paperTextures,{selected,grid:snap.checked,footprints:footprints.checked,cardW});
    const pairs=P.mountCheck(mapScene.rows);mapStatus.textContent=pairs.length?'Review overlapping folded footprints: '+pairs.map(p=>p.join(' & ')).join(', ')+'. Layers can overlap, but test thickness.':'No overlapping estimated footprints (original strips not checked).';
   }else{mapScene=null;scene=P.frame(ctx,paper,base,6,cam,{openFraction:fraction,selected:mode==='move'?selected:null,fixedCamera:true,fit:fitView})}
   const measure=controls.querySelector('.mount-measure'),l=paper.paperTextures[selected];
   if(measure&&l){
    const mp=P.mountMarks(l,ratio,l.tex.height/l.tex.width),p=mp.plan,[x,y]=mp.anchor;
    const location=(Math.abs(x)<.001?'Spine':(x<0?'Left page':'Right page')+' · '+(Math.abs(x)*cardW).toFixed(2)+' in from spine')+' · '+((ratio/2-y)*cardW).toFixed(2)+' in from top';
    measure.textContent=location+(P.isLocalMount(l)?' · Fitted art '+(p.w*cardW).toFixed(2)+' in wide'+(p.w<l.size*.83-.02?' (reduced to fit)':''):'');
   }
  }
  const previewWrap=el('div',{class:'designer-preview'},preview),guide=el('p',{class:'orbit-hint placement-hint','aria-live':'polite'}),selectedName=el('strong',{class:'selected-layer-name'});
  const layerTitle=l=>P.art[l.piece]?.title||(l.piece==='drawn'?l.label||'Drawn shape':KS.photos.meta.get(l.photoId)?.name||'Personal photo');
  const orbitChange=P.orbit(preview,cam,renderPreview,{active:()=>mode==='rotate'});
  const zoomBy=key=>{fitView=false;orbitChange(key)};
  const fitCard=()=>{fitView=true;P.resetCamera(cam);renderPreview()};
  const orbitBar=el('div',{class:'orbit-controls designer-orbit'},btn('−',()=>zoomBy('-'),'small'),btn('+',()=>zoomBy('+'),'small'),btn('Reset view',fitCard,'small'));
  orbitBar.children[0].setAttribute('aria-label','Zoom out');orbitBar.children[1].setAttribute('aria-label','Zoom in');
  const moveBtn=btn('Move pieces',()=>setMode('move'),'small'),rotateBtn=btn('Rotate view',()=>setMode('rotate'),'small'),mapBtn=btn('Fold map',()=>setMode('map'),'small');
  const snap=el('input',{type:'checkbox','aria-label':'Snap fold positions to quarter inch'}),footprints=el('input',{type:'checkbox',checked:true,'aria-label':'Show folded footprints'});
  const mapStatus=el('p',{class:'hint map-status','aria-live':'polite'});
  const mapTools=el('div',{class:'fold-map-tools hidden'},el('div',{class:'fold-map-options'},el('label',{},snap,' ¼″ snap'),el('label',{},footprints,' Folded outline')),mapStatus);
  snap.onchange=footprints.onchange=renderPreview;
  const modes=el('div',{class:'placement-modes',role:'group','aria-label':'Preview mode'},moveBtn,rotateBtn,mapBtn,btn('Photo art assets',()=>choosePhotos(),'small'));
  const angleInput=el('input',{type:'range',min:0,max:100,step:1,value:100,'aria-label':'Designer opening angle'}),angleLabel=el('span',{class:'val'},'180°');
  const angleControl=el('label',{class:'layer-range'},el('span',{},'Open angle',angleLabel),angleInput);
  const previewBtn=btn('Show closed card',()=>setFraction(fraction>0?0:1),'small');
  const testFold=btn('Test open / close',()=>{
    if(playing){playToken++;playing=false;testFold.textContent='Test open / close';return}
    setMode('rotate');playing=true;testFold.textContent='Stop test';const token=++playToken,start=performance.now();
    function tick(now){
     if(token!==playToken||!preview.isConnected||mode!=='rotate'){playing=false;testFold.textContent='Test open / close';return}
     const t=Math.min(1,(now-start)/2600),q=t<.5?1-t*2:(t-.5)*2,f=q*q*(3-2*q);
     setFraction(f);
     if(t<1)requestAnimationFrame(tick);else{playing=false;testFold.textContent='Test open / close'}
    }
    requestAnimationFrame(tick)
  },'small');
  const undoMove=btn('Undo move',()=>{if(!lastMove)return;Object.assign(lastMove.layer,lastMove.from);lastMove=null;refresh()},'small');
  function syncMode(){
    moveBtn.classList.toggle('on',mode==='move');rotateBtn.classList.toggle('on',mode==='rotate');mapBtn.classList.toggle('on',mode==='map');
    moveBtn.setAttribute('aria-pressed',String(mode==='move'));rotateBtn.setAttribute('aria-pressed',String(mode==='rotate'));mapBtn.setAttribute('aria-pressed',String(mode==='map'));
    preview.classList.toggle('piece-move',mode==='move'||mode==='map');mapTools.classList.toggle('hidden',mode!=='map');orbitBar.classList.toggle('hidden',mode==='map');
    preview.setAttribute('aria-label',mode==='move'?'Move pop-up pieces. Tap a piece and drag, or use arrow keys to move the selected piece.':mode==='map'?'Fold map. Drag a numbered mount marker or use the arrow keys.':'Rotate the 3D card. Drag to rotate, pinch to zoom.');
    guide.textContent=mode==='move'?'Tap a piece to select it. Drag to reposition.':mode==='map'?'Drag numbered hinge · dashed line = fold':'Drag to rotate · Pinch to zoom';
    selectedName.textContent=draft[selected]?'Selected: '+layerTitle(draft[selected]):'No piece selected';
    undoMove.disabled=!lastMove;
  }
  function setMode(m){playToken++;playing=false;testFold.textContent='Test open / close';mode=m;if(m==='move')cam.pitch=Math.max(.30,cam.pitch);if((m==='move'||m==='map')&&fraction!==1){fraction=1;angleInput.value=100;angleLabel.textContent='180°';previewBtn.textContent='Show closed card'}syncMode();renderPreview()}
  function setFraction(v){fraction=v;angleInput.value=Math.round(v*100);angleLabel.textContent=Math.round(v*180)+'°';previewBtn.textContent=v>0?'Show closed card':'Show open card';if(v!==1)mode='rotate';syncMode();renderPreview()}
  angleInput.oninput=()=>{playToken++;playing=false;testFold.textContent='Test open / close';setFraction(+angleInput.value/100)};
  function updatePositionUI(){
    for(const k of ['x','y']){const slider=controls.querySelector('[data-position="'+k+'"]');if(slider){slider.value=draft[selected][k];slider.closest('.layer-range').querySelector('.val').textContent=k==='x'&&P.mountType(draft[selected])==='vfold'?'At spine':Math.round(draft[selected][k]*100)+'%'}}
  }
  preview.addEventListener('pointerdown',e=>{
    if(mode==='map'&&!dragging&&mapScene&&!(e.pointerType==='mouse'&&e.button!==0)){
     const [px,py]=P.canvasPoint(preview,e),i=mapScene.pick(px,py);if(i==null)return;
     selected=i;const l=draft[i];dragging={id:e.pointerId,layer:l,from:{x:l.x,y:l.y},map:mapScene,p0:mapScene.fromPix(px,py),anchor:mapScene.rows[i].anchor,moved:false};
     preview.setPointerCapture(e.pointerId);preview.classList.add('moving-piece');refresh();e.preventDefault();return
    }
    if(mode!=='move'||fraction!==1||!scene||dragging||e.button!==0&&e.pointerType==='mouse')return;
    const [px,py]=P.canvasPoint(preview,e),hit=scene.pick(px,py);if(!hit)return;
    selected=hit.index;const l=draft[selected],z=hit.point[2],p0=scene.onPlane(px,py,z);
    if(!l||!p0)return;
    dragging={id:e.pointerId,layer:l,from:{x:l.x,y:l.y},z,p0,scene,moved:false};
    preview.setPointerCapture(e.pointerId);preview.classList.add('moving-piece');refresh();e.preventDefault()
  });
  preview.addEventListener('pointermove',e=>{
    const d=dragging;if(!d||e.pointerId!==d.id)return;
    if(d.map){
     const pos=d.map.fromPix(...P.canvasPoint(preview,e)),ratio=d.map.ratio;
     let X=d.anchor[0]+pos[0]-d.p0[0],Y=d.anchor[1]+pos[1]-d.p0[1];
     if(snap.checked){const g=.25/(S.built?.byKey?.front?.w||5.5);X=Math.round(X/g)*g;Y=ratio/2-Math.round((ratio/2-Y)/g)*g}
     const nx=P.mountType(d.layer)==='vfold'?d.from.x:clamp(X-.045,...P.placement.x),ny=clamp(.5-Y/(ratio*.75),...P.placement.y);
     d.moved=d.moved||Math.hypot(nx-d.from.x,ny-d.from.y)>.005;d.layer.x=+nx.toFixed(4);d.layer.y=+ny.toFixed(4);updatePositionUI();renderPreview();e.preventDefault();return
    }
    const pos=d.scene.onPlane(...P.canvasPoint(preview,e),d.z);if(!pos)return;
    const x=P.mountType(d.layer)==='vfold'?d.from.x:clamp(d.from.x+pos[0]-d.p0[0],...P.placement.x),y=clamp(d.from.y-(pos[1]-d.p0[1])/(d.scene.ratio*.75),...P.placement.y);
    d.moved=d.moved||Math.hypot(x-d.from.x,y-d.from.y)>.005;
    d.layer.x=+x.toFixed(4);d.layer.y=+y.toFixed(4);updatePositionUI();renderPreview();e.preventDefault()
  });
  const stopDrag=e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    if(dragging.moved)lastMove={layer:dragging.layer,from:dragging.from};dragging=null;preview.classList.remove('moving-piece');syncMode()
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(event,stopDrag);
  preview.addEventListener('keydown',e=>{
    if(!['move','map'].includes(mode)||!draft[selected]||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    const l=draft[selected],k=e.shiftKey?.06:.02;lastMove={layer:l,from:{x:l.x,y:l.y}};
    if(P.mountType(l)!=='vfold')l.x=+clamp(l.x+(['ArrowLeft','ArrowRight'].includes(e.key)?(e.key==='ArrowLeft'?-k:k):0),...P.placement.x).toFixed(4);
    l.y=+clamp(l.y+(['ArrowUp','ArrowDown'].includes(e.key)?(e.key==='ArrowUp'?-k:k):0),...P.placement.y).toFixed(4);
    updatePositionUI();syncMode();renderPreview();e.preventDefault()
  });
  const add=(l)=>{if(draft.length>=6){toast('Use up to 6 layers in one card.');return}draft.push(l);selected=draft.length-1;refresh()};
  const returnToDesigner=()=>{openModal(body);refresh()};
  function importArtwork(layout='auto',back=returnToDesigner,suggestions=null,initialFiles=[],initialAction='add'){
    KS.studio.importer({openModal,close:back,toast,layout,suggestions,initialFiles,initialAction,designer:true,capacity:6-draft.length,onImport:async({name,layers,meta,action})=>{
      if(action==='add'&&layers.length+draft.length>6)throw Error('You can use up to six layers.');
      for(const m of meta)await load(m.id)
      const first=action==='replace'?0:draft.length;
      draft=action==='replace'?layers:[...draft,...layers];selected=first;tex.clear();
      if(standalone&&!nameField.value.trim())nameField.value=name;
      returnToDesigner()
    }})
  }
  function promptStudio(back=returnToDesigner){
    KS.studio.prompt({openModal,close:back,toast,importAction:importArtwork})
  }
  function freeSources(){
    KS.studio.resources({openModal,close:returnToDesigner,importAction:importArtwork,promptAction:promptStudio})
  }
  const defaultLayer=()=>({x:.16,y:.50,size:.65,depth:.18});
  const choose=btn('Add artwork',()=>add({piece:piecePick.value,...defaultLayer()}),'small');
  const photoShape=id=>KS.photos.meta.get(id)?.alpha?'subject':'rectangle';
  async function filesFor(ids){
    const files=[];
    for(const id of ids){const m=KS.photos.meta.get(id),r=await KS.db.get('photos',id);if(!m||!r)throw Error('A photo is missing.');files.push(new File([r.data],m.name||('Saved artwork '+(files.length+1)+(r.type==='image/png'?'.png':'.jpg')),{type:r.type}))}
    return files
  }
  async function editSelectedPhotos(ids,action,back=returnToDesigner){const files=await filesFor(ids);importArtwork('auto',back,null,files,action)}
  async function sliceLayer(l){
    try{
      const files=await filesFor([l.photoId]),index=draft.indexOf(l);
      if(index<0)return;
      KS.studio.importer({openModal,close:returnToDesigner,toast,designer:true,capacity:7-draft.length,initialFiles:files,replaceLayer:true,initialMount:P.mountType(l),onImport:async({layers,meta})=>{
        if(layers.length>7-draft.length)throw Error('Not enough free layers.');
        for(const m of meta){await load(m.id);if(!imgs.has(m.id))throw Error('An image could not be loaded.')}
        const arranged=layers.map((piece,i)=>({...piece,x:clamp(l.x+(i===0?0:(i%2?-.18:.18)),...P.placement.x),y:clamp(l.y+i*.12,...P.placement.y),size:layers.length===1?l.size:Math.max(.2,l.size*.85),depth:l.depth,...(l.foldAngle!=null?{foldAngle:l.foldAngle}:{})}));
        draft.splice(index,1,...arranged);selected=index;lastMove=null;tex.clear();returnToDesigner()
      }});
    }catch(e){toast(e.message)}
  }
  function choosePhotos(ids=[]){
    KS.photoAssets.pick({openModal,close:returnToDesigner,toast,initialIds:ids,capacity:6-draft.length,usedIds:draft.map(l=>l.photoId).filter(Boolean),onEdit:editSelectedPhotos,onChoose:async (picks,action,back)=>{
      for(const id of picks){const c=await KS.photos.loadScaled(id,'none',600);if(c&&KS.slice.detect(c).length>1){await editSelectedPhotos(picks,action,back);return}}
      if(action==='add'&&draft.length+picks.length>6)throw Error('Only '+(6-draft.length)+' more layers fit.');
      // Read all images before editing the draft, so a missing photo cannot discard existing layers.
      for(const id of picks){await load(id);if(!imgs.has(id))throw Error('An image is missing. Deselect it and try again.')}
      const offset=action==='replace'?0:draft.length,n=picks.length;
      const layers=picks.map((id,i)=>{
        const j=offset+i,t=n===1?.5:i/(n-1);
        return {piece:'photo',photoId:id,shape:photoShape(id),x:n===1&&offset===0?.07:[.03,-.24,.29,-.37,.43,-.06][j],y:n===1&&offset===0?.35:clamp(.08+j*.145,...P.placement.y),size:n===1?.82:1.05-t*.40,depth:.14+j*.025}
      });
      if(action==='replace')draft=layers;else draft.push(...layers);
      selected=offset;lastMove=null;tex.clear();returnToDesigner();toast(picks.length+' photo '+(picks.length===1?'layer':'layers')+' added.')
    }})
  }
  function replacePhoto(l){
    KS.photoAssets.pick({openModal,close:returnToDesigner,toast,limit:1,title:'Replace pop-up photo',actionLabel:'Use selected photo',onChoose:async picks=>{
      const id=picks[0];await load(id);if(!imgs.has(id))throw Error('This photo is missing.');
      l.photoId=id;l.shape=photoShape(id);tex.clear();returnToDesigner()
    }})
  }
  function cutoutPhoto(l){
    const id=l.photoId,meta=KS.photos.meta.get(id),cv=canvas(1,1),status=el('p',{class:'hint','aria-live':'polite'},'Loading photo…'),strength=el('input',{type:'range',min:8,max:110,value:38,'aria-label':'Pop-up background removal strength'}),inside=el('input',{type:'checkbox','aria-label':'Clear enclosed background gaps'});
    let src=null,busy=false,valid=false,timer;
    const close=()=>{if(!busy){clearTimeout(timer);returnToDesigner()}};
    const save=btn('Use cutout as pop-up',async()=>{
      if(busy||!valid)return;busy=true;save.disabled=true;strength.disabled=inside.disabled=true;status.textContent='Saving transparent copy…';
      try{
        const full=await KS.photos.loadScaled(id,'none',2200);if(!full)throw Error('Photo not found.');
        const out=KS.removeBackground(full,+strength.value,inside.checked);full.width=full.height=0;
        const stats=alphaCoverage(out);if(!stats.ink||!stats.clear){out.width=out.height=0;throw Error('Adjust the strength so the subject remains and the background is transparent.')}
        const cut=KS.trimAlpha(out);if(cut!==out)out.width=out.height=0;
        const m=await KS.photos.saveCanvas(cut,true,(meta?.name||'Pop-up photo')+' (cutout)');
        await load(m.id);if(!imgs.has(m.id))throw Error('The cutout could not be loaded.');
        l.photoId=m.id;l.shape='subject';tex.clear();returnToDesigner();toast('Transparent cutout added. Original photo kept.')
      }catch(e){status.textContent=e.message;busy=false;strength.disabled=inside.disabled=false;save.disabled=!valid}
    },'primary wide');
    const alphaCoverage=c=>{const small=canvas(Math.min(160,c.width),Math.min(160,c.height)),cx=small.getContext('2d',{willReadFrequently:true});cx.drawImage(c,0,0,small.width,small.height);const d=cx.getImageData(0,0,small.width,small.height).data;let ink=0,clear=0;for(let i=3;i<d.length;i+=4){if(d[i]>100)ink++;if(d[i]<180)clear++}return {ink,clear}};
    function paint(){
      if(!src||busy)return;
      const c=KS.removeBackground(src,+strength.value,inside.checked),stats=alphaCoverage(c);
      cv.width=c.width;cv.height=c.height;cv.getContext('2d').drawImage(c,0,0);c.width=c.height=0;
      valid=stats.ink>3&&stats.clear>3;save.disabled=!valid;
      status.textContent=!stats.ink?'No subject remains. Reduce the strength.':!stats.clear?'No transparent area yet. Try adjusting the strength.':'Check the subject and transparent edges before saving.'
    }
    const later=()=>{clearTimeout(timer);timer=setTimeout(paint,70)};
    strength.oninput=later;inside.onchange=paint;save.disabled=true;
    openModal(el('div',{class:'sheet studio-sheet'},head('Remove photo background',close),el('div',{class:'photo-cutout-preview'},cv),status,
      hint('Best with a plain background. A busy background may require an external background remover. The original photo is unchanged.'),
      el('label',{class:'studio-field'},'Removal strength',strength),el('label',{class:'template-option'},inside,'Clear gaps inside the subject'),save),close);
    KS.photos.loadScaled(id,'none',620).then(c=>{if(!c)throw Error('Photo not found.');src=c;paint()}).catch(e=>status.textContent=e.message)
  }
  function row(name,key,min,max,step,unit=''){
    const l=draft[selected],locked=key==='x'&&P.mountType(l)==='vfold',display=()=>locked?'At spine':Math.round(l[key]*100)+unit,value=el('span',{class:'val'},display()),input=el('input',{type:'range',min,max,step,value:l[key],'aria-label':name});
    if(['x','y'].includes(key))input.dataset.position=key;
    let before=null;
    const adjust=v=>{if(locked)return;l[key]=+clamp(v,min,max).toFixed(4);input.value=l[key];value.textContent=display();syncMode();renderPreview()};
    input.onpointerdown=()=>{before=l[key]};input.onkeydown=()=>{before=l[key]};
    input.oninput=()=>{if(before==null)before=l[key];lastMove={layer:l,from:{[key]:before}};adjust(Number(input.value))};input.onchange=()=>{before=null};
    const nudge=d=>{lastMove={layer:l,from:{[key]:l[key]}};adjust(l[key]+d*(key==='depth'?.01:.02))};
    const minus=btn('−',()=>nudge(-1),'nudge'),plus=btn('+',()=>nudge(1),'nudge');
    minus.setAttribute('aria-label','Decrease '+name);plus.setAttribute('aria-label','Increase '+name);input.disabled=minus.disabled=plus.disabled=locked;
    return el('div',{class:'layer-range quick-range'},el('span',{},name,value),el('div',{class:'quick-range-line'},minus,input,plus))
  }
  function foldAngleControl(l){
   const val=el('span',{class:'val'},P.foldAngle(l)+'°'),input=el('input',{type:'range',min:0,max:359,step:1,value:P.foldAngle(l),'aria-label':'Local crease angle'});
   let initial=P.foldAngle(l);const set=v=>{l.foldAngle=(Math.round(v)+360)%360;input.value=l.foldAngle;val.textContent=l.foldAngle+'°';renderPreview()};
   input.onpointerdown=input.onkeydown=()=>{initial=P.foldAngle(l)};
   input.oninput=()=>{lastMove={layer:l,from:{foldAngle:initial}};set(+input.value);syncMode()};
   const presets=el('div',{class:'fold-angle-presets'},...[0,90,180,270].map(v=>btn(v+'°',()=>{lastMove={layer:l,from:{foldAngle:P.foldAngle(l)}};set(v);syncMode()},'small')));
   return el('div',{class:'local-crease'},el('label',{class:'layer-range'},el('span',{},'Local crease angle',val),input),presets,hint('Set the actual hinge direction on this page. Use Fold map to see the crease.'))
  }
  const photoControls=el('div',{class:'layer-controls photo-layer-controls'}),activeLayer=el('select',{'aria-label':'Active pop-up layer',onchange:e=>{selected=+e.target.value;refresh()}});
  const activeLayerWrap=el('label',{class:'active-layer-pick'},'Selected layer',activeLayer);
  function refresh(){
    photoControls.replaceChildren();
    activeLayer.replaceChildren(...draft.map((l,i)=>el('option',{value:i},(i+1)+'. '+layerTitle(l))));
    activeLayerWrap.classList.toggle('hidden',!draft.length);activeLayer.value=String(selected);
    count.textContent=draft.length+' of 6 layers';list.replaceChildren();controls.replaceChildren();
    draft.forEach((l,i)=>{
      const sw=canvas(90,90),c=sw.getContext('2d'),a=P.art[l.piece],img=imgs.get(l.photoId),r=l.piece==='drawn'?l.ratio:a?a.h/a.w:img?clamp(img.height/img.width,.4,1.65):1,w=Math.min(76,76/r);
      P.drawPiece(c,l.piece,(90-w)/2,(90-w*r)/2,w,{image:img,shape:l.shape,layer:l});
      list.append(el('button',{class:'layer-row'+(i===selected?' on':''),'aria-pressed':i===selected,onclick:()=>{selected=i;refresh()}},sw,el('span',{},(i+1)+'. '+(a?.title||(l.piece==='drawn'?l.label||'Drawn shape':KS.photos.meta.get(l.photoId)?.name||'Personal photo'))),el('small',{},P.mountType(l)!=='strip'?P.mounts[P.mountType(l)].short:i===0?'Back':i===draft.length-1?'Front':'')))
    });
    if(draft[selected]){
      const move=dir=>{const j=selected+dir;if(j<0||j>=draft.length)return;[draft[j],draft[selected]]=[draft[selected],draft[j]];selected=j;refresh()};
      if(draft[selected].piece==='photo'){
        const l=draft[selected],shape=el('select',{'aria-label':'Photo cut shape',onchange:e=>{l.shape=e.target.value;refresh()}},el('option',{value:'rectangle'},'Rectangle'),el('option',{value:'oval'},'Oval'),el('option',{value:'subject'},'Subject outline (transparent PNG)'));
        shape.value=l.shape||'rectangle';photoControls.append(el('label',{class:'layer-range'},'Photo cut shape',shape),btn('Crop photo',()=>KS.crop.edit({id:l.photoId,openModal,close:returnToDesigner,toast,onApply:async cv=>{
          const meta=KS.photos.meta.get(l.photoId),m=await KS.photos.saveCanvas(cv,!!meta?.alpha,(meta?.name||'Pop-up photo')+' (cropped)');
          l.photoId=m.id;await load(m.id);tex.clear();returnToDesigner();toast('Cropped photo saved. Original kept.')
        }}),'small'),el('div',{class:'btn-row'},btn('Remove photo background',()=>cutoutPhoto(l),'small'),btn('Replace photo',()=>replacePhoto(l),'small')),btn('Edit / slice artwork',()=>sliceLayer(l),'small'))
      }
      if(draft[selected].piece==='drawn'){
        const l=draft[selected],color=el('input',{type:'color',value:l.color,'aria-label':'Drawn shape color',oninput:e=>{l.color=e.target.value;renderPreview()}});
        photoControls.append(el('label',{class:'stencil-inline'},'Shape color',color))
      }
      const l=draft[selected],mount=P.mountType(l),mountPick=el('select',{'aria-label':'Mount mechanism'},Object.entries(P.mounts).map(([v,m])=>el('option',{value:v},m.label)));mountPick.value=mount;
      mountPick.onchange=()=>{lastMove={layer:l,from:{mount}};l.mount=mountPick.value;refresh()};
      const allMounts=btn('Apply mount to all layers',()=>{draft.forEach(p=>p.mount=mountPick.value);lastMove=null;refresh();toast('Mount mechanism applied to all layers')},'small');
      allMounts.disabled=draft.length<2||draft.every(p=>P.mountType(p)===mount);
      controls.append(el('div',{class:'mount-choice'},el('label',{class:'layer-range'},'Mount mechanism',mountPick),hint(P.mounts[mount].description),el('p',{class:'hint mount-measure'}),allMounts,
       mount==='flap'?foldAngleControl(l):null),
       row('Width','size',.20,1.45,.01,'%'),row('Left / right','x',...P.placement.x,.01,'%'),row('Back / front','y',...P.placement.y,.01,'%'),row(mount==='vfold'?'Glue tab depth':mount==='spring'||mount==='flap'?'Spring width':mount==='linked'?'Link attachment height':'Mount depth','depth',.08,.34,.01,'%'));
      photoControls.append(el('div',{class:'btn-row'},btn('Move behind',()=>move(-1),'small'),btn('Move forward',()=>move(1),'small'),btn('Remove',()=>{draft.splice(selected,1);selected=Math.max(0,selected-1);refresh()},'small danger')));
    }else controls.append(hint('Add a piece or choose a base design.'));
    if(lastMove&&!draft.includes(lastMove.layer))lastMove=null;syncMode();renderPreview()
  }
  const stencilPick=el('select',{'aria-label':'Saved stencil'},el('option',{value:''},'Choose a saved stencil'));
  const saved=new Map();
  KS.db.all('stencils').then(rows=>{for(const s of rows.sort((a,b)=>b.updated-a.updated)){saved.set(s.id,s);stencilPick.append(el('option',{value:s.id},s.name))}}).catch(e=>toast(e.message));
  async function loadStencil(append){
    const st=saved.get(stencilPick.value);if(!st){toast('Choose a saved stencil.');return}
    if(append&&draft.length+st.layers.length>6){toast('The combined design would exceed 6 layers.');return}
    try{await Promise.all(st.layers.filter(l=>l.photoId).map(l=>load(l.photoId)));const incoming=JSON.parse(JSON.stringify(st.layers));
      if(!append){base=st.base;basePick.value=base;draft=incoming;selected=0;paper=standalone?P.sample(base):P.fromProject(S.project,base)}
      else{selected=draft.length;draft.push(...incoming)}
      tex.clear();refresh()
    }catch(e){toast(e.message)}
  }
  const drawBox=el('div',{class:'draw-box hidden'}),dcanvas=canvas(600,420),dc=dcanvas.getContext('2d'),drawColor=el('input',{type:'color',value:'#267480','aria-label':'Stencil fill color'}),drawName=el('input',{type:'text',maxlength:80,placeholder:'Shape name',value:'My shape','aria-label':'Drawn shape name'});
  let points=[],drag=false;
  function paint(){
    dc.clearRect(0,0,dcanvas.width,dcanvas.height);dc.fillStyle='#fff';dc.fillRect(0,0,dcanvas.width,dcanvas.height);
    dc.strokeStyle='#e6efeb';dc.lineWidth=1;
    for(let x=20;x<600;x+=20){dc.beginPath();dc.moveTo(x,0);dc.lineTo(x,420);dc.stroke()}
    for(let y=20;y<420;y+=20){dc.beginPath();dc.moveTo(0,y);dc.lineTo(600,y);dc.stroke()}
    if(!points.length)return;dc.beginPath();points.forEach(([x,y],i)=>i?dc.lineTo(x,y):dc.moveTo(x,y));
    if(points.length>2){dc.closePath();dc.fillStyle=drawColor.value+'66';dc.fill()}dc.strokeStyle=drawColor.value;dc.lineWidth=3;dc.stroke();
    for(const [i,p] of points.entries())if(i===0||i===points.length-1){dc.beginPath();dc.arc(...p,5,0,2*Math.PI);dc.fillStyle='#163e47';dc.fill()}
  }
  function record(e){
    const r=dcanvas.getBoundingClientRect(),x=clamp((e.clientX-r.left)*600/r.width,4,596),y=clamp((e.clientY-r.top)*420/r.height,4,416),last=points.at(-1);
    if(points.length<1200&&(!last||Math.hypot(x-last[0],y-last[1])>4)){points.push([x,y]);paint()}
  }
  dcanvas.onpointerdown=e=>{e.preventDefault();drag=true;dcanvas.setPointerCapture(e.pointerId);record(e)};
  dcanvas.onpointermove=e=>{if(drag)record(e)};dcanvas.onpointerup=dcanvas.onpointercancel=()=>{drag=false};
  drawColor.oninput=paint;
  function addDrawn(){
    if(points.length<3){toast('Draw or tap at least 3 points.');return}
    let xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
    if(w<12||h<12){toast('Make the outline a little wider and taller.');return}
    const ratio=clamp(h/w,.4,1.65),ww=Math.max(w,h/ratio)*1.055,hh=ww*ratio,ox=(Math.min(...xs)+Math.max(...xs)-ww)/2,oy=(Math.min(...ys)+Math.max(...ys)-hh)/2;
    const step=Math.max(1,Math.ceil(points.length/300)),pts=points.filter((_,i)=>i%step===0||i===points.length-1).map(([x,y])=>[+(clamp((x-ox)/ww,0,1)).toFixed(4),+(clamp((y-oy)/hh,0,1)).toFixed(4)]);
    if(draft.length>=6){toast('Use up to 6 layers in one card.');return}
    add({piece:'drawn',points:pts,ratio,color:drawColor.value,label:drawName.value.trim()||'Drawn shape',...defaultLayer()});
    drawBox.classList.add('hidden');points=[];paint()
  }
  drawBox.append(hint('Draw one continuous boundary, or tap around the shape. The outline closes automatically. Keep it in one piece.'),dcanvas,el('div',{class:'designer-add'},drawName,drawColor),el('div',{class:'btn-row'},btn('Undo point',()=>{points.pop();paint()},'small'),btn('Clear',()=>{points=[];paint()},'small'),btn('Add drawn shape',addDrawn,'primary small')));paint();
  const drawToggle=btn('Draw a shape',()=>{drawBox.classList.toggle('hidden');if(!drawBox.classList.contains('hidden'))drawBox.scrollIntoView({block:'nearest'})},'small');
  const nameField=el('input',{type:'text',maxlength:120,value:stencilName||'',placeholder:'Stencil name','aria-label':'Stencil name'});
  const saveWrap=el('div',{class:'designer-add '+(standalone?'':'hidden')},nameField);
  const saveLibrary=btn('Save to stencil library',async()=>{
    if(!draft.length){toast('Add at least one layer.');return}
    if(!saveWrap.contains(nameField))return;
    if(saveWrap.classList.contains('hidden')){saveWrap.classList.remove('hidden');nameField.focus();saveLibrary.textContent='Save named stencil';return}
    const name=nameField.value.trim();if(!name){nameField.focus();toast('Name your stencil.');return}
    saveLibrary.disabled=true;try{
      const spec={name,base,layers:JSON.parse(JSON.stringify(draft))};
      if(onApply)await onApply(spec);
      else{const rec={id:KS.portable.uid('s'),...spec,updated:Date.now()};await KS.db.put('stencils',rec);saved.set(rec.id,rec);stencilPick.append(el('option',{value:rec.id},rec.name));stencilPick.value=rec.id;toast('Saved to stencil library.');saveWrap.classList.add('hidden');saveLibrary.textContent='Save to stencil library'}
    }catch(e){toast(e.message)}finally{saveLibrary.disabled=false}
  },standalone?'primary wide':'wide');
  const apply=btn('Use this pop-up',()=>{
    pushHistory();Object.assign(S.project.settings,{effect:base,popupLayers:JSON.parse(JSON.stringify(draft))});
    S.sel=null;S.tab='pop';closeModal();changed(true);toast('Pop-up updated')
  },'primary wide');
  const clearLayers=btn('Clear all layers',()=>{if(!draft.length)return;draft=[];selected=0;lastMove=null;refresh()},'small danger');
  const pin=el('div',{class:'designer-pin'},head(standalone?'Stencil designer':'Pop-up designer',closeModal),modes,previewWrap,
    el('div',{class:'designer-preview-tools'},orbitBar,guide),mapTools);
  const scroller=el('div',{class:'designer-scroll'},
    el('div',{class:'designer-active-row'},activeLayerWrap,count),selectedName,controls,
    el('div',{class:'btn-row'},undoMove,previewBtn,testFold),angleControl,
    el('div',{class:'designer-group layer-heading'},el('h4',{},'Layers · back to front'),clearLayers),list,photoControls,
    el('div',{class:'designer-group'},el('label',{},'Start from a base design'),el('div',{class:'designer-add'},basePick,btn('Load base',()=>{base=basePick.value;draft=P.layersFor(base);selected=0;paper=standalone?P.sample(base):P.fromProject(S.project,base);refresh()},'small'))),
    el('div',{class:'designer-group'},el('label',{},'My stencil library'),el('div',{class:'designer-add'},stencilPick,btn('Load',()=>loadStencil(false),'small'),btn('Add layers',()=>loadStencil(true),'small'))),
    el('div',{class:'designer-group'},el('label',{},'Add a layer'),el('div',{class:'designer-add'},piecePick,choose),
      el('div',{class:'btn-row'},drawToggle,btn('Import artwork / sheet',()=>importArtwork(),'small')),
      el('div',{class:'btn-row'},btn('AI Prompt Studio',()=>promptStudio(),'small'),btn('Free stencil sources',freeSources,'small')),drawBox),
    saveWrap,saveLibrary,
    hint('The card preview stays visible as you scroll. Drag the selected piece or use the sliders. The fold map shows local hinges and anchors. Linked lifts and angled spring hinges can move across either page. For printed cards, dry-fit the mounts and check that each piece fits inside the closed card.'));
  body.append(pin,scroller,standalone?null:el('div',{class:'designer-footer'},apply));
  openModal(body);Promise.all(draft.filter(l=>l.photoId).map(l=>load(l.photoId))).then(()=>{tex.clear();refresh()}).catch(e=>toast(e.message));refresh();if(openPhotoAssets||initialPhotoIds.length)choosePhotos(initialPhotoIds)
 }
 // Printer units: 100 art units correspond to one inch. PDF canvas is 200 dpi.
 async function kit({S,openModal,closeModal,share,toast}){
  const id=S.project.settings.effect,project=S.project;let front=S.built.byKey.front;
  const originalLayers=P.layersFor(id,project.settings),imgs=new Map(),faceImgs=new Map();
  let layers=originalLayers;
  if(!layers.length){toast('No paper layers yet. Add artwork in Designer, or use Print for the blank card.');return}
  try{for(const l of layers)if(l.photoId&&!imgs.has(l.photoId)){
    const pic=await KS.photos.loadScaled(l.photoId,'none',1600);if(!pic)throw Error('A pop-up photo is missing. Replace it in the designer.');imgs.set(l.photoId,pic)
  }
  for(const sf of S.built.surfaces)for(const e of sf.elements)if(e.photo?.id){
    const key=e.photo.id+'|'+(e.photo.filter||'none');
    if(!faceImgs.has(key)){
      const pic=await KS.photos.loadScaled(e.photo.id,e.photo.filter||'none',1800);
      if(!pic)throw Error('A card photo is missing. Replace it before printing.');
      faceImgs.set(key,pic)
    }
  }}catch(e){toast(e.message);return}
  const title=project.stencilName||project.name||P.designs[id].name,body=el('div',{class:'sheet designer-sheet'}),preview=el('div',{class:'kit-pages'}),outline=el('input',{type:'checkbox'}),includeCard=el('input',{type:'checkbox','aria-label':'Include printed card pages'}),paper=el('select',{'aria-label':'Paper size'},el('option',{value:'letter'},'US Letter'),el('option',{value:'a4'},'A4'));
  paper.value=project.settings.paper==='a4'?'a4':'letter';
  const kitMount=el('select',{'aria-label':'Kit mounting mechanism'},el('option',{value:'design'},'Use each layer’s chosen mount'),...Object.entries(P.mounts).map(([v,m])=>el('option',{value:v},'All: '+m.label))),mountSummary=el('p',{class:'hint','aria-live':'polite'});
  kitMount.value='design';
  const transferGuide=el('input',{type:'checkbox','aria-label':'Include actual-size fold and anchor guides',checked:originalLayers.some(P.isLocalMount)});
  let sheets=[];
  const label=(c,s,x,y,size=17,color='#173e48')=>{c.font=size+'px Arial';c.fillStyle=color;c.fillText(s,x,y,Math.max(20,c.canvas.width/2-x-35))};
  function draw(){
   sheets=[];preview.replaceChildren();
   layers=kitMount.value==='design'?originalLayers:originalLayers.map(l=>({...l,mount:kitMount.value}));
   const kinds=new Set(layers.map(P.mountType));mountSummary.textContent=Object.keys(P.mounts).filter(k=>kinds.has(k)).map(k=>layers.filter(l=>P.mountType(l)===k).length+' × '+P.mounts[k].label).join(' · ');
   const size=paper.value==='a4'?[8.27,11.69]:[8.5,11],W=Math.round(size[0]*100),H=Math.round(size[1]*100),m=42;
   function page(heading,sub,transfer=false){
    const c=canvas(W*2,H*2),ctx=c.getContext('2d');ctx.scale(2,2);ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
    label(ctx,'KEEPSAKE  /  '+title.toUpperCase(),m,55,15);label(ctx,heading,m,105,31);label(ctx,sub,m,138,16);
    label(ctx,'Print at 100% • '+(paper.value==='a4'?'A4':'US Letter')+(transfer?' • Transfer guide only — do not cut':' • Solid = cut   Dashed = fold'),m,H-44,16);
    sheets.push({c,ctx,w:size[0],h:size[1]});return ctx
   }
   const cardBuild=KS.build({...project,settings:{...project.settings,paper:project.stencilName?paper.value:project.settings.paper,fold:project.stencilName?foldPick.value:project.settings.fold}});
   front=cardBuild.byKey.front;
   const fw=front.w*100,cr=front.h/front.w;
   const infos=layers.map(l=>{
    const art=P.art[l.piece],img=imgs.get(l.photoId),ratio=l.piece==='drawn'?l.ratio:art?art.h/art.w:img?clamp(img.height/img.width,.4,1.65):1,mount=P.mountType(l);
    if(mount==='strip'){
     const aw=Math.min(l.size*.83*fw,fw*.94,(front.h-.6)*100/ratio,W-2*m-6,(H-435)/ratio),ah=aw*ratio,depth=clamp(l.depth*fw,36,Math.min(105,(W-2*m-16)/4));
     return {art,img,ratio,mount,aw,ah,depth,rowH:ah+152}
    }
    let cap=Math.min((W-2*m-6)/fw,(H-500)/ratio/fw),plan,aw,ah,rowH,supportH;
    for(let i=0;i<8;i++){
     plan=P.mountPlan(l,cr,ratio,cap);aw=plan.w*fw;ah=plan.h*fw;
     supportH=mount==='vfold'?(plan.rail+plan.tab)*fw+49:mount==='linked'?(plan.arm+plan.tab+plan.linkWidth)*fw+108:mount==='flap'?(plan.rail+plan.tab+2*plan.spring)*fw+115:plan.spring*fw*2+62;
     rowH=ah+supportH+102;
     if(rowH+167<=H-90)break;
     cap=plan.w*.86
    }
    return {art,img,ratio,mount,aw,ah,plan,rowH}
   });
   const markRows=layers.map((l,i)=>P.mountMarks(l,cr,infos[i].ratio,infos[i].plan));
   if(includeCard.checked){
    for(const sheet of cardBuild.sheets){
      const scale=200,cv=canvas(Math.round(sheet.w*scale),Math.round(sheet.h*scale)),ctx=cv.getContext('2d');
      KS.drawSheet(ctx,sheet,cardBuild,scale,{preview:false,getImage:(id,f)=>faceImgs.get(id+'|'+(f||'none')),guides:true});
      sheets.push({c:cv,ctx,w:sheet.w,h:sheet.h})
    }
   }
   const c=page('Build your pop-up','You need cardstock, scissors, a ruler and glue.');
   const allStrip=kinds.size===1&&kinds.has('strip');
   const steps=allStrip?[
    includeCard.checked?'1. Print the card pages in this kit. Fold at the center.':'1. Print the main card separately. Fold it at the center.',
    '2. Cut out each numbered artwork piece and its matching strip.',
    '3. Score the three dashed lines. Fold the strip to make four faces.',
    '4. Open the card to 90°. Glue A against the left page and B',
    '    against the right page, both starting at the center crease.',
    '5. Keep the two middle faces free. Fold the strip into the card',
    '    and close it gently while the glue dries.',
    '6. Glue the artwork to the ART face only, leaving all folds free.',
    '    Start with the back layer. Space the mounts along the spine.',
    '7. Before gluing, dry-fit each piece and close the card completely.',
    '    Shift or trim pieces if they cover the writing or hit an edge.'
   ]:[
    includeCard.checked?'1. Print the included card pages and fold at the center.':'1. Print your card separately and fold at the center.',
    '2. Each numbered cutout has a matching mount template and type.',
    '3. Read the illustrated instructions for each mechanism in this kit.',
    '4. Use cardstock for backings; use light paper for springs.',
    '5. Transfer hinge and glue marks using the map or measured positions.',
    '6. Assemble back layers first. Use removable tape while testing.',
    '7. Close and open slowly to check clearance; adjust before gluing.',
    '8. Let glue dry fully. Trim an oversized cutout if it catches.',
    '    Solid outlines are cuts; dashed lines are scores or folds.'
   ];steps.forEach((s,i)=>label(c,s,m,184+i*29,19));
   // Show the legacy diagram only when all pieces use that mechanism.
   if(allStrip){
   const cx=148,cy=530,side=105;
   c.strokeStyle='#183e48';c.lineWidth=4;c.beginPath();c.moveTo(cx,cy-35);c.lineTo(cx,cy+side+36);c.lineTo(cx+side+51,cy+side+36);c.stroke();
   c.strokeStyle='#a87839';c.lineWidth=8;c.strokeRect(cx+4,cy+36,side,side-4);
   label(c,'A',cx-25,cy+100,18);label(c,'B',cx+45,cy+side+63,18);
   label(c,'ART',cx+34,cy+22,18);label(c,'Free face',cx+side+17,cy+94,16);
   label(c,'Top view of a 90° card',m,cy+side+92,17);
   }else{
    const mw=W*.40,leaf=mw/2,mh=leaf*cr,px=m,py=500,center=px+leaf;
    P.mountPrint.rect(c,px,py,mw,mh,'#faf6eb');P.mountPrint.line(c,[center,py],[center,py+mh],true);
    c.save();c.beginPath();c.rect(px,py,mw,mh);c.clip();
    P.drawMountMarks(c,markRows,([x,y])=>[center+x*leaf,py+(cr/2-y)*leaf],{guide:true,footprints:false});c.restore();
    label(c,'Placement map (not actual size)',m,py+mh+22,14);
   }
   const mock=P.fromProject({...project,settings:{...project.settings,paper:project.stencilName?paper.value:project.settings.paper,fold:project.stencilName?foldPick.value:project.settings.fold}},id,(id,f)=>faceImgs.get(id+'|'+(f||'none')));mock.paperTextures=P.prepare(layers.map((l,i)=>infos[i].plan?{...l,size:infos[i].plan.w/.83}:l),imgs);
   const pic=canvas(700,525);P.frame(pic.getContext('2d'),mock,id,6);
   c.drawImage(pic,W*.47,490,W*.49,W*.49*.75);
   label(c,'Assembly preview',W*.54,795,17);
   label(c,'Size check',m,H-128,18);c.fillStyle='#173e48';c.fillRect(m,H-108,100,3);label(c,'1 inch',m+114,H-100,16);
   label(c,'Oversize digital layers are scaled to fit; dry-fit before gluing.',m,H-78,16);
   if(kinds.has('vfold'))P.mountPrint.vGuide(page('Edge-anchored V-fold','Two page anchors · art folds at the center'),W,H);
   if(kinds.has('linked'))P.mountPrint.linkedGuide(page('Linked page lift','A local hinge raised by the opposite page'),W,H);
   if(kinds.has('flap'))P.mountPrint.flapGuide(page('Free-angle spring hinge','A movable, rotated local crease and spring'),W,H);
   if(kinds.has('spring')||kinds.has('flap'))P.mountPrint.springGuide(page('Make a paper spring','One page anchor · two interleaved strips'),W,H);
   if(kinds.has('strip')&&!allStrip)P.mountPrint.legacyGuide(page('Original strip mount','Four-panel support'),W,H);
   if(transferGuide.checked){
    for(const side of ['left','right']){
     // A full-size leaf fits either supported sheet. The guide is independent of printed page art.
     const ctx=page('Fold & anchor guide · '+(side==='left'?'Left':'Right')+' page','Align top and spine. Shaded = glue; dashed = hinges / outlines.',true);
     P.mountTransfer(ctx,markRows,cr,fw,side,(W-fw)/2,150);
     if(kinds.has('strip'))label(ctx,'Original strip markers are approximate; see assembly instructions.',m,H-70,14);
    }
   }
   let a=null,y=170,pageNo=1;
   function next(){a=page('Cut-out pieces '+pageNo++,'Pair each numbered artwork with its supports.');y=167}
   for(const [i,l] of layers.entries()){
    const {art,img,ratio,mount,aw,ah,depth,rowH,plan}=infos[i];
    if(!a||y+rowH>H-90)next();
    label(a,(i+1)+'. '+(art?.title||(l.piece==='drawn'?l.label||'Drawn shape':KS.photos.meta.get(l.photoId)?.name||'Personal photo')),m,y+18,19);
    label(a,'Artwork '+(aw/100).toFixed(2)+' in wide · '+P.mounts[mount].label,m,y+41,15);
    const x=m+(W-2*m-aw)/2,artY=y+56;
    P.drawPiece(a,l.piece,x,artY,aw,{image:img,shape:l.shape,outline:outline.checked,cut:true,layer:l});
    if(mount==='vfold'){
     // Ticks outside the silhouette indicate the center crease without printing a line over artwork.
     P.mountPrint.line(a,[x+aw/2,artY-7],[x+aw/2,artY-1],true);
     P.mountPrint.line(a,[x+aw/2,artY+ah+1],[x+aw/2,artY+ah+8],true);
     const sy=artY+ah+26,rail=plan.rail*fw,tab=plan.tab*fw;
     P.mountPrint.vTemplate(a,x,sy,aw,rail,tab);
     label(a,'#'+(i+1)+' Backing: align center score with art; fold out both glue tabs.',m,sy+rail+tab+21,14);
     label(a,'Spine point: '+((cr/2-plan.y)*front.w).toFixed(2)+' in from top · hinges 45° toward top',m,sy+rail+tab+39,14);
    }else if(mount==='linked'){
     const sy=artY+ah+22,rail=plan.arm*fw,tab=plan.tab*fw,lt=plan.linkTab*fw,lw=plan.linkWidth*fw,ll=plan.link*fw;
     P.mountPrint.backing(a,x,sy,aw,rail,tab);
     label(a,'#'+(i+1)+' Backing: place artwork on front; align lower edges.',m,sy+rail+tab+20,14);
     const ly=sy+rail+tab+32,lx=(W-ll-2*lt)/2;P.mountPrint.linkTemplate(a,lx,ly,ll,lt,lw);
     label(a,'Link '+(ll/100).toFixed(2)+' in between hinge scores. A = opposite page; B = backing top.',m,ly+lw+20,14);
     label(a,'Local hinge: '+plan.side+' page · '+(plan.x*front.w).toFixed(2)+' in from spine · '+((cr/2-plan.y)*front.w).toFixed(2)+' in from top',m,ly+lw+40,14);
     label(a,'A on other page: '+(plan.q*front.w).toFixed(2)+' in from spine · same height. Keep parallel.',m,ly+lw+59,14);
    }else if(mount==='flap'){
     const sy=artY+ah+22,rail=plan.rail*fw,tab=plan.tab*fw,s=plan.spring*fw;
     P.mountPrint.backing(a,x,sy,aw,rail,tab);
     // Rear attachment location marked for transfer before the art covers the front.
     a.save();a.strokeStyle='#57918c';a.lineWidth=1.4;a.setLineDash([2,3]);a.strokeRect(x+aw/2-s/2,sy+rail-plan.distance*fw-s/2,s,s);a.restore();
     label(a,'#'+(i+1)+' Backing: transfer small spring square to the reverse before gluing the art.',m,sy+rail+tab+20,14);
     const ly=sy+rail+tab+34,length=plan.length*fw;P.mountPrint.springTemplate(a,(W-length)/2,ly,s);
     label(a,'A + B: '+(length/100).toFixed(2)+' × '+(s/100).toFixed(2)+' in. Use lightweight paper.',m,ly+2*s+33,14);
     label(a,'Hinge: '+plan.side+' page · '+(plan.x*front.w).toFixed(2)+' in from spine · '+((cr/2-plan.y)*front.w).toFixed(2)+' in from top',m,ly+2*s+51,14);
     label(a,'Crease '+plan.foldAngle+'° relative to page · spring center '+(plan.distance*front.w).toFixed(2)+' in from hinge. Use guide.',m,ly+2*s+70,14);
    }else if(mount==='spring'){
     const sy=artY+ah+22,s=plan.spring*fw,length=plan.length*fw;
     P.mountPrint.springTemplate(a,(W-length)/2,sy,s);
     label(a,'#'+(i+1)+' A + B: '+(length/100).toFixed(2)+' × '+(s/100).toFixed(2)+' in each. Print on thin paper.',m,sy+2*s+33,14);
     label(a,'Base center: '+plan.side+' page · '+(plan.x*front.w).toFixed(2)+' in from spine · '+((cr/2-plan.y)*front.w).toFixed(2)+' in from top',m,sy+2*s+51,14);
    }else{
     const stripW=depth*4,sh=60,sx=(W-stripW)/2,sy=y+ah+65;
     a.strokeStyle='#1a353d';a.lineWidth=1.25;a.strokeRect(sx,sy,stripW,sh);
     for(let j=0;j<4;j++){
      if(j===0||j===3){a.fillStyle='#e7eee9';a.fillRect(sx+j*depth+1,sy+1,depth-2,sh-2)}
      if(j>0){a.setLineDash([5,4]);a.beginPath();a.moveTo(sx+j*depth,sy);a.lineTo(sx+j*depth,sy+sh);a.stroke();a.setLineDash([])}
      a.save();a.translate(sx+j*depth+depth/2,sy+sh/2);a.font='12px Arial';a.fillStyle='#183e48';a.textAlign='center';a.textBaseline='middle';a.fillText(['GLUE A','ART','FREE','GLUE B'][j],0,0,depth-4);a.restore();
     }
    }
    y+=rowH+11
   }
   sheets.forEach((p,i)=>{const fig=el('figure',{},p.c,el('figcaption',{},'Page '+(i+1)+' / '+sheets.length));preview.append(fig)})
  }
  outline.onchange=draw;includeCard.onchange=draw;paper.onchange=draw;transferGuide.onchange=draw;kitMount.onchange=()=>{if(['linked','flap'].includes(kitMount.value))transferGuide.checked=true;draw()};
  const foldPick=el('select',{'aria-label':'Card fold size'},el('option',{value:'half'},'Half-fold'),el('option',{value:'quarter'},'Quarter-fold'));
  foldPick.value=project.settings.fold||'half';
  foldPick.onchange=()=>{const b=KS.build({...project,settings:{...project.settings,fold:foldPick.value,paper:paper.value}});front=b.byKey.front;draw()};
  if(project.stencilName)paper.onchange=foldPick.onchange;
  const save=btn('Save or share stencil PDF',async()=>{
   save.disabled=true;
   try{const result=[];for(const p of sheets){const blob=await KS.toBlob(p.c,'image/jpeg',.96);result.push({w:p.w,h:p.h,pxW:p.c.width,pxH:p.c.height,buf:await blob.arrayBuffer()})}
    share([new File([KS.pdf.make(result)],(title.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60)||'keepsake')+'-kit.pdf',{type:'application/pdf'})]);
   }catch(e){toast(e.message)}finally{save.disabled=false}
  },'primary wide');
  body.append(head('Paper pop-up kit',closeModal),el('div',{class:'btn-row'},el('label',{class:'studio-field'},'Cutout sheet size',paper),project.stencilName?el('label',{class:'studio-field'},'Card fold',foldPick):null,el('label',{},outline,' Outline only')),el('label',{class:'template-option'},includeCard,' Include printed card pages in PDF'),el('label',{class:'template-option'},transferGuide,' Include actual-size fold and anchor guides'),el('label',{class:'studio-field'},'Paper mounting mechanism',kitMount),mountSummary,hint('Choose a different mount for this kit without changing your saved card. To change the digital animation, set the mount in Designer.'),hint('Custom kit · '+layers.length+' paper '+(layers.length===1?'layer':'layers')+' using the artwork, cut shapes and dimensions from your design.'),preview,save,project.stencilName?null:btn('Save to My stencils',()=>KS.workbench.saveStencilCopy({name:title,base:id,layers:JSON.parse(JSON.stringify(layers))},()=>kit({S,openModal,closeModal,share,toast})),'wide'),btn('Share editable stencil file',()=>KS.workbench.exportDesign('stencil',{id:KS.portable.uid('s'),name:title,base:id,layers:JSON.parse(JSON.stringify(layers)),updated:Date.now()},()=>kit({S,openModal,closeModal,share,toast})),'wide'),hint('Includes illustrated instructions and numbered artwork with matching cut-and-fold supports. Swipe through the pages to inspect them. Print at 100% (actual size) using each page’s indicated paper size. The mount is a starting point; dry-fit before attaching.'));
  draw();openModal(body)
 }
 KS.designer={gallery,edit,kit};
})();
