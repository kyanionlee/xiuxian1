require('./setup.cjs')('qin')
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH})
try{await Promise.all([[390,844],[1280,720]].map(async ([width,height])=>{
 const p=await b.newPage({viewport:{width,height},hasTouch:true})
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 p.setDefaultTimeout(8500)
 await p.goto(pathToFileURL(path.resolve('index.html')).href)
 const ev=s=>p.evaluate(s),tap=s=>p.locator(s).first().tap(),goal=()=>tap('#hd-town #goal'),choice=text=>p.locator('#hd-town article button').filter({hasText:text}).first().tap()
 const track=async()=>{await tap('[data-town="0"]');await tap('#hd-town #menu');await choice('两页难干的谱');await choice(/追踪支线|回访琴室/)}
 const enter=async()=>{await p.locator('#hd-town #area').filter({hasText:'旧书院'}).waitFor();await goal();await p.locator('#hd-town #area').filter({hasText:'听雨琴室'}).waitFor()}
 try{
 await ev("setupSel.cls='jian';newRun('jian',0);showMap();P.treePoints=0;META.treeGuided=true;P.stones=30;captureMap()")
 await track();await enter()
 await p.screenshot({path:'test-results/qin/room'+width+'.jpg'})
 await goal();await choice('接下');await goal();await choice('听一遍');await choice('一、二');await choice('再试');await choice('一、三');await choice('收好')
 await tap('#hd-town #return');await p.reload();await ev('if(!loadRun())throw Error("load");showMap()')
 assert.equal(await ev('META.qzPages.step'),2)
 await track();await p.locator('#hd-town #area').filter({hasText:'青竹镇'}).waitFor()
 if(width===390){await goal();await choice('收下竹纸')}
 else{await p.keyboard.down('d');await p.waitForFunction("document.querySelector('#hd-town').shadowRoot.querySelector('#act').textContent==='温借芜'");await p.keyboard.up('d');await tap('#hd-town #act');await choice('支付')}
 await goal();await enter();await goal();await choice(width===390?'朱笔':'另抄');await goal();await choice('交还谱页');await choice('收入手札')
 await tap('#hd-town #return');await track();await p.locator('#hd-town #area').filter({hasText:'听雨琴室'}).waitFor();await goal();await choice('告辞')
 assert.deepEqual(await ev("[P.stones,contact('yu_xuansheng'),META.qzPages.step,journey().towns[0].stage]"),[width===390?80:74,8,5,0])
 assert.deepEqual(errors,[]);console.log(width,'pass')
 }catch(e){await p.screenshot({path:"test-results/qin/fail"+width+".jpg"});console.log(width,await ev("document.querySelector('#hd-town')?.shadowRoot.textContent.slice(-150)"));throw e}
}))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

