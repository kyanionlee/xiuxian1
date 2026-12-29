// Sword spirit is transient. A fresh battle (including a restarted checkpoint) starts empty.
const swordSpirit=(()=>{
 const C=__JIAN_CONFIG__,G=C.gain,L=C.loss,S=C.spend,B=C.burst,F=C.passives
 const pools=new WeakMap()
 let source='',busy=false
 const rank=k=>P.sk['jian_'+k]||0
 const max=()=>C.max+rank('blade')*F.jian_blade.jianyiMaxPerRank
 const cost=()=>Math.max(F.jian_move.dashCostMin,S.dashCost-rank('move')*F.jian_move.dashCostReducePerRank)
 function pool(){
  if(!STAGE||STAGE.done||P?.cls!=='jian')return null
  if(!pools.has(STAGE))pools.set(STAGE,{value:0,last:0,buckets:{},swing:0})
  return pools.get(STAGE)
 }
 function gain(v){
  if(busy||state!=='play'||v<=0)return
  const q=pool();if(!q)return
  q.value=Math.min(max(),q.value+v*(isMatch()?G.matchWeaponMul:1))
  q.last=STAGE.t
 }
 function withSource(k,fn){
  const prev=source;source=k
  try{return fn()}finally{source=prev}
 }
 function onHit(critical){
  if(!source||busy||P.cls!=='jian')return
  const q=pool();if(!q)return
  if(source==='weapon'){
   if(q.swing>=G.weaponHitCapPerSwing)return
   q.swing++;gain(G.weaponHit+(critical?G.critBonus:0));return
  }
  const second=Math.floor(STAGE.t)
  let slot=q.buckets[source]
  if(!slot||slot.second!==second)slot=q.buckets[source]={second,used:0}
  const add=Math.min(G.skillHitCapPerSkillPerSec-slot.used,G.skillHit+(critical?G.critBonus:0))
  slot.used+=add;gain(add)
 }
 const weapon=updWeapon
 updWeapon=function(dt){
  if(P.cls!=='jian')return weapon(dt)
  const q=pool();if(q)q.swing=0
  return withSource('weapon',()=>weapon(dt))
 }
 for(const k of V7_POOLS.jian){
  const skill=SK[k],base=skill.upd
  if(base)skill.upd=function(...args){return withSource(k,()=>base.apply(this,args))}
 }
 const died=kill
 kill=function(e,...args){
  const was=e.dead,r=died(e,...args)
  if(!was&&e.dead&&P.cls==='jian')gain(e.elite||e.boss?G.eliteKill:G.kill)
  return r
 }
 const damage=hurt
 hurt=function(...args){
  const q=pool(),before=P?.hp,r=damage(...args)
  if(q&&P?.hp<before)q.value=Math.max(0,q.value-Math.max(F.jian_armor.hurtLossMin,L.onHurt-rank('armor')*F.jian_armor.hurtLossReducePerRank))
  return r
 }
 const spec=procSpec,mix=procMix
 procSpec=function(){if(FLOW.spec==='feng')gain(G.flowFengProc);return withSource('',spec)}
 procMix=function(){gain(G.flowMixProc);return withSource('',mix)}
 function dash(n){
  const q=pool();if(!q||!n)return 1
  const empowered=q.value>=cost()
  if(empowered){q.value-=cost();flowFloat('剑意穿行')}
  gain(Math.min(G.dashThroughCap,n*G.dashThroughEnemy))
  return empowered?S.dashDmgMul:1
 }
 function ultimate(){
  const q=pool();if(!q||q.value<10)return 1
  const steps=Math.floor(q.value/10)
  q.value=0
  flowFloat('剑意入阵 +'+Math.round(steps*S.ultDmgPer10*100)+'%')
  return 1+steps*S.ultDmgPer10
 }
 function tick(dt){
  const q=pool();if(!q||state!=='play')return
  if(STAGE.t-q.last>L.decayDelaySec+rank('focus')*F.jian_focus.decayDelayPerRank)
   q.value=Math.max(0,q.value-dt*L.decayPerSec)
  if(q.value<max())return
  const radius=B.radius*(1+rank('shen')*F.jian_shen.arrayRadiusPerRank)
  const targets=enemies.filter(e=>!e.dead&&d2(P,e)<=radius*radius).sort((a,b)=>d2(a,P)-d2(b,P)).slice(0,B.targets)
  if(!targets.length)return
  q.value=0;busy=true
  try{
   const amount=procBase()*B.baseMul*(1+rank('heart')*F.jian_heart.burstDmgPerRank)
   for(const e of targets){
    if(e.dead)continue
    hit(e,amount,P.x,P.y,60,'w')
    fx.push({k:'thrust',x:P.x,y:P.y,len:Math.hypot(e.x-P.x,e.y-P.y),a:Math.atan2(e.y-P.y,e.x-P.x),t:0,dur:.23})
   }
   flowFloat('剑意迸发')
  }finally{busy=false}
 }
 const gauge=document.createElement('div')
 gauge.id='jian-spirit'
 gauge.style.cssText='display:flex;gap:7px;align-items:center;color:#e8fff5;font:600 13px sans-serif;width:max-content;background:#031b23e6;padding:4px 8px;border-radius:6px;pointer-events:none;margin-top:3px'
 gauge.innerHTML='<span></span><div style="width:74px;height:5px;background:#456063;border-radius:3px"><div style="height:100%;border-radius:3px"></div></div><span></span>'
 document.getElementById('hud').append(gauge)
 function paint(){
  const q=pool();gauge.style.display=q?'flex':'none'
  if(!q)return
  const ready=q.value>=cost(),label='剑意 '+Math.floor(q.value)+'/'+max(),bar=gauge.children[1].firstChild
  if(gauge.firstChild.textContent!==label)gauge.firstChild.textContent=label
  bar.style.width=Math.floor(q.value/max()*100)+'%'
  bar.style.background=ready?'#ffdb80':'#76e5cc'
  const msg=ready?'穿敌强化':'穿敌蓄势'
  if(gauge.lastChild.textContent!==msg)gauge.lastChild.textContent=msg
 }
 const updateBase=update,hudBase=hud
 update=function(dt,...args){
  const stage=STAGE,playing=state==='play'
  const r=updateBase(dt,...args)
  if(playing&&stage===STAGE&&P?.cls==='jian'){tick(dt);paint()}
  return r
 }
 hud=function(...args){const r=hudBase(...args);paint();return r}
 const options=optionsV7
 optionsV7=function(...a){
  const r=options(...a)
  overlay.querySelector('.battle-settings')?.insertAdjacentHTML('afterend','<p class="help">引妖最多 20 层。每批首只普通妖物每层气血 +8%、伤害 +6%、移速 +2%，额外复制的普通妖物不享有这项加成。</p>')
  return r
 }
 const notes={
  jian_move:'每重降低穿敌消耗 '+F.jian_move.dashCostReducePerRank+' 点，最低 '+F.jian_move.dashCostMin+' 点',
  jian_heart:'每重提升剑意迸发伤害 '+Math.round(F.jian_heart.burstDmgPerRank*100)+'%',
  jian_armor:'每重减少受伤损失 '+F.jian_armor.hurtLossReducePerRank+' 点剑意，最低 '+F.jian_armor.hurtLossMin+' 点',
  jian_focus:'每重延迟剑意消散 '+F.jian_focus.decayDelayPerRank+' 秒',
  jian_shen:'每重扩大剑意迸发半径 '+Math.round(F.jian_shen.arrayRadiusPerRank*100)+'%',
  jian_blade:'每重增加剑意上限 '+F.jian_blade.jianyiMaxPerRank+' 点'
 }
 for(const [id,note] of Object.entries(notes)){
  const skill=SK[id];if(!skill)continue
  const original=skill.desc
  skill.desc=function(...args){return original.apply(this,args)+'。'+note}
 }
 const tree=showTree
 showTree=function(...args){
  const r=tree(...args)
  const lore=overlay.querySelector('.hd-lore')
  if(P?.cls==='jian'&&lore){
   const text='命中、斩妖和轻功穿敌积攒剑意。本命剑额外获得 25%。受伤损失剑意，停止积攒后逐渐消散。'
   lore.insertAdjacentHTML('afterbegin','<section class="flow-panel"><b>剑意 · 每场重新积累</b><p>'+text+'</p><p>穿敌时若有 '+cost()+' 点，自动消耗并将穿行伤害提高 '+Math.round((S.dashDmgMul-1)*100)+'%。满 '+max()+' 点向附近最多 '+B.targets+' 个目标放剑。大招在剑意达到 10 点时消耗全部，每满 10 点增伤 '+Math.round(S.ultDmgPer10*100)+'%。</p></section>')
   const note=overlay.querySelector('.hd-cost')
   if(note)note.append(' 剑意说明见「大招与共鸣」。')
  }
  return r
 }
 return {onHit,dash,ultimate,strike:(s,fn)=>s.visualStyle==='jian_rain'?withSource('jian_rain',fn):fn(),value:()=>pool()?.value||0}
})()
