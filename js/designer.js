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
 function edit({S,openModal,closeModal,pushHistory,changed,toast}){
  let base=P.isClassic(S.project.settings.effect)?S.project.settings.effect:'custom',draft=P.layersFor(base,S.project.settings),selected=0;
  const imgs=new Map(),tex=new Map(),preview=canvas(860,640),ctx=preview.getContext('2d');
  let paper=P.sample(base),open=true;
  const body=el('div',{class:'sheet designer-sheet'}),list=el('div',{class:'layer-list'}),controls=el('div',{class:'layer-controls'}),count=el('span',{class:'hint'});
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
      const key=l.piece==='photo'?'photo:'+l.photoId+':'+(l.shape||'rectangle'):l.piece;
      if(!tex.has(key)||l.piece==='photo'&&imgs.has(l.photoId)&&tex.get(key).width===0)tex.set(key,P.texture(l,imgs));
      return {...l,tex:tex.get(key)}
   });
   P.frame(ctx,paper,base,open?6:0)
  }
  const previewWrap=el('div',{class:'designer-preview'},preview);
  const previewBtn=btn('Show closed card',()=>{open=!open;previewBtn.textContent=open?'Show closed card':'Show open card';renderPreview()},'small');
  const add=(l)=>{if(draft.length>=6){toast('Use up to 6 layers in one card.');return}draft.push(l);selected=draft.length-1;refresh()};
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
    input.oninput=()=>{l[key]=Number(input.value);value.textContent=Math.round(l[key]*100)+unit;renderPreview()};
    return el('label',{class:'layer-range'},el('span',{},name,value),input)
  }
  function refresh(){
    count.textContent=draft.length+' of 6 layers';list.replaceChildren();controls.replaceChildren();
    draft.forEach((l,i)=>{
      const k=l.piece==='photo'?'photo:'+l.photoId+':'+(l.shape||'rectangle'):l.piece,sw=canvas(90,90),c=sw.getContext('2d'),a=P.art[l.piece],img=imgs.get(l.photoId),r=a?a.h/a.w:img?clamp(img.height/img.width,.4,1.65):1,w=Math.min(76,76/r);
      P.drawPiece(c,l.piece,(90-w)/2,(90-w*r)/2,w,{image:img,shape:l.shape});
      list.append(el('button',{class:'layer-row'+(i===selected?' on':''),'aria-pressed':i===selected,onclick:()=>{selected=i;refresh()}},sw,el('span',{},(i+1)+'. '+(a?.title||'Personal photo')),el('small',{},i===0?'Back':i===draft.length-1?'Front':'')))
    });
    if(draft[selected]){
      const move=dir=>{const j=selected+dir;if(j<0||j>=draft.length)return;[draft[j],draft[selected]]=[draft[selected],draft[j]];selected=j;refresh()};
      if(draft[selected].piece==='photo'){
        const l=draft[selected],shape=el('select',{'aria-label':'Photo cut shape',onchange:e=>{l.shape=e.target.value;refresh()}},el('option',{value:'rectangle'},'Rectangle'),el('option',{value:'oval'},'Oval'),el('option',{value:'subject'},'Subject outline (transparent PNG)'));
        shape.value=l.shape||'rectangle';controls.append(el('label',{class:'layer-range'},'Photo cut shape',shape))
      }
      controls.append(row('Width','size',.20,1,.01,'%'),row('Left / right','x',-.35,.55,.01,'%'),row('Back / front','y',-.20,.88,.01,'%'),row('Mount depth','depth',.08,.34,.01,'%'),
       el('div',{class:'btn-row'},btn('Move behind',()=>move(-1),'small'),btn('Move forward',()=>move(1),'small'),btn('Remove',()=>{draft.splice(selected,1);selected=Math.max(0,selected-1);refresh()},'small danger')))
    }else controls.append(hint('Add a piece or choose a base design.'));
    renderPreview()
  }
  const apply=btn('Use this pop-up',()=>{
    if(!draft.length){toast('Add at least one layer.');return}
    pushHistory();Object.assign(S.project.settings,{effect:base,popupLayers:JSON.parse(JSON.stringify(draft))});
    closeModal();changed(true);toast('Pop-up updated')
  },'primary wide');
  body.append(head('Pop-up designer',closeModal),previewWrap,el('div',{class:'btn-row'},previewBtn,count),
   el('div',{class:'designer-group'},el('label',{},'Start from a base design'),el('div',{class:'designer-add'},basePick,btn('Load base',()=>{base=basePick.value;draft=P.layersFor(base);selected=0;paper=P.sample(base);refresh()},'small'))),
   el('div',{class:'designer-group'},el('label',{},'Add a layer'),el('div',{class:'designer-add'},piecePick,choose),el('div',{class:'designer-add'},photoPick,btn('Add photo',async()=>{if(photoPick.value)await addPhoto(photoPick.value)},'small'),btn('Upload',()=>file.click(),'small')),file),
   el('h4',{},'Layers · back to front'),list,controls,apply,
   hint('The layout is a digital preview. For paper, fit each piece inside the closed card and attach it to a separate folding mount. Choose rectangle, oval or a simple subject outline for a transparent PNG.'));
  openModal(body);Promise.all(draft.filter(l=>l.photoId).map(l=>load(l.photoId))).then(()=>{tex.clear();refresh()}).catch(e=>toast(e.message));refresh()
 }
 // Printer units: 100 art units correspond to one inch. PDF canvas is 200 dpi.
 async function kit({S,openModal,closeModal,share,toast}){
  const id=S.project.settings.effect,project=S.project,front=S.built.byKey.front;
  const layers=P.layersFor(id,project.settings),imgs=new Map();
  try{for(const l of layers)if(l.photoId&&!imgs.has(l.photoId)){
    const pic=await KS.photos.loadScaled(l.photoId,'none',1600);if(!pic)throw Error('A pop-up photo is missing. Replace it in the designer.');imgs.set(l.photoId,pic)
  }}catch(e){toast(e.message);return}
  const title=P.designs[id].name,body=el('div',{class:'sheet designer-sheet'}),preview=el('div',{class:'kit-pages'}),outline=el('input',{type:'checkbox'}),paper=el('select',{'aria-label':'Paper size'},el('option',{value:'letter'},'US Letter'),el('option',{value:'a4'},'A4'));
  paper.value=project.settings.paper==='a4'?'a4':'letter';
  let sheets=[];
  const label=(c,s,x,y,size=17,color='#173e48')=>{c.font=size+'px Arial';c.fillStyle=color;c.fillText(s,x,y)};
  function draw(){
   sheets=[];preview.replaceChildren();
   const size=paper.value==='a4'?[8.27,11.69]:[8.5,11],W=Math.round(size[0]*100),H=Math.round(size[1]*100),m=42;
   function page(heading,sub){
    const c=canvas(W*2,H*2),ctx=c.getContext('2d');ctx.scale(2,2);ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
    label(ctx,'KEEPSAKE  /  '+title.toUpperCase(),m,55,15);label(ctx,heading,m,105,31);label(ctx,sub,m,138,16);
    label(ctx,'Print at 100% • '+(paper.value==='a4'?'A4':'US Letter')+' • Solid = cut   Dashed = fold',m,H-44,16);
    sheets.push({c,ctx,w:size[0],h:size[1]});return ctx
   }
   const c=page('Build your pop-up','You need cardstock, scissors, a ruler and glue.');
   const steps=[
    '1. Print the main card separately. Fold it at the center.',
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
   const mock=P.sample(id);mock.paperTextures=P.prepare(layers,imgs);
   const pic=canvas(700,525);P.frame(pic.getContext('2d'),mock,id,6);
   c.drawImage(pic,W*.47,490,W*.49,W*.49*.75);
   label(c,'Assembly preview',W*.54,795,17);
   label(c,'Size check',m,H-128,18);c.fillStyle='#173e48';c.fillRect(m,H-108,100,3);label(c,'1 inch',m+114,H-100,16);
   label(c,'Physical placement may need adjustment; dry-fit before gluing.',m,H-78,16);
   let a=null,y=170,pageNo=1;
   function next(){a=page('Cut-out pieces '+pageNo++,'Numbered art and mount strips go together.');y=167}
   for(const [i,l] of layers.entries()){
    const art=P.art[l.piece],img=imgs.get(l.photoId),ratio=art?art.h/art.w:img?clamp(img.height/img.width,.4,1.65):1;
    // Cut-outs scale with the selected folded card. Cap their height to the available page.
    const aw=Math.min(l.size*.83*front.w*100,(front.h-.6)*100/ratio, W-2*m-6, (H-435)/ratio);
    const ah=aw*ratio,depth=clamp(l.depth*front.w*100,36,Math.min(105,(W-2*m-16)/4)), stripW=depth*4,sh=60;
    const rowH=ah+sh+92;
    if(!a||y+rowH>H-90)next();
    label(a,(i+1)+'. '+(art?.title||'Personal photo'),m,y+18,19);
    label(a,'Artwork '+(aw/100).toFixed(2)+' in wide',m,y+41,15);
    const x=m+(W-2*m-aw)/2;
    P.drawPiece(a,l.piece,x,y+51,aw,{image:img,shape:l.shape,outline:outline.checked,cut:true});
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
  outline.onchange=draw;paper.onchange=draw;
  const save=btn('Save or share stencil PDF',async()=>{
   save.disabled=true;
   try{const result=[];for(const p of sheets){const blob=await KS.toBlob(p.c,'image/jpeg',.96);result.push({w:p.w,h:p.h,pxW:p.c.width,pxH:p.c.height,buf:await blob.arrayBuffer()})}
    share([new File([KS.pdf.make(result)],'Keepsake-'+id+'-kit.pdf',{type:'application/pdf'})]);
   }catch(e){toast(e.message)}finally{save.disabled=false}
  },'primary wide');
  body.append(head('Paper pop-up kit',closeModal),el('div',{class:'btn-row'},paper,el('label',{},outline,' Outline only')),preview,save,hint('Includes a folding guide and separately numbered pieces for each layer. Use 100% scaling. The paper mount is a practical starting point; check clearances for your card before attaching.'));
  draw();openModal(body)
 }
 KS.designer={gallery,edit,kit};
})();
