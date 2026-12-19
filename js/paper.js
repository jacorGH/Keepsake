/* Keepsake original paper-cut art and pop-up layouts. See LICENSE-ART.txt. */
(() => {
 const palette={cream:'#fff3dc',gold:'#d89a3b',ink:'#183d4a',red:'#b63b47',green:'#2e775f',dark:'#174b43'};
 const path=(c,d,f,s,w=1)=>{const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}};
 const rect=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
 const line=(c,x,y,X,Y,s,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=s;c.lineWidth=w;c.stroke()};
 const oval=(c,x,y,a,b,f)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=f;c.fill()};
 const star=(c,x,y,r,f=palette.gold)=>{c.save();c.translate(x,y);c.scale(r/10,r/10);path(c,'M0 -12 L3 -3 10 0 3 3 0 12 -3 3 -10 0 -3 -3Z',f);c.restore()};
 // Every piece has a continuous cutting boundary in 240 × h coordinates.
 const art={};function piece(id,title,h,cut,draw){art[id]={id,title,w:240,h,cut,draw}}
 function tier(id,title,h,base,icing,candles){
  const outline=candles?'M8 57 Q8 48 20 48 H39 V18 H52 V8 Q60 -2 68 8 V18 H76 V48 H109 V18 H122 V8 Q130 -2 138 8 V18 H146 V48 H179 V18 H192 V8 Q200 -2 208 8 V18 H216 V48 Q232 48 232 57 V'+(h-6)+' Q232 '+h+' 224 '+h+' H16 Q8 '+h+' 8 '+(h-6)+'Z':'M8 10 Q8 2 18 2 H222 Q232 2 232 10 V'+(h-8)+' Q232 '+h+' 224 '+h+' H16 Q8 '+h+' 8 '+(h-8)+'Z';
  piece(id,title,h,outline,c=>{
    const y=candles?48:2;rect(c,8,y,224,h-y,base);rect(c,8,h-13,224,13,'#ad715a30');
    for(let x=10;x<232;x+=24){path(c,'M'+x+' '+y+' h24 v18 q-7 18 -12 0 q-6 -4 -12 0Z',icing);oval(c,x+10,h-11,2.5,2.5,'#fff4d9')}
    rect(c,8,y,224,8,icing);
    for(let x=29;x<230;x+=41){line(c,x,y+30,x+5,y+33,'#9e674a',2);line(c,x+3,y+37,x-2,y+39,'#e89d4d',2)}
    if(candles)for(let x of [58,128,198]){rect(c,x-8,15,17,37,'#fff7dc');for(let k=0;k<4;k++)line(c,x-8,17+k*8,x+9,24+k*8,'#4b9697',3);path(c,'M'+x+' 18 Q'+(x-15)+' 9 '+x+' 0 Q'+(x+13)+' 10 '+x+' 18Z','#e6a238')}
  })
 }
 tier('tier1','Bottom cake tier',76,'#cb644f','#ffeabb',false);
 tier('tier2','Middle cake tier',83,'#e5ad67','#fff1d1',false);
 tier('tier3','Cake top & candles',120,'#5a9b91','#fff3d9',true);
 piece('balloon','Birthday balloons',228,'M118 228 L18 122 Q-7 86 12 47 Q31 8 73 25 Q91 0 120 0 Q154 0 168 30 Q218 10 232 59 Q250 103 218 138 L130 228Z',c=>{
   line(c,124,225,52,95,'#97724b',2);line(c,124,225,120,94,'#97724b',2);line(c,124,225,190,111,'#97724b',2);
   for(const [x,y,r,f] of [[52,70,48,'#d18942'],[188,87,47,'#287f83'],[120,54,50,'#b54a57']]){oval(c,x,y,r,r*1.13,f);oval(c,x-r*.35,y-r*.34,r*.13,r*.28,'#ffffff50');path(c,'M'+x+' '+(y+r*1.1)+' l-6 10 h12Z',f)}
   path(c,'M124 204 Q90 183 99 214 L124 219 Q150 187 153 211 L124 222Z','#c88d37')
 });
 piece('gift','Ribbon present',195,'M8 68 H83 Q45 55 61 20 Q78 -8 120 40 Q162 -8 181 20 Q195 55 157 68 H232 V187 Q232 195 224 195 H16 Q8 195 8 187Z',c=>{
   rect(c,8,68,224,127,'#2e7e83');rect(c,16,77,208,20,'#195263');rect(c,8,68,224,23,'#509f9c');rect(c,102,68,36,127,'#e6ac43');rect(c,102,68,12,127,'#f3d98c');
   for(let x=25;x<220;x+=29)for(let y=112;y<190;y+=28)if(x<91||x>148)star(c,x,y,4,'#a9d4b8');
   for(let side of [-1,1]){c.save();c.translate(120,55);c.scale(side,1);path(c,'M0 15 Q-10 -50 45 -44 Q80 -9 0 15Z','#d89b31');path(c,'M4 8 Q15 -28 43 -29 Q63 -13 4 8Z','#865b24');path(c,'M0 10 L53 49 27 43 18 56Z','#efbf56');c.restore()}
   oval(c,120,56,15,12,'#f9d482')
 });
 piece('heart','Folded heart',216,'M120 210 C93 188 7 128 7 65 Q7 9 60 9 Q101 9 120 49 Q140 9 180 9 Q233 9 233 65 C233 128 147 188 120 210Z',c=>{
   rect(c,0,0,240,216,'#b93e4e');path(c,'M120 210 C93 188 7 128 7 65 Q7 9 60 9 Q101 9 120 49Z','#d55c60');path(c,'M120 210 L120 49 Q140 9 180 9 Q233 9 233 65 C233 128 147 188 120 210Z','#a82f44');
   path(c,'M17 66 Q18 24 58 22 Q100 22 120 62 Q139 22 181 22 Q221 22 222 66 C220 120 155 178 120 197 C68 160 18 116 17 66Z',null,'#edd6a2',2);
   for(let x of [88,152])star(c,x,95,10,'#f1cb79');star(c,120,121,13,'#ffe4a1')
 });
 piece('roses','Paper rose bouquet',246,'M106 242 L45 185 L18 119 Q0 89 25 67 Q6 28 47 18 Q73 13 91 33 Q90 1 121 1 Q150 1 162 33 Q194 5 217 23 Q242 44 217 69 Q251 95 218 124 L199 184 L134 242Z',c=>{
   path(c,'M119 212 L15 92 Q58 83 120 154 Q164 65 229 87Z','#5a9677');path(c,'M120 205 L19 121 Q62 105 120 154 Q184 98 218 122Z','#226b59');
   for(const [x,y,r,f] of [[45,53,35,'#d77969'],[197,54,36,'#b44e56'],[117,39,36,'#be3d4c'],[72,102,35,'#eda178'],[169,102,37,'#d1665c'],[122,86,34,'#e58c7b']]){
    oval(c,x,y,r,r,f);c.save();c.translate(x,y);c.scale(r/36,r/36);path(c,'M-29 -7 Q-20 -30 3 -27 Q20 -25 28 -5 Q20 19 0 22 Q-20 15 -14 -5 Q0 -22 14 -3 Q8 11 -4 6',null,'#863c4b',2.5);c.restore()
   }
   path(c,'M27 135 L120 176 214 135 184 207 124 242 57 205Z','#e9cba1');path(c,'M27 135 L125 242 57 205Z','#d39f78');path(c,'M214 135 L124 242 184 207Z','#bf956f');path(c,'M66 190 Q89 170 119 196 Q160 170 182 190 L157 209 119 202 82 212Z','#9f3c4b')
 });
 function treePiece(id,title,h,green){
  piece(id,title,h,'M120 1 L236 '+(h-12)+' Q240 '+(h-5)+' 225 '+(h-2)+' Q120 '+(h+5)+' 15 '+(h-2)+' Q0 '+(h-5)+' 4 '+(h-12)+'Z',c=>{
   path(c,'M120 1 L236 '+(h-12)+' Q240 '+(h-5)+' 225 '+(h-2)+' Q120 '+(h+5)+' 15 '+(h-2)+' Q0 '+(h-5)+' 4 '+(h-12)+'Z',green);
   path(c,'M120 1 L120 '+h+' Q55 '+h+' 15 '+(h-2)+' L4 '+(h-12)+'Z','#ffffff22');
   path(c,'M26 '+(h-22)+' Q120 '+(h-45)+' 214 '+(h-22),null,'#f1d487',3);
   for(let j=0;j<5;j++){const x=46+j*37;oval(c,x,h-31+(Math.abs(j-2)*3),5,5,j%2?'#e9ba55':'#a64442')}
  })
 }
 treePiece('fir1','Lower evergreen bough',111,'#1b614b');treePiece('fir2','Middle evergreen bough',111,'#367f58');treePiece('fir3','Evergreen crown',156,'#49865b');
 piece('tree','Decorated evergreen',250,'M120 3 L144 47 H135 L194 113 H175 L226 181 H205 L237 229 H142 V248 H98 V229 H3 L35 181 H14 L65 113 H46 L105 47 H96Z',c=>{
   rect(c,98,222,44,28,'#936644');for(const [y,w,f] of [[167,236,'#195c49'],[110,207,'#25795b'],[62,159,'#45966a'],[3,96,'#589d65']])path(c,'M120 '+y+' L'+(120+w/2)+' '+(y+64)+' H'+(120-w/2)+'Z',f);
   star(c,120,38,13,'#f8d587');for(const [x,y] of [[80,98],[145,84],[55,155],[159,146],[97,187],[189,211],[58,218],[124,124]])oval(c,x,y,6,6,(x+y)%2?'#d66153':'#efcf77')
 });
 piece('snow','Snowman',238,'M90 5 H152 V37 H168 V53 Q186 63 186 96 Q202 103 229 78 L238 86 L197 128 Q216 153 216 178 Q216 237 120 237 Q24 237 24 178 Q24 150 43 127 L2 89 11 80 56 107 Q56 69 80 53 H69 V37 H90Z',c=>{
  line(c,55,130,5,86,'#936640',9);line(c,181,130,233,84,'#936640',9);oval(c,120,180,93,57,'#d7e6e4');oval(c,120,176,88,61,'#fdf9ef');oval(c,121,90,66,53,'#fdf9ef');
  rect(c,90,5,62,40,'#1a3d4d');rect(c,69,38,99,17,'#1a3d4d');rect(c,90,30,62,10,'#b94e4c');
  path(c,'M62 121 Q120 151 180 119 V138 Q124 168 62 137Z','#b94e4c');path(c,'M151 139 L180 135 188 200 164 194Z','#b94e4c');
  for(let x of [100,141])oval(c,x,85,5,6,'#183d4a');path(c,'M120 97 L158 106 120 111Z','#dc8b36');for(let y of [160,183,206])oval(c,120,y,5,5,'#365366');path(c,'M100 108 Q120 129 140 108',null,'#365366',2)
 });
 piece('cottage','Christmas cottage',212,'M7 86 L120 7 171 43 V18 H194 V60 L232 87 V209 H7Z',c=>{
   rect(c,17,79,206,133,'#ac5b43');rect(c,171,18,23,45,'#be7959');path(c,'M7 86 L120 7 232 87 220 101 120 34 18 101Z','#1d5360');
   path(c,'M7 86 L120 7 232 87 220 91 120 24 18 91Z','#fff8e7');
   for(let y=101;y<208;y+=23)line(c,17,y,223,y,'#d68e6d',1.5);
   for(let x of [47,167]){rect(c,x-18,114,38,47,'#fff3ba');rect(c,x-3,114,5,47,'#b37548');rect(c,x-18,135,38,4,'#b37548')}
   path(c,'M98 212 V164 Q98 141 120 141 Q142 141 142 164 V212Z','#245c60');oval(c,132,185,3,3,'#ffd06d');oval(c,120,80,13,13,'#366d59');rect(c,116,88,8,8,'#c65c50');rect(c,6,199,226,13,'#fff9ee')
 });
 piece('stable','Bethlehem stable',266,'M7 120 L111 53 V40 L98 23 112 24 120 2 128 24 142 23 129 40 V53 L233 120 219 137 215 265 H25 L21 137Z',c=>{
  star(c,120,27,21,'#e2b24f');rect(c,117,33,6,24,'#d2a24e');c.translate(0,38);
  rect(c,15,80,210,148,'#16394c');for(const [x,y] of [[42,109],[83,71],[161,88],[201,121],[134,48]])star(c,x,y,4,'#e9c465');
  path(c,'M7 82 L120 10 233 82 219 96 120 35 21 96Z','#835c3c');
  path(c,'M14 84 L120 21 226 84 222 90 120 30 18 90Z','#d4b17a');
  for(let x of [25,194]){rect(c,x,88,21,140,'#936c47');rect(c,x+3,93,5,135,'#c59b62')}
  rect(c,25,214,190,14,'#dbba83');path(c,'M25 226 Q120 193 215 226Z','#dfbd83')
 });
 piece('family','Mary, Joseph & baby Jesus',228,'M5 221 V147 Q13 119 38 103 Q24 75 41 51 Q54 30 79 39 Q105 44 104 88 L104 106 L134 106 Q121 76 134 49 Q149 25 177 32 Q204 41 200 83 L200 101 Q232 122 235 163 V221Z', c=>{
   oval(c,67,66,33,36,'#d6ae53');oval(c,167,59,35,37,'#d6ae53');path(c,'M7 221 Q3 137 51 105 Q44 80 50 49 Q78 31 94 55 L100 102 Q128 150 116 221Z','#307b99');path(c,'M19 221 Q19 143 55 119 L70 220Z','#24556e');
   oval(c,75,72,15,22,'#e8b784');path(c,'M56 69 Q55 42 80 43 Q107 55 91 85 L88 65 Q72 49 56 69Z','#a4cbd0');
   path(c,'M129 221 Q123 140 145 103 Q126 65 147 44 Q169 27 190 47 Q211 73 189 104 Q228 126 234 221Z','#a56d43');path(c,'M168 108 L188 106 Q215 145 217 221 H177Z','#6e4d36');oval(c,166,65,17,23,'#d8a16e');path(c,'M150 70 Q164 92 183 68 Q182 104 165 100 Q153 94 150 70Z','#573b2e');line(c,206,103,213,218,'#6d452c',5);
   path(c,'M63 173 H178 L157 208 H84Z','#926036');line(c,86,192,74,221,'#745035',5);line(c,157,192,169,221,'#745035',5);oval(c,120,170,42,12,'#eed29a');path(c,'M87 164 Q136 145 158 172 Q123 190 87 178Z','#fff1dc');oval(c,94,167,12,10,'#e2b483');path(c,'M100 177 Q119 162 150 178',null,'#b4cacc',2)
 });
 piece('bethstar','Star of Bethlehem',220,'M120 2 L140 72 220 35 164 101 238 110 164 126 220 193 141 159 120 218 99 159 20 193 76 126 2 110 76 101 20 35 100 72Z',c=>{
   rect(c,0,0,240,220,'#dca648');for(let j=0;j<8;j++){c.save();c.translate(120,110);c.rotate(j*Math.PI/4);path(c,'M0 0 L-16 -35 0 -107 9 -38Z',j%2?'#f0c864':'#fff0b0');c.restore()}
 });
 const L=(piece,x,y,size,depth=.17)=>({piece,x,y,size,depth});
 const designs={
  cake:{name:'Birthday cake',group:'Birthday',theme:'birthday',difficulty:'Easy',title:'Happy Birthday!',sub:'Make a wish',msg:'Here’s to another wonderful year of you! Wishing you joy, laughter, and all your favorite things.',layers:[L('tier3',-.11,.02,.57,.12),L('tier2',-.11,.245,.78,.20),L('tier1',-.11,.49,.96,.30)]},
  balloons:{name:'Balloons & gifts',group:'Birthday',theme:'birthday',difficulty:'Easy',title:'Happy Birthday!',sub:'Let’s celebrate',msg:'May your special day be filled with happiness and a whole lot of fun!',layers:[L('balloon',.04,.16,.88,.16),L('gift',.40,.63,.45,.30)]},
  present:{name:'Birthday present',group:'Birthday',theme:'birthday',difficulty:'Easy',title:'A little surprise',sub:'Just for you',msg:'Wishing you a birthday full of wonderful surprises!',layers:[L('gift',.15,.36,.93,.22)]},
  valentine:{name:'Folded hearts',group:'Valentine’s Day',theme:'love',difficulty:'Easy',title:'Happy Valentine’s Day',sub:'Always & forever',msg:'Every day with you is a gift. I love you, today and always.',layers:[L('heart',.11,.23,.92,.14),L('heart',.46,.67,.46,.30)]},
  bouquet:{name:'Rose bouquet',group:'Valentine’s Day',theme:'love',difficulty:'Easy',title:'With all my love',sub:'For my favorite person',msg:'Thank you for making the little moments so beautiful. I love you!',layers:[L('roses',.13,.26,.90,.19),L('heart',.46,.71,.34,.31)]},
  fir:{name:'Christmas tree',group:'Christmas',theme:'holiday',difficulty:'Easy',title:'Merry Christmas',sub:'Joy & peace',msg:'May your home be warm, your heart be full, and your Christmas be blessed.',layers:[L('fir3',.08,.01,.55,.10),L('fir2',.08,.33,.75,.19),L('fir1',.08,.62,.98,.29),L('gift',.47,.85,.31,.34)]},
  snowman:{name:'Winter wonderland',group:'Christmas',theme:'holiday',difficulty:'Easy',title:'Let it snow!',sub:'Warm wishes',msg:'Sending a little winter magic and lots of love your way this Christmas.',layers:[L('tree',-.13,.08,.60,.12),L('snow',.28,.51,.74,.26)]},
  village:{name:'Christmas village',group:'Christmas',theme:'holiday',difficulty:'Layered',title:'Merry Christmas',sub:'Home for the holidays',msg:'May the warmth and wonder of Christmas stay with you all year long.',layers:[L('tree',-.25,.12,.52,.10),L('cottage',.23,.29,.83,.17),L('snow',.12,.72,.48,.30)]},
  nativity:{name:'Nativity scene',group:'Christmas',theme:'nativity',difficulty:'Layered',title:'O Holy Night',sub:'For unto us a child is born',msg:'For unto you is born this day in the city of David a Saviour, which is Christ the Lord.\n— Luke 2:11 (KJV)\n\nMay His peace fill your Christmas.',layers:[L('stable',-.13,.18,.98,.15),L('family',-.06,.37,.77,.30)]},
  custom:{name:'Custom pop-up',group:'Custom',theme:'classic',difficulty:'Custom',title:'Just for you',sub:'Made with love',msg:'Write your own special message here.',layers:[L('heart',.12,.37,.83,.20)]}
 };
 const isClassic=id=>Object.hasOwn(designs,id);
 const layersFor=(id,settings={})=>JSON.parse(JSON.stringify(settings.popupLayers??designs[id]?.layers??[]));
 const leading=id=>({cake:'tier3',balloons:'balloon',present:'gift',valentine:'heart',bouquet:'roses',fir:'tree',snowman:'snow',village:'cottage',nativity:'family','village-deluxe':'deluxe-chalet','nativity-deluxe':'deluxe-family',custom:'heart'}[id]);
 // Build a single connected, easy-to-cut contour around a transparent photo.
 const hullCache=new WeakMap();
 function hull(img,hh){
   let pts=hullCache.get(img);
   if(!pts){
     const cv=document.createElement('canvas');cv.width=96;cv.height=96;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,96,96);
     const a=c.getImageData(0,0,96,96).data,ps=[];
     for(let y=0;y<96;y++){let lo=-1,hi=-1;for(let x=0;x<96;x++)if(a[(y*96+x)*4+3]>35){if(lo===-1)lo=x;hi=x}
      if(lo!==-1){ps.push([lo,y],[hi,y])}
     }
     ps.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
     const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
     const half=arr=>{let h=[];for(const pt of arr){while(h.length>=2&&cross(h.at(-2),h.at(-1),pt)<=0)h.pop();h.push(pt)}return h.slice(0,-1)};
     pts=[...half(ps),...half(ps.slice().reverse())];if(pts.length<3)pts=[[0,0],[95,0],[95,95],[0,95]];
     hullCache.set(img,pts)
   }
   const path=new Path2D();
   pts.forEach(([x,y],i)=>{
     const X=4+232*x/95,Y=4+(hh-8)*y/95;
     let a=clampVal(X+(X-120)*.026,0,240),b=clampVal(Y+(Y-hh/2)*.026,0,hh);
     if(i===0)path.moveTo(a,b);else path.lineTo(a,b)
   });path.closePath();return path
 }
 const clampVal=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 function drawPiece(c,id,x,y,w,{outline=false,cut=false,image=null,shape='rectangle',layer=null}={}){
  const a=art[id];if(!a&&id!=='photo'&&id!=='drawn')return;
  const h=id==='drawn'?(layer?.ratio||1)*w:id==='photo'?(image? Math.min(1.65,Math.max(.4,image.height/image.width))*w:w):a.h/a.w*w;
  c.save();c.translate(x,y);c.scale(w/240,w/240);
  if(id==='drawn'){
   const p=new Path2D(),hh=h/w*240,pts=layer?.points||[];
   pts.forEach(([x,y],i)=>i?p.lineTo(x*240,y*hh):p.moveTo(x*240,y*hh));p.closePath();
   c.fillStyle=outline?'#fff':layer?.color||'#327d79';c.fill(p);
   if(cut){c.lineWidth=1.4;c.strokeStyle='#132e37';c.stroke(p)}
  }else if(id==='photo'){
   const hh=h/w*240,shapePath=new Path2D();
   if(shape==='oval')shapePath.ellipse(120,hh/2,119,hh/2-.5,0,0,2*Math.PI);
   else if(shape==='subject'&&image)shapePath.addPath(hull(image,hh));
   else shapePath.rect(0,0,240,hh);
   c.save();c.clip(shapePath);c.fillStyle=outline?'#fff':'#fffaf0';c.fillRect(0,0,240,hh);
   if(!outline&&image){const pad=shape==='subject'?4:0,r=Math.min((240-2*pad)/image.width,(hh-2*pad)/image.height);c.drawImage(image,(240-image.width*r)/2,(hh-image.height*r)/2,image.width*r,image.height*r)}
   c.restore();if(cut){c.strokeStyle='#132e37';c.lineWidth=1.4;c.stroke(shapePath)}
  }else{
   const silhouette=new Path2D(a.cut);c.save();c.clip(silhouette);
   if(!outline){rect(c,0,0,240,a.h,'#f7efdb');a.draw(c)}
   else rect(c,0,0,240,a.h,'#fff');
   c.restore();if(cut){c.strokeStyle='#132e37';c.lineWidth=1.4;c.stroke(silhouette)}
  }
  c.restore();return h
 }
 function motif(c,id,x,y,w){
  const k=leading(id);if(!k)return;const a=art[k];drawPiece(c,k,x-w/2,y-w*a.h/a.w/2,w)
 }
 function decor(c,w,h,id,inside=false){
  c.save();c.scale(w/400,h/600);
  const g=designs[id]?.group,red=g==='Valentine’s Day'?'#ba535e':g==='Christmas'?'#266652':'#317b83',gold='#be934a';
  c.strokeStyle=gold;c.lineWidth=1.2;c.strokeRect(-185,-285,370,570);c.strokeStyle=red;c.lineWidth=.7;c.strokeRect(-179,-279,358,558);
  for(const s of [-1,1])for(const sy of [-1,1]){
    for(let j=0;j<5;j++){const x=s*(159-j*13),y=sy*(258-j*5);star(c,x,y,3+(j%3)*2,j%2?gold:red)}
  }
  if(id==='village-deluxe'||id==='nativity-deluxe'){
   for(const sx of [-1,1])for(const sy of [-1,1]){
    c.save();c.translate(sx*164,sy*262);c.scale(-sx,-sy);
    const leaf=id==='nativity-deluxe'?'#65836a':'#285b45';
    path(c,'M0 0 Q31 30 74 21 M0 0 Q15 37 18 69',null,gold,1.5);
    for(let j=0;j<4;j++){
      c.save();c.translate(15+j*13,10+j*4);c.rotate(.3);
      path(c,'M0 0 Q4 -14 21 -10 Q15 2 0 0Z',leaf);path(c,'M0 0 Q12 5 18 17 Q2 13 0 0Z','#81956b');c.restore();
      c.save();c.translate(6+j*4,14+j*13);c.rotate(1.0);path(c,'M0 0 Q5 -13 19 -10 Q14 3 0 0Z',leaf);c.restore();
    }
    if(id==='village-deluxe'){for(const [x,y] of [[2,5],[13,2],[10,13]])oval(c,x,y,4.5,4.5,'#aa3942')}
    else star(c,7,6,12,'#bf9954');
    c.restore()
   }
  }
  if(!inside){
   if(id==='cake'){drawPiece(c,'tier1',-103,-114,206);drawPiece(c,'tier2',-82,-161,164);drawPiece(c,'tier3',-60,-225,120)}
   else if(id==='nativity'){drawPiece(c,'stable',-84,-260,168);drawPiece(c,'family',-65,-181,130)}
   else motif(c,id,0,-137,178);
  }
  c.restore()
 }
 KS.paper={art,designs,isClassic,layersFor,drawPiece,motif,decor,leading,star};
})();
/* Rendering uses affine projection of rigid paper planes; no WebGL or remote renderer. */
(()=>{
 const P=KS.paper;
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 function texture(layer,photos){
  const img=photos?.get(layer.photoId),a=P.art[layer.piece];
  const r=layer.piece==='drawn'?layer.ratio:a?a.h/a.w:img?clamp(img.height/img.width,.4,1.65):1;
  const c=make(480,Math.ceil(480*r));
  P.drawPiece(c.getContext('2d'),layer.piece,0,0,480,{image:img,shape:layer.shape,layer});
  return c
 }
 function prepare(layers,photos){return layers.map(l=>({...l,tex:texture(l,photos)}))}
 function flat(c,text,a,b,d,light=0){
  c.save();c.transform((b[0]-a[0])/text.width,(b[1]-a[1])/text.width,(d[0]-a[0])/text.height,(d[1]-a[1])/text.height,a[0],a[1]);
  c.drawImage(text,0,0);
  if(light){c.globalCompositeOperation='source-atop';c.fillStyle='rgba(23,48,52,'+light+')';c.fillRect(0,0,text.width,text.height)}
  c.restore()
 }
 function frame(c,p,id,t,cam,opts){
  if(P.frame3D)return P.frame3D(c,p,id,t,cam,false,opts);
  const W=c.canvas.width,H=c.canvas.height,h=p.front.height/p.front.width;
  const q=clamp(t/1.4),e=q*q*(3-2*q),angle=e*2.53,co=Math.cos(angle),si=Math.sin(angle);
  const k=e,sc=Math.min(W*(.53-.09*k),H*(.76-.04*k)/h);
  const midx=W/2-sc*(.50-.42*k),midy=H*(.50+.09*k);
  const proj=(x,y,z=0)=>[midx+sc*(x*(1-.04*k)+y*.18*k-z*.12*k),midy+sc*(y*(1-.39*k)-z*.88*k+x*.08*k)];
  const p0=proj(0,-h/2),p1=proj(1,-h/2),p2=proj(0,h/2),p3=proj(1,h/2);
  const l1=proj(co,-h/2,si),l2=proj(co,h/2,si);
  c.clearRect(0,0,W,H);
  c.save();
  // softened shadow beneath the book and a small binding thickness
  c.shadowColor='#12323b42';c.shadowBlur=W*.036;c.shadowOffsetY=W*.025;
  c.beginPath();for(const [i,v] of [l1,p0,p1,p3,p2,l2].entries())i?c.lineTo(...v):c.moveTo(...v);c.closePath();c.fillStyle='#465958';c.fill();c.restore();
  const right=p.right||p.note||p.back||p.front;
  flat(c,right,p0,p1,p2);
  // A cover turns as one plane. The inner face becomes visible after the halfway point.
  if(co>=0)flat(c,p.front,p0,l1,p2);
  else flat(c,p.left||p.front,l1,p0,l2,.07*k);
  if(e<.19)return;
  c.save();c.strokeStyle='#86775555';c.lineWidth=Math.max(1,W*.003);c.beginPath();c.moveTo(...p0);c.lineTo(...p2);c.stroke();c.restore();
  const strength=clamp((e-.19)/.68);
  const sprites=p.paperTextures||prepare(P.layersFor(id));
  // Back-to-front ordering follows the authored layers, so details overlap like paper.
  for(let i=0;i<sprites.length;i++){
   const l=sprites[i],img=l.tex,r=img.height/img.width;
   const x=l.x+.04,y=(l.y-.5)*h*.84+.04+(l.depth-.18)*.23;
   const ww=l.size*.83,hh=ww*r,raise=clamp(strength*1.1-i*.025);
   const z=.025+l.depth*.23*raise;
   const cx=x-.02,base=proj(cx,y,z);
   c.save();c.globalAlpha=raise;c.fillStyle='#1a35301d';c.beginPath();c.ellipse(base[0]+sc*.04,base[1]+sc*.02,sc*ww*.39,sc*.044,0,0,Math.PI*2);c.fill();c.restore();
   // Visible reverse-fold support, drawn under the artwork.
   const tabw=Math.min(ww*.31,.16),tabtop=proj(cx-tabw/2,y,z+.095*raise),tabright=proj(cx+tabw/2,y,z+.095*raise),
    tb=proj(cx+tabw/2,y+.10,0),ta=proj(cx-tabw/2,y+.10,0);
   c.save();c.globalAlpha=raise;c.beginPath();[tabtop,tabright,tb,ta].forEach((pt,j)=>j?c.lineTo(...pt):c.moveTo(...pt));c.closePath();c.fillStyle='#dfd0b0';c.fill();c.restore();
   // Art pivots upright; each layer shares the original paper cut-out asset.
   const lean=(1-raise)*hh*.85,high=hh*raise;
   const bl=proj(cx-ww/2,y,z),br=proj(cx+ww/2,y,z),tl=proj(cx-ww/2,y-lean,z+high),tr=proj(cx+ww/2,y-lean,z+high);
   c.save();c.globalAlpha=clamp(raise*2);
   c.shadowColor='#18383235';c.shadowBlur=W*.009;c.shadowOffsetX=W*.006;c.shadowOffsetY=W*.008;
   if(l.piece==='photo')flat(c,img,tl,tr,bl);
   else{
     const mt=proj(cx,y-lean+.06*raise,z+high),mb=proj(cx,y+.06*raise,z);
     // Split the cutout along its centre fold, retaining transparent contours.
     const half=img.width/2;
     const face=(sx,a,b,d)=>{c.save();c.transform((b[0]-a[0])/half,(b[1]-a[1])/half,(d[0]-a[0])/img.height,(d[1]-a[1])/img.height,a[0],a[1]);c.drawImage(img,sx,0,half,img.height,0,0,half,img.height);c.restore()};
     face(0,tl,mt,bl);face(half,mt,tr,mb);
   }
   c.restore();
  }
 }
 function drawSurface(sf,sz=550,getImage=()=>null){
  const scale=sz/Math.max(sf.w,sf.h),c=make(Math.round(sf.w*scale),Math.round(sf.h*scale));
  KS.drawSurface(c.getContext('2d'),sf,scale,{preview:false,getImage});return c
 }
 function split(p){
  if(!p.inside)return;
  const sw=Math.floor(p.inside.width/2),sh=p.inside.height;
  p.left=make(sw,sh);p.right=make(sw,sh);
  p.left.getContext('2d').drawImage(p.inside,0,0);p.right.getContext('2d').drawImage(p.inside,-sw,0)
 }
 function sample(id){
  const d=P.designs[id],b=KS.build({type:'card',settings:{...KS.DEFAULTS.card,theme:d.theme,front:'art',insideLeft:'art',effect:id},content:{'front-title':{text:d.title},'front-sub':{text:d.sub},'inside-msg':{text:d.msg}}});
  const p={};b.surfaces.forEach(sf=>p[sf.key]=drawSurface(sf));split(p);p.paperTextures=prepare(P.layersFor(id));return p
 }
 function fromProject(project,base=project.settings.effect,getImage=(id,f)=>KS.photos.get(id,f),sz=700){
  const b=KS.build({...project,settings:{...project.settings,effect:base}}),p={};
  b.surfaces.forEach(sf=>p[sf.key]=drawSurface(sf,sz,getImage));split(p);p.paperTextures=prepare(b.paper||[]);return p
 }
 function thumb(id,width=420,height=320){
  const c=make(width,height),d=P.designs[id];
  const p=id==='custom'?fromProject({type:'card',settings:{...KS.DEFAULTS.card,theme:d.theme,front:'art',insideLeft:'art',effect:id,templateHidden:KS.templateGroupKeys,popupLayers:[]},content:{}},id,()=>null):sample(id);
  frame(c.getContext('2d'),p,id,6);return c
 }
 Object.assign(P,{texture,prepare,frame,split,sample,fromProject,thumb});
})();
