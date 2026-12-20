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
  KS.studio.prompt({openModal,close:back,toast,importAction:importArtwork})
 }
 function freeSources(back=closeModal){
  KS.studio.resources({openModal,close:back,importAction:importArtwork,promptAction:promptStudio})
 }
 function stencilProject(st){
  const d=P.designs[st.base]||P.designs.custom;
  return {id:Q.uid('j'),name:st.name,stencilName:st.name,type:'card',settings:{...KS.DEFAULTS.card,theme:d.theme,front:'art',insideLeft:'art',effect:st.base,popupLayers:Q.clone(st.layers)},content:{'front-title':{text:d.title},'front-sub':{text:d.sub},'inside-msg':{text:d.msg}},extras:{},print:{},updated:Date.now(),thumb:null}
 }
 function editor(st=null){
  const temp=stencilProject(st||{name:'New stencil',base:'custom',layers:P.layersFor('custom')});
  KS.designer.edit({
    S:{project:temp,built:KS.build(temp)},openModal,closeModal:stencils,toast,standalone:true,stencilName:st?.name||'',
    pushHistory:()=>{},changed:()=>{},onApply:async spec=>{
      const record={id:st?.id||Q.uid('s'),...spec,updated:Date.now()};
      await KS.db.put('stencils',record);toast('Stencil saved');await refresh();detail(record)
    }
  })
 }
 function thumbnail(st){
   const layer=st.layers[0],c=h('canvas',{width:100,height:100}),ctx=c.getContext('2d');
   if(!layer)return c;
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
  const list=h('div',{class:'stencil-list'},hint('Loading…')),query=h('input',{type:'search',placeholder:'Search saved stencils',maxlength:100,'aria-label':'Search saved stencils'}),layers=h('select',{'aria-label':'Stencil layer count'},h('option',{value:'all'},'Any layer count'),...[1,2,3,4,5,6].map(n=>h('option',{value:String(n)},n+' layer'+(n===1?'':'s'))),),state=h('p',{class:'hint','aria-live':'polite'});
  layers.value='all';
  makeSheet('My stencil library',h('div',null,h('div',{class:'btn-row'},btn('＋ New stencil',()=>editor(),'primary'),btn('Import stencil',pickFile)),h('div',{class:'btn-row stencil-discover'},btn('Import artwork',()=>importArtwork(1,stencils),'small'),btn('AI Prompt Studio',()=>promptStudio(stencils),'small'),btn('Free sources',()=>freeSources(stencils),'small'),btn('My assets',()=>assets(stencils),'small')),hint('Create reusable paper cutout sets, then use them in any folded card.'),h('div',{class:'stencil-filters'},query,layers),state,list));
  try{
   const rows=(await KS.db.all('stencils')).sort((a,b)=>b.updated-a.updated);
   function show(){
    const q=query.value.trim().toLowerCase(),visible=rows.filter(st=>(layers.value==='all'||st.layers.length===Number(layers.value))&&(!q||[st.name,P.designs[st.base]?.name,...st.layers.map(l=>l.label||P.art[l.piece]?.title||KS.photos.meta.get(l.photoId)?.name||'')].join(' ').toLowerCase().includes(q)));
    list.replaceChildren();state.textContent=rows.length?visible.length+' of '+rows.length+' saved stencils':'';
    if(!rows.length)list.append(h('div',{class:'stencil-empty'},h('b',null,'Your library is ready'),hint('Start with a free paper design, upload an image, or draw an outline.')));
    else if(!visible.length)list.append(h('div',{class:'stencil-empty'},h('b',null,'No matching stencils'),btn('Clear filters',()=>{query.value='';layers.value='all';show()},'small')));
    for(const st of visible)list.append(h('button',{class:'stencil-card',onclick:()=>detail(st)},
     h('span',{class:'stencil-thumb'},thumbnail(st)),h('span',{class:'stencil-info'},h('b',null,st.name),h('small',null,st.layers.length+' layer'+(st.layers.length===1?'':'s')+' · '+P.designs[st.base].name)),h('span',{class:'stencil-chev','aria-hidden':'true'},'›')))
   }
   query.oninput=show;layers.onchange=show;show()
  }catch(e){list.replaceChildren(hint(e.message))}
 }
 async function detail(st){
  const preview=h('canvas',{width:740,height:510}),ctx=preview.getContext('2d'),sample=P.sample(st.base),status=h('p',{class:'hint'},'');
  const body=h('div',null,h('div',{class:'designer-preview'},preview),status,h('h4',null,st.layers.length+' paper layer'+(st.layers.length===1?'':'s')),
   btn('Use in a new card',async()=>{const p=stencilProject(st);delete p.stencilName;p.name=st.name+' card';await KS.db.put('projects',p);closeModal();openProject(p)},'primary wide'),
   btn('Edit stencil',()=>editor(st),'wide'),
   btn('Print stencil PDF',()=>{const p=stencilProject(st);KS.designer.kit({S:{project:p,built:KS.build(p)},openModal,closeModal:()=>detail(st),share,toast})},'wide'),
   btn('Share editable stencil file',()=>exportDesign('stencil',st,()=>detail(st)),'wide'),
   h('div',{class:'btn-row'},btn('Duplicate',async()=>{const c=Q.clone(st);c.id=Q.uid('s');c.name+=' (copy)';c.updated=Date.now();await KS.db.put('stencils',c);refresh();detail(c)},'small'),btn('Delete',async()=>{if(confirm('Delete this stencil? Cards that already use it will keep their own copy.')){await KS.db.del('stencils',st.id);refresh();stencils()}},'small danger')));
  makeSheet(st.name,body,stencils);
  try{
   const imgs=new Map();for(const l of st.layers)if(l.photoId&&!imgs.has(l.photoId)){const img=await KS.photos.loadScaled(l.photoId,'none',900);if(img)imgs.set(l.photoId,img);else status.textContent='An image is missing. Edit the stencil to replace its layer.'}
   sample.paperTextures=P.prepare(st.layers,imgs);P.frame(ctx,sample,st.base,6)
  }catch(e){status.textContent=e.message}
 }
 function saveStencilCopy(spec,back=null){
   const name=h('input',{type:'text',maxlength:120,value:spec.name,'aria-label':'Name your stencil'}),status=h('p',{class:'hint'},'');
   const save=btn('Save stencil',async()=>{const title=name.value.trim();if(!title){status.textContent='Enter a name.';return}save.disabled=true;try{const rec={...Q.clone(spec),id:Q.uid('s'),name:title,updated:Date.now()};await KS.db.put('stencils',rec);await refresh();toast('Saved to My stencils');if(back)back();else detail(rec)}catch(e){status.textContent=e.message;save.disabled=false}},'primary wide');
   makeSheet('Save reusable stencil',h('div',null,h('label',{class:'stencil-name-field'},'Stencil name',name),hint('This stores an independent copy of the paper layers and keeps the source photos in your library.'),status,save),back||closeModal)
 }
 function projectMenu(){
  if(!S.project)return;
  makeSheet('Design files',h('div',null,btn('Share editable design',()=>exportDesign('card',S.project,projectMenu),'primary wide'),btn('Create full backup',()=>exportDesign('backup',null,projectMenu),'wide'),btn('Import Keepsake file',pickFile,'wide'),hint('Editable files include text, artwork and source photos, ready for another Keepsake user to open.')))
 }
 return {exportDesign,toolsMenu,pickFile,stencils,detail,editor,refresh,projectMenu,saveStencilCopy,promptStudio,freeSources,importArtwork,assets};
};
