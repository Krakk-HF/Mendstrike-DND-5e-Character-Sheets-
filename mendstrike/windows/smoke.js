window.addEventListener('load',async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const click=(text,selector='button')=>{const e=[...document.querySelectorAll(selector)].find(b=>b.textContent===text);if(!e)throw Error('Missing '+text);e.click()}
 const assert=(b,msg)=>{if(!b)throw Error(msg)}
 try{
  for(let i=0;i<100&&!document.querySelector('nav button');i++)await wait(80)
  if(sessionStorage.getItem('qaReload')){
    assert(document.querySelector('h1').textContent==='CSV fighter','Sheet survives restart')
    click('Encounter');assert(document.querySelector('#turns').textContent.includes('Round 2'),'Roster survives restart')
    click('Files');click('Undo');assert(document.querySelector('h1').textContent.includes('Krakk'),'Undo survives restart')
    chrome.webview.postMessage('PASS: executable startup, skill and save overrides, custom feature, initiative, turns, chat roll, selective CSV import, 23 themes, PDF export, offline OCR, persisted sheet, roster and undo history.');return
  }
  click('Skills');assert(document.querySelector('[aria-label="Athletics bonus override"]'),'Skill override');assert(document.querySelector('[aria-label="WIS saving throw total"]'),'Saving throw')
  click('Combat');click('Add action or trait');assert(document.querySelector('details summary').textContent.includes('New feature'),'Add feature')
  click('Encounter');click('Add my sheet');await wait(80);click('Start combat');await wait(80);assert(document.querySelector('#turns').textContent.includes('Round 1'),'Start combat')
  click('Next turn');await wait(80);assert(document.querySelector('#turns').textContent.includes('Round 2'),'Advance')
  click('Party');const cmd=document.querySelector('input[placeholder="/roll 2d6+3"]');cmd.value='/roll 2d6+3';click('Send');await wait(80);assert(document.querySelector('main').textContent.includes('2d6+3 ['),'Roll command')
  click('Files');assert(document.querySelector('a[download="character-template.csv"]'),'Sheets import');click('Undo');click('Redo')
  const upload=[...document.querySelectorAll('input[type=file]')].find(e=>e.accept.includes('.csv'))
  const dt=new DataTransfer();dt.items.add(new File(['Field,Value\nname,CSV fighter\nmax HP,50\ncurrent HP,2'], 'hero.csv',{type:'text/csv'}));upload.files=dt.files;upload.dispatchEvent(new Event('change'));await wait(100)
  const hpCheck=[...document.querySelectorAll('label')].find(e=>e.textContent==='hp → 2').querySelector('input')
  assert(!hpCheck.checked,'Current HP protected');click('Apply selected fields');await wait(50);assert(document.querySelector('h1').textContent==='CSV fighter','CSV name update')
  assert(document.querySelector('main').textContent.includes('39 / 50'),'Current HP preserved');click('Files');click('Undo');assert(document.querySelector('h1').textContent.includes('Krakk'),'Undo restores name')
  click('Redo');assert(document.querySelector('h1').textContent==='CSV fighter','Redo restores edit')
  document.querySelector('#theme').click();assert(document.querySelectorAll('.theme').length===23,'Themes')
  click('Files')
  const original=URL.createObjectURL;let report
  URL.createObjectURL=blob=>{if(blob.type==='application/pdf')report=blob;return original.call(URL,blob)}
  const originalClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){}
  try{click('Export PDF')}finally{URL.createObjectURL=original;HTMLAnchorElement.prototype.click=originalClick}
  assert(report?.size>1000,'PDF generated')
  const parsed=await flatSheet(report);assert(parsed.sourceText.includes('CSV fighter'),'Local OCR read exported PDF')
  sessionStorage.setItem('qaReload','yes');location.reload()
 }catch(e){chrome.webview.postMessage('FAIL: '+e.message)}
})
