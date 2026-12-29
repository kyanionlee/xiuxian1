require('./setup.cjs')('beast')
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH})
 try{for(const [width,height] of [[320,568],[390,844],[1280,720]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.goto(pathToFileURL(path.resolve('index.html')).href)
 await page.evaluate(()=>{
  Math.random=()=>.5
  window.begin=(cls='yushou')=>{
   setupSel.cls=cls;newRun('wanyao',0);startStage({type:'combat',r:1,id:'0-0'})
   state='play';overlay.hidden=true;STAGE.obj='survive';STAGE.core=null;enemies=[]
   P.inv=0;P.shield=0;P.st.dodge=0
  }
  begin();P.sk={wolfpack:2,bees:2,spiritfox:1};recalc()
  spawn('elite',P.x+95,P.y+40);spawn('chase',P.x-50,P.y)
  update(.016);hud();draw();document.getElementById('banner').hidden=true
 })
 const btn=page.locator('#pack-order')
 await btn.tap({timeout:2000});assert.equal(await page.evaluate(()=>STAGE.herd.mode),'defend')
 await page.evaluate(()=>STAGE.t+=2)
 await btn.click({delay:580,timeout:2200})
 assert.equal(await page.evaluate(()=>STAGE.herd.mode),'focus')
 await page.evaluate(()=>{update(.016);hud();draw();if(!SUMS.find(a=>a.sk==='wolfpack').tgt.elite)throw Error('lock')})
 await page.screenshot({path:'test-results/beast/'+width+'.jpg'})
 await page.evaluate(()=>{
  const check=(x,n)=>{if(!x)throw Error(n)}
  begin();P.sk={wolfpack:1};recalc();syncSummons()
  STAGE.herd.mode='defend'
  const pet=SUMS[0],mob=spawn('chase',pet.x,pet.y)
  mob.toCore=true;check(pack.bait(mob)===P,'core diversion')
  mob.toCore=false;check(pack.bait(mob)===pet,'bait')
  updEnemies(.016);check(STAGE.herd.groups.wolfpack.hp<300,'contact')
  begin();P.sk={wolfpack:1};recalc();syncSummons();P.revives=1;P.st.dodge=0
  hurt(1e6,null);check(P.hp===1&&P.revives===1&&!SUMS.length,'guard')
  check(captureBattle()&&loadRun(),'save')
  state='play';check(STAGE.herd.saves===1,'saves')
  updSummons(1);check(!SUMS.length,'premature');updSummons(11.1);check(SUMS.length,'return')
  P.inv=0;hurt(1e6,null);check(!P.revives,'second lethal')
  begin();P.sk={wolfpack:1,yushou_pact:1};recalc();syncSummons()
  let hp=P.hp
  for(let i=0;i<3;i++)pack.hazard({shape:'circle',r:200,x:P.x,y:P.y},{dmg:9999})
  check(P.hp<hp&&P.hp>0&&STAGE.herd.groups.wolfpack.used===2&&!SUMS.length,'blood')
  begin();P.sk=Object.fromEntries(V7_POOLS.yushou.map(k=>[k,5]));P.sk.yushou_legion=3;recalc()
  for(const k of V7_POOLS.yushou)P.evo[k]=true
  for(let i=0;i<30;i++)update(.016)
  check(SUMS.length<=24&&new Set(SUMS.map(a=>a.sk)).size===7,'cap')
  check(SUMS.filter(a=>a.sk==='bees').length===6,'bees')
  showTree(showMap);overlay.querySelector('.hd-lore button').click();check(P.bloodRescue===false,'toggle')
  begin('kuilei');update(.016);hud();check(!STAGE.herd&&document.querySelector('#pack-order').style.display==='none','class')
 })
 assert.deepEqual(errors,[]);console.log(width,'pass');await page.close()
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
