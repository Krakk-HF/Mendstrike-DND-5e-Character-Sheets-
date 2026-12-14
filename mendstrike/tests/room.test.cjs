const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const TableRules=require('../docs/table-core')
const source=fs.readFileSync(path.join(__dirname,'../docs/table-ui.js'),'utf8')
function client(role,room,storage=new Map()){
 const nodes=[],events={};let rendered=0,error,table
 const el=(tag,parent,text='')=>{const n={tag,parent,textContent:text,value:'',checked:false,replaceChildren(){}};nodes.push(n);return n}
 const button=(p,text,fn)=>Object.assign(el('button',p,text),{click:fn})
 const sdk={player:{getRole:async()=>role,onChange(){},getSelection:async()=>['npc'],setMetadata:async()=>{}},
   party:{getPlayers:async()=>[]},scene:{getMetadata:async()=>room.meta,isReady:async()=>true,onReadyChange(){},
   onMetadataChange(fn){room.watchers.push(fn);return ()=>{}},items:{getItems:async()=>[{id:'npc',name:'Ambusher',visible:false}],onChange(){return ()=>{}}},
   async setMetadata(data){Object.assign(room.meta,data);room.watchers.forEach(fn=>fn(room.meta))}}}
 const window={parent:{},mendstrikeParty:{},addEventListener:(name,cb)=>events[name]=cb}
 const context={window,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},document:{getElementById:()=>null},Blob,crypto:globalThis.crypto,structuredClone,TableRules,console}
 const create=vm.runInNewContext(source+'\ncreateTable',context)
 table=create({character:()=>({name:'Anya',initiative:3,hp:11}),card:t=>el('section',null,t),el,button,box:p=>el('div',p),render:()=>{rendered++;nodes.length=0;table.encounter()},message:t=>error=t})
 return {async open(){await events['mendstrike-ready']({detail:sdk});assert.ok(rendered)},async click(name){const b=nodes.find(n=>n.tag==='button'&&n.textContent===name);assert.ok(b,name);await b.click();assert.equal(error,undefined)},nodes}
}
test('GM persists hidden NPC privately, player and reconnect get only published order',async()=>{
 const room={meta:{},watchers:[]},storage=new Map(),gm=client('GM',room,storage);await gm.open()
 await gm.click('Add selected map tokens');await gm.click('Add my sheet');await gm.click('Start combat')
 const visible=Object.values(room.meta)[0]
 assert.equal(visible.round,1);assert.deepEqual(visible.rows.map(r=>r.name),['Anya'])
 assert.ok(!JSON.stringify(room.meta).includes('Ambusher'))
 assert.ok(!JSON.stringify(room.meta).includes('"hp"'))
 assert.ok([...storage.values()].some(v=>v.includes('Ambusher')))
 const player=client('PLAYER',room);await player.open()
 assert.ok(!player.nodes.some(n=>n.textContent==='Start combat'||n.textContent==='Add combatant'))
 const gmAgain=client('GM',room,storage);await gmAgain.open()
 assert.ok(gmAgain.nodes.some(n=>n.tag==='summary'&&n.textContent.includes('Ambusher')))
 await gmAgain.click('Next turn');await gmAgain.click('Next turn');assert.equal(Object.values(room.meta)[0].round,2)
})
