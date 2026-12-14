window.mendstrikeParty = (() => {
 const channel = 'app.mendstrike.party.v1'
 const entries = [], listeners = new Set()
 let sdk, ready = false, tracked, lastPosition, stop, moveTimer, playerName, error = ''
 const notify = () => listeners.forEach(listener => listener())
 function add(entry) {
  entries.unshift(entry)
  entries.length = Math.min(entries.length, 50)
  notify()
 }
 async function publish(kind, detail) {
  if (!ready) throw Error('Open Mendstrike inside an Owlbear room.')
  const entry = {kind, detail, player: playerName}
  await sdk.broadcast.sendMessage(channel, entry)
  add(entry)
 }
 function untrack() {
  stop?.()
  stop = undefined
  tracked = undefined
  lastPosition = undefined
  clearTimeout(moveTimer)
  notify()
 }
 async function track() {
  if (!ready || !await sdk.scene.isReady()) throw Error('Open a scene first.')
  const selection = await sdk.player.getSelection()
  if (selection?.length !== 1) throw Error('Select one visible character token on the map.')
  const [item] = await sdk.scene.items.getItems(selection)
  if (!item || item.layer !== 'CHARACTER' || item.visible === false) throw Error('Select a visible character token.')
  untrack()
  tracked = {id:item.id, name:(item.name || 'Character token').slice(0, 80)}
  lastPosition = item.position
  stop = sdk.scene.items.onChange(items => {
   const next = items.find(candidate => candidate.id === tracked?.id)
   if (!next || next.visible === false) {untrack();return}
   const position = next.position
   if (position.x === lastPosition.x && position.y === lastPosition.y) return
   lastPosition = position
   clearTimeout(moveTimer)
   moveTimer = setTimeout(() => {
    if (tracked) publish('Movement', tracked.name + ' moved').catch(e => {error=e.message;notify()})
   }, 450)
  })
  notify()
 }
 if (window.parent !== window) {
  import('https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3.1.0/+esm').then(({default:OBR}) => {
   sdk = OBR
   sdk.onReady(async () => {
    try {
     playerName = (await sdk.player.getName()).slice(0, 80)
     sdk.player.onChange(player => {if (typeof player.name === 'string') playerName = player.name.slice(0, 80)})
     sdk.scene.onReadyChange?.(value => {if (!value) untrack()})
     sdk.broadcast.onMessage(channel, ({data}) => {
      if (!data || !['Spell','Action','Movement','Chat','Roll'].includes(data.kind) ||
          typeof data.player !== 'string' || typeof data.detail !== 'string') return
      const entry={kind:data.kind, player:data.player.slice(0,80), detail:data.detail.slice(0,500)}
      add(entry);if(entry.kind==='Roll')window.dispatchEvent(new CustomEvent('mendstrike-party-roll',{detail:entry}))
     })
     ready = true
     window.dispatchEvent(new CustomEvent('mendstrike-ready',{detail:sdk}))
     notify()
    } catch (e) {error=e.message;notify()}
   })
  }).catch(() => {error='Could not load the Owlbear SDK. Check your internet connection.';notify()})
 }
 return {
  entries, clear(){entries.length=0;notify()},get sdk(){return ready?sdk:null}, get ready(){return ready}, get error(){return error}, get tracked(){return tracked},
  subscribe(listener){listeners.add(listener)}, publish, track, untrack
 }
})()
