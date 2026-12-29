// Offline art source. Run paintMagic() in a browser canvas to export the optional atlas.
function paintMagic(){
 const atlas=document.createElement('canvas');atlas.width=512;atlas.height=256
 const g=atlas.getContext('2d');g.imageSmoothingEnabled=false
 for(let f=0;f<2;f++)for(let id=0;id<16;id++){
  const t=document.createElement('canvas');t.width=t.height=32
  const c=t.getContext('2d'),white='#fffde3',gold='#ffca61',dark='#441f39',mint='#64ffe6',blue='#288cbb',red='#df4324'
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(x,y,u,v,col,n=1){
   let d=Math.max(1,Math.abs(u-x),Math.abs(v-y))
   for(let i=0;i<=d;i++)box(x+(u-x)*i/d,y+(v-y)*i/d,n,n,col)
  }
  function path(col,...p){for(let i=2;i<p.length;i+=2)line(p[i-2],p[i-1],p[i],p[i+1],col)}
  function star(x,y,r,col){box(x-r,y,2*r+1,1,col);box(x,y-r,1,2*r+1,col);box(x-1,y-1,3,3,white)}
  function flame(a,b,d){
   for(let i=0;i<3;i++){
    const col=[a,b,d][i]
    for(let x=2+i*5;x<30-i*2;x++){
     const h=Math.round((8-2*i)*Math.sin(Math.PI*(x-2)/(28))*(.76+.28*Math.sin(x*.73+f*3)))
     box(x,16-h,1,2*h+1,col)
    }
   }
   path(a,1,6+f*2,8,8,12,12,17,13);path(b,3,25,11,22-f,16,18);star(22,16,3,d)
  }
  if(id===0){
   for(let i=0;i<3;i++)box(9,14+i,21-3*i,1,[blue,mint,white][i])
   box(9,17,17,1,blue);line(24,17,30,14,mint)
   box(2,15,7,2,dark);box(2,15,6,1,gold);box(1,14,2,3,gold)
   for(const y of [-1,1]){line(8,16,7,16+y*5,gold,2);line(8,16+y*5,11,16+y*6,gold)}
   box(8,15,3,3,blue);box(9,15,1,2,white);star(16+f*8,14,2,white)
  }else if(id===1||id===2||id===8){
   if(id===8)flame('#5322a9','#ac66fa','#ffe7ff')
   else flame(red,'#ff902c','#ffeb77')
   if(id===1){
    box(10,11,17,10,dark);box(11,12,15,8,gold);box(12,13,13,6,'#fff3a3')
    path(red,12,16,15,14,16,18,19,14,21,18,22,15,24,15);box(23,13,1,6,red)
   }
  }else if(id===3){
   for(let s of [0,1,2]){
    let a=13+f*4,b=21-f*8
    const col=['#6c4eef88','#62cfff',white][s],w=[5,3,1][s],o=(w-1)/2
    const p=[a,0,10,12,b,11,13,22,18,21,15,31]
    for(let k=2;k<p.length;k+=2)line(p[k-2]-o,p[k-1]-o,p[k]-o,p[k+1]-o,col,w)
   }
   path('#adf5ff',12,8,23,5,21,9,29,13);path('#adf5ff',15,18,6,21,8,24,2,29)
  }else if(id===4||id===5){
   for(let y=-14;y<=14;y++){
    const x=23-Math.round(y*y/16)
    box(x,16+y,2,1,id===4?mint:'#c2b5ff')
    if(Math.abs(y)<12)box(x-2,16+y,2,1,white)
    box(x-6,16+y,1,1,id===4?blue:'#9e7adf')
   }
   star(23,14+f*4,3,white)
  }else if(id===6){
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    line(16,16,16+Math.cos(a)*(i%2?7:14),16+Math.sin(a)*(i%2?7:14),gold)
   }star(16,16,8,white)
  }else if(id===7){
   for(let i=0;i<4;i++){const y=[11,6,6,11][i];box(5+i*6,y,4,6,mint);box(6+i*6,y-2,2,4,white)}
   for(let i=-8;i<=8;i++){const y=15+Math.round(i*i/10);box(16+i,y,1,27-y-Math.floor((8-Math.abs(i))/2),mint)}
   path(white,9,22,16,16,23,22);star(16,21,2,white)
  }else if(id===9||id===10){
   for(let y=0;y<30;y++){
    const w=id===9?Math.min(11,Math.floor((30-y)*.75)):Math.min(10,Math.floor(y*.62))
    if(y<4||!w)continue
    box(16-w,y,w*2,1,gold);if(y>5&&w>2)box(18-w,y,w*2-4,1,id===9?'#9d4627':'#a92921')
   }
   path(white,9,11,16,8,23,11,16,15,9,11);path(gold,16,8,16,23,12,18,20,18)
  }else if(id===11){
   for(let i=0;i<8;i++){const a=i*.785;box(14+11*Math.cos(a),14+11*Math.sin(a),5,5,gold)}
   for(let i=0;i<64;i++)line(16+Math.cos(i*.1)*7,16+Math.sin(i*.1)*7,16+Math.cos(i*.1)*10,16+Math.sin(i*.1)*10,'#df843c',2)
   star(16,16,5,white)
  }else if(id===12){
   for(let i=0;i<4;i++)for(let x=2;x<30;x++)box(x,10+4*i+Math.sin(x*.24+f)*4,1,1,i%2?white:mint)
   star(10+f*11,16,4,white)
  }else if(id===13){
   for(let i=0;i<4;i++)for(let j=1;j<14;j++){
    let x=16+Math.cos(i*1.57+j*.09)*j,y=16+Math.sin(i*1.57+j*.09)*j
    box(x-1,y-1,3,3,'#77dd52');box(x,y,1,1,white)
   }star(16,16,4,'#b3ff80')
  }else if(id===14){
   for(let x=3;x<=30;x++){let h=Math.floor(Math.min((x-2)*.33,(31-x)*.6));box(x,16-h,1,h+1,white);box(x,17,1,h,blue)}
   path(mint,0,7,21,15,0,24)
  }else{
   box(1,15,26,2,gold);for(let j=-1;j<=1;j+=2){line(2,16+j*4,9,16,mint,2);line(22,16+j*4,30,16,white,2)}
  }
  g.drawImage(t,id%8*64,(Math.floor(id/8)+2*f)*64,64,64)
 }
 return atlas.toDataURL('image/webp',.96)
}
