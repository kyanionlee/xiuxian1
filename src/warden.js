// The shrine is a detour. Keep the map checkpoint intact throughout a trial.
function startWarden(){
 if(META.qzLamp?.n!==5||STAGE||!P||!RUN)return
 inEncounter=true
 const anchor=RUN.map.rows.flat().find(n=>n.type==='boss')||RUN.map.rows[0][0]
 wardenEntry={p:clone(P),run:clone(RUN)}
 startStage({type:'boss',id:anchor.id,r:1})
 STAGE.lampTrial=true;P.hp=P.st.maxHp;P.inv=1
 const e=STAGE.boss=spawn('boss',P.x+88,P.y-120)
 initBossV7(e)
 const hp=Math.round((1850+215*Math.min(32,P.lvl))*(1+.22*RUN.jie)*(1+RUN.ch))
 Object.assign(e,{warden:true,pattern:'warden',name:'榆铭灯守 · 点灯',hp,maxHp:hp,spd:43,dmg:Math.max(12,P.st.maxHp*.18),bossNext:1.8,phase:1,r:33,afx:[]})
 banner('旧山祠偏殿 · 榆铭灯守')
 hud()
}
let wardenEntry=null
;(()=>{
 const lureOrig=lure
 lure=function(...args){if(!STAGE?.lampTrial)return lureOrig(...args)}
 const oldHud=hud
 hud=function(...args){
  const result=oldHud(...args)
  advanceEl.classList.toggle('lamp-duel',!!STAGE?.lampTrial)
  return result
 }
 const snapshot=captureBattle
 captureBattle=function(...a){return wardenEntry?false:snapshot(...a)}
 const load=loadRun
 loadRun=function(...a){wardenEntry=null;return load(...a)}
 const title=showTitle
 showTitle=function(...a){wardenEntry=null;return title(...a)}
 const start=startStage
 startStage=function(n){if(wardenEntry&&STAGE?.lampTrial)wardenEntry=null;return start(n)}
 const plan=planBoss
 planBoss=function(e){
  if(!e.warden)return plan(e)
  const phase=e.phase=Math.max(e.phase,e.hp<=e.maxHp*.25?3:e.hp<=e.maxHp*.55?2:1)
  const angle=Math.atan2(P.y-e.y,P.x-e.x)
  const type=[[0,2],[1,0,1,2],[2,1,0]][phase-1]
  const k=type[e.bossStep++%type.length]
  const a={t:0,x:e.x,y:e.y,angle,dur:1.15-.1*phase,warden:true}
  if(k===0)Object.assign(a,{shape:'circle',x:P.x,y:P.y,r:83,label:'衔环点灯'})
  if(k===1)Object.assign(a,{shape:'fan',gap:Math.PI*.64,r:150,angle:angle+Math.PI,label:'双灯回扫'})
  if(k===2)Object.assign(a,{shape:'line',len:420,w:76,label:'灰芯开门'})
  e.intent=a;e.bossNext=[0,3.6,3,2.55][phase]
  e.name='榆铭灯守 · '+['','点灯','断链回火','熄芯归灰'][phase]
 }
 const contains=intentHit
 intentHit=function(a,x,y){
  if(!a.warden||a.shape!=='fan')return contains(a,x,y)
  const diff=Math.atan2(y-a.y,x-a.x)-a.angle
  return Math.hypot(x-a.x,y-a.y)<=a.r&&Math.cos(diff)<=Math.cos(a.gap)
 }
 const cast=executeBoss
 executeBoss=function(e,a,...args){
  if(!e.warden)return cast(e,a,...args)
  const stage=STAGE
  pack.hazard(a,e)
  if(intentHit(a,P.x,P.y))hurt(e.dmg,e)
  if(state!=='play'||stage!==STAGE)return
  stage.bossAfterglows.push({...a,t:0,dur:.32})
  if(a.shape==='fan'&&!a.returnSweep){
   e.intent={...a,t:0,angle:a.angle+Math.PI,dur:.92,returnSweep:true,label:'断链回火'}
   e.bossNext=2.45
  }else{e.stunT=.8;e.openUntil=stage.t+.85}
 }
 const damage=hit
 hit=function(e,d,...args){return damage(e,e.warden&&STAGE.t<e.openUntil?d*1.3:d,...args)}
 const death=kill
 kill=function(e,...args){
  if(!e.warden)return death(e,...args)
  if(!e.dead){e.dead=true;e.hp=0;STAGE.done=true;STAGE.endT=STAGE.t;STAGE.lampWon=true}
 }
 const stage=updStage
 updStage=function(dt){
  if(!STAGE?.lampTrial)return stage(dt)
  if(STAGE.lampWon)return
  STAGE.clock=STAGE.t
 }
 const frame=update
 update=function(dt){
  const was=STAGE?.lampTrial
  if(was&&STAGE.lampWon)return settle(true)
  frame(dt)
  if(was&&STAGE?.lampTrial&&STAGE.lampWon)settle(true)
 }
 const over=gameOver
 gameOver=function(win,...a){
  if(!STAGE?.lampTrial)return over(win,...a)
  state='reward';queueMicrotask(()=>{if(STAGE?.lampTrial)settle(false)})
 }
 const pauseBase=pause
 pause=function(...a){
  const res=pauseBase(...a)
  if(STAGE?.lampTrial&&state==='pause'){
   const quit=overlay.querySelector('[data-act=quit]')
   if(quit){quit.removeAttribute('data-act');quit.textContent='撤出偏殿';quit.onclick=()=>settle(false)}
  }
  return res
 }
 function settle(won){
  if(!wardenEntry)return
  const entry=wardenEntry;wardenEntry=null
  P=entry.p;RUN=entry.run;STAGE=null;joy=null;inEncounter=false;state='map'
  initTransient();recalc();advanceEl.hidden=true
  document.getElementById('boss').hidden=document.getElementById('hud').hidden=true
  if(won&&META.qzLamp?.n===5){
   META.qzLamp.n=6;P.stones+=80;addContact('wu_changdeng',8)
   grantSupply('wickShears');grantSupply('lanternCover');record('烛牌续火 · 榆铭灯守伏诛')
  }
  captureMap();showMap()
  toast(won?'烛牌续火完成 · 灵石 +80 · 灯芯剪与榆铭旧灯罩已入囊':'已撤出偏殿，进镇可再次挑战。')
 }
})()
