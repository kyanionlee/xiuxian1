require('./setup.cjs')('sword')
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH}:{})})
 try{
 for(const [width,height] of [[390,844],[1280,720]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await p.goto(pathToFileURL(path.resolve('index.html')).href)
  const result=await p.evaluate(()=>{
   Math.random=()=>.5;setupSel.cls='jian';newRun('jian',0)
   const check=(v,n)=>{if(!v)throw Error(n)}
   function begin(){startStage({type:'combat',r:1,id:'0-0'});state='play';overlay.hidden=true;enemies=[];STAGE.obj='survive';STAGE.core=null;P.inv=0;P.shield=0}
   begin()
   function dummy(x=60){return {hp:1e6,maxHp:1e6,x:P.x+x,y:P.y,kx:0,ky:0,r:15,mass:1,afx:[]}}
   const ratios=[['sword'],['sword','jian_line','jian_rain'],V7_POOLS.jian].map(arr=>{
    P.sk=Object.fromEntries(arr.map(k=>[k,4]));recalc();const m=dmgFactor('w');recalc();check(m===dmgFactor('w'),'stacking')
    P.st.crit=0;const e=dummy();hit(e,1000,0,0,0,'w')
    return [P.st.flowDamage,m,1e6-e.hp]})
   check(ratios[1][2]===Math.round(1250*ratios[0][1])&&ratios[2][2]===Math.round(1330*ratios[0][1]),'damage')
   let boss=dummy();boss.boss=true;hit(boss,1e9,0,0,0,'w');check(boss.burstUsed<=80000,'boss burst')
   P.sk={sword:1};recalc();P.st.crit=0;P.st.dodge=0
   let e=dummy();enemies=[e]
   const val=swordSpirit.value
   P.t.weapon=0;updWeapon(.01);check(val()>0,'weapon')
   const initial=val()
   for(let j=0;j<4;j++)swordSpirit.strike({visualStyle:'jian_rain'},()=>hit(e,1,0,0,0,'g'))
   check(val()-initial===7.5,'cap')
   for(let i=0;i<4;i++)dashEnd(P.x,P.y,P.x+100,P.y)
   const charged=val(),old=e.hp;dashEnd(P.x,P.y,P.x+100,P.y)
   const empowered=old-e.hp
   check(charged>=30&&val()<charged,'dash '+charged+' '+val())
   const hp=e.hp;dashEnd(P.x,P.y,P.x+100,P.y);check(hp-e.hp<empowered,'damage boost')
   const before=val();hurt(15,null);check(val()<before,'hurt')
   swordSpirit.dash(3);const ready=val();ULT.t=3;castUlt();check(ready===val(),'cooldown')
   ULT.t=0;castUlt();check(val()===0,'ult')
   check(Math.abs(strikes[0].dmg/ultBase()/1.2-(1+Math.floor(ready/10)*.08))<.0001,'ult damage')
   begin();check(!val(),'reset')
   const target=spawn('chase',P.x+200,P.y,{hp:1e6,maxHp:1e6});for(let i=0;i<6;i++)kill(spawn('elite',P.x+100,P.y))
   check(val()===100,'full');update(.016)
   check(val()===0&&target.hp<1e6,'burst')
   swordSpirit.dash(3);const idle=val();enemies=[];STAGE.t+=5;update(.016);check(val()<idle,'idle decay')
   begin();lure();check(STAGE.lureN===1,'lure')
   const a=spawn('chase',P.x+140,P.y);check(a&&enemies.length>1,'extra')
   begin();P.faceA=0;P.t.weapon=99;P.t.sword=99
   const crossing=spawn('chase',P.x+60,P.y,{hp:1e6,maxHp:1e6})
   check(qgDash(),'qg starts');for(let i=0;i<20;i++)update(.016)
   check(val()>=6.25&&crossing.hp<1e6,'qg gain '+val())
   showTree(showMap);check(overlay.textContent.includes('剑意说明'),'tree')
   for(const id of ['move','heart','armor','focus','shen','blade'])check(SK['jian_'+id],'missing '+id)
   setupSel.cls='fa';newRun('jian',0);begin();hud();check(document.querySelector('#jian-spirit').style.display==='none','class leak')
   setupSel.cls='jian';newRun('jian',0);begin();for(let i=0;i<3;i++)kill(spawn('elite',P.x+100,P.y))
   for(let j=0;j<8;j++)spawn('chase',P.x+Math.sin(j)*150,P.y+Math.cos(j)*130)
   draw();hud();return ratios
  })
  await p.waitForTimeout(340);await p.evaluate("document.getElementById('banner').hidden=true;draw();hud()")
  await p.screenshot({path:'test-results/sword/'+width+'.jpg'})
  assert.deepEqual(errors,[]);console.log(width,result);await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


