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
const $=q=>document.querySelector(q), main=$('main'), footer=$('footer')
const tabs=['Combat','Sheet','Skills','Inventory','Spells','Lore','Journal','Files','Party']
let partyDraft={kind:'Spell',text:''};const stats=['STR','DEX','CON','INT','WIS','CHA']
const skills=['Athletics','Acrobatics','Sleight of Hand','Stealth','Arcana','History','Investigation','Nature','Religion','Animal Handling','Insight','Medicine','Perception','Survival','Deception','Intimidation','Performance','Persuasion']
const groups=[0,1,1,1,3,3,3,3,3,4,4,4,4,4,5,5,5,5]
const seed=await fetch('seed.json').then(r=>r.json());seed.resourceName='Focus Points'
let sheet=structuredClone(seed), current='Combat', palette=0, db,amount=5
const message=t=>footer.textContent=t
function save(){
 if(!db){message('Storage unavailable. Export your sheet before closing.');return}
 const tx=db.transaction('state','readwrite')
 tx.objectStore('state').put({sheet,palette},'local')
 tx.oncomplete=()=>message('Saved in this browser')
 tx.onabort=()=>message('Save failed. Export your sheet before closing.')
}
function apply(){
 const [name,...colors]=themes[palette]
 document.documentElement.style.colorScheme=palette===6?'light':'dark'
 colors.forEach((c,i)=>document.documentElement.style.setProperty('--'+['bg','panel','accent','trim','ink'][i],'#'+c))
 $('#theme').textContent='◈  '+name
}
function identity(){
 $('h1').textContent=sheet.name
 $('#hero small').textContent=`Level ${sheet.level} · ${sheet.profession} · ${sheet.species}`
 const img=$('#hero img')
 if(img.dataset.art!==sheet.portrait?.slice(-36)){
  img.src=sheet.portrait?'data:image/png;base64,'+sheet.portrait:'icon.svg'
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
 const focus=meter(s.resourceName,s.focus,s.maxFocus)
 const actions=box(focus,'row')
 button(actions,'− Spend',()=>{s.focus=Math.max(0,s.focus-1);record(s.resourceName+' · '+s.focus)}).disabled=!s.focus
 button(actions,'+ Restore',()=>{s.focus=Math.min(s.maxFocus,s.focus+1);record(s.resourceName+' · '+s.focus)}).disabled=s.focus===s.maxFocus
 const rest=box(focus,'row')
 button(rest,'Short rest',()=>{s.focus=s.maxFocus;record('Short rest')})
 button(rest,'Long rest',()=>{
  const confirm=box(focus,'row')
  rest.hidden=true
  button(confirm,'Restore HP, resource & slots',()=>{s.hp=s.maxHP;s.temp=s.failure=s.success=0;s.focus=s.maxFocus;s.available=[...s.slots];record('Long rest')})
  button(confirm,'Cancel',render)
 })
 const summary=card(),g=box(summary,'grid')
 for(const [k,v] of [['Armor class',s.ac],['Initiative',signed(s.initiative)],['Speed',s.speed+' ft']]){
  const st=box(g,'stat');el('small',st,k);el('b',st,v)
 }
 field(summary,'Conditions','conditions')
 const dice=card('Quick roll'),r=box(dice,'row')
 for(const n of [4,6,8,10,12,20,100])button(r,'d'+n,()=>roll(n))
 for(const a of s.activity.slice(0,5))el('p',dice,a)
}
function sheetPage(){
 const c=card('Character')
 for(const k of ['name','species','profession','background','motto'])field(c,k[0].toUpperCase()+k.slice(1),k)
 field(c,'Resource name','resourceName')
 const g=box(c,'grid')
 for(const [label,k,min,max] of [['Level','level',1,20],['Armor','ac',0,99],['Speed','speed',0,9999],['Initiative','initiative',-99,99],['Max HP','maxHP',1,9999],['Max resource','maxFocus',0,99]]){
  const e=field(g,label,k,min,max)
  if(k==='maxHP'||k==='maxFocus'){
   const key=k==='maxHP'?'hp':'focus'
   e.oninput=null
   e.onchange=()=>{sheet[k]=Math.max(min,Math.min(max,Math.trunc(+e.value)));e.value=sheet[k];sheet[key]=Math.min(sheet[key],sheet[k]);save()}
  }
 }
 const grid=box(card('Ability scores'),'grid')
 stats.forEach((name,i)=>field(grid,name,i,1,30,sheet.scores))
 notes('Class features & abilities','abilities',12);notes('Proficiencies','proficiencies',5);notes('House rules','rules',5)
}
function skillPage(){
 const c=card('Skills')
 if(sheet.activity.length)el('p',c,sheet.activity[0]).id='result'
 skills.forEach((name,i)=>{
  const row=box(c,'line skill')
  el('span',row,name+' · '+stats[groups[i]])
  const rank=el('select',row);rank.setAttribute('aria-label',name)
  for(const text of ['Untrained','Proficient','Expertise'])el('option',rank,text)
  rank.selectedIndex=sheet.skills[i]
  rank.onchange=()=>{sheet.skills[i]=rank.selectedIndex;save();render()}
  const mod=Math.floor((sheet.scores[groups[i]]-10)/2)+sheet.skills[i]*(2+Math.floor((sheet.level-1)/4))
  button(row,signed(mod),()=>roll(20,mod,name)).title='Roll '+name
 })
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
 if(s && (s.resourceName==null || (typeof s.resourceName==='string' && !s.resourceName.trim())))s.resourceName='Focus Points'
 if(!s||s.version!==1||!s.name?.trim())throw Error()
 for(const [key,v] of Object.entries(seed)){
  if(typeof s[key]!==typeof v)throw Error()
  if(typeof v==='number'&&(!Number.isSafeInteger(s[key])||s[key]<(key==='initiative'?-99:0)||s[key]>9999999))throw Error()
  if(Array.isArray(v)&&(!Array.isArray(s[key])||(key!=='activity'&&(s[key].length!==v.length||s[key].some(n=>!Number.isInteger(n)||n<0||n>99)))))throw Error()
 }
 if(s.activity.some(a=>typeof a!=='string')||s.skills.some(n=>n>2)||s.scores.some(n=>n<1||n>30)||s.available.some((n,i)=>n>s.slots[i])||s.hp>s.maxHP||s.focus>s.maxFocus||!s.maxHP||s.level<1||s.level>20)throw Error()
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
 const c=card('Import fillable PDF')
 el('p',c,'Choose an editable character sheet. Only checked fields will replace values on your current sheet.')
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
   let fields; if(window.readMendstrikePdf) fields=await window.readMendstrikePdf(file); else {const response=await fetch('/import-pdf',{method:'POST',body:file,headers:{'Content-Type':'application/pdf'}})
   if(!response.ok)throw Error()
   fields=await response.json()}
   if(fields.error){preview.textContent=fields.error;return}
   preview.replaceChildren()
   const chosen=[]
   for(const [key,value] of Object.entries(fields)){
    const line=el('label',preview)
    line.style.cssText='display:flex;align-items:start;gap:10px;padding:7px 0;border-bottom:1px solid var(--trim)'
    const pick=el('input',line)
    pick.type='checkbox';pick.checked=true;pick.style.width='auto'
    const text=el('div',line);text.style.minWidth='0'
    el('strong',text,key.startsWith('scores.')?stats[Number(key.slice(7))]:key)
    el('div',text,String(value)).style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:100px;overflow:auto'
    chosen.push({key,value,pick})
   }
   const warning=el('p',preview)
   button(preview,'Apply checked fields',()=>{
    if(!db){warning.textContent='Browser storage is unavailable. Export your current sheet first.';return}
    const next=structuredClone(sheet)
    for(const {key,value,pick} of chosen){
     if(!pick.checked)continue
     if(key.startsWith('scores.'))next.scores[Number(key.slice(7))]=value
     else next[key]=value
    }
    try{validate(next)}catch{warning.textContent='Check the selected values. Current HP and Focus must fit their maximums.';return}
    const tx=db.transaction('state','readwrite')
    const store=tx.objectStore('state')
    store.put({sheet,palette},'before-pdf')
    store.put({sheet:next,palette},'local')
    tx.oncomplete=()=>{sheet=next;go('Combat');message('PDF fields imported')}
    tx.onabort=()=>{warning.textContent='Import failed. Check available browser storage.'}
   },'primary')
   button(preview,'Cancel',render)
  }catch(e){preview.textContent=window.readMendstrikePdf?e.message:'Could not reach the PDF reader. Open the current Owlbear launcher and retry.'}
  finally{input.disabled=false}
 }
}

