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
 function edit({S,openModal,closeModal,pushHistory,changed,toast,standalone=false,stencilName='',onApply=null}){
  let base=P.isClassic(S.project.settings.effect)?S.project.settings.effect:'custom',draft=P.layersFor(base,S.project.settings),selected=0;
  const imgs=new Map(),tex=new Map(),preview=canvas(860,640),ctx=preview.getContext('2d');
  let paper=standalone?P.sample(base):P.fromProject(S.project,base),fraction=1,mode='move',scene=null,dragging=null,lastMove=null;const cam=P.camera();
  const body=el('div',{class:'sheet designer-sheet placement-sheet'}),list=el('div',{class:'layer-list'}),controls=el('div',{class:'layer-controls'}),count=el('span',{class:'hint'});
  const basePick=el('select',{'aria-label':'Starter design'},Object.entries(P.designs).map(([k,d])=>el('option',{value:k},d.name)));basePick.value=base;
  const piecePick=el('select',{'aria-label':'Paper artwork'},Object.values(P.art).map(a=>el('option',{value:a.id},a.title)));
  const photoPick=el('select',{'aria-label':'Existing photo'},el('option',{value:''},'Photo library'),KS.photos.list().map((m,i)=>el('option',{value:m.id},(m.name||'Photo '+(i+1)))));
  const file=el('input',{type:'file',accept:'image/*',hidden:true});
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
   scene=P.frame(ctx,paper,base,6,cam,{openFraction:fraction,selected:mode==='move'?selected:null,fixedCamera:true});
  }
  const previewWrap=el('div',{class:'designer-preview'},preview),guide=el('p',{class:'orbit-hint placement-hint','aria-live':'polite'}),selectedName=el('strong',{class:'selected-layer-name'});
  const layerTitle=l=>P.art[l.piece]?.title||(l.piece==='drawn'?l.label||'Drawn shape':KS.photos.meta.get(l.photoId)?.name||'Personal photo');
  const orbitChange=P.orbit(preview,cam,renderPreview,{active:()=>mode==='rotate'});
  const orbitBar=el('div',{class:'orbit-controls designer-orbit'},btn('−',()=>orbitChange('-'),'small'),btn('+',()=>orbitChange('+'),'small'),btn('Reset view',()=>orbitChange('Home'),'small'));
  orbitBar.children[0].setAttribute('aria-label','Zoom out');orbitBar.children[1].setAttribute('aria-label','Zoom in');
  const moveBtn=btn('Move pieces',()=>setMode('move'),'small'),rotateBtn=btn('Rotate view',()=>setMode('rotate'),'small');
  const modes=el('div',{class:'placement-modes',role:'group','aria-label':'Preview mode'},moveBtn,rotateBtn);
  const angleInput=el('input',{type:'range',min:0,max:100,step:1,value:100,'aria-label':'Designer opening angle'}),angleLabel=el('span',{class:'val'},'180°');
  const angleControl=el('label',{class:'layer-range'},el('span',{},'Open angle',angleLabel),angleInput);
  const previewBtn=btn('Show closed card',()=>setFraction(fraction>0?0:1),'small');
  const undoMove=btn('Undo move',()=>{if(!lastMove)return;Object.assign(lastMove.layer,lastMove.from);lastMove=null;refresh()},'small');
  function syncMode(){
    moveBtn.classList.toggle('on',mode==='move');rotateBtn.classList.toggle('on',mode==='rotate');
    moveBtn.setAttribute('aria-pressed',String(mode==='move'));rotateBtn.setAttribute('aria-pressed',String(mode==='rotate'));
    preview.classList.toggle('piece-move',mode==='move');
    preview.setAttribute('aria-label',mode==='move'?'Move pop-up pieces. Tap a piece and drag, or use arrow keys to move the selected piece.':'Rotate the 3D card. Drag to rotate, pinch to zoom.');
    guide.textContent=mode==='move'?'Tap a piece to select it. Drag to reposition.':'Drag to rotate · Pinch to zoom';
    selectedName.textContent=draft[selected]?'Selected: '+layerTitle(draft[selected]):'No piece selected';
    undoMove.disabled=!lastMove;
  }
  function setMode(m){mode=m;if(m==='move')cam.pitch=Math.max(.30,cam.pitch);if(m==='move'&&fraction!==1){fraction=1;angleInput.value=100;angleLabel.textContent='180°';previewBtn.textContent='Show closed card'}syncMode();renderPreview()}
  function setFraction(v){fraction=v;angleInput.value=Math.round(v*100);angleLabel.textContent=Math.round(v*180)+'°';previewBtn.textContent=v>0?'Show closed card':'Show open card';if(v!==1)mode='rotate';syncMode();renderPreview()}
  angleInput.oninput=()=>setFraction(+angleInput.value/100);
  function updatePositionUI(){
    for(const k of ['x','y']){const slider=controls.querySelector('[data-position="'+k+'"]');if(slider){slider.value=draft[selected][k];slider.parentElement.querySelector('.val').textContent=Math.round(draft[selected][k]*100)+'%'}}
  }
  preview.addEventListener('pointerdown',e=>{
    if(mode!=='move'||fraction!==1||!scene||dragging||e.button!==0&&e.pointerType==='mouse')return;
    const [px,py]=P.canvasPoint(preview,e),hit=scene.pick(px,py);if(!hit)return;
    selected=hit.index;const l=draft[selected],z=hit.point[2],p0=scene.onPlane(px,py,z);
    if(!l||!p0)return;
    dragging={id:e.pointerId,layer:l,from:{x:l.x,y:l.y},z,p0,scene,moved:false};
    preview.setPointerCapture(e.pointerId);preview.classList.add('moving-piece');refresh();e.preventDefault()
  });
  preview.addEventListener('pointermove',e=>{
    const d=dragging;if(!d||e.pointerId!==d.id)return;
    const pos=d.scene.onPlane(...P.canvasPoint(preview,e),d.z);if(!pos)return;
    const x=clamp(d.from.x+pos[0]-d.p0[0],...P.placement.x),y=clamp(d.from.y-(pos[1]-d.p0[1])/(d.scene.ratio*.75),...P.placement.y);
    d.moved=d.moved||Math.hypot(x-d.from.x,y-d.from.y)>.005;
    d.layer.x=+x.toFixed(4);d.layer.y=+y.toFixed(4);updatePositionUI();renderPreview();e.preventDefault()
  });
  const stopDrag=e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    if(dragging.moved)lastMove={layer:dragging.layer,from:dragging.from};dragging=null;preview.classList.remove('moving-piece');syncMode()
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(event,stopDrag);
  preview.addEventListener('keydown',e=>{
    if(mode!=='move'||!draft[selected]||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    const l=draft[selected],k=e.shiftKey?.06:.02;lastMove={layer:l,from:{x:l.x,y:l.y}};
    l.x=+clamp(l.x+(['ArrowLeft','ArrowRight'].includes(e.key)?(e.key==='ArrowLeft'?-k:k):0),...P.placement.x).toFixed(4);
    l.y=+clamp(l.y+(['ArrowUp','ArrowDown'].includes(e.key)?(e.key==='ArrowUp'?-k:k):0),...P.placement.y).toFixed(4);
    updatePositionUI();syncMode();renderPreview();e.preventDefault()
  });
  const add=(l)=>{if(draft.length>=6){toast('Use up to 6 layers in one card.');return}draft.push(l);selected=draft.length-1;refresh()};
  const returnToDesigner=()=>{openModal(body);refresh()};
  function importArtwork(layout=1,back=returnToDesigner,suggestions=null){
    KS.studio.importer({openModal,close:back,toast,layout,suggestions,designer:true,capacity:6-draft.length,onImport:async({name,layers,meta,action})=>{
      if(action==='add'&&layers.length+draft.length>6)throw Error('You can use up to six layers.');
      for(const m of meta){photoPick.append(el('option',{value:m.id},m.name||'Imported cutout'));await load(m.id)}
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
  async function addPhoto(id){
    if(draft.length>=6){toast('Use up to 6 layers in one card.');return}
    await load(id);add({piece:'photo',photoId:id,shape:KS.photos.meta.get(id)?.alpha?'subject':'rectangle',...defaultLayer()})
  }
  file.onchange=async()=>{const f=file.files[0];if(!f)return;if(draft.length>=6){toast('Use up to 6 layers in one card.');return}
    try{const m=await KS.photos.import(f);photoPick.append(el('option',{value:m.id},m.name||'New photo'));await addPhoto(m.id);photoPick.value=''}catch(e){toast(e.message||'This image could not be added.')}finally{file.value=''}
  };
  function row(name,key,min,max,step,unit=''){
    const l=draft[selected],value=el('span',{class:'val'},Math.round(l[key]*100)+unit),input=el('input',{type:'range',min,max,step,value:l[key],'aria-label':name});
    if(['x','y'].includes(key))input.dataset.position=key;
    input.oninput=()=>{l[key]=Number(input.value);value.textContent=Math.round(l[key]*100)+unit;renderPreview()};
    return el('label',{class:'layer-range'},el('span',{},name,value),input)
  }
  function refresh(){
    count.textContent=draft.length+' of 6 layers';list.replaceChildren();controls.replaceChildren();
    draft.forEach((l,i)=>{
      const sw=canvas(90,90),c=sw.getContext('2d'),a=P.art[l.piece],img=imgs.get(l.photoId),r=l.piece==='drawn'?l.ratio:a?a.h/a.w:img?clamp(img.height/img.width,.4,1.65):1,w=Math.min(76,76/r);
      P.drawPiece(c,l.piece,(90-w)/2,(90-w*r)/2,w,{image:img,shape:l.shape,layer:l});
      list.append(el('button',{class:'layer-row'+(i===selected?' on':''),'aria-pressed':i===selected,onclick:()=>{selected=i;refresh()}},sw,el('span',{},(i+1)+'. '+(a?.title||(l.piece==='drawn'?l.label||'Drawn shape':KS.photos.meta.get(l.photoId)?.name||'Personal photo'))),el('small',{},i===0?'Back':i===draft.length-1?'Front':'')))
    });
    if(draft[selected]){
      const move=dir=>{const j=selected+dir;if(j<0||j>=draft.length)return;[draft[j],draft[selected]]=[draft[selected],draft[j]];selected=j;refresh()};
      if(draft[selected].piece==='photo'){
        const l=draft[selected],shape=el('select',{'aria-label':'Photo cut shape',onchange:e=>{l.shape=e.target.value;refresh()}},el('option',{value:'rectangle'},'Rectangle'),el('option',{value:'oval'},'Oval'),el('option',{value:'subject'},'Subject outline (transparent PNG)'));
        shape.value=l.shape||'rectangle';controls.append(el('label',{class:'layer-range'},'Photo cut shape',shape),btn('Crop photo',()=>KS.crop.edit({id:l.photoId,openModal,close:returnToDesigner,toast,onApply:async cv=>{
          const meta=KS.photos.meta.get(l.photoId),m=await KS.photos.saveCanvas(cv,!!meta?.alpha,(meta?.name||'Pop-up photo')+' (cropped)');
          l.photoId=m.id;photoPick.append(el('option',{value:m.id},m.name));await load(m.id);tex.clear();returnToDesigner();toast('Cropped photo saved. Original kept.')
        }}),'small'))
      }
      if(draft[selected].piece==='drawn'){
        const l=draft[selected],color=el('input',{type:'color',value:l.color,'aria-label':'Drawn shape color',oninput:e=>{l.color=e.target.value;renderPreview()}});
        controls.append(el('label',{class:'stencil-inline'},'Shape color',color))
      }
      controls.append(row('Width','size',.20,1.45,.01,'%'),row('Left / right','x',...P.placement.x,.01,'%'),row('Back / front','y',...P.placement.y,.01,'%'),row('Mount depth','depth',.08,.34,.01,'%'),
       el('div',{class:'btn-row'},btn('Move behind',()=>move(-1),'small'),btn('Move forward',()=>move(1),'small'),btn('Remove',()=>{draft.splice(selected,1);selected=Math.max(0,selected-1);refresh()},'small danger')))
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
    closeModal();changed(true);toast('Pop-up updated')
  },'primary wide');
  const clearLayers=btn('Clear all layers',()=>{if(!draft.length)return;draft=[];selected=0;lastMove=null;refresh()},'small danger');
  body.append(head(standalone?'Stencil designer':'Pop-up designer',closeModal),modes,previewWrap,guide,orbitBar,angleControl,el('div',{class:'btn-row'},previewBtn,undoMove,count),selectedName,el('div',{class:'designer-group layer-heading'},el('h4',{},'Layers · back to front'),clearLayers),list,controls,standalone?null:apply,
   el('div',{class:'designer-group'},el('label',{},'Start from a base design'),el('div',{class:'designer-add'},basePick,btn('Load base',()=>{base=basePick.value;draft=P.layersFor(base);selected=0;paper=standalone?P.sample(base):P.fromProject(S.project,base);refresh()},'small'))),
   el('div',{class:'designer-group'},el('label',{},'My stencil library'),el('div',{class:'designer-add'},stencilPick,btn('Load',()=>loadStencil(false),'small'),btn('Add layers',()=>loadStencil(true),'small'))),
   el('div',{class:'designer-group'},el('label',{},'Add a layer'),el('div',{class:'designer-add'},piecePick,choose),el('div',{class:'designer-add'},photoPick,btn('Add photo',async()=>{if(photoPick.value)await addPhoto(photoPick.value)},'small'),btn('Upload',()=>file.click(),'small')),file,el('div',{class:'btn-row'},drawToggle,btn('Import artwork / sheet',()=>importArtwork(),'small')),el('div',{class:'btn-row'},btn('AI Prompt Studio',()=>promptStudio(),'small'),btn('Free stencil sources',freeSources,'small')),drawBox),
   saveWrap,saveLibrary,
   hint('The preview folds with the cover. For printed cards, check that each piece fits inside the closed card and dry-fit its mount before gluing.'));
  openModal(body);Promise.all(draft.filter(l=>l.photoId).map(l=>load(l.photoId))).then(()=>{tex.clear();refresh()}).catch(e=>toast(e.message));refresh()
 }
 // Printer units: 100 art units correspond to one inch. PDF canvas is 200 dpi.
 async function kit({S,openModal,closeModal,share,toast}){
  const id=S.project.settings.effect,project=S.project;let front=S.built.byKey.front;
  const layers=P.layersFor(id,project.settings),imgs=new Map(),faceImgs=new Map();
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
  let sheets=[];
  const label=(c,s,x,y,size=17,color='#173e48')=>{c.font=size+'px Arial';c.fillStyle=color;c.fillText(s,x,y,Math.max(20,c.canvas.width/2-x-35))};
  function draw(){
   sheets=[];preview.replaceChildren();
   const size=paper.value==='a4'?[8.27,11.69]:[8.5,11],W=Math.round(size[0]*100),H=Math.round(size[1]*100),m=42;
   function page(heading,sub){
    const c=canvas(W*2,H*2),ctx=c.getContext('2d');ctx.scale(2,2);ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
    label(ctx,'KEEPSAKE  /  '+title.toUpperCase(),m,55,15);label(ctx,heading,m,105,31);label(ctx,sub,m,138,16);
    label(ctx,'Print at 100% • '+(paper.value==='a4'?'A4':'US Letter')+' • Solid = cut   Dashed = fold',m,H-44,16);
    sheets.push({c,ctx,w:size[0],h:size[1]});return ctx
   }
   const cardBuild=KS.build({...project,settings:{...project.settings,paper:project.stencilName?paper.value:project.settings.paper,fold:project.stencilName?foldPick.value:project.settings.fold}});
   front=cardBuild.byKey.front;
   if(includeCard.checked){
    for(const sheet of cardBuild.sheets){
      const scale=200,cv=canvas(Math.round(sheet.w*scale),Math.round(sheet.h*scale)),ctx=cv.getContext('2d');
      KS.drawSheet(ctx,sheet,cardBuild,scale,{preview:false,getImage:(id,f)=>faceImgs.get(id+'|'+(f||'none')),guides:true});
      sheets.push({c:cv,ctx,w:sheet.w,h:sheet.h})
    }
   }
   const c=page('Build your pop-up','You need cardstock, scissors, a ruler and glue.');
   const steps=[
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
   ];steps.forEach((s,i)=>label(c,s,m,184+i*29,19));
   // Top-view geometry, four equal hinged faces.
   const cx=148,cy=530,side=105;
   c.strokeStyle='#183e48';c.lineWidth=4;c.beginPath();c.moveTo(cx,cy-35);c.lineTo(cx,cy+side+36);c.lineTo(cx+side+51,cy+side+36);c.stroke();
   c.strokeStyle='#a87839';c.lineWidth=8;c.strokeRect(cx+4,cy+36,side,side-4);
   label(c,'A',cx-25,cy+100,18);label(c,'B',cx+45,cy+side+63,18);
   label(c,'ART',cx+34,cy+22,18);label(c,'Free face',cx+side+17,cy+94,16);
   label(c,'Top view of a 90° card',m,cy+side+92,17);
   const mock=P.fromProject({...project,settings:{...project.settings,paper:project.stencilName?paper.value:project.settings.paper,fold:project.stencilName?foldPick.value:project.settings.fold}},id,(id,f)=>faceImgs.get(id+'|'+(f||'none')));mock.paperTextures=P.prepare(layers,imgs);
   const pic=canvas(700,525);P.frame(pic.getContext('2d'),mock,id,6);
   c.drawImage(pic,W*.47,490,W*.49,W*.49*.75);
   label(c,'Assembly preview',W*.54,795,17);
   label(c,'Size check',m,H-128,18);c.fillStyle='#173e48';c.fillRect(m,H-108,100,3);label(c,'1 inch',m+114,H-100,16);
   label(c,'Oversize digital layers are scaled to fit; dry-fit before gluing.',m,H-78,16);
   let a=null,y=170,pageNo=1;
   function next(){a=page('Cut-out pieces '+pageNo++,'Numbered art and mount strips go together.');y=167}
   for(const [i,l] of layers.entries()){
    const art=P.art[l.piece],img=imgs.get(l.photoId),ratio=l.piece==='drawn'?l.ratio:art?art.h/art.w:img?clamp(img.height/img.width,.4,1.65):1;
    // Cut-outs scale with the selected folded card. Cap their height to the available page.
    const aw=Math.min(l.size*.83*front.w*100,front.w*94,(front.h-.6)*100/ratio, W-2*m-6, (H-435)/ratio);
    const ah=aw*ratio,depth=clamp(l.depth*front.w*100,36,Math.min(105,(W-2*m-16)/4)), stripW=depth*4,sh=60;
    const rowH=ah+sh+92;
    if(!a||y+rowH>H-90)next();
    label(a,(i+1)+'. '+(art?.title||(l.piece==='drawn'?l.label||'Drawn shape':KS.photos.meta.get(l.photoId)?.name||'Personal photo')),m,y+18,19);
    label(a,'Artwork '+(aw/100).toFixed(2)+' in wide',m,y+41,15);
    const x=m+(W-2*m-aw)/2;
    P.drawPiece(a,l.piece,x,y+51,aw,{image:img,shape:l.shape,outline:outline.checked,cut:true,layer:l});
    const sx=(W-stripW)/2,sy=y+ah+61;
    a.strokeStyle='#1a353d';a.lineWidth=1.25;a.strokeRect(sx,sy,stripW,sh);
    for(let j=0;j<4;j++){
     if(j===0||j===3){a.fillStyle='#e7eee9';a.fillRect(sx+j*depth+1,sy+1,depth-2,sh-2)}
     if(j>0){a.setLineDash([5,4]);a.beginPath();a.moveTo(sx+j*depth,sy);a.lineTo(sx+j*depth,sy+sh);a.stroke();a.setLineDash([])}
     a.save();a.translate(sx+j*depth+depth/2,sy+sh/2);a.font='12px Arial';a.fillStyle='#183e48';a.textAlign='center';a.textBaseline='middle';a.fillText(['GLUE A','ART','FREE','GLUE B'][j],0,0,depth-4);a.restore();
    }
    y+=rowH+11
   }
   sheets.forEach((p,i)=>{const fig=el('figure',{},p.c,el('figcaption',{},'Page '+(i+1)+' / '+sheets.length));preview.append(fig)})
  }
  outline.onchange=draw;includeCard.onchange=draw;paper.onchange=draw;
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
  body.append(head('Paper pop-up kit',closeModal),el('div',{class:'btn-row'},el('label',{class:'studio-field'},'Cutout sheet size',paper),project.stencilName?el('label',{class:'studio-field'},'Card fold',foldPick):null,el('label',{},outline,' Outline only')),el('label',{class:'template-option'},includeCard,' Include printed card pages in PDF'),hint('Custom kit · '+layers.length+' paper '+(layers.length===1?'layer':'layers')+' using the artwork, cut shapes and dimensions from your design.'),preview,save,project.stencilName?null:btn('Save to My stencils',()=>KS.workbench.saveStencilCopy({name:title,base:id,layers:JSON.parse(JSON.stringify(layers))},()=>kit({S,openModal,closeModal,share,toast})),'wide'),btn('Share editable stencil file',()=>KS.workbench.exportDesign('stencil',{id:KS.portable.uid('s'),name:title,base:id,layers:JSON.parse(JSON.stringify(layers)),updated:Date.now()},()=>kit({S,openModal,closeModal,share,toast})),'wide'),hint('Includes a folding guide and numbered pieces with matching mount strips. Swipe through the pages to inspect them. Print at 100% (actual size) using each page’s indicated paper size. The mount is a starting point; dry-fit before attaching.'));
  draw();openModal(body)
 }
 KS.designer={gallery,edit,kit};
})();
