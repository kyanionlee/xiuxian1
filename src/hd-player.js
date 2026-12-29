// Local animation clock follows simulation time, including pauses. No fields enter saves.
;(()=>{
 const original=drawPlayer, classes='jian fa ti hun yue array fu yushou kuilei du'.split(' ')
 const colors=['#88ffee','#9cdaff','#ffc864','#d99dff','#ffb1cd','#90f7ff','#ffe08a','#c2ffd0','#ffc491','#baff89']
 const cache=new Map()
 let owner,lastWalk,hp,lastStep=-1,hurtAt=-1
 function get(name){
  if(!cache.has(name)){const img=new Image();cache.set(name,img);img.src='assets/hd/'+name+'.webp'}
  return cache.get(name)
 }
 function sweep(c,j,t){
  // Tapered edge on the attack side only. Never draw a ground target marker.
  c.save()
  c.translate(10,-16)
  c.scale(1,.63)
  const end=-1.2+t*2.75,start=end-Math.sin(Math.PI*t)*2.1
  c.globalAlpha*=Math.sin(Math.PI*t)
  c.fillStyle=colors[j]
  c.beginPath();c.arc(0,0,42,start,end);c.arc(0,0,35,end,start,true);c.fill()
  c.strokeStyle='#fff8d6';c.lineWidth=2;c.beginPath();c.arc(0,0,42,start,end);c.stroke()
  c.restore()
 }
 drawPlayer=function(){
  const j=classes.indexOf(P.cls)
  if(j<0)return original()
  const group=j<5?'A':'B',base=get('hero'+group),legs=get('run'+group)
  if(!base.naturalWidth)return original()
  if(owner!==P){owner=P;lastWalk=P.walk;lastStep=hurtAt=-1;hp=P.hp}
  if(P.walk!==lastWalk)lastStep=time
  if(P.hp<hp&&P.inv>0)hurtAt=time
  hp=P.hp;lastWalk=P.walk
  const attack=P.atkT>0,t=attack?Math.max(0,1-P.atkT/.2):0
  const run=!attack&&time-lastStep<.045&&legs.naturalWidth
  const phase=P.walk*4.5%1,step=Math.floor(phase*8)
  const simple=artSimple()||quietMotion
  const hit=quietMotion?0:Math.max(0,1-(time-hurtAt)/.15)
  const flip=Math.cos(attack?P.atkA:P.faceA)<0
  const c=ctx,im=run?legs:base,row=run?Number(step>=4):Number(attack)
  let lift=0,reach=0
  if(!quietMotion){
   if(run)lift=[1,3,2,0,1,4,3,0][step]
   else if(attack){reach=7*Math.sin(Math.PI*Math.pow(t,.65));lift=2*Math.sin(Math.PI*t)}
   else lift=Math.sin(time*3)*.95
  }
  c.save()
  try{
   c.translate(P.x,P.y)
   c.fillStyle='#0007';c.beginPath();c.ellipse(0,10,19-lift*.63,6,0,0,7);c.fill()
   c.save()
   if(flip)c.scale(-1,1)
   c.imageSmoothingEnabled=false
   c.globalAlpha=P.inv>0&&Math.floor(P.inv*15)%2===0?.55:1
   const x=Math.round(reach-hit*5),y=-63-Math.round(lift+hit*3)
   if(!simple&&run&&step%4<3){
    c.fillStyle=P.scene==='desert'?'#f2c18899':'#acf6fe99'
    c.fillRect(-21-step%4*5,7-step%4,6,2);c.fillRect(-16-step%4*7,4-step%4*2,3,2)
   }
   if(!simple&&attack&&t<.6){
    c.save();c.globalAlpha*=.24*(1-t/.6)
    c.drawImage(im,(j%5)*132,132,132,132,x-49,y,78,78);c.restore()
   }
   c.drawImage(im,(j%5)*132,row*132,132,132,x-39,y,78,78)
   if(!simple&&attack)sweep(c,j,t)
   if(hit>0){c.fillStyle='#ff9a75';c.fillRect(-18,-25,3,8);c.fillRect(-21,-22,9,2)}
   c.restore()
   c.fillStyle='#092024';c.fillRect(-19,19,38,4)
   c.fillStyle=P.hp/P.st.maxHp<.3?C.cinnabar:C.jade;c.fillRect(-19,19,38*Math.max(0,P.hp/P.st.maxHp),4)
  }finally{c.restore()}
 }
})()
