/* Keepsake AI Prompt Studio, free art directory and local image sheet importer.
   No generation provider, API key, remote image upload or network request is required. */
(()=>{
 const el=(tag,attrs={},...children)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){if(v==null||v===false)continue;if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k==='value')n.value=v;else n.setAttribute(k,v===true?'':v)}for(const c of children.flat(8))if(c!==null&&c!==undefined&&c!==false)n.append(c.nodeType?c:document.createTextNode(c));return n};
 const btn=(t,f,cls='')=>el('button',{type:'button',class:'btn '+cls,onclick:f},t);
 const hint=t=>el('p',{class:'hint'},t);
 const link=(title,url,cls='btn small')=>el('a',{class:cls,href:url,target:'_blank',rel:'noopener noreferrer'},title);
 const field=(title,input)=>el('label',{class:'studio-field'},el('span',null,title),input);
 const select=(options,value,label)=>{const s=el('select',{'aria-label':label},options.map(([k,v])=>el('option',{value:k},v)));s.value=value;return s};
 const sheet=(title,close,...content)=>el('div',{class:'sheet studio-sheet'},el('div',{class:'sheet-head'},el('h3',null,title),btn('Close',close,'small')),...content);
 const canvas=(w,h)=>el('canvas',{width:w,height:h});
 const grid={1:[1,1],2:[2,1],3:[3,1],4:[2,2],5:[3,2],6:[3,2]};
 const counts=[[1,'1 cutout'],[2,'2 cutouts · 2 × 1'],[3,'3 cutouts · 3 × 1'],[4,'4 cutouts · 2 × 2'],[5,'5 cutouts · 3 × 2 (1 blank)'],[6,'6 cutouts · 3 × 2']].map(([k,v])=>[String(k),v]);
 const themes={
  Birthday:{scene:'A festive birthday celebration',layers:['A tall decorative balloon arch and confetti garland','A tiered birthday cake with candles on a level base','A cluster of wrapped gifts and bows','Party hats, stars and a small gift','A bunch of balloons on connected ribbons','A festive cluster of cupcakes'],palette:'navy, coral, gold and cream'},
  Christmas:{scene:'A cozy winter Christmas village',layers:['A snowy evergreen forest and glowing star','A picturesque chalet with snowy roof and lit windows','Decorated fir trees with presents on snow','A snowman and glowing lantern on a snowy base','A wreath and ribbon with berries','A small sleigh filled with gifts'],palette:'evergreen, warm red, ivory and gold'},
  Nativity:{scene:'The Nativity of Christ at Bethlehem',layers:['Bethlehem hillside below a luminous golden star','A rustic stable with palm trees on connected ground','Mary and Joseph with infant Jesus in a manger','Wise men with gifts, a shepherd and sheep','A golden angel with wings and a connected base','An olive branch and lambs on rocky ground'],palette:'midnight blue, gold, warm earth, ivory and teal'},
  'Valentine’s Day':{scene:'An elegant romantic garden',layers:['A curved garden arch covered in roses and leaves','A large folded heart with floral decoration','A romantic bouquet on a connected base','Two lovebirds among flowers','A gift with ribbon','A smaller cluster of roses'],palette:'burgundy, dusty rose, sage and ivory'},
  Anniversary:{scene:'An elegant anniversary celebration',layers:['A decorative arch of greenery with tiny lights','Two champagne glasses and flowers on a connected base','An arrangement of roses and ribbon','A gift and heart-shaped accents','A pair of intertwined hearts','A small floral cluster'],palette:'deep green, champagne gold and ivory'},
  Wedding:{scene:'A timeless wedding garden',layers:['A garden arch with greenery and flowers','An elegant wedding cake and stand','A floral arrangement on a connected base','A pair of rings resting on a small ribbon display','A wedding bouquet','A cluster of delicate flowers'],palette:'ivory, soft green and antique gold'},
  Easter:{scene:'A cheerful spring Easter garden',layers:['Spring blossoms and a distant sunny garden','A decorated Easter basket','A rabbit among flowers','Painted eggs on grass','Butterflies attached to a flower cluster','A small spring bouquet'],palette:'sage, pale blue, golden yellow and lavender'},
  'Thank you':{scene:'A beautiful botanical thank-you card',layers:['A leafy botanical arch','A tall bouquet of wildflowers','A potted plant with blossoms','A cluster of flowers and a ribbon','A butterfly on a leaf','A smaller bouquet'],palette:'forest green, cream, ochre and muted coral'},
  Custom:{scene:'My original paper pop-up scene',layers:['A tall background silhouette','The main scene centerpiece','An accent on a connected base','A foreground detail','A complementary small object','A second foreground detail'],palette:'coordinated colors of my choice'}
 };
 const styles=[['storybook','Vintage storybook watercolor'],['paper','Textured layered paper craft'],['modern','Clean modern vector'],['botanical','Detailed botanical illustration'],['realistic','Realistic painted illustration'],['comic','Playful cartoon'],['engraved','Vintage engraved illustration'],['minimal','Minimal geometric artwork'],['custom','Custom style']];
 const styleText={storybook:'richly detailed vintage storybook watercolor and gouache, subtle painted texture and warm highlights',paper:'handmade textured paper-cut illustration, with layered-looking color shapes but flat artwork',modern:'clean modern vector illustration with smooth solid color regions',botanical:'finely detailed classical botanical illustration',realistic:'realistic hand-painted illustration with defined contours and dimensional shading within the art',comic:'playful cartoon illustration with confident outlines and colorful shapes',engraved:'vintage engraved illustration with crisp fine lines',minimal:'minimal geometric illustration with simple distinct forms'};
 const layoutText=n=>{const [c,r]=grid[n];return n===1?'one centered cutout':c+' columns × '+r+' rows, '+n+' cutouts'+(n===5?' (bottom-right cell blank)':' in equal-sized cells')};
 function makePrompt({scene,occasion,style,palette,output,difficulty,count,layers,mode='sheet',index=0,notes=''}) {
  const single=mode==='individual',n=single?1:count,subjects=single?[layers[index]]:layers;
  const medium=output==='outline'?'Black clean outline drawing on a white interior, no grayscale shading or texture. Keep closed drawable contours; clear black outer boundary.':output==='silhouette'?'Solid black silhouette, no interior detail, crisp edges.':`Full-color artwork in a consistent palette: ${palette||'coordinated colors'}. Art style: ${style}.`;
  const construction=difficulty==='easy'?'Keep large broad shapes and very few small protrusions; suitable for hand cutting with ordinary scissors.':difficulty==='deluxe'?'Allow sophisticated detail INSIDE the silhouette and a moderately intricate outside contour, but avoid fragile hair-thin bridges or isolated specks.':'Balance fine illustrative detail with a reasonably simple outer edge that can be cut with scissors.';
  const [cols,rows]=grid[n];
  const specification=subjects.map((s,i)=>`${n===1?'Subject':('Row '+(Math.floor(i/cols)+1)+', column '+(i%cols+1))}: ${s||'A complementary connected detail for the scene'}`).join('\n');
  return `Create original printable flat artwork for a traditional paper pop-up greeting card. Occasion: ${occasion}. Scene: ${scene||'an original coordinated scene'}.\n\nOUTPUT: ${n===1?'One individual cutout on its own image.':`One contact sheet, with ${cols} equal-width columns and ${rows} equal-height rows in a strictly aligned grid. Exactly ${n} separate illustrations; read left to right, top to bottom. Each illustration must fit completely within its own grid cell.${n===5?' Leave row 2, column 3 completely blank.':''}`} ${n===1?'Center the entire illustration.':'Use generous clear space between cells; no printed grid lines.'}\n\n${specification}\n\n${medium}\n${construction}\n\nEach cutout must be a flat FRONT-FACING orthographic illustration, completely visible, with a single connected, easy-to-cut silhouette and a broad, fairly level lower edge for attaching to a separate folding paper mount. Preserve the whole shape. Leave at least 8% clear margin INSIDE EACH GRID CELL around every cutout, especially along every shared horizontal and vertical cell boundary. All gutters must be completely blank from edge to edge. Use genuine transparent background (alpha channel, preferably PNG), or a solid plain white background if transparency is unavailable. No checkerboard graphic, no cast shadow outside the silhouette, no overlap between pieces, no text, labels, numbers, logos, watermarks, card mockup, perspective photo, cut-line guesses or printed glue tabs. High resolution, crisp edges. Keep all pieces visually coordinated. These are decorative standees, not an engineered fold mechanism; Keepsake will provide the mounts and cutting boundary.\n${notes?'\nAdditional preferences: '+notes+'\n':''}`.trim();
 }
 const coverSizes=[['half-letter','US Letter half-fold · 5.5 × 8.5 in'],['quarter-letter','US Letter quarter-fold · 4.25 × 5.5 in'],['half-a4','A4 half-fold · 148.5 × 210 mm'],['quarter-a4','A4 quarter-fold · 105 × 148.5 mm'],['5x7','5 × 7 inches'],['4x6','4 × 6 inches']];
 function presentationPrompt(config,kind){
  const size=coverSizes.find(([k])=>k===config.coverSize)?.[1]||coverSizes[0][1];
  const common='Occasion: '+config.occasion+'. Scene/theme: '+(config.scene||'coordinated celebration')+'. Art style: '+config.style+'. Palette: '+(config.palette||'coordinated colors')+'. Match these same exact stylistic choices across the cover, borders and separate pop-up art.';
  const end=' Flat, straight-on printable graphic, high resolution (300 dpi target), no mockup, perspective, folds, watermarks or shadows around the page. Keep the outer edge and important details intact. '+(config.notes?' Additional preferences: '+config.notes:'');
  if(kind==='cover')return 'Create ONE finished full-page greeting card front illustration. '+common+'\n\nTARGET PANEL: '+size+'; portrait, same aspect ratio as the target panel. Fill the entire rectangle with the finished design. '+(config.coverTitle?'Include this exact, clearly readable greeting: "'+config.coverTitle+'".':'Do not add lettering; leave suitable room for a greeting.')+' Design the border as part of the artwork if appropriate. Keep important lettering and ornamentation at least 1/8 inch from the trim edges. No white margin outside the finished card. '+end;
  const n=config.borderCount||3;
  return 'Create '+n+' matching full-page decorative greeting-card border'+(n===1?'':'s')+' for the same card set. '+common+'\n\nTARGET PANEL: '+size+'; portrait. '+(n===1?'One full rectangular border.':'One contact sheet in exactly '+n+' equal columns and one row. Each complete portrait frame occupies its own cell; leave clear white gutters between frames and at least 8% clear padding inside each cell. Do not add numbers, labels or option captions.')+' Preserve complete corners and edges, with a generously open blank interior for messages or photos. White or transparent center; do not place artwork, text or lettering in the central writing area. Prefer transparent PNG outside and inside the frame, or clean white paper if transparency is unavailable. '+end;
 }
 function readSaved(){try{const d=JSON.parse(localStorage.getItem('keepsake-prompt-studio')||'null');return d&&themes[d.occasion]?d:null}catch{return null}}
 function prompt({openModal,close,toast,importAction,artworkAction}){
  const saved=readSaved()||{},occasion=select(Object.keys(themes).map(k=>[k,k]),saved.occasion||'Christmas','Occasion'),scene=el('textarea',{rows:2,maxlength:400,placeholder:'Describe the scene you want to create','aria-label':'Scene description'}),style=select(styles,saved.style||'storybook','Art style'),customStyle=el('input',{type:'text',maxlength:180,placeholder:'Describe your own style','aria-label':'Custom art style',value:saved.customStyle||''}),palette=el('input',{type:'text',maxlength:160,'aria-label':'Color palette',placeholder:'e.g. navy, gold, cream'}),output=select([['color','Colored cutouts'],['outline','Black & white outlines'],['silhouette','Solid black silhouettes']],saved.output||'color','Output type'),difficulty=select([['easy','Easy · broad shapes'],['medium','Medium · detailed art'],['deluxe','Deluxe · intricate artwork']],saved.difficulty||'medium','Cutting difficulty'),count=select(counts,String(saved.count||4),'Number of layers'),mode=select([['sheet','All cutouts on a sheet'],['individual','One image per cutout']],saved.mode||'sheet','Generation layout'),notes=el('textarea',{rows:2,maxlength:450,placeholder:'Ages, specific objects, colors, mood…','aria-label':'Extra instructions'}),layerList=el('div',{class:'studio-layers'}),layerPick=select([], '0','Individual cutout'),out=el('textarea',{class:'prompt-output',rows:9,readonly:true,'aria-label':'Generated AI prompt'}),state=el('p',{class:'hint','aria-live':'polite'});
  const customWrap=field('Custom style',customStyle),pickWrap=field('Which cutout to generate',layerPick);
  const kind=select([['cutouts','Pop-up pieces'],['cover','Card front artwork'],['border','Matching borders'],['set','Coordinated set · all three']],saved.kind||'cutouts','Prompt type'),coverSize=select(coverSizes,saved.coverSize||'half-letter','Card artwork size'),coverTitle=el('input',{type:'text',maxlength:160,value:saved.coverTitle||'','aria-label':'Cover greeting',placeholder:'e.g. Merry Christmas'}),borderCount=select([['1','1 border'],['2','2 borders'],['3','3 borders'],['4','4 borders']],String(saved.borderCount||3),'Number of borders');
  const artSettings=el('div',{class:'studio-form presentation-prompt-settings'},field('Card size',coverSize),field('Cover greeting (optional)',coverTitle),field('Border variants',borderCount));
  const promptSection=el('div',{class:'btn-row set-prompt-actions hidden'},...[["cutouts","Pop-up prompt"],["cover","Cover prompt"],["border","Border prompt"]].map(([v,label])=>btn(label,()=>{kind.value=v;render()},'small')));
  const cutoutSettings=el('div',{},el('h4',null,'Cutouts · back to front'),hint('Customize each piece. Place the largest scenic backdrop first, then smaller foreground pieces.'),layerList,pickWrap);
  let layerInputs=[],descriptions=[],selected=0;
  const defaults=()=>themes[occasion.value]||themes.Custom;
  scene.value=saved.scene??defaults().scene;palette.value=saved.palette??defaults().palette;notes.value=saved.notes||'';
  function drawLayers(){
   const n=Number(count.value);layerList.replaceChildren();layerInputs=[];
   for(let i=0;i<n;i++){const inp=el('textarea',{rows:2,maxlength:240,placeholder:'Describe cutout '+(i+1),'aria-label':'Layer '+(i+1)+' description',value:descriptions[i]??defaults().layers[i]});inp.oninput=()=>{descriptions[i]=inp.value;render()};layerInputs.push(inp);layerList.append(el('label',{class:'studio-layer'},el('span',null,i+1),inp))}
   layerPick.replaceChildren(...layerInputs.map((_,i)=>el('option',{value:i},'Cutout '+(i+1))));selected=Math.min(selected,n-1);layerPick.value=String(selected);render()
  }
  function config(){return {occasion:occasion.value,scene:scene.value.trim(),style:style.value==='custom'?(customStyle.value.trim()||'original coordinated style'):styleText[style.value],palette:palette.value.trim(),output:output.value,difficulty:difficulty.value,count:Number(count.value),layers:layerInputs.map(i=>i.value.trim()),mode:mode.value,index:selected,notes:notes.value.trim(),kind:kind.value,coverSize:coverSize.value,coverTitle:coverTitle.value.trim(),borderCount:Number(borderCount.value)}}
  function render(){
   customWrap.classList.toggle('hidden',style.value!=='custom');pickWrap.classList.toggle('hidden',mode.value!=='individual');
   const cfg=config(),k=kind.value;
   promptSection.classList.toggle('hidden',k!=='set');artSettings.classList.toggle('hidden',k==='cutouts');cutoutSettings.classList.toggle('hidden',!['cutouts','set'].includes(k));
   const parts=()=>['POP-UP PIECES\n\n'+makePrompt({...cfg,mode:'sheet'}),'CARD FRONT\n\n'+presentationPrompt(cfg,'cover'),'BORDERS\n\n'+presentationPrompt(cfg,'border')].join('\n\n====================\n\n');
   out.value=k==='cutouts'?makePrompt(cfg):k==='set'?parts():presentationPrompt(cfg,k);
   state.textContent=k==='set'?'Three coordinated prompts. Generate each section as a separate image or sheet.':k==='cover'?'One finished card front, not a cutout.':k==='border'?'Separate complete borders with a blank writing area.':mode.value==='sheet'?('Expected sheet: '+layoutText(Number(count.value))+'.'):`Prompt for cutout ${selected+1} of ${count.value}. Generate each image separately.`;
   try{localStorage.setItem('keepsake-prompt-studio',JSON.stringify({...config(),style:style.value,customStyle:customStyle.value,layers:descriptions.slice()}))}catch{}
  }
  occasion.onchange=()=>{scene.value=defaults().scene;palette.value=defaults().palette;descriptions=[...defaults().layers];selected=0;drawLayers()};
  count.onchange=()=>{layerInputs.forEach((v,i)=>descriptions[i]=v.value);drawLayers()};layerPick.onchange=()=>{selected=Number(layerPick.value);render()};
  for(const f of [scene,style,customStyle,palette,output,difficulty,mode,notes,kind,coverSize,coverTitle,borderCount])f.addEventListener('input',render);
  descriptions=Array.isArray(saved.layers)?saved.layers.slice(0,6):[...defaults().layers];drawLayers();
  async function copy(){
   try{await navigator.clipboard.writeText(out.value);toast('Prompt copied. Paste it into your image generator.')}
   catch{out.focus();out.select();out.setSelectionRange(0,out.value.length);let ok=false;try{ok=document.execCommand('copy')}catch{}toast(ok?'Prompt copied':'Prompt selected. Use Copy from the text menu.')}
  }
  function downloadPrompt(){
   const s=config(),content=s.kind==='cutouts'&&s.mode==='individual'?s.layers.map((_,i)=>'CUTOUT '+(i+1)+'\n\n'+makePrompt({...s,index:i})).join('\n\n====================\n\n'):out.value;
   const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'})),a=el('a',{href:url,download:'keepsake-image-prompt.txt'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  const body=sheet('AI Prompt Studio',close,
   hint('Create precise prompts for an external image generator. No AI account or API key is needed to write a prompt here.'),
   el('div',{class:'studio-form'},field('Prompt type',kind),field('Occasion',occasion),field('Cutout count',count),field('Scene',scene),field('Art style',style),customWrap,field('Color palette',palette),field('Artwork type',output),field('Cutting difficulty',difficulty),field('Generation layout',mode)),
   artSettings,cutoutSettings,field('Additional preferences (optional)',notes),
   el('div',{class:'studio-result'},el('h4',null,'Your image-generation prompt'),state,promptSection,out,el('div',{class:'studio-actions'},btn('Copy prompt',copy,'primary'),btn('Download prompt',downloadPrompt),link('Open ChatGPT','https://chatgpt.com/','btn'))),
   el('div',{class:'studio-next'},el('h4',null,'Have your generated art?'),hint('Save the images, then import each as a cover, border sheet or separate pop-up cutouts.'),btn('Import artwork or sheet',()=>kind.value==='cutouts'?importAction(mode.value==='individual'?1:Number(count.value),()=>openModal(body),{name:scene.value.trim().slice(0,100),layers:mode.value==='individual'?[layerInputs[selected].value]:layerInputs.map(f=>f.value)}):artworkAction?.(kind.value,scene.value.trim(),()=>openModal(body)),'primary wide')));
  openModal(body)
 }
 const sources=[
  {id:'openclipart',kind:'art',name:'Openclipart',url:'https://openclipart.org/',license:'CC0 / public domain',rights:'pd',formats:['svg','png'],desc:'Illustrations, animals, holiday clip art, silhouettes and SVG shapes.',terms:'https://openclipart.org/share'},
  {id:'svgrepo',kind:'art',name:'SVG Repo',url:'https://www.svgrepo.com/',license:'License varies by file',rights:'mixed',formats:['svg','png'],desc:'Vector icons, shapes and silhouettes. Prefer CC0 or public-domain artwork.',terms:'https://www.svgrepo.com/page/licensing'},
  {id:'pdvectors',kind:'art',name:'Public Domain Vectors',url:'https://publicdomainvectors.org/en/',license:'CC0 / public domain',rights:'pd',formats:['svg'],desc:'Free vector clip art for animals, flowers, landscapes, celebrations and more.',terms:'https://publicdomainvectors.org/en/public-domain'},
  {id:'commons',kind:'art',name:'Wikimedia Commons',url:'https://commons.wikimedia.org/',license:'Public domain / open licenses',rights:'mixed',formats:['svg','png'],desc:'Vintage prints, botanical images and illustrations. Read the individual file license.',terms:'https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia'},
  {id:'openverse',kind:'art',name:'Openverse',url:'https://openverse.org/',license:'Creative Commons / public domain',rights:'mixed',formats:['png'],desc:'Search images across open collections; check the source license and attribution requirements.',terms:'https://openverse.org/'},
  {id:'canon',kind:'paper',name:'Canon Creative Park',url:'https://creativepark.canon/en/special/popupcards/index.html',license:'Free personal crafts',rights:'personal',formats:['pdf'],desc:'Holiday and birthday print-and-build pop-up designs. Commercial use is prohibited; use the official print flow.',terms:'https://creativepark.canon/en/contents/CNT-0029333/index.html'},
  {id:'dahmen',kind:'paper',name:'Peter Dahmen',url:'https://peterdahmen.de/en/category/tutorials/',license:'Private, non-commercial use',rights:'personal',formats:['pdf'],desc:'Paper engineering, flowers, Christmas trees, and advanced folding mechanisms.',terms:'https://peterdahmen.de/en/faq/'},
  {id:'sabuda',kind:'paper',name:'Robert Sabuda',url:'https://www.robertsabuda.com/',license:'Check creator terms',rights:'check',formats:['pdf'],desc:'Printable pop-up projects, from basic folds to advanced structures.',terms:'https://www.robertsabuda.com/ship-advanced.html'}
 ];
 const sourceStyles=[['any','Any style'],['color','Full color'],['silhouette','Silhouette'],['outline','Outline / stencil'],['watercolor','Watercolor'],['vintage','Vintage illustration'],['cartoon','Cartoon'],['vector','Simple vector']];
 const styleKeywords={color:'color',silhouette:'silhouette',outline:'outline',watercolor:'watercolor',vintage:'vintage illustration',cartoon:'cartoon',vector:'vector'};
 const formatLabels={svg:'SVG',png:'Raster images',pdf:'Printable PDF'};
 // Provider links, not a remote scraper. Native SVG Repo style routes are used where available.
 function sourceURL(id,subject,style='any',format='all'){
  const s=sources.find(x=>x.id===id);if(!s)return '';
  const term=String(subject||'').trim(),extra=styleKeywords[style]||'',q=[term,extra].filter(Boolean).join(' ');
  if(!q)return s.url;
  const encoded=encodeURIComponent(q);
  if(id==='openclipart')return 'https://openclipart.org/search/?query='+encoded;
  if(id==='svgrepo'){
   const native={color:'multicolor',silhouette:'monocolor',outline:'outlined'}[style],slug=(native&&term?term:q).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
   return slug?'https://www.svgrepo.com/vectors/'+encodeURIComponent(slug)+'/'+(native&&term?native+'/':''):s.url
  }
  if(id==='commons')return 'https://commons.wikimedia.org/w/index.php?title=Special%3AMediaSearch&type=image&search='+encodeURIComponent(q+(format==='svg'?' svg':''));
  if(id==='openverse')return 'https://openverse.org/search/image?q='+encoded;
  return s.url
 }
 function resources({openModal,close,importAction,promptAction}){
  const list=el('div',{class:'source-list'}),tabs=el('div',{class:'source-tabs'}),keyword=el('input',{type:'search',maxlength:100,placeholder:'e.g. birthday cake, roses, snowman',value:'','aria-label':'Search artwork subject'}),style=select(sourceStyles,'any','Artwork search style'),rights=select([['all','All license types'],['pd','CC0 / public-domain sites'],['mixed','Open licenses · check each file'],['personal','Personal crafting only'],['check','Check creator terms']],'all','Source license filter'),format=select([['all','All formats'],['svg','SVG vectors'],['png','PNG / raster images'],['pdf','Printable PDFs']],'all','Source format filter'),status=el('p',{class:'hint','aria-live':'polite'}),chips=el('div',{class:'source-chips'});
  let current='art';
  const subjects=[['Birthday','birthday cake'],['Christmas','Christmas tree'],['Nativity','nativity'],['Valentine','heart flowers'],['Easter','Easter bunny'],['Wedding','wedding flowers'],['Flowers','flowers'],['Animals','animals'],['Butterflies','butterflies']];
  for(const [label,q] of subjects)chips.append(btn(label,()=>{keyword.value=q;show(current)},'small'));
  const searches=new Set(['openclipart','svgrepo','commons','openverse']);
  function show(kind){
   current=kind;[...tabs.children].forEach(b=>{const yes=b.dataset.kind===kind;b.classList.toggle('on',yes);b.setAttribute('aria-pressed',String(yes))});
   [...chips.children].forEach((b,i)=>b.classList.toggle('on',keyword.value===subjects[i][1]));
   const filtered=sources.filter(s=>(kind==='all'||s.kind===kind)&&(rights.value==='all'||s.rights===rights.value)&&(format.value==='all'||s.formats.includes(format.value)));
   const q=[keyword.value.trim(),styleKeywords[style.value]].filter(Boolean).join(' ');
   status.textContent=filtered.length+' source'+(filtered.length===1?'':'s')+(q?' · Search: '+q:'');
   list.replaceChildren(...filtered.map(s=>{
    const direct=searches.has(s.id)&&!!q;
    return el('article',{class:'source-card'},el('div',{class:'source-top'},el('h4',null,s.name),link(direct?'Search ↗':'Visit ↗',sourceURL(s.id,keyword.value,style.value,format.value),'btn small '+(direct?'primary':''))),el('div',{class:'source-badges'},el('span',{class:'source-license'},s.license),...s.formats.map(f=>el('span',{class:'source-format'},formatLabels[f]))),el('p',null,s.desc),el('div',{class:'source-foot'},direct?link('Browse homepage',s.url,'source-terms'):null,link('Usage terms',s.terms,'source-terms')),direct?null:q&&el('small',{class:'hint source-manual'},'Search on the site for “'+q+'”.'))
   }));
   if(!filtered.length)list.append(el('div',{class:'source-empty'},'No sources match those filters.',btn('Clear filters',reset,'small')));
   if(kind==='paper'||format.value==='pdf')list.append(hint('Use printable templates with their original folding instructions. Keepsake imports image artwork and editable Keepsake files, not arbitrary PDF paper mechanisms.'));
   else list.append(hint('Download an SVG, PNG or other supported image you have permission to use, then import it as a cutout.'));
  }
  function reset(){keyword.value='';style.value='any';rights.value='all';format.value='all';show('art')}
  for(const [kind,label] of [['art','Reusable art'],['paper','Printable projects'],['all','All sources']]){const b=btn(label,()=>show(kind),'small');b.dataset.kind=kind;tabs.append(b)}
  keyword.oninput=()=>show(current);
  for(const f of [style,rights,format])f.onchange=()=>show(current);
  const body=sheet('Free stencil sources',close,hint('Search by subject, choose a style, and open matching searches on the artwork sites.'),
    el('div',{class:'source-search'},field('Search artwork',keyword),chips,el('div',{class:'source-filter-grid'},field('Style',style),field('License',rights),field('File format',format),btn('Reset filters',reset,'small source-reset'))),tabs,status,list,
    el('div',{class:'studio-actions'},btn('Import artwork',()=>importAction(1,()=>openModal(body)),'primary'),btn('AI Prompt Studio',()=>promptAction(()=>openModal(body)))),
    hint('Filters narrow the source directory; artwork search results open on the external site. Confirm each asset’s reuse terms before sharing.'));
  show(current);openModal(body)
 }
 function decode(file,maxLong=2400){
  return new Promise((resolve,reject)=>{
   if(file.size>30*1024*1024){reject(Error('Choose an image smaller than 30 MB.'));return}
   const url=URL.createObjectURL(file),im=new Image();
   im.onload=()=>{try{
    const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)throw Error('This image has no usable dimensions.');
    const k=Math.min(1,maxLong/Math.max(w,h)),c=canvas(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)));c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c)
   }catch(e){reject(e)}finally{URL.revokeObjectURL(url)}};
   im.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Could not open that image. Try a PNG, JPEG, WebP or SVG.'))};im.src=url
  });
 }
 function alphaStats(c){
  const q=canvas(Math.max(1,Math.round(c.width*Math.min(1,160/Math.max(c.width,c.height)))),Math.max(1,Math.round(c.height*Math.min(1,160/Math.max(c.width,c.height))))),ctx=q.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0,q.width,q.height);const d=ctx.getImageData(0,0,q.width,q.height).data;let alpha=false,ink=0;
  for(let i=3;i<d.length;i+=4){if(d[i]<230)alpha=true;if(d[i]>60)ink++}
  return {alpha,empty:ink<3}
 }
 // Find a clear gutter near each nominal cut line. The user's layout remains authoritative.
 function gridLines(src,n,auto=true){
  const [cols,rows]=grid[n]||grid[1],even=(dim,k)=>Array.from({length:k+1},(_,i)=>Math.round(i*dim/k));
  if(!auto||n===1)return {xs:even(src.width,cols),ys:even(src.height,rows)};
  const k=Math.min(1,480/Math.max(src.width,src.height)),probe=canvas(Math.max(1,Math.round(src.width*k)),Math.max(1,Math.round(src.height*k))),ctx=probe.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(src,0,0,probe.width,probe.height);const {width:w,height:h}=probe,d=ctx.getImageData(0,0,w,h).data;
  let border=0,blank=0,transparent=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x===0||y===0||x===w-1||y===h-1){const j=(y*w+x)*4;border++;if(d[j+3]<50)transparent++;if(d[j+3]>220&&Math.min(d[j],d[j+1],d[j+2])>235)blank++}
  const alpha=transparent>border*.45,white=blank>border*.65;if(!alpha&&!white)return {xs:even(src.width,cols),ys:even(src.height,rows)};
  const xx=new Float32Array(w),yy=new Float32Array(h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=(y*w+x)*4,v=alpha?d[j+3]/255:Math.min(1,(255-Math.min(d[j],d[j+1],d[j+2]))/70);xx[x]+=v/h;yy[y]+=v/w}
  function cuts(scores,num,real){
   const size=scores.length,lines=[0],cell=size/num;
   for(let i=1;i<num;i++){
    let best=Math.round(i*cell),cost=Infinity;const spread=Math.round(cell*.20),mid=i*cell;
    for(let x=Math.max(2,Math.floor(mid-spread));x<=Math.min(size-3,Math.ceil(mid+spread));x++){
     const v=(scores[x-2]+2*scores[x-1]+3*scores[x]+2*scores[x+1]+scores[x+2])/9+Math.abs(x-mid)/cell*.045;
     if(v<cost){cost=v;best=x}
    }
    lines.push(Math.round(best/size*real));
   }
   return [...lines,real]
  }
  return {xs:cuts(xx,cols,src.width),ys:cuts(yy,rows,src.height)}
 }
 function splitRegions(src,regions,remove,tolerance=38){
  return regions.map((r,i)=>{
   const x=Math.max(0,Math.round(r.x)),y=Math.max(0,Math.round(r.y)),w=Math.min(src.width-x,Math.max(1,Math.round(r.w))),h=Math.min(src.height-y,Math.max(1,Math.round(r.h)));
   if(w<1||h<1)throw Error('This region is too small.');
   let c=canvas(w,h);c.getContext('2d').drawImage(src,x,y,w,h,0,0,w,h);
   let a=alphaStats(c);
   if(remove&&!a.alpha){c=KS.removeBackground(c,tolerance,false,true);a=alphaStats(c)}
   if(a.alpha&&!a.empty)c=KS.trimAlpha(c);
   return {canvas:c,alpha:a.alpha,empty:a.empty,index:i,region:{x,y,w,h}}
  })
 }
 function splitSheet(src,n,remove,tolerance=38,lines=gridLines(src,n,true)){
  const [cols]=grid[n]||grid[1];
  return splitRegions(src,Array.from({length:n},(_,i)=>{const col=i%cols,row=Math.floor(i/cols);return {x:lines.xs[col],y:lines.ys[row],w:lines.xs[col+1]-lines.xs[col],h:lines.ys[row+1]-lines.ys[row]}}),remove,tolerance)
 }
 const artFilters=[['original','Original artwork'],['vivid','Vivid color'],['warm','Warm color'],['cool','Cool color'],['gray','Grayscale'],['sepia','Vintage sepia'],['contrast','High-contrast black & white'],['silhouette','Black silhouette'],['solid','Single-color silhouette'],['outline','Cutting outline']];
 function filterCutout(piece,kind='original',strength=100,ink='#006676'){
  if(kind==='original'||piece.empty)return piece;
  const shape=['silhouette','solid','outline'].includes(kind);
  if(shape&&!piece.alpha)return piece;
  const src=piece.canvas,w=src.width,h=src.height,c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0);
  const im=ctx.getImageData(0,0,w,h),d=im.data,t=Math.max(0,Math.min(1,strength/100)),rgb=(/^#[0-9a-f]{6}$/i.test(ink)?ink:'#006676').slice(1).match(/../g).map(x=>parseInt(x,16));
  const stride=Math.max(1,Math.round(Math.max(w,h)*(.0015+.005*t))),inside=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&d[(y*w+x)*4+3]>80;
  for(let p=0;p<w*h;p++){
   const i=p*4;if(!d[i+3])continue;
   const r=d[i],g=d[i+1],b=d[i+2],L=.2126*r+.7152*g+.0722*b;let R=r,G=g,B=b;
   if(kind==='gray')R=G=B=L;
   if(kind==='sepia'){R=.393*r+.769*g+.189*b;G=.349*r+.686*g+.168*b;B=.272*r+.534*g+.131*b;}
   if(kind==='vivid'){R=L+(r-L)*1.65;G=L+(g-L)*1.65;B=L+(b-L)*1.65;}
   if(kind==='warm'){R=r*1.10+12;G=g*1.02+2;B=b*.85;}
   if(kind==='cool'){R=r*.88;G=g*1.03+3;B=b*1.12+9;}
   if(kind==='contrast')R=G=B=L<142?0:255;
   if(kind==='silhouette')R=G=B=0;
   if(kind==='solid')[R,G,B]=rgb;
   if(kind==='outline'){
    const x=p%w,y=(p/w)|0,edge=!inside(x-stride,y)||!inside(x+stride,y)||!inside(x,y-stride)||!inside(x,y+stride)||!inside(x-stride,y-stride)||!inside(x+stride,y+stride)||!inside(x+stride,y-stride)||!inside(x-stride,y+stride);
    R=G=B=edge?0:255
   }
   const factor=shape?1:t;d[i]=r+(R-r)*factor;d[i+1]=g+(G-g)*factor;d[i+2]=b+(B-b)*factor;
  }
  ctx.putImageData(im,0,0);return {...piece,canvas:c}
 }
 function newLayers(records,mount='strip'){
  const n=records.length;
  return records.map((r,i)=>{const t=n===1?.55:i/(n-1);return {piece:'photo',photoId:r.meta.id,shape:r.meta.alpha?'subject':'rectangle',...(mount!=='strip'?{mount}:{}),x:n===1?.08:i===0?.03:(i%2===0?-.22:.29)*Math.min(1,t*2),y:n===1?.35:-.10+t*.76,size:n===1?.94:1.24-t*.47,depth:.12+t*.17}})
 }
 async function persistPieces(pieces,names){
  const records=[];
  for(let i=0;i<pieces.length;i++){
   const p=pieces[i],type=p.alpha?'image/png':'image/jpeg',blob=await KS.toBlob(p.canvas,type,.95),data=await blob.arrayBuffer(),id=KS.portable.uid('p'),name=String(names[i]||'Imported cutout').trim().slice(0,120);
   records.push(await KS.photos.preparePortable(id,data,type,Date.now(),name))
  }
  await KS.db.importBatch({photos:records.map(r=>r.photo),meta:records.map(r=>r.meta)});
  records.forEach(r=>KS.photos.meta.set(r.meta.id,r.meta));
  return {layers:newLayers(records),meta:records.map(r=>r.meta)}
 }
 function importer({openModal,close,toast,layout='auto',onImport,designer=false,capacity=6,suggestions=null,initialFiles=[],replaceLayer=false,initialAction='add',initialMount='strip'}){
  const picker=el('input',{type:'file',multiple:true,accept:'image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/*',hidden:true,'aria-label':'Choose artwork image'}),fileLabel=el('p',{class:'hint','aria-live':'polite'},'No images selected'),notice=el('p',{class:'hint import-notice hidden',role:'status'}),count=select(KS.slice.options,String(KS.slice.options.some(([v])=>v===String(layout))&&String(layout)!=='1'?layout:'auto'),'Sheet grid'),remove=el('input',{type:'checkbox',checked:true}),auto=el('input',{type:'checkbox',checked:true}),tol=el('input',{type:'range',min:12,max:86,value:38,'aria-label':'Background removal strength'}),name=el('input',{type:'text',maxlength:100,placeholder:'Stencil or artwork set name','aria-label':'Artwork set name',value:'My new stencil'}),status=el('p',{class:'hint','aria-live':'polite'}),thumbs=el('div',{class:'sheet-cutouts'}),overview=el('div',{class:'import-overview hidden'}),mode=select([['add','Add to current layers'],['replace','Replace current layers']],initialAction,'Import placement'),go=btn(designer?'Import selected layers':'Create editable stencil',save,'primary wide');
  const effect=select(artFilters,'original','Artwork filter'),strength=el('input',{type:'range',min:0,max:100,value:100,'aria-label':'Filter strength'}),ink=el('input',{type:'color',value:'#006676','aria-label':'Silhouette color'}),filterNote=el('p',{class:'hint','aria-live':'polite'}),strengthField=field('Filter strength',strength),inkField=field('Silhouette color',ink),filterBox=el('div',{class:'art-filter-box hidden'},el('h4',null,'Artwork filters'),el('div',{class:'source-filter-grid'},field('Effect',effect),inkField),strengthField,filterNote,btn('Reset artwork filter',()=>{effect.value='original';strength.value=100;renderFilters()},'small'));
  let sources=[],pieces=[],choices=[],busy=false,nextId=0,buildError='',queuedFiles=[];
  // Pixel versions are immutable once saved. Pack membership can reuse an asset ID.
  const saved=new Map(),packed=new Set(),savedPacks=[],canvasIDs=new WeakMap();
  let nextCanvas=0,assetQueue=Promise.resolve();
  const identity=c=>{if(!c)return 0;if(!canvasIDs.has(c))canvasIDs.set(c,++nextCanvas);return canvasIDs.get(c)};
  const signature=c=>JSON.stringify([c.p.source.id,c.p.localIndex,identity(c.p.source.canvas),c.p.region,identity(c.p.source.edits?.[c.p.localIndex]),remove.checked,remove.checked?tol.value:'',effect.value,effect.value==='original'?'':strength.value,effect.value==='solid'?ink.value:'']);
  const assetName=c=>c.name.value.trim();
  const snap=(c,fallback=false)=>({sig:signature(c),piece:c.filtered||c.p,name:(assetName(c)||(fallback?(name.value.trim()||'Artwork')+' – Cutout '+(c.p.index+1):'')).slice(0,120)});
  const selected=()=>choices.filter(c=>c.check.checked&&!c.p.empty);
  const savedNow=c=>{const m=saved.get(signature(c));return !!m&&KS.photos.has(m.id)&&m.name===assetName(c).slice(0,120)};
  function snapshots(chosen=[]){const set=new Set(chosen);return choices.filter(c=>!c.p.empty&&(c.name.value.trim()||set.has(c))).map(c=>snap(c,set.has(c)))}
  function queueSave(entries){
   const task=assetQueue.catch(()=>{}).then(async()=>{
    const newRecords=[],renames=[],result=new Map();
    for(const e of entries){
     if(!e.name||result.has(e.sig))continue;
     const m=saved.get(e.sig);
     if(m&&KS.photos.has(m.id)){
      const old=KS.photos.meta.get(m.id),next=old.name===e.name?old:{...old,name:e.name};
      if(next!==old)renames.push(next);
      result.set(e.sig,next);
     }else{
      const type=e.piece.alpha?'image/png':'image/jpeg',blob=await KS.toBlob(e.piece.canvas,type,.95);
      const r=await KS.photos.preparePortable(KS.portable.uid('p'),await blob.arrayBuffer(),type,Date.now(),e.name);
      newRecords.push(r);result.set(e.sig,r.meta)
     }
    }
    if(newRecords.length)await KS.db.importBatch({photos:newRecords.map(r=>r.photo),meta:newRecords.map(r=>r.meta)});
    // Record successful creations immediately; a metadata rename may still need retry.
    for(const [sig,m] of result)if(newRecords.some(r=>r.meta.id===m.id)){KS.photos.meta.set(m.id,m);saved.set(sig,m)}
    for(const m of renames){await KS.db.put('meta',m);KS.photos.meta.set(m.id,m)}
    for(const [sig,m] of result)saved.set(sig,m);
    return result
   });
   assetQueue=task;return task
  }
  const mountPick=select(Object.entries(KS.paper.mounts).map(([v,m])=>[v,m.label]),initialMount,'Import mount mechanism');
  const batchSize=select([6,5,4,3,2,1].map(n=>[String(n),n+' piece'+(n===1?'':'s')+' per pack']),'6','Maximum pieces per pack');
  const batchNote=el('p',{class:'hint','aria-live':'polite'}),packNote=el('p',{class:'hint pack-note hidden','aria-live':'polite'}),assetNote=el('p',{class:'hint','aria-live':'polite'});
  const selectAll=btn('Select all',()=>{choices.forEach(c=>c.check.checked=!c.p.empty);setStatus()},'small');
  const deselect=btn('Deselect all',()=>{choices.forEach(c=>c.check.checked=false);setStatus()},'small');
  const selectNext=btn('Select next batch',()=>{let n=Number(batchSize.value);for(const c of choices){c.check.checked=!c.p.empty&&!packed.has(signature(c))&&n>0;if(c.check.checked)n--}setStatus()},'small');
  const savePacks=btn('Save selected as packs',saveBatchPacks,'primary wide'),saveAssets=btn('Save named assets',saveNamedAssets,'wide');
  const nextBatch=btn('Load next image batch',async()=>{if(busy||!queuedFiles.length)return;const batch=queuedFiles.splice(0,6);sources=[];build();await loadFiles(batch)},'wide');
  const batchBox=el('section',{class:'import-batches hidden'},el('h4',null,'Stencil packs'),hint('Select the pieces you want in a pack, or split the whole selection into multiple packs. Saved packs appear in My stencils.'),field('Batch size',batchSize),el('div',{class:'batch-select-actions'},selectAll,deselect,selectNext),batchNote,savePacks,packNote,el('div',{class:'batch-asset-tools'},assetNote,saveAssets),nextBatch);
  batchSize.onchange=setStatus;
  function refreshAssetState(){
   const valid=choices.filter(c=>!c.p.empty),named=valid.filter(c=>c.name.value.trim()),ready=named.filter(savedNow).length,n=selected().length,batches=Math.ceil(n/Number(batchSize.value));
   batchBox.classList.toggle('hidden',!valid.length&&!queuedFiles.length);
   savePacks.disabled=busy||!!buildError||!n;
   savePacks.textContent=batches>1?'Save '+batches+' new stencil packs':'Save selected as new pack';
   saveAssets.disabled=busy||!!buildError||!named.length||ready===named.length;
   batchSize.disabled=mountPick.disabled=busy;selectAll.disabled=busy||!valid.length||n===valid.length;deselect.disabled=busy||!n;
   selectNext.disabled=busy||!valid.some(c=>!packed.has(signature(c)));
   batchNote.textContent=busy?'Preparing or saving artwork…':n?n+' selected · '+batches+' new pack'+(batches===1?'':'s'):'Select artwork for your next pack.';
   packNote.classList.toggle('hidden',!savedPacks.length);packNote.textContent=savedPacks.length+' pack'+(savedPacks.length===1?'':'s')+' saved: '+savedPacks.map(s=>s.name).join(', ');
   assetNote.textContent=ready+' of '+named.length+' named assets saved. Names auto-save when edited.';
   nextBatch.classList.toggle('hidden',!queuedFiles.length);nextBatch.disabled=busy||!!buildError||named.some(c=>!savedNow(c));nextBatch.textContent='Load next image batch ('+queuedFiles.length+' waiting)';
   for(const c of choices){const m=savedNow(c),isPacked=packed.has(signature(c));c.mark.textContent=c.p.empty?'Empty':(m?'✓ In assets':'Not saved')+(isPacked?' · In pack':'');c.mark.classList.toggle('saved',m)}
  }
  async function saveNamedAssets(){
   if(busy||buildError)return;const entries=snapshots();if(!entries.length)return;
   busy=true;setStatus();status.textContent='Saving named artwork to My assets…';
   try{await queueSave(entries);KS.workbench?.refresh();toast('Named artwork saved to My assets')}
   catch(e){setNotice(e.message)}finally{busy=false;setStatus()}
  }
  async function saveBatchPacks(){
   if(busy||buildError)return;const chosen=selected(),title=name.value.trim();if(!chosen.length)return;
   if(!title){name.focus();toast('Enter a name for the stencil pack.');return}
   const size=Number(batchSize.value),keys=chosen.map(c=>signature(c)),entries=snapshots(chosen);
   busy=true;setStatus();status.textContent='Saving assets and stencil packs…';
   try{
    const metas=await queueSave(entries),existing=new Set((await KS.db.all('stencils')).map(s=>s.name.toLowerCase())),groups=[];
    for(let i=0;i<keys.length;i+=size)groups.push(keys.slice(i,i+size));
    let seq=1;
    const records=groups.map(group=>{
     let label=title;
     if(groups.length>1||existing.has(label.toLowerCase())){do{label=title.slice(0,100)+' · Pack '+seq++}while(existing.has(label.toLowerCase()))}
     existing.add(label.toLowerCase());
     return {id:KS.portable.uid('s'),name:label,base:'custom',layers:newLayers(group.map(sig=>({meta:metas.get(sig)})),mountPick.value),updated:Date.now()}
    });
    await KS.db.importBatch({stencils:records});
    savedPacks.push(...records);keys.forEach(sig=>packed.add(sig));chosen.forEach(c=>c.check.checked=false);
    KS.workbench?.refresh();toast(records.length+' stencil pack'+(records.length===1?'':'s')+' saved to My stencils');
   }catch(e){setNotice(e.message)}finally{busy=false;setStatus()}
  }
  const exit=()=>{if(!busy)close()};
  const showImporter=()=>openModal(body,exit);
  const fileBase=f=>f.replace(/\.[^.]+$/,'').trim();
  const chooseBtn=btn('Choose images',()=>{if(!busy)picker.click()},'primary wide'),clearBtn=btn('Clear images',()=>{if(busy)return;sources=[];queuedFiles=[];setNotice('');build()},'small'),layoutField=field('Sheet layout',count),autoLabel=el('label',null,auto,' Auto-align clear gaps in sheet');
  const libraryBtn=btn('Choose saved photos',()=>{
   if(busy||sources.length>=6)return;
   KS.photoAssets.pick({openModal,close:()=>showImporter(),toast,limit:6-sources.length,allowUpload:false,title:'Choose saved artwork',actionLabel:'Use selected photos',onChoose:async ids=>{
    const files=[];
    for(const id of ids){const rec=await KS.db.get('photos',id),m=KS.photos.meta.get(id);if(!rec||!m)throw Error('A photo is missing. Deselect it.');files.push(new File([rec.data],m.name||('Saved photo '+(files.length+1)+(rec.type==='image/png'?'.png':'.jpg')),{type:rec.type}))}
    showImporter();await loadFiles(files)
   }})
  },'wide');
  function cropSource(source,title){
   if(!source||busy)return;
   KS.crop.edit({source:source.canvas,openModal,close:()=>showImporter(),toast,title,onApply:async cropped=>{source.canvas=cropped;source.cropped=true;source.regions=null;source.detected=null;source.edits={};showImporter();build()}})
  }
  function resolved(source){
   if(source.regions)return source.regions;
   const key=source.layout||'auto';
   if(key==='auto'){if(!source.detected)source.detected=KS.slice.detect(source.canvas);return source.detected}
   return KS.slice.gridRegions(source.canvas,key,auto.checked)
  }
  function sliceSource(source){
   if(!source||busy)return;
   KS.slice.edit({source:source.canvas,regions:resolved(source),openModal,close:()=>showImporter(),title:'Slice artwork',onApply:async regions=>{const prior=resolved(source);if(JSON.stringify(prior)!==JSON.stringify(regions))source.edits={};source.regions=regions;showImporter();build()}})
  }
  function cropPiece(p){
   if(busy)return;
   const r=p.region,edited=p.source.edits?.[p.localIndex],raw=edited||canvas(r.w,r.h);if(!edited)raw.getContext('2d').drawImage(p.source.canvas,r.x,r.y,r.w,r.h,0,0,r.w,r.h);
   // The crop editor can rotate; keep edited cutout as an independent local canvas.
   KS.crop.edit({source:raw,openModal,close:()=>showImporter(),toast,title:'Crop cutout '+(p.index+1),onApply:async cropped=>{
    p.source.edits=p.source.edits||{};p.source.edits[p.localIndex]=cropped;showImporter();build()
   }})
  }
  const sliceBtn=btn('Slice artwork',()=>sliceSource(sources[0]),'small primary');
  const cropBtn=btn('Crop source image' ,()=>cropSource(sources[0],'Crop source image'),'small');
  function setNotice(msg){notice.textContent=msg;notice.classList.toggle('hidden',!msg)}
  function sourceInfo(s){return s.name+' · '+s.canvas.width+' × '+s.canvas.height+' px'+(s.cropped?' (cropped)':'')}
  function removeSource(id){if(busy)return;sources=sources.filter(s=>s.id!==id);setNotice('');build()}
  function updateSources(){
   const multi=sources.length>1;
   fileLabel.textContent=multi?sources.length+' images selected · '+pieces.length+' cutouts':sources.length?sourceInfo(sources[0])+(pieces.length>1?' · '+pieces.length+(sources[0].regions?' custom slices':' pieces detected or selected'):''):'No images selected';
   chooseBtn.textContent=sources.length?'Add images':'Choose images';
   chooseBtn.disabled=busy||sources.length>=6;picker.disabled=chooseBtn.disabled;libraryBtn.disabled=chooseBtn.disabled;
   clearBtn.disabled=busy;clearBtn.classList.toggle('hidden',!sources.length);
   cropBtn.classList.toggle('hidden',multi||!sources.length);cropBtn.disabled=busy||!sources.length;sliceBtn.classList.toggle('hidden',multi||!sources.length);sliceBtn.disabled=busy||!sources.length;
   layoutField.classList.toggle('hidden',multi);autoLabel.classList.toggle('hidden',multi);
   count.disabled=busy||multi;auto.disabled=busy||multi;
   for(const c of [name,remove,tol,mode,effect,strength,ink])c.disabled=busy;
   for(const c of thumbs.querySelectorAll('button,input'))c.disabled=busy||c.dataset.empty==='true';
  }
  function renderFilters(){
   const kind=effect.value,shape=['silhouette','solid','outline'].includes(kind);
   inkField.classList.toggle('hidden',kind!=='solid');
   strengthField.classList.toggle('hidden',['original','silhouette','solid'].includes(kind));
   filterNote.textContent=shape&&choices.some(v=>!v.p.empty&&!v.p.alpha)?'Some pieces have an opaque background. Enable background removal before using silhouette or outline filters; those pieces stay unchanged.':kind==='outline'?'Black outer contour with a white interior, for easy cutting. Use strength to adjust line thickness.':kind==='silhouette'||kind==='solid'?'Turns the transparent subject into a solid cutout.':'Preview the effect before you save. Original download stays unchanged.';
   for(const choice of choices){
    choice.filtered=filterCutout(choice.p,kind,Number(strength.value),ink.value);
    const c=choice.filtered.canvas,ct=choice.fig.getContext('2d'),k=Math.min(244/c.width,174/c.height);
    ct.clearRect(0,0,260,190);ct.drawImage(c,(260-c.width*k)/2,(190-c.height*k)/2,c.width*k,c.height*k);
   }
   refreshAssetState();
  }
  effect.onchange=renderFilters;strength.onchange=renderFilters;ink.onchange=renderFilters;
  go.disabled=true;
  function setStatus(){
   const selected=choices.filter(c=>c.check.checked&&!c.p.empty).length;
   let msg=selected+' of '+pieces.length+' cutouts selected.';
   if(selected>6)msg+=' Save as multiple packs, or select up to 6 for one card or stencil.';else if(designer&&(replaceLayer||mode.value==='add')&&selected>capacity)msg+=' Only '+capacity+' more fit. Deselect pieces'+(replaceLayer?'.':' or choose Replace.');
   status.textContent=buildError|| (sources.length?msg:'Choose one or more artwork images to begin.');
   go.disabled=busy||!!buildError||!selected||selected>6||(designer&&(replaceLayer||mode.value==='add')&&selected>capacity);
   updateSources();refreshAssetState()
  }
  function build(){
   const multi=sources.length>1;
   const prior=new Map(choices.map(c=>[c.p.key,{checked:c.check.checked,name:c.name.value}]));
   buildError='';pieces=[];choices=[];thumbs.replaceChildren();overview.replaceChildren();overview.classList.add('hidden');filterBox.classList.add('hidden');
   if(!sources.length){setStatus();return}
   try{
    for(const source of sources){
     const src=source.canvas,regions=resolved(source);
     const split=splitRegions(src,regions,remove.checked,Number(tol.value));
     for(const p of split){
      const localIndex=p.index,edited=source.edits?.[localIndex];
      if(edited){const r=splitRegions(edited,KS.slice.gridRegions(edited,'1',false),remove.checked,Number(tol.value))[0];Object.assign(p,{canvas:r.canvas,alpha:r.alpha,empty:r.empty})}
      pieces.push({...p,source,localIndex,key:source.id+':'+regions.length+':'+localIndex,index:pieces.length});
     }
     if(!multi){
      const cw=Math.min(480,src.width),ch=Math.max(1,Math.round(src.height*cw/src.width)),cv=canvas(cw,ch);
      overview.append(cv);overview.classList.remove('hidden');KS.slice.drawRegions(cv,src,regions)
     }
    }
    for(const p of pieces){
     const i=p.index+1,old=prior.get(p.key),sourceCount=resolved(p.source).length,suggested=multi?(fileBase(p.source.name)||('Cutout '+i))+(sourceCount>1?' – Piece '+(p.localIndex+1):''):(suggestions?.layers?.[p.index]||((fileBase(p.source.name)||'Artwork')+(sourceCount>1?' – Piece '+(p.localIndex+1):'')));
     const check=el('input',{type:'checkbox','aria-label':'Include cutout '+i,checked:!p.empty&&(old?.checked??true),disabled:p.empty,'data-empty':String(p.empty)}),nm=el('input',{type:'text',maxlength:90,'aria-label':'Cutout '+i+' name',value:old?old.name:suggested.slice(0,90)}),fig=canvas(260,190);
     const crop=btn('Crop',()=>sourceCount===1&&multi?cropSource(p.source,'Crop image '+i):cropPiece(p),'small'),discard=btn('Remove image',()=>removeSource(p.source.id),'small'),slice=btn('Slice',()=>sliceSource(p.source),'small');crop.setAttribute('aria-label',sourceCount===1&&multi?'Crop image '+i:'Crop cutout '+i);discard.setAttribute('aria-label','Remove image '+i);slice.setAttribute('aria-label','Slice image '+i);
     const mark=el('small',{class:'cutout-save-state'}),choice={p,check,name:nm,fig,filtered:p,mark};
     nm.disabled=p.empty;nm.dataset.empty=String(p.empty);
     let nameTimer;
     const commitName=e=>{clearTimeout(nameTimer);if(!e?.name||p.empty)return;mark.textContent='Saving…';queueSave([e]).then(()=>{refreshAssetState();KS.workbench?.refresh()}).catch(err=>{setNotice(err.message);refreshAssetState()})};
     nm.oninput=()=>{clearTimeout(nameTimer);refreshAssetState();if(nm.value.trim()&&!p.empty){const e=snap(choice);nameTimer=setTimeout(()=>commitName(e),700)}};
     nm.onchange=()=>commitName(snap(choice));
     check.onchange=setStatus;choices.push(choice);
     thumbs.append(el('div',{class:'cutout-tile'},fig,multi?el('p',{class:'source-file-name',title:sourceInfo(p.source)},sourceInfo(p.source)):null,el('label',{class:'cutout-check'},check,p.empty?'Empty '+(multi?'image':'cell'):'Include '+i),nm,mark,el('div',{class:'cutout-actions'},crop,multi&&p.localIndex===0?slice:null,multi&&p.localIndex===0?discard:null)));
    }
    filterBox.classList.remove('hidden');renderFilters()
   }catch(e){buildError=e.message;pieces=[];choices=[];thumbs.replaceChildren();overview.classList.add('hidden');filterBox.classList.add('hidden')}
   setStatus()
  }
  async function loadFiles(files){
   if(!files.length||busy)return;
   const room=6-sources.length,batch=files.slice(0,room),wasEmpty=!sources.length,warnings=[];
   if(files.length>room){
    if(!designer){queuedFiles.push(...files.slice(room));warnings.push(queuedFiles.length+' additional image'+(queuedFiles.length===1?'':'s')+' queued for the next batch. Save the current named assets to continue.')}
    else warnings.push((files.length-room)+' extra image'+(files.length-room===1?' was':'s were')+' not added (6 images maximum).');
   }
   busy=true;setNotice('');setStatus();
   try{
    for(let i=0;i<batch.length;i++){
     status.textContent='Preparing image '+(i+1)+' of '+batch.length+'…';
     try{const c=await decode(batch[i],sources.length||batch.length>1?1600:2400);sources.push({id:++nextId,name:batch[i].name,canvas:c,cropped:false,layout:wasEmpty&&batch.length===1?count.value:'auto'})}
     catch(e){warnings.push(batch[i].name+': '+e.message)}
    }
    if(sources.length===1)count.value=sources[0].layout||'auto';
    if(wasEmpty&&sources.length&&name.value==='My new stencil')name.value=(suggestions?.name||(sources.length>1?'My artwork collection':fileBase(sources[0].name))||'New stencil').slice(0,100);
    setNotice(warnings.join(' '));
   }finally{busy=false;picker.value='';build()}
  }
  name.oninput=refreshAssetState;
  picker.onchange=()=>loadFiles(Array.from(picker.files||[]));
  count.onchange=()=>{if(sources.length===1){sources[0].layout=count.value;sources[0].regions=null;sources[0].edits={}}build()};remove.onchange=build;auto.onchange=build;tol.onchange=build;mode.onchange=setStatus;
  async function save(){
   if(busy||buildError)return;const chosen=choices.filter(c=>c.check.checked&&!c.p.empty);if(!chosen.length)return;const title=name.value.trim();
   if(!title){name.focus();toast('Enter a name for the artwork.');return}if(chosen.length>6||designer&&(replaceLayer||mode.value==='add')&&chosen.length>capacity){setStatus();return}
   const action=designer&&!replaceLayer?mode.value:'replace',keys=chosen.map(c=>signature(c)),entries=snapshots(chosen);busy=true;setStatus();status.textContent='Saving cutouts locally…';
   try{
    const rows=await queueSave(entries),meta=keys.map(sig=>rows.get(sig)),r={layers:newLayers(meta.map(meta=>({meta})),mountPick.value),meta};
    await onImport({name:title,layers:r.layers,meta:r.meta,action});toast('Imported '+r.layers.length+' editable cutout'+(r.layers.length===1?'':'s'))
   }catch(e){busy=false;setStatus();setNotice(e.message)}
  }
  const body=sheet('Import artwork or sheet',exit,hint('Choose photos or AI artwork. Clear sheet gaps are detected automatically. Use Slice artwork to adjust the regions or draw your own. Every selected piece becomes a separate movable layer. Save multiple stencil packs or individual assets without leaving this sheet.'),
    picker,chooseBtn,libraryBtn,fileLabel,notice,el('div',{class:'import-source-actions'},sliceBtn,cropBtn,clearBtn),el('div',{class:'studio-form'},layoutField,field('Artwork set name',name)),overview,
    el('div',{class:'import-options'},autoLabel,el('label',null,remove,' Remove plain background if opaque'),field('Removal strength',tol)),hint('Background removal works best with plain white or solid backgrounds. Review the previews; printed pieces use a simplified cut boundary.'),
    filterBox,field('Mount for new pieces',mountPick),batchBox,thumbs,designer&&!replaceLayer?field('Add or replace layers',mode):null,designer?hint(replaceLayer?'Replace the selected layer with up to '+capacity+' slices. Other layers stay unchanged.':capacity+' of 6 layer slots available. Replace uses all 6 slots.'):hint('Up to 6 layers per stencil. Use the pack tools above to save larger collections.'),status,go,hint('These cutouts and their images are saved on this device. Use your existing editable stencil export or backup to share them. They are decorative cutouts, not a verified folding mechanism.'));
  showImporter();setStatus();if(initialFiles.length)loadFiles(initialFiles)
 }
 KS.studio={decode,prompt,resources,importer,makePrompt,presentationPrompt,splitSheet,splitRegions,persistPieces,newLayers,grid,gridLines,filterCutout,sourceURL,sources};
})();
