const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process')
const root=path.resolve(process.argv[2]||'.'),missing=[]
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 const file=path.resolve(root,name.slice('/xiuxian1/'.length)||'index.html')
 if(!name.startsWith('/xiuxian1/')||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
  if(name!=='/favicon.ico')missing.push(name)
  res.writeHead(404);res.end();return
 }
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript','.webp':'image/webp','.mp3':'audio/mpeg'})[path.extname(file)]||'application/octet-stream')
 fs.createReadStream(file).pipe(res)
})
server.listen(0,'127.0.0.1',()=>{
 const child=spawn(process.execPath,[path.join(__dirname,'valley.cjs')],{stdio:'inherit',env:{...process.env,GAME_URL:'http://127.0.0.1:'+server.address().port+'/xiuxian1/'}})
 child.on('exit',code=>{server.close();console.log('Missing resources',missing);process.exitCode=code||missing.length?1:0})
})
