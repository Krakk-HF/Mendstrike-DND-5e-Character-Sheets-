window.readMendstrikePdf = async function readMendstrikePdf(file){
 const bytes=new Uint8Array(await file.arrayBuffer())
 const latin=b=>{let out='';for(let i=0;i<b.length;i+=8192)out+=String.fromCharCode(...b.subarray(i,i+8192));return out}
 const pdf=latin(bytes)
 if(bytes.length>16000000||!pdf.startsWith('%PDF-')||/\/Encrypt\b/.test(pdf))throw Error('Choose an unlocked PDF under 16 MB.')
 const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 function value(obj,key){
  const match=new RegExp('/'+key+'\\s*(?=\\(|<(?!<))').exec(obj)
  if(!match)return ''
  let i=match.index+match[0].length, raw=''
  if(obj[i++]==='<'){
   const end=obj.indexOf('>',i)
   if(end<0)return ''
   const hex=obj.slice(i,end).replace(/\s+/g,'')
   if(!/^[a-f0-9]*$/i.test(hex))return ''
   raw=String.fromCharCode(...(hex+(hex.length%2?'0':'')).match(/../g)?.map(p=>parseInt(p,16))??[])
  } else {
   let depth=1
   while(i<obj.length){
    let c=obj[i++]
    if(c==='\\'&&i<obj.length){
     c=obj[i++]
     if(/[0-7]/.test(c)){const tail=/^[0-7]{0,2}/.exec(obj.slice(i,i+2))[0];i+=tail.length;c=String.fromCharCode(parseInt(c+tail,8)&255)}
     else if(c==='\r'||c==='\n'){if(c==='\r'&&obj[i]==='\n')i++;continue}
     else c=({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'})[c]??c
    }else if(c==='(')depth++;else if(c===')'&&--depth===0)break
    raw+=c
   }
  }
  const decoded=Uint8Array.from(raw,c=>c.charCodeAt(0))
  return new TextDecoder(raw.startsWith('\xff\xfe')?'utf-16le':raw.startsWith('\xfe\xff')?'utf-16be':'windows-1252').decode(decoded).trim()
 }
 const fields=new Map()
 const collect=obj=>{
  const key=clean(value(obj,'T')), content=value(obj,'V')
  if(key&&content&&content.length<=100000)fields.set(key,content)
 }
 let budget=24000000
 const objs=/^\s*\d+\s+\d+\s+obj\b/gm
 for(let m;(m=objs.exec(pdf));){
  const start=objs.lastIndex,end=pdf.indexOf('endobj',start)
  if(end<0)break
  objs.lastIndex=end+6
  const body=pdf.slice(start,end)
  const stream=/\bstream\r?\n/.exec(body)
  if(!stream){collect(body);continue}
  const header=body.slice(0,stream.index)
  if(!/\/Type\s*\/ObjStm\b/.test(header)||!header.includes('/FlateDecode'))continue
  const count=key=>Number(new RegExp('/'+key+'\\s+(\\d+)').exec(header)?.[1])
  const n=count('N'),length=count('Length'),first=count('First'),offset=start+stream.index+stream[0].length
  if(!(n>0&&n<=50000&&length>=6&&offset+length<=bytes.length&&first>0))continue
  const reader=new Blob([bytes.subarray(offset,offset+length)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  const parts=[]
  try {
   for(;;){const {value,done}=await reader.read();if(done)break;budget-=value.length;if(budget<0)throw Error('The expanded PDF is too large.');parts.push(latin(value))}
  }finally{await reader.cancel()}
  const data=parts.join(''), pairs=data.slice(0,first).trim().split(/\s+/).map(Number)
  if(pairs.length!==2*n)continue
  for(let i=0;i<n;i++){const left=first+pairs[i*2+1],right=i+1<n?first+pairs[i*2+3]:data.length;if(left>=first&&right>=left&&right<=data.length)collect(data.slice(left,right))}
 }
 const numbered=['text7','text13','text27','text63','text64','text66','text68'].every(k=>fields.has(k))
 const get=keys=>keys.split('|').filter(k=>numbered||!k.startsWith('text')).map(k=>fields.get(k)).find(Boolean)??''
 const result={}
 const put=(key,v)=>{if(v!=='')result[key]=v}
 const numbers={
  level:['level|characterlevel|text11',1,20],hp:['hpcurrent|currenthp|currenthitpoints|hitpointscurrent|text14',0,9999],
  maxHP:['hpmax|maxhp|maxhitpoints|hitpointmaximum|text16',1,9999],temp:['hptemp|temphp|temporaryhitpoints|text15',0,9999],
  ac:['ac|armorclass|text13',0,99],speed:['speed|walkingspeed|text27',0,9999],
  initiative:['initiative|init|text26',-99,99],gold:['gp|gold|goldpieces|text269',0,9999999],
  dc:['spellsavedc|spellsavedc2|savedc',0,99]
 }
 const profession=get('class|classlevel|classandlevel|text7')
 const numeric=(key,v,min,max)=>{const n=Number(v.match(/^[+-]?\d+/)?.[0]);if(n>=min&&n<=max)put(key,n)}
 for(const [key,[aliases,min,max]] of Object.entries(numbers))numeric(key,get(aliases)||(key==='level'?profession.match(/\b\d{1,2}\b/)?.[0]??'':''),min,max)
 const scores=['str|strength|text64','dex|dexterity|text66','con|constitution|text67','int|intelligence|text63','wis|wisdom|text65','cha|charisma|text68']
 scores.forEach((keys,i)=>numeric('scores.'+i,get(keys),1,30))
 const skillNames=['athletics','acrobatics','sleightofhand','stealth','arcana','history','investigation','nature','religion','animalhandling','insight','medicine','perception','survival','deception','intimidation','performance','persuasion']
 const skillFields=[92,88,89,90,70,71,72,73,74,76,77,78,79,80,82,83,84,85]
 skillNames.forEach((name,i)=>numeric('skillOverrides.'+i,get(name+'bonus|'+name+'|text'+skillFields[i]),-99,99))
 put('name',get('charactername|charactername2|charname|text1'))
 put('species',get('species|race|racetype|text8'))
 put('background',get('background|text6'))
 put('profession',[profession,get('subclass|text9')].filter(Boolean).join(' · '))
 put('inventory',get('equipment|inventory|text99'))
 const lines=(...keys)=>[...new Set(keys.map(get).filter(Boolean))].join('\n')
 put('lore',lines('backstory|characterbackstory|text97','appearance|characterappearance|text96','alignment|text100'))
 put('abilities',lines('featurestraits|featuresandtraits|features|text54','text55','text56','text57','text58'))
 put('proficiencies',lines('proficiencieslang|proficiencies|text59','text60','languages|text98'))
 const focus=/Focus remaining:\s*(\d+)\s*\/\s*(\d+)/i.exec(lines('text58','text54'))
 if(focus){numeric('focus',focus[1],0,99);numeric('maxFocus',focus[2],0,99)}
 const resource=/\b(sorcery points|focus points|rage)\s*(?:remaining\s*)?(?::|[-–])?\s*(?:(\d+)\s*\/\s*(\d+))?/i.exec(lines('text58','text54','text55','text56'))
 if(focus||resource){
  const name=focus?'Focus Points':{'sorcery points':'Sorcery Points','focus points':'Focus Points',rage:'Rage'}[resource[1].toLowerCase()]
  put('resourceName',name)
  if(resource?.[2]){numeric('focus',resource[2],0,99);numeric('maxFocus',resource[3],0,99)}
 }
 if(Object.keys(result).length<2)throw Error('No supported form fields found. Choose a filled, editable D&D PDF.')
 return result
}
