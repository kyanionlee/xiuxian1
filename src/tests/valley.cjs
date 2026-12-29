require('./setup.cjs')('valley')
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 p.setDefaultTimeout(7500)
 await p.goto(process.env.GAME_URL||pathToFileURL(path.resolve('index.html')).href)
 const ev=s=>p.evaluate(s),tap=s=>p.locator(s).first().tap(),goal=()=>tap('#hd-town #goal'),choice=text=>p.locator('#hd-town article button').filter({hasText:text}).first().tap()
 const track=async()=>{await tap('[data-town="0"]');await tap('#hd-town #menu');await choice('烛牌续火');await choice('追踪灯守')}
 const area=async(name)=>{await p.locator('#hd-town #area').filter({hasText:name}).waitFor();await p.waitForTimeout(100)}
 const pic=async n=>p.screenshot({path:'test-results/valley/'+n+'.jpg'})
 try{
 await ev("setupSel.cls='jian';newRun('jian',0);showMap();P.treePoints=0;META.treeGuided=true;P.stones=30;captureMap()")
 await track();await choice('借尺');await area('旧山祠');await pic('shrine')
 await goal();await choice('继续查验');await choice('继续查验');await choice('前往竹林')
 await area('竹林深处');await pic('grove');await goal();await choice('收取竹脂')
 await area('旧山祠');await goal();await choice('压入竹脂');await goal();await choice('点亮烛牌')
 await choice('进入偏殿');await p.waitForTimeout(1950);await pic('boss')
 assert.deepEqual(await ev("[STAGE.lampTrial,checkpoint.kind,META.qzLamp.n]"),[true,'map',5])
 await ev("P.st.dodge=0;P.inv=0;P.revives=0;P.shield=0;hurt(1e8,null)")
 await p.waitForFunction("state==='map'")
 assert.deepEqual(await ev("[P.stones,RUN.path.length,META.qzLamp.n]"),[30,0,5])
 await p.reload();await ev("if(!loadRun())throw Error('load');showMap()")
 await track();await area('旧山祠');await goal();await choice('进入偏殿')
 await ev(`const e=STAGE.boss;for(const [hp,phase] of [[1,1],[.54,2],[.24,3]]){
 e.hp=e.maxHp*hp;e.bossStep=0;planBoss(e);if(e.phase!==phase||!intentHit(e.intent,P.x,P.y))throw Error('pattern '+phase);draw()
 }kill(e)`)
 await p.waitForFunction("state==='map'")
 assert.deepEqual(await ev("[P.stones,contact('wu_changdeng'),META.qzLamp.n,RUN.path.length,journey().stock.wickShears,journey().stock.lanternCover,!!validateSave(envelope())]"),[110,8,6,0,1,1,true])
 await tap('[data-town="0"]');await tap('#hd-town #menu');await choice('药铺 · 竹林');await choice('竹林深处');await area('竹林深处')
 async function walk(name){await p.keyboard.down('a');await p.waitForFunction(n=>document.querySelector('#hd-town').shadowRoot.querySelector('#act').textContent===n,name);await p.keyboard.up('a');await tap('#hd-town #act')}
 await walk('药草');await choice('采灵草');await choice('前往药铺');await area('青竹药铺');await pic('herbs');await walk('药炉');await choice('炼制一枚');await choice('收好')
 assert.equal(await ev("journey().stock.potion>0"),true)
 await tap('#hd-town #return');await p.reload()
 assert.deepEqual(await ev("[loadRun(),META.qzLamp.n,P.stones,journey().stock.lanternCover,journey().towns[0].picked]"),[true,6,110,1,true])
 assert.deepEqual(errors,[]);console.log('valley pass')
 }catch(e){await pic('fail');console.log(await ev("[state,document.querySelector('#hd-town')?.shadowRoot.textContent.slice(-150),META.qzLamp]"));throw e}
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
