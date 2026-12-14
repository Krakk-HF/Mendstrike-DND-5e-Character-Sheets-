function featureList({sheet,card,el,button,save,render}) {
 const c=card('Actions & traits')
 for(const f of sheet.features){
   const d=el('details',c);el('summary',d,f.name+(f.track?' · '+f.current+'/'+f.max:''))
   const input=(title,type,value,fn)=>{
     const e=el(type==='textarea'?'textarea':'input',el('label',d,title));if(type!=='textarea')e.type=type
     if(type==='checkbox')e.checked=value;else e.value=value
     e.onchange=()=>{fn(type==='checkbox'?e.checked:e.value);save();render()};return e
   }
   input('Name','text',f.name,v=>f.name=v.trim()||'Feature')
   input('Description','textarea',f.description,v=>f.description=v)
   const select=(title,opts,key)=>{
     const s=el('select',el('label',d,title));for(const name of opts)el('option',s,name)
     s.value=f[key];s.onchange=()=>{f[key]=s.value;save()}
   }
   select('Action type',['Action','Bonus action','Reaction','Movement','Passive','Other'],'type')
   input('Track uses','checkbox',f.track,v=>f.track=v)
   if(f.track){
     const maximum=n=>{if(Number.isSafeInteger(n)&&n>=0){f.max=n;f.current=Math.min(f.current,n)}}
     input('Maximum uses','number',f.max,v=>maximum(Number(v)))
     for(const [title,delta] of [['− Max',-1],['+ Max',1]])button(d,title,()=>{maximum(f.max+delta);save();render()})
     for(const [title,delta] of [['Spend',-1],['Restore',1]])button(d,title,()=>{f.current=Math.max(0,Math.min(f.max,f.current+delta));save();render()})
     select('Recover uses',['Manual','Short rest','Long rest'],'reset')
   }
   button(d,'Remove feature',()=>{sheet.features.splice(sheet.features.indexOf(f),1);save();render()})
 }
 const lines=(sheet.abilities||'').split(/\n+/).map(v=>v.trim()).filter(Boolean)
 if(lines.length){
   const d=el('details',c);el('summary',d,'Choose features from this sheet')
   const choices=lines.map(line=>{const label=el('label',d,line);const pick=el('input',label);pick.type='checkbox';return {line,pick}})
   button(d,'Add selected features',()=>{
     for(const {line,pick} of choices){if(!pick.checked)continue
       const name=line.split(/\s+·\s+|:\s+/)[0].slice(0,90),type=/\breaction\b/i.test(line)?'Reaction':/\bbonus action\b/i.test(line)?'Bonus action':/\baction\b/i.test(line)?'Action':'Other'
       sheet.features.push({name,description:line,track:false,current:1,max:1,type,reset:'Manual'})
     }
     save();render()
   })
 }
 button(c,'Add action or trait',()=>{sheet.features.push({name:'New feature',description:'',track:false,max:1,current:1,type:'Action',reset:'Manual'});save();render();document.querySelector('main section details:last-of-type')?.setAttribute('open','')})
}
async function flatSheet(file) {
 const pdf=await import('./pdfjs/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('pdfjs/pdf.worker.min.mjs',location.href).href
 const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
 const lines=[];let worker
 try{
   for(let n=1;n<=doc.numPages;n++){
     const page=await doc.getPage(n),content=await page.getTextContent()
     let text=content.items.map(i=>i.str+(i.hasEOL?'\n':' ')).join('')
     if(text.trim().length<10){
       if(!worker){
         if(!window.Tesseract)await new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src='ocr/tesseract.min.js';tag.onload=resolve;tag.onerror=()=>reject(Error('Could not load local text recognition.'));document.head.append(tag)})
         const asset=name=>new URL('ocr/'+name,location.href).href
         worker=await Tesseract.createWorker('eng',1,{workerPath:asset('worker.min.js'),corePath:asset('tesseract-core-lstm.wasm.js'),langPath:asset(''),workerBlobURL:false})
       }
       const view=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(2,1800/Math.max(view.width,view.height))})
       const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height
       await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
       text=(await worker.recognize(canvas)).data.text;canvas.width=canvas.height=0
     }
     lines.push(text);page.cleanup()
   }
 }finally{await worker?.terminate();await doc.destroy()}
 const text=lines.join('\n').trim();if(!text)throw Error('No legible text found.')
 const fields={};for(const [key,label] of Object.entries({name:'character name',profession:'class',species:'species|race',background:'background',maxHP:'maximum hp|max hp',hp:'current hp',ac:'armor class',speed:'speed',initiative:'initiative',level:'level'})){
   const numeric=['hp','maxHP','ac','speed','initiative','level'].includes(key)
   const hit=new RegExp('(?:^|\\n)\\s*(?:'+label+')\\s*[:=]\\s*'+(numeric?'([+-]?\\d+)':'([^\\n]{1,100})'),'i').exec(text)
   if(hit)fields[key]=numeric?Number(hit[1]):hit[1].trim()
 }
 fields.sourceText=text
 return fields
}
