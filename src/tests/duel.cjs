require('./setup.cjs')('duel')
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH})
 try{
 for(const cls of ['jian','yushou']){
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(path.resolve('index.html')).href)
 const result=await p.evaluate(cls=>{
 let seed=22;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);setupSel.cls=cls;newRun(cls==='jian'?'jian':'wanyao',0);showMap();META.qzLamp={n:5,mask:7};META.hintsDone=true
 P.stones=20;captureMap();startWarden();pause()
 const retreat=[...overlay.querySelectorAll('button')].find(a=>a.textContent==='撤出偏殿')
 if(!retreat)throw Error('withdraw')
 retreat.click();if(state!=='map'||P.stones!==20||META.qzLamp.n!==5)throw Error('withdraw failed')
 startWarden()
 const phases=new Set(),moves=new Set()
 let i=0
 for(;i<7200&&state==='play';i++){
  const e=STAGE.boss
  phases.add(e.phase)
  if(e.intent)moves.add(e.intent.label)
  if(ULT.t<=0)castUlt()
  if(e.intent&&e.intent.t>.3&&intentHit(e.intent,P.x,P.y)){P.faceA=Math.atan2(P.y-e.y,P.x-e.x)+1.1;qgDash()}
  update(1/60)
 }
 const outcome=[i/60,state,META.qzLamp.n,P.stones,[...phases],[...moves]]
 startWarden()
 return [...outcome,!!STAGE?.lampTrial]
 },cls)
 console.log(cls,result,errors)
 assert.deepEqual(errors,[]);assert.equal(result[2],6);assert.equal(result[3],100);assert.equal(result[6],false)
 await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
