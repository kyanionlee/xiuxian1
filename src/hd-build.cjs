// Apply to the in-memory build; fail loudly if an upstream hook changes.
module.exports=function(h){
 const fs=require('fs'),path=require('path')
 function edit(a,b){if(!h.includes(a))throw Error('HD hook missing '+a);h=h.replace(a,()=>b)}
 edit('drawGround(camX, camY, P.scene);','hdView.begin(c,camX,camY,P.scene);drawGround(camX, camY, P.scene);')
 edit('const c=ctx,colors=artColors[scene]||artColors.bamboo;c.save();','const c=ctx,colors=artColors[scene]||artColors.bamboo;c.save();if(!hdView.active||!P||!STAGE||MENU_STATES.includes(state)){')
 edit('// Enemy danger indicators are drawn LAST','}\n // Enemy danger indicators are drawn LAST')
 edit('  drawPlayer();\n  for (const w of swords)', '  drawPlayer(P);\n  for (const w of swords)')
 edit('c.setTransform(DPR,0,0,DPR,-camX*DPR,-camY*DPR);','if(worldT)c.setTransform(worldT);else c.setTransform(DPR,0,0,DPR,-camX*DPR,-camY*DPR);')
 edit('const sx = e.x - camX, sy = e.y - camY;', 'const sx = e.x - camX, sy = hdView.project(e.y - camY);')
 edit('<div class="battle-settings">', '<div class="battle-settings">${btn("v7-hd","视角："+(settings.hdView===false?"俯视":"斜侧"),null,"ghost")}')
 edit("if(a==='v7-tree'){","if(a==='v7-hd'){settings.hdView=settings.hdView===false;persist();optionsV7();}else if(a==='v7-tree'){")
 edit('c.strokeText(label,a.x,a.y-30);c.fillText(label,a.x,a.y-30);','hdView.intent(c,a,label);')
 edit('if(e.flash>0)c.globalAlpha=.65;c.drawImage(monsterArt','if(e.flash>0)c.globalAlpha=.65;if(!hdView.pose(e,size))c.drawImage(monsterArt')
 edit("v:a.label || '妖术', t:0, crit:true","v:a.label || '妖术', t:0, crit:true, hdCast:true")
 edit("after?'#fff0ad66'","after?'#fff0ad24'")
 edit('</style>',fs.readFileSync(path.join(__dirname,'hd-menu.css'),'utf8')+'</style>')
 edit('</style>',fs.readFileSync(path.join(__dirname,'hd-panels.css'),'utf8')+'</style>')
 edit('</style>',fs.readFileSync(path.join(__dirname,'hd-story.css'),'utf8')+'</style>')
 edit('e.hp -= d; e.flash = 0.1;', 'e.hp -= d; e.flash = 0.1; swordSpirit.onHit(crit);')
 edit('aoe(s.x, s.y, s.r, s.dmg, 120, s.cat, s.stun ? { stun:s.stun } : null);',
      'swordSpirit.strike(s,()=>aoe(s.x, s.y, s.r, s.dmg, 120, s.cat, s.stun ? { stun:s.stun } : null));')
 require('./beast-build.cjs')(edit)
 const mods=['hd-player.js','hd-scenery.js','hd-stage.js','hd-magic.js','hd-town.js','hd-menu.js','hd-panels.js','hd-story.js','jianyi.js','beast.js','warden.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n').replace('/*QIN_ROOM*/',()=>fs.readFileSync(path.join(__dirname,'qin.js'),'utf8')).replace('/*VALLEY*/',()=>fs.readFileSync(path.join(__dirname,'valley.js'),'utf8')).replace('__PACK__',JSON.stringify(require('./beast.json'))).replace('__JIAN_CONFIG__',JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'jianyi.json'),'utf8'))))
 edit('showTitle();\nwindow.gameBootReady();',mods+'\nshowTitle();\nwindow.gameBootReady();')
 return h
}







