// Reuse original controls so the story flags, inventory and reward logic stay in their own modules.
;(()=>{
 const landscapes=['bamboo','desert','underworld'],settlements=['town','outpost','market']
 const speakers=[['yun','yan',null],['tang',null,'li'],['deng','su',null]]
 const chapters=[['academy','bamboo','town'],['outpost','desert','market'],['market','underworld','underworld']]
 const memories=['academy','market','bamboo','town','underworld','market','academy']
 function make(tag,cls,text){
  const el=document.createElement(tag);el.className=cls
  if(text)el.textContent=text
  return el
 }
 function design(p,kind){
  p.classList.add('hd-sheet','hs-page','hs-'+kind)
 }
 function banner(p,art,caption,face){
  const h=p.querySelector('h2')
  if(!h)return
  const header=make('header','hs-land'),copy=make('div','hs-heading')
  header.style.setProperty('--scene','url("assets/hd/'+art+'.webp")')
  const kicker=p.querySelector('.journey-kicker')||make('small','journey-kicker',caption)
  p.prepend(header);copy.append(kicker,h);header.append(copy)
  if(face){
   const img=p.querySelector('img.npc-portrait')||new Image()
   if(!img.getAttribute('src')){img.src=npcPortraits[face];img.alt=TRAVELERS[face].name;img.onerror=()=>img.hidden=true}
   img.className='npc-portrait hs-face';header.append(img)
  }
  return header
 }
 function tabs(parent,groups,names){
  const nav=make('nav','hd-tabs')
  const set=i=>groups.forEach((group,j)=>{
   group.hidden=i!==j;nav.children[j].setAttribute('aria-pressed',String(i===j))
  })
  names.forEach((n,i)=>{const b=make('button','',n);b.onclick=()=>set(i);nav.append(b)})
  nav.style.gridTemplateColumns='repeat('+names.length+',1fr)'
  groups[0].before(nav);set(0)
 }
 const show=showOverlay
 showOverlay=function(...args){
  const ret=show(...args),p=overlay.querySelector('.panel')
  if(!p)return ret
  if(state==='story'&&storyPending&&p.querySelector('[data-act=j-choice]')){
   const {ch,beat}=storyPending
   design(p,'story')
   const hero=speakers[ch]?.[beat]
   const header=banner(p,chapters[ch]?.[beat]||landscapes[ch]||'town','',hero)
   header.querySelector('.journey-kicker').textContent='第 '+(ch+1)+' 章 · '+route().name+'　'+(beat+1)+' / 3'
  }else if(state==='local-story'&&p.querySelector('[data-act=j-local]')){
   design(p,'story')
   const tale=LOCAL_TALES[route().kind]
   const face=Object.keys(TRAVELERS).find(k=>tale[1].includes(TRAVELERS[k].name))
   banner(p,landscapes[RUN.ch],'地方见闻',face)
  }else if(state==='dream'&&p.querySelector('.journey-kicker')){
   design(p,'dream')
   const n=Number(p.querySelector('.journey-kicker').textContent.match(/(\d+)\//)?.[1])
   banner(p,memories[n-1]||'academy','记忆碎片')
  }else if(state==='arc'&&p.querySelector('[data-act=j-npc]')){
   const who=p.querySelector('[data-act=j-npc]').dataset.k
   design(p,'arc');banner(p,settlements[TRAVELERS[who]?.ch]||'town','往事',who)
  }else if(state==='ending-choice'&&p.querySelector('[data-act=j-ending]')){
   design(p,'ending');banner(p,'underworld','第三章 · 最后的抉择')
  }else if((state==='encounter-choice'||state==='mev')&&MEV?.event&&p.querySelector('.event-art')){
   const e=MEV.event,paths=p.querySelector('.encounter-paths')
   design(p,'event')
   const art=p.querySelector('.event-art'),kicker=p.querySelector('.journey-kicker,.eyebrow')
   const h=make('h2','',e.title)
   art.replaceWith(h);kicker?.remove()
   const locale=['trade','riddle','choice','sequence'].includes(e.mode)?settlements[e.ch]:landscapes[e.ch]
   banner(p,locale,REGIONS[e.ch].name+' · '+(paths?'奇遇抉择':modeNames[e.mode]))
   if(paths){
    const resources=['herb','gear','ash']
    const icons={safe:'supply_potion',fight:'node_elite',leave:'supply_'+resources[e.ch]}
    for(const b of paths.querySelectorAll('button')){
     const k=b.dataset.k,desc=b.querySelector('small'),title=make('b','',b.firstChild.textContent)
     const copy=make('span','hs-copy')
     copy.append(title,desc);b.replaceChildren(copy)
     b.insertAdjacentHTML('afterbegin',iconMarkup(icons[k],title.textContent[0],'g'))
     if(k==='safe'&&b.disabled)title.textContent+=' · 灵石不足'
    }
    p.querySelector('header .hs-heading').append(make('span','hs-money','灵石 '+P.stones))
   }
  }
  return ret
 }
 const people=showPeople
 showPeople=function(...args){
  const r=people(...args),p=overlay.querySelector('.panel')
  if(!p?.querySelector('.journey-grid'))return r
  design(p,'people')
  const head=banner(p,settlements[RUN.ch],'山海行旅')
  head.append(p.querySelector('[data-act=map]'))
  for(const a of p.querySelectorAll('.journey-card')){
   const k=a.querySelector('[data-act=j-npc]').dataset.k
   a.querySelector('.journey-avatar').textContent=TRAVELERS[k].name
   const bar=make('meter','hs-meter');bar.min=0;bar.max=100;bar.value=contact(k);bar.setAttribute('aria-label','好感')
   a.querySelector('p').after(bar)
  }
  return r
 }
 const npc=showPerson
 showPerson=function(k){
  const ret=npc(k),p=overlay.querySelector('.portrait-dialog')
  if(!p||!TRAVELERS[k]||state!=='person')return ret
  design(p,'person')
  const head=banner(p,settlements[TRAVELERS[k].ch],'',k)
  const back=p.querySelector('[data-act=j-people]')
  back.textContent='返回故人列表';p.append(back)
  const sections=[...p.querySelectorAll('.journey-banner')]
  if(sections.length===2)tabs(p,sections,['委托','往事'])
  const title=head.querySelector('.hs-heading')
  title.append(make('span','hs-money',contact(k)>=30?'知交':contact(k)>=20?'熟识':'初识'))
  return ret
 }
 const book=showStoryBook
 showStoryBook=function(...args){
  const ret=book(...args),p=overlay.querySelector('.panel')
  if(!p?.querySelector('.karma-sec'))return ret
  design(p,'book')
  const h=banner(p,'academy','失落的守门人')
  h.append(p.querySelector('[data-act=map]'))
  const sections=[...p.querySelectorAll('.karma-sec')]
  const pages=[0,1,2].map(()=>make('div','hs-leaf'))
  for(const node of [...p.children])if(node!==h&&!node.matches('.karma-sec'))pages[0].append(node)
  sections.forEach((el,i)=>pages[i===2?2:1].append(el))
  p.append(...pages);tabs(p,pages,['行旅记录','因果簿','记忆碎片'])
  return ret
 }
 const reward=showReward
 showReward=function(...args){
  const ret=reward(...args),p=overlay.querySelector('.panel')
  if(!p||!RW||state!=='reward'||!p.querySelector('h2'))return ret
  design(p,'reward')
  const h=banner(p,landscapes[RUN.ch]||'bamboo',REGIONS[RUN.ch].name+' · '+(RW.fail?'守阵失利':'本关完成'))
  if(RW.fail)return ret
  const notice=p.querySelector('.completion-note')
  const sub=p.querySelector('.sub')
  if(sub)h.querySelector('.hs-heading').append(sub)
  const pick=[...p.querySelectorAll('.help')].find(x=>x.textContent.trim()==='三选一')
  if(notice){notice.textContent='任选一项奖励，进入下一节点';notice.classList.add('help');pick?.replaceWith(notice)}
  for(const b of p.querySelectorAll('[data-act=rwpick]')){
   const o=RW.opts[+b.dataset.k],g=b.querySelector('.glyph')
   if(!o||!g)continue
   if(!o.item)g.innerHTML=iconMarkup(o.stones?'supply_pearl':'supply_insight',o.stones?'石':'悟','g')
   b.style.setProperty('--hue',o.item?['#b3c8cb','#78e8bc','#8cd9ff','#dfbaff','#ffdb82'][o.item.rar]:o.stones?'#ebc77c':'#b8a5ef')
  }
  return ret
 }
})()
