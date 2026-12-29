// Chapter towns run only from the route map. All saves use the game's checkpoint.
;(()=>{
const places=['青竹镇','孤烟驿','百鬼市']
const prizes={wickShears:'灯芯剪',lanternCover:'榆铭旧灯罩',yuScore:'于氏谱抄本',warmTea:'暖茶',rubbing:'手印拓片',cups:'泉脉双陶杯',sand:'流沙佩',lamp:'忘川灯'}
for(const [k,name] of Object.entries(prizes))SUPPLIES[k]={name,type:'行旅纪念',icon:name[0],desc:'本世城镇委托所得，留作纪念。'}
const beforeDrawTown=draw
draw=function(...args){if(state!=='town')return beforeDrawTown(...args)}
const mapBeforeTown=showMap
showMap=function(...args){
 const ret=mapBeforeTown(...args)
 const el=overlay.querySelector('.world-top')
 if(!el||state!=='map')return ret
 const bar=document.createElement('div')
 bar.className='actions town-links'
 for(let r=RUN.ch;r>=0;r--){
  const b=document.createElement('button'),st=journey().towns?.[r]
  b.textContent=(r===RUN.ch?'进镇 · ':'回访 · ')+places[r]+(st?.ready?' · 可交差':st?.done?' ✓':'')
  const art=['town','outpost','market'][r]
  b.style.cssText='flex:1 1 100px;min-height:50px;color:#fff3ca;border:1px solid #b19452;border-radius:9px;font:600 15px serif;text-shadow:0 2px 4px #000;background:linear-gradient(90deg,#051b21ef,#0b1b2480),url(assets/hd/'+art+'.webp) center 54%/cover;cursor:pointer'
  b.dataset.town=r;b.onclick=()=>enter(r);bar.append(b)
 }
 el.after(bar);return ret
}
const beforeComplete=completeNode
completeNode=function(id){
 const n=nodeById(id),r=RUN.ch
 if(n&&!RUN.path.includes(id)&&!STAGE?.failed&&!(STAGE&&RW?.fail)&&['combat','elite','boss'].includes(n.type)){
  const st=journey().towns?.[r]
  if(st&&!st.done){
   if(!r&&st.stage===2){st.stage=4;st.ready=true;record('雷雨借檐 · 取得旧竹梁')}
   if(r&&st['quest'+r]===1){st['quest'+r]=2;st.ready=true;record(places[r]+' · '+(r===1?'取得驼铃的铃舌':'取得灯芯'))}
  }
 }
 return beforeComplete(id)
}
function enter(r){
 if(state!=='map'||!P||!RUN||r>RUN.ch||STAGE)return
 state='town';overlay.hidden=true;joy=null
 const j=journey();j.towns||={}
 const st=j.towns[r]||={stage:0}
 const host=document.createElement('div')
 host.id='hd-town';host.style.cssText='position:fixed;inset:0;z-index:2147483600;background:#071420'
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML="<style>\n*{box-sizing:border-box;touch-action:none;user-select:none}\n:host{margin:0;background:#071420;color:#ffecc3;font:16px/1.6 \"STKaiti\",\"KaiTi\",serif;overflow:hidden}\ncanvas{inset:0;position:fixed;width:100%;height:100%}\nheader,footer{position:fixed;left:0;right:0;padding:clamp(14px,3vw,40px);display:flex;align-items:center;justify-content:space-between;pointer-events:none}\nheader{top:0;padding-top:max(20px,env(safe-area-inset-top));background:linear-gradient(#04111cde,transparent)}\nfooter{bottom:0;padding-bottom:max(20px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#030f1ad9);gap:12px}\nbutton,article{background:#0a1d27f5;color:#ffe8b4;border:1px solid #bda16b;border-radius:6px;box-shadow:inset 0 0 0 3px #0d2329,inset 0 0 0 4px #baa57842,0 6px 18px #0005}\nbutton{font:inherit;padding:10px 16px;cursor:pointer;pointer-events:auto;min-height:46px;white-space:nowrap}\nbutton:hover,button:active,#act{background:#f5d79e;color:#1a211c}\nh1{font-size:clamp(23px,3vw,34px);font-weight:500;letter-spacing:.18em;margin:0}\nsmall{font:13px sans-serif;color:#b7d4d5;letter-spacing:.13em}\n#goal{pointer-events:auto;cursor:pointer;padding:10px 14px;background:#051a24df;border-left:3px solid #efcb87;border-radius:4px;color:#fbf7e6;text-shadow:1px 1px 3px black}\n#modal{position:fixed;inset:0;background:#020a1244;display:grid;align-items:end;justify-items:center;padding:3vh 12px}\narticle{width:min(560px,100%);padding:20px;max-height:92dvh;overflow:auto;touch-action:pan-y}\narticle *{touch-action:pan-y}\nb{font-size:21px;letter-spacing:.15em}\np{color:#f6f5e8;margin:8px 0 14px}\narticle button:first-of-type{background:#f8d894;color:#182428}article button{display:block;width:100%;margin-top:6px;white-space:normal}\n[hidden]{display:none!important}\n@media(max-height:500px){article{padding:12px}article button{padding:6px;min-height:38px}header,footer{padding:8px 16px}p{margin:3px 0}}\n@media(max-width:520px){button{padding:8px 12px}#goal{font-size:14px}}header{background:linear-gradient(110deg,#03142099,transparent 38%)}h1,small{text-shadow:1px 2px 4px black}@media(max-width:420px){header button{padding:7px 9px;font-size:14px}h1{font-size:20px}small{letter-spacing:0}} button{min-height:42px;padding:8px 13px}header{gap:6px}#goal{font-size:15px}button:disabled{opacity:.55}</style>\n<canvas></canvas><header><div><small id=\"sub\">山海行旅</small><h1 id=\"area\"></h1></div><div><button id=\"menu\">手札</button> <button id=\"return\">回地图</button></div></header>\n<footer><div id=\"goal\">行至镇口…</div><button id=\"act\" hidden></button></footer><div id=\"modal\" hidden><article></article></div>"
 const abort=new AbortController()
 function listen(event,fn){window.addEventListener(event,fn,{capture:true,signal:abort.signal})}
 function exit(){
  if(!host.isConnected)return
  abort.abort();host.remove();captureMap();showMap()
 }
 const job=Math.max(0,'jian fa ti hun yue array fu yushou kuilei du'.split(' ').indexOf(P.cls))
 function settle(stage,extra){
  if(extra.route&&!st.route){
   j.karma||={flags:{},xin:{ren:0,zhi:0,qi:0},arcDone:{}}
   const key={'契':'qi','仁':'ren','执':'zhi'}[extra.route]
   j.karma.xin[key]=(j.karma.xin[key]||0)+1
   addContact('he_yinxi',1)
  }
  if(!r&&stage===7)st.ready=true
  if(!st.done&&(!r&&stage===8||r&&extra['quest'+r]===3)){
   st.done=true;st.ready=false
   if(!r){
    P.stones+=extra.stones;grantSupply('warmTea',2);addContact('he_yinxi',5)
    if(extra.item)grantSupply(st.sealed?'rubbing':'cups')
    record('雷雨借檐 · '+st.route+' · '+st.memory)
   }else{
    grantSupply(r===1?'sand':'lamp')
    record(places[r]+' · '+(r===1?'流沙佩':'忘川灯')+' · '+roads[r].outcomes[extra['choice'+r]])
   }
  }
  Object.assign(st,extra,{stage,academy});captureMap()
  return saveOK
 }
 function fight(){exit()}
 
 const $=id=>root.getElementById(id),cv=root.querySelector('canvas'),g=cv.getContext('2d'),panel=root.querySelector('article')
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 let stored=saveOK,q=st.stage||0,academy=!r&&!!st.academy,region=r
const p={x:academy?780:925,y:598}, tea={x:1210,y:569,i:5,name:'何饮溪'},old={x:426,y:565,i:4,name:'乌长灯'},gate={x:688,y:509,name:'竹林'},bridge={x:1150,y:719,name:'旧书院'}
const book={x:425,y:585,i:9,name:'余补页'},hall={x:935,y:564,i:10,name:'闻素笺'},inn={x:1460,y:574,i:11,name:'客栈'},back={x:838,y:709,name:'茶摊'}
/*QIN_ROOM*/
/*VALLEY*/
function save(stage,extra={}){q=stage;stored=settle(stage,extra)}
function cross(){
 academy=!academy;stop();p.x=academy?782:946;p.y=597
 $('area').textContent=academy?'旧书院':'青竹镇';save(q);draw()
}
$('area').textContent=academy?'旧书院':'青竹镇'
let W,H,z,X,Y,t=0,walk=0,face=1,target,stick,keys={},battle=false,mobs=[],shots=[],cd=0,hit=0,slash=0,hp,dash=0,burst=0,dx=1,dy=0,loaded=false
function resize(){
 W=innerWidth;H=innerHeight
 let d=Math.min(devicePixelRatio,2,Math.sqrt(2200000/W/H))
 cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)
}
listen('resize',resize);resize()
$('return').onclick=exit
$('menu').disabled=true
function stop(){keys={};stick=target=null}
function closeBox(){$('modal').hidden=true;stop()}
function dialog(title,body,...choices){
 stop();$('modal').hidden=false;panel.replaceChildren()
 const heading=document.createElement('b'),copy=document.createElement('p')
 const speaker=spots().find(a=>a.i&&title.startsWith(a.name))
 if(speaker){
  const i=speaker.i,atlas=i===6||i===7?guest:i<9?actors:i<12?locals:units
  const col=i===6?1:i===7?3:i<9?i-4:i<12?i-9:i<14?i-12:i-14
  if(atlas?.naturalWidth){
   const face=document.createElement('canvas');face.width=face.height=160
   face.style.cssText='position:static;float:left;width:clamp(66px,22vw,108px);height:auto;margin:0 12px 6px 0;image-rendering:pixelated;background:#153540;border:1px solid #bd9d66;border-radius:7px'
   const side=atlas===guest?132:160;face.getContext("2d").drawImage(atlas,side*col,0,side,side,0,0,160,160)
   panel.append(face);copy.style.minHeight='clamp(50px,16vw,86px)'
  }
 }
 heading.textContent=title;copy.style.whiteSpace='pre-line';copy.textContent=body.replace(/<br>/g,'\n').replace(/<\/?small>/g,'');panel.append(heading,copy)
 for(let [label,fn] of choices){
 let btn=document.createElement('button');btn.textContent=label
 btn.onclick=()=>{closeBox();if(fn)fn()};panel.append(btn)
 }
 panel.scrollTop=0
}
const names=['青竹林','古战场','幽冥鬼域'],towns=['青竹镇','孤烟驿','百鬼市'],fields=['月下竹林','残阳关','引魂桥']
const roads=[null,{
 title:'风里的驼铃',people:['阿绫','裴老将'],task:['向阿绫打听驼铃','历练取铃舌 · 回地图','把铃舌交给裴老将','回访阿绫'],
 start:'「商队走散那晚，我爹的铃断了。风沙里只要响三声，他就知道该往哪儿走。」',
 other:'「那铜蝎听声辨人。脚下亮出长条，立刻往两侧闪。」',
 end:'裴老将将铜舌装回驼铃。「三声是归队的号。天快黑了，谁来摇？」',
 choices:['交给阿绫，等商队归来','挂上关门，为所有人指路'],outcomes:['驼铃响了三声，沙丘后传来第四声。阿绫一下跑出了驿门。','自那天起，迷路的客商管这道关叫听风关。'],gift:'流沙佩',hint:'侧移躲开冲锋'
},{
 title:'无名渡客',people:['灯绡','摆渡人'],task:['向灯绡借一盏灯','历练取灯芯 · 回地图','交还摆渡人的灯芯','回访灯绡'],
 start:'「这盏灯在桥头等了百年。昨夜鬼面衔走了它的芯，我才看见灯底刻着你的名字。」',
 other:'「紫环只伤圈上的人。进到空心处，或越过外沿，都能避开。」',
 end:'「这灯是前世的你寄给自己的。」摆渡人拨亮灯芯。「读完这封信，灯要送去哪里？」',
 choices:['放入忘川，让往事随水远去','留在桥头，照亮下一个渡客'],outcomes:['河灯转过桥洞，远处响起一声道别。','灯芯分出一点青火。此后，过桥的影子都有了归路。'],gift:'忘川灯',hint:'躲开紫环，中心安全'
}]
for(let r of [1,2]){
 let a=roads[r];a.spots=[{name:a.people[0],i:12+(r-1)*4,x:535,y:620},{name:a.people[1],i:13+(r-1)*4,x:1160,y:617},{name:fields[r],x:842,y:666}]
}
const progress=(r=region)=>st['quest'+r]||0
function progressTo(k,extra={}){save(q,{['quest'+region]:k,...extra})}
function hasFight(){
 const pending=openNodes().slice(),seen=new Set()
 while(pending.length){
  const n=pending.pop()
  if(!n||seen.has(n.id))continue
  if(n.type==='combat'||n.type==='elite')return true
  seen.add(n.id);pending.push(...(n.next||[]).map(nodeById))
 }
 return false
}
function roadTalk(a){
 const r=roads[region],k=progress()
 if(a===r.spots[2]&&k===1&&(region<RUN.ch||!hasFight()))return dialog('驿路来信','商队捎回了遗失的物件，请交给'+r.people[1]+'。',['收下',()=>progressTo(2,{ready:true})])
 if(a===r.spots[2])return dialog(fields[region],'返回地图，完成一次本章历练、精英战或首领战，再进镇交差。',['返回地图',fight],['稍后再来'])
 if(a===r.spots[0]&&!k)return dialog(a.name+' · '+r.title,r.start,['应下委托',()=>progressTo(1)],['稍后再来'])
 if(a===r.spots[1]&&k===2)return dialog(a.name,r.end,...r.choices.map((txt,j)=>[txt,()=>{progressTo(3,{['choice'+region]:j});dialog(r.title,r.outcomes[j]+'<br>收下信物 · '+r.gift,['收入手札'])}]))
 dialog(a.name,k===3?r.outcomes[st['choice'+region]]:a===r.spots[1]?r.other:r.start,[k===3?'再会':r.task[k],k===3?null:guide],['告辞'])
}
function roadJournal(){
 let r=roads[region],k=progress()
 dialog(r.title,r.task[k]+'<br>'+ (k===3?r.outcomes[st['choice'+region]]+'<br>信物 · '+r.gift:r.other)+'<br><small>'+(stored?'随本世进度自动保存':'浏览器存档不可用')+'</small>',['追踪',guide],['返回'])
}
const quests=['找何饮溪避雨','请余补页修账','找乌长灯或入林取梁','到客栈等第二场雨','请闻素笺主持补梁','回茶摊核对雨痕','请闻素笺改棚','回茶摊交差','雷雨借檐 · 已完成','决定手印去留','檐下的空碗']
function focusSpot(){
 if(trail)return lampGoal()
 if(place)return following&&pages().step===2&&place==='herbs'?clinic:out
 if(inside||following)return following?sideGoal():leave
 if(region)return roads[region].spots[[0,2,1,0][progress()]]
 return academy?({1:book,9:book,3:inn,4:hall,6:hall}[q]||back):[1,3,4,6,9].includes(q)?bridge:q===2?old:tea
}
function guide(){if(!battle&&loaded){stop();target=focusSpot()}}
$('goal').onclick=guide
function bag(){
 return q===8?'灵石 '+st.stones+'　暖茶 ×2　何饮溪好感 +6'+(st.item?'　'+st.item:''):st.route?st.route+' +1　何饮溪好感 +1'+(q===4?'　旧竹梁':st.route==='执'?'　观察纸':''):'尚未领取物品'
}
function journal(){
 if(region)return roadJournal()
 if(place)return dialog(rooms[place][0],localGoal(),['支线 · 烛牌续火',lampJournal],['支线 · 两页难干的谱',pagesJournal],['回镇',outside],['继续游历'])
 dialog('雷雨借檐　·　'+(st.route||'初遇'),quests[q]+'<br>'+ (st.memory||'点下方任务追踪，或点名字走近交谈。按住拖动可用摇杆。WASD 移动，E 互动，空格踏风。')+'<br><br>行囊　'+bag()+'<br>何饮溪好感　'+contact('he_yinxi')+'<br><small>'+(stored?'随本世进度自动保存':'浏览器无法保存，请勿关闭页面')+'</small>',[q===8?'回访何饮溪':'追踪下一步',mainGuide],['支线 · 烛牌续火',lampJournal],...(!academy?[['药铺 · 竹林 · 旧山祠',townGuide]]:[]),['支线 · 两页难干的谱',pagesJournal],['继续游历'])
}
$('menu').onclick=journal
function choose(){
 dialog('何饮溪　·　雷雨借檐','雷符灭了。水滴落在空凳上，账页也开始洇墨。檐外的散修抱着行囊，迟迟没有进来。',['仁　让座护账 · 送湿账册去修补',()=>save(1,{route:'仁'})],['契　合力修檐 · 须还书院一段竹梁',()=>save(2,{route:'契'})],['执　勘记漏点 · 等第二场雨再复核',()=>save(3,{route:'执'})],['再想一想'])
}
function finish(){
 if(q!==7)return
 save(8,{stones:st.route==='执'?100:60,item:st.sealed?'手印拓片':st.route==='契'?'泉脉双陶杯':''})
 dialog('雷雨借檐　·　'+st.route,st.memory+'<br>「下次再来，给你留靠里的位子。」<br><br>'+bag(),['收入手札'])
}
function interact(a,mainOnly=false){
 if(region)return roadTalk(a)
 if(place)return explore(a)
 if(inside)return roomTalk(a)
 if(a===old&&trail)return keeper()
 if(a===door)return openRoom()
 if(a===wen)return pages().step===2?paper(true):dialog('温借芜','「两份灵草，能炼一枚回春丹。」',['进药铺',()=>travel('herbs')],['告辞'])
 if(a===tea&&pages().step===2&&following)return paper(false)
 if(a===tea&&pages().step===2&&!mainOnly)return dialog('何饮溪','「是来拿纸的，还是来避雨的？」',['取吸水竹纸',()=>paper(false)],['雷雨借檐',()=>interact(tea,true)],['离开'])
 if(a===bridge||a===back)return cross()
 if(a===tea){
 if(!q)return dialog('何饮溪　·　檐下','「不喝也可以。空碗也是位置。」<br>她没有替你倒茶，只把铁壶往炭火上挪了挪。',['把空碗挪开一点',()=>{save(10);choose()}],['先去转转'])
 if(q===10)return choose()
 if(q===5)return dialog('第二场雨','两道水线恰好落在炭痕上，第三道却偏了半掌。何饮溪把一张干纸垫到你的手肘下。',['标出偏移，去书祠',()=>save(6)])
 if(q===7)return dialog('何饮溪',st.memory,['交还物件，喝一杯茶',finish],['稍后再来'])
 return dialog('何饮溪',q===8?'「坐吧。今天这张凳子是干的。」<br>'+st.memory:'「别淋坏了。'+quests[q]+'，再回来喝茶。」',['告辞'])
 }
 if(a===book){
 if(q===1)return dialog('余补页　·　修书铺','「湿页要一张张揭。咦，这枚手印，是有人替你托住了账底吧？」',['摊开账册',()=>{save(9);interact(book)}])
 if(q===9)return dialog('余补页','「纸能补，印子洗不掉。要让后来人也看见吗？」',['公开陈列 · 手印留在账上',()=>save(7,{sealed:false,memory:'账页摊在书院窗前。人人都看得见，那晚有人托住了湿透的账册。'})],['封存 · 回茶摊领取拓片',()=>save(7,{sealed:true,memory:'余补页用素纸封住了手印，只拓了一张，托何饮溪转交给你。'})])
 return dialog('余补页',st.route==='仁'&&q>=7?st.memory:'「纸起了皱别急着压，得先等它自己把水吐干净。」',['告辞'])
 }
 if(a===inn)return dialog('客栈掌柜',q===3?'「楼上有间空房。等瓦响了，我来敲门。」':'「从门前的桥过去就是茶摊。茶凉了，喊一声便能续。」',q===3?['歇到第二场雨',()=>save(5)]:['多谢'])
 if(a===hall){
 if(q===4)return dialog('闻素笺　·　还梁','竹梁架好了。和雨者把铁锤放在你面前，掌心还沾着湿泥。',['请和雨者落钉',()=>save(7,{memory:'和雨者把最后一根钉敲歪了半分。何饮溪说，循着那点歪就能认出自家修的梁。'})],['交给书祠收尾',()=>save(7,{memory:'书祠按旧例嵌好平头钉。新旧两段竹梁，再看不出接缝。'})])
 if(q===6)return dialog('闻素笺　·　书祠','「差了半掌。把凳子往里收，或让雨棚往外多走半掌，你看呢？」',['把座位挪进来',()=>save(7,{memory:'长凳挪进半掌。雨还落在原处，人却坐得更近了。'})],['把棚沿加宽半掌',()=>save(7,{memory:'新棚宽了半掌。最后一滴雨绕过凳角，落在石板上。'})])
 return dialog('闻素笺',st.memory||'「书祠记的不全是大事。哪户借了哪根梁，也要有人记得。」',['告辞'])
 }
 if(a===old)return dialog('乌长灯',q===2?'「帮我把旧灯架卸下来，横梁就归你。也可以去竹林取材。」':'「亮不亮容易哄人，能不能续才算数。」',...(q===2?[['帮工取梁',()=>save(4)]]:[]),['烛牌续火 · 旧山祠',keeper],['往竹林去',fight],['告辞'])
 dialog('竹林 · 伏妖','返回地图，完成本章历练或精英战即可取梁。也可向乌长灯帮工。',['进入竹林深处',()=>travel('grove')],['回地图',fight],['稍后再去'])
}
function near(){return spots().filter(a=>dist(p,a)<136).sort((a,b)=>dist(p,a)-dist(p,b))[0]}
function act(){if(battle){if(dash<=0){dash=1.6;burst=.16}}else if(near())interact(near())}
$('act').onclick=act
listen('keydown',e=>{
 if(['ControlLeft','ControlRight','MetaLeft','MetaRight'].includes(e.code)||e.ctrlKey||e.metaKey)return
 e.stopImmediatePropagation()
 if(!loaded||e.repeat)return
 if(e.code==='Escape')return $('modal').hidden?journal():closeBox()
 if(!$('modal').hidden)return
 if(['Space','KeyE'].includes(e.code)){e.preventDefault();act();return}
 keys[e.code]=1;target=null
})
listen('keyup',e=>{delete keys[e.code]})
listen('blur',e=>{if(e.target===window)stop()})
function view(){
 z=battle?Math.min(W/460,H/466,2.2):Math.max(W/1671,H/941,Math.min(.69,W/590))
 X=battle?W/2:clamp(W/2-p.x*z,W-1671*z,0)
 Y=battle?H*(region===1?.741:.695):clamp(H*.61-p.y*z,H-941*z,0)
}
let shown=[];const spots=()=>place?rooms[place].slice(1):region?roads[region].spots:inside?[teacher,rack,desk,leave]:academy?[book,door,hall,inn,back]:[tea,old,bridge,gate,wen]
function label(a){
 const real=X+a.x*z,x=clamp(real,60,W-60)
 const rise=a.i?154:place&&a!==out?116:42
 return [x,Y+(a.y-rise)*z-(real!==x&&a!==out&&place?43:0)]
}
cv.onpointerdown=e=>{
 if(!loaded||stick)return
 target=null;cv.setPointerCapture(e.pointerId)
 stick={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0}
}
cv.onpointermove=e=>{if(stick?.id===e.pointerId){stick.u=e.clientX-stick.x;stick.v=e.clientY-stick.y}}
cv.onpointercancel=()=>stick=null
cv.onpointerup=e=>{
 if(stick?.id!==e.pointerId)return
 let {u,v}=stick;stick=null;if(Math.hypot(u,v)>7)return
 let x=(e.clientX-X)/z,y=(e.clientY-Y)/z
 let a=shown.find(o=>{let [l,m]=label(o);return Math.abs(l-e.clientX)<54&&Math.abs(m-e.clientY)<23})||shown.find(o=>{return dist(o,{x,y:y+55})<80})
 target=a||{x:clamp(x,300,1460),y:place?clamp(y,633,766):inside?clamp(y,631,742):region?clamp(y,610,690):clamp(y,548,596)}
}
function update(dt){
 let u=+(!!(keys.KeyD||keys.ArrowRight))-(!!(keys.KeyA||keys.ArrowLeft)),v=+(!!(keys.KeyS||keys.ArrowDown))-(!!(keys.KeyW||keys.ArrowUp))
 if(stick&&Math.hypot(stick.u,stick.v)>6){u=stick.u;v=stick.v}
 if(target){
 if(dist(target,p)<(target.name?108:10)){let a=target;target=null;if(a.name){interact(a);return}}
 else{
 let a=target
 if(!place&&!battle&&!region&&!academy&&p.y>606&&a.y<608)a={x:895,y:585}
 else if(a===bridge&&p.y<=607&&(p.x<863||p.x>1000))a={x:920,y:592}
 u=a.x-p.x;v=a.y-p.y
 }}
 let len=Math.hypot(u,v)
 if(len&&burst<=0){dx=u/len;dy=v/len;if(Math.abs(dx)>.05)face=Math.sign(dx)}
 walk=len||burst>0?walk+dt:0
 if(walk){let step=dt*(burst>0?765:battle?194:262);p.x+=dx*step;p.y+=dy*step}
 if(!battle){
 p.x=clamp(p.x,300,1460)
 if(place){p.y=clamp(p.y,633,766);return}
 if(inside){p.y=clamp(p.y,623,746);return}
 if(region){p.y=clamp(p.y,610,690);return}
 if(academy){p.x=clamp(p.x,250,1510);p.y=clamp(p.y,553,Math.abs(p.x-838)<95?720:637);return}
 if(p.y>606&&p.x>786&&p.x<1240){
 p.y=Math.min(729,p.y)
 let mid=890+(p.y-606)*2
 p.x=clamp(p.x,mid-99,mid+99)
 }else p.y=clamp(p.y,p.x>593&&p.x<789?450:546,606)
 return
 }
}
function ellipse(x,y,r,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fill()}
function sprite(a){
 const i=a===p?0:a.i
 let running=a===p&&walk>0
 let tile=a===p?(running?run:hero):i<9?actors:i<12?locals:units
 let col=a===p?job%5:i<9?i-4:i<12?i-9:i<14?i-12:i-14
 let size=a===p?132:160,row=running?Math.floor(walk*9)%2:0,h=(a===p?140:130)+2*Math.sin(t*3+a.x*.01)
 if(i===6||i===7){tile=guest;size=132;col=i===6?1:3}
 g.save();g.translate(a.x,a.y)
 ellipse(0,0,h*.38,h*.076,'#0008')
 if(a===p)g.scale(face,1)
 function person(){g.drawImage(tile,col*size,row*size,size,size,-h/2,-h,h,h)}
 if(region!==1){g.save();g.globalAlpha=.13;g.scale(1,-.23);person();g.restore()}
 person();g.restore()
}
const goal=$('goal'),btn=$('act')
function ui(el,s){if(el.textContent!==s)el.textContent=s}
function draw(){
 view()
 g.imageSmoothingEnabled=true
 g.drawImage(place?scenes[place]:region?street:academy?inside?room:school:village,X,Y,1671*z,941*z)
 g.save();g.translate(X,Y);g.scale(z,z)
 if(!battle){
 if(!place&&!region&&!academy)for(let x of [1123,1423]){ellipse(x,344,58,62,'#ffb03510');ellipse(x,344,38,42,'#ffc44227')}
 for(let i=0;i<48;i++){
 let x=835+Math.sin(i*279)*710+Math.sin(t+i)*23,y=521+Math.sin(i*47)*283+Math.cos(t+i)*15
 g.globalAlpha=.48+.45*Math.sin(t*2+i)
 ellipse(x,y,5,5,'#ffee6150');ellipse(x,y,2,2,'#fff599')
 }
 g.globalAlpha=1
 }
 g.imageSmoothingEnabled=false
 ;(battle?[...mobs,p]:place?(place==='herbs'?[clinic,p]:[p]):region?[...spots().slice(0,2),p]:inside?[teacher,p]:academy?[book,hall,inn,p]:[old,tea,wen,p]).sort((a,b)=>a.y-b.y).forEach(sprite)
 g.restore()
 if(region){
 g.fillStyle=region===1?'#ffdd94a1':'#8efff0bd'
 for(let j=0;j<40;j++){
 let x=(j*139+t*(region===1?130:13))%W,y=(j*71+H-(t*(region===1?8:38))%H)%H
 g.fillRect(x,y,region===1?5:2,2)
 }
 }else if(!place&&!battle&&!inside&&q!==8){
 g.strokeStyle='#b0ddff55';g.lineWidth=1;g.beginPath()
 for(let i=0;i<68;i++){let y=(i*149+t*470)%(H+25),x=(i*237+W-y*.21)%W;g.moveTo(x,y);g.lineTo(x-3,y+14)}g.stroke()
 }
 shown=[];let focus=focusSpot()
 if(!battle)for(let a of spots()){
 let [x,y]=label(a),real=X+a.x*z
 if(real!==x&&a!==focus&&a!==gate&&a!==leave&&a!==out&&!(place&&(a===pot||a===clinic||a===plants||a===sap)))continue
 if(real!==x&&a===gate&&focus===old&&X+old.x*z<60)continue
 if(a===bridge&&a!==focus&&H<510)continue
 shown.push(a);let s=(real<x?'‹ ':'')+(a===focus&&(region?progress()!==3:trail||following||q!==8)?'◆ ':'')+a.name+(real>x?' ›':'')
 g.font='bold 14px serif';g.textAlign='center'
 let w=g.measureText(s).width+18
 g.fillStyle='#061827ed';g.beginPath();g.roundRect(x-w/2,y-15,w,30,5);g.fill();g.strokeStyle=a===focus?'#ffdb85':'#ccbb8755';g.stroke();g.fillStyle=a===focus?'#ffdb85':'#f9edcf';g.fillText(s,x,y+5)
 }
 if(stick){
 let {x,y,u,v}=stick,r=Math.max(1,Math.hypot(u,v)/36)
 ellipse(x,y,48,48,'#07232975');g.strokeStyle='#ffdf98';g.stroke();ellipse(x+u/r,y+v/r,18,18,'#ffdf98cd')
 }
 ui($('sub'),(stored?'':'未保存 · ')+CLASSES[P.cls].name+' / '+(place?'探访':region===1?'风沙':region===2?'幽灯':inside?'琴室':'雨夜'))
 ui(goal,trail||place?'◆ '+localGoal()+' ›':following?'◆ '+instructions[pages().step]+' ›':inside?'回到书院 · 追踪主线 ›':region?'◆ '+roads[region].task[progress()]+' ›':(q===8?quests[q]:'◆ '+quests[q]+'　›'))
 btn.hidden=!near();ui(btn,near()?.name||'')
}
let last=0
function frame(now){
 if(!host.isConnected)return
 let dt=Math.min(.04,(now-last)/1000);last=now
 if($('modal').hidden){t+=dt;update(dt);draw()}
 requestAnimationFrame(frame)
}

let guest,hero,run,actors,locals,units,street,village,school
const suffix=job<5?'A':'B'
async function asset(name){const im=new Image();im.src='assets/hd/'+name+'.webp';await im.decode();return im}
async function prepare(){
 [hero,run]=await Promise.all(['hero','run'].map(n=>asset(n+suffix)))
 if(region)[street,units]=await Promise.all([asset(region===1?'outpost':'market'),asset('units')])
 else [village,school,actors,locals,guest]=await Promise.all(['town','academy','actors','locals','heroB'].map(asset))
 if(!host.isConnected)return
 p.x=region?(W<600?666:760):academy?780:925;p.y=region?642:598
 $('area').textContent=academy?'旧书院':towns[region]
 $('menu').disabled=false;loaded=true;requestAnimationFrame(frame)
}
prepare().catch(()=>{goal.textContent='场景未加载，请检查资源后重试。'})
}
})()




