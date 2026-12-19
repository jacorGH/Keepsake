/* Inline text formatting + resolution-independent canvas typesetting.
   Text stays plain UTF-16 strings; sparse, non-overlapping style runs inherit the box defaults. */
(()=>{
 const KS=window.KS,INLINE=['font','size','color','weight','italic','underline','strike','shadow','upper'];
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const clean=o=>Object.fromEntries(INLINE.filter(k=>o&&Object.hasOwn(o,k)).map(k=>[k,o[k]]));
 const same=(a,b)=>INLINE.every(k=>a[k]===b[k]);
 function normalize(runs,length){
   const out=[];
   for(const r of (Array.isArray(runs)?runs:[])){
     const start=clamp(Math.floor(r.start),0,length),end=clamp(Math.floor(r.end),0,length),style=clean(r.style);
     if(Number.isFinite(start)&&Number.isFinite(end)&&start<end&&Object.keys(style).length)out.push({start,end,style});
   }
   out.sort((a,b)=>a.start-b.start||a.end-b.end);
   const merged=[];
   for(const r of out){
     const last=merged.at(-1);if(last&&r.start<last.end)r.start=last.end;
     if(r.start>=r.end)continue;
     if(last&&last.end===r.start&&same(last.style,r.style))last.end=r.end;
     else merged.push(r)
   }
   return merged
 }
 function at(runs,pos){return runs.find(r=>r.start<=pos&&pos<r.end)?.style||{}}
 function segments(text,runs,start=0,end=text.length){
   const out=[];let cur=start;
   for(const r of runs){
     if(r.end<=start)continue;if(r.start>=end)break;
     if(cur<r.start)out.push({start:cur,end:Math.min(end,r.start),style:{}});
     out.push({start:Math.max(cur,r.start),end:Math.min(end,r.end),style:r.style});
     cur=Math.min(end,r.end)
   }
   if(cur<end)out.push({start:cur,end,style:{}});
   return out.filter(r=>r.start<r.end)
 }
 function apply(text,runs,start,end,props,reset=false){
   runs=normalize(runs,text.length);start=clamp(start,0,text.length);end=clamp(end,start,text.length);
   if(start>=end)return runs;
   const out=[];
   for(const r of runs){
     if(r.start<start)out.push({start:r.start,end:Math.min(start,r.end),style:r.style});
     if(r.end>end)out.push({start:Math.max(end,r.start),end:r.end,style:r.style})
   }
   for(const r of segments(text,runs,start,end)){
     const style=reset?{}:{...r.style,...clean(props)};
     if(Object.keys(style).length)out.push({...r,style})
   }
   return normalize(out,text.length)
 }
 // Preserve unaffected ranges and inherit formatting inside a replacement.
 function edit(oldText,newText,runs,editHint){
   runs=normalize(runs,oldText.length);if(oldText===newText)return runs;
   let start=0,tail=0;
   // Browser beforeinput selection prevents ambiguity when identical letters repeat.
   if(editHint&&Number.isInteger(editHint.start)&&Number.isInteger(editHint.end)&&editHint.start<=editHint.end&&
      newText.startsWith(oldText.slice(0,editHint.start))&&newText.endsWith(oldText.slice(editHint.end))&&
      newText.length>=editHint.start+oldText.length-editHint.end){
      start=editHint.start;tail=oldText.length-editHint.end
   }else{
     while(start<oldText.length&&start<newText.length&&oldText[start]===newText[start])start++;
     while(tail<oldText.length-start&&tail<newText.length-start&&oldText[oldText.length-1-tail]===newText[newText.length-1-tail])tail++
   }
   const oldEnd=oldText.length-tail,newEnd=newText.length-tail,delta=newEnd-oldEnd,out=[];
   const inherit=clean(at(runs,start<oldEnd?start:Math.max(0,start-1)));
   for(const r of runs){
     if(r.start<start)out.push({start:r.start,end:Math.min(start,r.end),style:r.style});
     if(r.end>oldEnd)out.push({start:Math.max(r.start,oldEnd)+delta,end:r.end+delta,style:r.style})
   }
   if(newEnd>start&&Object.keys(inherit).length&&(start>0||oldEnd>start))out.push({start,end:newEnd,style:inherit});
   return normalize(out,newText.length)
 }
 function common(text,runs,base,start,end){
   const a=segments(text,normalize(runs,text.length),start,end).map(r=>({...base,...r.style})),out={};
   if(!a.length)return base;
   for(const k of INLINE)if(a.every(v=>v[k]===a[0][k]))out[k]=a[0][k];
   return out
 }
 // Render in typographic points, regardless of final output DPI.
 const metricsCanvas=document.createElement('canvas'),metricCtx=metricsCanvas.getContext('2d');
 function layout(el,ctx=metricCtx){
   const text=String(el.text||''),runs=normalize(el.runs,text.length),W=Math.max(.01,el.w*72),H=Math.max(.01,el.h*72),lh=clamp(el.lh||1.2,.8,3);
   const spans=segments(text,runs);
   function flow(scale){
     const measureCache=new Map();
     const styleFor=style=>({...el,...style,size:Math.max(.1,(style.size??el.size??12)*scale)});
     const base=styleFor({}),maxW=W*.985;
     function measure(value,style){
       const str=style.upper?value.toUpperCase():value,px=style.size,font=KS.fontStr(style,px),key=font+'\x00'+str;
       let m=measureCache.get(key);
       if(!m){
         ctx.font=font;const t=ctx.measureText(str||'Mg');
         const ascent=t.fontBoundingBoxAscent??px*.80,descent=t.fontBoundingBoxDescent??px*.20;
         m={width:str?t.width:0,ascent,descent};measureCache.set(key,m)
       }
       return {text:str,font,style,width:m.width,ascent:m.ascent,descent:m.descent}
     }
     let si=0;
     function slice(start,end){
       const a=[];while(si<spans.length&&spans[si].end<=start)si++;
       for(let i=si;i<spans.length&&spans[i].start<end;i++){const r=spans[i];a.push(measure(text.slice(Math.max(start,r.start),Math.min(end,r.end)),styleFor(r.style)))}
       return a
     }
     let lines=[],line=[],width=0,pending=[];
     function finish(){
       const items=line.length?line:[measure('',base)],ascent=Math.max(...items.map(p=>p.ascent)),descent=Math.max(...items.map(p=>p.descent)),px=Math.max(...items.map(p=>p.style.size));
       lines.push({parts:line,width,ascent,descent,height:Math.max(px*lh,ascent+descent)});
       line=[];width=0;pending=[]
     }
     const add=parts=>{line.push(...parts);width+=parts.reduce((a,p)=>a+p.width,0)};
     for(const match of text.matchAll(/\n|[^\S\n]+|[^\s]+/gu)){
       const value=match[0],start=match.index;
       if(value==='\n'){finish();continue}
       const parts=slice(start,start+value.length),pw=parts.reduce((a,p)=>a+p.width,0);
       if(/^\s+$/u.test(value)){if(line.length)pending.push(...parts);continue}
       const sw=pending.reduce((a,p)=>a+p.width,0);
       if(line.length&&width+sw+pw>maxW)finish();
       if(line.length&&pending.length)add(pending);pending=[];
       if(pw>maxW){
         // Split exceptionally long words at grapheme boundaries, preserving their styles.
         for(const p of parts){
           const chars=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(p.text)].map(a=>a.segment):Array.from(p.text);
           for(const ch of chars){
             const item=measure(ch,p.style);
             if(line.length&&width+item.width>maxW)finish();
             add([item])
           }
         }
       }else add(parts)
     }
     finish();
     return {lines,height:lines.reduce((a,l)=>a+l.height,0),width:Math.max(0,...lines.map(l=>l.width)),scale,W,H}
   }
   let result=flow(1);
   const fits=r=>r.height<=H+.05&&r.width<=W+.05;
   if(el.fitText!==false&&!fits(result)){
     let lo=.002,hi=1,best=flow(lo);
     for(let i=0;i<13;i++){const mid=(lo+hi)/2,r=flow(mid);if(fits(r)){lo=mid;best=r}else hi=mid}
     result=best
   }
   result.overflow=!fits(result);return result
 }
 function draw(ctx,el,scale){
   const l=layout(el,ctx),w=l.W,h=l.H;
   ctx.save();ctx.scale(scale/72,scale/72);ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
   let y=el.valign==='top'?-h/2:el.valign==='bottom'?h/2-l.height:-l.height/2;
   // On overflow, show the start of the message rather than cropping both ends.
   if(l.overflow)y=-h/2;
   ctx.textAlign='left';ctx.textBaseline='alphabetic';
   for(const line of l.lines){
     let x=el.align==='left'?-w/2:el.align==='right'?w/2-line.width:-line.width/2;
     const baseline=y+(line.height-line.ascent-line.descent)/2+line.ascent;
     for(const p of line.parts){
       const style=p.style,px=style.size;ctx.font=p.font;ctx.fillStyle=style.color||'#222';
       ctx.shadowColor=style.shadow?'rgba(0,0,0,.5)':'transparent';ctx.shadowBlur=style.shadow?px*.18:0;ctx.shadowOffsetY=style.shadow?px*.04:0;
       ctx.fillText(p.text,x,baseline);
       ctx.shadowColor='transparent';ctx.shadowBlur=ctx.shadowOffsetY=0;
       if(style.underline||style.strike){
         ctx.strokeStyle=style.color||'#222';ctx.lineWidth=Math.max(.5,px*.055);
         ctx.beginPath();if(style.underline){ctx.moveTo(x,baseline+px*.11);ctx.lineTo(x+p.width,baseline+px*.11)}
         if(style.strike){ctx.moveTo(x,baseline-px*.31);ctx.lineTo(x+p.width,baseline-px*.31)}ctx.stroke()
       }
       x+=p.width
     }
     y+=line.height
   }
   ctx.restore();return l
 }
 function overflows(built){return built.surfaces.flatMap(sf=>sf.elements.filter(e=>e.type==='text'&&e.role&&e.text?.trim()&&layout(e).overflow).map(e=>({surface:sf.key,role:e.role,text:e.text})))}
 KS.text={INLINE,normalize,at,apply,edit,common,layout,draw,overflows};
})();
