const {chromium}=require('playwright'),path=require('path'),url=require('url'),assert=require('assert')
require('./setup.cjs')('panels');
;(async()=>{const b=await chromium.launch({...(process.env.PLAYWRIGHT_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH}:{channel:'chrome'})});try{
for(const [width,height] of [[320,568],[390,844],[1280,720]]){
const p=await b.newPage({viewport:{width,height},hasTouch:true}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(url.pathToFileURL(path.resolve(__dirname,'../../index.html')).href)
const ev=s=>p.evaluate(s),tap=s=>p.locator(s).first().tap({timeout:2500}),act=a=>tap('[data-act="'+a+'"]:visible'),snap=async n=>{await p.waitForTimeout(120);await p.screenshot({path:path.join(__dirname,'../../test-results/panels',width+n+'.jpg'),quality:91})}
await ev("setupSel.cls='jian';newRun('jian',0);P.stones=999;P.treePoints=4;showMap();P.bag=Array.from({length:16},()=>genItem('armor',0,0));showBag(showMap)")
await act('selBag');await snap('bag');await act('j-lock');assert(await ev("P.bag[0].locked&&overlay.querySelector('[data-act=sell]').disabled"))
await tap('.hd-fold summary');await act('j-salvage');await act('j-salvage-go');assert.equal(await ev('P.bag.length'),1);await act('j-undo');assert.equal(await ev('P.bag.length'),16)
await act('selBag');await act('equip');await act('j-supplies');await tap('nav button:nth-child(3)');await act('j-bag');await act('bagback')
await ev("openShop({id:'0-0'})");await tap('.hd-shelf button:nth-child(7)');await snap('shop')
const cost=await ev("SHOP.goods[6].price")
await act('buy');assert(await ev("SHOP.goods[6].sold&&P.treePoints===5&&P.stones==="+(999-cost)))
await act('reroll-shop');await act('bag');await act('bagback');assert.equal(await ev('state'),'shop')
await ev('showTree(showMap)');await snap('tree');await act('v7-learn');assert.equal(await ev('P.treePoints'),4)
await tap('nav button:nth-child(2)');await tap('.supply-grid .hd-tile:nth-child(2)');await snap('pass');await act('v7-learn');assert.equal(await ev('P.treePoints'),3)
await tap('nav button:nth-child(3)');await snap('lore');await act('v7-tree-back')
await ev('pendingLv=1;openLevelUp(showMap)');await snap('level');await act('lv')
console.log(width,await ev('state'),errors);assert(!errors.length)
await p.close()
}
}finally{await b.close()}})()
