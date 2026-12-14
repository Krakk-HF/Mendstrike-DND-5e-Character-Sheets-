// Deploy as a Cloudflare Worker with DISCORD_WEBHOOK and ACCESS_KEY secrets.
export default {
 async fetch(request,env){
   const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'}
   const reply=(message,status)=>new Response(message,{status,headers})
   if(request.method==='OPTIONS')return reply(null,204)
   if(request.method!=='POST')return reply('POST required',405)
   if(!env.ACCESS_KEY||request.headers.get('Authorization')!=='Bearer '+env.ACCESS_KEY)return reply('Access denied',403)
   const url=new URL(env.DISCORD_WEBHOOK)
   if(url.origin!=='https://discord.com'||!url.pathname.startsWith('/api/webhooks/'))return reply('Configure the Discord webhook',503)
   let roll
   try{const body=await request.text();if(body.length>4096)return reply('Message too long',413);roll=JSON.parse(body).roll}catch{return reply('Invalid message',400)}
   if(typeof roll!=='string'||!roll.trim()||roll.length>500)return reply('Invalid roll',400)
   const res=await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:roll,allowed_mentions:{parse:[]}})})
   return res.ok?reply(null,204):reply('Discord delivery failed',res.status===429?429:502)
 }
}
