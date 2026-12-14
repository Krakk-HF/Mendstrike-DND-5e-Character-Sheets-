function createTable({character, replace, save, card, el, box, button, render, message, skills, skillBonus, saveBonus, seed, validate, record}) {
 const api=window.mendstrikeParty, key='app.mendstrike/encounter-v1'
 let state={id:crypto.randomUUID(),rows:[],active:null,round:0}, publicState, role='', sdk, storageKey='mendstrike.localEncounter', online=false
 let privateRosterAvailable=true
 let shareQuick=false
 window.addEventListener('mendstrike-party-roll',e=>{if(role==='GM'&&relay)discord(e.detail.player+' · '+e.detail.detail).catch(err=>message(err.message))})
 let rumble=false, relay='', relayKey='', busy=false, chatDraft=''
 const local=window.parent===window
 const enabled=()=>local||role==='GM'
 const portraitOK=value=>typeof value==='string'&&(/^(https:\/\/|data:image\/webp;base64,)/.test(value))
 const label=(p,title,value='')=>{const input=el('input',el('label',p,title));input.value=value;return input}
 const tick=(p,title,value)=>{const input=label(p,title);input.type='checkbox';input.checked=value;return input}
 const safe=fn=>async()=>{try{await fn()}catch(e){message(e.message)}}
 const load=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 if(local)state=load(storageKey)||state
 function readPublic(value){
   publicState=value
   if(role==='GM'&&value&&(value.id!==state.id||value.revision!==state.revision)&&!busy){
     storageKey='mendstrike.encounter.'+(value?.id||state.id)
     const stored=load(storageKey)
     privateRosterAvailable=!!stored&&stored.revision===value.revision
     state=stored?.revision===value?.revision&&stored?stored:{revision:value?.revision,id:value?.id||crypto.randomUUID(),round:value?.round||0,active:value?.active,rows:(value?.rows||[]).map(r=>({...r,bonus:0,hp:0,conditions:'',hidden:false}))}
   }
   drawQueue()
 }
 async function connect(obr){
   sdk=obr;role=await sdk.player.getRole()
   sdk.player.onChange(p=>{if(p.role&&role!==p.role){role=p.role;render()}})
   let unsubscribe,tokenStop
   async function scene(ready){
     unsubscribe?.();tokenStop?.();online=false;privateRosterAvailable=true;publicState=null
     state={id:crypto.randomUUID(),round:0,active:null,rows:[]};storageKey='mendstrike.encounter.'+state.id
     if(ready){
       readPublic((await sdk.scene.getMetadata())[key]);online=true
       unsubscribe=sdk.scene.onMetadataChange(meta=>readPublic(meta[key]))
       tokenStop=sdk.scene.items.onChange(items=>{
         if(role!=='GM'||busy)return
         const linked=state.rows.filter(r=>r.tokenId)
         const changes=new Map()
         for(const r of linked){
           const item=items.find(i=>i.id===r.tokenId),tokenHidden=!item||item.visible===false
           if(tokenHidden!==r.tokenHidden||item&&r.tokenName!==item.name)
             changes.set(r.id,{tokenHidden,tokenName:item?.name||r.tokenName,name:r.name===r.tokenName&&item?.name?item.name:r.name})
         }
         if(changes.size)change(s=>{for(const r of s.rows)if(changes.has(r.id))Object.assign(r,changes.get(r.id))}).catch(e=>message(e.message))
       })
     }
     render()
   }
   await scene(await sdk.scene.isReady());sdk.scene.onReadyChange(scene)
 }
 window.addEventListener('mendstrike-ready',e=>connect(e.detail).catch(e=>message(e.message)),{once:true})
 if(api?.sdk)connect(api.sdk).catch(e=>message(e.message))
 async function change(edit) {
   if(busy||!enabled())return
   if(!privateRosterAvailable)throw Error('Use the GM browser that holds the private roster.')
   if(!local&&(!online||await sdk.player.getRole()!=='GM'))throw Error('Open a scene as the GM.')
   busy=true
   try {
     if(!local){const current=(await sdk.scene.getMetadata())[key];if(current?.revision!==state.revision){readPublic(current);throw Error('Encounter changed on another GM screen. Reopen the panel before editing.')}}
     const next=structuredClone(state);await edit(next);next.revision=crypto.randomUUID()
     const visible={...TableRules.publicOrder(next),id:next.id,revision:next.revision}
     if(!local){
       if(new Blob([JSON.stringify(visible)]).size>14500)throw Error('This roster is too large to share.')
       const previous=localStorage.getItem(storageKey)
       localStorage.setItem(storageKey,JSON.stringify(next))
       try{await sdk.scene.setMetadata({[key]:visible})}catch(e){if(previous)localStorage.setItem(storageKey,previous);else localStorage.removeItem(storageKey);throw e}
     }
     state=next;localStorage.setItem(storageKey,JSON.stringify(state));publicState=visible;render()
   } finally {busy=false}
 }
 function drawQueue(){
   const target=document.getElementById('turns');if(!target)return
   target.replaceChildren()
   const order=enabled()?state:publicState
   if(!order?.round)return
   el('strong',target,'Round '+order.round)
   const index=order.rows.findIndex(r=>r.id===order.active)
   const rows=index>=0?order.rows.slice(index).concat(order.rows.slice(0,index)):order.rows
   if(index<0)el('small',target,'GM turn')
   for(const r of rows){
     const line=box(target,'turn')
     if(portraitOK(r.portrait)){const img=el('img',line);img.alt='';img.src=r.portrait}
     else el('b',line,r.name.slice(0,1))
     el('span',line,(r.id===order.active?'▶  ':'')+r.name+' · '+r.score)
   }
 }
 function encounter(){
   const c=card('Encounter');el('div',c).id='turns';drawQueue()
   if(sdk)button(c,'Share my initiative and portrait with GM',safe(async()=>{
     const p=character();let portrait=''
     if(p.portrait){const img=new Image();img.src='data:image/png;base64,'+p.portrait;await img.decode()
       const canvas=document.createElement('canvas');canvas.width=canvas.height=36;canvas.getContext('2d').drawImage(img,0,0,36,36);portrait=canvas.toDataURL('image/webp',0.58)}
     await sdk.player.setMetadata({'app.mendstrike/participant':{name:p.name.slice(0,80),bonus:p.initiative,portrait}})
     message('Shared this character’s initiative and portrait.')
   }))
   if(enabled()&&!privateRosterAvailable){el('p',c,'The private roster is saved in the GM browser that started this encounter. Open that browser to edit it.');button(c,'Start a new encounter here',safe(async()=>{if(!confirm('Replace the shared turn order with a new encounter? The previous private roster stays on its original device.'))return;const oldKey=storageKey;privateRosterAvailable=true;storageKey='mendstrike.encounter.'+crypto.randomUUID();try{await change(s=>{s.id=storageKey.slice('mendstrike.encounter.'.length);s.rows=[];s.active=null;s.round=0})}catch(e){storageKey=oldKey;privateRosterAvailable=false;throw e}}));return}
   if(!enabled()){if(!publicState?.round)el('p',c,'Waiting for the GM to start combat.');return}
   const name=label(c,'Combatant name'),bonus=label(c,'Initiative modifier','0'),hp=label(c,'HP','1')
   bonus.type=hp.type='number';const hidden=tick(c,'Hidden from players',false)
   function append(s,n,b,h,item){
     const id=item?.id||crypto.randomUUID()
     if(s.rows.some(r=>r.id===id))return
     s.rows.push({id,name:n.slice(0,80),bonus:b,hp:h,conditions:'',hidden:hidden.checked,tokenId:item?.itemType==='token'?item.id:null,tokenName:item?.name,tokenHidden:item?.visible===false,portrait:item?.image?.url?.startsWith('https://')?item.image.url:'',score:s.round?TableRules.roll('d20').total+b:0})
     if(s.round)s.rows.sort((a,b)=>b.score-a.score)
   }
   button(c,'Add combatant',safe(()=>change(s=>{if(!name.value.trim())throw Error('Enter a name.');append(s,name.value.trim(),+bonus.value,+hp.value)})))
   button(c,'Add my sheet',safe(()=>change(s=>{const p=character();append(s,p.name,p.initiative,p.hp)})))
   if(!local)button(c,'Add selected map tokens',safe(()=>change(async s=>{
     const ids=await sdk.player.getSelection();if(!ids?.length)throw Error('Select a token on the map first.')
     for(const item of await sdk.scene.items.getItems(ids))append(s,item.name||'Creature',+bonus.value,+hp.value,{...item,itemType:'token'})
   })))
   if(!local)button(c,'Sync shared player characters',safe(()=>change(async s=>{
     const players=await sdk.party.getPlayers();let count=0
     for(const player of players){
       const p=player.metadata?.['app.mendstrike/participant'];if(!p||typeof p.name!=='string'||!Number.isInteger(p.bonus))continue
       const id='player:'+player.id;let r=s.rows.find(v=>v.id===id)
       if(!r){append(s,p.name,p.bonus,0,{id});r=s.rows.find(v=>v.id===id)}
       Object.assign(r,{name:p.name.slice(0,80),bonus:p.bonus,portrait:portraitOK(p.portrait)?p.portrait:''});count++
     }
     if(!count)throw Error('Ask a player to share initiative from their Encounter tab.')
   })))
   for(const r of state.rows){
     const block=el('details',c);el('summary',block,r.name+' · '+(state.round?r.score:'initiative '+r.bonus)+(r.hidden||r.tokenHidden?' · hidden':''))
     const n=label(block,'Name',r.name),b=label(block,'Initiative modifier',r.bonus),h=label(block,'Current HP',r.hp),cond=label(block,'Conditions / GM notes',r.conditions)
     b.type=h.type='number';const secret=tick(block,'Hidden',r.hidden),score=state.round?label(block,'Initiative total',r.score):null
     if(score)score.type='number'
     button(block,'Save combatant',safe(()=>change(s=>{
       Object.assign(s.rows.find(v=>v.id===r.id),{name:n.value.trim().slice(0,80)||r.name,bonus:+b.value,hp:+h.value,conditions:cond.value,hidden:secret.checked,score:score?+score.value:r.score})
       if(s.round)s.rows.sort((a,b)=>b.score-a.score)
     })))
     button(block,'Remove',safe(()=>change(s=>{const next=s.rows[(s.rows.findIndex(v=>v.id===r.id)+1)%s.rows.length];s.rows=s.rows.filter(v=>v.id!==r.id);if(s.active===r.id)s.active=s.rows.length?next.id:null;if(!s.rows.length)s.round=0})))
   }
   if(!state.rows.length)return
   if(!state.round)button(c,'Start combat',safe(()=>change(s=>{for(const r of s.rows)r.score=TableRules.roll('d20').total+r.bonus;s.rows.sort((a,b)=>b.score-a.score);s.active=s.rows[0].id;s.round=1})))
   else {
     for(const [title,step] of [['Previous turn',-1],['Next turn',1]])button(c,title,safe(()=>change(s=>TableRules.advance(s,step))))
     button(c,'End combat',safe(()=>change(s=>{s.round=0;s.active=null})))
   }
 }
 async function discord(detail){
   if(window.chrome?.webview&&local){window.chrome.webview.postMessage({type:'public-roll',roll:detail.slice(0,500)});return}
   if(!relay)return
   const res=await fetch(relay,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+relayKey,'Content-Type':'application/json'},body:JSON.stringify({roll:detail.slice(0,500)})})
   if(!res.ok)throw Error('Discord relay returned '+res.status+'. The roll is saved.')
 }
 async function sendRoll(text){
   if(!local)await api.publish('Roll',text)
   if(rumble&&sdk)await sdk.player.setMetadata({'com.battle-system.friends/metadata_chatlog':{chatlog:text.replace(/[<>&]/g,''),created:new Date().toISOString(),sender:'Mendstrike',targetId:'0000'}})
   await discord(text)
 }
 function chat(){
   const c=card(local?'Table log':'Party chat'),input=label(c,'Message or command',chatDraft)
   input.placeholder='/roll 2d6+3';input.maxLength=200;input.oninput=()=>chatDraft=input.value
   el('small',c,'/roll 2d6+3 · /check stealth · /save wis · /init')
   const submit=safe(async()=>{
     const text=input.value.trim();if(!text)return
     let detail=text,kind='Chat'
     if(text.startsWith('/')){
       const [,cmd,arg='']=/^\/(\S+)\s*(.*)$/.exec(text)||[]
       let expr=arg
       if(cmd==='init'){
         const order=enabled()?state:publicState
         detail=order?.round?'Round '+order.round+' · '+(order.rows.find(r=>r.id===order.active)?.name||'GM turn'):'Combat has not started.'
         message(detail);return
       }
       if(cmd==='check'){const i=skills.findIndex(v=>v.toLowerCase()===arg.toLowerCase());if(i<0)throw Error('Enter a skill such as Stealth.');const b=skillBonus(i);expr='d20'+(b<0?'':'+')+b}
       else if(cmd==='save'){const i=['str','dex','con','int','wis','cha'].indexOf(arg.toLowerCase());if(i<0)throw Error('Use STR, DEX, CON, INT, WIS or CHA.');const b=saveBonus(i);expr='d20'+(b<0?'':'+')+b}
       else if(cmd!=='roll'&&cmd!=='r')throw Error('Unknown command. Use /roll, /check, /save or /init.')
       detail=character().name+' · '+(cmd==='roll'||cmd==='r'?'':arg+' ')+TableRules.roll(expr).text;kind='Roll'
     }
     chatDraft='';input.value=''
     if(kind==='Roll'){record(detail);await sendRoll(detail)}
     else if(local)record(detail);else await api.publish(kind,detail)
   })
   button(c,'Send',submit);input.onkeydown=e=>{if(e.key==='Enter')submit()}
   const quick=tick(c,'Share my sheet rolls',shareQuick);quick.onchange=()=>shareQuick=quick.checked
   if(!local){const opt=tick(c,'Copy my public rolls to Rumble',rumble);opt.onchange=()=>rumble=opt.checked}
   if(enabled()){
     const d=el('details',c);el('summary',d,'Discord roll sharing')
     if(window.chrome?.webview&&local){
       button(d,'Connect Discord webhook',()=>window.chrome.webview.postMessage({type:'connect-discord'}))
       button(d,'Disconnect Discord',()=>window.chrome.webview.postMessage({type:'disconnect-discord'}))
     }else{
     const url=label(d,'HTTPS relay URL',relay),token=label(d,'Relay access key',relayKey);token.type='password'
     button(d,'Connect this session',safe(()=>{if(new URL(url.value).protocol!=='https:'||!token.value)throw Error('Enter an HTTPS relay and access key.');relay=url.value;relayKey=token.value;message('Discord relay set for this session.')}))
     button(d,'Disconnect',()=>{relay=relayKey='';url.value=token.value='';message('Discord disconnected.')})
     }
   }
   if(local)for(const entry of character().activity.slice(0,20))el('p',c,entry)
 }
 function sheets(){
   const c=card('Google Sheets'),url=label(c,'Spreadsheet link')
   el('p',c,'Use two columns, Field and Value. For private sheets, download the tab as CSV and choose it here.')
   const example=el('a',c,'Download template');example.href='character-template.csv';example.download='character-template.csv'
   const file=el('input',el('label',c,'Choose CSV'));file.type='file';file.accept='.csv,text/csv'
   const fresh=tick(c,'Create a new character from selected fields',false),preview=box(c,'pdf-preview')
   const show=text=>{
     preview.replaceChildren()
     const options=[],aliases={'class':'profession','armor class':'ac','max hp':'maxHP','current hp':'hp','race':'species'}
     const scalar=['name','profession','species','background','inventory','abilities','spells','lore','level','ac','speed','hp','maxHP','initiative','gold','journal']
     for(const [raw,value] of TableRules.csv(text)){
       if(!value?.trim())continue
       const norm=raw.trim().toLowerCase(),stat=['str','dex','con','int','wis','cha'].indexOf(norm),skill=skills.findIndex(n=>n.toLowerCase()===norm),sv=['str save','dex save','con save','int save','wis save','cha save'].indexOf(norm)
       const key=stat>=0?'scores.'+stat:skill>=0?'skillOverrides.'+skill:sv>=0?'saveOverrides.'+sv:aliases[norm]||scalar.find(k=>k.toLowerCase()===norm)
       if(!key)continue
       let v=value;if(typeof seed[key]==='number'||key.includes('.')){v=Number(v);if(!Number.isSafeInteger(v))throw Error('Invalid number for '+key)}
       const check=tick(preview,key+' → '+v,key!=='hp'||fresh.checked);options.push({check,key,v})
     }
     if(!options.length)throw Error('No matching fields. Use the Field and Value template.')
     button(preview,'Apply selected fields',safe(()=>{
       if(!options.some(o=>o.check.checked))throw Error('Select at least one field.')
       const next=validate(structuredClone(fresh.checked?seed:character()))
       for(const {check,key,v} of options)if(check.checked){const [field,index]=key.split('.');if(index==null)next[key]=v;else next[field][Number(index)]=v}
       if(fresh.checked&&!options.some(o=>o.key==='hp'&&o.check.checked))next.hp=next.maxHP
       try{validate(next)}catch{throw Error('Review the level, HP and selected values.')}
       replace(next)
     }))
   }
   file.onchange=safe(async()=>{if(file.files[0])show(await file.files[0].text())})
   button(c,'Preview Google Sheet',safe(async()=>{
     const res=await fetch(TableRules.sheetsURL(url.value),{credentials:'omit'})
     if(!res.ok)throw Error('Could not read this sheet. Choose its downloaded CSV instead.')
     show(await res.text())
   }))
 }
 return {encounter,chat,sheets,drawQueue,quickRoll(text){if(shareQuick)sendRoll(character().name+' · '+text).catch(e=>message(e.message))}}
}
