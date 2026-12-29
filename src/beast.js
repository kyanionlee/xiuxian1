// Only numbers and skill IDs enter the battle checkpoint. Targets live outside it.
const pack=(()=>{
 const C=__PACK__,M=C.commands,D=M.modes.defend,L=C.lifePool,B=C.blood,H=C.guardOwner
 const runtime=new WeakMap(),aggro=new WeakMap(),sting=new WeakMap()
 const active=()=>P?.cls==='yushou'&&STAGE&&!STAGE.done
 function data(){
  return STAGE.herd??={mode:'attack',until:0,saves:0,groups:{}}
 }
 function live(){
  if(!runtime.has(STAGE))runtime.set(STAGE,{next:-1,list:[],counts:{},mult:{}})
  return runtime.get(STAGE)
 }
 const alive=k=>data().groups[k]?.hp>0
 function returnGroup(g,k){
  g.hp=g.max;g.wait=0
  for(const e of enemies)if(!e.dead&&!e.boss&&d2(e,P)<10000){
   const angle=Math.atan2(e.y-P.y,e.x-P.x)
   e.kx+=130*Math.cos(angle);e.ky+=130*Math.sin(angle)
  }
  flowFloat(SK[k].name+'归队')
 }
 function wound(k,dmg,sacrifice=false){
  const g=data().groups[k]
  if(!g||!g.hp)return
  g.hp=Math.max(0,g.hp-dmg)
  if(g.hp)return
  const rank=lv('pact'),cost=Math.ceil(P.st.maxHp*Math.max(B.costMinFrac,B.hpCostFrac-(rank-1)*B.costReducePerRank))
  if(!sacrifice&&rank&&P.bloodRescue!==false&&g.used<B.maxPerGroupPerStage&&P.hp>cost){
   P.hp-=cost;g.used++;returnGroup(g,k);flowFloat('血契 −'+cost);return
  }
  g.wait=Math.max(1,L.reviveCdSec-lv('legion')*L.legionReviveCdReducePerRank)
  SUMS=SUMS.filter(a=>a.sk!==k)
 }
 function guard(){
  if(!active()||data().saves>=H.maxPerStage)return false
  const a=SUMS.find(a=>a.sk==='stoneling')||SUMS[0]
  if(!a||!alive(a.sk))return false
  data().saves++;wound(a.sk,Infinity,true);P.hp=H.ownerHpLeft;P.inv=H.invSec
  flowFloat(SK[a.sk].name+'护主');return true
 }
 const sync=syncSummons
 syncSummons=function(){
  if(!active())return sync()
  const r=live(),groups=data().groups,keys=V7_POOLS.yushou
  const max=Math.round(L.baseByChapter[Math.min(2,RUN.ch)]*(1+lv('beastsoul')*L.beastsoulPerRank))
  let space=C.cap
  const wants={}
  for(const k of keys){
   if(!P.sk[k])continue
   const g=groups[k]??={hp:max,max,used:0,wait:0}
   if(g.max!==max){g.hp=Math.ceil(g.hp*max/g.max);g.max=max}
   if(!g.hp)continue
   const n=Math.min(12,S(k).n+legionBonus())
   wants[k]=n
   r.counts[k]=1;space--
  }
  for(const k of Object.keys(wants).sort((a,b)=>Number(b==="bees")-Number(a==="bees"))){
   const n=wants[k],want=k==='bees'?Math.min(C.beeCap,n):n
   const extra=Math.min(space,want-1)
   space-=extra;r.counts[k]+=extra;r.mult[k]=n/want*(1+C.overflow*(want-1-extra))
  }
  sync()
 }
 function count(k,n){return active()?(n&&alive(k)?live().counts[k]||0:0):n}
 function acquire(force=false){
  const r=live(),m=data().mode
  if(!force&&STAGE.t<r.next&&!r.lock?.dead)return
  r.next=STAGE.t+C.cache
  const radius=m==='defend'?D.activityRadius:M.modes.attack.activityRadius
  r.list=enemies.filter(e=>!e.dead&&d2(P,e)<=radius**2).sort((a,b)=>d2(a,P)-d2(b,P))
  if(!r.list.includes(r.lock))r.lock=null
  if(m==='focus'&&!r.lock)r.lock=r.list.find(e=>e.boss)||r.list.find(e=>e.elite)||r.list[0]
 }
 function target(a,range=Infinity){
  const r=live(),m=data().mode
  if(m==='focus')return r.lock&&!r.lock.dead&&d2(a,r.lock)<=range**2?r.lock:null
  let best=null,min=range**2
  for(const e of r.list){
   if(e.dead)continue
   const d=d2(a,e)
   if(d<=min){best=e;min=d;if(m==='defend')break}
  }
  return best
 }
 const updatePets=updSummons
 updSummons=function(dt){
  if(active()){
   for(const [k,g] of Object.entries(data().groups))if(P.sk[k]&&!g.hp&&(g.wait-=dt)<=0)returnGroup(g,k)
   acquire()
  }
  updatePets(dt)
 }
 function bait(e){
  if(!active()||!SUMS.length||e.boss||e.elite||e.ranged||e.toCore)return P
  if(!aggro.has(e))aggro.set(e,Math.random())
  if(aggro.get(e)>=(data().mode==='defend'?L.enemyRetargetProbDefend:L.enemyRetargetProb))return P
  let best=P,min=260**2
  for(const a of SUMS){const d=d2(e,a);if(d<min){best=a;min=d}}
  return best
 }
 function contact(e,a){
  if(e.stunT>0||e.packNext>STAGE.t)return
  e.packNext=STAGE.t+.85;wound(a.sk,e.dmg)
 }
 function hazard(a,e){
  if(!active())return
  const keys=new Set(SUMS.filter(b=>intentHit(a,b.x,b.y)).map(b=>b.sk))
  for(const k of keys)wound(k,e.dmg*(data().mode==='defend'?D.hazardDmgMul:1))
 }
 const damage=hurt
 hurt=function(n,...args){
  if(active()&&data().mode==='defend')n*=1-Math.min(D.guardReductionCap,SUMS.filter(a=>d2(a,P)<=D.activityRadius**2).length*D.guardReductionPerBeast)
  return damage(n,...args)
 }
 function support(shield){
  if(!active())return 1
  return (data().mode==='defend'?D.guardShieldHealMul:1)*(shield&&alive('stoneling')&&P.sk.stoneling?1+C.shieldBonus:1)
 }
 function power(a){
  if(!active())return 1
  return (live().mult[a.sk]||1)*(data().mode==='focus'&&live().lock&&!live().lock.dead?1+M.modes.focus.focusDmgBonus:1)
 }
 const bite=sumHit
 sumHit=function(a,e,d,...args){
  if(active()){
   if(a.sk==='bees')sting.set(e,STAGE.t+C.markSec)
   if(a.sk==='wolfpack'&&sting.get(e)>STAGE.t)d*=1+C.wolfBonus
  }
  return bite(a,e,d,...args)
 }
 function mark(){
  if(!active()||data().mode!=='focus')return
  const e=live().lock;if(!e||e.dead)return
  ctx.save();ctx.translate(e.x,e.y-e.r-19);ctx.strokeStyle='#ffe298';ctx.lineWidth=3
  ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(0,2);ctx.lineTo(8,-6);ctx.stroke();ctx.restore()
 }
 const btn=document.createElement('button'), strip=document.createElement('div')
 btn.id='pack-order';btn.className='btn'
 btn.style.cssText='background:#114643f5;color:#ffe6ac;border:1px solid #d8bd79;border-radius:12px;width:104px;min-height:44px;padding:5px 2px;font-size:14px!important;touch-action:none;user-select:none;-webkit-touch-callout:none'
 btn.title='点按切换指令，长按锁定首领或精英'
 advanceEl.prepend(btn)
 strip.style.cssText='display:flex;gap:4px;flex-wrap:wrap;max-width:75vw;color:#edfff9;font:600 12px sans-serif;margin-top:4px;pointer-events:none'
 document.getElementById('hud').append(strip)
 function paint(){
  const show=active()&&state==='play'
  advanceEl.classList.toggle('has-herd',!!show)
  btn.style.display=show?'block':'none';strip.style.display=show?'flex':'none'
  if(!show)return
  const q=data(),r=live(),text='御兽 · '+M.modes[q.mode].name+(q.mode==='focus'&&r.lock&&!r.lock.dead?' ◆':'')
  if(btn.textContent!==text)btn.textContent=text
  btn.style.opacity=q.until>STAGE.t?'.7':'1'
  const tip=STAGE.t<7&&q.until===0?'<span style="padding:4px;background:#051d26ed">点按御兽切换 · 长按锁敌</span>':''
  const html=tip+Object.entries(q.groups).filter(([k])=>P.sk[k]).map(([k,g])=>'<span style="padding:4px;border-radius:4px;background:#051d26ed;border-bottom:2px solid '+(g.hp?'#6be4c7':'#f8a074')+'">'+SK[k].name+' '+(g.hp?Math.ceil(100*g.hp/g.max)+'%':Math.ceil(g.wait)+'秒')+'</span>').join('')
  if(strip.dataset.last!==html){strip.innerHTML=html;strip.dataset.last=html}
 }
 const baseHud=hud
 hud=function(...args){const result=baseHud(...args);paint();return result}
 function command(lock){
  if(!active()||state!=='play'||data().until>STAGE.t)return
  const q=data(),r=live(),old=q.mode,prev=r.lock
  q.mode=lock?'focus':({attack:'defend',defend:'focus',focus:'attack'})[old]
  r.lock=null;acquire(true)
  if(lock&&!r.lock?.elite&&!r.lock?.boss){
   q.mode=old;r.lock=prev;acquire(true);flowFloat('附近无精英或首领');return
  }
  q.until=STAGE.t+(isMatch()?M.matchWeaponSwitchCdSec:M.switchCdSec)
  paint()
 }
 let timer,held=false
 btn.onpointerdown=e=>{
  if(!e.isPrimary)return
  held=false;clearTimeout(timer)
  timer=setTimeout(()=>{held=true;command(true)},480)
 }
 for(const type of ['pointerup','pointerleave','pointercancel'])btn.addEventListener(type,()=>clearTimeout(timer))
 btn.oncontextmenu=e=>e.preventDefault()
 btn.onclick=()=>{if(!held)command(false);held=false}
 const tree=showTree
 showTree=function(...args){
  const r=tree(...args),lore=overlay.querySelector('.hd-lore')
  if(P?.cls!=='yushou'||!lore)return r
  overlay.querySelector('.hd-cost')?.append(' 御兽指令与血契见「大招与共鸣」。')
  lore.insertAdjacentHTML('afterbegin','<section class="flow-panel"><b>御兽诀 · 点按切换，长按锁定首领或精英</b><p>进攻各自追敌。防守回援，附近每只灵兽减伤 10%，最多 30%，治疗与护盾增强 30%。集火合击，伤害提高 15%。</p><p>同种灵兽共用气血。阵亡后 12 秒归队，统御每重缩短 1 秒。每战可牺牲一群抵挡一次致命伤，保留 1 点气血。灵蜂标记可强化青狼，石灵可强化玄龟。</p><p>习得血契后可自动消耗最多 8% 最大气血立即复活，每群每战两次，不致死。护主时不触发。</p><button class="btn" type="button"></button></section>')
  const toggle=lore.querySelector('button')
  function label(){toggle.textContent='血契自动复活 · '+(P.bloodRescue===false?'关':'开')}
  toggle.onclick=e=>{e.stopPropagation();P.bloodRescue=P.bloodRescue===false;label();persistLoadout()}
  label();return r
 }
 return {guard,bait,contact,hazard,count,power,support,target,mark}
})()
