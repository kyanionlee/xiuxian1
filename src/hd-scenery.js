// Small scenery tiles, baked once per region. All coordinates are in art pixels.
function hdScenery(sc){
 const sand=sc==='desert',night=sc==='underworld'
 const tint=sand?'255,162,75':night?'83,224,248':'136,229,220'
 function tile(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h
  return el.getContext('2d')
 }
 const fog=tile(384,64),light=tile(96,96)
 for(let y=0;y<64;y++)for(let x=0;x<384;x++){
  const q=x*Math.PI/192,d=y-18-3*Math.sin(q*3)-2*Math.sin(q*7)
  fog.fillStyle='rgba('+tint+','+(.27*Math.exp(-d*d/320)*(.76+.24*Math.cos(q*5+y*.07)))+')'
  fog.fillRect(x,y,1,1)
 }
 for(let i=46;i>0;i-=2){
  light.fillStyle='rgba('+tint+',.043)';light.beginPath();light.arc(48,48,i,0,7);light.fill()
 }
 function corner(side){
  const c=tile(132,130),ink=sand?'#241519':'#060f1d',edge=sand?'#945332':night?'#377987':'#487466'
  let seed=47+side
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(x,y,u,v,col,n=1){
   const count=Math.max(Math.abs(u-x),Math.abs(v-y),1)
   for(let i=0;i<=count;i++)rect(x+(u-x)*i/count,y+(v-y)*i/count,n,n,col)
  }
  function lantern(x,y){
   const glow=night?'#84ffff':'#ffb444'
   for(let i=0;i<5;i++)rect(x-5-i*2,y-13+i,11+4*i,3,ink)
   rect(x-2,y-17,5,6,ink);rect(x-1,y-18,3,2,edge)
   rect(x-9,y-6,19,16,ink);rect(x-6,y-4,13,11,glow)
   rect(x-4,y-2,9,7,'#fff8c3')
   for(let a of [-4,3])rect(x+a,y-4,1,11,'#422c33')
   rect(x-6,y+1,13,1,'#422c33')
   rect(x-11,y+9,23,3,ink);rect(x-9,y+9,18,1,edge)
   rect(x-6,y+12,13,34,ink);rect(x+5,y+12,2,29,edge)
   for(let i=0;i<4;i++)rect(x-5-i*2,y-13+i,11+4*i,1,edge)
   rect(x-14,y-9,29,2,ink)
   c.globalCompositeOperation='lighter'
   for(let i=31;i>0;i-=2){c.fillStyle=night?'#0078940b':'#ff72150c';c.beginPath();c.arc(x,y,i,0,7);c.fill()}
   c.globalCompositeOperation='source-over'
  }
  if(sand){
   for(let k=0;k<4;k++){
    let x=13+k*13,y=15+k*19+side*9
    line(6,130,x,y,ink,3);line(9,130,x+3,y,edge)
    line(x,y,x+2,y-10,ink,2)
    if(!k){
     for(let j=0;j<62;j++){
      let a=y+5+Math.round(4*Math.sin(j*.14)+.28*j),b=26-Math.floor(j*.28)-Math.floor(rand()*5)
      rect(x+j,a,1,b,j<21?'#822f23':'#612320')
      rect(x+j,a,1,1,'#ce7536');rect(x+j,a+3,1,1,'#b25124')
      if(j<29)rect(x+j,a+b-4,1,1,edge)
     }
     for(let j=0;j<10;j++){line(x+6+j,y+22-j,x+6+j,y+22+j,'#d28140');line(x+24-j,y+21-j,x+24-j,y+21+j,'#d28140')}
    }
   }
   for(let r=36;r>30;r--){c.strokeStyle=r===36?edge:ink;c.beginPath();c.arc(40,134,r,0,7);c.stroke()}
   for(let i=0;i<6;i++)line(40,134,40+32*Math.cos(i*.55),134-32*Math.sin(i*.55),ink,3)
  }else if(night){
   for(let i=0;i<17;i++){
    let x=i*6,y=56+i*6-i*i*.16
    rect(x,y,8,5,ink);rect(x+1,y,6,1,edge);rect(x+2,y+2,4,1,'#203442')
   }
   lantern(26,78+side*9)
   for(let j=0;j<8;j++){
    let x=rand()*90,y=97+rand()*27
    line(x,y,x-4,130,ink,2)
    for(let i=0;i<7;i++){
     let dx=rand()*18-9
     line(x,y,x+dx,y-5,'#bb2948');line(x+dx,y-5,x+dx*.7,y-9,'#fa6457')
    }
   }
  }else{
   for(let j=0;j<3;j++){
    let x=6+j*10,y=8+j*18+side*7
    line(0,134,x,y,ink,6);line(6,134,x+6,y,edge)
    for(let i=0;i<4;i++){
     let a=x*(1-i*.19),b=y+i*19
     rect(a-1,b,9,2,'#214239')
     line(a,b,a+30,b-17,ink,2)
     for(let k=0;k<8;k++){
      let u=a+rand()*30,v=b-(u-a)*.56
      for(let m=0;m<19;m++)rect(u+m,v+m*m*.039-m*.45,1,1+Math.round(3*Math.sin(m/6)),k%3?ink:'#163732')
     }
    }
   }
   if(!side)lantern(46,94)
  }
  for(let i=0;i<72;i++){
   let x=rand()*111,y=108+x*.18+rand()*12
   rect(x,y,10,21,ink);rect(x,y,7,1,edge)
   if(!sand)line(x,y,x+rand()*19-6,y-rand()*15,ink,2)
  }
  return c.canvas
 }
 const sides=[corner(0),corner(1)]
 return function(c,line,cx,cy){
  const still=quietMotion||PERF.done,t=still?0:time
  const drift=still?0:Math.sin(cx/270)*11
  c.save()
  const h=Math.min(118,H*.16),w=768
  for(let x=-w+((cx*-.15+t*7)%w+w)%w;x<W;x+=w)c.drawImage(fog.canvas,x,line-h*.28,w,h)
  c.globalCompositeOperation='lighter'
  const span=Math.max(240,W*.34)
  for(let j=-1;j<=Math.ceil(W/span);j++){
   const x=(j+Math.ceil(cx/span))*span-cx
   const y=((j+Math.ceil(cx/span))*91-cy*.55)%(H-line+180)
   const yy=line-90+(y+H-line+180)%(H-line+180)
   c.globalAlpha=.24;c.drawImage(light.canvas,x-115,yy-48,230,96)
  }
  c.globalCompositeOperation='source-over'
  c.imageSmoothingEnabled=false
  const size=Math.round(Math.min(288,H*.38,W*.31))
  for(let i=0;i<2;i++){
   c.save();c.translate(i?W:0,H);if(i)c.scale(-1,1)
   c.globalAlpha=W<600?.69:.88
   c.drawImage(sides[i],Math.round(-size*.035+(i?-drift:drift)),-size,size,size)
   c.restore()
  }
  c.restore()
 }
}
