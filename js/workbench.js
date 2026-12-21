/* Library and file-sharing UI. All data is local unless the user deliberately shares a file. */
KS.workbenchInit=({S,h,btn,openModal,closeModal,toast,share,saveNow,showHome,openProject,pushHistory,changed})=>{
 const Q=KS.portable,P=KS.paper;
 const head=(title,close=closeModal)=>h('div',{class:'sheet-head'},h('h3',null,title),btn('Close',close,'small'));
 const hint=t=>h('p',{class:'hint'},t);
 const makeSheet=(title,content,close=closeModal)=>openModal(h('div',{class:'sheet workspace-sheet'},head(title,close),content));
 const mb=n=>n<1024*1024?Math.max(1,Math.round(n/1024))+' KB':(n/1024/1024).toFixed(1)+' MB';
 const download=file=>{const url=URL.createObjectURL(file),a=h('a',{href:url,download:file.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
 function shareFile(file){
   if(navigator.canShare?.({files:[file]})){
     navigator.share({files:[file],title:'Keepsake design'}).catch(e=>{if(e.name!=='AbortError')download(file)})
   }else download(file)
 }
 async function exportDesign(kind,selection=null,back=null){
   const title=kind==='backup'?'Full backup':kind==='stencil'?'Share editable stencil':'Share editable design';
   const message=h('p',{class:'file-status','aria-live':'polite'},'Preparing your file…'),body=h('div',null,message);
   makeSheet(title,body,back||closeModal);
   try{
     if(S.project&&kind==='backup')await saveNow();
     const result=await Q.exportFile(kind,selection);
     const file=result.file;
     body.replaceChildren(h('div',{class:'file-ready'},h('span',{class:'file-symbol'},'↓'),h('div',null,h('b',null,file.name),h('small',null,mb(file.size)+' · Editable Keepsake file'))),
       result.missing?hint('Some previously deleted photos were unavailable. Empty slots or remaining pop-up layers were preserved in the file.'):null,
       kind==='backup'?hint('Includes every saved project, stencil and library photo. Keep a copy in Files, iCloud Drive, or another safe place.'):hint('Includes editable artwork and source images. To open this file, your recipient can choose Backup & import → Choose file in Keepsake.'),
       btn('Share or save file',()=>shareFile(file),'primary wide'),btn('Download file',()=>download(file),'wide'),
       hint('Files may contain personal images and messages. Anyone who receives a copy can open them.'));
   }catch(e){message.textContent=e.message;message.classList.add('warn')}
 }
 const picker=h('input',{type:'file',accept:'.json,.keepsake,.kscard,.ksstencil,.ksbackup,application/json',hidden:true,'aria-label':'Import a Keepsake file'});
 document.body.append(picker);
 function pickFile(){picker.value='';picker.click()}
 picker.onchange=async()=>{
  const f=picker.files[0];if(!f)return;
  const status=h('p',{class:'file-status','aria-live':'polite'},'Reading '+f.name+'…'),body=h('div',null,status);
  makeSheet('Import Keepsake file',body);
  try{
   const d=await Q.read(f);
   const summary=h('div',{class:'file-ready'},h('span',{class:'file-symbol'},'＋'),h('div',null,h('b',null,f.name),h('small',null,mb(f.size)+' · '+(d.kind==='backup'?'Full backup':d.kind==='stencil'?'Stencil':'Design'))));
   const stats=h('div',{class:'import-stats'},...[[d.projects.length,'Projects'],[d.stencils.length,'Stencils'],[d.photos.length,'Photos']].map(([v,label])=>h('div',null,h('b',null,v),h('small',null,label))));
   const list=h('div',{class:'import-names'},...d.projects.slice(0,5).map(p=>h('div',null,p.name)),...d.stencils.slice(0,5).map(p=>h('div',null,p.name)));
   const act=btn(d.kind==='backup'?'Restore as new copies':'Import copy',async()=>{
     act.disabled=true;status.textContent='Preparing import…';
     try{
      if(S.project)await saveNow();
      const result=await Q.restore(d,msg=>status.textContent=msg);
      closeModal();
      await showHome();
      toast('Imported '+result.projects.length+' project(s), '+result.stencils.length+' stencil(s), '+result.photos+' photo(s).',4500);
      if(d.kind==='card'&&result.projects[0])openProject(result.projects[0]);else if(d.kind==='stencil'&&result.stencils[0])detail(result.stencils[0]);else document.querySelector('#projects').scrollIntoView({behavior:'smooth'})
     }catch(e){status.textContent=e.message;status.classList.add('warn');act.disabled=false}
   },'primary wide');
   status.textContent='';
   body.replaceChildren(summary,stats,list,hint('Imported items are added as new copies. Your existing cards, stencils and photos are kept.'),status,act,btn('Cancel',closeModal,'wide'));
  }catch(e){status.textContent=e.message;status.classList.add('warn');body.append(btn('Choose another file',pickFile,'primary wide'))}
 };
 async function toolsMenu(){
  const count=h('p',{class:'hint'},'Checking your library…');
  makeSheet('Backup & import',h('div',null,
    h('div',{class:'file-tool'},h('div',null,h('b',null,'Import a design'),h('p',null,'Open a card, stencil, or complete Keepsake backup.')),btn('Choose file',pickFile,'primary small')),
    h('div',{class:'file-tool'},h('div',null,h('b',null,'Back up everything'),h('p',null,'Save editable projects, stencils and original library photos together.')),btn('Create backup',()=>exportDesign('backup',null,toolsMenu),'small')),
    count,hint('Backups are manual and stored wherever you save them. They do not sync between devices automatically.')));
  try{const [a,b,c]=await Promise.all([KS.db.all('projects'),KS.db.all('stencils'),KS.db.all('meta')]);count.textContent=a.length+' projects · '+b.length+' stencils · '+c.length+' photos'}catch(e){count.textContent=e.message}
 }
 function importArtwork(layout=1,back=stencils,suggestions=null,initialFiles=[]){
  KS.studio.importer({openModal,close:back,toast,layout,suggestions,initialFiles,onImport:async({name,layers})=>{
    const st={id:Q.uid('s'),name,base:'custom',layers,updated:Date.now()};
    await KS.db.put('stencils',st);await refresh();detail(st)
  }})
 }
 function promptStudio(back=closeModal){
  KS.studio.prompt({openModal,close:back,toast,importAction:importArtwork,artworkAction:(kind,name,returnToPrompt)=>artworkEditor({name:(name||'New artwork set').slice(0,120),base:'custom',layers:[],artwork:{borders:[],panels:{}}},returnToPrompt)})
 }
 function freeSources(back=closeModal){
  KS.studio.resources({openModal,close:back,importAction:importArtwork,promptAction:promptStudio})
 }
 function stencilProject(st){
  const d=P.designs[st.base]||P.designs.custom;
  const pr={id:Q.uid('j'),name:st.name,stencilName:st.name,type:'card',settings:{...KS.DEFAULTS.card,theme:d.theme,front:'art',insideLeft:'art',effect:st.base,popupLayers:Q.clone(st.layers)},content:{'front-title':{text:d.title},'front-sub':{text:d.sub},'inside-msg':{text:d.msg}},extras:{},print:{},updated:Date.now(),thumb:null};
  const a=st.artwork;if(a){
   const photo=(id,fit='contain')=>({id,fit,zoom:1,px:0,py:0,r:0,filter:'none'});
   pr.settings.insideLeft='blank';pr.settings.templateHidden=['inside:art','back:art','front:art','front:text'];
   pr.settings.front=a.cover?'cover':'text';
   if(a.cover){pr.content['front-cover']={photo:photo(a.cover,a.fit||'contain')};pr.settings.coverInset=a.inset||0}
   if(a.panels?.['inside-right'])pr.content['inside-msg'].box={fx:.59,fy:.17,fw:.32,fh:.66,rot:0};
   if(a.panels?.back)pr.content['back-text']={box:{fx:.18,fy:.70,fw:.64,fh:.13,rot:0}};
   for(const [panel,id] of Object.entries(a.panels||{})){
    pr.settings.cardDecor??={};pr.settings.cardDecor[panel]={...KS.decorDefault,...(a.borderLayouts?.[panel]?{imageLayout:Q.clone(a.borderLayouts[panel])}:{})};pr.content['border-'+panel]={photo:photo(id)}
   }
  }
  return pr
 }
 function editor(st=null){
  const temp=stencilProject(st||{name:'New stencil',base:'custom',layers:P.layersFor('custom')});
  KS.designer.edit({
    S:{project:temp,built:KS.build(temp)},openModal,closeModal:stencils,toast,standalone:true,stencilName:st?.name||'',
    pushHistory:()=>{},changed:()=>{},onApply:async spec=>{
      const record={...st,id:st?.id||Q.uid('s'),...spec,updated:Date.now()};
      await KS.db.put('stencils',record);toast('Stencil saved');await refresh();detail(record)
    }
  })
 }
 function thumbnail(st){
   const layer=st.layers[0],c=h('canvas',{width:100,height:100}),ctx=c.getContext('2d');
   if(!layer){const id=st.artwork?.cover||st.artwork?.borders?.[0];return id&&KS.photos.has(id)?h('img',{src:KS.photos.thumbURL(id),alt:''}):c;}
   const a=P.art[layer.piece],r=layer.piece==='drawn'?layer.ratio:a?a.h/a.w:1,w=Math.min(86,86/r);
   if(layer.piece==='photo'){
     const url=KS.photos.thumbURL(layer.photoId);if(url)return h('img',{src:url,alt:''})
   }
   P.drawPiece(ctx,layer.piece,(100-w)/2,(100-w*r)/2,w,{layer});return c
 }
 function assets(back=closeModal){
  KS.photoAssets.pick({openModal,close:back,toast,title:'My assets',actionLabel:'Create stencil pack',onChoose:async(ids,action,returnToAssets)=>{
   const metas=ids.map(id=>KS.photos.meta.get(id));if(metas.some(m=>!m))throw Error('One of these assets is missing.');
   saveStencilCopy({name:'New stencil pack',base:'custom',layers:KS.studio.newLayers(metas.map(meta=>({meta})))},returnToAssets)
  },onEdit:async(ids,action,returnToAssets)=>{
   const files=[];
   for(const id of ids){const p=await KS.db.get('photos',id),m=KS.photos.meta.get(id);if(!p||!m)throw Error('One of these assets is missing.');files.push(new File([p.data],m.name||'Artwork',{type:p.type}))}
   importArtwork('auto',returnToAssets,null,files)
  }})
 }
 async function refresh(){
   const node=document.querySelector('#stencilCount'),assets=document.querySelector('#assetCount');if(assets)assets.textContent=KS.photos.list().length?KS.photos.list().length+' saved':'Reusable artwork';if(!node)return;
   try{const all=await KS.db.all('stencils');node.textContent=all.length?(all.length+' saved'):'Make your first';}catch{node.textContent='Library'}
 }
 async function stencils(){
  const list=h('div',{class:'stencil-list'},hint('Loading…')),query=h('input',{type:'search',placeholder:'Search saved stencils',maxlength:100,'aria-label':'Search saved stencils'}),layers=h('select',{'aria-label':'Stencil layer count'},h('option',{value:'all'},'Any layer count'),...[0,1,2,3,4,5,6].map(n=>h('option',{value:String(n)},n+' layer'+(n===1?'':'s'))),),state=h('p',{class:'hint','aria-live':'polite'});
  layers.value='all';
  makeSheet('My stencil library',h('div',null,h('div',{class:'btn-row'},btn('＋ New stencil',()=>editor(),'primary'),btn('New artwork set',()=>artworkEditor(null,stencils),'small'),btn('Import stencil',pickFile)),h('div',{class:'btn-row stencil-discover'},btn('Import artwork',()=>importArtwork(1,stencils),'small'),btn('AI Prompt Studio',()=>promptStudio(stencils),'small'),btn('Free sources',()=>freeSources(stencils),'small'),btn('My assets',()=>assets(stencils),'small')),hint('Create reusable paper cutouts, full covers and border sets, then use them in any folded card.'),btn('Vintage Christmas border collection',()=>artworkEditor(null,stencils,true),'wide small'),h('div',{class:'stencil-filters'},query,layers),state,list));
  try{
   const rows=(await KS.db.all('stencils')).sort((a,b)=>b.updated-a.updated);
   function show(){
    const q=query.value.trim().toLowerCase(),visible=rows.filter(st=>(layers.value==='all'||st.layers.length===Number(layers.value))&&(!q||[st.name,P.designs[st.base]?.name,...st.layers.map(l=>l.label||P.art[l.piece]?.title||KS.photos.meta.get(l.photoId)?.name||''),...(st.artwork?.borders||[]).map(id=>KS.photos.meta.get(id)?.name||'')].join(' ').toLowerCase().includes(q)));
    list.replaceChildren();state.textContent=rows.length?visible.length+' of '+rows.length+' saved stencils':'';
    if(!rows.length)list.append(h('div',{class:'stencil-empty'},h('b',null,'Your library is ready'),hint('Start with a free paper design, upload an image, or draw an outline.')));
    else if(!visible.length)list.append(h('div',{class:'stencil-empty'},h('b',null,'No matching stencils'),btn('Clear filters',()=>{query.value='';layers.value='all';show()},'small')));
    for(const st of visible)list.append(h('button',{class:'stencil-card',onclick:()=>detail(st)},
     h('span',{class:'stencil-thumb'},thumbnail(st)),h('span',{class:'stencil-info'},h('b',null,st.name),h('small',null,st.layers.length+' layer'+(st.layers.length===1?'':'s')+(st.artwork?' · '+(st.artwork.cover?'Cover · ':'')+st.artwork.borders.length+' borders':' · '+P.designs[st.base].name))),h('span',{class:'stencil-chev','aria-hidden':'true'},'›')))
   }
   query.oninput=show;layers.onchange=show;show()
  }catch(e){list.replaceChildren(hint(e.message))}
 }
 async function detail(st){
  const preview=h('canvas',{width:740,height:510}),ctx=preview.getContext('2d'),sample=P.sample(st.base),status=h('p',{class:'hint'},'');
  const body=h('div',null,h('div',{class:'designer-preview'},preview),status,h('h4',null,st.layers.length+' paper layer'+(st.layers.length===1?'':'s')),st.artwork?h('div',{class:'artwork-summary'},h('b',null,(st.artwork.cover?'Cover · ':'')+st.artwork.borders.length+' matching border(s)'),h('div',{class:'set-thumbnails'},...[st.artwork.cover,...st.artwork.borders].filter(id=>id&&KS.photos.has(id)).map(id=>h('img',{src:KS.photos.thumbURL(id),alt:KS.photos.meta.get(id)?.name||'Artwork'})))):null,
   btn('Use in a new card',async()=>{const p=stencilProject(st);delete p.stencilName;p.name=st.name+' card';await KS.db.put('projects',p);closeModal();openProject(p)},'primary wide'),
   btn('Edit stencil',()=>editor(st),'wide'),btn('Edit cover & borders',()=>artworkEditor(st,()=>detail(st)),'wide'),
   st.layers.length?btn('Print stencil PDF',()=>{const p=stencilProject(st);KS.designer.kit({S:{project:p,built:KS.build(p)},openModal,closeModal:()=>detail(st),share,toast})},'wide'):null,
   btn('Share editable stencil file',()=>exportDesign('stencil',st,()=>detail(st)),'wide'),
   h('div',{class:'btn-row'},btn('Duplicate',async()=>{const c=Q.clone(st);c.id=Q.uid('s');c.name+=' (copy)';c.updated=Date.now();await KS.db.put('stencils',c);refresh();detail(c)},'small'),btn('Delete',async()=>{if(confirm('Delete this stencil? Cards that already use it will keep their own copy.')){await KS.db.del('stencils',st.id);refresh();stencils()}},'small danger')));
  makeSheet(st.name,body,stencils);
  try{
   const imgs=new Map();for(const l of st.layers)if(l.photoId&&!imgs.has(l.photoId)){const img=await KS.photos.loadScaled(l.photoId,'none',900);if(img)imgs.set(l.photoId,img);else status.textContent='An image is missing. Edit the stencil to replace its layer.'}
   let scene=sample;
   if(st.artwork){const pr=stencilProject(st),faces=new Map();for(const id of Q.refsStencil(st))if(id&&!faces.has(id)){const img=await KS.photos.loadScaled(id,'none',1000);if(img)faces.set(id,img)}scene=P.fromProject(pr,st.base,id=>faces.get(id))}
   scene.paperTextures=P.prepare(st.layers,imgs);P.frame(ctx,scene,st.base,6)
  }catch(e){status.textContent=e.message}
 }
 function fromCard(pr){
  const cover=pr.content['front-cover']?.photo||pr.content['front-photo']?.photo,panels={},borderLayouts={};
  for(const k of Object.keys(KS.cardDecorPanels)){const p=pr.content['border-'+k]?.photo,id=p?.id;if(id&&KS.photos.has(id)){panels[k]=id;const layout=pr.settings.cardDecor?.[k]?.imageLayout;borderLayouts[k]={...KS.borderImageLayout(layout),fit:KS.borderImageFit(p,layout),layer:KS.borderImageLayer(p,layout)}}}
  return {name:(pr.name+' set').slice(0,120),base:P.isClassic(pr.settings.effect)?pr.settings.effect:'custom',layers:Q.clone(P.isClassic(pr.settings.effect)?P.layersFor(pr.settings.effect,pr.settings):[]),artwork:{...(cover?.id&&KS.photos.has(cover.id)?{cover:cover.id,fit:cover.fit||'contain',inset:pr.settings.coverInset||0}:{}),borders:[...new Set(Object.values(panels))],panels,borderLayouts}}
 }
 function artworkEditor(record=null,back=stencils,examples=false){
  const st=record?Q.clone(record):{name:'New artwork set',base:'custom',layers:[]},a=st.artwork||{borders:[],panels:{}};
  a.borders=(a.borders||[]).filter(id=>KS.photos.has(id));a.panels=a.panels||{};for(const k of Object.keys(a.panels))if(!a.borders.includes(a.panels[k]))delete a.panels[k];
  if(a.cover&&!KS.photos.has(a.cover))delete a.cover;
  const name=h('input',{type:'text',maxlength:120,value:st.name,'aria-label':'Artwork set name'}),content=h('div',{class:'set-editor-content'}),status=h('p',{class:'hint','aria-live':'polite'}),body=h('div',{class:'sheet studio-sheet artwork-set-sheet'});
  let busy=false;
  const artName=id=>KS.photos.meta.get(id)?.name||'Saved artwork';
  const image=id=>id&&KS.photos.has(id)?h('img',{src:KS.photos.thumbURL(id),alt:artName(id)}):h('div',{class:'set-placeholder'},'No artwork');
  const addBorders=ids=>{a.borders=[...new Set([...a.borders,...ids])].slice(0,24);if(!a.panels['inside-left'])a.panels['inside-left']=a.borders[0];if(!a.panels['inside-right'])a.panels['inside-right']=a.borders[0];if(!a.panels.back)a.panels.back=a.borders[1]||a.borders[0]};
  function reopen(){openModal(body,back);render()}
  function chooseCover(){KS.photoAssets.pick({openModal,close:reopen,toast,title:'Choose full card front',actionLabel:'Use as cover',limit:1,initialIds:a.cover?[a.cover]:[],onChoose:async ids=>{a.cover=ids[0];a.fit='contain';reopen()}})}
  function chooseBorders(){KS.photoAssets.pick({openModal,close:reopen,toast,title:'Choose matching border images',actionLabel:'Add to set',limit:Math.max(1,24-a.borders.length),onChoose:async ids=>{addBorders(ids);reopen()}})}
  function chooseLayers(){KS.photoAssets.pick({openModal,close:reopen,toast,title:'Choose pop-up pieces',actionLabel:'Add pop-up pieces',limit:Math.max(1,6-st.layers.length),onChoose:async ids=>{st.layers.push(...KS.studio.newLayers(ids.map(id=>({meta:KS.photos.meta.get(id)}))));st.layers=st.layers.slice(0,6);reopen()}})}
  const upload=h('input',{type:'file',accept:'image/*',hidden:true,'aria-label':'Choose border sheet'});
  upload.onchange=async()=>{
   const file=upload.files[0];upload.value='';if(!file)return;
   try {
    const src=await KS.studio.decode(file,3000);
    KS.slice.edit({source:src,regions:KS.slice.detect(src),openModal,close:reopen,title:'Slice complete border frames',onApply:async regions=>{
     if(regions.length>24-a.borders.length)throw Error('Choose fewer frames; a set can contain up to 24 borders.');
     const pieces=KS.studio.splitRegions(src,regions,false),r=await KS.studio.persistPieces(pieces,pieces.map((_,i)=>(file.name.replace(/\.[^.]+$/,'')+' · Border '+(i+1)).slice(0,120)));
     addBorders(r.meta.map(m=>m.id));reopen();toast('Border frames saved to My assets.')
    }})
   }catch(e){status.textContent=e.message}
  };
  async function loadExamples(){
   if(busy)return;busy=true;status.textContent='Importing the seven vintage Christmas frames…';render();
   try{
    const sources=[
     ['vintage-sheet.jpg',[[31,60,382,711],[434,58,377,711],[835,65,383,704]],['Evergreen bells','Gilded star arch','Christmas ribbon banner']],
     ['ornate-frame.jpg',[[24,22,785,1208]],['Ornate Christmas greeting']],
     ['parchment-sheet.jpg',[[25,145,382,544],[433,145,382,544],[841,145,383,544]],['Parchment ribbon','Parchment star','Gilded Christmas scroll']]
    ];
    if(a.borders.length>17)throw Error('Leave room for seven more borders.');
    const ids=[];
    for(const [file,boxes,names] of sources){
     const existing=names.map(n=>KS.photos.list().find(m=>m.name===n)?.id);
     if(existing.every(Boolean)){ids.push(...existing);continue}
     const resp=await fetch('art/frames/'+file);if(!resp.ok)throw Error('Border collection unavailable.');
     const src=await KS.studio.decode(await resp.blob(),3000);
     const regions=boxes.map(([x,y,w,h])=>({x,y,w,h}));
     const r=await KS.studio.persistPieces(KS.studio.splitRegions(src,regions,false),names);
     ids.push(...r.meta.map(m=>m.id));
    }
    addBorders(ids);if(!record&&name.value==='New artwork set')name.value='Vintage Christmas borders';
    if(!a.panels.front)a.panels.front=ids[3];a.panels['inside-left']=ids[4];a.panels['inside-right']=ids[5];a.panels.back=ids[6];
    status.textContent='Seven individual border assets ready to assign.';toast('Vintage borders saved to My assets.')
   }catch(e){status.textContent=e.message}finally{busy=false;render()}
  }
  const save=btn('Save artwork set',async()=>{
    if(busy)return;
    if(!name.value.trim()){status.textContent='Name your artwork set.';return}
    if(!a.cover&&!a.borders.length&&!st.layers.length){status.textContent='Add a cover, border or pop-up piece first.';return}
    busy=true;render();
    try{const rec={id:st.id||Q.uid('s'),name:name.value.trim(),base:st.base||'custom',layers:st.layers,artwork:a,updated:Date.now()};await KS.db.put('stencils',rec);await refresh();toast('Artwork set saved');detail(rec)}catch(e){status.textContent=e.message;busy=false;render()}
  },'primary wide');
  const pick=(label,value,change)=>{const n=h('select',{'aria-label':label,onchange:e=>change(e.target.value)},h('option',{value:''},'None'),...a.borders.map(id=>h('option',{value:id},artName(id))));n.value=value||'';return h('label',{class:'studio-field'},label,n)};
  function render(){
   content.replaceChildren(
    h('div',{class:'set-section'},h('h4',null,'Full card front'),h('div',{class:'set-cover-row'},image(a.cover),h('div',null,btn(a.cover?'Replace cover':'Choose cover',chooseCover,'small'),a.cover?btn('Remove cover',()=>{delete a.cover;render()},'small danger'):null)),hint('This stays flat on the front of the card, not in the pop-up.')),
    h('div',{class:'set-section'},h('h4',null,'Matching borders · '+a.borders.length+' of 24'),h('div',{class:'btn-row'},btn('Choose saved borders',chooseBorders,'small'),btn('Import & slice border sheet',()=>upload.click(),'small')),btn('Add vintage Christmas borders',loadExamples,'wide small'),
     h('div',{class:'set-border-grid'},...a.borders.map(id=>h('div',{class:'set-border-tile'},image(id),h('small',null,artName(id)),btn('Remove',()=>{a.borders=a.borders.filter(x=>x!==id);for(const k of Object.keys(a.panels))if(a.panels[k]===id)delete a.panels[k];render()},'small danger')))),
     a.borders.length?h('div',{class:'set-panel-grid'},...Object.entries(KS.cardDecorPanels).map(([key,label])=>pick(label+' border',a.panels[key],id=>{if(id)a.panels[key]=id;else delete a.panels[key]}))):null,
     hint('Assign each complete border to a page. All variants remain saved even if not assigned. Borders sit behind text; a finished cover takes precedence over its front border.')),
    h('div',{class:'set-section'},h('h4',null,'Pop-up pieces · '+st.layers.length+' of 6'),h('div',{class:'set-thumbnails'},...st.layers.map(l=>l.photoId?image(l.photoId):h('div',{class:'set-placeholder'},P.art[l.piece]?.title||l.piece))),st.layers.length<6?btn('Add pop-up artwork',chooseLayers,'small'):null,st.layers.length?btn('Clear pop-up pieces',()=>{st.layers=[];render()},'small danger'):null,hint('Save the set, then use Edit stencil to adjust the pop-up mounts and placement.')));
   for(const b of content.querySelectorAll('button'))b.disabled=busy;save.disabled=busy;
  }
  body.append(head('Artwork set',back),h('label',{class:'studio-field'},'Set name',name),upload,content,status,save);
  reopen();if(examples)loadExamples()
 }
 function saveStencilCopy(spec,back=null){
   const name=h('input',{type:'text',maxlength:120,value:spec.name,'aria-label':'Name your stencil'}),status=h('p',{class:'hint'},'');
   const save=btn('Save stencil',async()=>{const title=name.value.trim();if(!title){status.textContent='Enter a name.';return}save.disabled=true;try{const rec={...Q.clone(spec),id:Q.uid('s'),name:title,updated:Date.now()};await KS.db.put('stencils',rec);await refresh();toast('Saved to My stencils');if(back)back();else detail(rec)}catch(e){status.textContent=e.message;save.disabled=false}},'primary wide');
   makeSheet('Save reusable stencil',h('div',null,h('label',{class:'stencil-name-field'},'Stencil name',name),hint('This stores an independent copy of the paper layers and keeps the source photos in your library.'),status,save),back||closeModal)
 }
 function projectMenu(){
  if(!S.project)return;
  makeSheet('Design files',h('div',null,btn('Share editable design',()=>exportDesign('card',S.project,projectMenu),'primary wide'),btn('Save card as artwork set',()=>artworkEditor(fromCard(S.project),projectMenu),'wide'),btn('Create full backup',()=>exportDesign('backup',null,projectMenu),'wide'),btn('Import Keepsake file',pickFile,'wide'),hint('Editable files include text, artwork and source photos, ready for another Keepsake user to open.')))
 }
 return {exportDesign,toolsMenu,pickFile,stencils,detail,editor,refresh,projectMenu,saveStencilCopy,promptStudio,freeSources,importArtwork,assets};
};
