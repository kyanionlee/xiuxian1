require('./setup.cjs')('hd-story')
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH}:{})})
 try{
 for(const [width,height] of [[320,568],[390,844],[1280,720]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const ev=s=>p.evaluate(s),tap=s=>p.locator(s).first().tap({timeout:4000})
  await p.goto(pathToFileURL(path.resolve('index.html')).href)
  await ev("setupSel.cls='jian';newRun('jian',0);showMap();P.treePoints=0;META.treeGuided=true;captureMap()")
  await tap('[data-town="0"]')
  await p.waitForFunction("document.querySelector('#hd-town').shadowRoot.querySelector('#menu').disabled===false")
  await tap('#hd-town #goal')
  await p.locator('#hd-town article canvas').waitFor({timeout:5000})
  await p.screenshot({path:'test-results/hd-story/town'+width+'.jpg'})
  await p.locator('#hd-town article button').last().tap()
  await tap('#hd-town #return')
  await tap('[data-act=j-people]');await tap('[data-act=j-npc]');await tap('[data-act=j-talk]')
  assert.equal(await ev("contact('yun')"),5)
  await ev("grantSupply('herb',4);showPerson('yun')")
  await tap('[data-act=j-gift]');await tap('[data-act=j-quest]')
  assert.equal(await ev("contact('yun')"),25)
  await tap('.hs-person nav button:nth-child(2)');await tap('[data-act=k-arc]');await tap('[data-act=k-arcc]')
  assert.equal(await ev("contact('yun')"),30)
  await tap('[data-act=j-npc]');await tap('[data-act=j-people]');await tap('[data-act=map]')
  await tap('[data-act=j-story]');await tap('.hs-book nav button:nth-child(2)')
  assert(await ev("overlay.innerText.includes('因果簿')"))
  await tap('.hs-book nav button:nth-child(3)');await tap('[data-act=map]')
  await ev("P.stones=80;P.treePoints=0;RUN.treeRemindOff=true;let n=openNodes()[0];n.type='event';n.eventId=ATLAS_EVENTS.find(e=>e.ch===0&&replacedModes.has(e.mode)).id;enterNode(n.id)")
  await tap('.hs-story [data-act=j-local]')
  await ev("let next=openNodes()[0];next.type='event';next.eventId=ATLAS_EVENTS.find(e=>e.ch===0&&replacedModes.has(e.mode)).id;enterNode(next.id)")
  await tap('[data-act=j-choice]');await tap('[data-act=v7-event][data-k=safe]')
  assert.deepEqual(await ev('[P.stones,RUN.nodes,journey().choices.length]'),[60,2,1])
  await ev("startStage({...openNodes()[0],type:'combat'});pendingLv=0;finishStage(true)")
  assert.equal(await ev('state'),'reward')
  await tap('[data-act=rwpick]')
  if(await ev("state==='levelup'"))await tap('[data-act=lv]')
  assert.equal(await ev('RUN.nodes'),3)
  await ev("captureMap();applySave(decodeSave(saveCode()));loadRun()")
  assert.deepEqual(await ev("[RUN.nodes,contact('yun'),journey().choices.length]"),[3,30,1])
  const counts=await ev(`(()=>{
    let events=0,people=0,dreams=0
    for(let ch=0;ch<3;ch++){
     RUN.ch=ch;P.journal=[]
     for(const e of ATLAS_EVENTS.filter(e=>e.ch===ch)){
      openAtlasEvent({id:'0-0',eventId:e.id})
      if(overlay.querySelector('.hs-event')&&overlay.scrollWidth<=innerWidth+1)events++
     }
    }
    for(const k of Object.keys(TRAVELERS)){showPerson(k);if(overlay.querySelector('.hs-face'))people++}
    for(let i=1;i<=7;i++){showDream(i,false);if(overlay.querySelector('.hs-dream'))dreams++}
    return [events,people,dreams]
  })()`)
  assert.deepEqual(counts,[36,6,7]);assert.deepEqual(errors,[])
  console.log(width,counts,'pass');await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

