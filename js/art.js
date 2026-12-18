(() => {
const colors=[['#442458','#ac78e1','#f9c3df'],['#842f47','#fa886c','#ffda85'],['#134856','#43b8b6','#bdf4cb'],['#612859','#db5791','#ffc8ba']];
function path(c,d,f,s,w=1){
 const p=new Path2D(d);
 if(f){c.fillStyle=f;c.fill(p)}
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
function oval(c,x,y,a,b,f,r=0){
 c.beginPath();c.ellipse(x,y,a,b,r,0,Math.PI*2);c.fillStyle=f;c.fill()
}
function star(c,x,y,s,f='#cf8c33'){
 c.save();c.translate(x,y);c.scale(s/10,s/10);
 path(c,'M0 -14 Q1 -1 10 0 Q1 1 0 14 Q-1 1 -10 0 Q-1 -1 0 -14',f);c.restore()
}
function butterfly(c,i,flap){
 const [edge,base,tip]=colors[i%4];
 for(const side of [-1,1]){
 c.save();c.scale(side*flap,1);
 const g=c.createLinearGradient(0,0,83,-45);g.addColorStop(0,tip);g.addColorStop(.55,base);g.addColorStop(1,edge);
 path(c,'M1 5 C41 -15 77 -4 64 27 Q64 38 53 41 Q49 53 38 50 Q24 61 14 46 Q6 36 1 5',g,edge,3);
 path(c,'M2 6 Q8 -38 75 -64 Q101 -74 87 -37 Q89 -25 79 -21 Q80 -10 67 -6 Q59 7 2 6',g,edge,4);
 for(let j=0;j<5;j++){
 c.save();c.translate(3,4);c.rotate(-.65+j*.14);
 const len=[90,89,81,73,59][j];
 oval(c,len*.47,0,len*.42,4.6,j%2?base:tip);c.restore()
 }
 for(let j=0;j<4;j++){
 c.save();c.translate(3,7);c.rotate(.18+j*.32);
 oval(c,26,0,21,5,j%2?tip:base);c.restore()
 }
 for(const [x,y,r] of [[85,-55,3],[84,-44,2],[79,-32,3],[72,-20,2],[64,-11,2],[56,24,3],[47,36,3],[34,43,3],[21,43,2]])oval(c,x,y,r,r,'#ffebbd');
 c.restore();
 path(c,'M0 -13 Q'+side*3+' -29 '+side*17+' -36',null,edge,1.5);oval(c,side*17,-36,2,2,edge)
 }
 oval(c,0,4,4,23,'#342137');oval(c,0,-16,4,4,'#342137')
}
function motif(c,id,x,y,size,angle=0,i=0,flap=1){
 if(KS.paper?.isClassic(id)){KS.paper.motif(c,id,x,y,size);return;}
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size/190,size/190);
 if(id==='wings') butterfly(c,i,flap);
 if(id==='lights'){
 const g=c.createRadialGradient(0,19,5,0,19,87);g.addColorStop(0,'#fffaa6');g.addColorStop(1,'#ffe83900');
 oval(c,0,19,87,87,g);oval(c,0,10,22,37,'#48324b');oval(c,0,24,20,24,'#ffd543');oval(c,0,29,13,13,'#fffad6');
 for(let s of [-1,1]){
 oval(c,s*32*flap,-13,16*flap,38,'#8eddd9',s*.98);
 path(c,'M0 -24 Q'+s*5+' -48 '+s*24+' -53',null,'#322744',3)
 }
 oval(c,0,-26,17,16,'#322744')
 }
 if(id==='love'){
 const d='M0 68 C-155 -23 -54 -107 0 -45 C54 -107 155 -23 0 68';
 path(c,d,['#ea527f','#f98278','#aa6ac3'][i%3]);
 path(c,'M0 68 C54 35 118 -27 61 -60 Q31 -80 0 -45Z','#6c124530')
 }
 if(id==='book'){
 path(c,'M-75 54 V-28 H-30 V54 M30 54 V-28 H75 V54 M-37 54 V-49 H37 V54','#bd8ce1','#553564',2);
 for(let j of [-52,0,52]){
 c.save();c.translate(j,j?0:-22);
 path(c,'M-32 -26 L0 -69 L32 -26 Z','#e55e82','#64345f',2);
 path(c,'M0 -69 V-88 L25 -82 L0 -76','#fcb953','#653351',2);
 oval(c,0,-6,6,10,'#fff2b9');c.restore()
 }
 path(c,'M-13 54 V28 A13 13 0 0 1 13 28 V54','#603661');
 path(c,'M-91 55 Q-42 39 0 55 Q42 39 91 55 L91 72 Q42 56 0 72 Q-42 56 -91 72Z','#fff6df','#795184',2)
 }
 c.restore()
}
function sprig(c,x,y,a,k){
 c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
 path(c,'M0 0 Q-12 -50 6 -110',null,'#417569',2);
 for(let j=0;j<5;j++)for(const s of [-1,1]){
 c.save();c.translate(j*j*.47-4,-j*18-9);c.scale(s,1);c.rotate(j*.09);
 path(c,'M0 0 Q3 -24 29 -27 Q24 -5 0 0',s===1?'#589886':'#307569');c.restore()
 }
 c.restore()
}
function bloom(c,x,y,r,f){
 for(let j=0;j<8;j++)oval(c,x+r*.6*Math.sin(j*.785),y+r*.6*Math.cos(j*.785),r*.3,r*.52,f,-j*.785);
 oval(c,x,y,r*.34,r*.34,'#ffbd44')
}
KS.art={motif,star,names:{wings:'Butterflies',lights:'Lightning bugs',book:'Storybook',love:'Hearts',plain:'Simple fold'},
cover(c,w,h,id){
 if(KS.paper?.isClassic(id)){KS.paper.decor(c,w,h,id);return;}
 c.save();c.scale(w/400,h/600);c.strokeStyle='#c89551';c.lineWidth=1.4;c.strokeRect(-181,-281,362,562);
 for(const s of [-1,1]){
 sprig(c,s*108,-53,s*.65,.97);sprig(c,s*125,270,-s*.7,.7);
 bloom(c,s*110,-59,18,'#fc9c94');bloom(c,s*139,244,22,'#dca6e4');
 star(c,s*110,-210,10);star(c,s*55,207,7);star(c,s*140,-184,4)
 }
 c.scale(1,1.03*w/h*1.5);motif(c,id==='plain'?'love':id,0,-145,189,-.09);c.restore()
},hero(c){
 c.scale(2,2);c.translate(285,249);
 c.shadowColor='#0a364244';c.shadowBlur=38;c.shadowOffsetY=23;
 path(c,'M-215 -73 L0 -8 L215 -73 L183 7 L0 80 L-183 7Z','#073556');
 c.shadowColor='transparent';
 for(let s of [-1,1]){
 c.save();c.scale(s,1);
 for(let j=3;j>=0;j--){
 c.save();c.translate(0,j*4);
 const g=c.createLinearGradient(0,0,180,0);g.addColorStop(0,'#c2bbab');g.addColorStop(.28,'#fff2df');g.addColorStop(1,'#fffcf4');
 path(c,'M0 -17 Q65 -75 213 -88 L180 -9 Q75 9 0 62Z',j?'#f6dfd6':g,'#b99d78',.9);c.restore()
 }
 sprig(c,10,0,.96,1.5);sprig(c,28,3,1.37,1.1);sprig(c,78,-34,.48,1.1);
 bloom(c,102,-64,24,'#ff937e');bloom(c,66,-29,18,'#fff6ed');bloom(c,144,-44,14,'#ffcb66');
 c.restore()
 }
 for(const [x,y,r] of [[-209,-123,12],[204,-174,13],[-100,-196,10],[112,-105,8],[-236,-97,5],[174,-191,5],[1,-209,6],[228,-51,8],[-170,35,8],[149,47,5]])star(c,x,y,r);
 c.shadowColor='#0a364238';c.shadowBlur=15;c.shadowOffsetY=16;
 motif(c,'wings',-14,-111,236,-.22,2);motif(c,'wings',133,-158,109,.47,1);motif(c,'wings',-151,-138,88,-.55,1);
}};
})();
