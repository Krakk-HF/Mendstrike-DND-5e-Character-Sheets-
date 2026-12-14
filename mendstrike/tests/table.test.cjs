const test=require('node:test')
const assert=require('node:assert/strict')
const {roll,publicOrder,advance,csv,sheetsURL}=require('../docs/table-core')
test('shared order excludes enemy secrets and active hidden identity',()=>{
 const state={round:2,active:'hidden',rows:[{id:'visible',name:'Anya',hp:4,conditions:'surprise',score:18,portrait:''},{id:'hidden',name:'Ambusher',hidden:true,hp:8}]}
 assert.deepEqual(publicOrder(state),{round:2,active:null,rows:[{id:'visible',name:'Anya',score:18,portrait:''}]})
 advance(state,1);assert.equal(state.round,3);assert.equal(state.active,'visible')
 advance(state,-1);assert.equal(state.round,2);assert.equal(state.active,'hidden')
})
test('roll uses each die exactly once with signed modifier',()=>{
 let calls=0;assert.deepEqual(roll('2d6-3',()=>{calls++;return .5}),{total:5,text:'2d6-3 [4, 4] = 5'});assert.equal(calls,2)
 for(const text of ['0d6','51d20','1d1','process.exit()'])assert.throws(()=>roll(text))
})
test('CSV handles BOM, escaped quotes, commas and multiline inventory',()=>{
 assert.deepEqual(csv('\uFEFFField,Value\r\ninventory,"Rope, ""gold""\nTorch"\r\n'),[['Field','Value'],['inventory','Rope, "gold"\nTorch']])
 assert.throws(()=>csv('x,"incomplete'))
 assert.equal(sheetsURL('https://docs.google.com/spreadsheets/d/abc/edit#gid=5'),'https://docs.google.com/spreadsheets/d/abc/export?format=csv&gid=5')
 assert.throws(()=>sheetsURL('https://example.com/'))
})
