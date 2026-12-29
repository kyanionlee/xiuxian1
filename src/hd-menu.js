;(()=>{
 const scenes=['bamboo','desert','underworld']
 const profArt={alchemist:'potion',smith:'gear',enchanter:'ward',doctor:'herb',miner:'ore',farmer:'seed'}
 function portrait(cls){
  const j=Math.max(0,ULT_ART_IDS.indexOf(cls))
  const el=document.createElement('span')
  el.className='hd-portrait'
  el.setAttribute('aria-hidden','true')
  el.style.backgroundImage='url("assets/hd/hero'+(j<5?'A':'B')+'.webp")'
  el.style.backgroundPosition=(j%5*25)+'% 0'
  return el
 }
 const title=showTitle
 showTitle=function(...args){
  const result=title(...args),p=overlay.querySelector('.title-panel')
  if(!p)return result
  p.classList.add('hd-home')
  p.querySelector('.eyebrow').textContent='山 海 行 旅 · 青竹镇'
  const action=p.querySelector('[data-act=continue],[data-act=setup]')
  if(action)action.classList.add('hd-primary')
  const story=p.querySelector('.story')
  story.after(portrait(META.lastCls||'jian'))
  const help=p.querySelector('.help')
  if(help)help.innerHTML='<span class="hd-keys">WASD 移动 · F 迎战 · P 暂停</span><span class="hd-touch">拖动移动 · 点鸣钟提前迎战</span> · 自动攻击<br>地图与常规战斗自动保存 · 支线挑战从入场前继续'
  return result
 }
 let page=0
 const setup=showSetup
 showSetup=function(...args){
  if(!overlay.querySelector('.hd-pick'))page=0
  const r=setup(...args),p=overlay.querySelector('.panel')
  if(!p||!p.querySelector('[data-act=scls]'))return r
  p.classList.add('hd-pick')
  const groups=[],nav=document.createElement('nav'),hero=document.createElement('header')
  hero.className='hd-banner'
  const chosen=act=>p.querySelector('[data-act="'+act+'"][aria-pressed=true]')
  const cls=chosen('scls'),prof=chosen('sprof'),sect=chosen('ssect')
  hero.append(portrait(setupSel.cls))
  const label=document.createElement('div')
  label.innerHTML='<small>出 山　 /　'+sect.querySelector('b').textContent+' · '+prof.querySelector('b').textContent+'</small><strong>'+cls.querySelector('b').textContent+'</strong><span>'+cls.querySelector('em').textContent+'</span>'
  hero.append(label)
  p.querySelector('h2').replaceWith(hero,nav)
  const headings=[...p.querySelectorAll('h3')]
  for(let i=0;i<4;i++){
   const g=document.createElement('section'),b=document.createElement('button')
   g.className='hd-step';g.hidden=page!==i
   headings[i].before(g)
   while(g.nextElementSibling&&(i===3||g.nextElementSibling!==headings[i+1])&&!g.nextElementSibling.matches('.actions'))g.append(g.nextElementSibling)
   groups.push(g)
   b.textContent=['主修','副业','宗门','难度'][i]
   b.setAttribute('aria-pressed',String(page===i))
   b.onclick=()=>{
    page=i;groups.forEach((e,j)=>{e.hidden=i!==j;nav.children[j].setAttribute('aria-pressed',String(i===j))})
    overlay.scrollTop=0
   }
   nav.append(b)
  }
  for(const b of groups[0].querySelectorAll('.pickc'))b.prepend(portrait(b.dataset.k))
  for(const b of groups[1].querySelectorAll('.pickc')){
   const im=new Image();im.src='assets/icon-supply-'+profArt[b.dataset.k]+'.webp';im.alt='';im.onerror=()=>im.remove();b.prepend(im)
  }
  for(const [i,sel] of [cls,prof,sect].entries()){
   const info=document.createElement('div')
   info.className='hd-info';info.setAttribute('aria-live','polite')
   info.textContent=sel.querySelector('b').textContent+' · '+sel.lastElementChild.textContent
   groups[i].querySelector('.picks').after(info)
   for(const b of groups[i].querySelectorAll('.pickc')){
    b.title=b.lastElementChild.textContent
    b.setAttribute('aria-label',b.querySelector('b').textContent+' · '+b.title)
   }
  }
  const footer=p.querySelector('.actions')
  const back=footer.querySelector('[data-act=title]')
  footer.prepend(back)
  const summary=document.createElement('span')
  summary.textContent=(setupSel.easy?'从容':'标准')+' · '+(setupSel.jie?setupSel.jie+' 劫':'无劫')
  back.after(summary)
  p.querySelector('[data-act=begin]').classList.add('hd-primary')
  const focus=groups[page].querySelector('[aria-pressed=true]')||nav.children[page]
  focus.focus({preventScroll:true})
  return r
 }
 const route=showMap
 showMap=function(...args){
  const r=route(...args),p=overlay.querySelector('.world-panel')
  if(!p)return r
  p.classList.add('hd-route')
  p.style.setProperty('--realm','url("assets/hd/'+scenes[mapView]+'.webp")')
  p.querySelectorAll('.region-tab').forEach((b,i)=>b.style.setProperty('--land','url("assets/hd/'+scenes[i]+'.webp")'))
  const top=p.querySelector('.world-top')
  top.querySelector('.eyebrow').replaceWith(portrait(P.cls))
  const aside=p.querySelector('.map-aside'),story=p.querySelector('.journey-banner')
  if(story&&aside){
   aside.prepend(story)
   const link=document.createElement('button')
   link.className='hd-story-link'
   link.textContent='主线 · '+story.querySelector('h3').textContent+'　›'
   link.onclick=()=>{story.scrollIntoView({block:'start'});story.querySelector('button')?.focus({preventScroll:true})}
   top.after(link)
  }
  const view=p.querySelector('.map-viewport')
  if(view){
   const svg=view.querySelector('svg.worldsvg')
   if(svg){
    svg.setAttribute('viewBox','0 24 '+svg.viewBox.baseVal.width+' 430')
    for(const place of svg.querySelectorAll('.place')){
     const [name,type]=place.querySelectorAll(':scope > text')
     if(!name||!type)continue
     name.textContent=name.textContent.replace(/[·・](左|中|右)路$/,'·$1')
     if(!place.matches('.open,.here,.done'))type.style.display='none'
    }
   }
   const list=p.querySelector('.mobile-route-list')
   if(list)view.before(list)
   const node=view.querySelector('[data-act=node][data-k="'+openNodes()[0]?.id+'"]')
   if(node)requestAnimationFrame(()=>{if(view.isConnected)view.scrollLeft+=node.getBoundingClientRect().left-view.getBoundingClientRect().left-view.clientWidth*.33})
  }
  return r
 }
})()

