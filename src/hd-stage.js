// World projection is independent of the simulation. Keep screen overlays in CSS pixels.
const hdView=(()=>{
 const maps=new Map()
 let depth=1,base=0,active=false,cache=null
 function background(sc){
  if(!maps.has(sc)){let im=new Image;im.src='assets/hd/'+sc+'.webp';maps.set(sc,im)}
  return maps.get(sc)
 }
 function metrics(){
  depth=H>W?.68:.56
  base=H*(H>W?.61:.62)
 }
 const kinds=['imp wolf bat golem wisp tree','skel scorp vulture armorcorpse archer general','ghost hound flame zombie wuchang bull']
 const sprites=new Map(),unitSizes=[48,52,42,64,52,80]
 kinds.forEach((line,r)=>line.split(' ').forEach((key,col)=>sprites.set(key,{file:'mob-'+['bamboo','desert','underworld'][r],col})))
 function wild(e){
  if(!active||e.boss)return false
  const entry=sprites.get(e.skin)
  if(!entry)return false
  let image=background(entry.file)
  if(!image.naturalWidth)return false
  const c=ctx,col=entry.col,fly=col===2||e.skin==='wisp'||e.skin==='ghost'
  const size=Math.round(unitSizes[col]*Math.max(.84,Math.min(1.15,1+(e.y-P.y)*.00054))),phase=(e.wob||0)+time*(fly?4:9)
  const lift=(fly?11:0)+(quietMotion?0:(fly?4*Math.sin(phase):2*Math.abs(Math.sin(phase))))
  c.save();c.translate(e.x,e.y)
  c.fillStyle='#02091688';c.beginPath();c.ellipse(0,5,size*.30,size*.072,0,0,7);c.fill()
  if(e.toCore){c.save();c.strokeStyle='#ff8061';c.setLineDash([4,3]);c.beginPath();c.ellipse(0,5,e.r+8,7,0,0,7);c.stroke();c.restore()}
  if(e.elite){c.strokeStyle='#ffd67a';c.lineWidth=1.5;c.beginPath();c.ellipse(0,5,size*.42,size*.13,0,0,7);c.stroke()}
  if(e.slowT>0){c.strokeStyle='#80e4ff';c.lineWidth=2;c.beginPath();c.ellipse(0,5,e.r+7,6,0,0,7);c.stroke()}
  c.save();c.translate(0,9-lift)
  if(P.x>e.x)c.scale(-1,1)
  if(e.flash>0){
   c.globalAlpha=.72
   if(!quietMotion)c.translate(-4*Math.min(1,e.flash*10),-2)
  }
  c.drawImage(image,col*128,0,128,128,-size/2,-size,size,size)
  c.restore()
  if(e.flash>.04&&!quietMotion&&!artSimple()&&sparks<12){
   sparks++
   c.fillStyle='#fff2bd'
   const x=(P.x>e.x?1:-1)*size*.23,y=8-lift-size*.54
   c.fillRect(x-6,y,13,2);c.fillRect(x,y-5,2,12)
  }
  let top=6-lift-size
  if(e.hp<e.maxHp||e.elite){
   const w=e.elite?45:29
   c.fillStyle='#09151b';c.fillRect(-w/2-1,top-1,w+2,5)
   c.fillStyle=e.elite?'#ffce65':'#80e4d0';c.fillRect(-w/2,top,w*Math.max(0,e.hp/e.maxHp),3)
  }
  if(e.stunT>0){c.fillStyle='#ffe1a5';c.font='16px serif';c.textAlign='center';c.fillText('✦',0,top-3)}
  c.restore();return true
 }
 let sparks=0
 function begin(c,cx,cy,sc){
  sparks=0
  const im=settings.hdView!==false?background(STAGE?.lampTrial?'chamber':sc):null
  if(STAGE?.lampTrial&&im?.naturalWidth){
   active=true;metrics()
   const w=Math.max(W+30,H*1.18),offset=quietMotion?0:Math.sin(cx/500)*15
   c.save();c.setTransform(DPR,0,0,DPR,0,0)
   c.drawImage(im,(W-w)/2-offset,0,w,H)
   c.fillStyle='#080a1c40';c.fillRect(0,0,W,H);c.restore()
   c.translate(0,base-H*.5+(cy+H*.5)*(1-depth));c.scale(1,depth);return
  }
  const floor=im?background('ground-'+sc):null
  active=!!im?.naturalWidth&&!!floor?.naturalWidth
  if(!active){depth=1;base=H/2;return}
  metrics()
  const line=Math.round(H*(H>W?.33:.30)),cut=sc==='desert'?.64:.56
  background('mob-'+sc)
  const period=1048,height=258
  const width=Math.ceil(Math.max(W+100,line*1.78/cut))
  if(!cache||cache.im!==im||cache.H!==H||cache.W!==W){
   const tile=document.createElement('canvas');tile.width=period;tile.height=height*3
   let a=tile.getContext('2d')
   for(let j=0;j<3;j++){
    let shift=[0,361,692][j]
    a.drawImage(floor,0,0,period,height,shift,j*height,period,height)
    if(shift)a.drawImage(floor,0,0,period,height,shift-period,j*height,period,height)
   }
   for(let j=0;j<3;j++){
    let prev=[692,0,361][j]
    for(let k=0;k<48;k++){
     a.globalAlpha=(1+Math.cos(k*Math.PI/48))*.5
     a.drawImage(floor,0,height+k,period,1,prev,j*height+k,period,1)
     if(prev)a.drawImage(floor,0,height+k,period,1,prev-period,j*height+k,period,1)
    }
   }
   const veil=document.createElement('canvas');veil.width=1;veil.height=H-line
   const v=veil.getContext('2d'),mist=v.createLinearGradient(0,0,0,H-line)
   mist.addColorStop(0,sc==='desert'?'#5e2c21aa':'#0b2033b8');mist.addColorStop(.32,'#06142435')
   mist.addColorStop(.67,'#04132726');mist.addColorStop(1,'#030b20ad')
   v.fillStyle=mist;v.fillRect(0,0,1,H-line)
   const sky=document.createElement('canvas'),fade=Math.min(64,Math.round(line*.23))
   sky.width=width;sky.height=line+fade
   const g=sky.getContext('2d'),skyH=Math.min(im.height*cut,im.width*line/width*1.22)
   g.drawImage(im,0,im.height*cut-skyH,im.width,skyH*(1+fade/line),0,0,width,sky.height)
   g.fillStyle='#09152248';g.fillRect(0,0,width,sky.height)
   g.globalCompositeOperation='destination-out'
   for(let i=0;i<fade;i++){
    g.globalAlpha=.5-.5*Math.cos(Math.PI*i/(fade-1))
    g.fillStyle='#fff';g.fillRect(0,line+i,width,1)
   }
   cache={im,tile,veil,sky,H,W,paint:hdScenery(sc)}
  }
  c.save();c.setTransform(DPR,0,0,DPR,0,0)
  const left=Math.round((W-width)/2-(quietMotion?0:Math.sin(cx/850)*42))
  const tile=cache.tile
  let dx=Math.round(-((cx%tile.width+tile.width)%tile.width)),dy=Math.round(line-(((cy*depth)%tile.height+tile.height)%tile.height))
  c.beginPath();c.rect(0,line,W,H-line);c.clip()
  for(let x=dx;x<W;x+=tile.width)for(let y=dy;y<H;y+=tile.height)c.drawImage(tile,x,y)
  c.drawImage(cache.veil,0,line,W,H-line)
  c.restore()
  c.save();c.setTransform(DPR,0,0,DPR,0,0);c.drawImage(cache.sky,left,0);if(!STAGE?.lampTrial)cache.paint(c,line,cx,cy);c.restore()
  c.translate(0,base-H*.5+(cy+H*.5)*(1-depth))
  c.scale(1,depth)
 }
 function upright(fn){
  return function(a,...args){
   if(!active)return fn(a,...args)
   ctx.save()
   try{ctx.translate(0,a.y*(1-1/depth));ctx.scale(1,1/depth);return fn(a,...args)}
   finally{ctx.restore()}
  }
 }
 const stick=inputVec
 inputVec=function(){
  const v=stick()
  if(!active||!joy||settings.hdView===false)return v
  const mag=Math.hypot(v.x,v.y),len=Math.hypot(v.x,v.y/depth)
  return len?{x:v.x*mag/len,y:v.y*mag/(depth*len)}:v
 }
 const player=drawPlayer
 drawPlayer=upright(()=>player())
 const oldEnemy=drawEnemy
 drawEnemy=upright(e=>{if(e.warden){
   const im=background('warden')
   if(im.naturalWidth){
    ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#12091dab';ctx.beginPath();ctx.ellipse(0,0,46,9,0,0,7);ctx.fill()
    if(e.flash>0)ctx.globalAlpha=.72
    ctx.drawImage(im,-69,-114,138,126);ctx.restore();return
   }
  }
  if(!wild(e))oldEnemy(e)})
 drawSummon=upright(drawSummon)
 const damage=upright(drawDamageV7)
 drawDamageV7=function(t){
  if(!t.hdCast)return damage(t)
  ctx.save()
  try{
   ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.lineWidth=4
   ctx.strokeStyle='#161529';ctx.fillStyle='#ffdb8c'
   ctx.globalAlpha=Math.max(0,1-t.t/.55)
   intent(ctx,t,t.v,118+t.t*32)
  }finally{ctx.restore()}
 }
 drawAlly=upright(drawAlly)
 drawLoot=upright(drawLoot)
 drawMark=upright(drawMark)
 drawOrb=upright(drawOrb)
 const edge=edgeArrow
 edgeArrow=function(m,cx,cy,...rest){return edge(m,cx,m.y-project(m.y-cy),...rest)}
 function project(y){return active?base+(y-H/2)*depth:y}
 const releases=new WeakMap(),cast=executeBoss
 executeBoss=function(e,...rest){releases.set(e,time);return cast(e,...rest)}
 function pose(e,size){
  if(!active||!e.boss)return false
  let k=['fox','drought','demon'].indexOf(e.skin)
  if(k<0)return false
  let im=background('lordMoves')
  if(!im.naturalWidth)return false
  const elapsed=time-(releases.get(e)??-10),strike=elapsed>=0&&elapsed<.32
  const w=Math.min(146,size*.87),a=e.intent
  const charge=a?Math.max(0,Math.min(1,a.t/a.dur)):0
  const col=['#ff784a','#ffbe49','#ba83ff'][k]
  const c=ctx,simple=artSimple()||quietMotion
  c.save()
  if(a&&!simple){
   // Flame plumes, solar spokes, and a slow orbit of spirit lights.
   c.save();c.translate(0,-w*.36);c.fillStyle=col
   c.globalAlpha*=.35+.55*charge
   for(let i=0;i<12;i++){
    const angle=i*Math.PI/6+charge*(k===2?-3:1.6)
    const r=w*(.59-.19*charge)
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.7
    c.save();c.translate(x,y)
    if(k===0){
     c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(-5,-6,4,-13-9*charge)
     c.quadraticCurveTo(1,-7,5,-3);c.lineTo(0,3);c.fill()
    }else if(k===1){
     c.rotate(angle);c.fillRect(0,-1,9+charge*15,3);c.fillRect(3,-3,4,7)
    }else{
     c.rotate(angle);c.fillRect(-2,-2,5,5);c.fillRect(-1,4,2,8)
    }
    c.restore()
   }
   c.restore()
  }
  const lunge=strike?Math.sin(Math.PI*Math.sqrt(elapsed/.32)):0
  if(!quietMotion)c.translate(charge*5-lunge*11,charge*4-lunge*5)
  c.imageSmoothingEnabled=false
  if(strike&&!simple){
   c.save();c.globalAlpha*=.32*(1-elapsed/.32)
   c.drawImage(im,232*(k*2+1),0,232,232,-w/2+15,-w*.78,w,w);c.restore()
  }
  c.drawImage(im,232*(k*2+Number(strike)),0,232,232,-w/2,-w*.78,w,w)
  if(a){
   const y=-w*.78-5
   c.fillStyle='#101220';c.fillRect(-31,y-1,62,5)
   c.fillStyle=col;c.fillRect(-30,y,60*charge,3)
  }
  c.restore()
  return true
 }
 function intent(c,a,label,rise=132){
  const pt=c.getTransform(),margin=Math.min(W/2,c.measureText(label).width/2+10)
  let x=Math.max(margin,Math.min(W-margin,(pt.a*a.x+pt.e)/DPR))
  let y=Math.max(112,Math.min(H-42,(pt.d*a.y+pt.f)/DPR-rise))
  c.setTransform(DPR,0,0,DPR,0,0)
  c.strokeText(label,x,y);c.fillText(label,x,y)
 }
 return {begin,project,pose,intent,get active(){return active},get depth(){return depth}}
})()















