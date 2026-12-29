const door={x:650,y:553,name:'琴室'},wen={x:1440,y:558,i:6,name:'温借芜'}
const teacher={x:825,y:633,i:7,name:'于弦生'},rack={x:410,y:631,name:'听音谱架'},desk={x:1260,y:634,name:'压谱案'},leave={x:827,y:744,name:'出琴室'}
const pages=()=>META.qzPages||{step:0}
let inside=false,room,following=false,loading=false
const instructions=['旧书院 · 访于弦生','琴室 · 听音辨湿页','茶摊取纸或找温借芜','琴室 · 压谱案修谱','琴室 · 交还谱页','两页难干的谱 · 已完成']
function step(n,more={}){
 META.qzPages={...pages(),...more,step:n}
 trail=false;following=n<5;save(q);draw()
}
async function openRoom(){
 if(loading)return
 loading=true;stop()
 try{
  if(!room){dialog('旧书院','琴室开门中…',['取消']);room=await asset('qin')
   if(!host.isConnected||$('modal').hidden||panel.querySelector('b')?.textContent!=='旧书院')return
   closeBox()
  }
  inside=true;p.x=715;p.y=684;$('area').textContent='听雨琴室';draw()
 }catch{if(host.isConnected)dialog('琴室','内景加载失败，请检查离线包中的 assets 文件夹。',['重试',openRoom],['返回'])}
 finally{loading=false}
}
function sideGoal(){
 const n=pages().step
 if(inside)return n===2?leave:n===1?rack:n===3?desk:teacher
 if(academy)return n===2?back:door
 return n===2?tea:bridge
}
function pagesJournal(){
 const n=pages().step
 dialog('两页难干的谱',instructions[n]+'\n'+(n===5?pages().ending+'\n于氏谱抄本 · 已收入手札':'檐水和茶汽浸湿了两页谱。去旧书院的琴室看看。\n可随时在手札中切回主线。')+'\n于弦生好感　'+contact('yu_xuansheng'),[n===5?'回访琴室':'追踪支线',()=>{trail=false;following=true;guide()}],['追踪主线',mainGuide],['继续游历'])
}
function paper(paid){
 if(pages().step!==2)return
 const price=paid?6:0
 dialog(paid?'温借芜 · 药铺':'何饮溪 · 茶摊',paid?'「这叠没熏过药，压谱正合用。」\n现有灵石 '+P.stones:'「拿去吧。记得垫在湿页下，别来回擦。」',
 ...(P.stones>=price?[[paid?'支付 6 灵石':'收下竹纸',()=>{if(pages().step===2&&P.stones>=price){P.stones-=price;step(3)}}]]:[['去茶摊免费取纸',()=>{following=true;guide()}]]),['稍后再取'])
}
function listenPages(){
 dialog('听音谱架','轻叩三页纸，找出受潮的两页。\n一　纸边发软，颤了一下就停了。\n二　纸面挺括，余声清亮。\n三　纸角微卷，响声短促。',['听一遍',()=>{
  try{audioInit();if(SFX.ctx&&META.sfx&&!META.muted)for(let i=0;i<3;i++)noise(i===1?.36:.09,.12,'lowpass',i===1?5200:900,350,SFX.ctx.currentTime+.55*i)}catch{}
  listenPages()
 }],...['一、二','一、三','二、三'].map((v,i)=>[v,()=>{
  if(i!==1)return dialog('于弦生','「再听听第二页。干纸响得久些。」',['再试一次',listenPages],['先离开'])
  step(2);dialog('于弦生','「一页是檐水，一页是茶汽。压平之前，得先吸干。」\n回茶摊免费取纸，或找温借芜买一叠。',['收好湿谱'])
 }]),['先离开'])
}
function roomTalk(a){
 const n=pages().step
 if(a===leave){inside=false;p.x=650;p.y=607;stop();$('area').textContent='旧书院';draw();return}
 if(a===teacher){
  if(n===0)return dialog('于弦生 · 两页难干的谱','他把谱架转向窗边。「你听，纸也有自己的声音。」',['接下委托',()=>step(1)],['先看看'])
  if(n===4)return dialog('于弦生',pages().ending,['交还谱页',()=>{
   if(pages().step!==4)return
   P.stones+=50;addContact('yu_xuansheng',8);grantSupply('yuScore');record('两页难干的谱 · '+pages().ending);step(5)
   dialog('委托完成','灵石 +50　于弦生好感 +8\n于氏谱抄本 ×1 · 首次领取',['收入手札'])
  }],['稍后再交'])
  return dialog('于弦生',pages().ending||instructions[n],['告辞'])
 }
 if(a===rack&&n===1)return listenPages()
 if(a===desk&&n===3)return dialog('压谱案','竹纸吸走了水痕。于弦生指着一处错音，等你落笔。',['留下错音，朱笔批注',()=>step(4,{ending:'谱架上留着一道朱批。「后来的人总得知道从哪儿改。」'})],['另抄正谱，封存原稿',()=>step(4,{ending:'案上换成了清抄本。原稿收进匣中，封签写着「待本人同意」。'})],['再想想'])
 dialog(a.name,pages().ending||instructions[n],['离开'])
}
