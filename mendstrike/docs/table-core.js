const TableRules = (() => {
  function roll(expression, random = Math.random) {
    const match = /^(\d{0,2})d(\d{1,3})([+-]\d{1,3})?$/i.exec(expression.replace(/\s/g, ''))
    if (!match) throw Error('Use dice notation such as 2d6+3.')
    const count = Number(match[1] || 1), faces = Number(match[2]), bonus = Number(match[3] || 0)
    if (!count || count > 50 || faces < 2) throw Error('Choose 1–50 dice with 2–999 sides.')
    const dice = Array.from({length:count}, () => 1 + Math.floor(random() * faces))
    const total = dice.reduce((sum,n) => sum+n, bonus)
    return {total, text:expression+' ['+dice.join(', ')+'] = '+total}
  }
  function csv(text) {
    const rows = []; let row=[], value='', quoted=false
    text=text.replace(/^\uFEFF/,'')
    for(let i=0;i<text.length;i++) {
      const c=text[i]
      if(c==='"' && quoted && text[i+1]==='"'){value+='"';i++;continue}
      if(c==='"'){quoted=!quoted;continue}
      if(c===',' && !quoted){row.push(value);value='';continue}
      if((c==='\r'||c==='\n') && !quoted){
        if(c==='\r'&&text[i+1]==='\n')i++
        row.push(value);rows.push(row);row=[];value='';continue
      }
      value+=c
    }
    if(quoted)throw Error('A quoted cell is incomplete.')
    row.push(value);rows.push(row)
    return rows.filter(r=>r.some(v=>v.trim()))
  }
  function sheetsURL(value) {
    const url=new URL(value)
    if(url.protocol!=='https:'||url.hostname!=='docs.google.com')throw Error('Paste a Google Sheets link.')
    const published=/^\/spreadsheets\/d\/e\/([\w-]+)\/pub/.exec(url.pathname)
    const id=/^\/spreadsheets\/d\/([\w-]+)(?:\/|$)/.exec(url.pathname)
    if(!published&&!id)throw Error('Unrecognized spreadsheet link.')
    const out=new URL(published?'https://docs.google.com/spreadsheets/d/e/'+published[1]+'/pub':'https://docs.google.com/spreadsheets/d/'+id[1]+'/export')
    out.searchParams.set(published?'output':'format','csv')
    out.searchParams.set('gid',url.searchParams.get('gid')||new URLSearchParams(url.hash.slice(1)).get('gid')||'0')
    return out.href
  }
  const publicOrder = state => ({round:state.round,active:state.rows.some(r=>r.id===state.active&&!r.hidden&&!r.tokenHidden)?state.active:null,
    rows:state.rows.filter(r=>!r.hidden&&!r.tokenHidden).map(({id,name,score,portrait})=>({id,name,score,portrait}))})
  function advance(state,delta) {
    if(!state.round || !state.rows.length)return
    const i=state.rows.findIndex(r=>r.id===state.active)
    let next=i+delta
    if(next>=state.rows.length){next=0;state.round++}
    if(next<0){if(state.round===1)return;state.round--;next=state.rows.length-1}
    state.active=state.rows[next].id
  }
  return {roll,csv,sheetsURL,publicOrder,advance}
})()
if(typeof module!=='undefined')module.exports=TableRules