function files(){
 const c=card('Character backup')
 el('p',c,'Use character JSON to move your sheet between this browser and Mendstrike for Windows.')
 button(c,'Export JSON',()=>{
  const a=document.createElement('a');a.download='Mendstrike-character.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(sheet)],{type:'application/json'}));a.click()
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
function go(page){current=page;render();window.scrollTo(0,0)}
function render(){
 main.replaceChildren();identity();apply()
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===current))
 switch(current){
 case 'Combat':combat();break
 case 'Sheet':sheetPage();break
 case 'Skills':skillPage();break
 case 'Inventory':field(card('Purse'),'Gold pieces','gold',0,9999999);notes('Equipment & quantities','inventory',15);break
 case 'Spells':spells();break
 case 'Lore':notes('Backstory & appearance','lore',16);break
 case 'Journal':{
  const e=notes('Campaign journal','journal',15)
  button(main,'Add dated entry',()=>{sheet.journal=new Date().toLocaleDateString()+'\n\n'+sheet.journal;e.value=sheet.journal;e.focus();e.setSelectionRange(e.value.indexOf('\n')+1,e.value.indexOf('\n')+1);save()})
  break
 }
 case 'Files':files();pdfImport();break
 case 'Party':partyPage();break
 case 'Themes':{
  const grid=box(card('Choose a theme'),'grid duo')
  themes.forEach(([name,bg,panel,accent,trim],i)=>{
   const btn=button(grid,'',()=>{palette=i;save();render()},'theme')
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
 if(saved){sheet=validate(saved.sheet);palette=themes[saved.palette]?saved.palette:0}
 message('Saved in this browser')
}catch{db=null;message('Storage unavailable. Export changes before closing.')}
tabs.forEach(t=>button($('nav'),t,()=>go(t)))
$('#theme').onclick=()=>go(current==='Themes'?'Combat':'Themes')
window.mendstrikeParty?.subscribe(()=>{if(current==='Party')render()});render()
})().catch(error=>{document.querySelector('main').textContent='Unable to load the sheet. Check the Mendstrike launcher.';console.error(error)})





