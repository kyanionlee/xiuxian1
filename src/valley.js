// Qingzhu side locations. Coordinates are in the town's 1671 x 941 world.
let place='',trail=false,visit=0
const scenes={},clinic={name:'温借芜',x:1110,y:660,i:6},pot={name:'药炉',x:355,y:660}
const sap={name:'老竹脂',x:1380,y:678},plants={name:'药草',x:340,y:682}
const lamps=[295,660,1360].map((x,i)=>({x,y:680,name:['西灯座','中灯座','东灯座'][i]}))
const tablet={x:1010,y:628,name:'偏殿烛牌'},out={x:832,y:757,name:'回镇'}
const rooms={herbs:['青竹药铺',pot,clinic,out],grove:['竹林深处',plants,sap,out],shrine:['旧山祠',...lamps,tablet,out]}
const lamp=()=>META.qzLamp||{n:0,mask:0}
const tips=['找乌长灯借铜尺','敲听三处灯座','去竹林采老竹脂','回旧山祠补东灯','点亮偏殿烛牌','挑战榆铭灯守','烛牌续火 · 已完成']
function advance(n,mask=lamp().mask){
 META.qzLamp={n,mask};following=false;trail=n<6;save(q);draw()
}
function outside(){
 ++visit;stop()
 p.x=place==='herbs'?1370:place==='grove'?696:463;p.y=584
 place='';$('area').textContent='青竹镇';draw()
}
async function travel(k){
 const ticket=++visit;stop()
 if(!scenes[k]){
  dialog('山路','正在前往'+rooms[k][0]+'…',['取消',()=>visit++])
  try{scenes[k]=await asset(k)}
  catch{if(host.isConnected&&ticket===visit)dialog('山路','场景未载入，请检查网络或离线资源。',['重试',()=>travel(k)],['留下']);return}
  if(ticket!==visit||!host.isConnected||$('modal').hidden)return
  closeBox()
 }
 place=k;stop();p.x=816;p.y=700;$('area').textContent=rooms[k][0];draw()
}
function lampGoal(){
 const {n,mask}=lamp()
 if(inside)return leave
 if(academy)return back
 if(place==='shrine')return n===1?lamps.find((a,i)=>!(mask&(1<<i)))||tablet:n===3?lamps[2]:n>=4?tablet:out
 if(place==='grove'&&n===2)return sap
 if(place)return out
 return n===2?gate:old
}
function lampJournal(){
 const {n,mask}=lamp()
 dialog('烛牌续火',tips[n]+(n===1?' · '+lamps.filter((a,i)=>mask&(1<<i)).length+'/3':'')+'\n乌长灯好感 '+contact('wu_changdeng')+'\n'+(n===6?'灯芯剪与榆铭旧灯罩已领取。':'首次胜利可得灵石 80、灯芯剪与榆铭旧灯罩。失败可重试，退出或刷新从入场前继续。'),[n===6?'重访旧山祠':'追踪灯守',()=>{following=false;trail=true;guide()}],['追踪主线',mainGuide],['返回'])
}
function mainGuide(){following=trail=false;guide()}
function localGoal(){
 if(trail)return tips[lamp().n]+(lamp().n===1?' '+lamps.filter((a,i)=>lamp().mask&(1<<i)).length+'/3':'')
 if(following)return instructions[pages().step]
 return '回镇 · 追踪主线'
}
function townGuide(){
 dialog('青竹镇 · 行路', '选一处前往，点左下角提示可继续寻路。',[ '药铺 · 温借芜',()=>travel('herbs')],['竹林深处 · 采药',()=>travel('grove')],['旧山祠 · 偏殿',()=>travel('shrine')],['回到街上'])
}
function keeper(){
 if(!lamp().n)return dialog('乌长灯 · 烛牌续火','「三盏灯只亮两盏。拿这把铜尺试试，哪座里头空了，哪座就得补。」',['借尺入祠',()=>{advance(1);travel('shrine')}],['改日再来'])
 travel('shrine')
}
function explore(a){
 if(a===out)return outside()
 if(a===clinic){
  if(pages().step===2)return paper(true)
  return dialog('温借芜','「竹林里的药草，摘叶留根。带两份来，我这炉子正空着。」',['查看药炉',()=>explore(pot)],['告辞'])
 }
 if(a===pot){
  const stock=journey().stock
  return dialog('药炉','两份灵草可换一枚回春丹。\n现有灵草 '+(stock.herb||0),...(stock.herb>=2?[['炼制一枚',()=>{if(stock.herb>=2){stock.herb-=2;grantSupply('potion');save(q);dialog('丹成','回春丹已收入行囊。',['收好'])}}]]:[]),['离开'])
 }
 if(a===plants)return dialog('留根坡',st.picked?'新芽刚冒头，留到来年吧。':'只采上端的嫩叶，地下的根便能活。',...(!st.picked?[['采灵草 ×2 · 本世一次',()=>{if(st.picked)return;grantSupply('herb',2);save(q,{picked:true});dialog('采得灵草','可以交给药铺的药炉炼丹。',['前往药铺',()=>travel('herbs')],['继续游历'])}]]:[]),['不采'])
 const {n,mask}=lamp()
 if(a===sap)return dialog('老竹脂',n===2?'竹节上结着一小块琥珀色的脂。':'树脂清亮，能封住石缝。',...(n===2?[['收取竹脂',()=>{advance(3);travel('shrine')}]]:[]),['离开'])
 if(!n)return dialog('旧山祠','石灯底座上有铜尺敲过的痕迹。',['找乌长灯',()=>{outside();target=old}],['离开'])
 const i=lamps.indexOf(a)
 if(i>=0){
  if(n===1){
   const next=mask|(1<<i)
   advance(next===7?2:1,next)
   try{audioInit();if(SFX.ctx&&META.sfx&&!META.muted)noise(i===2?.08:.32,.15,'lowpass',i===2?600:2700,300,SFX.ctx.currentTime)}catch{}
   return dialog(a.name,(i===2?'短促空响。灯脚有一道裂缝。':'余响悠长，石座完好。')+(next===7?'\n用老竹脂就能补东灯。':''),next===7?['前往竹林',()=>travel('grove')]:['继续查验',guide],['留下'])
  }
  if(i===2&&n===3)return dialog('东灯座','裂纹从灯脚一直延到烛牌下。',['压入竹脂',()=>advance(4)],['稍后再补'])
  return dialog(a.name,n>=4?'灯火照亮了偏殿。':tips[n],['离开'])
 }
 if(n===4)return dialog('偏殿烛牌','火星顺着灯槽游到掌心。点亮后还可以暂离。',['点亮烛牌',()=>{advance(5);explore(tablet)}],['稍后'])
 if(n===5)return dialog('榆铭灯守','偏殿传来铁链声。避开灯圈、双灯回扫与直线冲击。\n失败或撤退恢复入场状态，不消耗主线路径。',['进入偏殿挑战',()=>{if(lamp().n===5){exit();startWarden()}}],['先做准备'])
 dialog('偏殿烛牌',n===6?'灯芯还暖着，旧锁链已沉入香灰。':tips[n],['离开'])
}
