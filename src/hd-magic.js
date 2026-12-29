// Visual adapters only. Positions stay in world coordinates; sprites counteract camera foreshortening.
;(()=>{
 const ultMarks=[0,2,9,8,12,3,10,7,11,13]
 const projectile={fire:1,qi:4,wind:5,ice:14,arrow:15}
 const image=new Image(),tiles=[]
 let pending=false
 const start=startStage
 startStage=function(...args){
  if(!pending){
   pending=true
   image.onload=()=>{
    for(let i=0;i<32;i++){
     const t=document.createElement('canvas');t.width=t.height=64
     t.getContext('2d').drawImage(image,i%8*64,(i>>3)*64,64,64,0,0,64,64)
     tiles.push(t)
    }
   }
   image.src='assets/hd/magic.webp'
  }
  return start(...args)
 }
 const simple=()=>quietMotion||artSimple()||settings.clearBattle
 function stamp(id,x,y,angle,size,alpha=1){
  const c=ctx
  c.save();c.translate(x,y);c.scale(1,1/hdView.depth);c.rotate(angle)
  c.imageSmoothingEnabled=false;c.globalAlpha*=alpha
  const tile=tiles[id+(simple()?0:(Math.floor(time*9)&1)*16)]
  if(size===64)c.drawImage(tile,-32,-32)
  else c.drawImage(tile,-size/2,-size/2,size,size)
  c.restore()
 }
 function fly(id,x,y,a,size,trail){
  const angle=Math.atan2(Math.sin(a)*hdView.depth,Math.cos(a))
  if(trail&&!simple()){
   const dx=Math.cos(angle)*12,dy=Math.sin(angle)*12/hdView.depth
   stamp(id,x-dx*2,y-dy*2,angle,size,.14)
   stamp(id,x-dx,y-dy,angle,size,.34)
  }
  stamp(id,x,y,angle,size)
 }
 const sword=drawSword,proj=drawProj,strike=drawStrike,summon=drawSummon,oldFx=drawFx,ult=drawUltimateArt
 drawSword=function(w){
  if(!tiles.length)return sword(w)
  fly(0,w.x,w.y,w.ang,P.evo.sword?50:38,w.st==='fly')
 }
 drawProj=function(p){
  const id=projectile[p.k]
  if(id===undefined||!tiles.length)return proj(p)
  const a=p.k==='wind'?p.ang+Math.PI/2:Math.atan2(p.vy,p.vx)
  fly(id,p.x,p.y,a,id===1?36:30,true)
 }
 // Keep the unit and its hit test intact even when the visual budget is exhausted.
 const summoned=new WeakMap()
 drawSummon=function(a){
  if(!summoned.has(a))summoned.set(a,time)
  const age=time-summoned.get(a)
  if(tiles.length&&age>=0&&age<.6&&!(a.kind==='bomb'&&a.cool>0)&&ULT_ART.left>0){
   ULT_ART.left--
   const t=age/.6,c=ctx
   c.save();c.globalAlpha=(1-t)*.8
   polishedSigil(c,a.x,a.y+8,16+19*t,t,'#86ead5');c.restore()
   if(!simple())stamp(P.cls==='kuilei'?11:7,a.x,a.y-(24+18*t)/hdView.depth,0,23,1-t)
  }
  return summon(a)
 }
 function bolt(x,y,h,alpha){
  const length=Math.max(1,Math.ceil(h/90))
  const c=ctx
  c.save();c.translate(x,y);c.scale(1,1/hdView.depth);c.imageSmoothingEnabled=false
  c.globalAlpha*=alpha
  const tile=tiles[simple()?3:3+16*(Math.floor(time*14)&1)]
  for(let i=0;i<length;i++){
   c.save()
   if(i%2)c.scale(-1,1)
   const w=i%2?42:64
   c.drawImage(tile,-w/2,-(i+1)*h/length,w,h/length+2)
   c.restore()
  }
  c.restore()
 }
 drawStrike=function(s){
  const style=s.ultArt||s.visualStyle||s.k
  if(!tiles.length||!['jian','jian_rain','fa','meteor','array','array_storm','fu','fu_burst','thunder'].includes(style))return strike(s)
  if(s.t<0||s.t< s.delay-1||ULT_ART.left--<=0)return
  const t=Math.min(1,s.t/s.delay),c=ctx
  const ice=style==='jian'||style==='jian_rain',fire=style==='fa'||style==='meteor'
  c.save();c.globalAlpha=s.ultArt?.16+.24*t:.22+.38*t
  polishedSigil(c,s.x,s.y,s.r,t,ice?'#8bfce8':fire?'#ffbd56':'#caaaff')
  c.restore()
  const high=(1-t*t)*Math.min(166,H*.25)/hdView.depth
  if(ice){
   const n=style==='jian_rain'&&!simple()?3:1
   for(let j=0;j<n;j++){
    const x=s.x+(j===0?0:(j===1?-1:1)*s.r*.49),y=s.y-high-26/hdView.depth
    if(!simple())stamp(0,x,y-23/hdView.depth,Math.PI/2,64,.23)
    stamp(0,x,y,Math.PI/2,64)
   }
  }else if(fire){
   fly(2,s.x-high*.34,s.y-high,Math.atan2(1,.34),64,true)
  }else if(style==='fu_burst'){
   stamp(1,s.x,s.y-high*.6,Math.PI*.5,56)
  }else{
   if(t<.69)stamp(style==='fu'?1:3,s.x,s.y-54/hdView.depth,Math.PI*(style==='fu'?.5:0),36,.5+t*.5)
   else{bolt(s.x,s.y,154,.92);stamp(6,s.x,s.y,0,34)}
  }
 }
 drawFx=function(f){
  if(!tiles.length||!['bolt','thrust'].includes(f.k))return oldFx(f)
  if(ULT_ART.left--<=0)return
  const k=Math.min(1,f.t/f.dur),c=ctx
  c.save();c.globalAlpha=1-k*k
  if(f.k==='thrust')fly(0,f.x+Math.cos(f.a)*f.len*k,f.y+Math.sin(f.a)*f.len*k,f.a,64,true)
  else{
   if(f.chain&&f.pts?.length){
    c.beginPath();for(const p of f.pts)c.lineTo(p[0],p[1])
    c.strokeStyle='#7862ffe0';c.lineWidth=6;c.stroke()
    c.strokeStyle='#d4ffff';c.lineWidth=2;c.stroke()
   }else bolt(f.x,f.y,Math.min(260,H*.45),1)
   stamp(6,f.x,f.y,0,48)
  }
  c.restore()
 }
 drawUltimateArt=function(f){
  const i=ULT_ART_IDS.indexOf(f.style)
  if(!tiles.length||i<0)return ult(f)
  const c=ctx,t=Math.min(1,f.t/f.dur),fade=1-t,col=ULT_ART_COLORS[i]
  const r=f.r*(.23+.77*(1-(1-t)**2)),n=simple()?4:i===0?12:8
  c.save();c.globalAlpha=fade*.64
  if(i===4){
   for(let j=0;j<3;j++){c.beginPath();c.strokeStyle=col;c.lineWidth=2;c.arc(f.x,f.y,r*(1-.12*j),j+t,j+t+5.2);c.stroke()}
  }else polishedSigil(c,f.x,f.y,r,t,col)
  for(let j=0;j<n;j++){
   const angle=j*2*Math.PI/n+(quietMotion?0:t*(i===9?2:.42))
   const d=i===9?r*(.35+.65*j/n):r
   const x=f.x+Math.cos(angle)*d,y=f.y+Math.sin(angle)*d
   const rot=i===0?Math.atan2(Math.sin(angle)*hdView.depth,Math.cos(angle)):i===1||i===3?-Math.PI/2:i===8||i===9?angle:0
   stamp(ultMarks[i],x,y,rot,i===0?46:32,1)
  }
  if(!simple())artDust(c,f.x,f.y,r,t,col,8)
  c.restore()
 }
})()

