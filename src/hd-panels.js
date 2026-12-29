// Preserve the original action buttons, handlers and prices. Only the visible selection is local.
;(()=>{
 function make(tag,cls,text){
  const el=document.createElement(tag);el.className=cls
  if(text)el.textContent=text
  return el
 }
 function frame(kind,art,caption){
  const p=overlay.querySelector('.panel'),h=p?.querySelector('h2')
  if(!h)return
  if(origin&&!origin.isConnected){toastEl.hidden=true;origin=null}
  p.classList.add('hd-sheet','hd-'+kind)
  const header=make('header','hd-strip'),info=make('div','hd-heading')
  header.style.setProperty('--art','url("assets/hd/'+art+'.webp")')
  h.before(header);header.append(info)
  info.append(make('small','',caption),h)
  const sub=p.querySelector(':scope > .sub')
  if(sub)info.append(sub)
  return p
 }
 function switcher(parent,labels,select){
  const n=make('nav','hd-tabs')
  labels.forEach((label,i)=>{
   const b=make('button','',label);b.type='button'
   b.onclick=()=>select(i);n.append(b)
  })
  parent.querySelector('header').after(n)
  return i=>[...n.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 }
 // Dismiss the previous panel's transient message when the user moves on.
 const notify=toast
 let origin
 toast=function(...args){
  origin=overlay.querySelector('.hd-sheet')
  return notify(...args)
 }
 const oldBag=showBag,oldSupplies=showSupplies,oldSalvage=showSalvage
 showBag=function(...args){
  const scroll=overlay.querySelector('.hd-bag .baggrid')?.scrollTop||0
  const r=oldBag(...args),p=frame('bag','outpost',CLS().name+' · 随身装备')
  if(!p)return r
  const tools=p.querySelector('.bulk-tools'),back=p.querySelector('[data-act=bagback]')
  const grid=p.querySelector('.baggrid'),detail=p.querySelector('.detail')
  if(tools){
   const fold=make('details','hd-fold')
   tools.before(fold);fold.append(make('summary','','批量分解'),tools)
   const supplies=p.querySelector('[data-act=j-supplies]')
   const row=supplies.parentElement;row.append(fold)
   const undo=tools.querySelector('[data-act=j-undo]')
   if(undo)row.after(undo)
   p.querySelector('.slots').after(row)
  }
  if(detail){
   if(bagSel?.eq)p.querySelector('.slots').after(detail)
   else if(grid){
    const h=grid.previousElementSibling
    h.after(detail)
   }
  }
  if(grid)grid.scrollTop=scroll
  if(back)p.querySelector('header').append(back)
  for(const el of p.querySelectorAll('.item.empty')){
   const slot=Object.keys(SLOTS).find(s=>el.textContent.includes(SLOTS[s].name))
   if(slot&&ICONS['equip_'+slot])el.querySelector('.glyph').innerHTML=iconMarkup('equip_'+slot,SLOTS[slot].icon,'equipment')
  }
  return r
 }
 showSupplies=function(...args){
  const r=oldSupplies(...args),p=frame('stock','town','行囊 · 独立收纳')
  if(!p)return r
  p.querySelector('header').append(p.querySelector('[data-act=j-bag]'))
  const grid=p.querySelector('.supply-grid'),craft=p.querySelector('.journey-banner')
  const items=[...grid.children],owned=el=>Number(el.querySelector('.supply-count').textContent.replace('×',''))>0
  const empty=make('p','help','还没有收集到物资。完成地图节点后再回来看看。')
  grid.after(empty)
  function select(i){
   mark(i);grid.hidden=i===2;craft.hidden=i!==2
   for(const el of items)el.hidden=i===0&&!owned(el)
   empty.hidden=i!==0||items.some(owned)
  }
  const mark=switcher(p,['已持有','全部物资','随身合成'],select)
  select(items.some(owned)?0:1)
  return r
 }
 showSalvage=function(...args){const r=oldSalvage(...args);frame('reclaim','outpost','行囊 · 核对物品');return r}
 const shop=renderShop
 let lastGoods,selected=0
 renderShop=function(...args){
  const r=shop(...args),p=frame('store','market','山海行旅 · 交易')
  if(!p)return r
  if(lastGoods!==SHOP.goods){selected=0;lastGoods=SHOP.goods}
  const goods=p.querySelector('.goods'),cards=[...goods.children],shelf=make('div','hd-shelf')
  const pics={heal:'supply_potion',hp:'supply_herb',attr:'supply_insight',luck:'supply_ward',dmg:'supply_ash','v162-tree':'supply_jade','v162-core':'supply_pearl','v162-wash':'supply_shard'}
  function choose(i){
   selected=i
   cards.forEach((el,j)=>{el.hidden=i!==j;shelf.children[j].setAttribute('aria-pressed',String(i===j))})
  }
  cards.forEach((el,i)=>{
   const g=SHOP.goods[i],b=make('button','hd-tile')
   if(!g.item)el.insertAdjacentHTML('afterbegin',g.sk&&SK[g.sk]?skillIcon(SK[g.sk]):iconMarkup(pics[g.k],'丹','g'))
   const icon=el.querySelector('.paint-icon')
   if(icon)b.append(icon.cloneNode(true))
   const name=el.querySelector('b').cloneNode(true)
   if(g.k==='scroll')name.textContent='功法秘籍'
   b.append(name,make('small','',g.sold?'已售':g.price+' 灵石'))
   if(g.sold)b.classList.add('hd-sold')
   b.onclick=()=>choose(i);shelf.append(b)
   const buy=el.querySelector('[data-act=buy]')
   if(!g.sold)buy.textContent=(P.stones<g.price?'灵石不足 · ':'购买 · ')+g.price+' 灵石'
  })
  goods.before(shelf);choose(selected);shelf.children[selected]?.focus({preventScroll:true})
  return r
 }
 const tree=showTree
 let tab=0,key=''
 showTree=function(...args){
  if(!overlay.querySelector('.hd-tree')){tab=0;key=''}
  const r=tree(...args),p=frame('tree','academy',CLS().name+' · 独立传承')
  if(!p)return r
  p.querySelector(':scope > .journey-kicker')?.remove()
  p.querySelector('header').append(p.querySelector('[data-act=v7-tree-back]'))
  const cols=p.querySelector('.tree-columns'),pass=p.querySelector('details'),lore=make('section','hd-lore')
  for(const el of p.querySelectorAll(':scope > .flow-panel,:scope > .help'))lore.append(el)
  const book=pass.querySelector('.supply-grid')
  pass.replaceWith(book,lore)
  for(const section of cols.querySelectorAll('section'))if(!section.querySelector('article'))section.remove()
  cols.style.setProperty('--tiers',cols.children.length)
  const groups=[cols,book,lore]
  function select(i){
   tab=i;mark(i);groups.forEach((g,j)=>g.hidden=i!==j)
  }
  const mark=switcher(p,['本命技能','本职业心法','大招与共鸣'],select)
  for(const [i,group] of [cols,book].entries()){
   const entries=[...group.querySelectorAll('article')],info=make('div','hd-info-box')
   const chips=[]
   function pick(j){
    key=chips[j].dataset.skill
    entries.forEach((a,k)=>{a.hidden=k!==j;chips[k].setAttribute('aria-pressed',String(k===j))})
   }
   for(const [j,a] of entries.entries()){
    const btn=a.querySelector('[data-act=v7-learn]'),k=btn.dataset.k,s=SK[k]
    const chip=make('button','hd-tile')
    chip.dataset.skill=k
    chip.innerHTML=skillIcon(s)
    chip.append(make('b','',s.name.replace(CLS().name+'·','')),make('small','',a.classList.contains('locked')?'未解锁':(P.sk[k]||0)+' / '+s.max+' 重'))
    chip.onclick=()=>pick(j)
    if(a.classList.contains('locked'))chip.classList.add('hd-locked')
    if(P.sk[k])chip.classList.add('hd-known')
    chips.push(chip);a.before(chip);info.append(a)
   }
   group.append(info)
   if(entries.length){
    const prev=key
    pick(Math.max(0,chips.findIndex(b=>b.dataset.skill===prev)))
    key=prev
   }
  }
  const note=make('p','hd-cost','每重消耗 1 研习点，用完后消耗 1 属性点。')
  p.querySelector('nav').after(note)
  select(tab)
  groups[tab].querySelector('.hd-tile[aria-pressed=true]')?.focus({preventScroll:true})
  return r
 }
 const level=renderLevelUp
 renderLevelUp=function(...args){
  const r=level(...args),p=frame('level',['bamboo','desert','underworld'][RUN.ch]||'bamboo',CLS().name+' · 选择一项提升')
  if(!p)return r
  for(const el of p.querySelectorAll('.card')){
   const k=curOpts[+el.dataset.k],glyph=el.querySelector('.glyph')
   if(!glyph||glyph.querySelector('.paint-icon'))continue
   const s=SK[String(k).replace(/^evo:/,'')]
   const id={elixir:'supply_potion',stones:'supply_pearl',attr2:'supply_insight'}[k]
   if(s||id)glyph.innerHTML=s?skillIcon(s):iconMarkup(id,glyph.textContent,'g')
  }
  return r
 }
})()
