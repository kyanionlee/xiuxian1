const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');let h=fs.readFileSync(path.join(__dirname,'base/ver6.html'),'utf8');
function patch(a,b){if(!h.includes(a))throw Error('Missing '+a.slice(0,90));h=h.replace(a,b);}
patch('<body>','<body>\n'+fs.readFileSync(path.join(__dirname,'boot.html'),'utf8'));
patch("readTheme(); darkMQ.addEventListener('change', readTheme);","readTheme(); if(darkMQ.addEventListener)darkMQ.addEventListener('change',readTheme);else if(darkMQ.addListener)darkMQ.addListener(readTheme);");
patch('山 海 纪 · 同行篇','山 海 纪 · 战斗传承篇 v1.3.0');
patch('全新交互奇遇','地域奇遇');
// The journey extension used the same name as the original skill reward function.
const j=h.indexOf('/* 山海同行:');h=h.slice(0,j)+h.slice(j).replace(/\bgrant\(/g,'grantSupply(');
patch("const SHANHAI_VERSION = '1.2.0';",fs.readFileSync(path.join(__dirname,'trees.js'),'utf8')+"\nconst SHANHAI_VERSION = '1.3.0';");
patch("const lv = k => (P && P.sk[k]) || 0;","const lv = k => (P && (P.sk[k] || P.sk[P.cls+'_'+k])) || 0;");
patch("if (dP > far && !e.boss && !e.elite)","if (dP > far && !e.toCore && !e.boss && !e.elite)");
patch("if(e.boss&&e.cc<.6&&e.charge<=0)","if(e.boss&&!e.bossV7&&e.cc<.6&&e.charge<=0)");
patch('c.globalAlpha=.43;c.fillStyle=terrainPatterns[scene]','c.globalAlpha=settings.clearBattle?.2:.43;c.fillStyle=terrainPatterns[scene]');
patch('c.globalAlpha=.82;c.drawImage(sceneryArt','c.globalAlpha=settings.clearBattle?.28:.82;c.drawImage(sceneryArt');
patch('for (const b of ebullets){ c.globalAlpha = 0.3; c.fillStyle = C.violet;', 'for (const b of ebullets){ c.globalAlpha = 0.3; c.fillStyle = b.color || C.violet;');
patch('if(s.clock>=s.hazardAt){','if(s.clock>=s.hazardAt&&!enemies.some(e=>e.bossV7&&!e.dead)){');
patch("for (const t of texts){ c.globalAlpha = 1 - t.t / 0.7; c.fillStyle = t.heal ? C.jade : t.crit ? C.gold : C.ink; if (t.crit) c.font = '700 16px \"Noto Serif SC\", serif'; c.fillText(t.v, t.x, t.y - t.t * 30); if (t.crit) c.font = '700 13px \"Noto Serif SC\", serif'; }","for(const t of texts)drawDamageV7(t);");
patch('showTitle();\nrequestAnimationFrame(frame);',fs.readFileSync(path.join(__dirname,'combat.js'),'utf8')+'\nshowTitle();\nrequestAnimationFrame(frame);');
// v1.6.1：灵气结晶阴影模糊在大屏上极耗性能，统一关闭。
patch('c.shadowBlur=settings.clearBattle?0:9','c.shadowBlur=0');
patch('</style>',['style.css','readability.css'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+'\n</style>');
patch('showTitle();\nrequestAnimationFrame(frame);',['guide.js','ux.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+'\nshowTitle();\nwindow.gameBootReady();\nrequestAnimationFrame(frame);');
patch("const SHANHAI_VERSION = '1.3.0';","const SHANHAI_VERSION = '1.4.0';");
patch('战斗传承篇 v1.3.0','问道篇 v1.4.0');
patch('showTitle();\nwindow.gameBootReady();',fs.readFileSync(path.join(__dirname,'karma.js'),'utf8')+'\nshowTitle();\nwindow.gameBootReady();');
// v1.5.0 配乐模块（Claude）：放在 karma.js 之后，曲目文件在仓库 assets/music/。
patch('showTitle();\nwindow.gameBootReady();',fs.readFileSync(path.join(__dirname,'music.js'),'utf8')+'\nshowTitle();\nwindow.gameBootReady();');
patch("const SHANHAI_VERSION = '1.4.0';","const SHANHAI_VERSION = '1.5.0';");
patch('问道篇 v1.4.0','问道篇 v1.5.0');
// v1.5.1 修复（Claude）：召唤数量逐重增长、页面重绘保留滚动与折叠状态。
patch('showTitle();\nwindow.gameBootReady();',fs.readFileSync(path.join(__dirname,'fixes.js'),'utf8')+'\nshowTitle();\nwindow.gameBootReady();');
patch("const SHANHAI_VERSION = '1.5.0';","const SHANHAI_VERSION = '1.5.1';");
patch('问道篇 v1.5.0','问道篇 v1.5.1');
patch('const ARTX = {};',fs.readFileSync(path.join(__dirname,'assets.js'),'utf8')+'\nconst ARTX = {};');
patch('  im.src = src; return im;','  deferBattleArt(im,src); return im;');
for(const name of ['spriteAtlas','monsterArt','terrainArt','sceneryArt']){
  const re=new RegExp(name+"\\.src='(assets/[^']+)';");
  if(!re.test(h))throw Error('Missing external art '+name);
  h=h.replace(re,(_,url)=>`deferBattleArt(${name},'${url}');`);
}
patch('function startStage(node){','function startStage(node){\nloadBattleArt();');
// v1.6.0（Claude）：轻功、轻功联动、鸣钟赏、试玩反馈修正、更新公告；依次注入，notice.js 必须最后。
for(const f of ['qinggong.js','dasharts.js','rush.js','feedback.js','mobile-polish.js','v161.js','v162.js','ult.js','ult-art.js','lure20.js','notice.js'])patch('showTitle();\nwindow.gameBootReady();',fs.readFileSync(path.join(__dirname,f),'utf8')+'\nshowTitle();\nwindow.gameBootReady();');
patch("const SHANHAI_VERSION = '1.5.1';","const SHANHAI_VERSION = '1.6.0';");
patch('问道篇 v1.5.1','问道篇 v1.6.0');
// v1.6.1（Claude）：v161.js 在 mobile-polish.js 之后、notice.js 之前注入（见上面的列表）。
patch("const SHANHAI_VERSION = '1.6.0';","const SHANHAI_VERSION = '1.6.1';");
patch('问道篇 v1.6.0','问道篇 v1.6.1');
// v1.6.2（Claude）：v162.js；炼器师上限 +7 → +8（每次 +2 不浪费）。
patch('if (!it || it.lvl >= 7) return;\n      it.lvl = Math.min(7, it.lvl + 2);','if (!it || it.lvl >= 8) return;\n      it.lvl = Math.min(8, it.lvl + 2);');
patch('炼器师：炼器一次 +2 重，上限 +7。','炼器师：炼器一次 +2 重，上限 +8。');
patch("const SHANHAI_VERSION = '1.6.1';","const SHANHAI_VERSION = '1.6.2';");
patch('问道篇 v1.6.1','问道篇 v1.6.2');
// v1.6.3（Claude）：lure20.js 二十层引妖；Codex 大招 / 首领特效美术（ult-art.js）。
patch("const SHANHAI_VERSION = '1.6.2';","const SHANHAI_VERSION = '1.6.3';");
patch('问道篇 v1.6.2','问道篇 v1.6.3');
if(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]{100}/.test(h))throw Error('Embedded image in output');
for(const match of h.matchAll(/assets\/[a-z0-9-]+\.webp/g))if(!fs.existsSync(path.join(root,match[0])))throw Error('Missing '+match[0]);
const icons=fs.readFileSync(path.join(__dirname,'icons.js'),'utf8').replace('__ICON_MANIFEST__',JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'icon-manifest.json'),'utf8'))));
patch('showTitle();\nwindow.gameBootReady();',icons+'\nshowTitle();\nwindow.gameBootReady();');
h=h.replaceAll('${s.icon}','${skillIcon(s)}').replaceAll('${itemGlyph(it)}','${itemArt(it)}').replaceAll('${mapIcon(n.type,x,y)}','${paintedMapIcon(n.type,x,y)}');
patch('<h3>${it.icon} · ${it.name}</h3>','<h3>${iconMarkup("supply_"+k,it.icon)} ${it.name}</h3>');
patch('<h3>${SK[k].name}</h3>','<h3>${skillIcon(SK[k])} ${SK[k].name}</h3>');
patch('</style>',fs.readFileSync(path.join(__dirname,'icons.css'),'utf8')+'\n</style>');
patch('</style>',fs.readFileSync(path.join(__dirname,'mobile-polish.css'),'utf8')+'\n</style>');
for(const url of Object.values(JSON.parse(fs.readFileSync(path.join(__dirname,'icon-manifest.json'),'utf8'))))if(!fs.existsSync(path.join(root,url)))throw Error('Missing icon '+url);
h=require(path.join(__dirname,'hd-build.cjs'))(h);
// Keep boot feedback inline; browser caches the rest by content hash.
const from=h.lastIndexOf('<script>'),end=h.indexOf('</script>',from)
if(from<0||end<0||!h.slice(from,end).includes('window.gameBootReady();'))throw Error('main script not found')
const code=h.slice(from+8,end)
const digest=require('node:crypto').createHash('sha256').update(code).digest('hex').slice(0,12)
for(const key of ['town','academy','qin','herbs','grove','shrine','chamber','warden'])if(!fs.existsSync(path.join(root,'assets','hd',key+'.webp')))throw Error('Missing town art '+key)
const bundle='assets/game.js'
fs.writeFileSync(path.join(root,bundle),code)
h=h.slice(0,from)+'<script src="'+bundle+'?v='+digest+'">'+h.slice(end)
fs.writeFileSync(path.join(root,'index.html'),h);console.log('Built',Buffer.byteLength(h));



