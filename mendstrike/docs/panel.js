(async function panel(){
const themes=[
 ['Original Gold','15110f','2a2019','efc681','90663d','f5ead8'],
 ['Forest & Wood','0c1a14','243326','c7dc92','926b46','eceddb'],
 ['Ocean Navy','07162c','112e49','79d8f2','35799a','e2f4ff'],
 ['Lava & Ash','191618','322426','ff975c','a04936','f7e4db'],
 ['Apothecary','102220','193833','8be0bb','b69057','eef5dc'],
 ['Stone & Moss','1a201e','303830','bad38e','717f64','e4e8dc'],
 ['Alpine Snow','e3edf5','f9fcff','235478','86a4bc','192e43'],
 ['Arcane Storm','100c1c','26183c','bda4ff','597ddb','eee8ff'],
 ['Rust & Earth','241710','402b1e','f3b77c','af6948','fff0dd'],
 ['Necromancer','0d0e10','212326','d2d5dd','666970','edeef0']
]
const classThemes=[["Artificer","⚙","101c1b","203330","e2bc7d","957343","f8ecd6"],["Barbarian","🪓","221417","392327","ffa27a","a35446","ffede4"],["Bard","♫","241526","3e2440","ffc2ca","a66c83","ffedf1"],["Cleric","☼","faf2dd","fff9ed","80561e","b38544","362915"],["Druid","❧","142116","253729","c1dd9a","71804e","f1f4df"],["Fighter","⛨","101b25","243442","adc9e1","617a8e","e7f0f9"],["Monk","◉","231d16","392d20","f3c67b","a9874b","faf0e1"],["Paladin","✦","121a2e","222e4a","f6d686","a98b52","f4f0e1"],["Ranger","➶","121f1c","233a31","e2aa7c","997355","eef4e7"],["Rogue","†","1d1720","30212e","e3a4bb","80526c","f7e9ef"],["Sorcerer","ϟ","1e1631","36234f","f3a9ed","9d66b3","f8ebff"],["Warlock","☾","191322","30203d","9fe1d7","607878","efe9f8"],["Wizard","▤","111e36","223653","bed4f1","6b83aa","eff5fd"]]
themes.push(...classThemes.map(([name,icon,...colors])=>[icon+' '+name,...colors]))
const $=q=>document.querySelector(q), main=$('main'), footer=$('footer')
const tabs=['Combat','Sheet','Skills','Inventory','Spells','Lore','Journal','Files','Party','Encounter']
let partyDraft={kind:'Spell',text:''};const stats=['STR','DEX','CON','INT','WIS','CHA']
const skills=['Athletics','Acrobatics','Sleight of Hand','Stealth','Arcana','History','Investigation','Nature','Religion','Animal Handling','Insight','Medicine','Perception','Survival','Deception','Intimidation','Performance','Persuasion']
const groups=[0,1,1,1,3,3,3,3,3,4,4,4,4,4,5,5,5,5]
const seed=await fetch('seed.json').then(r=>r.json());seed.resourceName='Focus Points'
let sheet=structuredClone(seed), current='Combat', palette=0, db,amount=5
const message=t=>footer.textContent=t
let undo=[],redo=[],baseline='',lastField=null
const snapshot=()=>JSON.stringify({sheet,palette})
function save(history=true){
 const next=snapshot(),active=document.activeElement
 if(history&&baseline&&next!==baseline){
  if(!lastField||lastField!==active){undo.push(baseline);undo=undo.slice(-10)}
  redo=[];lastField=active?.matches('textarea,input:not([type=checkbox]):not([type=file])')?active:null
 }
 baseline=next
 if(!db){message('Storage unavailable. Export your sheet before closing.');return}
 const tx=db.transaction('state','readwrite')
 tx.objectStore('state').put({sheet,palette,undo,redo},'local')
 tx.oncomplete=()=>message('Saved in this browser')
 tx.onabort=()=>message('Save failed. Export your sheet before closing.')
}
function apply(){
 const [name,...colors]=themes[palette]
 document.documentElement.style.colorScheme=[6,13].includes(palette)?'light':'dark'
 colors.forEach((c,i)=>document.documentElement.style.setProperty('--'+['bg','panel','accent','trim','ink'][i],'#'+c))
 $('#theme').textContent='◈  '+name
}
function identity(){
 $('h1').textContent=sheet.name
 $('#hero small').textContent=`Level ${sheet.level} · ${sheet.profession} · ${sheet.species}`
 const img=$('#hero img')
 if(img.dataset.art!==sheet.portrait?.slice(-36)){
  img.src=sheet.portrait?'data:image/png;base64,'+sheet.portrait:window.desktopDefaultArt&&sheet.name.startsWith('Krakk')?'portrait.png':'icon.svg'
  img.dataset.art=sheet.portrait?.slice(-36)||''
 }
}
function el(tag,parent,text,cls){
 const e=document.createElement(tag)
 if(text!=null)e.textContent=text
 if(cls)e.className=cls
 parent.append(e)
 return e
}
const box=(parent=main,cls='line')=>el('div',parent,null,cls)
function card(title){
 const c=el('section',main)
 if(title)el('h2',c,title)
 return c
}
function button(parent,text,fn,cls){
 const b=el('button',parent,text,cls);b.onclick=fn;return b
}
function numeric(parent,title,value,min,max,fn){
 const input=el('input',parent)
 Object.assign(input,{type:'number',value,min,max,step:1})
 input.setAttribute('aria-label',title)
 input.oninput=()=>{if(input.value!==''&&input.validity.valid)fn(+input.value)}
 input.onchange=()=>{input.value=Math.min(max,Math.max(min,Math.trunc(+input.value)));fn(+input.value)}
 return input
}
function field(parent,title,key,min,max,obj=sheet){
 const label=el('label',parent,title)
 if(min!=null)return numeric(label,title,obj[key],min,max,v=>{obj[key]=v;identity();save()})
 const e=el('input',label);e.value=obj[key]
 e.oninput=()=>{obj[key]=key==='resourceName'?(e.value.trim()||'Focus Points'):key==='name'&&!e.value.trim()?'Adventurer':e.value;identity();save()}
 return e
}
function notes(title,key,rows=8){
 const c=card(title),e=el('textarea',c)
 e.setAttribute('aria-label',title);e.rows=rows;e.value=sheet[key]
 e.oninput=()=>{sheet[key]=e.value;save()}
 return e
}
function record(text){
 sheet.activity.unshift(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'  '+text)
 sheet.activity.length=Math.min(50,sheet.activity.length)
 save();render()
}
const signed=n=>n>=0?'+'+n:String(n)
function roll(sides,mod=0,title=''){
 const n=1+Math.floor(Math.random()*sides)
 record(`${title} d${sides}  ${n}${mod?' '+signed(mod):''}  →  ${n+mod}`)
 table.quickRoll(sheet.activity[0]);const toast=el('output',document.body,'⚄  '+(n+mod),'roll-result');setTimeout(()=>toast.remove(),1400)
}
function meter(title,value,max,hp=false){
 const c=card(),line=box(c)
 el('h2',line,title);el('b',line,`${value} / ${max}`)
 el('i',box(c,hp?'meter hp':'meter')).style.width=(max?100*value/max:0)+'%'
 return c
}
function combat(){
 const s=sheet
 const hp=meter('Hit points',s.hp,s.maxHP,true)
 const row=box(hp,'row')
 numeric(row,'Damage or healing amount',amount,0,9999,v=>amount=v)
 button(row,'Damage',()=>{
  const absorbed=Math.min(amount,s.temp)
  s.temp-=absorbed;s.hp=Math.max(0,s.hp-amount+absorbed);record(amount+' damage')
 })
 button(row,'Heal',()=>{
  s.hp=Math.min(s.maxHP,s.hp+amount)
  if(s.hp)s.success=s.failure=0
  record(amount+' healing')
 },'primary')
 const other=box(hp,'grid')
 field(other,'Temp HP','temp',0,9999);field(other,'Saves ✓','success',0,3);field(other,'Saves ✕','failure',0,3)
 const focus=s.resourceEnabled?meter(s.resourceName,s.focus,s.maxFocus):card('Rest')
 if(s.resourceEnabled){
 const actions=box(focus,'row')
 button(actions,'− Spend',()=>{s.focus=Math.max(0,s.focus-1);record(s.resourceName+' · '+s.focus)}).disabled=!s.focus
 button(actions,'+ Restore',()=>{s.focus=Math.min(s.maxFocus,s.focus+1);record(s.resourceName+' · '+s.focus)}).disabled=s.focus===s.maxFocus
 }
 const rest=box(focus,'row')
 button(rest,'Short rest',()=>{restoreFeatures(false);s.focus=s.maxFocus;record('Short rest')})
 button(rest,'Long rest',()=>{
  const confirm=box(focus,'row')
  rest.hidden=true
  button(confirm,'Restore HP, resource & slots',()=>{s.hp=s.maxHP;s.temp=s.failure=s.success=0;s.focus=s.maxFocus;s.available=[...s.slots];restoreFeatures(true);record('Long rest')})
  button(confirm,'Cancel',render)
 })
 const summary=card(),g=box(summary,'grid')
 for(const [k,v] of [['Armor class',s.ac],['Initiative',signed(s.initiative)],['Speed',s.speed+' ft']]){
  const st=box(g,'stat');el('small',st,k);el('b',st,v)
 }
 featureList({sheet,card,el,button,save,render});
 field(summary,'Conditions','conditions')
 const dice=card('Quick roll'),r=box(dice,'row')
 for(const n of [4,6,8,10,12,20,100])button(r,'d'+n,()=>roll(n))
 for(const a of s.activity.slice(0,5))el('p',dice,a)
}
function sheetPage(){
 const c=card('Character')
 for(const k of ['name','species','profession','background','motto'])field(c,k[0].toUpperCase()+k.slice(1),k)
 const toggle=el('input',el('label',c,'Track class resource'));toggle.type='checkbox';toggle.checked=sheet.resourceEnabled
 toggle.onchange=()=>{sheet.resourceEnabled=toggle.checked;save();render()}
 if(sheet.resourceEnabled)field(c,'Resource name','resourceName')
 const g=box(c,'grid')
 for(const [label,k,min,max] of [['Level','level',1,20],['Armor','ac',0,99],['Speed','speed',0,9999],['Initiative','initiative',-99,99],['Max HP','maxHP',1,9999],['Max resource','maxFocus',0,99]]){
  if(k==='maxFocus'&&!sheet.resourceEnabled)continue
  const e=field(g,label,k,min,max)
  if(k==='maxHP'||k==='maxFocus'){
   const key=k==='maxHP'?'hp':'focus'
   e.oninput=null
   e.onchange=()=>{sheet[k]=Math.max(min,Math.min(max,Math.trunc(+e.value)));e.value=sheet[k];sheet[key]=Math.min(sheet[key],sheet[k]);save()}
  }
 }
 const grid=box(card('Ability scores'),'grid')
 stats.forEach((name,i)=>field(grid,name,i,1,30,sheet.scores))
 notes('Class features & abilities','abilities',12);notes('Proficiencies','proficiencies',5);notes('House rules','rules',5);if(sheet.sourceText)notes('Imported PDF text','sourceText',12)
}
const skillBonus=i=>sheet.skillOverrides[i]??(Math.floor((sheet.scores[groups[i]]-10)/2)+Math.max(0,sheet.skills[i]??0)*(2+Math.floor((sheet.level-1)/4)))
const saveBonus=i=>sheet.saveOverrides[i]??Math.floor((sheet.scores[i]-10)/2)
function restoreFeatures(full){for(const f of sheet.features)if(f.track&&(f.reset==='Short rest'||full&&f.reset==='Long rest'))f.current=f.max}
function skillPage(){
 const c=card('Skills')
 if(sheet.activity.length)el('p',c,sheet.activity[0]).id='result'
 skills.forEach((name,i)=>{
  const row=box(c,'line skill')
  el('span',row,name+' · '+stats[groups[i]])
  const override=el('input',row);override.type='number';override.min=-99;override.max=99
  const effective=()=>skillBonus(i)
  const rollButton=button(row,'',()=>roll(20,effective(),name))
  const updateRoll=()=>rollButton.textContent='Roll '+signed(effective());updateRoll()
  override.placeholder='Auto';override.setAttribute('aria-label',name+' bonus override')
  override.value=sheet.skillOverrides[i]??''
  override.onchange=()=>{sheet.skillOverrides[i]=override.value!==''&&override.validity.valid?Number(override.value):null;override.value=sheet.skillOverrides[i]??'';updateRoll();save()}
 })
}
function saves(){
 const c=card('Saving throws')
 stats.forEach((n,i)=>{const row=box(c,'line');el('span',row,n)
 const e=el('input',row);e.type='number';e.placeholder='Auto';e.value=sheet.saveOverrides[i]??'';e.setAttribute('aria-label',n+' saving throw total')
 e.onchange=()=>{sheet.saveOverrides[i]=e.value===''?null:Math.trunc(Number(e.value));save();render()}
 button(row,'Roll '+signed(saveBonus(i)),()=>roll(20,saveBonus(i),n+' save'))})
}
function spells(){
 const c=card('Spell slots')
 field(c,'Save DC','dc',0,99)
 sheet.slots.forEach((max,i)=>{
  const row=box(c),count=sheet.available[i]
  el('span',row,`Level ${i+1} · ${count} / ${max}`)
  numeric(row,'Maximum level '+(i+1)+' slots',max,0,99,v=>{
   sheet.available[i]=Math.max(0,v-(sheet.slots[i]-sheet.available[i]))
   sheet.slots[i]=v;row.firstChild.textContent=`Level ${i+1} · ${sheet.available[i]} / ${v}`;save()
  })
  button(row,'−',()=>{sheet.available[i]=Math.max(0,sheet.available[i]-1);save();render()})
  button(row,'+',()=>{sheet.available[i]=Math.min(sheet.slots[i],sheet.available[i]+1);save();render()})
 })
 notes('Known & prepared spells','spells')
}
function validate(s){
 if(s && (s.resourceName==null || (typeof s.resourceName==='string' && (!s.resourceName.trim()||s.resourceName.trim().toLowerCase()==='null'))))s.resourceName='Focus Points'
 if(!s||s.version!==1||!s.name?.trim())throw Error()
 if(typeof s.resourceEnabled!=='boolean')s.resourceEnabled=s.maxFocus>0
 s.skillOverrides=Array.isArray(s.skillOverrides)&&s.skillOverrides.length===18?s.skillOverrides.map(n=>Number.isInteger(n)&&Math.abs(n)<=99?n:null):Array(18).fill(null)
 for(const [key,v] of Object.entries(seed)){
  if(typeof s[key]!==typeof v)throw Error()
  if(typeof v==='number'&&(!Number.isSafeInteger(s[key])||s[key]<(key==='initiative'?-99:0)||s[key]>9999999))throw Error()
  if(Array.isArray(v)&&(!Array.isArray(s[key])||(key!=='activity'&&(s[key].length!==v.length||s[key].some(n=>!(key==='skills'&&(n===null||n===-1))&&(!Number.isInteger(n)||n<0||n>99))))))throw Error()
 }
 if(s.activity.some(a=>typeof a!=='string')||s.skills.some(n=>n>2)||s.scores.some(n=>n<1||n>30)||s.available.some((n,i)=>n>s.slots[i])||s.hp>s.maxHP||s.focus>s.maxFocus||!s.maxHP||s.level<1||s.level>20)throw Error()
 s.features=Array.isArray(s.features)?s.features.filter(f=>f&&typeof f.name==='string'&&Number.isSafeInteger(f.max)&&Number.isSafeInteger(f.current)):[]
 s.saveOverrides=Array.isArray(s.saveOverrides)&&s.saveOverrides.length===6?s.saveOverrides.map(v=>Number.isSafeInteger(v)?v:null):Array(6).fill(null)
 return s
}
function partyPage(){
 const party=window.mendstrikeParty
 const c=card('Party activity')
 if(!party?.ready){
  el('p',c,party?.error||'Open Mendstrike inside an Owlbear room to connect.')
  return
 }
 el('p',c,'Players with Mendstrike open in this room can see this live feed.')
 const form=el('form',c)
 const row=box(form,'row')
 const kind=el('select',row);kind.setAttribute('aria-label','Activity type')
 for(const label of ['Spell','Action','Movement'])el('option',kind,label)
 kind.value=partyDraft.kind
 const input=el('input',row);input.setAttribute('aria-label','Activity description')
 input.placeholder='e.g. Cast Bless';input.maxLength=200;input.required=true
 input.style.flex='1 1 160px';input.value=partyDraft.text
 kind.onchange=()=>partyDraft.kind=kind.value
 input.oninput=()=>partyDraft.text=input.value
 const post=el('button',row,'Post','primary')
 const status=el('p',c)
 form.onsubmit=async e=>{
  e.preventDefault()
  const value=input.value.trim()
  if(!value)return
  post.disabled=true
  const draft={...partyDraft};partyDraft.text=''
  try{await party.publish(kind.value,value)}
  catch(e){partyDraft=draft;input.value=draft.text;status.textContent=e.message}
  finally{post.disabled=false}
 }
 const movement=card('Track a token')
 el('p',movement,party.tracked?'Tracking '+party.tracked.name:'Select your visible character token on the map, then start tracking.')
 button(movement,party.tracked?'Stop tracking':'Track selected token',async()=>{
  try{if(party.tracked)party.untrack();else await party.track()}
  catch(e){status.textContent=e.message}
 })
 const feed=card('Live feed')
 for(const entry of party.entries)el('p',feed,entry.player+' · '+entry.kind+' · '+entry.detail)
 if(!party.entries.length)el('p',feed,'No shared activity yet.')
}

function pdfImport(){
 const c=card('Import character PDF')
 el('p',c,'Choose a fillable, flattened or scanned sheet. Review the detected fields. Scanned pages use English text recognition.')
 const input=el('input',el('label',c,'PDF on this PC'))
 input.type='file'
 input.accept='.pdf,application/pdf'
 const preview=box(c,'pdf-preview')
 input.onchange=async()=>{
  const file=input.files[0]
  preview.replaceChildren()
  if(!file)return
  if(file.size>16000000){preview.textContent='Choose a PDF under 16 MB.';return}
  input.disabled=true
  preview.textContent='Reading form fields…'
  try{
   let fields; if(window.readMendstrikePdf) {try{fields=await window.readMendstrikePdf(file)}catch(e){if(!e.message.includes('No supported form fields'))throw e;preview.textContent='Reading PDF text and scanned pages…';fields=await flatSheet(file)}} else {const response=await fetch('/import-pdf',{method:'POST',body:file,headers:{'Content-Type':'application/pdf'}})
   if(!response.ok)throw Error()
   fields=await response.json()}
   if(fields.error){preview.textContent=fields.error;return}
   preview.replaceChildren()
   const resourceName=fields.resourceName
   const resource=el('input',el('label',preview,resourceName?'Track '+resourceName:'Track class resource'))
   resource.type='checkbox';resource.checked=Boolean(resourceName)
   const defaultName=resourceName||''
   const resourceLabel=el('input',el('label',preview,'Resource label'));resourceLabel.value=defaultName
   const maxResource=numeric(el('label',preview,'Maximum resource points'), 'Maximum resource points',fields.maxFocus??0,0,99,()=>{})
   const currentResource=numeric(el('label',preview,'Current resource points'), 'Current resource points',fields.focus??0,0,99,()=>{})
   delete fields.resourceName;delete fields.focus;delete fields.maxFocus
   const full=el('input',el('label',preview,'Start at full HP when the PDF only gives maximum HP'))
   full.type='checkbox';full.checked=sheet.name===seed.name
   const maxChoice=fields.hp!=null&&fields.maxHP==null
     ?numeric(el('label',preview,'Maximum HP (missing from PDF)'), 'Maximum HP',sheet.name===seed.name?0:sheet.maxHP,0,9999,()=>{})
     :null
   const chosen=[]
   for(const [key,value] of Object.entries(fields)){
    const line=el('label',preview)
    line.style.cssText='display:flex;align-items:start;gap:10px;padding:7px 0;border-bottom:1px solid var(--trim)'
    const pick=el('input',line)
    pick.type='checkbox';pick.checked=key!=='sourceText';pick.style.width='auto'
    const text=el('div',line);text.style.minWidth='0'
    el('strong',text,key==='sourceText'?'Extracted text (optional)':key.startsWith('scores.')?stats[Number(key.slice(7))]:key.startsWith('skillOverrides.')?skills[Number(key.slice(15))]+' bonus':key)
    el('div',text,String(value)).style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:100px;overflow:auto'
    chosen.push({key,value,pick})
   }
   if(fields.sourceText){
     const review=el('details',preview);el('summary',review,'Map values from the extracted text')
     for(const key of ['name','profession','species','level','hp','maxHP','ac','initiative','speed','inventory','abilities','spells','lore']){
       if(chosen.some(item=>item.key===key))continue
       const row=el('label',review,key),pick=el('input',row);pick.type='checkbox'
       const input=el('input',row);const number=typeof seed[key]==='number';input.type=number?'number':'text';input.oninput=()=>pick.checked=input.value!==''
       chosen.push({key,pick,get value(){return number?Number(input.value):input.value.trim()}})
     }
   }
   const warning=el('p',preview)
   button(preview,'Apply checked fields',()=>{
    if(!db){warning.textContent='Browser storage is unavailable. Export your current sheet first.';return}
    if(!chosen.some(item=>item.pick.checked)&&!resource.checked){warning.textContent='Select a field or map a value to import.';return}
    const next=structuredClone(sheet)
    next.resourceEnabled=resource.checked
    next.resourceName=resourceLabel.value.trim()||'Class resource'
    next.maxFocus=resource.checked?Number(maxResource.value):0
    next.focus=resource.checked?Number(currentResource.value):0
    if(next.focus>next.maxFocus||next.maxFocus<0||next.maxFocus>99||next.focus<0){warning.textContent='Current resource points must be between 0 and the maximum (up to 99).';return}
    let appliedHp=false,appliedMax=false
    for(const {key,value,pick} of chosen){
     if(!pick.checked)continue
     if(key.startsWith('scores.'))next.scores[Number(key.slice(7))]=value
     else if(key.startsWith('skillOverrides.')){const i=Number(key.slice(15));next.skillOverrides[i]=value;next.skills[i]=-1}
     else next[key]=value
     if(key==='hp')appliedHp=true
     if(key==='maxHP')appliedMax=true
    }
    if(appliedHp&&maxChoice){
     if(!maxChoice.validity.valid||Number(maxChoice.value)<1){warning.textContent='Enter maximum HP for the imported current HP.';maxChoice.focus();return}
     next.maxHP=Number(maxChoice.value)
    }
    if(appliedMax&&!appliedHp&&full.checked)next.hp=next.maxHP
    if(next.hp>next.maxHP){warning.textContent='Current HP exceeds maximum HP. Review the HP fields or choose Start at full HP.';return}
    try{validate(next)}catch{warning.textContent='A checked field contains an unsupported value.';return}
    const tx=db.transaction('state','readwrite')
    const store=tx.objectStore('state')
    store.put({sheet,palette},'before-pdf')
    store.put({sheet:next,palette},'local')
    tx.oncomplete=()=>{sheet=next;save();go('Combat');message('PDF fields imported')}
    tx.onabort=()=>{warning.textContent='Import failed. Check available browser storage.'}
   },'primary')
   button(preview,'Cancel',render)
  }catch(e){preview.textContent=window.readMendstrikePdf?e.message:'Could not reach the PDF reader. Open the current Owlbear launcher and retry.'}
  finally{input.disabled=false}
 }
}

function portraitPage(){
 const c=card('Character portrait')
 const file=el('input',el('label',c,'Choose a JPG, PNG or WebP'));file.type='file';file.accept='image/jpeg,image/png,image/webp'
 const preview=box(c,'pdf-preview')
 if(sheet.portrait)button(c,'Remove portrait',()=>{sheet.portrait='';save();go('Sheet')})
 file.onchange=async()=>{
  preview.replaceChildren()
  const image=file.files[0];if(!image)return
  if(image.size>9000000){el('p',preview,'Choose an image under 9 MB.');return}
  const src=URL.createObjectURL(image)
  try{
   const img=new Image();img.src=src;await img.decode()
   const canvas=el('canvas',preview);canvas.width=canvas.height=320
   canvas.style.cssText='width: min(100%, 240px);display:block;margin:10px auto;border-radius:50%'
   const sliders=[['Zoom',100,350,100],['Horizontal crop',0,100,50],['Vertical crop',0,100,50]].map(([label,min,max,value])=>{
    const input=el('input',el('label',preview,label));Object.assign(input,{type:'range',min,max,value});return input
   })
   const draw=()=>{
    const [zoom,x,y]=sliders.map(s=>Number(s.value)/100)
    const side=Math.min(img.naturalWidth,img.naturalHeight)/zoom
    canvas.getContext('2d').drawImage(img,(img.naturalWidth-side)*x,(img.naturalHeight-side)*y,side,side,0,0,320,320)
   }
   sliders.forEach(s=>s.oninput=draw);draw()
   button(preview,'Save crop',()=>{sheet.portrait=canvas.toDataURL('image/png').split(',')[1];save();go('Sheet')},'primary')
  }catch{el('p',preview,'Could not open this image.')}
  finally{URL.revokeObjectURL(src)}
 }
}
function downloadReport(report){
 const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754
 const ctx=canvas.getContext('2d')
 const pages=[];let y
 const start=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#161616';y=95}
 const finish=()=>pages.push(Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.9).split(',')[1]),c=>c.charCodeAt(0)))
 start()
 const portrait=$('#hero img')
 // Use the first page as a table reference during play.
 function tile(x,top,w,h,title,value){
  ctx.strokeStyle='#9a8872';ctx.lineWidth=2;ctx.strokeRect(x,top,w,h)
  ctx.fillStyle='#594d40';ctx.font='22px sans-serif';ctx.fillText(title,x+14,top+31,w-28)
  ctx.fillStyle='#161616';ctx.font='bold 36px Georgia';ctx.fillText(String(value),x+14,top+h-19,w-28)
 }
 ctx.fillStyle='#352b23';ctx.font='bold 45px Georgia';ctx.fillText(sheet.name,80,105,890)
 ctx.font='25px sans-serif';ctx.fillText([sheet.profession,'Level '+sheet.level,sheet.species,sheet.background].filter(Boolean).join(' · '),80,152,900)
 stats.forEach((n,i)=>tile(80+i*182,270,166,110,n,sheet.scores[i]+' ('+signed(Math.floor((sheet.scores[i]-10)/2))+')'))
 ;[['Hit points',sheet.hp+'/'+sheet.maxHP],['Armor class',sheet.ac],['Initiative',signed(sheet.initiative)],['Speed',sheet.speed+' ft']].forEach(([k,v],i)=>tile(80+i*274,406,256,104,k,v))
 ctx.font='bold 32px Georgia';ctx.fillText('Saving throws',80,590);ctx.fillText('Skills',488,590)
 const list=(names,bonus,x,top,w)=>names.forEach((name,i)=>{const line=top+i*46;ctx.font='24px sans-serif';ctx.fillStyle='#161616';ctx.fillText(name,x,line,w-90);ctx.fillText(signed(bonus(i)),x+w-66,line);ctx.strokeStyle='#c7bba9';ctx.beginPath();ctx.moveTo(x,line+10);ctx.lineTo(x+w,line+10);ctx.stroke()})
 list(stats,saveBonus,80,648,330);list(skills,skillBonus,488,648,660)
 if(sheet.resourceEnabled)tile(80,1010,330,108,sheet.resourceName,sheet.focus+'/'+sheet.maxFocus)
 if(sheet.portrait&&portrait.complete&&portrait.naturalWidth)ctx.drawImage(portrait,1010,85,145,145)
 finish();start()
 const skip=new Set(['Ability scores','Skills','Saving throws']);let omit=false
 for(const el of report.children){
  if(el.tagName==='H1'||el.previousElementSibling?.tagName==='H1')continue
  if(el.tagName==='H2')omit=skip.has(el.textContent)
  if(omit)continue
  if(el.tagName==='IMG')continue
  const heading=/^H[12]$/.test(el.tagName)
  const lineHeight=heading?46:34
  if(heading&&y>1580){finish();start()}
  ctx.font=heading?'bold 36px Georgia':'26px sans-serif'
  const line=text=>{
   if(y>1660){finish();start()}
   ctx.fillText(text,85,y);y+=lineHeight
  }
  for(const paragraph of el.textContent.split('\n')){
   let carry=''
   for(const char of paragraph){
    if(ctx.measureText(carry+char).width>(pages.length===0&&y<260&&sheet.portrait?880:1070)){
     const split=carry.lastIndexOf(' ')
     if(split>0){line(carry.slice(0,split));carry=carry.slice(split+1)}
     else{line(carry);carry=''}
    }
    carry+=char
   }
   line(carry)
  }
  y+=heading?5:20
 }
 finish()
 const enc=new TextEncoder(),chunks=[],offsets=[0];let length=0
 const append=value=>{const bytes=typeof value==='string'?enc.encode(value):value;chunks.push(bytes);length+=bytes.length}
 const object=(id,write)=>{offsets[id]=length;append(id+' 0 obj\n');write();append('\nendobj\n')}
 append('%PDF-1.4\n')
 object(1,()=>append('<< /Type /Catalog /Pages 2 0 R >>'))
 object(2,()=>append('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>'))
 pages.forEach((image,i)=>{
  const id=3+i*3,draw='q 595 0 0 842 0 0 cm /Im Do Q\n'
  object(id,()=>append('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>'))
  object(id+1,()=>{append('<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n');append(image);append('\nendstream')})
  object(id+2,()=>append('<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream'))
 })
 const xref=length
 append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
 const link=document.createElement('a')
 link.download=(sheet.name.replace(/[<>:"/\\|?*]/g,'-')||'Character')+' - Mendstrike.pdf'
 link.href=URL.createObjectURL(new Blob(chunks,{type:'application/pdf'}));link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function printSheet(){
 document.getElementById('print-sheet')?.remove()
 const report=el('article',document.body);report.id='print-sheet'
 if(sheet.portrait)el('img',report).src='data:image/png;base64,'+sheet.portrait
 el('h1',report,sheet.name)
 el('p',report,[sheet.profession,sheet.species,sheet.background,'Level '+sheet.level].filter(Boolean).join(' · '))
 const part=(heading,value)=>{el('h2',report,heading);el('p',report,value||'—')}
 part('Combat',`HP ${sheet.hp} / ${sheet.maxHP} · Temp HP ${sheet.temp} · AC ${sheet.ac} · Initiative ${signed(sheet.initiative)} · Speed ${sheet.speed} ft\nDeath saves ${sheet.success} successes, ${sheet.failure} failures\nConditions: ${sheet.conditions||'—'}`+(sheet.resourceEnabled?`\n${sheet.resourceName} ${sheet.focus} / ${sheet.maxFocus}`:''))
 part('Ability scores',stats.map((name,i)=>name+' '+sheet.scores[i]).join(' · '))
 part('Skills',skills.map((name,i)=>name+' '+signed(sheet.skillOverrides[i]??(Math.floor((sheet.scores[groups[i]]-10)/2)+Math.max(0,sheet.skills[i]??0)*(2+Math.floor((sheet.level-1)/4))))) .join('\n'))
 part('Saving throws',stats.map((name,i)=>name+' '+signed(saveBonus(i))).join(' · '))
 part('Actions and traits',sheet.features.map(f=>f.name+' · '+f.type+(f.track?' · '+f.current+'/'+f.max+' · '+f.reset:'')+'\n'+f.description).join('\n'))
 part('Proficiencies',sheet.proficiencies);part('Class features',sheet.abilities);part('House rules',sheet.rules)
 part('Inventory','Gold: '+sheet.gold+'\n'+sheet.inventory)
 part('Spells','Save DC: '+sheet.dc+'\n'+sheet.slots.map((m,i)=>m?'Level '+(i+1)+' · '+sheet.available[i]+'/'+m:'').filter(Boolean).join('\n')+'\n'+sheet.spells)
 if(sheet.sourceText)part('Imported PDF text',sheet.sourceText)
 part('Lore',[sheet.motto,sheet.lore].filter(Boolean).join('\n'));part('Campaign journal',sheet.journal)
 part('Recent rolls and combat',sheet.activity.join('\n'))
 part('Recent Party activity',window.mendstrikeParty?.entries.map(e=>[e.player,e.kind,e.detail].join(' · ')).join('\n'))
 try{downloadReport(report)}finally{report.remove()}
}
function files(){
 const c=card('Character backup')
 const history=(from,to)=>{if(from.length){to.push(snapshot());const previous=JSON.parse(from.pop());sheet=validate(previous.sheet);palette=previous.palette;lastField=null;save(false);render()}}
 button(c,'Undo',()=>history(undo,redo)).disabled=!undo.length
 button(c,'Redo',()=>history(redo,undo)).disabled=!redo.length
 const isRoll=text=>/\bd\d+\b|\b\d+d\d+\b/i.test(text)
 button(c,'Clear dice rolls',()=>{sheet.activity=sheet.activity.filter(entry=>!isRoll(entry));save();render()})
 button(c,'Clear other activity',()=>{sheet.activity=sheet.activity.filter(isRoll);save();render()})
 button(c,'Clear local party feed',()=>window.mendstrikeParty.clear())
 if(window.chrome?.webview){
 const image=el('input',el('label',c,'Full-body artwork'));image.type='file';image.accept='image/*'
 image.onchange=async()=>{try{const file=image.files[0];if(!file)return;const bitmap=await createImageBitmap(file),scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=bitmap.width*scale;canvas.height=bitmap.height*scale;canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();sheet.body=canvas.toDataURL('image/png').split(',')[1];save();render()}catch{message('Choose a readable image.')}}
 button(c,'Clear full-body art',()=>{sheet.body='';sheet.bodyCleared=true;save();render()})
 }
 el('p',c,'Use character JSON to move your sheet between this browser and Mendstrike for Windows.')
 button(c,'Export PDF',printSheet)
 button(c,'Export JSON',()=>{
  const backup={...sheet,theme:palette,fifthEdition:{identity:{name:sheet.name,species:sheet.species,class:sheet.profession,level:sheet.level,background:sheet.background},
    combat:{hp:sheet.hp,maxHP:sheet.maxHP,temporaryHP:sheet.temp,armorClass:sheet.ac,initiative:sheet.initiative,speed:sheet.speed,conditions:sheet.conditions},
    abilities:Object.fromEntries(stats.map((n,i)=>[n,sheet.scores[i]])),savingThrows:Object.fromEntries(stats.map((n,i)=>[n,saveBonus(i)])),skills:Object.fromEntries(skills.map((n,i)=>[n,skillBonus(i)])),
    equipment:sheet.inventory,features:sheet.features,spells:sheet.spells,journal:sheet.journal,recentParty:window.mendstrikeParty.entries}}

  const a=document.createElement('a');a.download='Mendstrike-character.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'primary')
 const pick=el('input',el('label',c,'Import JSON'));pick.type='file';pick.accept='.json'
 const preview=box(c)
 pick.onchange=async()=>{
  preview.replaceChildren()
  try{
   const f=pick.files[0];if(!f)return
   if(f.size>32000000)throw Error()
   const next=validate(JSON.parse(await f.text()))
   el('p',preview,'Replace the current sheet with '+next.name+'?')
   button(preview,'Import',()=>{sheet=next;save();go('Combat')})
   button(preview,'Cancel',render)
  }catch{preview.textContent='Choose a valid Mendstrike desktop JSON backup.'}
 }
}
const table=createTable({character:()=>sheet,replace:next=>{sheet=validate(next);save();go('Combat')},save,card,box,el,button,render,message,skills,skillBonus,saveBonus,seed,validate,record})
function go(page){current=page;render();window.scrollTo(0,0)}
function render(){
 main.replaceChildren();identity();apply();const art=$('#fullart');if(art){if(sheet.body)art.src='data:image/png;base64,'+sheet.body;else if(window.desktopDefaultArt&&sheet.name.startsWith('Krakk')&&!sheet.bodyCleared)art.src='full.png';else art.removeAttribute('src')}
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===current))
 switch(current){
 case 'Combat':combat();break
 case 'Sheet':sheetPage();break
 case 'Skills':skillPage();saves();break
 case 'Inventory':field(card('Purse'),'Gold pieces','gold',0,9999999);notes('Equipment & quantities','inventory',15);break
 case 'Spells':spells();break
 case 'Lore':notes('Backstory & appearance','lore',16);break
 case 'Journal':{
  const e=notes('Campaign journal','journal',15)
  button(main,'Add dated entry',()=>{sheet.journal=new Date().toLocaleDateString()+'\n\n'+sheet.journal;e.value=sheet.journal;e.focus();e.setSelectionRange(e.value.indexOf('\n')+1,e.value.indexOf('\n')+1);save()})
  break
 }
 case 'Files':files();pdfImport();table.sheets();break
 case 'Party':table.chat();if(window.parent!==window)partyPage();break
 case 'Encounter':table.encounter();break
 case 'Portrait':portraitPage();break
 case 'Themes':{
 const grid=box(card('Original themes'),'grid duo')
 const classes=box(card('Class themes'),'grid duo')
  themes.forEach(([name,bg,panel,accent,trim],i)=>{
   const btn=button(i<10?grid:classes,'',()=>{palette=i;save();render()},'theme')
   btn.setAttribute('aria-pressed',i===palette)
   el('span',btn,null,'chip').style.background=`linear-gradient(135deg,#${panel} 45%,#${trim} 45% 65%,#${accent} 65%)`
   el('span',btn,name)
  });break
 }
 }
}
try{
 db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('mendstrike-companion',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('state')
  req.onsuccess=()=>resolve(req.result);req.onerror=reject
 })
 const saved=await new Promise((resolve,reject)=>{
  const req=db.transaction('state').objectStore('state').get('local')
  req.onsuccess=()=>resolve(req.result);req.onerror=reject
 })
 if(saved){sheet=validate(saved.sheet);palette=themes[saved.palette]?saved.palette:0;undo=saved.undo||[];redo=saved.redo||[]}
 else if(window.desktopSheet){sheet=validate(window.desktopSheet);palette=sheet.theme||0}
 message('Saved in this browser')
}catch{db=null;message('Storage unavailable. Export changes before closing.')}
validate(sheet);baseline=snapshot()
if(window.chrome?.webview){document.body.classList.add('desktop');const art=el('img',document.body);art.id='fullart';art.alt=''}
tabs.forEach(t=>button($('nav'),t,()=>go(t)))
$('#theme').onclick=()=>go(current==='Themes'?'Combat':'Themes')
$('#portrait').onclick=()=>go('Portrait')
window.mendstrikeParty?.subscribe(()=>{if(current==='Party'&&!document.activeElement?.matches('input,textarea'))render()});validate(sheet);render()
})().catch(error=>{document.querySelector('main').textContent='Unable to load the sheet. Check the Mendstrike launcher.';console.error(error)})
