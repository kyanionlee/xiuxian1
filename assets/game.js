
const $ = id => document.getElementById(id);
const cvs = $('c'), ctx = cvs.getContext('2d'), overlay = $('overlay');
let W = 0, H = 0, DPR = 1;
function resize(){
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
  cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
}
addEventListener('resize', resize); resize();

const C = {};
const darkMQ = matchMedia('(prefers-color-scheme: dark)');
function readTheme(){
  const s = getComputedStyle(document.documentElement);
  for (const k of ['bg','ink','jade','gold','cinnabar','spirit','stone','violet','rose','wood']) C[k] = s.getPropertyValue('--' + k).trim();
  C.dark = darkMQ.matches; C.bone = '#f1eadb'; C.pale = '#a9bfa2';
  C.rar = [C.stone, C.jade, C.spirit, C.violet, C.gold];
}
readTheme(); if(darkMQ.addEventListener)darkMQ.addEventListener('change',readTheme);else if(darkMQ.addListener)darkMQ.addListener(readTheme);

const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const fmt = t => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function hash(i, j){ const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };
const pct = v => Math.round(v * 100) + '%';

/* ========== 永久存档（轮回殿） ========== */
const META_KEY = 'yjwx-meta-v4', RUN_KEY = 'yjwx-run-v4';
let META = { pts:0, up:{}, sects:{ jian:true }, best:0, runs:0, wins:0, maxJie:0, sfx:true, bgm:true, muted:false, lastSect:'jian', lastJie:0 };
try {
  const s = JSON.parse(localStorage.getItem(META_KEY) || 'null');
  if (s) META = Object.assign(META, s);
  else {
    const old = JSON.parse(localStorage.getItem('yjwx-meta-v3') || 'null');
    if (old){
      const refund = (old.scenes && old.scenes.desert ? 15 : 0) + (old.scenes && old.scenes.underworld ? 25 : 0);
      Object.assign(META, { pts:(old.pts || 0) + refund, up:old.up || {}, sects:Object.assign({ jian:true }, old.sects || {}),
        runs:old.runs || 0, wins:0, sfx:old.sfx !== false, bgm:old.bgm !== false, muted:!!old.muted });
    }
  }
} catch (e) {}
function saveMeta(){ try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (e) {} }

const UPS = {
  hp:     { name:'根骨',     max:5, base:3,  eff:l => `初始气血 +${15 * l}` },
  atk:    { name:'灵根',     max:5, base:4,  eff:l => `所有伤害 +${6 * l}%` },
  spd:    { name:'轻身',     max:5, base:3,  eff:l => `移动速度 +${5 * l}%` },
  xp:     { name:'慧根',     max:5, base:3,  eff:l => `修为获取 +${8 * l}%` },
  luck:   { name:'福缘',     max:5, base:4,  eff:l => `初始机缘 +${2 * l}` },
  pick:   { name:'聚气',     max:3, base:2,  eff:l => `拾取范围 +${15 * l}%` },
  regen:  { name:'长生',     max:3, base:5,  eff:l => `每秒回复气血 +${(0.3 * l).toFixed(1)}` },
  stones: { name:'家底',     max:3, base:4,  eff:l => `开局灵石 +${40 * l}` },
  attr:   { name:'先天',     max:3, base:6,  eff:l => `开局属性点 +${2 * l}` },
  reroll: { name:'天命',     max:3, base:5,  eff:l => `突破时可重新推演 ${l} 次` },
  revive: { name:'神念推演', max:2, base:15, eff:l => `陨落后复生 ${l} 次` },
};
const upLv = k => META.up[k] || 0;
const upCost = k => UPS[k].base * (upLv(k) + 1);

/* ========== 宗门 ========== */
const SECTS = {
  jian:    { name:'青云剑宗', path:'剑修', start:'sword',  weapon:'jian',  cost:0,  perk:'兵器与法宝伤害 +15%，暴击 +5%', st:{ wdmg:0.15, crit:0.05 }, fav:['sword','spear','bow','blade'], robe:'jade',     head:'bun' },
  fu:      { name:'天符宗',   path:'法修', start:'fire',   weapon:'shan',  cost:8,  perk:'功法冷却 -15%，修为获取 +10%', st:{ cd:0.15, xp:0.1 }, fav:['fire','thunder','ice','meteor','wind','mind'], robe:'gold', head:'crown' },
  jingang: { name:'金刚寺',   path:'体修', start:'fist',   weapon:'chui',  cost:12, perk:'气血 +60，减伤 +15%，气血越满伤害越高', st:{ hp:60, armor:0.15, regen:0.5, spd:-0.05 }, flags:{ body:true }, fav:['fist','staff','aura','wood','body'], robe:'cinnabar', head:'bald' },
  youming: { name:'幽冥宗',   path:'魂修', start:'banner', weapon:'ling',  cost:15, perk:'斩妖积累魂力，伤害最多 +50%，击杀有几率回血', st:{ hp:-20 }, flags:{ soul:true }, fav:['banner','drain','seal'], robe:'violet', head:'hood' },
  baihua:  { name:'百花谷',   path:'医修', start:'wood',   weapon:'shan',  cost:15, perk:'每秒回复 +1.5，治疗效果 +50%，闪避 +5%', st:{ regen:1.5, heal:0.5, dodge:0.05 }, fav:['wood','wind','beast','gather'], robe:'rose', head:'flower' },
  tianyin: { name:'天音阁',   path:'乐修', start:'sonic',  weapon:'qin',   cost:18, perk:'作用范围 +20%，冷却 -10%，琴音附带减速', st:{ area:0.2, cd:0.1 }, flags:{ music:true }, fav:['sonic','aura','ice','shen'], robe:'spirit', head:'crown' },
  wanyao:  { name:'万妖山',   path:'妖修', start:'beast',  weapon:'dao',   cost:20, perk:'灵兽伤害 +60%，吸血 3%，移动速度 +8%', st:{ pet:0.6, lifesteal:0.03, spd:0.08 }, fav:['beast','fist','blood'], robe:'stone', head:'ears' },
  xuesha:  { name:'血煞宗',   path:'魔修', start:'drain',  weapon:'dao',   cost:20, perk:'伤害 +25%，吸血 5%，但气血不会自然回复', st:{ dmg:0.25, lifesteal:0.05 }, flags:{ noRegen:true }, fav:['drain','blood','meteor','heart'], robe:'cinnabar', head:'hood' },
  tianji:  { name:'天机阁',   path:'阵修', start:'seal',   weapon:'qiang', cost:25, perk:'机缘 +8，坊市九折，奇遇更易成功', st:{ luck:8 }, flags:{ tianji:true }, fav:['seal','luck','thunder','shen'], robe:'gold', head:'bun' },
};

/* ========== 章节 / 秘境 ========== */
const CHAPTERS = [
  { scene:'bamboo',     name:'青竹林',   title:'第一章' },
  { scene:'desert',     name:'古战场',   title:'第二章' },
  { scene:'underworld', name:'幽冥鬼域', title:'第三章' },
];
const SCENES = {
  bamboo:     { tint:'jade',   ta:0.06 },
  desert:     { tint:'gold',   ta:0.12 },
  underworld: { tint:'violet', ta:0.13 },
};
const ROSTER = {
  bamboo:     { chase:'imp',   fast:'wolf',   swarm:'bat',     tank:'golem',       ranged:'wisp',    elite:'tree',
                bosses:['bear','fox'], bossNames:['熊罴精','赤狐大妖'] },
  desert:     { chase:'skel',  fast:'scorp',  swarm:'vulture', tank:'armorcorpse', ranged:'archer',  elite:'general',
                bosses:['general','drought'], bossNames:['骨魔将','旱魃'] },
  underworld: { chase:'ghost', fast:'hound',  swarm:'flame',   tank:'zombie',      ranged:'wuchang', elite:'bull',
                bosses:['wuchang','demon'], bossNames:['黑白无常','鬼王'] },
};
const SKIN_NAME = { imp:'小妖', wolf:'狼妖', bat:'蝠妖', golem:'石傀', wisp:'狐火', tree:'树精', skel:'骷髅兵', scorp:'沙蝎',
  vulture:'秃鹫', armorcorpse:'铜甲尸', archer:'阴兵弓手', general:'将军尸', ghost:'游魂', hound:'恶鬼', flame:'鬼火', zombie:'僵尸',
  wuchang:'勾魂使', bull:'牛头' };
const BEH = {
  chase:  { r:10, hp:12,   spd:58,  dmg:8,  xp:1,  mass:1 },
  fast:   { r:10, hp:10,   spd:100, dmg:7,  xp:1,  mass:0.8 },
  swarm:  { r:8,  hp:7,    spd:125, dmg:5,  xp:1,  mass:0.5, wobble:true },
  tank:   { r:17, hp:70,   spd:38,  dmg:15, xp:4,  mass:3 },
  ranged: { r:9,  hp:22,   spd:70,  dmg:6,  xp:2,  mass:0.8, ranged:true },
  elite:  { r:24, hp:260,  spd:40,  dmg:18, xp:12, mass:8, elite:true },
  boss:   { r:36, hp:5000, spd:54,  dmg:26, xp:40, mass:20, boss:true },
};
const AFX = {
  fast:  { n:'疾', desc:'速度极快' },
  tough: { n:'坚', desc:'血量翻倍' },
  vamp:  { n:'噬', desc:'击中你时回血' },
  split: { n:'裂', desc:'死后分裂' },
  bomb:  { n:'爆', desc:'死后自爆' },
  frost: { n:'寒', desc:'击中你时减速' },
};
/* ========== 音效 ========== */
const SFX = { ctx:null, master:null, bgmGain:null, noise:null, last:{}, pickN:0 };
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760];
function audioInit(){
  if (SFX.ctx){ if (SFX.ctx.state === 'suspended') SFX.ctx.resume(); return; }
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = SFX.ctx = new A();
    SFX.master = c.createGain(); SFX.master.connect(c.destination);
    SFX.bgmGain = c.createGain(); SFX.bgmGain.gain.value = 0.4; SFX.bgmGain.connect(SFX.master);
    const b = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    SFX.noise = b; applyMute();
  } catch (e) { SFX.ctx = null; }
}
function applyMute(){ if (SFX.master) SFX.master.gain.value = META.muted ? 0 : 0.5; $('muteBtn').textContent = META.muted ? '✕' : '♪'; }
function tone(f, dur, o = {}){
  const c = SFX.ctx, t = o.at || c.currentTime, osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + (o.attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o.dest || SFX.master); osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(dur, vol, ftype, f, f2, at){
  const c = SFX.ctx, t = at || c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = SFX.noise; fl.type = ftype; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(SFX.master); s.start(t); s.stop(t + dur);
}
const GAP = { qin:0.15, bell:0.2, coin:0.05, hit:0.05, pick:0.035, kill:0.06, sword:0.07, fire:0.1, boom:0.09, thunder:0.1, shoot:0.15, punch:0.08, arrow:0.08, ice:0.12, wind:0.15, slam:0.12, swing:0.12, heal:0.3, stone:0.05 };
function sfx(name){
  if (!SFX.ctx || META.muted || !META.sfx) return;
  const now = SFX.ctx.currentTime;
  if (GAP[name] && now - (SFX.last[name] || 0) < GAP[name]) return;
  SFX.last[name] = now;
  switch (name){
    case 'hit': noise(0.05, 0.1, 'bandpass', 1800); break;
    case 'kill': tone(rand(420, 620), 0.09, { type:'triangle', vol:0.07, slide:0.5 }); break;
    case 'pick': SFX.pickN = (SFX.pickN + 1) % PENTA.length; tone(PENTA[SFX.pickN], 0.08, { vol:0.06 }); break;
    case 'stone': tone(1760, 0.06, { type:'triangle', vol:0.05 }); tone(2349, 0.08, { vol:0.04, at:now + 0.04 }); break;
    case 'sword': noise(0.14, 0.12, 'bandpass', 4000, 900); break;
    case 'punch': noise(0.08, 0.2, 'lowpass', 900, 200); tone(110, 0.1, { vol:0.15, slide:0.5 }); break;
    case 'swing': noise(0.25, 0.12, 'bandpass', 600, 2400); break;
    case 'arrow': tone(1200, 0.06, { type:'triangle', vol:0.05, slide:0.4 }); break;
    case 'ice': [0, 0.03].forEach(d => tone(2637 - d * 3000, 0.15, { vol:0.04, at:now + d })); break;
    case 'wind': noise(0.4, 0.08, 'bandpass', 500, 1500); break;
    case 'slam': tone(60, 0.4, { vol:0.3, slide:0.5 }); noise(0.3, 0.2, 'lowpass', 800, 80); break;
    case 'heal': [4, 7].forEach((n, i) => tone(PENTA[n], 0.4, { vol:0.05, at:now + i * 0.08 })); break;
    case 'fire': tone(330, 0.12, { type:'triangle', vol:0.06, slide:1.6 }); break;
    case 'boom': noise(0.3, 0.22, 'lowpass', 1400, 120); break;
    case 'thunder': noise(0.45, 0.3, 'lowpass', 4000, 150); tone(70, 0.3, { type:'square', vol:0.07, slide:0.6 }); break;
    case 'hurt': tone(170, 0.2, { type:'square', vol:0.12, slide:0.45 }); break;
    case 'shoot': tone(700, 0.12, { vol:0.05, slide:0.6 }); break;
    case 'level': [0,2,4,5,7].forEach((n, i) => tone(PENTA[n] * 0.5, 0.5, { type:'triangle', vol:0.12, at:now + i * 0.07 })); break;
    case 'evo': [0,2,4,5,7,9].forEach((n, i) => { tone(PENTA[n], 0.7, { type:'triangle', vol:0.1, at:now + i * 0.06 }); tone(PENTA[n] * 2, 0.5, { vol:0.04, at:now + i * 0.06 }); }); break;
    case 'boss': tone(98, 3, { vol:0.28, slide:0.92, attack:0.01 }); tone(98 * 2.76, 2, { vol:0.1 }); tone(98 * 5.4, 1.2, { vol:0.05 }); noise(0.5, 0.15, 'lowpass', 300); break;
    case 'drum': [0, 0.18, 0.36].forEach(d => { tone(90, 0.25, { vol:0.25, slide:0.5, at:now + d }); noise(0.08, 0.08, 'lowpass', 500, 0, now + d); }); break;
    case 'chest': [4,5,7,9].forEach((n, i) => tone(PENTA[n], 0.3, { vol:0.08, at:now + i * 0.05 })); break;
    case 'event': [2,4,7].forEach((n, i) => tone(PENTA[n] * 0.5, 0.9, { type:'triangle', vol:0.1, at:now + i * 0.12 })); break;
    case 'win': [0,2,4,7,9].forEach((n, i) => tone(PENTA[n] * 0.5, 1.4, { type:'triangle', vol:0.12, at:now + i * 0.18 })); break;
    case 'lose': [7,5,4,2,0].forEach((n, i) => tone(PENTA[n] * 0.25, 1.2, { type:'triangle', vol:0.12, at:now + i * 0.22 })); break;
    case 'qin': { const base = [196, 220, 261.63, 293.66, 329.63][Math.floor(Math.random() * 5)]; [1, 1.5, 2].forEach((m, i) => tone(base * m, 1.1, { type:'triangle', vol:0.07, at:now + i * 0.03, slide:0.995, attack:0.003 })); break; }
    case 'bell': tone(1318.5, 0.9, { vol:0.06 }); tone(1318.5 * 2.76, 0.5, { vol:0.025 }); break;
    case 'coin': tone(2093, 0.05, { type:'triangle', vol:0.05 }); tone(2637, 0.12, { vol:0.04, at:now + 0.05 }); break;
    case 'equip': noise(0.08, 0.12, 'highpass', 2500); tone(660, 0.15, { type:'triangle', vol:0.08, at:now + 0.04 }); break;
    case 'fail': tone(220, 0.3, { type:'square', vol:0.08, slide:0.7 }); tone(165, 0.4, { type:'square', vol:0.06, at:now + 0.15, slide:0.7 }); break;
    case 'click': tone(880, 0.05, { type:'triangle', vol:0.06 }); break;
  }
}
// 古筝风背景乐：每个秘境用不同调式
const BGM_SCALES = {
  bamboo:     { notes:[146.83,164.81,185,220,246.94,293.66,329.63,369.99,440,493.88,587.33,659.25], step:0.32, p:0.6, drone:73.42 },
  desert:     { notes:[110,130.81,146.83,164.81,196,220,261.63,293.66,329.63,392,440,523.25], step:0.4, p:0.55, drone:55 },
  underworld: { notes:[82.41,98,110,123.47,146.83,164.81,196,220,246.94,293.66,329.63], step:0.5, p:0.45, drone:41.2 },
};
const bgm = { next:0, idx:6, beat:0 };
function pluck(f, at, vol){
  tone(f * 1.012, 1.8, { type:'triangle', vol, at, dest:SFX.bgmGain, slide:0.988, attack:0.003 });
  tone(f * 2, 0.6, { vol:vol * 0.35, at, dest:SFX.bgmGain, attack:0.003 });
}
function bgmTick(){
  if (!SFX.ctx || META.muted || !META.bgm || state !== 'play') return;
  const c = SFX.ctx, sc = BGM_SCALES[P.scene], N = sc.notes;
  if (bgm.next < c.currentTime) bgm.next = c.currentTime + 0.05;
  while (bgm.next < c.currentTime + 0.3){
    const t = bgm.next;
    if (bgm.beat % 32 === 0) tone(sc.drone, 7, { vol:0.07, at:t, dest:SFX.bgmGain, attack:0.8 });
    if (bgm.beat % 16 === 8 && Math.random() < 0.4){
      for (let i = 0; i < 4; i++) pluck(N[Math.min(N.length - 1, bgm.idx + i)], t + i * 0.06, 0.06);
    } else if (Math.random() < sc.p){
      bgm.idx = Math.max(2, Math.min(N.length - 1, bgm.idx + pick([-2, -1, -1, 0, 1, 1, 2])));
      pluck(N[bgm.idx], t, 0.09);
      if (Math.random() < 0.15) pluck(N[bgm.idx] / 2, t, 0.06);
    }
    bgm.beat++; bgm.next += sc.step;
  }
}

/* ========== 输入 ========== */
const keys = {};
let joy = null;
addEventListener('keydown', e => { keys[e.code] = true; onKey(e); });
addEventListener('keyup', e => { keys[e.code] = false; });
cvs.addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  joy = { id:e.pointerId, ox:e.clientX, oy:e.clientY, x:e.clientX, y:e.clientY };
  cvs.setPointerCapture(e.pointerId);
});
cvs.addEventListener('pointermove', e => { if (joy && e.pointerId === joy.id){ joy.x = e.clientX; joy.y = e.clientY; } });
const endJoy = e => { if (joy && e.pointerId === joy.id) joy = null; };
cvs.addEventListener('pointerup', endJoy); cvs.addEventListener('pointercancel', endJoy);
function inputVec(){
  if (joy){
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
    if (d > 6){ const m = Math.min(1, d / 50); return { x:dx / d * m, y:dy / d * m }; }
  }
  let x = 0, y = 0;
  if (keys.KeyA || keys.ArrowLeft) x--; if (keys.KeyD || keys.ArrowRight) x++;
  if (keys.KeyW || keys.ArrowUp) y--; if (keys.KeyS || keys.ArrowDown) y++;
  const d = Math.hypot(x, y); return d ? { x:x / d, y:y / d } : { x:0, y:0 };
}

/* ========== 运行状态 ========== */
let state = 'title', P = null, RUN = null, STAGE = null;
let enemies = [], projs = [], orbs = [], fx = [], texts = [], swords = [], ebullets = [], zones = [], strikes = [], allies = [], marks = [], beams = [], waves = [], loot = [];
let time = 0, spawnAcc = 0, pendingLv = 0, shake = 0, curOpts = [];

/* ========== 属性 ========== */
const ATTRS = {
  gen:    { name:'根骨', icon:'骨', desc:'气血 +12，回复 +0.12/秒，减伤 +0.5%', st:{ hp:12, regen:0.12, armor:0.005 } },
  ling:   { name:'灵力', icon:'灵', desc:'所有伤害 +4%', st:{ dmg:0.04 } },
  shenfa: { name:'身法', icon:'影', desc:'移速 +3%，闪避 +0.8%', st:{ spd:0.03, dodge:0.008 } },
  wu:     { name:'悟性', icon:'悟', desc:'修为获取 +4%，冷却 -1.5%', st:{ xp:0.04, cd:0.015 } },
  shi:    { name:'神识', icon:'识', desc:'范围 +3%，拾取 +5%，暴击 +0.6%', st:{ area:0.03, pick:0.05, crit:0.006 } },
  fu:     { name:'福缘', icon:'缘', desc:'机缘 +1（暴击、掉宝、奇遇成功率）', st:{ luck:1 } },
};
const STATN = { hp:'气血', regen:'回复/秒', spd:'移速', dmg:'伤害', wdmg:'兵器法宝伤害', gdmg:'功法伤害', crit:'暴击', critDmg:'暴击伤害', cd:'冷却缩减',
  area:'范围', pick:'拾取范围', xp:'修为获取', luck:'机缘', armor:'减伤', dodge:'闪避', lifesteal:'吸血', thorns:'反伤', heal:'治疗效果', pet:'灵兽伤害' };
const PCT = new Set(['spd','dmg','wdmg','gdmg','crit','critDmg','cd','area','pick','xp','armor','dodge','lifesteal','heal','pet']);
function statText(k, v){ return `${STATN[k]} ${v >= 0 ? '+' : ''}${PCT.has(k) ? Math.round(v * 1000) / 10 + '%' : (Math.round(v * 10) / 10)}`; }

function recalc(){
  const b = { hp:100, regen:0, spd:0, dmg:0, wdmg:0, gdmg:0, crit:0.03, critDmg:0, cd:0, area:0, pick:0, xp:0, luck:5, armor:0, dodge:0, lifesteal:0, thorns:0, heal:0, pet:0 };
  const add = (o, m = 1) => { if (!o) return; for (const k in o) if (k in b) b[k] += o[k] * m; };
  const u = upLv;
  add({ hp:15 * u('hp'), dmg:0.06 * u('atk'), spd:0.05 * u('spd'), xp:0.08 * u('xp'), luck:2 * u('luck'), pick:0.15 * u('pick'), regen:0.3 * u('regen') });
  add(SECTS[P.sect].st);
  for (const k in ATTRS) add(ATTRS[k].st, P.attr[k] || 0);
  for (const k in P.sk) if (SK[k].cat === 'p') add(SK[k].st, P.sk[k]);
  if (P.evo.aura) add({ armor:0.3 }); if (P.evo.wood) add({ regen:2 });
  for (const s in P.eq){ const it = P.eq[s]; if (it) add(itemStats(it)); }
  add(P.bonus);
  const f = SECTS[P.sect].flags || {}, old = P.st && P.st.maxHp;
  P.st = { maxHp:Math.max(30, Math.round(b.hp)), regen:b.regen, speed:150 * Math.max(0.5, 1 + b.spd), dmg:1 + b.dmg, wMul:1 + b.wdmg, gMul:1 + b.gdmg,
    crit:Math.min(0.75, b.crit + b.luck * 0.003), critMul:1.6 + b.critDmg, cdMul:Math.max(0.35, 1 - b.cd), area:1 + b.area, pick:70 * (1 + b.pick),
    xpMul:1 + b.xp, luck:Math.round(b.luck), armorMul:1 - Math.min(0.75, b.armor), dodge:Math.min(0.5, b.dodge), lifesteal:b.lifesteal, thorns:b.thorns,
    healMul:1 + b.heal, petMul:1 + b.pet, body:!!f.body, soul:!!f.soul, noRegen:!!f.noRegen || !!P.bonus.demon, music:!!f.music, tianji:!!f.tianji, raw:b };
  if (old && P.st.maxHp > old) P.hp += P.st.maxHp - old;
  P.hp = Math.min(P.hp, P.st.maxHp);
}
function heal(n, show){
  const v = n * P.st.healMul; P.hp = Math.min(P.st.maxHp, P.hp + v);
  if (show && v >= 1 && state === 'play') texts.push({ x:P.x, y:P.y - 24, v:'+' + Math.round(v), t:0, heal:true });
}
function bonus(k, v){ P.bonus[k] = (P.bonus[k] || 0) + v; recalc(); }

/* ========== 装备 ========== */
const RAR = ['凡品','灵品','宝品','仙品','神品'];
const SLOTS = { weapon:{ name:'兵器', icon:'兵' }, armor:{ name:'法衣', icon:'衣' }, jade:{ name:'灵佩', icon:'佩' }, boots:{ name:'云履', icon:'履' } };
const WT = {
  jian:  { name:'剑', icon:'剑', dmg:14, cd:0.75, names:['青锋剑','寒霜剑','秋水剑','龙泉剑','承影剑','太阿剑'], desc:'剑气斩向身前；宝品以上会射出飞行剑气' },
  dao:   { name:'刀', icon:'刀', dmg:22, cd:1.1,  names:['柳叶刀','鬼头刀','斩马刀','破军刀','屠龙刀','青龙偃月刀'], desc:'大开大合，横扫身前大片区域' },
  qiang: { name:'枪', icon:'枪', dmg:18, cd:0.95, names:['白蜡枪','点钢枪','亮银枪','虎头枪','霸王枪','沥泉枪'], desc:'直刺贯穿一线上的所有妖物' },
  gong:  { name:'弓', icon:'弓', dmg:9,  cd:0.55, names:['竹弓','铁胎弓','落雁弓','震天弓','射日弓','乾坤弓'], desc:'远程连射；仙品以上一次三箭' },
  shan:  { name:'扇', icon:'扇', dmg:10, cd:0.9,  names:['蒲扇','羽扇','铁骨扇','七宝扇','芭蕉扇','乾坤扇'], desc:'扇出狂风，击退并减速' },
  qin:   { name:'琴', icon:'琴', dmg:12, cd:1.2,  names:['桐木琴','焦尾','绿绮','号钟','绕梁','九霄环佩'], desc:'琴音化作音波，向四周扩散' },
  chui:  { name:'锤', icon:'锤', dmg:30, cd:1.4,  names:['木槌','铁锤','开山锤','八棱锤','擂鼓瓮金锤','震天锤'], desc:'重锤砸地，震晕周围妖物' },
  ling:  { name:'铃', icon:'铃', dmg:8,  cd:1.0,  names:['铜铃','摄魂铃','紫金铃','落魂铃','幽冥铃','混元铃'], desc:'铃音震荡，伤害并减速周身妖物' },
};
const ARMOR_NAMES = ['粗布道袍','青衫','云纹法衣','鹤氅','紫绶仙衣','天蚕羽衣'];
const JADE_NAMES = ['木牌','青玉佩','灵犀佩','龙纹玉','昆仑玉','女娲石'];
const BOOT_NAMES = ['草鞋','布履','踏云履','追风靴','凌波履','步云靴'];
const AFFIX = [ ['dmg',0.05], ['wdmg',0.08], ['gdmg',0.08], ['hp',20], ['armor',0.03], ['regen',0.4], ['spd',0.04], ['crit',0.03], ['critDmg',0.15],
  ['cd',0.04], ['area',0.06], ['pick',0.12], ['xp',0.06], ['luck',2], ['dodge',0.025], ['lifesteal',0.01], ['thorns',8], ['pet',0.15] ];
const uid = () => Math.random().toString(36).slice(2, 9);
function genItem(slot, rar, ch, type){
  slot = slot || pick(['weapon','weapon','armor','jade','boots']);
  rar = Math.max(0, Math.min(4, rar)); ch = ch || 0;
  const it = { uid:uid(), slot, rar, ch, lvl:0, base:{}, aff:{} }, pw = (1 + 0.55 * ch) * (1 + 0.3 * rar), ni = Math.min(5, rar + randi(0, 1));
  if (slot === 'weapon'){ const t = type || pick(Object.keys(WT)); it.type = t; it.wd = Math.round(WT[t].dmg * pw); it.cd = +(WT[t].cd * (1 - 0.04 * rar)).toFixed(2); it.name = WT[t].names[ni]; }
  else if (slot === 'armor'){ it.base = { hp:Math.round(18 * pw), armor:0.02 + 0.01 * rar }; it.name = ARMOR_NAMES[ni]; }
  else if (slot === 'jade'){ it.base = pick([{ crit:0.03 * (1 + 0.4 * rar) }, { dmg:0.04 * (1 + 0.4 * rar) }, { luck:2 + rar }]); it.name = JADE_NAMES[ni]; }
  else { it.base = { spd:0.04 + 0.015 * rar, dodge:0.01 + 0.008 * rar }; it.name = BOOT_NAMES[ni]; }
  const pool = shuffle(AFFIX.slice());
  for (let i = 0; i < rar; i++){
    const [k, v] = pool[i]; let val = v * (1 + 0.25 * rar) * (1 + 0.35 * ch) * rand(0.8, 1.2);
    if (k === 'luck') val = Math.max(1, Math.round(val)); else if (k === 'hp' || k === 'thorns') val = Math.round(val); else if (!PCT.has(k)) val = +val.toFixed(2);
    it.aff[k] = val;
  }
  return it;
}
function itemStats(it){ const m = 1 + 0.15 * it.lvl, o = {}; for (const k in it.base) o[k] = it.base[k] * m; for (const k in it.aff) o[k] = (o[k] || 0) + it.aff[k]; return o; }
const weaponDmg = it => it.wd * (1 + 0.15 * it.lvl);
const itemGlyph = it => it.slot === 'weapon' ? WT[it.type].icon : SLOTS[it.slot].icon;
const itemValue = it => Math.round(10 * Math.pow(1 + it.rar, 1.6) * (1 + 0.6 * it.ch) * (1 + 0.3 * it.lvl));
function itemLines(it){
  const L = [], m = 1 + 0.15 * it.lvl;
  if (it.slot === 'weapon') L.push(`伤害 ${Math.round(weaponDmg(it))}，每 ${it.cd} 秒一击。${WT[it.type].desc}`);
  for (const k in it.base) L.push(statText(k, it.base[k] * m));
  for (const k in it.aff) L.push('<span class="r' + it.rar + '">' + statText(k, it.aff[k]) + '</span>');
  return L;
}
const itemTitle = it => `<span class="r${it.rar}">${it.name}${it.lvl ? ' +' + it.lvl : ''}</span>`;
function rollRarity(ch, boost = 0){
  const L = P ? P.st.luck : 5, r = Math.random() * 100 - L * 0.6 - ch * 12 - boost * 18;
  return r < 3 ? 4 : r < 12 ? 3 : r < 36 ? 2 : r < 70 ? 1 : 0;
}
function addToBag(it){
  if (P.bag.length >= 16){ const v = Math.round(itemValue(it) * 0.5); P.stones += v; return `行囊已满，「${it.name}」自动分解为 ${v} 灵石`; }
  P.bag.push(it); return `获得${RAR[it.rar]}「${it.name}」，已放入行囊`;
}

/* ========== 战斗基础 ========== */
const S = id => SK[id].stat(P.sk[id], !!P.evo[id]);
function nearest(x, y, maxD, skip){
  let best = null, bd = maxD * maxD;
  for (const e of enemies){ if (e.dead || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd){ bd = d; best = e; } }
  return best;
}
function visible(){ return enemies.filter(e => !e.dead && Math.abs(e.x - P.x) < W / 2 + 20 && Math.abs(e.y - P.y) < H / 2 + 20); }
function dmgFactor(cat){
  let m = P.st.dmg * (cat === 'w' ? P.st.wMul : cat === 'g' ? P.st.gMul : 1);
  if (P.st.body) m *= 1 + 0.3 * (P.hp / P.st.maxHp);
  if (P.st.soul) m *= 1 + Math.min(0.5, P.soulKills * 0.0004);
  return m;
}
function hit(e, dmg, sx, sy, kb, cat, eff){
  if (e.dead) return;
  let d = dmg * dmgFactor(cat) * rand(0.9, 1.1), crit = false;
  if (Math.random() < P.st.crit){ d *= P.st.critMul; crit = true; }
  d = Math.max(1, Math.round(d));
  e.hp -= d; e.flash = 0.1; swordSpirit.onHit(crit);
  const dx = e.x - sx, dy = e.y - sy, m = Math.hypot(dx, dy) || 1, k = kb / e.mass;
  e.kx += dx / m * k; e.ky += dy / m * k;
  if (eff){
    if (eff.slow) e.slowT = Math.max(e.slowT, eff.slow);
    if (eff.stun) e.stunT = Math.max(e.stunT, e.boss ? eff.stun * 0.3 : eff.stun);
  }
  if (P.st.lifesteal) P.hp = Math.min(P.st.maxHp, P.hp + d * P.st.lifesteal * P.st.healMul * 0.5);
  if (texts.length < 90) texts.push({ x:e.x + rand(-6, 6), y:e.y - e.r, v:d, t:0, crit });
  sfx('hit');
  if (e.hp <= 0) kill(e);
}
function aoe(x, y, r, dmg, kb, cat, eff){
  for (const e of enemies){ if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) hit(e, dmg, x, y, kb, cat, eff); }
}
function cone(x, y, a, r, arc, dmg, kb, cat, eff){
  for (const e of enemies){
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
    if (d < r + e.r && (d < e.r + 6 || angDiff(Math.atan2(dy, dx), a) < arc / 2 + e.r / Math.max(d, 1))) hit(e, dmg, x, y, kb, cat, eff);
  }
}
function line(x, y, a, len, w, dmg, kb, cat){
  const ca = Math.cos(a), sa = Math.sin(a);
  for (const e of enemies){
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y, al = dx * ca + dy * sa, pp = Math.abs(-dx * sa + dy * ca);
    if (al > -e.r && al < len + e.r && pp < w + e.r) hit(e, dmg, x, y, kb, cat);
  }
}
function mkProj(o){ return Object.assign({ hits:new Set(), spin:0, pierce:1, r:6, kb:80, life:1, cat:'g', vx:0, vy:0 }, o); }
function explode(x, y, r, dmg, cat, burn, eff){
  aoe(x, y, r, dmg, 140, cat, eff);
  fx.push({ k:'boom', x, y, r, t:0, dur:0.35 }); sfx('boom');
  if (burn && zones.length < 30) zones.push({ x, y, r:r * 0.9, t:0, dur:2.5, tick:0, dmg:dmg * 0.3, eff });
}
function boltPts(x1, y1, x0, y0){
  if (x0 === undefined){ x0 = x1 + rand(-30, 30); y0 = y1 - H * 0.6; }
  const pts = [];
  for (let i = 0; i <= 9; i++){ const k = i / 9; pts.push([x0 + (x1 - x0) * k + (i && i < 9 ? rand(-12, 12) : 0), y0 + (y1 - y0) * k + (i && i < 9 ? rand(-6, 6) : 0)]); }
  return pts;
}

/* ========== 兵器（装备）普攻 ========== */
function updWeapon(dt){
  const it = P.eq.weapon; if (!it) return;
  if ((P.t.weapon -= dt) > 0) return;
  const t = it.type, dmg = weaponDmg(it), A = P.st.area, cdv = it.cd * P.st.cdMul;
  const ranges = { jian:95, dao:90, qiang:180, gong:520, shan:150, qin:150, chui:85, ling:110 };
  const tg = nearest(P.x, P.y, ranges[t] * A + 30);
  if (!tg){ P.t.weapon = 0.08; return; }
  P.t.weapon = cdv;
  const a = Math.atan2(tg.y - P.y, tg.x - P.x); P.atkA = a; P.atkT = 0.2;
  const music = P.st.music ? { slow:1.2 } : null;
  switch (t){
    case 'jian':
      cone(P.x, P.y, a, 95 * A, 1.3, dmg, 120, 'w', music);
      fx.push({ k:'slash', x:P.x, y:P.y, a, r:95 * A, arc:1.3, t:0, dur:0.18, col:'spirit' });
      if (it.rar >= 2) projs.push(mkProj({ k:'qi', x:P.x, y:P.y, vx:Math.cos(a) * 520, vy:Math.sin(a) * 520, life:0.7, dmg:dmg * 0.6, pierce:3, r:10, cat:'w' }));
      sfx('sword'); break;
    case 'dao':
      cone(P.x, P.y, a, 90 * A, 2.4, dmg, 220, 'w', music);
      fx.push({ k:'slash', x:P.x, y:P.y, a, r:90 * A, arc:2.4, t:0, dur:0.22, col:'cinnabar', thick:true }); sfx('swing'); break;
    case 'qiang':
      line(P.x, P.y, a, 180 * A, 14, dmg, 140, 'w');
      fx.push({ k:'thrust', x:P.x, y:P.y, a, len:180 * A, w:14, t:0, dur:0.2 }); sfx('sword'); break;
    case 'gong': {
      const n = it.rar >= 3 ? 3 : 2;
      for (let i = 0; i < n; i++){ const ang = a + (i - (n - 1) / 2) * 0.1; projs.push(mkProj({ k:'arrow', x:P.x, y:P.y, vx:Math.cos(ang) * 650, vy:Math.sin(ang) * 650, life:0.9, dmg, pierce:1 + Math.floor(it.rar / 2), r:5, cat:'w', kb:60 })); }
      sfx('arrow'); break; }
    case 'shan':
      cone(P.x, P.y, a, 150 * A, 1.3, dmg, 280, 'w', { slow:1.2 });
      fx.push({ k:'cone', x:P.x, y:P.y, a, r:150 * A, arc:1.3, t:0, dur:0.25, col:'jade' }); sfx('wind'); break;
    case 'qin':
      waves.push({ x:P.x, y:P.y, rad:12, max:150 * A, spd:260, dmg, hits:new Set(), slow:P.st.music ? 1.5 : 0 }); sfx('qin'); break;
    case 'chui':
      aoe(P.x, P.y, 85 * A, dmg, 220, 'w', { stun:0.45 });
      fx.push({ k:'slam', x:P.x, y:P.y, r:85 * A, t:0, dur:0.35 }); shake = Math.max(shake, 4); sfx('punch'); break;
    case 'ling':
      aoe(P.x, P.y, 110 * A, dmg, 30, 'w', { slow:1.2 });
      fx.push({ k:'ringp', x:P.x, y:P.y, r:110 * A, t:0, dur:0.4 }); sfx('bell'); break;
  }
}
function updWaves(dt){
  for (const w of waves){
    w.rad += w.spd * dt;
    for (const e of enemies){
      if (e.dead || w.hits.has(e)) continue;
      const d = Math.sqrt(d2(e, w));
      if (Math.abs(d - w.rad) < 14 + e.r * 0.5){ w.hits.add(e); hit(e, w.dmg, w.x, w.y, 90, 'w', w.slow ? { slow:w.slow } : null); }
    }
    if (w.rad >= w.max) w.dead = true;
  }
  waves = waves.filter(w => !w.dead);
}

/* ========== 功法 / 法宝 / 心法 ========== */
const SK = {};
function def(id, o){ SK[id] = Object.assign({ id }, o); }
const need = l => Math.floor(30 * Math.pow(l, 1.5));
const REALMS = ['练气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫'];
function realmName(l){
  const i = Math.min(REALMS.length - 1, Math.floor((l - 1) / 6));
  return REALMS[i] + ['初期','中期','后期'][Math.floor(((l - 1) % 6) / 2)] + (l > 54 ? ' ' + (l - 54) + '重' : '');
}
const realmTier = l => Math.min(8, Math.floor((l - 1) / 6));
// —— 法宝 ——
def('sword', { cat:'w', name:'飞剑', icon:'剑', max:7,
  evo:{ name:'万剑归宗', pair:'heart', desc:'飞剑增至 8 把，齐射穿透，伤害大增' },
  stat:(l, ev) => ev ? { n:8, dmg:52, cd:0.9, pierce:4, orb:62 }
    : { n:1 + Math.ceil(l / 2), dmg:10 + 4 * l, cd:Math.max(0.35, 1.15 - 0.1 * l), pierce:1 + Math.floor(l / 3), orb:46 },
  desc(l){ const s = this.stat(l); return l === 1 ? '飞剑环绕周身，自动飞斩最近的妖物，还能挡下妖弹' : `飞剑 ${s.n} 把，伤害 ${s.dmg}，每剑穿透 ${s.pierce} 只`; },
  upd(dt){ updSwords(dt); } });

def('fist', { cat:'w', name:'金刚拳', icon:'拳', max:7,
  evo:{ name:'大日如来掌', pair:'body', desc:'金色巨掌横扫前方大片区域，威力惊人' },
  stat:(l, ev) => ev ? { range:220, arc:1.6, dmg:90, cd:0.8 } : { range:70 + 8 * l, arc:1.0, dmg:14 + 6 * l, cd:Math.max(0.3, 0.6 - 0.04 * l) },
  desc(l){ const s = this.stat(l); return l === 1 ? '对身前的妖物连续出拳，击退力强' : `拳劲 ${s.range}，伤害 ${s.dmg}，出拳间隔 ${s.cd.toFixed(2)} 秒`; },
  upd(dt, s){
    if ((P.t.fist -= dt) > 0) return;
    const t = nearest(P.x, P.y, s.range * P.st.area + 30); if (!t){ P.t.fist = 0.1; return; }
    const a = Math.atan2(t.y - P.y, t.x - P.x), r = s.range * P.st.area;
    P.t.fist = s.cd * P.st.cdMul;
    cone(P.x, P.y, a, r, s.arc, s.dmg, 200, 'w');
    fx.push({ k:'cone', x:P.x, y:P.y, a, r, arc:s.arc, t:0, dur:0.2, big:!!P.evo.fist }); sfx('punch');
  } });

def('staff', { cat:'w', name:'降魔杖', icon:'杖', max:6,
  evo:{ name:'定海神针', pair:'armor', desc:'神针暴涨，横扫周身极大范围' },
  stat:(l, ev) => ev ? { r:170, dmg:80, cd:1.4 } : { r:75 + 8 * l, dmg:18 + 7 * l, cd:2.2 - 0.15 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '抡杖横扫周身一圈，击退近身妖物' : `横扫范围 ${s.r}，伤害 ${s.dmg}`; },
  upd(dt, s){
    if ((P.t.staff -= dt) > 0) return;
    const r = s.r * P.st.area;
    if (!nearest(P.x, P.y, r + 20)){ P.t.staff = 0.1; return; }
    P.t.staff = s.cd * P.st.cdMul;
    aoe(P.x, P.y, r, s.dmg, 220, 'w');
    fx.push({ k:'spin', x:P.x, y:P.y, r, t:0, dur:0.3, a0:Math.random() * 6 }); sfx('swing');
  } });

def('spear', { cat:'w', name:'破军枪', icon:'枪', max:6,
  evo:{ name:'霸王枪', pair:'move', desc:'枪芒暴涨，同时刺向三个方向' },
  stat:(l, ev) => ev ? { len:320, n:3, dmg:70, cd:0.9, w:22 } : { len:150 + 15 * l, n:1 + Math.floor(l / 3), dmg:22 + 8 * l, cd:1.3 - 0.08 * l, w:16 },
  desc(l){ const s = this.stat(l); return l === 1 ? '长枪直刺，贯穿一线上的所有妖物' : `枪长 ${s.len}，${s.n} 个方向，伤害 ${s.dmg}`; },
  upd(dt, s){
    if ((P.t.spear -= dt) > 0) return;
    const t = nearest(P.x, P.y, s.len); if (!t){ P.t.spear = 0.1; return; }
    P.t.spear = s.cd * P.st.cdMul;
    const a = Math.atan2(t.y - P.y, t.x - P.x);
    for (let i = 0; i < s.n; i++){
      const ang = a + i * Math.PI * 2 / s.n;
      line(P.x, P.y, ang, s.len, s.w, s.dmg, 120, 'w');
      fx.push({ k:'thrust', x:P.x, y:P.y, a:ang, len:s.len, w:s.w, t:0, dur:0.22 });
    }
    sfx('sword');
  } });

def('bow', { cat:'w', name:'灵弓', icon:'弓', max:6,
  evo:{ name:'射日神弓', pair:'focus', desc:'一次射出九支神箭，穿透三只妖物' },
  stat:(l, ev) => ev ? { n:9, dmg:30, cd:0.5, pierce:3, spd:720 } : { n:1 + Math.floor(l / 2), dmg:9 + 4 * l, cd:Math.max(0.3, 0.65 - 0.05 * l), pierce:1 + Math.floor(l / 4), spd:600 },
  desc(l){ const s = this.stat(l); return l === 1 ? '连珠快箭射向最近的妖物' : `每次 ${s.n} 箭，伤害 ${s.dmg}，穿透 ${s.pierce}`; },
  upd(dt, s){
    if ((P.t.bow -= dt) > 0) return;
    const t = nearest(P.x, P.y, 520); if (!t){ P.t.bow = 0.1; return; }
    P.t.bow = s.cd * P.st.cdMul;
    const a = Math.atan2(t.y - P.y, t.x - P.x), spread = s.n > 5 ? 0.14 : 0.1;
    for (let i = 0; i < s.n; i++){
      const ang = a + (i - (s.n - 1) / 2) * spread;
      projs.push(mkProj({ k:'arrow', x:P.x, y:P.y, vx:Math.cos(ang) * s.spd, vy:Math.sin(ang) * s.spd, life:1, dmg:s.dmg, pierce:s.pierce, r:5, cat:'w', kb:60 }));
    }
    sfx('arrow');
  } });

def('seal', { cat:'w', name:'番天印', icon:'印', max:6,
  evo:{ name:'翻天印', pair:'luck', desc:'三方巨印同时镇落，范围与伤害大增' },
  stat:(l, ev) => ev ? { n:3, r:120, dmg:160, cd:2.2 } : { n:1, r:60 + 8 * l, dmg:45 + 18 * l, cd:3.2 - 0.2 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '祭出法印从天而降，镇压并震晕一片妖物' : `法印范围 ${s.r}，伤害 ${s.dmg}`; },
  upd(dt, s){
    if ((P.t.seal -= dt) > 0) return;
    const vis = visible(); if (!vis.length){ P.t.seal = 0.2; return; }
    P.t.seal = s.cd * P.st.cdMul;
    vis.sort((a, b) => (b.elite || b.boss) - (a.elite || a.boss) || Math.random() - 0.5);
    for (let i = 0; i < s.n; i++){ const e = vis[i % vis.length]; strikes.push({ k:'seal', x:e.x + (i ? rand(-60, 60) : 0), y:e.y + (i ? rand(-60, 60) : 0), r:s.r * P.st.area, dmg:s.dmg, t:0, delay:0.55, stun:0.8, cat:'w' }); }
  } });

def('banner', { cat:'w', name:'招魂幡', icon:'幡', max:6,
  evo:{ name:'百鬼夜行', pair:'shen', desc:'阴魂增至 8 只，噬咬时波及周围' },
  stat:(l, ev) => ev ? { n:8, dmg:30, spd:230 } : { n:1 + Math.floor((l + 1) / 2), dmg:8 + 4 * l, spd:170 },
  desc(l){ const s = this.stat(l); return l === 1 ? '摇动魂幡，驱使阴魂自动噬咬妖物' : `阴魂 ${s.n} 只，每口伤害 ${s.dmg}`; },
  upd(){} });

// —— 功法 ——
def('fire', { cat:'g', name:'火符', icon:'火', max:6,
  evo:{ name:'三昧真火', pair:'focus', desc:'符箓炸开后留下持续燃烧的火海' },
  stat:(l, ev) => ev ? { n:3, dmg:70, cd:0.8, r:85 } : { n:1 + Math.floor(l / 3), dmg:16 + 7 * l, cd:1.7 - 0.12 * l, r:38 + 7 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '掷出符箓，命中后炸开烈焰' : `每次 ${s.n} 张，伤害 ${s.dmg}，爆炸范围 ${s.r}`; },
  upd(dt, s){
    if ((P.t.fire -= dt) > 0) return;
    const t = nearest(P.x, P.y, 420); if (!t){ P.t.fire = 0.2; return; }
    P.t.fire = s.cd * P.st.cdMul; sfx('fire');
    const base = Math.atan2(t.y - P.y, t.x - P.x);
    for (let i = 0; i < s.n; i++){
      const a = base + (i - (s.n - 1) / 2) * 0.28;
      projs.push(mkProj({ k:'fire', x:P.x, y:P.y, vx:Math.cos(a) * 340, vy:Math.sin(a) * 340, life:1.4, dmg:s.dmg, boom:s.r * P.st.area, r:7, burn:!!P.evo.fire }));
    }
  } });

def('thunder', { cat:'g', name:'掌心雷', icon:'雷', max:6,
  evo:{ name:'九霄神雷', pair:'wisdom', desc:'雷霆增至 6 道，并在妖物间连锁弹射' },
  stat:(l, ev) => ev ? { n:6, dmg:110, cd:1.2 } : { n:1 + Math.floor((l - 1) / 2), dmg:28 + 11 * l, cd:2.0 - 0.15 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '召雷劈落视野内的妖物' : `每次 ${s.n} 道雷，伤害 ${s.dmg}`; },
  upd(dt, s){
    if ((P.t.thunder -= dt) > 0) return;
    const vis = visible(); if (!vis.length){ P.t.thunder = 0.3; return; }
    P.t.thunder = s.cd * P.st.cdMul; sfx('thunder');
    for (let i = 0; i < s.n && vis.length; i++){
      const e = vis.splice(Math.floor(Math.random() * vis.length), 1)[0], x = e.x, y = e.y;
      aoe(x, y, 34, s.dmg, 60, 'g');
      fx.push({ k:'bolt', x, y, t:0, dur:0.28, pts:boltPts(x, y) });
      if (P.evo.thunder){
        let from = { x, y }; const done = new Set([e]);
        for (let c = 0; c < 3; c++){
          const n2 = nearest(from.x, from.y, 160, done); if (!n2) break;
          done.add(n2); hit(n2, s.dmg * 0.6, from.x, from.y, 50, 'g');
          fx.push({ k:'bolt', x:n2.x, y:n2.y, t:0, dur:0.22, pts:boltPts(n2.x, n2.y, from.x, from.y), chain:true });
          from = { x:n2.x, y:n2.y };
        }
      }
    }
  } });

def('aura', { cat:'g', name:'金光咒', icon:'光', max:6,
  evo:{ name:'不动明王', pair:'armor', desc:'金光范围大增，受到的伤害 -30%' },
  stat:(l, ev) => ev ? { r:140, dmg:30, tick:0.35 } : { r:52 + 10 * l, dmg:4 + 3 * l, tick:0.5 },
  desc(l){ const s = this.stat(l); return l === 1 ? '周身金光，持续灼伤靠近的妖物' : `护体范围 ${s.r}，每跳伤害 ${s.dmg}`; },
  upd(dt, s){
    if ((P.t.aura -= dt) > 0) return;
    P.t.aura = s.tick;
    aoe(P.x, P.y, s.r * P.st.area, s.dmg, P.evo.aura ? 120 : 40, 'g');
  } });

def('ice', { cat:'g', name:'寒冰诀', icon:'冰', max:6,
  evo:{ name:'冰封千里', pair:'shen', desc:'冰锥增至 16 枚，命中即冻结妖物' },
  stat:(l, ev) => ev ? { n:16, dmg:30, cd:1.6 } : { n:4 + l, dmg:8 + 4 * l, cd:2.2 - 0.12 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '向四周射出冰锥，命中的妖物减速' : `冰锥 ${s.n} 枚，伤害 ${s.dmg}，附带减速`; },
  upd(dt, s){
    if ((P.t.ice -= dt) > 0) return;
    if (!nearest(P.x, P.y, 380)){ P.t.ice = 0.2; return; }
    P.t.ice = s.cd * P.st.cdMul; sfx('ice');
    const off = Math.random() * 6;
    for (let i = 0; i < s.n; i++){
      const a = off + i / s.n * Math.PI * 2;
      projs.push(mkProj({ k:'ice', x:P.x, y:P.y, vx:Math.cos(a) * 300, vy:Math.sin(a) * 300, life:0.9, dmg:s.dmg, pierce:2, r:6, eff:P.evo.ice ? { stun:1 } : { slow:1.6 } }));
    }
  } });

def('wind', { cat:'g', name:'风刃诀', icon:'风', max:6,
  evo:{ name:'八荒风暴', pair:'move', desc:'化作环绕周身的旋风，持续绞杀并牵引妖物' },
  stat:(l, ev) => ev ? { r:120, dmg:16, tick:0.25 } : { n:2 + Math.floor(l / 2), dmg:10 + 4 * l, cd:1.8 - 0.1 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '风刃螺旋外扩，切割沿途所有妖物' : `风刃 ${s.n} 道，伤害 ${s.dmg}，无限穿透`; },
  upd(dt, s){
    if (P.evo.wind){
      P.stormA += dt * 1.6;
      const cx = P.x + Math.cos(P.stormA) * 110, cy = P.y + Math.sin(P.stormA) * 110, r = s.r * P.st.area;
      P.storm = { x:cx, y:cy, r };
      for (const e of enemies){ if (e.dead || e.boss) continue; const dd = d2(e, P.storm); if (dd < (r * 1.6) ** 2 && dd > 4){ const m = Math.sqrt(dd); e.x += (cx - e.x) / m * 40 * dt; e.y += (cy - e.y) / m * 40 * dt; } }
      if ((P.t.wind -= dt) > 0) return;
      P.t.wind = s.tick; aoe(cx, cy, r, s.dmg, 20, 'g'); sfx('wind');
      return;
    }
    if ((P.t.wind -= dt) > 0) return;
    if (!nearest(P.x, P.y, 300)){ P.t.wind = 0.2; return; }
    P.t.wind = s.cd * P.st.cdMul; sfx('wind');
    const off = Math.random() * 6;
    for (let i = 0; i < s.n; i++) projs.push(mkProj({ k:'wind', x:P.x, y:P.y, ang:off + i / s.n * Math.PI * 2, rad:16, vr:190, va:3.2, life:1.3, dmg:s.dmg, pierce:999, r:12, kb:40 }));
  } });

def('meteor', { cat:'g', name:'天火流星', icon:'星', max:6,
  evo:{ name:'天火燎原', pair:'heart', desc:'六颗陨星齐落，落点燃起火海' },
  stat:(l, ev) => ev ? { n:6, r:90, dmg:120, cd:2.2 } : { n:1 + Math.floor(l / 2), r:55 + 6 * l, dmg:40 + 15 * l, cd:3 - 0.2 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '召唤陨星砸向妖群，范围爆炸' : `陨星 ${s.n} 颗，范围 ${s.r}，伤害 ${s.dmg}`; },
  upd(dt, s){
    if ((P.t.meteor -= dt) > 0) return;
    const vis = visible(); if (!vis.length){ P.t.meteor = 0.3; return; }
    P.t.meteor = s.cd * P.st.cdMul;
    for (let i = 0; i < s.n; i++){ const e = pick(vis); strikes.push({ k:'meteor', x:e.x + rand(-30, 30), y:e.y + rand(-30, 30), r:s.r * P.st.area, dmg:s.dmg, t:-i * 0.12, delay:0.6, burn:!!P.evo.meteor, cat:'g' }); }
  } });

def('wood', { cat:'g', name:'青木诀', icon:'木', max:6,
  evo:{ name:'长春不老功', pair:'body', desc:'回春之力大增，藤蔓范围翻倍，常驻回复' },
  stat:(l, ev) => ev ? { heal:15, r:180, dmg:30, cd:2.5 } : { heal:3 + 2 * l, r:90 + 10 * l, dmg:6 + 3 * l, cd:3 },
  desc(l){ const s = this.stat(l); return l === 1 ? '定时回复气血，并唤出藤蔓缠住周围妖物' : `每次回复 ${s.heal}，缠绕范围 ${s.r}`; },
  upd(dt, s){
    if ((P.t.wood -= dt) > 0) return;
    P.t.wood = s.cd * P.st.cdMul;
    heal(s.heal, true);
    aoe(P.x, P.y, s.r * P.st.area, s.dmg, 0, 'g', { stun:1 });
    fx.push({ k:'vines', x:P.x, y:P.y, r:s.r * P.st.area, t:0, dur:0.8, seed:Math.random() * 99 }); sfx('heal');
  } });

def('drain', { cat:'g', name:'噬魂诀', icon:'魂', max:6,
  evo:{ name:'万魂噬天', pair:'gather', desc:'同时噬咬四只妖物，吸取更多气血' },
  stat:(l, ev) => ev ? { n:4, dps:40, range:260 } : { n:1, dps:12 + 6 * l, range:180 + 10 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '以魂丝持续吞噬妖物，并吸取少量气血' : `每秒伤害 ${s.dps}，范围 ${s.range}`; },
  upd(dt, s){
    if ((P.t.drain -= dt) > 0) return;
    P.t.drain = 0.2;
    const ts = enemies.filter(e => !e.dead && d2(e, P) < s.range * s.range).sort((a, b) => d2(a, P) - d2(b, P)).slice(0, s.n);
    beams = ts.map(e => ({ x:e.x, y:e.y }));
    for (const e of ts){ const d = s.dps * 0.2; hit(e, d, P.x, P.y, 0, 'g'); heal(d * (P.st.soul ? 0.06 : 0.03)); }
  } });


def('beast', { cat:'w', name:'灵兽', icon:'兽', max:6,
  evo:{ name:'万兽朝宗', pair:'blood', desc:'灵兽增至 4 只，体型变大，撕咬附带吸血' },
  stat:(l, ev) => ev ? { n:4, dmg:40, spd:240 } : { n:1 + Math.floor(l / 3), dmg:10 + 5 * l, spd:210 },
  desc(l){ const s = this.stat(l); return l === 1 ? '召唤一只灵兽随行，自动撕咬妖物' : `灵兽 ${s.n} 只，每口伤害 ${s.dmg}`; },
  upd(){} });

def('sonic', { cat:'g', name:'天籁音', icon:'音', max:6,
  evo:{ name:'天魔八音', pair:'shen', desc:'音域大增，音波震晕所有妖物' },
  stat:(l, ev) => ev ? { r:230, dmg:60, cd:2 } : { r:110 + 12 * l, dmg:12 + 6 * l, cd:3 - 0.15 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '奏出天籁之音，震退并减速周围妖物' : `音域 ${s.r}，伤害 ${s.dmg}`; },
  upd(dt, s){
    if ((P.t.sonic -= dt) > 0) return;
    const r = s.r * P.st.area;
    if (!nearest(P.x, P.y, r)){ P.t.sonic = 0.2; return; }
    P.t.sonic = s.cd * P.st.cdMul;
    aoe(P.x, P.y, r, s.dmg, 160, 'g', P.evo.sonic ? { stun:0.8 } : { slow:1.6 });
    fx.push({ k:'notes', x:P.x, y:P.y, r, t:0, dur:0.7, seed:Math.random() * 9 }); sfx('qin');
  } });

// —— 心法 ——
const PASSIVES = {
  move:   ['身法', '行', { spd:0.1 }],
  body:   ['体魄', '体', { hp:20, regen:0.4 }],
  wisdom: ['悟性', '悟', { xp:0.15 }],
  gather: ['聚灵', '聚', { pick:0.3 }],
  heart:  ['道心', '心', { dmg:0.12 }],
  focus:  ['凝神', '神', { cd:0.08 }],
  luck:   ['福缘', '缘', { luck:3 }],
  armor:  ['金身', '金', { armor:0.06 }],
  shen:   ['神识', '识', { area:0.1 }],
  blade:  ['剑心', '锋', { wdmg:0.15 }],
  mind:   ['玄心', '玄', { gdmg:0.15 }],
  blood:  ['血魄', '血', { lifesteal:0.012, hp:10 }],
};
for (const k in PASSIVES){ const [name, icon, st] = PASSIVES[k]; def(k, { cat:'p', name, icon, max:5, st, desc:() => Object.keys(st).map(x => statText(x, st[x])).join('，') }); }

const CAT_NAME = { w:'法宝', g:'功法', p:'心法' };
const ACTIVE = Object.keys(SK).filter(k => SK[k].cat !== 'p');
const MAX_ACTIVE = 6, MAX_PASSIVE = 6;

/* —— 飞剑细节 —— */
function syncSwords(){
  if (!P.sk.sword){ swords = []; return; }
  const n = S('sword').n;
  while (swords.length < n) swords.push({ st:'orbit', x:P.x, y:P.y, vx:0, vy:0, life:0, pl:0, hits:new Set(), ang:0 });
}
function orbitPos(i, n, r){ const a = time * 2.6 + i * Math.PI * 2 / n; return { x:P.x + Math.cos(a) * r, y:P.y + Math.sin(a) * r, a }; }
function launch(w, t, s){
  const dx = t.x - w.x, dy = t.y - w.y, d = Math.hypot(dx, dy) || 1;
  w.st = 'fly'; w.vx = dx / d * 680; w.vy = dy / d * 680; w.life = 0.75; w.pl = s.pierce; w.hits.clear();
}
function updSwords(dt){
  const s = S('sword'), n = swords.length;
  if ((P.t.sword -= dt) <= 0){
    if (P.evo.sword){
      const idle = swords.filter(w => w.st === 'orbit');
      const targets = enemies.filter(e => !e.dead && d2(e, P) < 460 * 460).sort((a, b) => d2(a, P) - d2(b, P)).slice(0, idle.length);
      if (idle.length >= 4 && targets.length){ idle.forEach((w, i) => launch(w, targets[i % targets.length], s)); P.t.sword = s.cd * P.st.cdMul; sfx('sword'); }
      else P.t.sword = 0.1;
    } else {
      const w = swords.find(w => w.st === 'orbit'), t = nearest(P.x, P.y, 420);
      if (w && t){ launch(w, t, s); P.t.sword = s.cd * P.st.cdMul; sfx('sword'); } else P.t.sword = 0.1;
    }
  }
  swords.forEach((w, i) => {
    const o = orbitPos(i, n, s.orb);
    if (w.st === 'orbit'){
      const k = Math.min(1, dt * 18);
      w.x += (o.x - w.x) * k; w.y += (o.y - w.y) * k; w.ang = o.a + Math.PI / 2;
      for (const e of enemies){ if (!e.dead && e.swCd <= 0 && d2(w, e) < (e.r + 8) ** 2){ hit(e, s.dmg * 0.5, w.x, w.y, 90, 'w'); e.swCd = 0.35; } }
      for (const b of ebullets){ if (!b.dead && d2(w, b) < 196){ b.dead = true; fx.push({ k:'spark', x:b.x, y:b.y, vx:0, vy:0, t:0, dur:0.2 }); } }
    } else if (w.st === 'fly'){
      w.x += w.vx * dt; w.y += w.vy * dt; w.life -= dt; w.ang = Math.atan2(w.vy, w.vx);
      for (const e of enemies){
        if (e.dead || w.hits.has(e)) continue;
        if (d2(w, e) < (e.r + 9) ** 2){ w.hits.add(e); hit(e, s.dmg, w.x, w.y, 160, 'w'); if (--w.pl <= 0){ w.st = 'ret'; break; } }
      }
      if (w.life <= 0) w.st = 'ret';
    } else {
      const dx = o.x - w.x, dy = o.y - w.y, d = Math.hypot(dx, dy);
      if (d < 16) w.st = 'orbit';
      else { const sp = Math.min(800 * dt, d); w.x += dx / d * sp; w.y += dy / d * sp; w.ang = Math.atan2(dy, dx); }
    }
  });
}

/* ========== 一局（轮回）与地图 ========== */
const NODE = { combat:{ g:'战', n:'历练' }, elite:{ g:'精', n:'精英' }, event:{ g:'缘', n:'奇遇' }, shop:{ g:'市', n:'坊市' }, rest:{ g:'府', n:'洞府' }, treasure:{ g:'宝', n:'宝库' }, boss:{ g:'王', n:'妖王' } };
function weighted(list){ let s = list.reduce((a, b) => a + b[1], 0), r = Math.random() * s; for (const [k, w] of list){ if ((r -= w) < 0) return k; } return list[0][0]; }
function genMap(ch){
  const R = 8, rows = [];
  for (let r = 0; r < R; r++){
    const n = (r === 0 || r === R - 1) ? 1 : randi(2, 3), row = [];
    for (let i = 0; i < n; i++){
      let type;
      if (r === 0) type = 'combat';
      else if (r === R - 1) type = 'boss';
      else if (r === R - 2) type = i % 2 ? 'shop' : 'rest';
      else type = weighted([['combat', 36], ['event', 28], ['elite', r >= 2 ? 15 : 0], ['shop', r >= 2 ? 8 : 0], ['treasure', r >= 2 ? 6 : 0], ['rest', r >= 3 ? 6 : 0]]);
      row.push({ id:r + '-' + i, r, i, type, x:(i + 1) / (n + 1), next:[] });
    }
    rows.push(row);
  }
  for (let r = 0; r < R - 1; r++){
    const A = rows[r], B = rows[r + 1];
    A.forEach((a, i) => {
      if (A.length === 1){ B.forEach(b => a.next.push(b.id)); return; }
      const j = Math.round(i * (B.length - 1) / (A.length - 1));
      a.next.push(B[j].id);
      if (Math.random() < 0.45){ const j2 = j + (Math.random() < 0.5 ? -1 : 1); if (B[j2] && !a.next.includes(B[j2].id)) a.next.push(B[j2].id); }
    });
    B.forEach(b => { if (!A.some(a => a.next.includes(b.id))){ let best = A[0]; for (const a of A) if (Math.abs(a.x - b.x) < Math.abs(best.x - b.x)) best = a; best.next.push(b.id); } });
  }
  return { rows };
}
const nodeById = id => RUN.map.rows.flat().find(n => n.id === id);
function openNodes(){ return RUN.pos == null ? RUN.map.rows[0].slice() : nodeById(RUN.pos).next.map(nodeById); }

function newRun(sectK, jie){
  const sect = SECTS[sectK];
  P = { sect:sectK, lvl:1, xp:0, xpNext:need(1), hp:1, attr:{ gen:0, ling:0, shenfa:0, wu:0, shi:0, fu:0 }, attrPts:2 * upLv('attr'),
        sk:{}, evo:{}, eq:{ weapon:null, armor:null, jade:null, boots:null }, bag:[], bonus:{}, stones:40 * upLv('stones'),
        rerolls:upLv('reroll'), revives:upLv('revive'), bingjie:false, soulKills:0, beastType:pick(['fox','wolf','crow']),
        seenMev:[], seenEv:[], kills:0, bosses:0, scene:'bamboo' };
  P.sk[sect.start] = 1;
  P.eq.weapon = genItem('weapon', 0, 0, sect.weapon);
  P.eq.armor = genItem('armor', 0, 0);
  initTransient(); recalc(); P.hp = P.st.maxHp;
  RUN = { ch:0, map:genMap(0), pos:null, path:[], jie, nodes:0 };
}
function initTransient(){
  Object.assign(P, { x:0, y:0, r:12, inv:0, walk:0, faceA:0, atkA:0, atkT:0, t:{}, stormA:0, storm:null, slowT:0 });
  for (const k of ACTIVE) P.t[k] = 0.4; P.t.weapon = 0.3;
}
function saveRun(){
  if (!P || !RUN) return;
  try { const p = Object.assign({}, P); delete p.st; delete p.t; delete p.storm; localStorage.setItem(RUN_KEY, JSON.stringify({ P:p, RUN })); } catch (e) {}
}
function loadRun(){
  try { const d = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); if (!d) return false; P = d.P; RUN = d.RUN; initTransient(); recalc(); return true; } catch (e) { return false; }
}
function clearRun(){ try { localStorage.removeItem(RUN_KEY); } catch (e) {} }
let hasRun = () => { try { return !!localStorage.getItem(RUN_KEY); } catch (e) { return false; } };

/* ========== 关卡 ========== */
const OBJ_NAME = { survive:'坚守', clear:'清剿', guard:'守阵', elite:'斩将', boss:'伏魔' };
function startStage(node){
loadBattleArt();
  const ch = RUN.ch, scene = CHAPTERS[ch].scene, kind = node.type;
  P.scene = scene;
  const obj = kind === 'combat' ? pick(['survive', 'survive', 'clear', 'guard']) : kind;
  STAGE = { kind, obj, node:node.id, row:node.r, ch, t:0, wave:0, kills:0, stones:0,
    dur:obj === 'survive' ? 180 + 15 * ch : obj === 'guard' ? 160 + 10 * ch : 0,
    need:obj === 'clear' ? Math.round(900 * (1 + 0.4 * ch)) : 0,
    core:obj === 'guard' ? { x:0, y:0, r:26, hp:1200 * (1 + ch), maxHp:1200 * (1 + ch) } : null,
    guardian:null, boss:null, done:false, failed:false, endT:0, markAt:rand(30, 70), marked:false };
  enemies = []; projs = []; orbs = []; fx = []; texts = []; ebullets = []; zones = []; strikes = []; allies = []; marks = []; beams = []; waves = []; loot = []; bombs = [];
  initTransient(); syncSwords(); initWeather();
  time = 0; spawnAcc = 0; pendingLv = 0; shake = 0;
  state = 'play'; overlay.hidden = true; $('hud').hidden = false; updSkillsHud(); hud();
  const intro = { survive:`坚守 ${fmt(STAGE.dur)}`, clear:`斩妖 ${STAGE.need} 只`, guard:`守护阵眼 ${fmt(STAGE.dur)}`, elite:'斩杀镇守妖将', boss:'讨伐妖王' }[obj];
  banner(CHAPTERS[ch].name + '·' + intro);
  if (SFX.ctx){ bgm.next = SFX.ctx.currentTime + 0.3; bgm.idx = 6; }
}
const CHM = [1, 2.4, 5.2];
function stageMult(){ return CHM[STAGE.ch] * (1 + 0.09 * STAGE.row) * (1 + 0.025 * (P.lvl - 1)) * (1 + 0.25 * RUN.jie) * (1 + 0.2 * STAGE.wave); }
function dmgMult(){ return (1 + 0.45 * STAGE.ch) * (1 + 0.07 * STAGE.wave) * (1 + 0.15 * RUN.jie) * (1 + 0.03 * STAGE.row); }
const BOSS_KIND = { bear:0, general:0, fox:1, drought:1, wuchang:1, demon:2 };
function spawn(beh, x, y, extra){
  const t = BEH[beh], R0 = ROSTER[P.scene];
  if (x === undefined){ const a = Math.random() * Math.PI * 2, R = Math.hypot(W, H) / 2 + 40; x = P.x + Math.cos(a) * R; y = P.y + Math.sin(a) * R; }
  let skin = R0[beh], name = SKIN_NAME[skin];
  if (t.boss){ const bi = STAGE.ch === 2 ? 1 : randi(0, 1); skin = R0.bosses[bi]; name = R0.bossNames[bi]; }
  const hp = t.hp * stageMult();
  const e = { beh, skin, name, x, y, r:t.r, hp, maxHp:hp, spd:t.spd * (1 + 0.03 * STAGE.wave) * (1 + 0.04 * STAGE.ch), dmg:t.dmg * dmgMult(), xp:t.xp * (1 + 1.5 * STAGE.ch),
    mass:t.mass, boss:!!t.boss, elite:!!t.elite, ranged:!!t.ranged, wobble:!!t.wobble, kind:t.boss ? BOSS_KIND[skin] : 0, afx:[],
    kx:0, ky:0, flash:0, swCd:0, slowT:0, stunT:0, coreCd:0, wob:Math.random() * 6, charge:0, cc:3, cdx:0, cdy:0, shot:rand(1, 2.6), summon:6 };
  Object.assign(e, extra || {});
  let nAfx = e.afxN != null ? e.afxN : (t.boss ? Math.min(2, STAGE.ch + RUN.jie) : t.elite ? 1 + Math.min(2, STAGE.ch) : (Math.random() < Math.min(0.3, 0.03 * STAGE.wave + 0.04 * STAGE.ch + 0.03 * RUN.jie) ? 1 : 0));
  const keys = shuffle(Object.keys(AFX)).filter(k => !(t.boss && (k === 'split' || k === 'vamp')));
  for (let i = 0; i < nAfx; i++) addAfx(e, keys[i]);
  if (STAGE.core && !t.boss && !t.elite && Math.random() < 0.2) e.toCore = true;
  enemies.push(e);
  return e;
}
function addAfx(e, k){
  if (!k || e.afx.includes(k)) return; e.afx.push(k);
  if (k === 'fast') e.spd *= 1.5;
  if (k === 'tough'){ e.hp *= 2; e.maxHp *= 2; e.mass *= 1.5; }
}
function updStage(dt){
  const S0 = STAGE;
  if (Math.floor(S0.t / 40) !== Math.floor((S0.t - dt) / 40) && S0.t > 5 && !S0.done){
    S0.wave++;
    const R = Math.hypot(W, H) / 2 + 30, n = 24 + S0.wave * 4 + S0.ch * 6, beh = S0.wave >= 3 ? 'fast' : 'chase';
    for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; spawn(beh, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R); }
    if (S0.wave >= 2 || S0.ch >= 1) spawn('elite');
    banner(`第 ${S0.wave} 波兽潮，妖力增强`); sfx('drum');
  }
  if (S0.obj === 'elite' && !S0.guardian && S0.t > 120){
    S0.guardian = spawn('elite', undefined, undefined, { r:30, afxN:Math.min(3, 2 + S0.ch), guardian:true });
    const gm = S0.ch ? 3.5 : 2.6; S0.guardian.hp *= gm; S0.guardian.maxHp *= gm; S0.guardian.mass = 14; S0.guardian.dmg *= 1.3;
    S0.guardian.name = '镇守·' + S0.guardian.name; banner(S0.guardian.name + '现身'); sfx('boss');
  }
  if (S0.obj === 'boss' && !S0.boss && S0.t > 150){ S0.boss = spawn('boss'); banner(S0.boss.name + '现身'); sfx('boss'); }
  if (!S0.done){
    spawnAcc += Math.min(13, 1.4 + S0.t / 20 + S0.ch * 1.2 + S0.wave * 0.6) * dt * (S0.boss ? 0.6 : 1);
    while (spawnAcc >= 1){
      spawnAcc--;
      if (enemies.length >= 340){ spawnAcc = 0; break; }
      const r = Math.random(), late = S0.t + S0.ch * 60;
      if (late > 40 && r < 0.12){ const a = Math.random() * Math.PI * 2, R = Math.hypot(W, H) / 2 + 40; for (let i = 0; i < 4; i++) spawn('swarm', P.x + Math.cos(a) * R + rand(-20, 20), P.y + Math.sin(a) * R + rand(-20, 20)); continue; }
      let beh = 'chase';
      if (late > 20 && r < 0.42) beh = 'fast';
      if (late > 60 && r > 0.87) beh = 'tank';
      if (late > 80 && r > 0.79 && r <= 0.87) beh = 'ranged';
      spawn(beh);
    }
  }
  if (S0.core && S0.core.hp > 0 && d2(S0.core, P) < 130 * 130) S0.core.hp = Math.min(S0.core.maxHp, S0.core.hp + S0.core.maxHp * 0.04 * dt);
  if (!S0.marked && S0.t > S0.markAt){ S0.marked = true; const a = Math.random() * Math.PI * 2, R = rand(240, 380); marks.push({ x:P.x + Math.cos(a) * R, y:P.y + Math.sin(a) * R, life:50 }); }
  if (!S0.done){
    let win = false;
    if (S0.obj === 'survive' || S0.obj === 'guard') win = S0.t >= S0.dur;
    if (S0.obj === 'clear') win = S0.kills >= S0.need;
    if (S0.obj === 'elite') win = S0.guardian && S0.guardian.dead;
    if (S0.obj === 'boss') win = S0.boss && S0.boss.dead;
    if (S0.core && S0.core.hp <= 0){ S0.done = true; S0.failed = true; S0.endT = S0.t + 1.2; banner('阵眼被毁'); sfx('fail'); }
    else if (win){
      S0.done = true; S0.endT = S0.t + 1.8; banner(S0.obj === 'boss' ? '妖王伏诛' : '关卡完成'); sfx('chest');
      for (const e of enemies) if (!e.boss) { e.dead = true; fx.push({ k:'spark', x:e.x, y:e.y, vx:rand(-60, 60), vy:rand(-60, 60), t:0, dur:0.4 }); }
      ebullets = [];
      for (const o of orbs) o.mag = true;
      for (const l of loot) l.mag = true;
    }
  } else if (S0.t >= S0.endT && state === 'play'){
    for (const o of orbs) if (!o.heal && !o.chest && !o.stone) gainXp(o.v);
    for (const l of loot) addToBag(l.item);
    orbs = []; loot = [];
    finishStage(!S0.failed);
  }
}

/* ========== 击杀 / 受伤 ========== */
let bombs = [];
function kill(e){
  if (e.dead) return;
  e.dead = true; P.kills++; STAGE.kills++; P.soulKills++; sfx('kill');
  if (P.st.soul && Math.random() < 0.04) heal(2);
  dropOrb(e.x, e.y, e.xp);
  if (Math.random() < 0.005 + P.st.luck * 0.0003) orbs.push({ x:e.x + rand(-8, 8), y:e.y + rand(-8, 8), stone:Math.ceil(rand(0, 2) * (1 + STAGE.ch)) });
  if (Math.random() < 0.004) orbs.push({ x:e.x, y:e.y, heal:20 });
  if (!e.elite && !e.boss && Math.random() < 0.0012 + P.st.luck * 0.00012) orbs.push({ x:e.x, y:e.y, chest:true });
  if (e.elite && (e.guardian || Math.random() < 0.35)) loot.push({ x:e.x, y:e.y, item:genItem(null, rollRarity(STAGE.ch, e.guardian ? 1.2 : 0.4), STAGE.ch) });
  if (e.elite) orbs.push({ x:e.x + 14, y:e.y, stone:Math.round(10 * (1 + STAGE.ch)) });
  if (e.boss){
    P.bosses++;
    for (let i = 0; i < 14; i++) dropOrb(e.x + rand(-40, 40), e.y + rand(-40, 40), 6 * (1 + STAGE.ch));
    loot.push({ x:e.x, y:e.y + 20, item:genItem(null, rollRarity(STAGE.ch, 2.2), STAGE.ch) });
    orbs.push({ x:e.x + 20, y:e.y, heal:40 }, { x:e.x, y:e.y - 20, stone:Math.round(30 * (1 + STAGE.ch)) });
  }
  if (e.afx.includes('split') && !e.child) for (let i = 0; i < 3; i++) spawn('swarm', e.x + rand(-14, 14), e.y + rand(-14, 14), { afxN:0, child:true, xp:0.3 });
  if (e.afx.includes('bomb')) bombs.push({ x:e.x, y:e.y, t:0, dur:0.7, r:70, dmg:e.dmg * 1.4 });
  if (fx.length < 400) for (let i = 0; i < 6; i++) fx.push({ k:'spark', x:e.x, y:e.y, vx:rand(-90, 90), vy:rand(-90, 90), t:0, dur:0.4 });
}
function dropOrb(x, y, v){
  if (orbs.length > 350){ const o = orbs[Math.floor(Math.random() * orbs.length)]; if (o.v){ o.v += v; return; } }
  orbs.push({ x, y, v });
}
function gainXp(v){
  P.xp += v * P.st.xpMul;
  while (P.xp >= P.xpNext){
    P.xp -= P.xpNext; P.lvl++; P.xpNext = need(P.lvl); pendingLv++; P.attrPts++;
    if ((P.lvl - 1) % 6 === 0 && state === 'play') banner('突破！' + realmName(P.lvl));
  }
}
function hurt(d, src){
  if (P.inv > 0 || state !== 'play') return;
  if (Math.random() < P.st.dodge){ P.inv = 0.2; texts.push({ x:P.x, y:P.y - 26, v:'闪', t:0, heal:true }); return; }
  d *= P.st.armorMul;
  P.hp -= d; P.inv = 0.45; shake = 6; sfx('hurt');
  if (src){
    if (P.st.thorns && !src.dead) hit(src, P.st.thorns, P.x, P.y, 60, null);
    if (src.afx && src.afx.includes('vamp')) src.hp = Math.min(src.maxHp, src.hp + src.maxHp * (src.elite ? 0.03 : 0.1));
    if (src.afx && src.afx.includes('frost')) P.slowT = 1.2;
  }
  if (P.hp <= 0){
    if (pack.guard()) return; if (P.revives > 0) revive();
    else if (canBingjie()) openBingjie();
    else { P.hp = 0; gameOver(false); }
  }
}
function clearAround(r, bossPct){
  for (const e of enemies){
    if (e.dead) continue;
    const dd = d2(e, P);
    if (dd < r * r){
      if (e.boss || e.guardian){ e.hp -= e.maxHp * bossPct; const m = Math.sqrt(dd) || 1; e.kx += (e.x - P.x) / m * 600; e.ky += (e.y - P.y) / m * 600; if (e.hp <= 0) kill(e); }
      else kill(e);
    }
  }
  ebullets = []; bombs = [];
  fx.push({ k:'ring', x:P.x, y:P.y, r, t:0, dur:0.6 });
}
function revive(){ P.revives--; P.hp = P.st.maxHp * 0.6; P.inv = 2.5; clearAround(320, 0); banner('神念推演，逆转生死'); sfx('evo'); updSkillsHud(); }
function canBingjie(){ return !P.bingjie && Object.keys(P.sk).some(k => SK[k].cat !== 'p' && P.sk[k] >= 3); }

/* ========== 妖物行为 ========== */
function shoot(e, ang, spd, dmg){ ebullets.push({ x:e.x, y:e.y, vx:Math.cos(ang) * spd, vy:Math.sin(ang) * spd, life:4, dmg, r:5, src:e }); }
function updEnemies(dt){
  const far = Math.hypot(W, H) * 0.75, R = Math.hypot(W, H) / 2 + 40, damp = Math.exp(-dt * 8), core = STAGE.core;
  for (const e of enemies){
    if (e.dead) continue;
    const tgt = e.toCore && core && core.hp > 0 ? core : pack.bait(e);
    const dx = tgt.x - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy) || 1, toP = Math.atan2(P.y - e.y, P.x - e.x), dP = Math.hypot(P.x - e.x, P.y - e.y);
    e.flash = Math.max(0, e.flash - dt); e.swCd -= dt; e.slowT -= dt; e.coreCd -= dt;
    if (e.stunT > 0) e.stunT -= dt;
    else {
      let mx = dx / d, my = dy / d, sp = e.spd * (e.slowT > 0 ? 0.5 : 1);
      if (e.wobble){ const w = Math.sin(time * 6 + e.wob) * 0.8, nx = mx - my * w, ny = my + mx * w, m = Math.hypot(nx, ny); mx = nx / m; my = ny / m; }
      if (e.ranged && tgt === P){
        if (d < 170){ mx = -mx; my = -my; } else if (d < 240){ const tx = -my; my = mx; mx = tx; sp *= 0.6; }
        e.shot -= dt;
        if (e.shot <= 0 && d < 420){ e.shot = 2.6; shoot(e, toP, 170, 10 * dmgMult()); sfx('shoot'); }
      }
      if (e.boss){
        const enr = e.hp < e.maxHp * 0.5; if (enr && !e.enraged){ e.enraged = true; e.spd *= 1.25; banner(e.name + '狂暴了'); }
        e.cc -= dt * (enr ? 1.4 : 1);
        if (e.charge > 0){ e.charge -= dt; sp = e.spd * 4.5; mx = e.cdx; my = e.cdy; }
        else if (e.cc <= 0){ e.charge = 0.7; e.cc = e.kind === 2 ? 5 : 4; e.cdx = mx; e.cdy = my; }
        if (e.kind >= 1){
          e.shot -= dt * (enr ? 1.4 : 1);
          if (e.shot <= 0){
            const bd = 12 * dmgMult();
            if (e.kind === 1){ e.shot = 2.5; const n = enr ? 7 : 5; for (let i = 0; i < n; i++) shoot(e, toP + (i - (n - 1) / 2) * 0.22, 190, bd); }
            else { e.shot = 3; const off = Math.random() * 6, n = enr ? 20 : 14; for (let i = 0; i < n; i++) shoot(e, off + i / n * Math.PI * 2, 160, bd); }
            sfx('shoot');
          }
        }
        if (e.kind === 2){ e.summon -= dt; if (e.summon <= 0){ e.summon = 8; for (let i = 0; i < 6; i++) spawn('swarm', e.x + rand(-40, 40), e.y + rand(-40, 40), { afxN:0 }); } }
      }
      e.x += mx * sp * dt; e.y += my * sp * dt;
    }
    e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= damp; e.ky *= damp;
    if (tgt!==P && tgt!==core && d<e.r+14) pack.contact(e,tgt); else if (dP < e.r + P.r) hurt(e.dmg, e);
    if (core && e.toCore && d < e.r + core.r && e.coreCd <= 0){ core.hp -= e.dmg * 0.35; e.coreCd = 1.2; }
    if (dP > far && !e.toCore && !e.boss && !e.elite){ const ux = (P.x - e.x) / dP, uy = (P.y - e.y) / dP; e.x = P.x + ux * R; e.y = P.y + uy * R; }
  }
}
function separate(){
  const cs = 32, g = new Map();
  for (const e of enemies){ if (e.dead) continue; const k = Math.floor(e.x / cs) + ',' + Math.floor(e.y / cs); let a = g.get(k); if (!a) g.set(k, a = []); a.push(e); }
  for (const e of enemies){
    if (e.dead) continue;
    const cx = Math.floor(e.x / cs), cy = Math.floor(e.y / cs);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){
      const a = g.get((cx + i) + ',' + (cy + j)); if (!a) continue;
      for (const o of a){
        if (o === e) continue;
        const dx = e.x - o.x, dy = e.y - o.y, dd = dx * dx + dy * dy, rr = e.r + o.r;
        if (dd < rr * rr && dd > 0.01){ const dist = Math.sqrt(dd), p = (rr - dist) * 0.5 * (o.mass / (e.mass + o.mass)); e.x += dx / dist * p; e.y += dy / dist * p; }
      }
    }
  }
}
function updBullets(dt){
  for (const b of ebullets){
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) b.dead = true;
    else if (d2(b, P) < (b.r + P.r - 2) ** 2){ b.dead = true; hurt(b.dmg, b.src); }
  }
  ebullets = ebullets.filter(b => !b.dead);
  for (const b of bombs){ b.t += dt; if (b.t >= b.dur){ b.dead = true; fx.push({ k:'boom', x:b.x, y:b.y, r:b.r, t:0, dur:0.35 }); if (d2(b, P) < (b.r + P.r) ** 2) hurt(b.dmg); } }
  bombs = bombs.filter(b => !b.dead);
}

/* ========== 投射物、天降、召唤 ========== */
function updProjs(dt){
  for (const p of projs){
    if (p.k === 'wind'){ p.rad += p.vr * dt; p.ang += p.va * dt; p.x = P.x + Math.cos(p.ang) * p.rad; p.y = P.y + Math.sin(p.ang) * p.rad; }
    else { p.x += p.vx * dt; p.y += p.vy * dt; }
    p.life -= dt; p.spin += dt * 8;
    if (p.life <= 0){ p.dead = true; if (p.boom) explode(p.x, p.y, p.boom, p.dmg, p.cat, p.burn, p.eff); continue; }
    for (const e of enemies){
      if (e.dead || p.hits.has(e)) continue;
      if (d2(p, e) < (e.r + p.r) ** 2){
        if (p.boom){ p.dead = true; explode(p.x, p.y, p.boom, p.dmg, p.cat, p.burn, p.eff); break; }
        p.hits.add(e); hit(e, p.dmg, p.x, p.y, p.kb, p.cat, p.eff);
        if (--p.pierce <= 0){ p.dead = true; break; }
      }
    }
  }
  projs = projs.filter(p => !p.dead);
  for (const s of strikes){
    s.t += dt;
    if (s.t >= s.delay){
      s.dead = true;
      swordSpirit.strike(s,()=>aoe(s.x, s.y, s.r, s.dmg, 120, s.cat, s.stun ? { stun:s.stun } : null));
      fx.push({ k:s.k === 'seal' ? 'slam' : 'boom', x:s.x, y:s.y, r:s.r, t:0, dur:0.4 });
      shake = Math.max(shake, s.k === 'seal' ? 8 : 4); sfx(s.k === 'seal' ? 'slam' : 'boom');
      if (s.burn && zones.length < 30) zones.push({ x:s.x, y:s.y, r:s.r * 0.9, t:0, dur:3, tick:0, dmg:s.dmg * 0.25 });
    }
  }
  strikes = strikes.filter(s => !s.dead);
  for (const z of zones){ z.t += dt; z.tick -= dt; if (z.tick <= 0){ z.tick = 0.35; aoe(z.x, z.y, z.r, z.dmg, 10, 'g', z.eff); } }
  zones = zones.filter(z => z.t < z.dur);
}
function updAllies(dt){
  const bs = P.sk.banner ? S('banner') : null, ng = bs ? bs.n : 0;
  const ps = P.sk.beast ? S('beast') : null, np = ps ? ps.n : 0;
  for (const [k, n] of [['ghost', ng], ['pet', np]]){
    let cur = allies.filter(a => a.k === k);
    if (cur.length > n){ allies = allies.filter(a => a.k !== k); cur = []; }
    while (cur.length < n){ const a = { k, x:P.x + rand(-20, 20), y:P.y + rand(-20, 20), cd:0, wob:Math.random() * 6 }; allies.push(a); cur.push(a); }
  }
  for (const a of allies){
    const ghost = a.k === 'ghost', crow = !ghost && P.beastType === 'crow';
    const dmg = ghost ? bs.dmg : ps.dmg * P.st.petMul * (P.beastType === 'wolf' ? 1.3 : 1), spd = ghost ? bs.spd : ps.spd;
    a.cd -= dt;
    let t = a.tgt;
    if (!t || t.dead || d2(t, P) > 420 * 420) t = a.tgt = nearest(a.x, a.y, 320);
    let tx, ty;
    if (t){ tx = t.x; ty = t.y; } else { const ang = time * 1.5 + a.wob; tx = P.x + Math.cos(ang) * 50; ty = P.y + Math.sin(ang) * 50; }
    const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1;
    const stop = crow && t ? 110 : 0, mv = Math.min(Math.max(0, d - stop), spd * dt);
    a.x += dx / d * mv; a.y += dy / d * mv; a.face = Math.atan2(dy, dx);
    if (t && a.cd <= 0){
      if (crow && d < 140){ a.cd = 0.8; projs.push(mkProj({ k:'fire', x:a.x, y:a.y, vx:dx / d * 360, vy:dy / d * 360, life:0.6, dmg, boom:36, r:6, cat:'w' })); }
      else if (!crow && d < t.r + 10){
        a.cd = ghost ? 0.5 : 0.7;
        if (ghost && P.evo.banner) aoe(a.x, a.y, 40, dmg, 40, 'w'); else hit(t, dmg, a.x, a.y, 60, 'w');
        if (!ghost && P.beastType === 'fox') heal(1);
        if (!ghost && P.evo.beast) heal(dmg * 0.04);
      }
    }
    if (d2(a, P) > 500 * 500){ a.x = P.x; a.y = P.y; }
  }
}
function updOrbs(dt){
  for (const o of orbs){
    const dx = P.x - o.x, dy = P.y - o.y, d = Math.hypot(dx, dy);
    if (o.mag || d < P.st.pick){ o.mag = true; o.sp = (o.sp || 150) + 900 * dt; const m = Math.min(o.sp * dt, d); if (d > 0){ o.x += dx / d * m; o.y += dy / d * m; } }
    if (d < P.r + 8){
      o.dead = true;
      if (o.heal){ heal(o.heal, true); sfx('heal'); }
      else if (o.chest){ pendingLv++; banner('获得机缘'); sfx('chest'); }
      else if (o.stone){ P.stones += o.stone; STAGE.stones += o.stone; sfx('coin'); }
      else { gainXp(o.v); sfx('pick'); }
    }
  }
  orbs = orbs.filter(o => !o.dead);
  for (const l of loot){
    const dx = P.x - l.x, dy = P.y - l.y, d = Math.hypot(dx, dy);
    if (l.mag){ const m = Math.min(500 * dt, d); if (d > 0){ l.x += dx / d * m; l.y += dy / d * m; } }
    if (d < P.r + 14){ l.dead = true; addToBag(l.item); banner(RAR[l.item.rar] + '·' + l.item.name); sfx('equip'); }
  }
  loot = loot.filter(l => !l.dead);
}
function updFx(dt){
  for (const f of fx){ f.t += dt; if (f.k === 'spark'){ f.x += f.vx * dt; f.y += f.vy * dt; } }
  fx = fx.filter(f => f.t < f.dur);
  for (const t of texts) t.t += dt;
  texts = texts.filter(t => t.t < 0.7);
}
function updMarks(dt){
  for (const m of marks){
    m.life -= dt;
    if (m.life <= 0) m.dead = true;
    else if (d2(m, P) < 30 * 30 && state === 'play'){ m.dead = true; openQuickEvent(); break; }
  }
  marks = marks.filter(m => !m.dead);
}

/* ========== 主更新 ========== */
function update(dt){
  time += dt; STAGE.t += dt;
  const v = inputVec(), sp = P.st.speed * (P.slowT > 0 ? 0.6 : 1);
  P.x += v.x * sp * dt; P.y += v.y * sp * dt;
  if (v.x || v.y){ P.walk += dt; P.faceA = Math.atan2(v.y, v.x); }
  P.inv = Math.max(0, P.inv - dt); P.slowT -= dt; P.atkT -= dt;
  if (!P.st.noRegen) P.hp = Math.min(P.st.maxHp, P.hp + P.st.regen * P.st.healMul * dt);
  shake = Math.max(0, shake - dt * 30);
  updStage(dt); if (state !== 'play') return;
  updEnemies(dt); separate(); updBullets(dt);
  if (state === 'play') updWeapon(dt);
  for (const k of Object.keys(P.sk)){ const s = SK[k]; if (s.upd && state === 'play' && (!isPureSummoner() || s.summon)) s.upd(dt, S(k)); }
  if (!P.sk.drain) beams = [];
  updAllies(dt); updProjs(dt); updWaves(dt); updOrbs(dt); updFx(dt); updWeather(dt);
  enemies = enemies.filter(e => !e.dead || e.boss || e.guardian);
  enemies = enemies.filter(e => !e.dead);
  if (state !== 'play') return;
  updMarks(dt);
  if (state !== 'play') return;
  hud();
  if (pendingLv > 0) openLevelUp();
}

/* ========== 天气粒子 ========== */
let weather = [];
function initWeather(){ weather = []; for (let i = 0; i < 45; i++) weather.push(newParticle(true)); }
function newParticle(init){
  const sc = P ? P.scene : 'bamboo';
  const p = { x:rand(0, W), y:init ? rand(0, H) : -10, a:rand(0, 6), s:rand(0.6, 1.2) };
  if (sc === 'desert'){ p.x = init ? rand(0, W) : -20; p.y = rand(0, H); }
  if (sc === 'underworld'){ p.y = init ? rand(0, H) : H + 10; }
  return p;
}
function updWeather(dt){
  const sc = P ? P.scene : 'bamboo';
  for (let i = 0; i < weather.length; i++){
    const p = weather[i];
    if (sc === 'bamboo'){ p.x += (-20 + Math.sin(time + i) * 15) * dt * p.s; p.y += 30 * dt * p.s; p.a += dt * 2; }
    else if (sc === 'desert'){ p.x += 260 * dt * p.s; p.y += Math.sin(time * 2 + i) * 10 * dt; }
    else { p.y -= 22 * dt * p.s; p.x += Math.sin(time * 1.5 + i) * 12 * dt; }
    if (p.y > H + 20 || p.x < -30 || p.x > W + 30 || p.y < -20) weather[i] = newParticle(false);
  }
}
function drawWeather(){
  const c = ctx, sc = P ? P.scene : 'bamboo';
  for (const p of weather){
    if (sc === 'bamboo'){
      c.globalAlpha = 0.45; c.fillStyle = C.jade; c.save(); c.translate(p.x, p.y); c.rotate(p.a);
      c.beginPath(); c.ellipse(0, 0, 6 * p.s, 2 * p.s, 0, 0, 7); c.fill(); c.restore();
    } else if (sc === 'desert'){
      c.globalAlpha = 0.3; c.strokeStyle = C.gold; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 18 * p.s, p.y); c.stroke();
    } else {
      c.globalAlpha = 0.35 + 0.25 * Math.sin(time * 3 + p.a); c.fillStyle = p.a > 3 ? C.spirit : C.violet;
      c.beginPath(); c.arc(p.x, p.y, 2.2 * p.s, 0, 7); c.fill();
    }
  }
  c.globalAlpha = 1;
}

/* ========== 地面 ========== */
function drawGround(cx, cy, sceneK){
  const c = ctx, sc = SCENES[sceneK], g = 110;
  c.globalAlpha = sc.ta; c.fillStyle = C[sc.tint]; c.fillRect(cx, cy, W, H); c.globalAlpha = 1;
  const x0 = Math.floor(cx / g) - 1, y0 = Math.floor(cy / g) - 1, x1 = Math.ceil((cx + W) / g) + 1, y1 = Math.ceil((cy + H) / g) + 2;
  c.lineCap = 'round';
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++){
    const h = hash(i, j), h2 = hash(j + 7, i - 3), x = i * g + h * 70, y = j * g + h2 * 70;
    if (sceneK === 'bamboo') groundBamboo(x, y, h, h2);
    else if (sceneK === 'desert') groundDesert(x, y, h, h2);
    else groundUnder(x, y, h, h2);
  }
  c.globalAlpha = 1;
}
function tuft(x, y, a){
  const c = ctx; c.globalAlpha = a; c.strokeStyle = C.ink; c.lineWidth = 1.2; c.beginPath();
  c.moveTo(x - 4, y); c.lineTo(x - 7, y - 7); c.moveTo(x, y); c.lineTo(x, y - 10); c.moveTo(x + 4, y); c.lineTo(x + 7, y - 6); c.stroke();
}
function groundBamboo(x, y, h, h2){
  const c = ctx;
  if (h < 0.3) tuft(x, y, 0.16);
  else if (h < 0.38){ c.globalAlpha = 0.1; c.fillStyle = C.ink; c.beginPath(); c.ellipse(x, y, 10, 6, 0, 0, 7); c.fill(); }
  else if (h < 0.5){
    for (let k = 0; k < 3; k++){
      const sx = x + k * 8 - 8 + h2 * 4, ht = 60 + ((h2 * 13 + k * 0.37) % 1) * 50, lean = (h2 - 0.5) * 8;
      c.globalAlpha = 0.42; c.strokeStyle = C.jade; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(sx, y); c.lineTo(sx + lean, y - ht); c.stroke();
      c.globalAlpha = 0.5; c.strokeStyle = C.ink; c.lineWidth = 1;
      for (let n = 18; n < ht; n += 18){ const nx = sx + lean * n / ht; c.beginPath(); c.moveTo(nx - 2.5, y - n); c.lineTo(nx + 2.5, y - n); c.stroke(); }
      c.globalAlpha = 0.4; c.fillStyle = C.jade;
      for (let l = 0; l < 3; l++){
        const lx = sx + lean, ly = y - ht + l * 10, a = (l % 2 ? 0.5 : -0.5) + Math.sin(time * 1.5 + h * 9 + l) * 0.08;
        c.save(); c.translate(lx, ly); c.rotate(a); c.beginPath(); c.ellipse(l % 2 ? 9 : -9, 0, 10, 2.4, 0, 0, 7); c.fill(); c.restore();
      }
    }
  } else if (h < 0.53){
    c.globalAlpha = 0.18; c.fillStyle = C.spirit; c.beginPath(); c.ellipse(x, y, 34, 14, 0, 0, 7); c.fill();
    c.globalAlpha = 0.3; c.fillStyle = C.jade; c.beginPath(); c.ellipse(x + 10, y - 2, 6, 3, 0, 0, 7); c.fill();
  }
}
function groundDesert(x, y, h, h2){
  const c = ctx;
  if (h < 0.28){ c.globalAlpha = 0.2; c.strokeStyle = C.gold; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + 20, 40, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
  else if (h < 0.35){
    c.globalAlpha = 0.45; c.strokeStyle = C.bone; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 9, y - 4); c.lineTo(x + 9, y + 4); c.moveTo(x - 9, y + 4); c.lineTo(x + 9, y - 4); c.stroke();
    c.fillStyle = C.bone; c.beginPath(); c.arc(x + 14, y - 2, 5, 0, 7); c.fill();
    c.globalAlpha = 0.5; c.fillStyle = C.ink; c.fillRect(x + 12, y - 3, 1.5, 1.5); c.fillRect(x + 15, y - 3, 1.5, 1.5);
  } else if (h < 0.42){
    const a = (h2 - 0.5) * 0.6;
    c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = 0.5;
    c.fillStyle = C.stone; c.beginPath(); c.moveTo(-2, 0); c.lineTo(2, 0); c.lineTo(1.5, -26); c.lineTo(-1.5, -22); c.closePath(); c.fill();
    c.fillStyle = C.ink; c.fillRect(-6, -28, 12, 2.5); c.fillRect(-1.2, -36, 2.4, 8);
    c.restore();
    c.globalAlpha = 0.15; c.fillStyle = C.ink; c.beginPath(); c.ellipse(x, y + 1, 7, 2, 0, 0, 7); c.fill();
  } else if (h < 0.5){
    c.globalAlpha = 0.18; c.strokeStyle = C.ink; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 6, y + 3); c.lineTo(x + 4, y - 4); c.lineTo(x + 18, y + 2); c.moveTo(x - 6, y + 3); c.lineTo(x - 4, y + 12); c.stroke();
  } else if (h < 0.53){
    c.globalAlpha = 0.35; c.fillStyle = C.cinnabar; c.fillRect(x - 1, y - 40, 2, 40);
    c.beginPath(); c.moveTo(x + 1, y - 40); c.lineTo(x + 22 + Math.sin(time * 4 + h) * 3, y - 34); c.lineTo(x + 1, y - 28); c.fill();
  }
}
function groundUnder(x, y, h, h2){
  const c = ctx;
  if (h < 0.18){
    c.globalAlpha = 0.35; c.fillStyle = C.stone;
    c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x - 9, y - 16); c.arc(x, y - 16, 9, Math.PI, 0); c.lineTo(x + 9, y); c.closePath(); c.fill();
    c.globalAlpha = 0.4; c.strokeStyle = C.ink; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 20); c.lineTo(x, y - 8); c.moveTo(x - 4, y - 16); c.lineTo(x + 4, y - 16); c.stroke();
  } else if (h < 0.25){
    c.globalAlpha = 0.5; c.strokeStyle = C.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 28); c.lineTo(x + 8, y - 28); c.stroke();
    const f = Math.sin(time * 6 + h * 20) * 1.5;
    c.globalAlpha = 0.25; c.fillStyle = C.spirit; c.beginPath(); c.arc(x + 8, y - 22, 9 + f, 0, 7); c.fill();
    c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x + 8, y - 22, 3, 5 + f * 0.5, 0, 0, 7); c.fill();
  } else if (h < 0.33){
    c.globalAlpha = 0.35; c.fillStyle = C.gold;
    for (let k = 0; k < 3; k++){ const px = x + (hash(k, h * 9) - 0.5) * 40, py = y + (hash(h * 9, k) - 0.5) * 20; c.beginPath(); c.arc(px, py, 4, 0, 7); c.fill(); c.fillStyle = C.bg; c.fillRect(px - 1.2, py - 1.2, 2.4, 2.4); c.fillStyle = C.gold; }
  } else if (h < 0.4){
    c.globalAlpha = 0.3; c.strokeStyle = C.ink; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, y - 30); c.lineTo(x - 10, y - 44); c.moveTo(x + 2, y - 30); c.lineTo(x + 14, y - 40); c.lineTo(x + 18, y - 52); c.stroke();
  } else if (h < 0.5) tuft(x, y, 0.1);
}

/* ========== 妖物绘制 ========== */
function eyes(x, y, r, size, col){ const c = ctx; c.fillStyle = col; c.beginPath(); c.arc(x - r * 0.32, y - r * 0.1, size, 0, 7); c.arc(x + r * 0.32, y - r * 0.1, size, 0, 7); c.fill(); }
function horns(x, y, r, col){
  const c = ctx, hr = r * 0.55; c.fillStyle = col;
  c.beginPath(); c.moveTo(x - hr, y - r * 0.7); c.lineTo(x - hr * 0.6, y - r * 1.35); c.lineTo(x - hr * 0.15, y - r * 0.85); c.fill();
  c.beginPath(); c.moveTo(x + hr, y - r * 0.7); c.lineTo(x + hr * 0.6, y - r * 1.35); c.lineTo(x + hr * 0.15, y - r * 0.85); c.fill();
}
function humanoid(x, y, r, o, face, wob){
  const c = ctx, st = Math.sin(time * 9 + wob) * r * 0.3, fxv = Math.cos(face), fyv = Math.sin(face);
  c.lineCap = 'round'; c.lineWidth = Math.max(2, r * 0.26); c.strokeStyle = o.limb || o.body;
  c.beginPath(); c.moveTo(x - r * 0.25, y + r * 0.4); c.lineTo(x - r * 0.3 + st, y + r * 1.1); c.moveTo(x + r * 0.25, y + r * 0.4); c.lineTo(x + r * 0.3 - st, y + r * 1.1); c.stroke();
  c.beginPath();
  if (o.armsFwd){ c.moveTo(x - r * 0.4, y - r * 0.3); c.lineTo(x - r * 0.4 + fxv * r * 1.2, y - r * 0.3 + fyv * r * 0.5); c.moveTo(x + r * 0.4, y - r * 0.3); c.lineTo(x + r * 0.4 + fxv * r * 1.2, y - r * 0.3 + fyv * r * 0.5); }
  else { c.moveTo(x - r * 0.5, y - r * 0.3); c.lineTo(x - r * 0.75, y + r * 0.3 - st * 0.5); c.moveTo(x + r * 0.5, y - r * 0.3); c.lineTo(x + r * 0.75, y + r * 0.3 + st * 0.5); }
  c.stroke();
  c.fillStyle = o.body; c.strokeStyle = C.ink; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - r * 0.58, y + r * 0.5); c.lineTo(x + r * 0.58, y + r * 0.5); c.lineTo(x + r * 0.45, y - r * 0.45); c.lineTo(x - r * 0.45, y - r * 0.45); c.closePath(); c.fill(); if (o.outline) c.stroke();
  if (o.ribs){ c.globalAlpha = 0.6; for (let i = 0; i < 3; i++){ c.beginPath(); c.moveTo(x - r * 0.35, y - r * 0.25 + i * r * 0.25); c.lineTo(x + r * 0.35, y - r * 0.25 + i * r * 0.25); c.stroke(); } c.globalAlpha = 1; }
  if (o.armor){ c.fillStyle = o.armor; c.fillRect(x - r * 0.5, y - r * 0.15, r, r * 0.22); c.fillRect(x - r * 0.6, y - r * 0.5, r * 0.3, r * 0.25); c.fillRect(x + r * 0.3, y - r * 0.5, r * 0.3, r * 0.25); }
  const hy = y - r * 0.85, hr = r * 0.42;
  c.fillStyle = o.head; c.beginPath();
  if (o.longface) c.ellipse(x, hy, hr * 0.75, hr * 1.35, 0, 0, 7); else c.arc(x, hy, hr, 0, 7);
  c.fill(); if (o.outline) c.stroke();
  eyes(x, hy + hr * 0.1, hr * 2, Math.max(1.2, r * 0.08), o.eye || C.ink);
  if (o.horns){ c.fillStyle = o.horns; c.beginPath(); c.moveTo(x - hr, hy - hr * 0.3); c.quadraticCurveTo(x - hr * 2, hy - hr * 1.2, x - hr * 1.3, hy - hr * 1.9); c.lineTo(x - hr * 0.5, hy - hr * 0.8); c.fill();
    c.beginPath(); c.moveTo(x + hr, hy - hr * 0.3); c.quadraticCurveTo(x + hr * 2, hy - hr * 1.2, x + hr * 1.3, hy - hr * 1.9); c.lineTo(x + hr * 0.5, hy - hr * 0.8); c.fill(); }
  if (o.qinghat){ c.fillStyle = C.ink; c.beginPath(); c.ellipse(x, hy - hr * 0.7, hr * 1.3, hr * 0.35, 0, 0, 7); c.fill(); c.fillRect(x - hr * 0.7, hy - hr * 1.3, hr * 1.4, hr * 0.6); c.fillStyle = C.cinnabar; c.beginPath(); c.arc(x, hy - hr * 1.45, hr * 0.25, 0, 7); c.fill();
    c.fillStyle = '#e6c84a'; c.fillRect(x - hr * 0.3, hy - hr * 0.5, hr * 0.6, hr * 1.2); c.strokeStyle = C.cinnabar; c.beginPath(); c.moveTo(x, hy - hr * 0.4); c.lineTo(x, hy + hr * 0.6); c.stroke(); }
  if (o.tallhat){ c.fillStyle = o.tallhat; c.strokeStyle = C.ink; c.beginPath(); c.moveTo(x - hr * 0.8, hy - hr * 0.6); c.lineTo(x + hr * 0.8, hy - hr * 0.6); c.lineTo(x + hr * 0.5, hy - hr * 3); c.lineTo(x - hr * 0.5, hy - hr * 3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = C.cinnabar; c.fillRect(x - 1, hy + hr * 0.5, 2, hr * 1.1); }
  if (o.helm){ c.fillStyle = o.helm; c.beginPath(); c.arc(x, hy - hr * 0.2, hr * 1.05, Math.PI, 0); c.fill(); }
  if (o.plume){ c.fillStyle = o.plume; c.beginPath(); c.moveTo(x, hy - hr * 1.2); c.quadraticCurveTo(x - hr * 1.5, hy - hr * 2.4, x - hr * 2.2, hy - hr * 1.2); c.quadraticCurveTo(x - hr, hy - hr * 1.6, x, hy - hr * 1.2); c.fill(); }
  if (o.bow){ c.strokeStyle = C.gold; c.lineWidth = 1.5; c.beginPath(); c.arc(x + fxv * r * 0.8, y - r * 0.2, r * 0.7, face - 1.2, face + 1.2); c.stroke(); }
  if (o.flames){ c.globalAlpha = 0.5; c.fillStyle = C.gold; for (let i = 0; i < 3; i++){ const fx2 = x + (i - 1) * r * 0.5, fl = Math.sin(time * 14 + i) * 3; c.beginPath(); c.moveTo(fx2 - 4, hy - hr * 0.6); c.quadraticCurveTo(fx2, hy - hr * 2.4 - fl, fx2 + 4, hy - hr * 0.6); c.fill(); } c.globalAlpha = 1; }
  if (o.weapon){ c.strokeStyle = C.stone; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + r * 0.75, y + r * 0.3); c.lineTo(x + r * 1.1, y - r * 1.4); c.stroke(); c.fillStyle = C.stone; c.beginPath(); c.arc(x + r * 1.1, y - r * 1.4, r * 0.35, Math.PI * 0.5, Math.PI * 1.5); c.fill(); }
}
function wings(x, y, r, col, acc, e, beak){
  const c = ctx, flap = Math.sin(time * 22 + e.wob) * r * 0.6, s = r / 8;
  c.fillStyle = col; c.beginPath();
  c.moveTo(x, y); c.quadraticCurveTo(x - 9 * s, y - 8 * s - flap, x - 16 * s, y - 2 * s + flap); c.quadraticCurveTo(x - 8 * s, y + s, x, y + 4 * s);
  c.quadraticCurveTo(x + 8 * s, y + s, x + 16 * s, y - 2 * s + flap); c.quadraticCurveTo(x + 9 * s, y - 8 * s - flap, x, y); c.fill();
  c.beginPath(); c.arc(x, y + s, 5 * s, 0, 7); c.fill();
  if (beak){ c.fillStyle = C.bone; c.beginPath(); c.arc(x, y - 3 * s, 3 * s, 0, 7); c.fill(); c.fillStyle = C.gold; c.beginPath(); c.moveTo(x - 1.5 * s, y - 2 * s); c.lineTo(x + 1.5 * s, y - 2 * s); c.lineTo(x, y + 2 * s); c.fill(); }
  else { c.fillStyle = acc; c.fillRect(x - 3 * s, y - s, 2 * s, 2 * s); c.fillRect(x + s, y - s, 2 * s, 2 * s); }
}
function flame(x, y, r, col, e){
  const c = ctx, fl = Math.sin(time * 12 + e.wob) * 2;
  c.globalAlpha = 0.25; c.fillStyle = col; c.beginPath(); c.arc(x, y, r + 6 + fl, 0, 7); c.fill(); c.globalAlpha = 1;
  c.beginPath(); c.moveTo(x, y - r * 2 - fl); c.quadraticCurveTo(x + r * 1.3, y - r * 0.3, x, y + r); c.quadraticCurveTo(x - r * 1.3, y - r * 0.3, x, y - r * 2 - fl); c.fill();
  eyes(x, y, r, 1.8, C.bg);
}
function quad(x, y, r, face, col, eyec){
  const c = ctx; c.save(); c.translate(x, y); c.rotate(face);
  c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * 1.4, r * 0.75, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(r * 0.6, -r * 0.5); c.lineTo(r * 0.9, -r * 1.1); c.lineTo(r * 1.2, -r * 0.4); c.fill();
  c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * 1.3, 0); c.quadraticCurveTo(-r * 2, -r * 0.6, -r * 2.1, r * 0.2); c.stroke();
  c.fillStyle = eyec; c.beginPath(); c.arc(r * 0.95, -2, 1.8, 0, 7); c.fill();
  c.restore();
}
function sheet(x, y, r, col){
  const c = ctx; c.globalAlpha = 0.85; c.fillStyle = col;
  c.beginPath(); c.arc(x, y - r * 0.3, r, Math.PI, 0); c.lineTo(x + r, y + r * 0.8);
  for (let i = 0; i <= 4; i++){ const px = x + r - i * r / 2; c.lineTo(px, y + r * 0.8 + (i % 2 ? -4 : 0) + Math.sin(time * 8 + i) * 2); }
  c.closePath(); c.fill(); c.globalAlpha = 1;
  c.fillStyle = C.ink; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, 2.2, 3.5, 0, 0, 7); c.ellipse(x + r * 0.35, y - r * 0.4, 2.2, 3.5, 0, 0, 7); c.fill();
}
function scorpion(x, y, r, face, e){
  const c = ctx; c.save(); c.translate(x, y); c.rotate(face);
  c.fillStyle = C.gold; c.strokeStyle = C.ink; c.lineWidth = 1;
  for (let i = 0; i < 3; i++){ c.beginPath(); c.ellipse(-i * r * 0.55, 0, r * 0.5, r * 0.45, 0, 0, 7); c.fill(); c.stroke(); }
  c.strokeStyle = C.gold; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-r * 1.2, 0); c.quadraticCurveTo(-r * 2, -r * 1.6, -r * 0.6, -r * 1.4 + Math.sin(time * 6 + e.wob) * 2); c.stroke();
  c.fillStyle = C.cinnabar; c.beginPath(); c.arc(-r * 0.6, -r * 1.4, 2.5, 0, 7); c.fill();
  c.strokeStyle = C.gold; c.lineWidth = 2;
  for (const s of [-1, 1]){ c.beginPath(); c.moveTo(r * 0.3, s * r * 0.3); c.lineTo(r * 0.9, s * r * 0.8); c.lineTo(r * 1.3, s * r * 0.4); c.stroke(); }
  c.lineWidth = 1; c.strokeStyle = C.ink;
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]){ c.beginPath(); c.moveTo(-i * r * 0.5, s * r * 0.4); c.lineTo(-i * r * 0.5 - 2, s * r * 0.9 + Math.sin(time * 18 + i) * 1.5); c.stroke(); }
  c.restore();
}
function drawEnemy(e){
  const c = ctx, bob = Math.sin(time * 8 + e.wob) * 1.5, x = e.x, y = e.y + bob, r = e.r, face = Math.atan2(P.y - e.y, P.x - e.x);
  c.globalAlpha = 0.16; c.fillStyle = C.ink; c.beginPath(); c.ellipse(e.x, e.y + r * (e.wobble ? 1.6 : 1.05), r * 0.9, r * 0.32, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  if (e.elite || e.boss){ c.globalAlpha = 0.22 + 0.1 * Math.sin(time * 5); c.fillStyle = e.boss ? C.cinnabar : C.gold; c.beginPath(); c.arc(x, y, r * 1.45, 0, 7); c.fill(); c.globalAlpha = 1; }
  if (e.toCore){ c.globalAlpha = 0.5; c.strokeStyle = C.cinnabar; c.lineWidth = 1; c.setLineDash([2, 3]); c.beginPath(); c.arc(x, y, r + 3, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  if (e.boss && e.cc < 0.6 && e.charge <= 0){
    c.strokeStyle = C.cinnabar; c.lineWidth = 2; c.globalAlpha = 0.6;
    c.beginPath(); c.arc(x, y, r + 8 + (0.6 - e.cc) * 30, 0, 7); c.stroke(); c.globalAlpha = 1;
  }
  switch (e.skin){
    case 'imp': c.fillStyle = C.cinnabar; c.strokeStyle = C.ink; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
      c.globalAlpha = 0.3; c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.4, r * 0.25, 0, 7); c.fill(); c.globalAlpha = 1;
      horns(x, y, r, C.ink); eyes(x, y, r, 2, C.bg); c.fillStyle = C.bone; c.beginPath(); c.moveTo(x - 3, y + r * 0.35); c.lineTo(x - 1, y + r * 0.6); c.lineTo(x + 1, y + r * 0.35); c.fill(); break;
    case 'wolf': quad(x, y, r, face, C.ink, C.cinnabar); break;
    case 'hound': quad(x, y, r, face, C.violet, C.spirit); break;
    case 'bat': wings(x, y, r, C.violet, C.gold, e); break;
    case 'vulture': wings(x, y, r, C.stone, C.gold, e, true); break;
    case 'wisp': c.fillStyle = C.cinnabar; flame(x, y, r, C.cinnabar, e); break;
    case 'flame': c.fillStyle = C.spirit; flame(x, y, r, C.spirit, e); break;
    case 'golem': c.fillStyle = C.stone; c.beginPath(); if (c.roundRect) c.roundRect(x - r, y - r, r * 2, r * 2, 5); else c.rect(x - r, y - r, r * 2, r * 2); c.fill();
      c.strokeStyle = C.ink; c.globalAlpha = 0.4; c.lineWidth = 1; c.beginPath(); c.moveTo(x - r * 0.6, y + r * 0.3); c.lineTo(x, y + r * 0.6); c.lineTo(x + r * 0.4, y + r * 0.1); c.stroke(); c.globalAlpha = 1;
      c.fillStyle = C.gold; c.fillRect(x - 7, y - 4, 4, 3); c.fillRect(x + 3, y - 4, 4, 3); break;
    case 'tree':
      c.fillStyle = C.stone; c.fillRect(x - 6, y + 2, 12, r * 0.9);
      c.fillStyle = C.jade; for (let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2 + time * 0.5; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.55, y - 6 + Math.sin(a) * r * 0.45, r * 0.6, 0, 7); c.fill(); }
      eyes(x, y, r, 3, C.gold); break;
    case 'skel': humanoid(x, y, r, { body:C.bone, head:C.bone, limb:C.stone, ribs:true, outline:true }, face, e.wob); break;
    case 'archer': humanoid(x, y, r, { body:C.bone, head:C.bone, limb:C.stone, ribs:true, outline:true, bow:true }, face, e.wob); break;
    case 'armorcorpse': humanoid(x, y, r, { body:C.stone, head:C.pale, armor:C.gold, helm:C.gold, outline:true }, face, e.wob); break;
    case 'general': humanoid(x, y, r, { body:C.cinnabar, head:C.bone, armor:C.gold, helm:C.stone, plume:C.cinnabar, outline:true, weapon:true }, face, e.wob); break;
    case 'scorp': scorpion(x, y, r, face, e); break;
    case 'ghost': sheet(x, y, r, C.dark ? C.ink : C.bone); break;
    case 'zombie': humanoid(x, y, r, { body:'#3c4a6b', head:C.pale, limb:'#3c4a6b', armsFwd:true, qinghat:true, outline:true }, face, 0); break;
    case 'wuchang': {
      const white = !e.boss || Math.floor(time / 2) % 2 === 0;
      humanoid(x, y, r, { body:white ? C.bone : '#2b2b30', head:white ? C.bone : '#2b2b30', limb:white ? C.bone : '#2b2b30', tallhat:white ? C.bone : '#2b2b30', outline:true, eye:white ? C.ink : C.cinnabar }, face, e.wob);
      if (e.boss){ c.strokeStyle = C.stone; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x + r * 0.7, y); c.quadraticCurveTo(x + r * 1.6, y + r, x + r * 1.2, y + r * 1.4); c.stroke(); c.setLineDash([]); }
      break; }
    case 'bull': humanoid(x, y, r, { body:C.ink, head:C.stone, horns:C.bone, outline:true, weapon:true, eye:C.cinnabar }, face, e.wob); break;
    case 'horse': humanoid(x, y, r, { body:C.ink, head:C.stone, longface:true, outline:true, weapon:true, eye:C.cinnabar }, face, e.wob);
      c.fillStyle = C.ink; c.beginPath(); c.moveTo(x - r * 0.1, y - r * 1.35); c.quadraticCurveTo(x + r * 0.5, y - r * 1.8, x + r * 0.4, y - r * 0.5); c.lineTo(x + r * 0.2, y - r); c.fill(); break;
    case 'bear':
      c.fillStyle = '#6b4a32'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.beginPath(); c.arc(x - r * 0.65, y - r * 0.75, r * 0.3, 0, 7); c.arc(x + r * 0.65, y - r * 0.75, r * 0.3, 0, 7); c.fill();
      c.fillStyle = '#c9a77c'; c.beginPath(); c.ellipse(x, y + r * 0.15, r * 0.4, r * 0.3, 0, 0, 7); c.fill();
      c.fillStyle = C.ink; c.beginPath(); c.arc(x, y + r * 0.05, r * 0.1, 0, 7); c.fill(); eyes(x, y - r * 0.15, r, 3, C.ink); break;
    case 'fox':
      c.fillStyle = C.cinnabar;
      for (let i = 0; i < 9; i++){ const a = Math.PI * 0.35 + i * 0.13 + Math.sin(time * 3 + i) * 0.08; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, 16, 6, a, 0, 7); c.fill(); }
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); horns(x, y, r, C.cinnabar);
      c.fillStyle = C.bone; c.beginPath(); c.moveTo(x - r * 0.6, y + r * 0.1); c.lineTo(x + r * 0.6, y + r * 0.1); c.lineTo(x, y + r * 0.8); c.fill();
      eyes(x, y, r, 3.5, C.gold); break;
    case 'drought': humanoid(x, y, r, { body:C.cinnabar, head:C.cinnabar, flames:true, outline:true, eye:C.gold }, face, e.wob); break;
    case 'demon':
      c.globalAlpha = 0.2 + 0.1 * Math.sin(time * 4); c.fillStyle = C.violet; c.beginPath(); c.arc(x, y, r * 1.6, 0, 7); c.fill(); c.globalAlpha = 1;
      c.fillStyle = C.violet; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); horns(x, y, r, C.gold); eyes(x, y, r, 4, C.cinnabar); break;
    default: c.fillStyle = C.cinnabar; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  if (e.flash > 0){ c.globalAlpha = 0.55; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y - (e.boss ? 0 : r * 0.2), r * 1.05, 0, 7); c.fill(); c.globalAlpha = 1; }
  if (e.slowT > 0 || e.stunT > 0){ c.globalAlpha = 0.5; c.strokeStyle = e.stunT > 0 ? C.gold : C.spirit; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.stroke(); c.globalAlpha = 1; }
  if (e.afx && e.afx.length){
    c.font = '700 10px "Noto Serif SC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    e.afx.forEach((k, i) => { const sx = x + (i - (e.afx.length - 1) / 2) * 14, sy = y - r - (e.elite || e.boss ? 34 : 14);
      c.fillStyle = C.cinnabar; c.fillRect(sx - 6, sy - 6, 12, 12); c.fillStyle = '#fff'; c.fillText(AFX[k].n, sx, sy + 0.5); });
    c.textBaseline = 'alphabetic';
  }
  if (e.elite){ const w = 34, ratio = Math.max(0, e.hp / e.maxHp); c.fillStyle = C.ink; c.globalAlpha = 0.25; c.fillRect(x - w / 2, y - r - 22, w, 4); c.globalAlpha = 1; c.fillStyle = C.cinnabar; c.fillRect(x - w / 2, y - r - 22, w * ratio, 4); }
}

/* ========== 主角绘制 ========== */
const AURA_COL = () => [C.stone, C.jade, C.gold, C.spirit, C.violet, C.cinnabar, C.gold, C.spirit, C.gold];
function drawHeld(type, x, y, a, big){
  const c = ctx; c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round';
  const s = big ? 1.2 : 1; c.scale(s, s);
  switch (type){
    case 'jian': c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.stroke();
      c.strokeStyle = C.bone; c.lineWidth = 2.4; c.beginPath(); c.moveTo(3, 0); c.lineTo(22, 0); c.stroke(); c.strokeStyle = C.ink; c.lineWidth = 0.8; c.stroke();
      c.fillStyle = C.gold; c.fillRect(2, -4, 2, 8); break;
    case 'dao': c.fillStyle = C.bone; c.strokeStyle = C.ink; c.lineWidth = 1; c.beginPath(); c.moveTo(3, -1); c.quadraticCurveTo(14, -2, 22, -7); c.quadraticCurveTo(18, 2, 3, 3); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = C.cinnabar; c.fillRect(-4, -1.5, 7, 3); break;
    case 'qiang': c.strokeStyle = C.wood; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-14, 0); c.lineTo(24, 0); c.stroke();
      c.fillStyle = C.bone; c.strokeStyle = C.ink; c.lineWidth = 0.8; c.beginPath(); c.moveTo(24, -3); c.lineTo(33, 0); c.lineTo(24, 3); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = C.cinnabar; c.beginPath(); c.arc(22, 3, 2.6, 0, 7); c.fill(); break;
    case 'gong': c.strokeStyle = C.wood; c.lineWidth = 2.2; c.beginPath(); c.arc(-4, 0, 13, -1.2, 1.2); c.stroke();
      c.strokeStyle = C.ink; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-4 + 13 * Math.cos(-1.2), 13 * Math.sin(-1.2)); c.lineTo(-4 + 13 * Math.cos(1.2), 13 * Math.sin(1.2)); c.stroke(); break;
    case 'shan': c.fillStyle = C.bone; c.strokeStyle = C.ink; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2, 0); c.arc(2, 0, 15, -0.7, 0.7); c.closePath(); c.fill(); c.stroke();
      for (let i = -2; i <= 2; i++){ c.beginPath(); c.moveTo(2, 0); c.lineTo(2 + 15 * Math.cos(i * 0.3), 15 * Math.sin(i * 0.3)); c.stroke(); }
      c.fillStyle = C.cinnabar; c.beginPath(); c.arc(12, -2, 2, 0, 7); c.fill(); break;
    case 'qin': c.rotate(-a + 0.15); c.fillStyle = C.wood; c.strokeStyle = C.ink; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(-16, 4); c.lineTo(16, 2); c.lineTo(16, 7); c.lineTo(-16, 9); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = C.bone; c.lineWidth = 0.4; for (let i = 0; i < 4; i++){ c.beginPath(); c.moveTo(-14, 5 + i); c.lineTo(14, 3.2 + i); c.stroke(); } break;
    case 'chui': c.strokeStyle = C.wood; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-2, 0); c.lineTo(16, 0); c.stroke();
      c.fillStyle = C.gold; c.strokeStyle = C.ink; c.lineWidth = 1; c.beginPath(); c.arc(20, 0, 6.5, 0, 7); c.fill(); c.stroke(); break;
    case 'ling': c.strokeStyle = C.cinnabar; c.lineWidth = 1; c.beginPath(); c.moveTo(4, 0); c.lineTo(10, 0); c.stroke();
      c.fillStyle = C.gold; c.strokeStyle = C.ink; c.beginPath(); c.moveTo(10, -5); c.quadraticCurveTo(17, 0, 10, 5); c.closePath(); c.fill(); c.stroke(); break;
  }
  c.restore();
}
function drawPlayer(){
  const c = ctx, x = P.x, y = P.y, bob = Math.sin(P.walk * 10) * 1.2, sect = SECTS[P.sect], robe = C[sect.robe] || C.jade, tier = realmTier(P.lvl);
  const attacking = P.atkT > 0, a = attacking ? P.atkA : P.faceA, dir = Math.cos(a) < 0 ? -1 : 1, sway = Math.sin(time * 4 + P.walk * 6) * 2;
  const ac = AURA_COL()[tier];
  c.globalAlpha = 0.16 + 0.06 * Math.sin(time * 3); c.fillStyle = ac; c.beginPath(); c.ellipse(x, y + 14, 20 + tier * 2.5, 7 + tier, 0, 0, 7); c.fill();
  if (tier >= 2){ c.globalAlpha = 0.45; c.strokeStyle = ac; c.lineWidth = 1.2; c.setLineDash([3, 5]); c.lineDashOffset = -time * 15; c.beginPath(); c.ellipse(x, y + 14, 24 + tier * 2.5, 9 + tier, 0, 0, 7); c.stroke(); c.setLineDash([]); }
  if (tier >= 4){ for (let i = 0; i < 3; i++){ const an = time * 1.5 + i * 2.09; c.globalAlpha = 0.6; c.fillStyle = ac; c.beginPath(); c.arc(x + Math.cos(an) * 22, y - 6 + Math.sin(an) * 8, 2.2, 0, 7); c.fill(); } }
  c.globalAlpha = 0.18; c.fillStyle = C.ink; c.beginPath(); c.ellipse(x, y + 14, 11, 4, 0, 0, 7); c.fill();
  const blink = P.inv > 0 && Math.floor(P.inv * 20) % 2 === 0; c.globalAlpha = blink ? 0.45 : 1;
  if (P.sect === 'youming'){ c.strokeStyle = C.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 13 * dir, y + 12); c.lineTo(x - 13 * dir, y - 28); c.stroke(); c.fillStyle = C.bone; const fl = Math.sin(time * 4) * 3; c.beginPath(); c.moveTo(x - 13 * dir, y - 28); c.lineTo(x - (24 + fl) * dir, y - 24); c.lineTo(x - (22 + fl) * dir, y - 10); c.lineTo(x - 13 * dir, y - 14); c.fill(); }
  if (P.sect === 'jian'){ c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 9 * dir, y + 6); c.lineTo(x + 8 * dir, y - 20 + bob); c.stroke(); }
  // 衣摆与身体
  c.fillStyle = robe; c.strokeStyle = C.ink; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(x - 6, y - 5 + bob); c.lineTo(x + 6, y - 5 + bob);
  c.quadraticCurveTo(x + 10, y + 4, x + 12 + sway * 0.5 - dir * 2, y + 13); c.quadraticCurveTo(x, y + 15 + Math.sin(time * 5) * 1, x - 12 + sway * 0.5 - dir * 2, y + 13);
  c.quadraticCurveTo(x - 10, y + 4, x - 6, y - 5 + bob); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = C.bone; c.beginPath(); c.moveTo(x - 4, y - 5 + bob); c.lineTo(x, y + 1 + bob); c.lineTo(x + 4, y - 5 + bob); c.fill();
  c.strokeStyle = P.sect === 'fu' || P.sect === 'tianji' ? C.cinnabar : C.gold; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 7.5, y + 2 + bob * 0.5); c.lineTo(x + 7.5, y + 2 + bob * 0.5); c.stroke();
  c.strokeStyle = robe; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 2 * dir, y + 2); c.quadraticCurveTo(x - 6 * dir, y + 10, x - (10 + sway) * dir, y + 8); c.stroke();
  // 袖
  c.fillStyle = robe; c.strokeStyle = C.ink; c.lineWidth = 1;
  c.beginPath(); c.ellipse(x - 8 * dir, y + 1 + bob, 3.5, 6, 0.4 * dir + Math.sin(time * 6) * 0.1, 0, 7); c.fill(); c.stroke();
  // 头
  const hy = y - 11 + bob;
  c.fillStyle = '#f3e6d0'; c.strokeStyle = C.ink; c.lineWidth = 1.3;
  c.beginPath(); c.arc(x, hy, 6.5, 0, 7); c.fill(); c.stroke();
  c.fillStyle = C.ink; c.fillRect(x + 1.5 * dir - 1, hy - 0.5, 1.6, 1.6);
  switch (sect.head){
    case 'bun': c.fillStyle = C.ink; c.beginPath(); c.arc(x, hy - 2, 6.6, Math.PI, 0); c.fill(); c.beginPath(); c.arc(x, hy - 8, 3.3, 0, 7); c.fill();
      c.strokeStyle = robe; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, hy - 8); c.quadraticCurveTo(x - 6 * dir, hy - 6 + Math.sin(time * 5) * 2, x - 10 * dir, hy - 3 + Math.sin(time * 5) * 3); c.stroke(); break;
    case 'crown': c.fillStyle = C.ink; c.beginPath(); c.arc(x, hy - 2, 6.6, Math.PI, 0); c.fill(); c.fillStyle = C.gold; c.fillRect(x - 3, hy - 10, 6, 4); c.fillStyle = C.ink; c.fillRect(x - 5, hy - 7, 10, 1.5); break;
    case 'bald': c.fillStyle = C.ink; for (let i = -1; i <= 1; i++){ c.beginPath(); c.arc(x + i * 2.5, hy - 4, 0.8, 0, 7); c.fill(); } c.fillStyle = C.gold; for (let i = -2; i <= 2; i++){ c.beginPath(); c.arc(x + i * 3, y - 3 + bob + Math.abs(i) * 0.8, 1.4, 0, 7); c.fill(); } break;
    case 'hood': c.fillStyle = robe; c.strokeStyle = C.ink; c.lineWidth = 1; c.beginPath(); c.arc(x, hy, 8.2, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(x + 8.5, hy + 6); c.lineTo(x + 6, hy + 2); c.arc(x, hy, 6.7, -0.2, Math.PI + 0.2, true); c.lineTo(x - 8.5, hy + 6); c.closePath(); c.fill(); c.stroke(); break;
    case 'flower': c.fillStyle = C.ink; c.beginPath(); c.arc(x, hy - 2, 6.6, Math.PI, 0); c.fill(); c.beginPath(); c.moveTo(x - 6.5 * dir, hy - 2); c.quadraticCurveTo(x - 10 * dir, hy + 6, x - 7 * dir, hy + 12); c.lineTo(x - 5 * dir, hy + 3); c.fill();
      c.fillStyle = C.rose; for (let i = 0; i < 5; i++){ const an = i * 1.26; c.beginPath(); c.arc(x + 4 * dir + Math.cos(an) * 2, hy - 6 + Math.sin(an) * 2, 1.5, 0, 7); c.fill(); } c.fillStyle = C.gold; c.beginPath(); c.arc(x + 4 * dir, hy - 6, 1, 0, 7); c.fill(); break;
    case 'ears': c.fillStyle = C.ink; c.beginPath(); c.arc(x, hy - 2, 6.6, Math.PI, 0); c.fill(); c.fillStyle = C.stone;
      for (const s2 of [-1, 1]){ c.beginPath(); c.moveTo(x + s2 * 2, hy - 6); c.lineTo(x + s2 * 6, hy - 14); c.lineTo(x + s2 * 7, hy - 4); c.fill(); }
      c.strokeStyle = C.stone; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 9 * dir, y + 10); c.quadraticCurveTo(x - 18 * dir, y + 6 + Math.sin(time * 4) * 3, x - 16 * dir, y - 4); c.stroke(); break;
  }
  if (P.eq.weapon){ const wa = attacking ? P.atkA : (dir > 0 ? -0.6 : Math.PI + 0.6); drawHeld(P.eq.weapon.type, x + 7 * dir, y + 1 + bob, wa, P.eq.weapon.rar >= 3);
    if (P.eq.weapon.rar >= 3){ c.globalAlpha = 0.3 + 0.2 * Math.sin(time * 6); c.fillStyle = C.rar[P.eq.weapon.rar]; c.beginPath(); c.arc(x + 7 * dir + Math.cos(wa) * 14, y + 1 + Math.sin(wa) * 14, 6, 0, 7); c.fill(); } }
  c.globalAlpha = 1;
  const w = 32, ratio = Math.max(0, P.hp / P.st.maxHp);
  c.fillStyle = C.ink; c.globalAlpha = 0.2; c.fillRect(x - w / 2, y + 20, w, 4);
  c.globalAlpha = 1; c.fillStyle = ratio < 0.3 ? C.cinnabar : C.jade; c.fillRect(x - w / 2, y + 20, w * ratio, 4);
  if (P.slowT > 0){ c.globalAlpha = 0.5; c.strokeStyle = C.spirit; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 16, 0, 7); c.stroke(); c.globalAlpha = 1; }
}
function drawSword(w){
  const c = ctx, big = P.evo.sword; c.save(); c.translate(w.x, w.y); c.rotate(w.ang);
  if (w.st === 'fly'){ c.globalAlpha = 0.3; c.fillStyle = C.spirit; c.fillRect(-36, -1.5, 30, 3); c.globalAlpha = 1; }
  if (big) c.scale(1.2, 1.2);
  c.fillStyle = C.gold; c.strokeStyle = C.ink; c.lineWidth = 0.7; c.beginPath(); c.moveTo(15, 0); c.lineTo(-6, -2.6); c.lineTo(-6, 2.6); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = big ? C.cinnabar : C.ink; c.fillRect(-9, -4.5, 3, 9); c.fillRect(-15, -1.3, 6, 2.6);
  c.restore();
}
function drawAlly(a){
  const c = ctx, x = a.x, y = a.y + Math.sin(time * 6 + a.wob) * 2;
  if (a.k === 'ghost'){
    c.globalAlpha = 0.75; c.fillStyle = C.violet;
    c.beginPath(); c.arc(x, y - 2, 7, Math.PI, 0); c.lineTo(x + 7, y + 6); c.lineTo(x + 3, y + 3); c.lineTo(x, y + 7); c.lineTo(x - 3, y + 3); c.lineTo(x - 7, y + 6); c.closePath(); c.fill();
    c.globalAlpha = 1; c.fillStyle = C.spirit; c.fillRect(x - 3, y - 3, 2, 2); c.fillRect(x + 1, y - 3, 2, 2);
    return;
  }
  const big = P.evo.beast ? 1.35 : 1, type = P.beastType;
  c.save(); c.translate(x, y); c.scale((Math.cos(a.face || 0) < 0 ? -1 : 1) * big, big);
  c.strokeStyle = C.ink; c.lineWidth = 1;
  if (type === 'crow'){
    const fl = Math.sin(time * 18 + a.wob) * 4;
    c.fillStyle = C.ink; c.beginPath(); c.ellipse(0, 0, 7, 4.5, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-2, -2); c.quadraticCurveTo(-6, -10 - fl, -12, -4 - fl); c.lineTo(-3, 1); c.fill();
    c.fillStyle = C.cinnabar; c.beginPath(); c.arc(6, -2, 3.5, 0, 7); c.fill(); c.fillStyle = C.gold; c.beginPath(); c.moveTo(9, -2); c.lineTo(13, -1); c.lineTo(9, 0); c.fill();
    c.globalAlpha = 0.5; c.fillStyle = C.gold; c.beginPath(); c.moveTo(-6, 2); c.lineTo(-14, 6 + fl * 0.3); c.lineTo(-8, 1); c.fill(); c.globalAlpha = 1;
  } else {
    const col = type === 'wolf' ? C.spirit : C.bone;
    c.fillStyle = col;
    c.beginPath(); c.ellipse(-9, -1, 8, 3.5, -0.5 + Math.sin(time * 8) * 0.25, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0, 0, 7.5, 5, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.arc(6, -4, 4.6, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(4, -7); c.lineTo(5, -12.5); c.lineTo(8, -7); c.fill(); c.stroke();
    c.fillStyle = type === 'wolf' ? C.gold : C.cinnabar; c.fillRect(7, -5, 1.6, 1.6);
    if (type === 'fox'){ c.fillStyle = C.cinnabar; c.beginPath(); c.arc(-15, -3, 2, 0, 7); c.fill(); }
  }
  c.restore();
}
function drawProj(p){
  const c = ctx; c.save(); c.translate(p.x, p.y);
  if (p.k === 'fire'){ c.rotate(p.spin); c.fillStyle = C.gold; c.strokeStyle = C.ink; c.lineWidth = 0.6; c.fillRect(-5, -8, 10, 16); c.strokeRect(-5, -8, 10, 16); c.fillStyle = C.cinnabar; c.fillRect(-1.5, -5, 3, 10); }
  else if (p.k === 'arrow'){ c.rotate(Math.atan2(p.vy, p.vx)); c.strokeStyle = C.ink; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-12, 0); c.lineTo(8, 0); c.stroke(); c.fillStyle = C.gold; c.beginPath(); c.moveTo(11, 0); c.lineTo(5, -3); c.lineTo(5, 3); c.fill(); c.fillStyle = C.jade; c.fillRect(-13, -2.5, 4, 5); }
  else if (p.k === 'ice'){ c.rotate(Math.atan2(p.vy, p.vx)); c.fillStyle = C.spirit; c.beginPath(); c.moveTo(10, 0); c.lineTo(-6, -3.5); c.lineTo(-3, 0); c.lineTo(-6, 3.5); c.fill(); c.globalAlpha = 0.5; c.fillStyle = '#ffffff'; c.fillRect(-2, -1, 8, 1.5); }
  else if (p.k === 'wind'){ c.rotate(p.ang + Math.PI / 2); c.globalAlpha = Math.min(1, p.life * 2) * 0.8; c.strokeStyle = C.jade; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 12, -0.9, 0.9); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.arc(-4, 0, 9, -0.7, 0.7); c.stroke(); }
  else if (p.k === 'qi'){ c.rotate(Math.atan2(p.vy, p.vx)); c.globalAlpha = 0.85; c.strokeStyle = C.spirit; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(-6, 0, 14, -1, 1); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke(); }
  c.restore(); c.globalAlpha = 1;
}
const NOTES = ['宫','商','角','徵','羽'];
function drawFx(f){
  const c = ctx, k = f.t / f.dur;
  if (f.k === 'boom'){
    c.globalAlpha = (1 - k) * 0.45; c.fillStyle = C.cinnabar; c.beginPath(); c.arc(f.x, f.y, f.r * (0.4 + 0.6 * k), 0, 7); c.fill();
    c.globalAlpha = 1 - k; c.strokeStyle = C.gold; c.lineWidth = 2; c.stroke();
  } else if (f.k === 'slam'){
    c.globalAlpha = 1 - k; c.strokeStyle = C.gold; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y, f.r * (0.6 + 0.6 * k), 0, 7); c.stroke();
    c.globalAlpha = (1 - k) * 0.25; c.fillStyle = C.stone; c.beginPath(); c.arc(f.x, f.y, f.r * 0.8, 0, 7); c.fill();
  } else if (f.k === 'bolt'){
    c.globalAlpha = 1 - k; c.strokeStyle = C.spirit; c.lineWidth = f.chain ? 2.5 : 4; c.lineJoin = 'round';
    c.beginPath(); f.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.stroke();
    if (!f.chain){ c.globalAlpha = (1 - k) * 0.35; c.fillStyle = C.spirit; c.beginPath(); c.arc(f.x, f.y, 34, 0, 7); c.fill(); }
  } else if (f.k === 'cone'){
    c.globalAlpha = (1 - k) * (f.big ? 0.55 : 0.4); c.fillStyle = C[f.col] || C.gold;
    c.beginPath(); c.moveTo(f.x, f.y); c.arc(f.x, f.y, f.r * (0.5 + 0.5 * k), f.a - f.arc / 2, f.a + f.arc / 2); c.closePath(); c.fill();
    if (f.big){ c.globalAlpha = 1 - k; c.fillStyle = C.gold; c.font = `${Math.round(f.r * 0.45)}px "Ma Shan Zheng","Kaiti SC",serif`; c.textAlign = 'center'; c.fillText('卍', f.x + Math.cos(f.a) * f.r * 0.6, f.y + Math.sin(f.a) * f.r * 0.6 + f.r * 0.15); }
  } else if (f.k === 'slash'){
    const col = C[f.col] || C.spirit, a0 = f.a - f.arc / 2, a1 = f.a + f.arc / 2, sweep = a0 + (a1 - a0) * Math.min(1, k * 1.6);
    c.globalAlpha = (1 - k) * 0.85; c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = f.thick ? 9 : 5;
    c.beginPath(); c.arc(f.x, f.y, f.r * 0.85, a0, sweep); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = f.thick ? 3 : 1.5; c.beginPath(); c.arc(f.x, f.y, f.r * 0.85, Math.max(a0, sweep - 0.5), sweep); c.stroke();
  } else if (f.k === 'spin'){
    c.globalAlpha = (1 - k) * 0.7; c.strokeStyle = C.gold; c.lineWidth = 6; c.lineCap = 'round';
    const a = f.a0 + k * Math.PI * 2; c.beginPath(); c.arc(f.x, f.y, f.r, a - 1.4, a); c.stroke();
    c.globalAlpha = (1 - k) * 0.12; c.fillStyle = C.gold; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill();
  } else if (f.k === 'thrust'){
    c.save(); c.translate(f.x, f.y); c.rotate(f.a);
    c.globalAlpha = (1 - k) * 0.5; c.fillStyle = C.cinnabar; c.fillRect(0, -f.w * 0.5, f.len * (0.5 + 0.5 * k), f.w);
    c.globalAlpha = 1 - k; c.fillStyle = C.gold; const tip = f.len * (0.5 + 0.5 * k); c.beginPath(); c.moveTo(tip + 10, 0); c.lineTo(tip - 4, -6); c.lineTo(tip - 4, 6); c.fill();
    c.restore();
  } else if (f.k === 'vines'){
    c.globalAlpha = (1 - k) * 0.7; c.strokeStyle = C.jade; c.lineWidth = 2.5;
    for (let i = 0; i < 10; i++){
      const a = f.seed + i * 0.63, r1 = f.r * (0.3 + hash(i, f.seed) * 0.7);
      c.beginPath(); c.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1);
      c.quadraticCurveTo(f.x + Math.cos(a + 0.3) * r1 - 6, f.y + Math.sin(a + 0.3) * r1 - 16 * (1 - k), f.x + Math.cos(a) * r1 + 4, f.y + Math.sin(a) * r1 - 22 * (1 - k)); c.stroke();
    }
    c.globalAlpha = (1 - k) * 0.12; c.fillStyle = C.jade; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill();
  } else if (f.k === 'ring' || f.k === 'ringp'){
    c.globalAlpha = 1 - k; c.strokeStyle = f.k === 'ringp' ? C.violet : C.gold; c.lineWidth = f.k === 'ringp' ? 2.5 : 4; c.beginPath(); c.arc(f.x, f.y, f.r * (f.k === 'ringp' ? 0.4 + 0.6 * k : k), 0, 7); c.stroke();
  } else if (f.k === 'notes'){
    c.globalAlpha = (1 - k) * 0.6; c.strokeStyle = C.spirit; c.lineWidth = 2; c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + 0.7 * k), 0, 7); c.stroke();
    c.fillStyle = C.spirit; c.font = '16px "Ma Shan Zheng","Kaiti SC",serif'; c.textAlign = 'center';
    for (let i = 0; i < 5; i++){ const an = f.seed + i * 1.256, rr = f.r * (0.3 + 0.6 * k); c.globalAlpha = 1 - k; c.fillText(NOTES[i], f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr - k * 20); }
  } else {
    c.globalAlpha = 1 - k; c.fillStyle = C.cinnabar; c.fillRect(f.x - 2, f.y - 2, 4, 4);
  }
  c.globalAlpha = 1;
}
function drawStrike(s){
  const c = ctx, k = Math.max(0, s.t / s.delay);
  c.globalAlpha = 0.15 + 0.2 * k; c.fillStyle = C.ink; c.beginPath(); c.ellipse(s.x, s.y, s.r * (0.4 + 0.6 * k), s.r * (0.25 + 0.35 * k), 0, 0, 7); c.fill();
  c.globalAlpha = 1;
  if (s.t < 0) return;
  if (s.k === 'seal'){
    const h = (1 - k) * 260, sz = s.r * 0.75;
    c.fillStyle = C.gold; c.strokeStyle = C.ink; c.lineWidth = 2;
    c.fillRect(s.x - sz / 2, s.y - h - sz * 0.6, sz, sz * 0.6); c.strokeRect(s.x - sz / 2, s.y - h - sz * 0.6, sz, sz * 0.6);
    c.fillStyle = C.cinnabar; c.fillRect(s.x - sz * 0.15, s.y - h - sz * 0.95, sz * 0.3, sz * 0.35);
  } else {
    const sx = s.x - (1 - k) * 220, sy = s.y - (1 - k) * 320;
    c.globalAlpha = 0.5; c.strokeStyle = C.gold; c.lineWidth = 6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 40, sy - 60); c.stroke();
    c.globalAlpha = 1; c.fillStyle = C.cinnabar; c.beginPath(); c.arc(sx, sy, 10, 0, 7); c.fill();
    c.fillStyle = C.gold; c.beginPath(); c.arc(sx + 2, sy + 2, 5, 0, 7); c.fill();
  }
}
function drawOrb(o){
  const c = ctx;
  if (o.heal){ c.fillStyle = C.cinnabar; c.beginPath(); c.arc(o.x, o.y, 7, 0, 7); c.fill(); c.fillStyle = C.gold; c.beginPath(); c.arc(o.x - 2, o.y - 2, 2.5, 0, 7); c.fill(); }
  else if (o.chest){
    const b = Math.sin(time * 4) * 2;
    c.globalAlpha = 0.3; c.fillStyle = C.gold; c.beginPath(); c.arc(o.x, o.y + b, 18, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = C.gold; c.fillRect(o.x - 9, o.y - 7 + b, 18, 14); c.fillStyle = C.cinnabar; c.fillRect(o.x - 9, o.y - 2 + b, 18, 3); c.fillRect(o.x - 2, o.y - 4 + b, 4, 6);
  } else if (o.stone){
    c.fillStyle = C.jade; c.strokeStyle = C.bone; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; c.lineTo(o.x + Math.cos(a) * 5, o.y + Math.sin(a) * 4); }
    c.closePath(); c.fill(); c.stroke();
  } else {
    const s = 3 + Math.min(6, Math.sqrt(o.v));
    c.fillStyle = C.spirit; c.beginPath(); c.moveTo(o.x, o.y - s); c.lineTo(o.x + s * 0.7, o.y); c.lineTo(o.x, o.y + s); c.lineTo(o.x - s * 0.7, o.y); c.fill();
  }
}
function drawLoot(l){
  const c = ctx, col = C.rar[l.item.rar], b = Math.sin(time * 4) * 2;
  c.globalAlpha = 0.25; c.fillStyle = col; c.fillRect(l.x - 5, l.y - 90, 10, 90);
  c.globalAlpha = 0.4; c.beginPath(); c.arc(l.x, l.y + b, 16, 0, 7); c.fill(); c.globalAlpha = 1;
  c.fillStyle = C.bg; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(l.x, l.y + b, 11, 0, 7); c.fill(); c.stroke();
  c.fillStyle = col; c.font = '15px "Ma Shan Zheng","Kaiti SC","STKaiti",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(itemGlyph(l.item), l.x, l.y + b + 1); c.textBaseline = 'alphabetic';
}
function drawCore(o){
  const c = ctx, k = o.hp / o.maxHp;
  c.save(); c.translate(o.x, o.y);
  c.globalAlpha = 0.18; c.fillStyle = C.gold; c.beginPath(); c.arc(0, 0, o.r * 2.2, 0, 7); c.fill(); c.globalAlpha = 1;
  c.rotate(time * 0.6); c.strokeStyle = C.gold; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, o.r * 1.6, 0, 7); c.stroke();
  c.font = '13px "Ma Shan Zheng","Kaiti SC",serif'; c.fillStyle = C.gold; c.textAlign = 'center'; c.textBaseline = 'middle';
  const G = ['乾','坤','震','巽','坎','离','艮','兑'];
  for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; c.save(); c.translate(Math.cos(a) * o.r * 1.6, Math.sin(a) * o.r * 1.6); c.rotate(a + Math.PI / 2); c.fillText(G[i], 0, 0); c.restore(); }
  c.rotate(-time * 1.2); c.fillStyle = C.ink; c.beginPath(); c.arc(0, 0, o.r * 0.8, 0, Math.PI); c.fill(); c.fillStyle = C.bone; c.beginPath(); c.arc(0, 0, o.r * 0.8, Math.PI, 0); c.fill();
  c.restore(); c.textBaseline = 'alphabetic';
  const w = 60; c.fillStyle = C.ink; c.globalAlpha = 0.25; c.fillRect(o.x - w / 2, o.y + o.r * 2 + 6, w, 5); c.globalAlpha = 1; c.fillStyle = k < 0.3 ? C.cinnabar : C.gold; c.fillRect(o.x - w / 2, o.y + o.r * 2 + 6, w * Math.max(0, k), 5);
}
function drawMark(m, glyph, col){
  const c = ctx, p = 1 + Math.sin(time * 4) * 0.1;
  c.globalAlpha = 0.25; c.fillStyle = col; c.beginPath(); c.arc(m.x, m.y, 24 * p, 0, 7); c.fill();
  c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(m.x, m.y, 16, 0, 7); c.stroke();
  c.fillStyle = col; c.font = '20px "Ma Shan Zheng","Kaiti SC","STKaiti",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(glyph, m.x, m.y + 1);
  c.textBaseline = 'alphabetic';
}
function edgeArrow(m, camX, camY, glyph, col){
  const sx = m.x - camX, sy = m.y - camY, top = 120, mg = 26;
  if (sx > mg && sx < W - mg && sy > top && sy < H - mg) return;
  const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy;
  const t = Math.min(Math.abs((dx > 0 ? W - mg - cx : mg - cx) / (dx || 1e-6)), Math.abs((dy > 0 ? H - mg - cy : top - cy) / (dy || 1e-6)));
  const ex = cx + dx * t, ey = cy + dy * t, a = Math.atan2(dy, dx), c = ctx;
  c.save(); c.translate(ex, ey);
  c.fillStyle = col; c.globalAlpha = 0.9; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill();
  c.rotate(a); c.beginPath(); c.moveTo(22, 0); c.lineTo(13, -6); c.lineTo(13, 6); c.fill(); c.rotate(-a);
  c.fillStyle = C.bg; c.font = '15px "Ma Shan Zheng","Kaiti SC","STKaiti",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(glyph, 0, 1);
  c.restore(); c.textBaseline = 'alphabetic'; c.globalAlpha = 1;
}

let titleT = 0;
const MENU_STATES = ['title','meta','setup','map','reward','shop','rest','mev','bag','attr','treasure','chapter'];
function draw(){
  const c = ctx;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
  if (!P || !STAGE || MENU_STATES.includes(state)){
    titleT += 1 / 60;
    const sc = RUN ? CHAPTERS[RUN.ch].scene : 'bamboo';
    c.save(); c.translate(-titleT * 18, -titleT * 8); drawGround(titleT * 18, titleT * 8, sc); c.restore();
    drawWeather();
    return;
  }
  const sx = shake ? rand(-shake, shake) : 0, sy = shake ? rand(-shake, shake) : 0;
  const camX = P.x - W / 2 + sx, camY = P.y - H / 2 + sy;
  c.save(); c.translate(-camX, -camY);
  hdView.begin(c,camX,camY,P.scene);drawGround(camX, camY, P.scene);
  if (STAGE.core) drawCore(STAGE.core);
  for (const z of zones){ const k = z.t / z.dur; c.globalAlpha = 0.16 * (1 - k) + 0.04 * Math.sin(time * 20 + z.x); c.fillStyle = C.cinnabar; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  for (const b of bombs){ const k = b.t / b.dur; c.globalAlpha = 0.15 + 0.25 * k; c.fillStyle = C.cinnabar; c.beginPath(); c.arc(b.x, b.y, b.r * k, 0, 7); c.fill(); c.globalAlpha = 0.8; c.strokeStyle = C.cinnabar; c.lineWidth = 1.5; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.stroke(); c.globalAlpha = 1; }
  if (P.sk.aura){
    const r = S('aura').r * P.st.area;
    c.globalAlpha = 0.1 + 0.04 * Math.sin(time * 4); c.fillStyle = C.gold; c.beginPath(); c.arc(P.x, P.y, r, 0, 7); c.fill();
    c.globalAlpha = 0.55; c.strokeStyle = C.gold; c.lineWidth = P.evo.aura ? 2.5 : 1.5; c.setLineDash([6, 8]); c.lineDashOffset = -time * 20; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  if (P.storm){ const s = P.storm; c.strokeStyle = C.jade; c.lineWidth = 2; for (let i = 0; i < 4; i++){ c.globalAlpha = 0.35; c.beginPath(); c.arc(s.x, s.y, s.r * (0.3 + i * 0.22), time * 6 + i, time * 6 + i + 4); c.stroke(); } c.globalAlpha = 1; }
  for (const w of waves){
    const k = w.rad / w.max; c.globalAlpha = (1 - k) * 0.7; c.strokeStyle = C.spirit; c.lineWidth = 3; c.beginPath(); c.arc(w.x, w.y, w.rad, 0, 7); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.arc(w.x, w.y, Math.max(1, w.rad - 8), 0, 7); c.stroke();
    c.fillStyle = C.spirit; c.font = '12px "Ma Shan Zheng","Kaiti SC",serif'; c.textAlign = 'center';
    for (let i = 0; i < 3; i++){ const an = i * 2.1 + w.max; c.fillText(NOTES[(i + Math.floor(w.max)) % 5], w.x + Math.cos(an) * w.rad, w.y + Math.sin(an) * w.rad); }
    c.globalAlpha = 1;
  }
  for (const m of marks) drawMark(m, '缘', C.gold);
  for (const o of orbs) drawOrb(o);
  for (const l of loot) drawLoot(l);
  for (const s of strikes) drawStrike(s);
  const list = enemies.filter(e => !e.dead).sort((a, b) => a.y - b.y);
  for (const e of list) drawEnemy(e);
  for (const p of projs) drawProj(p);
  if (beams.length){
    c.strokeStyle = C.violet; c.lineWidth = 2.5; c.globalAlpha = 0.7;
    for (const b of beams){ c.beginPath(); c.moveTo(P.x, P.y - 6); const mx = (P.x + b.x) / 2 + Math.sin(time * 20) * 8, my = (P.y + b.y) / 2 + Math.cos(time * 17) * 8; c.quadraticCurveTo(mx, my, b.x, b.y); c.stroke(); }
    c.globalAlpha = 1;
  }
  for (const a of allies) drawAlly(a);
  drawPlayer(P);
  for (const w of swords) drawSword(w);
  for (const b of ebullets){ c.globalAlpha = 0.3; c.fillStyle = b.color || C.violet; c.beginPath(); c.arc(b.x, b.y, b.r + 4, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); }
  for (const f of fx) drawFx(f);
  c.font = '700 13px "Noto Serif SC", serif'; c.textAlign = 'center';
  for(const t of texts)drawDamageV7(t);
  c.globalAlpha = 1;
  c.restore();
  drawWeather();
  for (const m of marks) edgeArrow(m, camX, camY, '缘', C.gold);
  for (const l of loot) edgeArrow(l, camX, camY, itemGlyph(l.item), C.rar[l.item.rar]);
  if (STAGE.core) edgeArrow(STAGE.core, camX, camY, '阵', C.gold);
  if (joy && state === 'play'){
    c.strokeStyle = C.ink; c.globalAlpha = 0.25; c.lineWidth = 2;
    c.beginPath(); c.arc(joy.ox, joy.oy, 50, 0, 7); c.stroke();
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy), m = Math.min(d, 50) / (d || 1);
    c.fillStyle = C.ink; c.beginPath(); c.arc(joy.ox + dx * m, joy.oy + dy * m, 18, 0, 7); c.fill();
    c.globalAlpha = 1;
  }
}

/* ========== 通用界面 ========== */
const hudCache = {};
function setText(id, t){ if (hudCache[id] !== t){ hudCache[id] = t; $(id).textContent = t; } }
function setHTML(id, t){ if (hudCache[id] !== t){ hudCache[id] = t; $(id).innerHTML = t; } }
function objText(){
  const s = STAGE;
  switch (s.obj){
    case 'survive': return `坚守<small>剩余 ${fmt(s.dur - s.t)}</small>`;
    case 'clear': return `清剿 ${Math.min(s.kills, s.need)}/${s.need}`;
    case 'guard': return `守阵 ${fmt(s.dur - s.t)}<small>阵眼 ${pct(Math.max(0, s.core.hp / s.core.maxHp))}</small>`;
    case 'elite': return s.guardian ? `斩将<small>${s.guardian.name}</small>` : `斩将<small>镇守 ${fmt(120 - s.t)} 后现身</small>`;
    case 'boss': return s.boss ? '伏魔' : `伏魔<small>妖王 ${fmt(150 - s.t)} 后现身</small>`;
  }
  return '';
}
function hud(){
  setText('realm', realmName(P.lvl));
  $('hpfill').style.width = Math.max(0, P.hp / P.st.maxHp * 100).toFixed(1) + '%';
  setText('hptxt', `${Math.ceil(P.hp)}/${P.st.maxHp}`);
  $('xpfill').style.width = (P.xp / P.xpNext * 100).toFixed(1) + '%';
  setHTML('obj', objText());
  setText('stones', String(P.stones)); setText('luck', String(P.st.luck)); setText('kills', String(STAGE.kills));
  setText('wave', `第 ${STAGE.wave} 波${RUN.jie ? '，劫数 ' + RUN.jie : ''}`);
  const b = STAGE.boss && !STAGE.boss.dead ? STAGE.boss : STAGE.guardian && !STAGE.guardian.dead ? STAGE.guardian : null;
  if (b){ $('boss').hidden = false; setText('bossname', b.name + (b.afx.length ? '·' + b.afx.map(k => AFX[k].n).join('') : '')); $('bossfill').style.width = Math.max(0, b.hp / b.maxHp * 100) + '%'; }
  else $('boss').hidden = true;
}
function updSkillsHud(){
  if (!P) return;
  const ks = Object.keys(P.sk).sort((a, b) => (SK[a].cat === 'p') - (SK[b].cat === 'p'));
  $('skills').innerHTML = (P.eq.weapon ? `<span class="evo">${P.eq.weapon.name}</span>` : '') + ks.map(k => P.evo[k] ? `<span class="evo">${SK[k].evo.name}</span>`
    : `<span class="${SK[k].cat === 'p' ? 'p' : ''}">${SK[k].name}<sub>${P.sk[k]}</sub></span>`).join('')
    + (P.revives ? `<span>复生<sub>${P.revives}</sub></span>` : '') + (P.bonus.demon ? '<span class="evo">入魔</span>' : '');
}
function banner(t){ const b = $('banner'); b.textContent = t; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
function showOverlay(html){
  overlay.innerHTML = html; overlay.hidden = false; overlay.scrollTop = 0;
  const f = overlay.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll:true });
}
const toggles = () => `<div class="toggles"><button class="toggle" data-act="tsfx" aria-pressed="${META.sfx}">音效</button><button class="toggle" data-act="tbgm" aria-pressed="${META.bgm}">音乐</button></div>`;
const btn = (act, label, k, cls = '', dis = false, small = '') => `<button class="btn ${cls}" data-act="${act}"${k != null ? ` data-k="${k}"` : ''} ${dis ? 'disabled' : ''}>${label}${small ? `<small>${small}</small>` : ''}</button>`;

/* ========== 功法获取 ========== */
const activeCount = () => Object.keys(P.sk).filter(k => SK[k].cat !== 'p').length;
const passiveCount = () => Object.keys(P.sk).filter(k => SK[k].cat === 'p').length;
function canTake(k){
  const L = P.sk[k] || 0;
  if (L >= SK[k].max) return false;
  if (L) return true;
  return SK[k].cat === 'p' ? passiveCount() < MAX_PASSIVE : activeCount() < MAX_ACTIVE;
}
function addSkill(k, n = 1){
  let got = 0;
  for (let i = 0; i < n && canTake(k); i++){ P.sk[k] = (P.sk[k] || 0) + 1; got++; }
  if (SK[k].cat === 'p') recalc();
  if (k === 'sword' && STAGE) syncSwords();
  updSkillsHud();
  return got;
}
function grant(cats, n = 1, prefer){
  let cands = Object.keys(SK).filter(k => cats.includes(SK[k].cat) && canTake(k));
  if (prefer && canTake(prefer)) cands = [prefer];
  if (!cands.length){ P.stones += 25; return '没有可以精进的了，折成灵石 25'; }
  const k = pick(cands), had = P.sk[k] || 0, got = addSkill(k, n);
  return had ? `「${SK[k].name}」提升 ${got} 重（现为第 ${P.sk[k]} 重）` : `习得${CAT_NAME[SK[k].cat]}「${SK[k].name}」` + (got > 1 ? `，直入第 ${P.sk[k]} 重` : '');
}
function upgradeOwned(n){
  const owned = Object.keys(P.sk).filter(k => SK[k].cat !== 'p' && P.sk[k] < SK[k].max);
  if (!owned.length){ P.stones += 40; return '所有法宝功法都已圆满，折成灵石 40'; }
  const k = pick(owned), got = addSkill(k, n);
  return `「${SK[k].name}」提升 ${got} 重`;
}

/* ========== 突破（升级三选一） ========== */
let lvReturn = null;
function rollOptions(){
  const opts = [];
  for (const k of ACTIVE){ const ev = SK[k].evo; if (P.sk[k] === SK[k].max && !P.evo[k] && P.sk[ev.pair]) opts.push('evo:' + k); }
  opts.splice(3);
  const fav = SECTS[P.sect].fav, pool = Object.keys(SK).filter(k => canTake(k));
  while (opts.length < 3 && pool.length){
    const w = pool.map(k => {
      let x = (P.sk[k] ? 2.2 : 1) * (fav.includes(k) ? 1.6 : 1);
      if (SK[k].cat === 'p' && ACTIVE.some(a => P.sk[a] && SK[a].evo.pair === k)) x *= 1.4;
      return x;
    });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && r > w[i]){ r -= w[i]; i++; }
    opts.push(pool.splice(i, 1)[0]);
  }
  const fill = ['attr2', 'stones', 'elixir'];
  while (opts.length < 3) opts.push(fill.shift());
  return opts;
}
function card(k, i){
  const kb = `<kbd>${i + 1}</kbd>`;
  const simple = (g, n, e, d) => `<button class="card" data-act="lv" data-k="${i}"><span class="glyph">${g}</span><span class="t"><b>${n}</b><em>${e}</em><span class="d">${d}</span></span>${kb}</button>`;
  if (k === 'elixir') return simple('丹', '回春丹', '补益', '回复 40% 气血');
  if (k === 'stones') return simple('石', '灵石', '补益', `获得 ${40 * (1 + (RUN ? RUN.ch : 0))} 灵石`);
  if (k === 'attr2') return simple('点', '洗髓', '补益', '属性点 +2');
  if (k.startsWith('evo:')){ const w = k.slice(4), E = SK[w].evo; return `<button class="card evo" data-act="lv" data-k="${i}"><span class="glyph">化</span><span class="t"><b>${E.name}</b><em>${SK[w].name}进化</em><span class="d">${E.desc}</span></span>${kb}</button>`; }
  const s = SK[k], L = P.sk[k] || 0, nl = L + 1;
  let d = s.cat === 'p' ? s.desc() : s.desc(nl);
  if (s.cat !== 'p' && nl === s.max) d += `。满重后配合「${SK[s.evo.pair].name}」可进化`;
  if (s.cat === 'p'){ const ws = ACTIVE.filter(x => P.sk[x] && SK[x].evo.pair === k).map(x => SK[x].name); if (ws.length) d += `。可助「${ws.join('」「')}」进化`; }
  return `<button class="card cat-${s.cat}" data-act="lv" data-k="${i}"><span class="glyph">${skillIcon(s)}</span><span class="t"><b>${s.name}</b><em>${L ? `第 ${nl} 重` : '新' + CAT_NAME[s.cat]}</em><span class="d">${d}</span></span>${kb}</button>`;
}
function renderLevelUp(){
  const rr = P.rerolls > 0 ? `<div class="actions">${btn('reroll', `重新推演（剩 ${P.rerolls} 次）`, null, 'ghost sm')}</div>` : '';
  showOverlay(`<div class="panel"><h2>${realmName(P.lvl)}</h2><p class="sub">法宝功法 ${activeCount()}/${MAX_ACTIVE}　心法 ${passiveCount()}/${MAX_PASSIVE}　属性点 +1</p><div class="cards">${curOpts.map(card).join('')}</div>${rr}</div>`);
}
function openLevelUp(ret){
  if (ret !== undefined) lvReturn = ret;
  state = 'levelup'; pendingLv--; joy = null; curOpts = rollOptions(); sfx('level'); renderLevelUp();
}
function choose(i){
  const k = curOpts[i]; if (k == null || state !== 'levelup') return;
  if (k === 'elixir') heal(P.st.maxHp * 0.4);
  else if (k === 'stones') P.stones += 40 * (1 + RUN.ch);
  else if (k === 'attr2') P.attrPts += 2;
  else if (k.startsWith('evo:')){
    const w = k.slice(4); P.evo[w] = true;
    if (w === 'sword' && STAGE) syncSwords();
    recalc(); banner(SK[w].evo.name); sfx('evo');
  } else addSkill(k);
  updSkillsHud();
  if (pendingLv > 0) return openLevelUp();
  const r = lvReturn; lvReturn = null;
  if (r) r(); else { overlay.hidden = true; state = 'play'; }
}

/* ========== 兵解 ========== */
function openBingjie(){
  state = 'bingjie'; joy = null; P.hp = 0;
  const opts = Object.keys(P.sk).filter(k => SK[k].cat !== 'p' && P.sk[k] >= 3);
  const btns = opts.map(k => btn('bj', `舍弃「${P.evo[k] ? SK[k].evo.name : SK[k].name}」`, k, 'ghost', false, `第 ${P.sk[k]} 重，兵解后永久失去`)).join('');
  showOverlay(`<div class="panel"><h2>兵解</h2><p class="story">肉身将毁。可舍弃一件法宝或功法，以兵解之法崩碎其中灵力，重塑道体。此法一世只能用一次。</p>
    <div class="vlist">${btns}${btn('die', '身死道消')}</div></div>`);
}
function doBingjie(k){
  delete P.sk[k]; delete P.evo[k]; recalc();
  if (k === 'sword') swords = [];
  if (k === 'banner') allies = allies.filter(a => a.k !== 'ghost');
  if (k === 'beast') allies = allies.filter(a => a.k !== 'pet');
  if (k === 'wind') P.storm = null;
  if (k === 'drain') beams = [];
  P.bingjie = true; P.hp = P.st.maxHp; P.inv = 3;
  state = 'play'; overlay.hidden = true;
  clearAround(420, 0.15); shake = 12;
  banner('兵解重生'); sfx('evo'); updSkillsHud();
}

/* ========== 关卡结算 ========== */
let RW = null;
function finishStage(win){
  state = 'reward'; $('hud').hidden = true; $('boss').hidden = true; joy = null;
  const ch = STAGE.ch, kind = STAGE.kind;
  heal(P.st.maxHp * 0.15);
  if (!win){
    P.hp = Math.max(1, P.hp - P.st.maxHp * 0.2);
    RW = { fail:true };
  } else {
    const base = Math.round((15 + (kind === 'elite' ? 15 : 0) + (kind === 'boss' ? 40 : 0)) * (1 + ch));
    P.stones += base;
    let opts;
    if (kind === 'combat') opts = [{ item:genItem(null, rollRarity(ch, 0), ch) }, { stones:Math.round(45 * (1 + ch)) }, { insight:true }];
    else opts = [0, 1, 2].map(() => ({ item:genItem(null, rollRarity(ch, kind === 'boss' ? 1.8 : 0.8), ch) }));
    RW = { opts, base, got:STAGE.stones, kills:STAGE.kills };
  }
  if (pendingLv > 0) openLevelUp(showReward); else showReward();
}
function showReward(){
  state = 'reward';
  if (RW.fail){
    sfx('fail');
    return showOverlay(`<div class="panel"><h2>阵眼被毁</h2><p class="story">护法失败，你被阵法反噬，气血 -20%。没有获得战利品。</p><div class="actions">${btn('tonode', '继续前行')}</div></div>`);
  }
  const cards = RW.opts.map((o, i) => {
    if (o.item){ const it = o.item; return `<button class="card" data-act="rwpick" data-k="${i}"><span class="glyph r${it.rar}">${itemArt(it)}</span><span class="t"><b>${itemTitle(it)}</b><em>${RAR[it.rar]}${SLOTS[it.slot].name}</em><span class="d">${itemLines(it).join('<br>')}</span></span></button>`; }
    if (o.stones) return `<button class="card" data-act="rwpick" data-k="${i}"><span class="glyph">石</span><span class="t"><b>灵石 ${o.stones}</b><em>财</em><span class="d">用于坊市、炼器和奇遇</span></span></button>`;
    return `<button class="card" data-act="rwpick" data-k="${i}"><span class="glyph">悟</span><span class="t"><b>顿悟</b><em>修为</em><span class="d">立即突破一次，并获得属性点</span></span></button>`;
  }).join('');
  showOverlay(`<div class="panel"><h2>战利品</h2><p class="sub">斩妖 ${RW.kills}，灵石 +${RW.base + RW.got}，气血回复 15%</p>
    <p class="help">三选一</p><div class="cards">${cards}</div><div class="actions">${btn('tonode', '都不要了', null, 'ghost sm')}</div></div>`);
}
function rwPick(i){
  const o = RW.opts[i]; if (!o) return;
  if (o.item){ banner(RAR[o.item.rar] + '·' + o.item.name); addToBag(o.item); sfx('equip'); }
  else if (o.stones){ P.stones += o.stones; sfx('coin'); }
  else { P.lvl++; P.xpNext = need(P.lvl); P.attrPts++; pendingLv++; return openLevelUp(() => completeNode(STAGE.node)); }
  completeNode(STAGE.node);
}
function completeNode(id){
  STAGE = null;
  RUN.pos = id; RUN.path.push(id); RUN.nodes++;
  const n = nodeById(id);
  if (n.type === 'boss'){ if (RUN.ch >= CHAPTERS.length - 1) return gameOver(true); return chapterClear(); }
  saveRun(); showMap();
}
function chapterClear(){
  RUN.ch++; RUN.map = genMap(RUN.ch); RUN.pos = null; RUN.path = [];
  heal(P.st.maxHp * 0.5); P.attrPts += 3; saveRun();
  state = 'chapter'; sfx('win');
  const C0 = CHAPTERS[RUN.ch];
  showOverlay(`<div class="panel"><p class="sub">${CHAPTERS[RUN.ch - 1].name}已平</p><h2>${C0.title}　${C0.name}</h2>
    <p class="story">${['', '黄沙之下埋着千年的兵戈。此地妖物凶悍数倍，好生准备。', '阴阳交界，鬼门大开。鬼王就在路的尽头。'][RUN.ch]}</p>
    <p class="help">气血回复 50%，属性点 +3</p><div class="actions">${btn('map', '启程')}</div></div>`);
}

/* ========== 地图 ========== */
function showMap(){
  state = 'map'; $('hud').hidden = true; $('boss').hidden = true; P.scene = CHAPTERS[RUN.ch].scene; initWeather();
  const rows = RUN.map.rows, R = rows.length, VH = R * 16 + 8, open = openNodes().map(n => n.id);
  const pos = (n) => [10 + n.x * 80, VH - 8 - n.r * 16];
  const walked = new Set(); for (let i = 1; i < RUN.path.length; i++) walked.add(RUN.path[i - 1] + '>' + RUN.path[i]);
  let edges = '', nodes = '';
  for (const row of rows) for (const n of row){
    const [x1, y1] = pos(n);
    for (const id of n.next){ const m = nodeById(id), [x2, y2] = pos(m); edges += `<line class="edge${walked.has(n.id + '>' + id) ? ' walked' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
    const cls = ['node', 't-' + n.type, RUN.path.includes(n.id) ? 'done' : '', RUN.pos === n.id ? 'here' : '', open.includes(n.id) ? 'open' : ''].join(' ');
    const r = n.type === 'boss' ? 6.5 : 5;
    nodes += `<g class="${cls}" ${open.includes(n.id) ? `data-act="node" data-k="${n.id}" tabindex="0" role="button" aria-label="${NODE[n.type].n}"` : ''}><circle cx="${x1}" cy="${y1}" r="${r}"/><text x="${x1}" y="${y1 + 0.3}"${n.type === 'boss' ? ' style="font-size:7px"' : ''}>${NODE[n.type].g}</text></g>`;
  }
  const C0 = CHAPTERS[RUN.ch];
  showOverlay(`<div class="panel">
    <h2>${C0.title}　${C0.name}</h2>
    <div class="maphead"><span class="kai" style="font-size:20px">${realmName(P.lvl)}</span><span>气血 <b>${Math.ceil(P.hp)}/${P.st.maxHp}</b></span><span>灵石 <b>${P.stones}</b></span><span>机缘 <b>${P.st.luck}</b></span>${RUN.jie ? `<span>劫数 <b>${RUN.jie}</b></span>` : ''}</div>
    <div class="actions" style="margin-top:12px">${btn('bag', '行囊', null, 'ghost sm')}<button class="btn ghost sm" data-act="attr">加点${P.attrPts ? `<span class="badge">${P.attrPts}</span>` : ''}</button>${btn('skills', '功法', null, 'ghost sm')}${btn('leave', '暂离', null, 'ghost sm')}</div>
    <div class="mapwrap"><svg class="mapsvg" viewBox="0 0 100 ${VH}" role="img" aria-label="路线图">${edges}${nodes}</svg></div>
    <div class="legend">${Object.keys(NODE).map(k => `<span><b class="kai">${NODE[k].g}</b> ${NODE[k].n}</span>`).join('')}</div>
    <p class="help">选择一个闪烁的节点前进。</p></div>`);
}
function enterNode(id){
  const n = nodeById(id); if (!n || !openNodes().some(m => m.id === id)) return;
  sfx('click');
  if (['combat', 'elite', 'boss'].includes(n.type)) return startStage(n);
  if (n.type === 'shop') return openShop(n);
  if (n.type === 'rest') return openRest(n);
  if (n.type === 'treasure') return openTreasure(n);
  if (n.type === 'event') return Math.random() < 0.3 ? openQuickEvent(() => completeNode(n.id)) : openMev(n);
}

/* ========== 行囊 ========== */
let bagSel = null, bagBack = null, bagForge = false;
function showBag(back, forge){
  if (back) bagBack = back; bagForge = !!forge; state = 'bag';
  const slotsHtml = Object.keys(SLOTS).map(s => {
    const it = P.eq[s];
    if (!it) return `<div class="item empty"><span class="glyph">${SLOTS[s].icon}</span><small>${SLOTS[s].name}（空）</small></div>`;
    return `<button class="item rb${it.rar}" data-act="selEq" data-k="${s}" aria-pressed="${bagSel && bagSel.eq === s}"><span class="glyph r${it.rar}">${itemArt(it)}</span><b class="r${it.rar}">${it.name}${it.lvl ? '+' + it.lvl : ''}</b><small>${SLOTS[s].name}</small></button>`;
  }).join('');
  const bagHtml = P.bag.length ? P.bag.map(it => `<button class="item rb${it.rar}" data-act="selBag" data-k="${it.uid}" aria-pressed="${bagSel && bagSel.uid === it.uid}"><span class="glyph r${it.rar}">${itemArt(it)}</span><b class="r${it.rar}">${it.name}${it.lvl ? '+' + it.lvl : ''}</b><small>${RAR[it.rar]}${SLOTS[it.slot].name}</small></button>`).join('') : '<p class="help">行囊空空。</p>';
  let detail = '';
  if (bagSel){
    const it = bagSel.eq ? P.eq[bagSel.eq] : P.bag.find(x => x.uid === bagSel.uid);
    if (it){
      const cur = !bagSel.eq && P.eq[it.slot];
      const fcost = Math.round(20 * (1 + it.lvl) * (1 + it.ch * 0.5));
      detail = `<div class="detail"><h4>${itemTitle(it)}　<small>${RAR[it.rar]}${SLOTS[it.slot].name}</small></h4>${itemLines(it).join('<br>')}
        ${cur ? `<div class="cmp">当前装备：${itemTitle(cur)}<br>${itemLines(cur).join('<br>')}</div>` : ''}
        <div class="actions">${bagSel.eq ? btn('unequip', '卸下', null, 'ghost sm', P.bag.length >= 16) : btn('equip', '装备', null, 'sm')}
        ${bagForge && bagSel.eq ? btn('forge', `炼器 +1（${it.lvl >= 5 ? '已满' : '免费'}）`, null, 'red sm', it.lvl >= 5) : ''}
        ${!bagSel.eq ? btn('sell', `分解 +${itemValue(it)} 灵石`, null, 'ghost sm') : ''}</div></div>`;
    }
  }
  showOverlay(`<div class="panel"><h2>${bagForge ? '炼器' : '行囊'}</h2><p class="sub">灵石 ${P.stones}${bagForge ? '　选择一件已装备的物品强化一次' : ''}</p>
    <h3>已装备</h3><div class="slots">${slotsHtml}</div>
    ${bagForge ? '' : `<h3>行囊（${P.bag.length}/16）</h3><div class="baggrid">${bagHtml}</div>`}
    ${detail}<div class="actions">${btn('bagback', '返回', null, 'ghost')}</div></div>`);
}
function bagAct(a, k){
  if (a === 'selEq'){ bagSel = { eq:k }; }
  else if (a === 'selBag'){ bagSel = { uid:k }; }
  else if (a === 'equip'){
    const i = P.bag.findIndex(x => x.uid === bagSel.uid); if (i < 0) return;
    const it = P.bag[i], old = P.eq[it.slot]; P.eq[it.slot] = it; P.bag.splice(i, 1); if (old) P.bag.push(old);
    recalc(); sfx('equip'); bagSel = { eq:it.slot };
  } else if (a === 'unequip'){
    const it = P.eq[bagSel.eq]; if (!it || P.bag.length >= 16) return;
    if (it.slot === 'weapon'){ banner('兵器不可空手'); return; }
    P.eq[bagSel.eq] = null; P.bag.push(it); recalc(); bagSel = null;
  } else if (a === 'sell'){
    const i = P.bag.findIndex(x => x.uid === bagSel.uid); if (i < 0) return;
    P.stones += itemValue(P.bag[i]); P.bag.splice(i, 1); bagSel = null; sfx('coin');
  } else if (a === 'forge'){
    const it = P.eq[bagSel.eq]; if (!it || it.lvl >= 5) return;
    it.lvl++; recalc(); sfx('slam'); bagForge = false; bagSel = null;
    const back = bagBack; bagBack = null; return back && back(`「${it.name}」强化至 +${it.lvl}`);
  }
  showBag(null, bagForge);
}

/* ========== 加点与属性面板 ========== */
let attrBack = null;
function statPanel(){
  const s = P.st, rows = [
    ['气血', `${Math.ceil(P.hp)}/${s.maxHp}`], ['回复', s.noRegen ? '无' : s.regen.toFixed(1) + '/秒'], ['伤害', pct(s.dmg)], ['兵器法宝', pct(s.wMul)], ['功法', pct(s.gMul)],
    ['暴击', pct(s.crit)], ['暴伤', pct(s.critMul)], ['冷却', pct(s.cdMul)], ['减伤', pct(1 - s.armorMul)], ['闪避', pct(s.dodge)], ['吸血', pct(s.lifesteal)],
    ['移速', Math.round(s.speed)], ['范围', pct(s.area)], ['修为', pct(s.xpMul)], ['机缘', s.luck], ['反伤', Math.round(s.thorns)] ];
  return `<div class="statlist">${rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
}
function showAttr(back){
  if (back) attrBack = back; state = 'attr';
  const rows = Object.keys(ATTRS).map(k => { const A = ATTRS[k];
    return `<div class="attr"><span class="glyph">${A.icon}</span><b>${A.name}　${P.attr[k] || 0}</b><span>${A.desc}</span>${btn('addattr', '+', k, '', P.attrPts <= 0)}</div>`; }).join('');
  showOverlay(`<div class="panel"><h2>修为</h2><p class="pts">可用属性点<b>${P.attrPts}</b></p><p class="help">每次突破获得 1 点，闭关和奇遇也能获得。</p>
    <div class="attrs" style="margin-top:14px">${rows}</div><h3>当前属性</h3>${statPanel()}<div class="actions">${btn('attrback', '返回', null, 'ghost')}</div></div>`);
}
function skillsPanel(){
  const ks = Object.keys(P.sk).sort((a, b) => (SK[a].cat === 'p') - (SK[b].cat === 'p'));
  if (!ks.length) return '<p class="help">尚无功法。</p>';
  return '<div class="mlist">' + ks.map(k => { const s = SK[k], ev = s.evo && P.evo[k];
    const d = s.cat === 'p' ? s.desc() + `（×${P.sk[k]}）` : (ev ? s.evo.desc : s.desc(P.sk[k]));
    const hint = s.cat !== 'p' && !ev ? `　进化：满 ${s.max} 重 + 「${SK[s.evo.pair].name}」→ ${s.evo.name}` : '';
    return `<div class="mrow"><div><b>${ev ? s.evo.name : s.name}</b><span class="pips">${CAT_NAME[s.cat]} ${'●'.repeat(P.sk[k])}${'○'.repeat(s.max - P.sk[k])}</span></div><div class="mdesc">${d}${hint}</div></div>`; }).join('') + '</div>';
}
function showSkills(back){
  attrBack = back || attrBack; state = 'attr';
  const w = P.eq.weapon;
  showOverlay(`<div class="panel"><h2>功法</h2><p class="sub">兵器：${w ? itemTitle(w) : '无'}　法宝功法 ${activeCount()}/${MAX_ACTIVE}　心法 ${passiveCount()}/${MAX_PASSIVE}</p>
    <div style="margin-top:14px">${skillsPanel()}</div><div class="actions">${btn('attrback', '返回', null, 'ghost')}</div></div>`);
}

/* ========== 坊市 / 洞府 / 宝库 ========== */
let SHOP = null;
function shopGoods(){
  const ch = RUN.ch, m = (1 + 1.2 * ch) * (P.st.tianji ? 0.9 : 1), g = [];
  for (let i = 0; i < 3; i++){ const it = genItem(null, rollRarity(ch, 0.3), ch); g.push({ item:it, price:Math.round(itemValue(it) * 2.2 * (P.st.tianji ? 0.9 : 1)) }); }
  const pills = shuffle([
    { k:'heal', name:'回春丹', desc:'回复 50% 气血', price:Math.round(20 * m) },
    { k:'hp', name:'培元丹', desc:'气血上限 +25', price:Math.round(45 * m) },
    { k:'attr', name:'悟道丹', desc:'属性点 +1', price:Math.round(50 * m) },
    { k:'luck', name:'福缘符', desc:'机缘 +2', price:Math.round(40 * m) },
    { k:'dmg', name:'破障丹', desc:'所有伤害 +5%', price:Math.round(60 * m) } ]).slice(0, 2);
  g.push(...pills);
  const sk = shuffle(Object.keys(SK).filter(k => canTake(k)))[0];
  if (sk) g.push({ k:'scroll', sk, name:`《${SK[sk].name}》秘籍`, desc:P.sk[sk] ? `「${SK[sk].name}」提升一重` : `习得${CAT_NAME[SK[sk].cat]}「${SK[sk].name}」`, price:Math.round(70 * m) });
  return g;
}
function openShop(node){ SHOP = { node:node.id, goods:shopGoods(), reroll:15 }; renderShop(); }
function renderShop(msg){
  state = 'shop';
  const goods = SHOP.goods.map((g, i) => {
    const name = g.item ? itemTitle(g.item) : g.name, desc = g.item ? `${RAR[g.item.rar]}${SLOTS[g.item.slot].name}<br>` + itemLines(g.item).join('<br>') : g.desc;
    return `<div class="good${g.sold ? ' sold' : ''}"><b>${name}</b><span>${desc}</span>${btn('buy', g.sold ? '已售' : `${g.price} 灵石`, i, 'sm', g.sold || P.stones < g.price)}</div>`; }).join('');
  showOverlay(`<div class="panel"><h2>坊市</h2><p class="sub">灵石 ${P.stones}${P.st.tianji ? '　天机阁弟子九折' : ''}</p>${msg ? `<p class="help">${msg}</p>` : ''}
    <div class="goods" style="margin-top:14px">${goods}</div>
    <div class="actions">${btn('reroll-shop', `换一批（${SHOP.reroll} 灵石）`, null, 'ghost sm', P.stones < SHOP.reroll)}${btn('bag', '行囊（可分解）', null, 'ghost sm')}${btn('leave-node', '离开坊市', null, '')}</div></div>`);
}
function shopBuy(i){
  const g = SHOP.goods[i]; if (!g || g.sold || P.stones < g.price) return;
  P.stones -= g.price; g.sold = true; sfx('coin');
  let msg = '';
  if (g.item) msg = addToBag(g.item);
  else if (g.k === 'heal'){ heal(P.st.maxHp * 0.5); msg = '气血回复。'; }
  else if (g.k === 'hp'){ bonus('hp', 25); msg = '气血上限 +25。'; }
  else if (g.k === 'attr'){ P.attrPts++; msg = '属性点 +1。'; }
  else if (g.k === 'luck'){ bonus('luck', 2); msg = '机缘 +2。'; }
  else if (g.k === 'dmg'){ bonus('dmg', 0.05); msg = '所有伤害 +5%。'; }
  else if (g.k === 'scroll'){ msg = grant(['w', 'g', 'p'], 1, g.sk) + '。'; }
  renderShop(msg);
}
let REST = null;
function openRest(node){
  REST = { node:node.id }; state = 'rest';
  showOverlay(`<div class="panel"><h2>洞府</h2><p class="story">一处无人的洞府，灵气尚存。只够你做一件事。</p>
    <div class="vlist">${btn('rest-heal', '调息', null, 'ghost', false, `回复 40% 气血（当前 ${Math.ceil(P.hp)}/${P.st.maxHp}）`)}${btn('rest-medit', '闭关', null, 'ghost', false, '获得 2 个属性点')}${btn('rest-forge', '炼器', null, 'ghost', false, '免费强化一件已装备的物品（+15% 基础属性）')}</div></div>`);
}
function restDone(text){ showOverlay(`<div class="panel"><h2>洞府</h2><p class="story">${text}</p><div class="actions">${btn('tonode-rest', '出关')}</div></div>`); }
let TREA = null;
function openTreasure(node){
  TREA = { node:node.id, items:[0, 1, 2].map(() => genItem(null, rollRarity(RUN.ch, 1), RUN.ch)) }; state = 'treasure';
  const cards = TREA.items.map((it, i) => `<button class="card" data-act="trea" data-k="${i}"><span class="glyph r${it.rar}">${itemArt(it)}</span><span class="t"><b>${itemTitle(it)}</b><em>${RAR[it.rar]}${SLOTS[it.slot].name}</em><span class="d">${itemLines(it).join('<br>')}</span></span></button>`).join('');
  showOverlay(`<div class="panel"><h2>宝库</h2><p class="story">前人遗留的宝库，禁制只允许取走一件。</p><div class="cards">${cards}</div></div>`);
}

/* ========== 小奇遇（战斗中的「缘」与部分地图奇遇） ========== */
const roll = base => Math.random() < Math.min(0.95, base + P.st.luck * 0.02 + (P.st.tianji ? 0.1 : 0));
function hpCost(n){ P.hp = Math.max(1, P.hp - n); }
const chM = () => 1 + (RUN ? RUN.ch : 0);
const EVENTS = [
  { id:'fox', title:'白狐求救', text:'一只白狐被猎妖夹困住，血迹斑斑，抬眼望着你。', opts:[
    { label:'以灵力救治', note:'气血 -25', run(){ hpCost(25); if (roll(0.55)){ bonus('luck', 3); pendingLv++; return '白狐化作少女，敛衽道谢，留下一缕福缘。机缘 +3，获得一次突破。'; } bonus('luck', 1); return '白狐挣脱后逃入林中，回头望了你一眼。机缘 +1。'; } },
    { label:'剥皮取丹', run(){ P.stones += 30 * chM(); bonus('luck', -2); return `得灵石 ${30 * chM()}。杀生有损福缘，机缘 -2。`; } },
    { label:'转身离开', run(){ return '你没有多管闲事。'; } } ] },
  { id:'cave', title:'上古洞府', text:'山壁裂开一道缝隙，里面透出淡淡灵光，隐约可见残破的禁制。', opts:[
    { label:'直接闯入', note:'看机缘', run(){ if (roll(0.4)) return '禁制早已失效。你在石台上找到一部残卷：' + grant(['w','g']) + '。'; hpCost(30); return '禁制尚存，你被震得气血翻涌。气血 -30。'; } },
    { label:'布阵破禁再入', note:'灵石 20', req:() => P.stones >= 20, run(){ P.stones -= 20; return '阵法化去禁制，你安然取宝：' + grant(['w','g']) + '。'; } },
    { label:'不冒这个险', run(){ return '你记下了位置，转身离去。'; } } ] },
  { id:'beggar', title:'街头老丐', text:'一个邋遢老丐拦住你：“小友，祖传秘籍一本，只要三十灵石。”', opts:[
    { label:'买下秘籍', note:'灵石 30', req:() => P.stones >= 30, run(){ P.stones -= 30; if (roll(0.45)) return '竟是真本！' + grant(['w','g','p'], 2) + '。'; return '翻开一看，是一本《母猪的产后护理》。'; } },
    { label:'施舍五枚灵石', note:'灵石 5', req:() => P.stones >= 5, run(){ P.stones -= 5; bonus('luck', 2); return '老丐哈哈大笑，拍拍你的肩膀扬长而去。机缘 +2。'; } },
    { label:'不予理会', run(){ return '老丐嘟囔了几句，继续拦下一个路人。'; } } ] },
  { id:'spring', title:'灵泉', text:'林间一眼灵泉，泉水泛着淡淡微光。', repeat:true, opts:[
    { label:'痛饮泉水', run(){ heal(P.st.maxHp); return '灵力流遍全身，伤势尽复。'; } },
    { label:'入泉淬体', run(){ const n = P.st.body ? 40 : 25; bonus('hp', n); return `筋骨被灵泉洗练。气血上限 +${n}。`; } },
    { label:'取水炼丹', run(){ bonus('regen', 0.5); return '炼成一炉养元丹。每秒回复 +0.5。'; } } ] },
  { id:'demon', title:'魔修蛊惑', text:'一个黑袍人低声道：“入我魔道，片刻即成大能。何必苦修百年？”', opts:[
    { label:'入魔', note:'伤害 +30%，从此不再自然回复气血', run(){ bonus('dmg', 0.3); bonus('demon', 1); updSkillsHud(); return '魔气灌体，你的双眼泛起红光。伤害 +30%，气血不再自然回复。'; } },
    { label:'婉拒', run(){ bonus('luck', 1); return '黑袍人冷哼一声，化作黑烟散去。机缘 +1。'; } } ] },
  { id:'iron', title:'天降陨铁', text:'一块陨铁砸在你脚边，余温未散，星纹流转。', opts:[
    { label:'炼成法宝', note:'灵石 20', req:() => P.stones >= 20, run(){ P.stones -= 20; return '你将陨铁熔入法宝：' + upgradeOwned(2) + '。'; } },
    { label:'卖给商队', run(){ P.stones += 50 * chM(); return `路过的商队出了好价钱。灵石 +${50 * chM()}。`; } } ] },
  { id:'daoist', title:'散修论道', text:'一位青衫散修坐在石上，邀你论道。', opts:[
    { label:'坐而论道', note:'看机缘', run(){ if (roll(0.5)){ pendingLv++; return '你们相谈甚欢，你豁然开朗。获得一次突破。'; } return '话不投机，各自离去。'; } },
    { label:'切磋一番', note:'气血 -20', run(){ hpCost(20); bonus('dmg', 0.05); return '一番切磋，各有所得。所有伤害 +5%。'; } } ] },
  { id:'tribulation', title:'雷劫余波', text:'远处有人渡劫失败，残余雷力在地面游走。', opts:[
    { label:'炼化雷力', note:'看机缘', run(){ if (roll(0.45)) return '你引雷入体，悟出雷法：' + grant(['g'], 1, 'thunder') + '。'; hpCost(35); return '雷力暴走，将你劈得焦黑。气血 -35。'; } },
    { label:'绕道而行', run(){ return '你小心避开了雷区。'; } } ] },
  { id:'remnant', title:'古修残魂', text:'一缕残魂飘到你面前：“吾愿以毕生所学，换你一滴精血。”', opts:[
    { label:'献出精血', note:'气血上限 -20', run(){ bonus('hp', -20); return '残魂兑现了承诺：' + grant(['w','g'], 2) + '。'; } },
    { label:'以幡收魂', note:'需持有招魂幡', req:() => !!P.sk.banner, run(){ return '残魂被收入幡中：' + grant(['w'], 2, 'banner') + '。'; } },
    { label:'婉拒', run(){ bonus('luck', 1); return '残魂叹息一声，消散在风中。机缘 +1。'; } } ] },
  { id:'gamble', title:'赌石摊', text:'路边有人摆摊赌石，一块原石二十灵石，切开看命。', repeat:true, opts:[
    { label:'赌一块', note:'灵石 20', req:() => P.stones >= 20, run(){ P.stones -= 20; if (roll(0.12)) return '切出一块灵玉，炼成法宝：' + upgradeOwned(2) + '！'; if (roll(0.3)){ P.stones += 45; return '切出了灵石矿。灵石 +45。'; } return '一刀穷。'; } },
    { label:'看看就走', run(){ return '你看了几刀热闹，转身离开。'; } } ] },
  { id:'inner', title:'心魔试炼', text:'打坐时，心魔幻化成你的模样，冷冷看着你。', opts:[
    { label:'迎战心魔', note:'看机缘', run(){ if (roll(0.4 + P.lvl * 0.008)){ bonus('hp', 20); bonus('dmg', 0.06); return '你斩破心魔，道心更坚。气血上限 +20，伤害 +6%。'; } hpCost(40); return '心魔反噬，你吐出一口鲜血。气血 -40。'; } },
    { label:'静心守一', run(){ heal(20); return '你稳住心神，心魔渐渐散去。气血 +20。'; } } ] },
  { id:'merchant', title:'游方货郎', text:'一个挑担的货郎摇着拨浪鼓：“客官，看看我这儿的好东西？”', repeat:true, opts:[
    { label:'买下一件兵器', note:'灵石 40', req:() => P.stones >= 40, run(){ P.stones -= 40; return addToBag(genItem('weapon', rollRarity(RUN.ch, 0.4), RUN.ch)) + '。'; } },
    { label:'买一包丹药', note:'灵石 25', req:() => P.stones >= 25, run(){ P.stones -= 25; heal(P.st.maxHp * 0.6); return '吃下丹药，气血回复。'; } },
    { label:'不买', run(){ return '货郎摇着鼓走远了。'; } } ] },
];
let curEvent = null, qevDone = null;
function openQuickEvent(done){
  qevDone = done || null;
  const pool = EVENTS.filter(e => e.repeat || !P.seenEv.includes(e.id));
  curEvent = pick(pool.length ? pool : EVENTS); if (!P.seenEv.includes(curEvent.id)) P.seenEv.push(curEvent.id);
  state = 'event'; joy = null; sfx('event');
  const btns = curEvent.opts.map((o, i) => { const ok = !o.req || o.req(); return btn('evopt', o.label, i, 'ghost', !ok, o.note ? o.note + (ok ? '' : '（条件不足）') : ''); }).join('');
  showOverlay(`<div class="panel"><p class="sub kai" style="font-size:28px;color:var(--gold)">缘</p><h2>${curEvent.title}</h2><p class="story">${curEvent.text}</p>
    <p class="help">机缘 ${P.st.luck}，灵石 ${P.stones}，气血 ${Math.ceil(P.hp)}/${P.st.maxHp}</p><div class="vlist">${btns}</div></div>`);
}
function chooseEvent(i){
  const o = curEvent && curEvent.opts[i]; if (!o || (o.req && !o.req())) return;
  const res = o.run(); curEvent = null; updSkillsHud();
  showOverlay(`<div class="panel"><h2>机缘</h2><p class="story">${res}</p><div class="actions">${btn('evdone', '继续')}</div></div>`);
}
function eventDone(){
  const d = qevDone; qevDone = null;
  if (d){ if (pendingLv > 0) return openLevelUp(d); return d(); }
  overlay.hidden = true; state = 'play'; hud();
}

/* ========== 交互奇遇（地图上的「缘」节点） ========== */
let MEV = null;
function svgStone(sz, cracked){ return `<svg width="${sz}" height="${sz * 0.8}" viewBox="0 0 100 80"><path d="M10 50 Q4 20 40 12 Q76 4 91 36 Q98 66 60 74 Q20 79 10 50Z" fill="var(--stone)" stroke="var(--ink)" stroke-width="2"/><path d="M28 28 L44 40 L38 56 M60 22 L66 38" stroke="var(--ink)" stroke-width="1.5" fill="none" opacity=".35"/>${cracked ? `<path d="M30 20 L50 46 L42 74" stroke="var(--bg)" stroke-width="5" fill="none"/><circle cx="50" cy="44" r="12" fill="${cracked}"/>` : ''}</svg>`; }
function svgSword(i, tilt){ return `<svg width="54" height="120" viewBox="0 0 54 120"><ellipse cx="27" cy="108" rx="24" ry="8" fill="var(--wood)" opacity=".55"/><g transform="rotate(${tilt} 27 104)"><path d="M24 104 L24 34 L27 24 L30 34 L30 104Z" fill="var(--stone)" stroke="var(--ink)" stroke-width="1"/><rect x="16" y="30" width="22" height="4" fill="var(--ink)"/><rect x="25" y="12" width="4" height="18" fill="var(--wood)"/><circle cx="27" cy="10" r="3" fill="var(--gold)"/></g></svg>`; }
function svgEgg(col){ return `<svg width="76" height="96" viewBox="0 0 76 96"><ellipse cx="38" cy="88" rx="26" ry="6" fill="var(--ink)" opacity=".15"/><path d="M38 6 C62 6 70 46 68 62 C66 80 54 88 38 88 C22 88 10 80 8 62 C6 46 14 6 38 6Z" fill="${col}" stroke="var(--ink)" stroke-width="1.5"/><path d="M20 50 Q30 42 38 52 Q46 62 56 52" stroke="var(--bg)" stroke-width="3" fill="none" opacity=".7"/><circle cx="28" cy="30" r="5" fill="#fff" opacity=".35"/></svg>`; }
function svgChest(open){ return `<svg width="84" height="74" viewBox="0 0 84 74"><rect x="8" y="30" width="68" height="38" rx="3" fill="var(--wood)" stroke="var(--ink)" stroke-width="1.5"/><path d="M8 30 Q42 ${open ? -6 : 8} 76 30Z" fill="var(--wood)" stroke="var(--ink)" stroke-width="1.5"/><rect x="8" y="40" width="68" height="5" fill="var(--gold)"/><rect x="37" y="34" width="10" height="14" fill="var(--gold)" stroke="var(--ink)"/></svg>`; }
function mevPanel(title, body, leave = true){ showOverlay(`<div class="panel"><p class="sub kai" style="font-size:28px;color:var(--gold)">缘</p><h2>${title}</h2>${body}${leave ? `<div class="actions">${btn('mev', '离开', 'leave', 'ghost sm')}</div>` : ''}</div>`); }
function mevDone(text){
  if (!MEV) return;
  const node = MEV.node; MEV = null; state = 'mev';
  showOverlay(`<div class="panel"><h2>机缘</h2><p class="story">${text}</p><div class="actions">${btn('mevnext', '继续前行', node)}</div></div>`);
}
const MEVS = {
  library:{ title:'藏经阁', start(){ this.books = shuffle(Object.keys(SK).filter(k => canTake(k))).slice(0, 6); this.sel = null; this.left = P.st.luck >= 15 ? 2 : 1; this.taken = []; this.render(); },
    render(){
      const kind = k => SK[k].cat === 'p' ? '心法' : SK[k].cat === 'g' ? '真解' : '图录';
      const books = this.books.map(k => `<button class="book c${SK[k].cat}" data-act="mev" data-k="b:${k}" aria-pressed="${this.sel === k}" ${this.taken.includes(k) ? 'disabled' : ''}>${SK[k].name}${kind(k)}</button>`).join('');
      let d = '<p class="help">点击书脊翻阅。</p>';
      if (this.sel){ const s = SK[this.sel], L = P.sk[this.sel] || 0; d = `<div class="detail"><h4>《${s.name}${kind(this.sel)}》　<small>${CAT_NAME[s.cat]}${L ? `，已修至第 ${L} 重` : '，尚未修习'}</small></h4>${s.cat === 'p' ? s.desc() : s.desc(L + 1)}</div><div class="actions">${btn('mev', '取走此书', 'take', 'red')}</div>`; }
      mevPanel('藏经阁', `<p class="story">阁中典籍浩如烟海，守阁长老只许你带走${this.left >= 2 ? '两' : '一'}本。${P.st.luck >= 15 ? '（机缘深厚，可取两本）' : ''}</p><div class="shelf">${books}</div>${d}`);
    },
    act(k){
      if (k.startsWith('b:')){ this.sel = k.slice(2); return this.render(); }
      if (k === 'take' && this.sel){ const s = this.sel; addSkill(s); this.taken.push(s); this.left--; sfx('chest');
        if (this.left <= 0 || !this.books.some(b => !this.taken.includes(b) && canTake(b))) return mevDone(`你带走了《${this.taken.map(x => SK[x].name).join('》《')}》，静心参悟，修为精进。`);
        this.sel = null; return this.render(); }
      if (k === 'leave') mevDone(this.taken.length ? '你带着典籍离开了藏经阁。' : '你两手空空离开了藏经阁。');
    } },
  stones:{ title:'赌石坊', start(){ this.cuts = 3; this.msg = ''; this.cracked = -1; this.col = null; this.render(); },
    price(i){ return Math.round([10, 25, 60][i] * (1 + 0.5 * RUN.ch)); },
    render(){
      const names = ['小料', '中料', '大料'], sz = [56, 76, 100];
      const row = [0, 1, 2].map(i => `<button class="pickable${this.cracked === i ? ' crack' : ''}" data-act="mev" data-k="s:${i}" ${P.stones < this.price(i) || this.cuts <= 0 ? 'disabled' : ''}>${svgStone(sz[i], this.cracked === i ? this.col : null)}<span>${names[i]}　${this.price(i)} 灵石</span></button>`).join('');
      mevPanel('赌石坊', `<p class="story">坊主捋着胡子：“一刀穷，一刀富，一刀披麻布。”越大的原石，越可能开出好东西。</p><p class="help">灵石 ${P.stones}，还能切 ${this.cuts} 刀</p><div class="scene-row">${row}</div><p class="reveal">${this.msg}</p>`);
    },
    act(k){
      if (k === 'leave') return mevDone(this.msg ? '你收起赌来的东西，离开了赌石坊。' : '你看了一会儿热闹，没有出手。');
      const i = +k.slice(2), p = this.price(i); if (P.stones < p || this.cuts <= 0) return;
      P.stones -= p; this.cuts--; this.cracked = i;
      const L = P.st.luck * 0.01, r = Math.random() - L;
      const T = [[0.5, 0.85], [0.35, 0.7], [0.25, 0.55]][i];
      if (r < 1 - T[1]){ const it = genItem(null, Math.min(4, [1, 2, 3][i] + (Math.random() < 0.25 + L ? 1 : 0)), RUN.ch); this.col = C.rar[it.rar]; this.msg = '<b class="r' + it.rar + '">开出宝物！</b>' + addToBag(it); sfx('chest'); }
      else if (r < 1 - T[0]){ const g = Math.round(p * rand(1.8, 2.6)); P.stones += g; this.col = 'var(--jade)'; this.msg = `切出灵石矿，得 ${g} 灵石。`; sfx('coin'); }
      else { this.col = 'var(--line)'; this.msg = '一刀下去，全是石头。'; sfx('fail'); }
      this.render();
    } },
  alchemy:{ title:'炼丹房',
    recipes:{ hp:['培元丹', '气血上限 +15×品阶'], dmg:['破障丹', '所有伤害 +4%×品阶'], cd:['凝神丹', '冷却 -2%×品阶'], attr:['洗髓丹', '属性点 +1×品阶'] },
    start(){ this.phase = 'choose'; this.render(); },
    render(){
      if (this.phase === 'choose'){
        const picks = Object.keys(this.recipes).map(k => `<button class="pickc" data-act="mev" data-k="r:${k}"><b>${this.recipes[k][0]}</b><span>${this.recipes[k][1]}</span></button>`).join('');
        return mevPanel('炼丹房', `<div class="furnace">🔥</div><p class="story">丹炉尚温，药材齐备。选一张丹方开炉。火候需要掌控三次：指针落在金色区域为上佳，青色为尚可。</p><div class="picks" style="margin-top:12px">${picks}</div>`);
      }
      if (this.phase === 'brew'){
        const z = this.zone;
        return mevPanel(`炼制${this.recipes[this.rec][0]}`, `<div class="furnace">${'🔥'.repeat(this.round + 1)}</div><p class="sub">第 ${this.round + 1} / 3 次控火　得分 ${this.score}</p>
          <div class="gauge"><div class="zg" style="left:${(z.c - z.g / 2) * 100}%;width:${z.g * 100}%"></div><div class="zp" style="left:${(z.c - z.p / 2) * 100}%;width:${z.p * 100}%"></div><div class="needle" id="needle" style="left:${this.pos * 100}%"></div></div>
          <div class="actions">${btn('mev', '收火！', 'stop', 'red')}</div><p class="reveal">${this.msg || ''}</p>`, false);
      }
    },
    newZone(){ const g = [0.26, 0.2, 0.14][this.round], p = [0.09, 0.07, 0.05][this.round]; this.zone = { c:rand(0.2, 0.8), g, p }; this.pos = 0; this.dir = 1; this.spd = 0.7 + this.round * 0.35; },
    tick(dt){
      if (this.phase !== 'brew' || this.wait > 0){ if (this.wait > 0){ this.wait -= dt; if (this.wait <= 0){ if (this.round >= 3) this.finish(); else { this.newZone(); this.msg = ''; this.render(); } } } return; }
      this.pos += this.dir * this.spd * dt; if (this.pos > 1){ this.pos = 1; this.dir = -1; } if (this.pos < 0){ this.pos = 0; this.dir = 1; }
      const n = $('needle'); if (n) n.style.left = (this.pos * 100) + '%';
    },
    act(k){
      if (k === 'leave') return mevDone('你没有开炉。');
      if (k.startsWith('r:')){ this.rec = k.slice(2); this.phase = 'brew'; this.round = 0; this.score = 0; this.wait = 0; this.newZone(); return this.render(); }
      if (k === 'stop' && this.phase === 'brew' && this.wait <= 0){
        const d = Math.abs(this.pos - this.zone.c), z = this.zone;
        if (d < z.p / 2){ this.score += 2; this.msg = '<b class="r4">火候完美！</b>'; sfx('chest'); }
        else if (d < z.g / 2){ this.score += 1; this.msg = '<b class="r1">火候尚可。</b>'; sfx('click'); }
        else { this.msg = '<b class="down">火大了！</b>'; sfx('fail'); }
        this.round++; this.wait = 0.8; this.render();
      }
    },
    finish(){
      const q = this.score >= 6 ? 4 : this.score >= 4 ? 2 : this.score >= 2 ? 1 : 0, names = ['废丹', '下品', '', '中品', '极品'];
      const name = this.recipes[this.rec][0];
      if (!q) return mevDone(`丹炉一声闷响，炼出一炉废丹。`);
      if (this.rec === 'hp') bonus('hp', 15 * q); if (this.rec === 'dmg') bonus('dmg', 0.04 * q); if (this.rec === 'cd') bonus('cd', 0.02 * q); if (this.rec === 'attr') P.attrPts += q;
      mevDone(`丹成！得${names[q]}${name}，${this.recipes[this.rec][1].replace('×品阶', '×' + q)}。`);
    } },
  swords:{ title:'剑冢', start(){
      const H2 = ['锈迹斑斑', '微微颤鸣', '寒光隐现', '剑气冲霄', '紫电缠身'];
      this.items = [0, 1, 2, 3, 4].map(() => genItem('weapon', rollRarity(RUN.ch, 0.6), RUN.ch, pick(['jian', 'jian', 'dao', 'qiang'])));
      this.hints = this.items.map(it => { const ok = Math.random() < 0.45 + P.st.luck * 0.025; return H2[ok ? it.rar : Math.max(0, Math.min(4, it.rar + pick([-1, 1])))]; });
      this.tilts = this.items.map(() => rand(-12, 12)); this.chosen = -1; this.render(); },
    render(){
      const row = this.items.map((it, i) => `<button class="pickable" data-act="mev" data-k="w:${i}" ${this.chosen >= 0 ? 'disabled' : ''} aria-pressed="${this.chosen === i}">${svgSword(i, this.tilts[i])}<span>${this.chosen >= 0 ? `<b class="r${it.rar}">${it.name}</b><br>${RAR[it.rar]}` : this.hints[i]}</span></button>`).join('');
      mevPanel('剑冢', `<p class="story">千百柄残兵插在土中，剑鸣隐隐。只有一柄会认你为主。剑鸣的描述未必可信，机缘越高越准。</p><div class="scene-row">${row}</div>${this.chosen >= 0 ? `<div class="actions">${btn('mev', '收剑离开', 'done', 'red')}</div>` : ''}`, this.chosen < 0);
    },
    act(k){
      if (k === 'leave') return mevDone('你向剑冢拜了三拜，没有拔剑。');
      if (k === 'done') return mevDone(this.res);
      const i = +k.slice(2); if (this.chosen >= 0) return; this.chosen = i; const it = this.items[i];
      this.res = `你拔出了${RAR[it.rar]}「${it.name}」。` + addToBag(it).replace(/^获得.*?，/, ''); sfx('sword'); this.render();
    } },
  stele:{ title:'观碑悟道', chars:['道','德','玄','妙','虚','静','无','为','一'],
    start(){ this.grid = shuffle(this.chars.slice()); this.round = 0; this.reward = 0; this.newSeq(); this.render(); },
    newSeq(){ const n = [3, 4, 5][this.round]; this.seq = Array.from({ length:n }, () => randi(0, 8)); this.phase = 'show'; this.t = -0.6; this.inIdx = 0; },
    render(){
      const cells = this.grid.map((g, i) => `<button id="st${i}" data-act="mev" data-k="c:${i}" ${this.phase !== 'input' ? 'disabled' : ''}>${g}</button>`).join('');
      const dots = [0, 1, 2].map(i => `<i class="${i < this.reward ? 'on' : ''}"></i>`).join('');
      mevPanel('观碑悟道', `<p class="story">古碑上的字在月光下依次亮起。记住顺序，再依次点出，即可参悟碑文。共三层，越往后越长。</p><div class="dots">${dots}</div>
        <div class="stele">${cells}</div><p class="reveal">${this.phase === 'show' ? '观碑中……' : this.phase === 'input' ? `请依次点出 ${this.seq.length} 个字` : ''}</p>`, this.phase !== 'show');
    },
    tick(dt){
      if (this.phase !== 'show') return;
      this.t += dt; const step = 0.7, i = Math.floor(this.t / step);
      for (let j = 0; j < 9; j++){ const el = $('st' + j); if (el) el.classList.remove('lit'); }
      if (this.t >= 0 && i < this.seq.length && this.t % step < step * 0.7){ const el = $('st' + this.seq[i]); if (el) el.classList.add('lit'); }
      if (i >= this.seq.length){ this.phase = 'input'; this.render(); }
    },
    act(k){
      if (k === 'leave') return this.finish();
      if (!k.startsWith('c:') || this.phase !== 'input') return;
      const i = +k.slice(2), el = $('st' + i);
      if (i === this.seq[this.inIdx]){ this.inIdx++; sfx('pick'); if (el){ el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), 200); }
        if (this.inIdx >= this.seq.length){ this.reward++; sfx('chest'); if (this.round >= 2) return this.finish(); this.round++; this.newSeq(); this.render(); } }
      else { if (el) el.classList.add('bad'); sfx('fail'); this.phase = 'over'; setTimeout(() => this.finish(), 500); }
    },
    finish(){
      const r = this.reward; if (!r) return mevDone('碑文晦涩难懂，你一无所获。');
      const msgs = [];
      P.attrPts += r; msgs.push(`属性点 +${r}`);
      if (r >= 2){ bonus('luck', 1); msgs.push('机缘 +1'); }
      if (r >= 3) msgs.push(upgradeOwned(1));
      mevDone(`你参悟了${['', '一', '两', '三'][r]}层碑文。${msgs.join('，')}。`);
    } },
  eggs:{ title:'灵兽谷', start(){ this.render(); },
    render(){
      const eggs = [['crow', 'var(--cinnabar)', '赤羽蛋', '火鸦，远程喷火'], ['wolf', 'var(--spirit)', '青纹蛋', '青狼，撕咬更狠'], ['fox', 'var(--bone, #f1eadb)', '白毛蛋', '白狐，撕咬时为你回血']];
      const row = eggs.map(([k, col, n, d]) => `<button class="pickable" data-act="mev" data-k="e:${k}">${svgEgg(col)}<span><b>${n}</b><br>${d}</span></button>`).join('');
      mevPanel('灵兽谷', `<p class="story">谷中灵兽巢穴旁留着三枚温热的蛋。${P.sk.beast ? '你的灵兽凑过来嗅了嗅，似乎想要一个新伙伴。' : '选一枚带走，它会成为你的灵兽。'}</p><div class="scene-row">${row}</div>`);
    },
    act(k){
      if (k === 'leave') return mevDone('你没有惊动灵兽，悄悄离开了山谷。');
      const t = k.slice(2), name = { crow:'火鸦', wolf:'青狼', fox:'白狐' }[t];
      P.beastType = t; const had = P.sk.beast || 0, got = addSkill('beast', had ? 2 : 1);
      if (!got && !had) return mevDone(`法宝功法已满，灵兽无处安放，你把蛋还了回去。`);
      sfx('chest'); mevDone(had ? `灵兽化形为${name}，「灵兽」提升 ${got} 重。` : `蛋壳裂开，一只小${name}钻了出来，跟在你身后。习得法宝「灵兽」。`);
    } },
  heart:{ title:'问心路',
    qs:[ ['路遇凡人被妖物所困，救之则误了机缘。', [['出手相救', 'z'], ['视而不见', 'm']]],
         ['同门师兄夺你灵药，你会……', [['忍下此事', 'z'], ['夺回并废其修为', 'm'], ['禀告师门', 'n']]],
         ['若成仙需斩断尘缘，你会……', [['斩断尘缘', 'm'], ['宁可不成仙', 'z'], ['走一步看一步', 'n']]] ],
    start(){ this.i = 0; this.t = { z:0, m:0, n:0 }; this.render(); },
    render(){
      const q = this.qs[this.i], dots = this.qs.map((_, j) => `<i class="${j < this.i ? 'on' : ''}"></i>`).join('');
      mevPanel('问心路', `<p class="story">一条石阶伸向云中，每走一步，便有一个声音在心中发问。</p><div class="dots">${dots}</div><p class="story" style="text-align:center">“${q[0]}”</p>
        <div class="vlist">${q[1].map(([l, v]) => btn('mev', l, 'q:' + v, 'ghost')).join('')}</div>`, false);
    },
    act(k){
      if (!k.startsWith('q:')) return; this.t[k.slice(2)]++; this.i++; sfx('click');
      if (this.i < this.qs.length) return this.render();
      const t = this.t;
      if (t.z >= 2){ bonus('luck', 4); bonus('armor', 0.05); heal(P.st.maxHp); return mevDone('你走到石阶尽头，一道金光落在身上。正道之心，机缘 +4，减伤 +5%，气血全满。'); }
      if (t.m >= 2){ bonus('dmg', 0.15); bonus('lifesteal', 0.02); return mevDone('石阶尽头的声音大笑：“好一个狠心之人！”魔道之心，伤害 +15%，吸血 +2%。'); }
      P.attrPts += 2; P.stones += 40 * chM(); return mevDone(`你既不偏正，也不入魔，看清了自己。属性点 +2，灵石 +${40 * chM()}。`);
    } },
  chests:{ title:'宝箱秘室', start(){ this.mimic = randi(0, 2); this.chosen = -1; this.hint = Math.random() < 0.25 + P.st.luck * 0.025; this.render(); },
    render(){
      const pos = ['左边', '中间', '右边'];
      const row = [0, 1, 2].map(i => `<button class="pickable${this.chosen === i ? ' crack' : ''}" data-act="mev" data-k="c:${i}" ${this.chosen >= 0 ? 'disabled' : ''}>${svgChest(this.chosen === i)}<span>${this.chosen >= 0 && i === this.mimic ? '<b class="down">宝箱怪</b>' : '　'}</span></button>`).join('');
      mevPanel('宝箱秘室', `<p class="story">密室里放着三只一模一样的宝箱。传闻其中一只是吃人的宝箱怪。</p>${this.hint ? `<p class="help">你凝神细听，${pos[this.mimic]}那只箱子缝里似乎有呼吸声……</p>` : ''}<div class="scene-row">${row}</div>${this.res ? `<p class="reveal">${this.res}</p><div class="actions">${btn('mev', '离开', 'done', 'red')}</div>` : ''}`, this.chosen < 0);
    },
    act(k){
      if (k === 'leave') return mevDone('你不想冒险，退出了密室。');
      if (k === 'done') return mevDone(this.res);
      const i = +k.slice(2); if (this.chosen >= 0) return; this.chosen = i;
      if (i === this.mimic){ const lost = Math.round(P.stones * 0.3); P.stones -= lost; hpCost(P.st.maxHp * 0.25); this.res = `宝箱张开血盆大口！你被咬掉 25% 气血，还被吞了 ${lost} 灵石。`; sfx('hurt'); }
      else { const it = genItem(null, rollRarity(RUN.ch, 1), RUN.ch); P.stones += 20 * chM(); this.res = `箱中宝光四射！${addToBag(it)}，另得灵石 ${20 * chM()}。`; sfx('chest'); }
      this.render();
    } },
  legacy:{ title:'前辈传承',
    all:{ sword:['剑道传承', '兵器与法宝伤害 +20%', () => bonus('wdmg', 0.2)], fa:['法道传承', '功法伤害 +20%，冷却 -5%', () => { bonus('gdmg', 0.2); bonus('cd', 0.05); }],
          body:['体道传承', '气血 +50，减伤 +6%', () => { bonus('hp', 50); bonus('armor', 0.06); }], rich:['财道传承', '灵石 +120×章节', () => { P.stones += 120 * chM(); }],
          luck:['运道传承', '机缘 +6', () => bonus('luck', 6)], speed:['遁法传承', '移速 +12%，闪避 +5%', () => { bonus('spd', 0.12); bonus('dodge', 0.05); }] },
    start(){ this.opts = shuffle(Object.keys(this.all)).slice(0, 3); this.render(); },
    render(){
      const cards = this.opts.map(k => `<button class="card" data-act="mev" data-k="l:${k}"><span class="glyph">承</span><span class="t"><b>${this.all[k][0]}</b><em>传承</em><span class="d">${this.all[k][1]}</span></span></button>`).join('');
      mevPanel('前辈传承', `<p class="story">坐化的前辈身前摆着三枚玉简，每一枚都记载着一门道统。你的神识只够承受一道。</p><div class="cards">${cards}</div>`);
    },
    act(k){ if (k === 'leave') return mevDone('你向前辈遗骸行礼后离开。'); const L = this.all[k.slice(2)]; L[2](); sfx('evo'); mevDone(`你接受了${L[0]}。${L[1]}。`); } },
  thunder:{ title:'引雷淬体', start(){ this.n = 0; this.acc = 0; this.msg = ''; this.render(); },
    chance(){ return Math.max(0.15, 0.9 - 0.13 * this.n + P.st.luck * 0.01); },
    render(){
      mevPanel('引雷淬体', `<p class="story">雷云压顶。每引下一道天雷淬炼肉身，便多一分收获；但雷劫越来越凶，失手则前功尽弃。</p>
        <div class="thunder kai">${'雷'.repeat(this.acc) || '　'}</div><p class="sub">已淬炼 ${this.acc} 次，下一道成功率 ${pct(this.chance())}</p><p class="reveal">${this.msg}</p>
        <div class="actions">${btn('mev', '再引一道', 'pull', 'red')}${btn('mev', '收手', 'stop', 'ghost', this.acc === 0)}</div>`, this.acc === 0);
    },
    act(k){
      if (k === 'leave') return mevDone('你避开了雷云。');
      if (k === 'pull'){
        if (Math.random() < this.chance()){ this.n++; this.acc++; this.msg = '天雷入体，筋骨更坚！'; sfx('thunder'); return this.render(); }
        hpCost(P.st.maxHp * 0.3); sfx('fail'); return mevDone(`第 ${this.n + 1} 道天雷将你劈倒在地，之前的淬炼尽数散去。气血 -30%。`);
      }
      if (k === 'stop'){ P.attrPts += this.acc; if (this.acc >= 4) bonus('dmg', 0.06); return mevDone(`你收功起身。属性点 +${this.acc}${this.acc >= 4 ? '，雷意入体，伤害 +6%' : ''}。`); }
    } },
};
function openMev(node){
  let ids = Object.keys(MEVS).filter(k => !P.seenMev.includes(k));
  if (!ids.length){ P.seenMev = []; ids = Object.keys(MEVS); }
  const id = pick(ids); P.seenMev.push(id);
  MEV = Object.create(MEVS[id]); MEV.node = node.id; state = 'mev'; sfx('event');
  MEV.start();
}

/* ========== 标题 / 出山 / 轮回殿 / 结局 ========== */
let setupSel = { sect:META.lastSect, jie:META.lastJie || 0 };
function showTitle(){
  state = 'title'; STAGE = null; $('hud').hidden = true; $('boss').hidden = true;
  const cont = hasRun();
  showOverlay(`<div class="panel">
    <h1>御剑问仙<span class="seal">试玩</span></h1>
    <p class="sub">三章秘境，一条仙路</p>
    <p class="help">在路线图上选择历练、奇遇、坊市与洞府，每场战斗三到六分钟。收集兵器法衣、分配属性、搭配功法，击败三章妖王即可飞升。电脑用 WASD 或方向键移动，手机按住屏幕拖动。</p>
    <p class="pts">轮回点<b>${META.pts}</b></p>
    ${META.runs ? `<p class="help">已轮回 ${META.runs} 世${META.wins ? `，飞升 ${META.wins} 次` : ''}，最远走过 ${META.best} 个节点</p>` : ''}
    <div class="actions">${cont ? btn('continue', '继续修行', null, 'red') : ''}${btn('setup', cont ? '新的轮回' : '开始修行', null, cont ? 'ghost' : '')}${btn('meta', '轮回殿', null, 'ghost')}</div>
    ${toggles()}</div>`);
}
function showSetup(){
  state = 'setup';
  if (!META.sects[setupSel.sect]) setupSel.sect = 'jian';
  setupSel.jie = Math.min(setupSel.jie, META.maxJie);
  const sects = Object.keys(SECTS).map(k => { const s = SECTS[k], has = META.sects[k];
    return `<button class="pickc" data-act="ssect" data-k="${k}" aria-pressed="${setupSel.sect === k}" ${has ? '' : 'disabled'}><b>${s.name}</b><em>${s.path}，本命「${SK[s.start].name}」，兵器「${WT[s.weapon].name}」</em><span>${has ? s.perk : '在轮回殿解锁'}</span></button>`; }).join('');
  const jies = Array.from({ length:META.maxJie + 1 }, (_, i) => `<button class="toggle" data-act="sjie" data-k="${i}" aria-pressed="${setupSel.jie === i}">${i ? i + ' 劫' : '无劫'}</button>`).join('');
  showOverlay(`<div class="panel"><h2>出山</h2>
    <h3>宗门</h3><div class="picks">${sects}</div>
    <h3>劫数</h3><p class="help" style="text-align:left;margin:0 0 8px">每加一劫，妖物更强，轮回点 +25%。飞升一次可解锁下一劫。</p><div class="toggles" style="justify-content:flex-start;flex-wrap:wrap">${jies}</div>
    <div class="actions">${btn('begin', '入山修行', null, 'red')}${btn('title', '返回', null, 'ghost')}</div></div>`);
}
function showMeta(){
  state = 'meta';
  const rows = Object.keys(UPS).map(k => {
    const u = UPS[k], l = upLv(k), maxed = l >= u.max, cost = upCost(k);
    return `<div class="mrow"><div><b>${u.name}</b><span class="pips">${'●'.repeat(l)}${'○'.repeat(u.max - l)}</span></div>${btn('buy', maxed ? '已圆满' : '修习 ' + cost, k, 'sm', maxed || META.pts < cost)}
      <div class="mdesc">${(l ? `当前：${u.eff(l)}` : '尚未修习') + (maxed ? '' : `；下一重：${u.eff(l + 1)}`)}</div></div>`;
  }).join('');
  const sects = Object.keys(SECTS).filter(k => SECTS[k].cost).map(k => { const s = SECTS[k], has = META.sects[k];
    return `<div class="mrow"><div><b>${s.name}</b><span class="pips">${s.path}</span></div>${btn('usect', has ? '已拜入' : '拜入 ' + s.cost, k, 'sm', has || META.pts < s.cost)}
      <div class="mdesc">本命「${SK[s.start].name}」，兵器「${WT[s.weapon].name}」。${s.perk}</div></div>`; }).join('');
  showOverlay(`<div class="panel"><h2>轮回殿</h2><p class="pts">轮回点<b>${META.pts}</b></p>
    <h3>天赋</h3><div class="mlist">${rows}</div><h3>宗门</h3><div class="mlist">${sects}</div>
    <div class="actions">${btn('setup', '开始修行', null, 'red')}${btn('title', '返回', null, 'ghost')}</div></div>`);
}
function beginRun(){
  META.lastSect = setupSel.sect; META.lastJie = setupSel.jie; saveMeta();
  newRun(setupSel.sect, setupSel.jie); saveRun();
  state = 'chapter';
  const s = SECTS[P.sect];
  showOverlay(`<div class="panel"><p class="sub">${s.name}·${s.path}</p><h2>${CHAPTERS[0].title}　${CHAPTERS[0].name}</h2>
    <p class="story">你拜别师门，携一柄${P.eq.weapon.name}下山历练。竹海深处妖气渐浓，听说有大妖盘踞。</p>
    <p class="help">本命「${SK[s.start].name}」。${s.perk}</p><div class="actions">${btn('map', '启程', null, 'red')}</div></div>`);
}
function pause(){
  if (state !== 'play') return;
  state = 'pause'; joy = null;
  showOverlay(`<div class="panel"><h2>闭关调息</h2><p class="sub">${realmName(P.lvl)}　${CHAPTERS[STAGE.ch].name}·${OBJ_NAME[STAGE.obj]}</p>
    <div class="actions">${btn('resume', '继续', null, 'red')}${btn('pskills', '功法与属性', null, 'ghost')}${btn('quit', '放弃此世', null, 'ghost')}</div>${toggles()}</div>`);
}
function gameOver(win){
  if (!P || !RUN) return;
  state = win ? 'win' : 'over'; joy = null; STAGE = null;
  const earned = Math.round((RUN.ch * 30 + RUN.nodes * 4 + P.kills / 80 + P.bosses * 12 + (win ? 60 : 0)) * (1 + 0.25 * RUN.jie));
  META.pts += earned; META.runs++; META.best = Math.max(META.best || 0, RUN.nodes);
  if (win){ META.wins++; if (RUN.jie >= META.maxJie && META.maxJie < 5) META.maxJie++; }
  saveMeta(); clearRun();
  $('hud').hidden = true; $('boss').hidden = true; sfx(win ? 'win' : 'lose');
  showOverlay(`<div class="panel"><h2>${win ? '渡劫飞升' : '身死道消'}</h2>
    <p class="sub">${win ? `鬼王伏诛，三界清平。你于${realmName(P.lvl)}之境破碎虚空。` : `陨落于${CHAPTERS[RUN.ch].name}，道途未竟。`}</p>
    <div class="stats"><div>境界<b>${realmName(P.lvl)}</b></div><div>节点<b>${RUN.nodes}</b></div><div>斩妖<b>${P.kills}</b></div><div>妖王<b>${P.bosses}</b></div></div>
    <p class="pts">获得轮回点<b>+${earned}</b></p>${win && META.maxJie > RUN.jie ? `<p class="help">已解锁 ${META.maxJie} 劫难度。</p>` : ''}
    <div class="actions">${btn('setup', '再入轮回', null, 'red')}${btn('meta', '轮回殿', null, 'ghost')}${btn('title', '回到标题', null, 'ghost')}</div></div>`);
}

/* ========== 事件分发 ========== */
const backToMap = () => showMap();
overlay.addEventListener('click', e => {
  audioInit();
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, k = b.dataset.k;
  if (a !== 'mev' && a !== 'lv') sfx('click');
  switch (a){
    case 'lv': return choose(+k);
    case 'reroll': if (P.rerolls > 0){ P.rerolls--; curOpts = rollOptions(); renderLevelUp(); } return;
    case 'evopt': return chooseEvent(+k);
    case 'evdone': return eventDone();
    case 'bj': return doBingjie(k);
    case 'die': state = 'play'; return gameOver(false);
    case 'continue': if (loadRun()) showMap(); else showTitle(); return;
    case 'setup': return showSetup();
    case 'ssect': setupSel.sect = k; return showSetup();
    case 'sjie': setupSel.jie = +k; return showSetup();
    case 'begin': return beginRun();
    case 'meta': return showMeta();
    case 'title': return showTitle();
    case 'map': return showMap();
    case 'node': return enterNode(k);
    case 'leave': saveRun(); return showTitle();
    case 'bag': bagSel = null; return showBag(state === 'shop' ? () => renderShop() : backToMap);
    case 'selEq': case 'selBag': case 'equip': case 'unequip': case 'sell': case 'forge': return bagAct(a, k);
    case 'bagback': { const f = bagBack; bagBack = null; bagForge = false; return f ? f() : showMap(); }
    case 'attr': return showAttr(backToMap);
    case 'skills': return showSkills(backToMap);
    case 'addattr': if (P.attrPts > 0){ P.attrPts--; P.attr[k] = (P.attr[k] || 0) + 1; recalc(); } return showAttr();
    case 'attrback': { const f = attrBack; attrBack = null; return f ? f() : showMap(); }
    case 'pskills': return showSkills(() => { state = 'play'; pause(); state = 'pause'; });
    case 'resume': overlay.hidden = true; state = 'play'; return;
    case 'quit': return gameOver(false);
    case 'rwpick': return rwPick(+k);
    case 'tonode': return completeNode(STAGE.node);
    case 'buy': if (state === 'shop') return shopBuy(+k);
      { const c = upCost(k); if (META.pts >= c && upLv(k) < UPS[k].max){ META.pts -= c; META.up[k] = upLv(k) + 1; saveMeta(); sfx('chest'); showMeta(); } } return;
    case 'usect': { const c = SECTS[k].cost; if (META.pts >= c && !META.sects[k]){ META.pts -= c; META.sects[k] = true; saveMeta(); sfx('evo'); showMeta(); } } return;
    case 'reroll-shop': if (P.stones >= SHOP.reroll){ P.stones -= SHOP.reroll; SHOP.reroll += 10; SHOP.goods = shopGoods(); renderShop(); } return;
    case 'leave-node': return completeNode(SHOP.node);
    case 'rest-heal': heal(P.st.maxHp * 0.4); return restDone(`你盘膝调息，伤势好了大半。气血 ${Math.ceil(P.hp)}/${P.st.maxHp}。`);
    case 'rest-medit': P.attrPts += 2; return restDone('闭关数日，你对大道又有了新的领悟。属性点 +2。');
    case 'rest-forge': bagSel = null; return showBag(t => restDone(t || '你放下了炉锤。'), true);
    case 'tonode-rest': return completeNode(REST.node);
    case 'trea': { const it = TREA.items[+k]; banner(RAR[it.rar] + '·' + it.name); addToBag(it); sfx('equip'); return completeNode(TREA.node); }
    case 'mev': if (MEV) MEV.act(k, b); return;
    case 'mevnext': return completeNode(k);
    case 'tsfx': case 'tbgm': { const key = a === 'tsfx' ? 'sfx' : 'bgm'; META[key] = !META[key]; saveMeta(); b.setAttribute('aria-pressed', META[key]); } return;
  }
});
overlay.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')){ e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles:true })); } });
$('pauseBtn').addEventListener('click', pause);
$('muteBtn').addEventListener('click', () => { audioInit(); META.muted = !META.muted; saveMeta(); applyMute(); });
function onKey(e){
  if (e.repeat) return;
  const digit = /^Digit[1-9]$/.test(e.code) ? +e.code.slice(5) - 1 : -1;
  if (state === 'levelup' && digit >= 0 && digit < 3){ choose(digit); e.preventDefault(); }
  else if (state === 'levelup' && e.code === 'KeyR' && P.rerolls > 0){ P.rerolls--; curOpts = rollOptions(); renderLevelUp(); }
  else if (state === 'event' && curEvent && digit >= 0) chooseEvent(digit);
  else if (state === 'mev' && MEV && MEV.phase === 'brew' && (e.code === 'Space' || e.code === 'Enter')){ e.preventDefault(); MEV.act('stop'); }
  else if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'play') pause();
  else if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'pause'){ overlay.hidden = true; state = 'play'; }
  if (state === 'play' && e.code.startsWith('Arrow')) e.preventDefault();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
applyMute(); initWeather();

let last = performance.now();
function frame(now){
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state === 'play'){ update(dt); bgmTick(); }
  else { if (!STAGE || MENU_STATES.includes(state)) updWeather(dt); if (MEV && MEV.tick) MEV.tick(dt); }
  draw();
  requestAnimationFrame(frame);
}
/* 山海纪: stable save envelope v1. Keep this key across future releases. */

/* ================================================================
   第一阶段：主修 × 副业 × 本命兵器（PHASE1）
   新增内容集中在此段与文件末尾的 PHASE1-ART 段，便于比对和维护。
   ================================================================ */
const PHASE1_VERSION = '1.1.0';

/* —— 新兵器类型（召唤、傀儡、毒、符箓的本命兵器） —— */
Object.assign(WT, {
  di:   { name:'笛', icon:'笛', dmg:8,  cd:1.1, names:['竹笛','兽骨笛','驭灵笛','百兽笛','万灵笛','御天笛'], desc:'笛音伤敌，并号令召唤物立刻出击；召唤物伤害随兵器提升' },
  si:   { name:'丝', icon:'丝', dmg:11, cd:0.8, names:['棉线','牵机丝','金蚕丝','玄铁丝','天蚕丝','如意傀儡丝'], desc:'丝线抽打附近妖物；召唤物伤害随兵器提升' },
  zhen: { name:'针', icon:'针', dmg:6,  cd:0.6, names:['银针','淬毒针','蝎尾针','碧磷针','七步针','万毒针'], desc:'连发毒针，命中叠加毒素' },
  bi:   { name:'笔', icon:'笔', dmg:13, cd:0.9, names:['狼毫笔','朱砂笔','画符笔','判官笔','紫毫笔','太乙符笔'], desc:'凌空画符，符箓命中后小范围爆开' },
});
const NEW_WT = ['di','si','zhen','bi'];

/* —— 主修 —— */
const CLASSES = {
  jian:   { name:'剑修', icon:'剑', weapon:'jian',  start:'sword',    desc:'御剑杀敌，攻守兼备', st:{ crit:0.03 },
            pool:['sword','spear','bow','wind','thunder','aura'], matchSt:{}, matchDesc:'伤害 +25%，剑气必定离手' },
  fa:     { name:'法修', icon:'法', weapon:'shan',  start:'ice',      desc:'五行术法，范围压制', st:{ gdmg:0.1 },
            pool:['ice','wind','meteor','thunder','wood','aura'], matchSt:{ cd:0.08 }, matchDesc:'伤害 +25%，冷却 -8%' },
  ti:     { name:'体修', icon:'体', weapon:'chui',  start:'fist',     desc:'肉身成圣，近身硬抗', st:{ hp:30 },
            pool:['fist','staff','aura','spear','wood'], matchSt:{ armor:0.08 }, matchDesc:'伤害 +25%，减伤 +8%' },
  hun:    { name:'魂修', icon:'魂', weapon:'ling',  start:'banner',   desc:'驱使阴魂，吞噬生机', st:{ lifesteal:0.01 },
            pool:['banner','drain','seal','ice','thunder'], matchSt:{ lifesteal:0.015 }, matchDesc:'伤害 +25%，吸血 +1.5%' },
  yue:    { name:'乐修', icon:'乐', weapon:'qin',   start:'sonic',    desc:'以音入道，控场减速', st:{ area:0.1, dmg:0.12 },
            pool:['sonic','aura','ice','wind','wood'], matchSt:{ area:0.12 }, matchDesc:'伤害 +25%，范围 +12%' },
  array:  { name:'阵修', icon:'阵', weapon:'qiang', start:'zhenpan',  desc:'布阵困敌，以地利取胜', st:{ luck:2, dmg:0.1 },
            pool:['zhenpan','seal','thunder','ice','aura','meteor'], matchSt:{ crit:0.06 }, matchDesc:'伤害 +25%，暴击 +6%' },
  fu:     { name:'符箓师', icon:'符', weapon:'bi',  start:'fire',     desc:'画符镇妖，攻防一体', st:{ cd:0.05, gdmg:0.08 },
            pool:['fire','zhenyao','hushen','thunder','seal','ice'], matchSt:{ gdmg:0.1 }, matchDesc:'伤害 +25%，功法伤害 +10%' },
  yushou: { name:'驭兽师', icon:'兽', weapon:'di',  start:'wolfpack', desc:'纯召唤：所有技能都是灵兽，兵器属性转为灵兽伤害', st:{ pet:0.3 },
            pool:['beast','wolfpack','crows','stoneling','bees','turtle','roc'], passives:['beastsoul','legion','pact','swift'], matchSt:{ pet:0.25 }, matchDesc:'灵兽伤害 +25%' },
  kuilei: { name:'傀儡师', icon:'傀', weapon:'si',  start:'muku',     desc:'纯召唤：操控各式傀儡，兵器属性转为傀儡伤害', st:{ pet:0.2, armor:0.05 },
            pool:['muku','tieku','nuku','huoku','zhizhu'], passives:['mech','legion','pact','swift'], matchSt:{ pet:0.25 }, matchDesc:'傀儡伤害 +25%' },
  du:     { name:'毒师', icon:'毒', weapon:'zhen', start:'dart',      desc:'叠毒传染，越打越强', st:{ gdmg:0.05 },
            pool:['dart','miasma','gu','rot','drain'], passives:['toxin','contagion','pact'], matchSt:{}, matchDesc:'伤害 +25%，毒素伤害 +25%' },
};
const CLASS_ONLY_PASSIVES = new Set(['beastsoul','mech','legion','pact','swift','toxin','contagion']);
const SECT_DEFAULT_CLS = { jian:'jian', fu:'fu', jingang:'ti', youming:'hun', baihua:'fa', tianyin:'yue', wanyao:'yushou', xuesha:'hun', tianji:'array' };

/* —— 副业 —— */
const PROFS = {
  alchemist: { name:'炼丹师', icon:'丹', desc:'洞府可开炉炼丹（永久属性）；坊市丹药七折；治疗效果 +15%', st:{ heal:0.15 } },
  smith:     { name:'炼器师', icon:'锻', desc:'洞府炼器一次 +2 重，上限提高到 +7；分解装备灵石 +50%', st:{} },
  enchanter: { name:'附魔师', icon:'附', desc:'洞府可为装备追加一条词条；装备掉落品质更高', st:{} },
  doctor:    { name:'医师',   icon:'医', desc:'治疗效果 +40%；每关结束额外回复 25% 气血；洞府调息效果大增', st:{ heal:0.4 } },
  miner:     { name:'矿工',   icon:'矿', desc:'战斗中出现灵矿，触碰即可开采；关卡结算灵石 +50%', st:{} },
  farmer:    { name:'灵农',   icon:'农', desc:'每走过一个节点灵田生长一次，在洞府收获（回血并永久增加气血）；机缘 +3', st:{ luck:3 } },
};
const CLS = () => (P && CLASSES[P.cls]) || null;
const isMatch = () => { const c = CLS(), w = P && P.eq && P.eq.weapon; return !!(c && w && w.type === c.weapon); };
const lv = k => (P && (P.sk[k] || P.sk[P.cls+'_'+k])) || 0;

/* —— 新技能：召唤类 —— */
function defSummon(id, o){
  def(id, Object.assign({ cat:'w', max:6, summon:true, upd(){},
    desc(l){ const s = this.stat(l); return l === 1 ? o.first : `${o.unit} ${s.n} ${o.cnt || '只'}，伤害 ${Math.round(s.dmg)}${o.more ? o.more(s) : ''}`; } }, o));
}
// 驭兽师
defSummon('wolfpack', { name:'青狼群', icon:'狼', kind:'wolf', beh:'melee', unit:'青狼', first:'召唤青狼随行，自动撕咬附近妖物',
  evo:{ name:'啸月天狼', pair:'beastsoul', desc:'狼群增至 5 只，撕咬伤害大增' },
  stat:(l, ev) => ev ? { n:5, dmg:34, cd:0.55, spd:250 } : { n:1 + Math.ceil(l / 2), dmg:9 + 4 * l, cd:0.7, spd:220 } });
defSummon('crows', { name:'火鸦群', icon:'鸦', kind:'crow', beh:'ranged', unit:'火鸦', first:'召唤火鸦在空中盘旋，远程喷吐火球',
  evo:{ name:'金乌', pair:'swift', desc:'火鸦化作金乌，火球爆炸范围更大' },
  stat:(l, ev) => ev ? { n:5, dmg:28, cd:0.8, boom:48 } : { n:1 + Math.floor(l / 2), dmg:8 + 4 * l, cd:1.1, boom:30 } });
defSummon('stoneling', { name:'石灵', icon:'岩', kind:'stone', beh:'guard', unit:'石灵', first:'石灵守在身旁，定时震地击晕妖物，并为你分担伤害',
  evo:{ name:'山岳巨灵', pair:'armor', desc:'两尊巨灵守护，震地范围和眩晕大增' },
  stat:(l, ev) => ev ? { n:2, dmg:50, cd:1.6, r:110, stun:1 } : { n:1, dmg:14 + 7 * l, cd:2.4 - 0.1 * l, r:70 + 6 * l, stun:0.6 }, more:s => `，震地范围 ${Math.round(s.r)}` });
defSummon('bees', { name:'灵蜂群', icon:'蜂', kind:'bee', beh:'swarm', unit:'灵蜂', first:'放出一群灵蜂，数量多、速度快',
  evo:{ name:'万蜂朝王', pair:'legion', desc:'蜂群增至 12 只，蛰刺更痛' },
  stat:(l, ev) => ev ? { n:12, dmg:9, cd:0.35, spd:320 } : { n:2 + l, dmg:3 + 1.5 * l, cd:0.45, spd:290 } });
defSummon('turtle', { name:'玄龟', icon:'龟', kind:'turtle', beh:'shield', unit:'玄龟', first:'玄龟随行，定时为你凝聚护盾',
  evo:{ name:'玄武', pair:'body', desc:'护盾更厚，护盾挡伤时震伤周围妖物' },
  stat:(l, ev) => ev ? { n:1, shield:0.3, cd:6, dmg:30 } : { n:1, shield:0.08 + 0.025 * l, cd:9 - 0.4 * l, dmg:6 + 3 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? this.first : `每 ${s.cd.toFixed(1)} 秒获得 ${Math.round(s.shield * 100)}% 气血的护盾`; } });
defSummon('roc', { name:'鹏鸟', icon:'鹏', kind:'roc', beh:'dive', unit:'鹏鸟', first:'鹏鸟高空盘旋，定时俯冲轰击妖群',
  evo:{ name:'九天鲲鹏', pair:'heart', desc:'两只鲲鹏轮番俯冲，威力惊人' },
  stat:(l, ev) => ev ? { n:2, dmg:110, cd:2.2, r:90 } : { n:1, dmg:30 + 14 * l, cd:3.6 - 0.2 * l, r:55 + 5 * l } });
// 傀儡师
defSummon('muku', { name:'木傀', icon:'偶', kind:'wood', beh:'melee', unit:'木傀', cnt:'具', first:'操控木傀冲锋陷阵',
  evo:{ name:'千机木偶', pair:'mech', desc:'木傀增至 4 具，出手更快更狠' },
  stat:(l, ev) => ev ? { n:4, dmg:40, cd:0.6, spd:200 } : { n:1 + Math.floor(l / 2), dmg:12 + 5 * l, cd:0.8, spd:170 } });
defSummon('tieku', { name:'铁傀', icon:'铁', kind:'iron', beh:'guard', unit:'铁傀', cnt:'具', first:'铁傀守在身旁，挥拳横扫并为你挡伤',
  evo:{ name:'镇岳铁卫', pair:'armor', desc:'两具铁卫守护，横扫范围大增' },
  stat:(l, ev) => ev ? { n:2, dmg:70, cd:1.4, r:100, stun:0.5 } : { n:1, dmg:20 + 9 * l, cd:2 - 0.08 * l, r:65 + 6 * l, stun:0.3 }, more:s => `，横扫范围 ${Math.round(s.r)}` });
defSummon('nuku', { name:'弩傀', icon:'弩', kind:'turret', beh:'turret', unit:'弩傀', cnt:'座', first:'架起弩傀自动连射；离得太远会自动转移阵地',
  evo:{ name:'连弩机关城', pair:'focus', desc:'三座连弩，箭矢穿透三只妖物' },
  stat:(l, ev) => ev ? { n:3, dmg:26, cd:0.4, pierce:3 } : { n:1 + Math.floor(l / 3), dmg:9 + 4 * l, cd:0.75, pierce:1 } });
defSummon('huoku', { name:'火傀', icon:'爆', kind:'bomb', beh:'bomb', unit:'火傀', cnt:'具', first:'火傀冲入妖群自爆，片刻后重新组装',
  evo:{ name:'霹雳火傀', pair:'heart', desc:'爆炸范围与威力大增' },
  stat:(l, ev) => ev ? { n:3, dmg:150, cd:3, r:100 } : { n:1 + Math.floor(l / 3), dmg:40 + 18 * l, cd:5 - 0.3 * l, r:60 + 6 * l } });
defSummon('zhizhu', { name:'机关蛛', icon:'蛛', kind:'spider', beh:'swarm', unit:'机关蛛', first:'放出成群机关蛛，叮咬减速妖物',
  evo:{ name:'万蛛巢', pair:'legion', desc:'蛛群增至 8 只，叮咬更狠' },
  stat:(l, ev) => ev ? { n:8, dmg:16, cd:0.4, spd:300, slow:1.5 } : { n:2 + Math.floor(l / 2), dmg:5 + 2.5 * l, cd:0.5, spd:270, slow:1 } });
// 毒师
defSummon('gu', { name:'蛊虫', icon:'蛊', kind:'gu', beh:'melee', unit:'蛊虫', cnt:'条', first:'放出蛊虫钻咬妖物，叠加毒素',
  evo:{ name:'金蚕蛊王', pair:'pact', desc:'蛊群增至 6 条，毒性猛烈' },
  stat:(l, ev) => ev ? { n:6, dmg:8, cd:0.6, spd:230, psn:20 } : { n:2 + Math.floor(l / 2), dmg:3 + 1.5 * l, cd:0.8, spd:200, psn:4 + 2.5 * l } });

/* —— 新技能：毒、符、阵 —— */
def('dart', { cat:'g', name:'毒镖', icon:'镖', max:6,
  evo:{ name:'七步断魂', pair:'focus', desc:'一次掷出七枚毒镖，剧毒难解' },
  stat:(l, ev) => ev ? { n:7, dmg:20, cd:0.8, psn:16 } : { n:2 + Math.floor(l / 2), dmg:6 + 3 * l, cd:1.3 - 0.06 * l, psn:3 + 2 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '扇形掷出毒镖，命中叠加毒素' : `每次 ${s.n} 枚，伤害 ${s.dmg}，毒素 ${s.psn}/秒`; },
  upd(dt, s){
    if ((P.t.dart = (P.t.dart || 0) - dt) > 0) return;
    const t = nearest(P.x, P.y, 420); if (!t){ P.t.dart = 0.15; return; }
    P.t.dart = s.cd * P.st.cdMul; const a = Math.atan2(t.y - P.y, t.x - P.x);
    for (let i = 0; i < s.n; i++){ const ang = a + (i - (s.n - 1) / 2) * 0.16; projs.push(mkProj({ k:'arrow', x:P.x, y:P.y, vx:Math.cos(ang) * 520, vy:Math.sin(ang) * 520, life:0.9, dmg:s.dmg, pierce:1, r:5, kb:30, eff:{ poison:s.psn } })); }
    sfx('arrow');
  } });
def('miasma', { cat:'g', name:'毒瘴', icon:'瘴', max:6,
  evo:{ name:'万毒瘴', pair:'toxin', desc:'毒瘴遍地，范围与毒性大增' },
  stat:(l, ev) => ev ? { n:3, r:110, psn:28, cd:3, dur:6 } : { n:1 + Math.floor(l / 3), r:60 + 8 * l, psn:5 + 3 * l, cd:4.2 - 0.25 * l, dur:4 },
  desc(l){ const s = this.stat(l); return l === 1 ? '在妖群中放出毒瘴，持续叠毒' : `毒瘴 ${s.n} 团，范围 ${s.r}，毒素 ${s.psn}/秒`; },
  upd(dt, s){
    if ((P.t.miasma = (P.t.miasma || 0) - dt) > 0) return;
    const vis = visible(); if (!vis.length){ P.t.miasma = 0.3; return; }
    P.t.miasma = s.cd * P.st.cdMul; STAGE.pz = STAGE.pz || [];
    for (let i = 0; i < s.n; i++){ const e = pick(vis); STAGE.pz.push({ x:e.x, y:e.y, r:s.r * P.st.area, t:0, dur:s.dur, psn:s.psn, tick:0 }); }
    sfx('wind');
  } });
def('rot', { cat:'g', name:'腐骨散', icon:'腐', max:6,
  evo:{ name:'尸骨无存', pair:'contagion', desc:'毒素随尸体传染给四只妖物，范围更大' },
  stat:(l, ev) => ev ? { r:150, psn:18, spread:4 } : { r:70 + 10 * l, psn:3 + 2 * l, spread:1 + Math.floor(l / 2) },
  desc(l){ const s = this.stat(l); return l === 1 ? '周身散布腐骨毒粉，中毒的妖物死后会把毒传染出去' : `范围 ${s.r}，毒素 ${s.psn}/秒，传染 ${s.spread} 只`; },
  upd(dt, s){
    if ((P.t.rot = (P.t.rot || 0) - dt) > 0) return;
    P.t.rot = 0.8; const r = s.r * P.st.area;
    for (const e of enemies) if (!e.dead && d2(e, P) < (r + e.r) ** 2) applyPoison(e, s.psn, 2.5);
  } });
def('zhenyao', { cat:'g', name:'镇妖符', icon:'镇', max:6,
  evo:{ name:'天罡镇妖', pair:'mind', desc:'一次掷出六道镇妖符，定身更久' },
  stat:(l, ev) => ev ? { n:6, dmg:60, cd:2.2, stun:2 } : { n:1 + Math.floor(l / 2), dmg:20 + 9 * l, cd:3.2 - 0.15 * l, stun:1 + 0.1 * l },
  desc(l){ const s = this.stat(l); return l === 1 ? '掷出镇妖符，命中的妖物被定身' : `每次 ${s.n} 道，伤害 ${s.dmg}，定身 ${s.stun.toFixed(1)} 秒`; },
  upd(dt, s){
    if ((P.t.zhenyao = (P.t.zhenyao || 0) - dt) > 0) return;
    const vis = visible().sort((a, b) => (b.elite || b.boss) - (a.elite || a.boss)); if (!vis.length){ P.t.zhenyao = 0.3; return; }
    P.t.zhenyao = s.cd * P.st.cdMul;
    for (let i = 0; i < s.n; i++){ const e = vis[i % vis.length], a = Math.atan2(e.y - P.y, e.x - P.x);
      projs.push(mkProj({ k:'fire', x:P.x, y:P.y, vx:Math.cos(a) * 420, vy:Math.sin(a) * 420, life:1.2, dmg:s.dmg, pierce:1, r:8, eff:{ stun:s.stun } })); }
    sfx('fire');
  } });
def('hushen', { cat:'g', name:'护身符', icon:'护', max:6,
  evo:{ name:'金甲护身', pair:'body', desc:'护盾更厚，护盾挡伤时震伤周围妖物' },
  stat:(l, ev) => ev ? { sh:0.35, cd:7, refl:40 } : { sh:0.1 + 0.03 * l, cd:10 - 0.5 * l, refl:0 },
  desc(l){ const s = this.stat(l); return `每 ${s.cd.toFixed(1)} 秒获得 ${Math.round(s.sh * 100)}% 气血的护盾`; },
  upd(dt, s){
    if ((P.t.hushen = (P.t.hushen || 0) - dt) > 0) return;
    P.t.hushen = s.cd * P.st.cdMul; addShield(P.st.maxHp * s.sh, s.refl); sfx('bell');
  } });
def('zhenpan', { cat:'g', name:'阵盘', icon:'阵', max:6,
  evo:{ name:'诛仙阵', pair:'shen', desc:'阵势大开，定时震晕阵中所有妖物' },
  stat:(l, ev) => ev ? { r:200, dmg:30, cd:6, dur:7, stun:true } : { r:100 + 10 * l, dmg:6 + 4 * l, cd:8 - 0.4 * l, dur:5 },
  desc(l){ const s = this.stat(l); return l === 1 ? '在脚下布下阵盘，阵中妖物减速并持续受伤' : `阵盘范围 ${s.r}，每跳伤害 ${s.dmg}，持续 ${s.dur} 秒`; },
  upd(dt, s){
    if ((P.t.zhenpan = (P.t.zhenpan || 0) - dt) > 0) return;
    if (!nearest(P.x, P.y, 260)){ P.t.zhenpan = 0.3; return; }
    P.t.zhenpan = s.cd * P.st.cdMul; STAGE.fz = STAGE.fz || [];
    STAGE.fz.push({ x:P.x, y:P.y, r:s.r * P.st.area, t:0, dur:s.dur, dmg:s.dmg, tick:0, stunT:0, stun:!!s.stun }); sfx('slam');
  } });

/* —— 新心法 —— */
const NEW_PASSIVES = {
  beastsoul: ['兽魂', '魄', { pet:0.2 }, null],
  mech:      ['机巧', '机', { pet:0.2 }, null],
  legion:    ['统御', '统', {}, '召唤物数量 +1（修至第 2、4 重时各 +1）'],
  pact:      ['血契', '契', {}, '召唤物与毒素造成伤害的 2% 转化为气血'],
  swift:     ['灵契', '速', {}, '召唤物攻击速度 +8%'],
  toxin:     ['毒经', '毒', {}, '毒素伤害 +15%'],
  contagion: ['蚀骨', '蚀', {}, '毒素持续 +20%，传染范围 +15%'],
};
for (const k in NEW_PASSIVES){ const [name, icon, st, text] = NEW_PASSIVES[k]; def(k, { cat:'p', name, icon, max:5, st, desc:() => text || Object.keys(st).map(x => statText(x, st[x])).join('，') }); }
for (const k of Object.keys(SK)) if (SK[k].cat !== 'p' && !ACTIVE.includes(k)) ACTIVE.push(k);

/* —— 职业限制：升级、奇遇、坊市秘籍都只出本职业的技能 —— */
const _canTake0 = canTake;
canTake = function(k){
  const c = CLS(), s = SK[k];
  if (c && s && !P.sk[k]){
    if (s.cat !== 'p' && !c.pool.includes(k)) return false;
    if (s.cat === 'p' && CLASS_ONLY_PASSIVES.has(k) && !(c.passives || []).includes(k)) return false;
  }
  return _canTake0(k);
};

/* —— 属性：主修基础、本命兵器加成、副业 —— */
function phase1Stats(){
  const o = {}, add = s => { for (const k in s) o[k] = (o[k] || 0) + s[k]; };
  const c = CLS(); if (c){ add(c.st); if (isMatch()) add(c.matchSt); }
  const p = P && PROFS[P.prof]; if (p) add(p.st);
  return o;
}
const _recalc1 = recalc;
recalc = function(){
  if (!P) return _recalc1();
  const extra = phase1Stats(), orig = P.bonus, merged = Object.assign({}, orig);
  for (const k in extra) merged[k] = (merged[k] || 0) + extra[k];
  P.bonus = merged;
  try { _recalc1(); } finally { P.bonus = orig; }
};

/* —— 开局：按主修给本命技能和本命兵器 —— */
const _newRun1 = newRun;
newRun = function(sectK, jie){
  _newRun1(sectK, jie);
  const ck = CLASSES[setupSel.cls] ? setupSel.cls : SECT_DEFAULT_CLS[sectK] || 'jian', c = CLASSES[ck];
  P.cls = ck; P.prof = PROFS[setupSel.prof] ? setupSel.prof : 'alchemist';
  P.sk = {}; P.sk[c.start] = 1;
  P.eq.weapon = genItem('weapon', 0, 0, c.weapon);
  P.farm = 0; P.shield = 0;
  recalc(); P.hp = P.st.maxHp;
};
const _beginRun1 = beginRun;
beginRun = function(){
  META.lastCls = setupSel.cls; META.lastProf = setupSel.prof;
  _beginRun1();
  const s = SECTS[P.sect], c = CLS(), p = PROFS[P.prof];
  showOverlay(`<div class="panel"><p class="sub">${s.name} · ${c.name} · ${p.name}</p><h2>${CHAPTERS[0].title}　${CHAPTERS[0].name}</h2>
    <p class="story">你拜别师门，携一柄${P.eq.weapon.name}下山历练。竹海深处妖气渐浓，听说有大妖盘踞。</p>
    <p class="help">主修「${c.name}」：${c.desc}。本命技能「${SK[c.start].name}」，本命兵器「${WT[c.weapon].name}」（${c.matchDesc}）。<br>副业「${p.name}」：${p.desc}。<br>宗门「${s.name}」：${s.perk}。</p>
    <div class="actions">${btn('map', '启程', null, 'red')}</div></div>`);
};

/* —— 出山界面：宗门 × 主修 × 副业 × 劫数 —— */
showSetup = function(){
  state = 'setup';
  if (!META.sects[setupSel.sect]) setupSel.sect = 'jian';
  setupSel.jie = Math.min(setupSel.jie || 0, META.maxJie);
  if (!CLASSES[setupSel.cls]) setupSel.cls = CLASSES[META.lastCls] ? META.lastCls : SECT_DEFAULT_CLS[setupSel.sect] || 'jian';
  if (!PROFS[setupSel.prof]) setupSel.prof = PROFS[META.lastProf] ? META.lastProf : 'alchemist';
  const sects = Object.keys(SECTS).map(k => { const s = SECTS[k], has = META.sects[k];
    return `<button class="pickc" data-act="ssect" data-k="${k}" aria-pressed="${setupSel.sect === k}" ${has ? '' : 'disabled'}><b>${s.name}</b><span>${has ? s.perk : '在轮回殿解锁'}</span></button>`; }).join('');
  const classes = Object.keys(CLASSES).map(k => { const c = CLASSES[k];
    return `<button class="pickc" data-act="scls" data-k="${k}" aria-pressed="${setupSel.cls === k}"><b>${c.name}</b><em>本命「${SK[c.start].name}」，本命兵器「${WT[c.weapon].name}」</em><span>${c.desc}</span></button>`; }).join('');
  const profs = Object.keys(PROFS).map(k => { const p = PROFS[k];
    return `<button class="pickc" data-act="sprof" data-k="${k}" aria-pressed="${setupSel.prof === k}"><b>${p.name}</b><span>${p.desc}</span></button>`; }).join('');
  const jies = Array.from({ length:META.maxJie + 1 }, (_, i) => `<button class="toggle" data-act="sjie" data-k="${i}" aria-pressed="${setupSel.jie === i}">${i ? i + ' 劫' : '无劫'}</button>`).join('');
  showOverlay(`<div class="panel"><h2>出山</h2>
    <h3>主修 · 决定怎么打</h3><p class="help" style="text-align:left;margin:0 0 8px">升级时只会出现本主修的功法与法宝。装备本命兵器有额外加成，其他兵器也能用。</p><div class="picks">${classes}</div>
    <h3>副业 · 决定怎么发展</h3><div class="picks">${profs}</div>
    <h3>宗门 · 门派加成</h3><div class="picks">${sects}</div>
    <h3>劫数</h3><div class="toggles" style="justify-content:flex-start;flex-wrap:wrap">${jies}</div>
    <div class="actions">${btn('begin', '入山修行', null, 'red')}${btn('title', '返回', null, 'ghost')}</div></div>`);
};

/* —— 本命兵器与新兵器的普攻 —— */
const _updW1 = updWeapon;
updWeapon = function(dt){
  const it = P.eq.weapon; if (!it) return;
  const match = isMatch();
  if (NEW_WT.includes(it.type)) return updWeaponX(dt, it, match);
  const o = it.wd, r0 = it.rar;
  if (match){ it.wd = o; if (P.cls === 'jian') it.rar = Math.max(2, r0); }
  try { _updW1(dt); } finally { it.wd = o; it.rar = r0; }
};
const FXX = [];
function updWeaponX(dt, it, match){
  P.t.weapon = (P.t.weapon || 0) - dt; if (P.t.weapon > 0) return;
  const t = it.type, dmg = weaponDmg(it), A = P.st.area;
  const tg = nearest(P.x, P.y, { di:240, si:170, zhen:420, bi:420 }[t] * A);
  if (!tg){ P.t.weapon = 0.08; return; }
  P.t.weapon = it.cd * P.st.cdMul;
  const a = Math.atan2(tg.y - P.y, tg.x - P.x); P.atkA = a; P.atkT = 0.2;
  if (t === 'di'){ waves.push({ x:P.x, y:P.y, rad:12, max:110 * A, spd:260, dmg:dmg * 0.6, hits:new Set(), slow:0 }); for (const s of SUMS) s.cd = Math.min(s.cd, 0); sfx('bell'); }
  if (t === 'si'){
    const ts = enemies.filter(e => !e.dead && d2(e, P) < (170 * A) ** 2).sort((p, q) => d2(p, P) - d2(q, P)).slice(0, 2 + (it.rar >= 3 ? 1 : 0));
    for (const e of ts){ hit(e, dmg, P.x, P.y, 90, 'w'); FXX.push({ k:'thread', x:P.x, y:P.y, x2:e.x, y2:e.y, t:0, dur:0.2 }); } sfx('swing');
  }
  if (t === 'zhen'){ const n = 3 + (it.rar >= 3 ? 2 : 0);
    for (let i = 0; i < n; i++){ const ang = a + (i - (n - 1) / 2) * 0.12; projs.push(mkProj({ k:'arrow', x:P.x, y:P.y, vx:Math.cos(ang) * 620, vy:Math.sin(ang) * 620, life:0.8, dmg, pierce:1, r:4, cat:'w', kb:20, eff:{ poison:dmg * 0.6 } })); }
    sfx('arrow'); }
  if (t === 'bi'){ projs.push(mkProj({ k:'fire', x:P.x, y:P.y, vx:Math.cos(a) * 380, vy:Math.sin(a) * 380, life:1.2, dmg, boom:42 * A, r:7, cat:'w' })); sfx('fire'); }
}
const _drawHeld1 = drawHeld;
drawHeld = function(type, x, y, a, big){
  if (!NEW_WT.includes(type)) return _drawHeld1(type, x, y, a, big);
  const c = ctx; c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; if (big) c.scale(1.2, 1.2);
  if (type === 'di'){ c.strokeStyle = C.bone; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 0); c.lineTo(18, 0); c.stroke(); c.fillStyle = C.ink; for (let i = 0; i < 4; i++) c.fillRect(2 + i * 4, -0.8, 1.6, 1.6); }
  if (type === 'si'){ c.strokeStyle = C.gold; c.lineWidth = 0.8; for (let i = -1; i <= 1; i++){ c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, i * 6, 22, i * 3); c.stroke(); } }
  if (type === 'zhen'){ c.strokeStyle = C.jade; c.lineWidth = 1; for (let i = -1; i <= 1; i++){ c.beginPath(); c.moveTo(2, i * 3); c.lineTo(16, i * 3); c.stroke(); } }
  if (type === 'bi'){ c.strokeStyle = C.wood; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-4, 0); c.lineTo(14, 0); c.stroke(); c.fillStyle = C.ink; c.beginPath(); c.moveTo(14, -2); c.quadraticCurveTo(22, 0, 14, 2); c.fill(); c.fillStyle = C.cinnabar; c.beginPath(); c.arc(21, 0, 1.4, 0, 7); c.fill(); }
  c.restore();
};

/* —— 毒素 —— */
function applyPoison(e, dps, dur){
  if (!e || e.dead || !(dps > 0)) return;
  const tox = (1 + 0.15 * lv('toxin')) * (P.cls === 'du' && isMatch() ? 1.25 : 1), d2u = dur * (1 + 0.2 * lv('contagion'));
  const cur = e.psn || { dps:0, t:0, tick:0.5 };
  e.psn = { dps:Math.min(cur.dps * 0.6 + dps * tox, dps * tox * 3), t:Math.max(cur.t, d2u), tick:cur.tick };
}
const _hit1 = hit;
hit = function(e, dmg, sx, sy, kb, cat, eff){
  _hit1(e, dmg, sx, sy, kb, cat, eff);
  if (eff && eff.poison && !e.dead) applyPoison(e, eff.poison, 4);
};
const _kill1 = kill;
kill = function(e){
  const psn = !e.dead && e.psn; _kill1(e);
  if (psn && P && P.sk.rot){
    const s = S('rot'), R = 95 * (1 + 0.15 * lv('contagion')) * (P.evo.rot ? 1.4 : 1);
    enemies.filter(o => !o.dead && o !== e && d2(o, e) < R * R).sort((p, q) => d2(p, e) - d2(q, e)).slice(0, s.spread).forEach(o => { applyPoison(o, psn.dps * 0.6, 3); FXX.push({ k:'spread', x:e.x, y:e.y, x2:o.x, y2:o.y, t:0, dur:0.35 }); });
  }
};
function pactHeal(d){ const l = lv('pact'); if (l) heal(d * 0.02 * l); }

/* —— 护盾与守护 —— */
function addShield(v, refl){ P.shield = Math.min(P.st.maxHp * 0.5, (P.shield || 0) + v); if (refl) P.shieldRefl = Math.max(P.shieldRefl || 0, refl); FXX.push({ k:'shieldup', x:P.x, y:P.y, t:0, dur:0.5 }); }
const _hurt1 = hurt;
hurt = function(d, src){
  if (!P || P.inv > 0 || state !== 'play') return _hurt1(d, src);
  const guards = SUMS.filter(a => SK[a.sk] && SK[a.sk].beh === 'guard').length;
  if (guards) d *= 1 - Math.min(0.24, guards * 0.08);
  if (P.shield > 0){
    const ab = Math.min(P.shield, d); P.shield -= ab; d -= ab;
    if (P.shieldRefl && (P.shieldReflT || 0) <= 0){ P.shieldReflT = 1; aoe(P.x, P.y, 90 * P.st.area, P.shieldRefl * (1 + 0.04 * P.lvl), 160, 'g'); FXX.push({ k:'shieldup', x:P.x, y:P.y, t:0, dur:0.4 }); }
    if (d <= 0.01){ P.inv = 0.25; texts.push({ x:P.x, y:P.y - 26, v:'盾', t:0, heal:true }); return; }
  }
  _hurt1(d, src);
};

/* —— 召唤物 —— */
let SUMS = [];
function summonMul(){ const it = P.eq.weapon, w = it ? weaponDmg(it) : 10; return P.st.petMul * (1 + 0.025 * w); }
function syncSummons(){
  const bonus = Math.floor(lv('legion') / 2);
  for (const k of Object.keys(SK)){
    if (!SK[k].summon) continue;
    const want = P.sk[k] ? S(k).n + bonus : 0;
    let cur = SUMS.filter(a => a.sk === k);
    if (cur.length > want){ const drop = new Set(cur.slice(want)); SUMS = SUMS.filter(a => !drop.has(a)); cur = cur.slice(0, want); }
    while (cur.length < want){ const a = { sk:k, kind:SK[k].kind, i:cur.length, x:P.x + rand(-30, 30), y:P.y + rand(-30, 30), cd:rand(0, 0.6), t:Math.random() * 6, face:0, cool:0 }; SUMS.push(a); cur.push(a); }
  }
}
function sumHit(a, t, dmg, kb, eff){ hit(t, dmg, a.x, a.y, kb, 'w', eff); pactHeal(dmg * dmgFactor('w')); }
function moveTo(a, tx, ty, spd, dt, stop = 0){ const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1, m = Math.min(Math.max(0, d - stop), spd * dt); a.x += dx / d * m; a.y += dy / d * m; if (m > 0.1) a.face = Math.atan2(dy, dx); return d; }
function updSummons(dt){
  syncSummons();
  const basePet = summonMul(), spdMul = 1 + 0.08 * lv('swift');
  for (const a of SUMS){
    const mul=basePet*pack.power(a), sk = SK[a.sk], s = S(a.sk), beh = sk.beh, idx = SUMS.filter(b => b.sk === a.sk).indexOf(a);
    a.cd -= dt * spdMul; a.t += dt;
    if (d2(a, P) > 520 * 520 && beh !== 'turret'){ a.x = P.x + rand(-30, 30); a.y = P.y + rand(-30, 30); }
    if (beh === 'melee' || beh === 'swarm'){
      let t = a.tgt; if(P.cls==="yushou") t=a.tgt=pack.target(a);else if (!t || t.dead || d2(t, P) > 440 * 440) t = a.tgt = nearest(a.x, a.y, 330);
      if (t){ const d = moveTo(a, t.x + Math.sin(a.t * 3 + idx) * (beh === 'swarm' ? 10 : 0), t.y, s.spd || 200, dt);
        if (d < t.r + 12 && a.cd <= 0){ a.cd = s.cd; sumHit(a, t, s.dmg * mul, beh === 'swarm' ? 20 : 60, s.psn ? { poison:s.psn } : s.slow ? { slow:s.slow } : null); } }
      else { const ang = a.t * 1.4 + idx * 1.3; moveTo(a, P.x + Math.cos(ang) * 46, P.y + Math.sin(ang) * 30, (s.spd || 200) * 0.8, dt); }
    } else if (beh === 'ranged'){
      const ang = a.t * 1.2 + idx * 2.1; moveTo(a, P.x + Math.cos(ang) * 70, P.y - 40 + Math.sin(ang) * 26, 260, dt);
      const t = P.cls==="yushou"?pack.target(a,320):nearest(a.x, a.y, 320);
      if (t && a.cd <= 0){ a.cd = s.cd; const dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy) || 1; a.face = Math.atan2(dy, dx);
        projs.push(mkProj({ k:'fire', x:a.x, y:a.y, vx:dx / d * 360, vy:dy / d * 360, life:0.9, dmg:s.dmg * mul, boom:s.boom * P.st.area, r:6, cat:'w', eff:{pact:true}, burn:!!P.evo.crows })); }
    } else if (beh === 'guard'){
      const ang = idx * Math.PI + 0.6; moveTo(a, P.x + Math.cos(ang) * 30, P.y + 8 + Math.sin(ang) * 16, 240, dt);
      if (a.cd <= 0 && nearest(a.x, a.y, s.r * P.st.area)){ a.cd = s.cd; const r = s.r * P.st.area;
        for (const e of enemies) if (!e.dead && d2(e, a) < (r + e.r) ** 2) sumHit(a, e, s.dmg * mul, 180, { stun:s.stun });
        fx.push({ k:'slam', x:a.x, y:a.y, r, t:0, dur:0.35 }); shake = Math.max(shake, 2); sfx('punch'); }
    } else if (beh === 'shield'){
      moveTo(a, P.x - Math.cos(P.faceA) * 26, P.y + 10 - Math.sin(P.faceA) * 12, 200, dt);
      if (a.cd <= 0){ a.cd = s.cd * P.st.cdMul; addShield(P.st.maxHp * s.shield*pack.support(true), P.evo.turtle ? s.dmg : 0); sfx('bell'); }
    } else if (beh === 'dive'){
      if (a.dive){ const dv = a.dive, d = moveTo(a, dv.x, dv.y, 620, dt);
        if (d < 8){ const r = s.r * P.st.area; for (const e of enemies) if (!e.dead && d2(e, a) < (r + e.r) ** 2) sumHit(a, e, s.dmg * mul, 200, null);
          fx.push({ k:'boom', x:a.x, y:a.y, r, t:0, dur:0.35 }); sfx('boom'); a.dive = null; a.cd = s.cd; } }
      else { const ang = a.t * 0.9 + idx * Math.PI; moveTo(a, P.x + Math.cos(ang) * 110, P.y - 60 + Math.sin(ang) * 40, 300, dt);
        if (a.cd <= 0){ const lock=P.cls==="yushou"?pack.target(a):null;const vis = P.cls==="yushou"?(lock?[lock]:[]):visible(); if (vis.length){ const e = vis.sort((p, q) => (q.elite || q.boss) - (p.elite || p.boss) || Math.random() - 0.5)[0]; a.dive = { x:e.x, y:e.y }; } else a.cd = 0.3; } }
    } else if (beh === 'turret'){
      if (!a.placed || d2(a, P) > 300 * 300){ const ang = idx * 2.1 + Math.random(); a.x = P.x + Math.cos(ang) * 50; a.y = P.y + Math.sin(ang) * 40; a.placed = true; FXX.push({ k:'shieldup', x:a.x, y:a.y, t:0, dur:0.3 }); }
      const t = nearest(a.x, a.y, 380);
      if (t){ a.face = Math.atan2(t.y - a.y, t.x - a.x); if (a.cd <= 0){ a.cd = s.cd; projs.push(mkProj({ k:'arrow', x:a.x, y:a.y, vx:Math.cos(a.face) * 640, vy:Math.sin(a.face) * 640, life:0.8, dmg:s.dmg * mul, pierce:s.pierce, r:5, cat:'w', kb:50, eff:{pact:true} })); sfx('arrow'); } }
    } else if (beh === 'bomb'){
      if (a.cool > 0){ a.cool -= dt; a.x = P.x; a.y = P.y; continue; }
      const t = nearest(a.x, a.y, 340);
      if (t){ const d = moveTo(a, t.x, t.y, 230, dt);
        if (d < t.r + 10){ const r = s.r * P.st.area; for (const e of enemies) if (!e.dead && d2(e, a) < (r + e.r) ** 2) sumHit(a, e, s.dmg * mul, 220, null);
          fx.push({ k:'boom', x:a.x, y:a.y, r, t:0, dur:0.4 }); shake = Math.max(shake, 4); sfx('boom'); a.cool = s.cd * P.st.cdMul; } }
      else moveTo(a, P.x + 24, P.y + 10, 200, dt);
    }
  }
}

/* —— 阵盘、毒瘴、灵矿 —— */
function updZones(dt){
  const S0 = STAGE;
  if (S0.pz){ for (const z of S0.pz){ z.t += dt; z.tick -= dt; if (z.tick <= 0){ z.tick = 0.5; for (const e of enemies) if (!e.dead && d2(e, z) < (z.r + e.r) ** 2) applyPoison(e, z.psn, 1.5); } } S0.pz = S0.pz.filter(z => z.t < z.dur); }
  if (S0.fz){ for (const z of S0.fz){ z.t += dt; z.tick -= dt; z.stunT -= dt;
      for (const e of enemies) if (!e.dead && d2(e, z) < (z.r + e.r) ** 2) e.slowT = Math.max(e.slowT, 0.3);
      if (z.tick <= 0){ z.tick = 0.5; aoe(z.x, z.y, z.r, z.dmg, 0, 'g', null); }
      if (z.stun && z.stunT <= 0){ z.stunT = 1.5; aoe(z.x, z.y, z.r, z.dmg, 0, 'g', { stun:0.6 }); } }
    S0.fz = S0.fz.filter(z => z.t < z.dur); }
  if (P.prof === 'miner' && !S0.done){
    S0.ores = S0.ores || []; S0.oreT = (S0.oreT == null ? 12 : S0.oreT) - dt;
    if (S0.oreT <= 0 && S0.ores.length < 3){ S0.oreT = 22; const a = Math.random() * Math.PI * 2, R = rand(200, 360); S0.ores.push({ x:P.x + Math.cos(a) * R, y:P.y + Math.sin(a) * R, seed:Math.random() * 9 }); }
    for (const o of S0.ores) if (d2(o, P) < 30 * 30){
      o.dead = true; const g = Math.round(rand(6, 12) * (1 + S0.ch)); P.stones += g; S0.stones += g; sfx('coin');
      texts.push({ x:o.x, y:o.y - 20, v:'灵石 +' + g, t:0, heal:true });
      if (Math.random() < 0.1 + P.st.luck * 0.004) loot.push({ x:o.x, y:o.y, item:genItem(null, Math.max(1, rollRarity(S0.ch, 0.3)), S0.ch) });
    }
    S0.ores = S0.ores.filter(o => !o.dead);
  }
  P.shieldReflT = (P.shieldReflT || 0) - dt;
  for (const f of FXX) f.t += dt;
  for (let i = FXX.length - 1; i >= 0; i--) if (FXX[i].t >= FXX[i].dur) FXX.splice(i, 1);
}
function updPoison(dt){
  for (const e of enemies){
    if (e.dead || !e.psn) continue;
    e.psn.t -= dt; e.psn.tick -= dt;
    if (e.psn.tick <= 0){ e.psn.tick = 0.5; const d = e.psn.dps * 0.5; const hpBefore=e.hp;hit(e, d, e.x, e.y, 0, 'g', null);pactHeal(Math.min(Math.max(0,hpBefore),Math.max(0,hpBefore-e.hp))); }
    if (e.psn && e.psn.t <= 0) e.psn = null;
  }
}
const _update1 = update;
update = function(dt){
  _update1(dt);
  if (state !== 'play' || !STAGE || !P) return;
  updSummons(dt); updPoison(dt); updZones(dt);
};
const _startStage1 = startStage;
startStage = function(node){ SUMS = []; FXX.length = 0; if (P) P.shield = 0; _startStage1(node); };

/* —— 副业：洞府、坊市、结算、掉落 —— */
const _openRest1 = openRest;
openRest = function(node){
  _openRest1(node);
  const list = overlay.querySelector('.vlist'); if (!list || !P) return;
  const extra = [];
  if (P.prof === 'alchemist') extra.push(btn('rest-alch', '开炉炼丹', null, 'ghost', false, '炼丹师：炼成一枚永久提升属性的丹药'));
  if (P.prof === 'enchanter') extra.push(btn('rest-ench', '附魔', null, 'ghost', false, '附魔师：为一件已装备的物品追加一条词条'));
  if (P.prof === 'farmer') extra.push(btn('rest-farm', `收获灵田（已生长 ${P.farm || 0} 次）`, null, 'ghost', !(P.farm > 0), '灵农：回复气血，并永久增加气血上限'));
  if (P.prof === 'doctor') extra.push(`<p class="help" style="margin:0">医师：调息额外回复 30% 气血。</p>`);
  if (P.prof === 'smith') extra.push(`<p class="help" style="margin:0">炼器师：炼器一次 +2 重，上限 +8。</p>`);
  list.insertAdjacentHTML('beforeend', extra.join(''));
};
const PILLS = { hp:['培元丹', '气血上限 +30', () => bonus('hp', 30)], dmg:['破障丹', '所有伤害 +6%', () => bonus('dmg', 0.06)], cd:['凝神丹', '冷却 -4%', () => bonus('cd', 0.04)], attr:['洗髓丹', '属性点 +2', () => { P.attrPts += 2; }] };
function showAlchemy(){
  showOverlay(`<div class="panel"><h2>开炉炼丹</h2><p class="story">丹炉火候正旺。选一张丹方。</p><div class="vlist">${Object.keys(PILLS).map(k => btn('alch-pick', PILLS[k][0], k, 'ghost', false, PILLS[k][1])).join('')}</div></div>`);
}
function showEnchant(){
  const rows = Object.keys(SLOTS).map(s => { const it = P.eq[s]; if (!it) return '';
    return btn('ench-pick', `${it.name}${it.lvl ? ' +' + it.lvl : ''}`, s, 'ghost', !!it.ench, it.ench ? '已附魔过' : `${RAR[it.rar]}${SLOTS[s].name}`); }).join('');
  showOverlay(`<div class="panel"><h2>附魔</h2><p class="story">选择一件已装备的物品，为它追加一条随机词条。每件物品只能附魔一次。</p><div class="vlist">${rows}</div></div>`);
}
function enchantItem(slot){
  const it = P.eq[slot]; if (!it || it.ench) return null;
  const pool = AFFIX.filter(([k]) => !(k in it.aff)), [k, v] = pick(pool.length ? pool : AFFIX);
  let val = v * (1 + 0.25 * Math.max(1, it.rar)) * (1 + 0.35 * it.ch);
  if (k === 'luck') val = Math.max(1, Math.round(val)); else if (k === 'hp' || k === 'thorns') val = Math.round(val);
  it.aff[k] = (it.aff[k] || 0) + val; it.ench = true; recalc();
  return `「${it.name}」附上了新的灵纹：${statText(k, val)}`;
}
const _bagAct1 = bagAct;
bagAct = function(a, k){
  if (P && P.prof === 'smith'){
    if (a === 'forge'){ const it = P.eq[bagSel && bagSel.eq]; if (!it || it.lvl >= 8) return;
      it.lvl = Math.min(8, it.lvl + 2); recalc(); sfx('slam'); bagForge = false; bagSel = null;
      const back = bagBack; bagBack = null; return back && back(`炼器师妙手，「${it.name}」强化至 +${it.lvl}`); }
    if (a === 'sell'){ const it = P.bag.find(x => x.uid === (bagSel && bagSel.uid)); if (it) P.stones += Math.round(itemValue(it) * 0.5); }
  }
  return _bagAct1(a, k);
};
const _showBag1 = showBag;
showBag = function(back, forge){
  _showBag1(back, forge);
  if (P && P.prof === 'smith' && bagForge && bagSel && bagSel.eq){
    const it = P.eq[bagSel.eq], b = overlay.querySelector('[data-act="forge"]');
    if (it && b){ b.disabled = it.lvl >= 7; b.innerHTML = it.lvl >= 7 ? '已达 +7' : `炼器 +2（当前 +${it.lvl}）`; }
  }
};
const _shopGoods1 = shopGoods;
shopGoods = function(){ const g = _shopGoods1(); if (P && P.prof === 'alchemist') for (const x of g) if (x.k && x.k !== 'scroll') x.price = Math.round(x.price * 0.7); return g; };
const _rollRarity1 = rollRarity;
rollRarity = function(ch, boost = 0){ return _rollRarity1(ch, boost + (P && P.prof === 'enchanter' ? 0.35 : 0)); };
const _finishStage1 = finishStage;
finishStage = function(win){
  if (win && P && P.prof === 'miner' && STAGE) P.stones += Math.round((STAGE.stones + (15 + (STAGE.kind==='elite'?15:STAGE.kind==='boss'?40:0))*(1+STAGE.ch))*.5);
  _finishStage1(win);
  if (P && P.prof === 'doctor') heal(P.st.maxHp * 0.25);
};
const _completeNode1 = completeNode;
completeNode = function(id){ if (P && P.prof === 'farmer') P.farm = Math.min(12, (P.farm || 0) + 1); return _completeNode1(id); };

/* —— 新增按钮的处理（捕获阶段，先于原有处理） —— */
overlay.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, k = b.dataset.k;
  if (a === 'rest-heal' && P && P.prof === 'doctor') heal(P.st.maxHp * 0.3);
  const mine = ['scls','sprof','rest-alch','rest-ench','rest-farm','alch-pick','ench-pick'];
  if (!mine.includes(a)) return;
  ev.stopImmediatePropagation(); audioInit(); sfx('click');
  if (a === 'scls'){ setupSel.cls = k; showSetup(); }
  else if (a === 'sprof'){ setupSel.prof = k; showSetup(); }
  else if (a === 'rest-alch') showAlchemy();
  else if (a === 'rest-ench') showEnchant();
  else if (a === 'rest-farm'){ const f = P.farm || 0; heal(P.st.maxHp * Math.min(0.9, 0.08 * f)); bonus('hp', 4 * f); P.farm = 0; restDone(`灵田丰收！回复 ${Math.round(Math.min(90, 8 * f))}% 气血，气血上限永久 +${4 * f}。`); }
  else if (a === 'alch-pick' && PILLS[k]){ PILLS[k][2](); sfx('chest'); restDone(`丹成！${PILLS[k][0]}：${PILLS[k][1]}。`); }
  else if (a === 'ench-pick'){ const r = enchantItem(k); if (r){ sfx('evo'); restDone(r); } }
}, true);

/* —— 绘制：召唤物、阵盘、毒瘴、灵矿、护盾、中毒标记 —— */
/* External art is optional: combat keeps its existing vector fallback. */
const battleArtQueue=[];
function deferBattleArt(image,url){battleArtQueue.push([image,url]);return image;}
function loadBattleArt(){
  while(battleArtQueue.length){const [image,url]=battleArtQueue.shift();image.decoding='async';image.src=url;}
}
function artImage(url,label,className){
  return `<img class="${className||''}" src="${url}" alt="${label}" loading="lazy" decoding="async" onerror="this.hidden=true">`;
}

const ARTX = {};
function registerArt(key, src){ const im = new Image(); im.src = src; ARTX[key] = im; return im; }
const artReady = im => !!im && ((im.complete && im.naturalWidth > 0) || (im.getContext && im.width > 0));
function registerAtlas(src, cols, rows, keys){
  const im = new Image();
  im.onload = () => { const cw = im.naturalWidth / cols, ch = im.naturalHeight / rows;
    keys.forEach((key, i) => { if (!key) return; const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      cv.getContext('2d').drawImage(im, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch, 0, 0, cw, ch); ARTX[key] = cv; }); };
  deferBattleArt(im,src); return im;
}
function artDraw(key, x, y, size, flip){
  const im = ARTX[key]; if (!artReady(im)) return false;
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  const c = ctx, w = size, h = size * ih / iw;
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(im, -w / 2, -h * 0.7, w, h); c.restore(); return true;
}
let worldT = null;
const _ground1 = drawGround;
drawGround = function(cx, cy, sc){ _ground1(cx, cy, sc); try { worldT = ctx.getTransform(); } catch (e) { worldT = null; } };
function drawSummon(a){
  const c = ctx, x = a.x, y = a.y + Math.sin(a.t * 6) * 1.5, flip = Math.cos(a.face) < 0, ev = P.evo[a.sk];
  if (a.kind === 'bomb' && a.cool > 0) return;
  const sizes = { wolf:34, crow:26, stone:40, bee:14, turtle:34, roc:48, wood:30, iron:40, turret:32, bomb:28, spider:20, gu:20 };
  c.globalAlpha = 0.18; c.fillStyle = '#000'; c.beginPath(); c.ellipse(a.x, a.y + 8, (sizes[a.kind] || 24) * 0.35, 4, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  if (artDraw('summon_' + a.kind + (ev ? '_evo' : ''), x, y, (sizes[a.kind] || 24) * (ev ? 1.6 : 1.4), flip) || artDraw('summon_' + a.kind, x, y, (sizes[a.kind] || 24) * (ev ? 1.6 : 1.4), flip)) return;
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); if (ev) c.scale(1.3, 1.3);
  c.strokeStyle = '#1b1712'; c.lineWidth = 1;
  switch (a.kind){
    case 'wolf': c.fillStyle = '#7fb4d6'; c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(-12, -2, 7, 2.5, -0.5 + Math.sin(a.t * 9) * 0.3, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.arc(10, -4, 5, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(8, -8); c.lineTo(10, -14); c.lineTo(13, -8); c.fill(); c.stroke(); c.fillStyle = '#ffe28a'; c.fillRect(12, -5, 2, 1.6); break;
    case 'crow': { const f = Math.sin(a.t * 16) * 5; c.fillStyle = ev ? '#e6b64a' : '#2a211c'; c.beginPath(); c.ellipse(0, 0, 7, 4.5, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-2, -2); c.quadraticCurveTo(-7, -11 - f, -13, -5 - f); c.lineTo(-3, 1); c.fill(); c.fillStyle = '#d4513a'; c.beginPath(); c.arc(6, -2, 3.5, 0, 7); c.fill(); c.fillStyle = '#f0c24b'; c.beginPath(); c.moveTo(9, -2); c.lineTo(13, -1); c.lineTo(9, 0); c.fill(); break; }
    case 'stone': c.fillStyle = '#8c8577'; c.beginPath(); c.moveTo(-14, 8); c.lineTo(-12, -8); c.lineTo(-2, -14); c.lineTo(10, -10); c.lineTo(14, 4); c.lineTo(8, 10); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#6fd6b4'; c.fillRect(-6, -5, 3, 3); c.fillRect(3, -5, 3, 3); c.globalAlpha = 0.5; c.strokeStyle = '#6fd6b4'; c.beginPath(); c.moveTo(-8, 3); c.lineTo(-2, 6); c.lineTo(5, 2); c.stroke(); break;
    case 'bee': c.fillStyle = '#f0c24b'; c.beginPath(); c.ellipse(0, 0, 4, 2.6, 0, 0, 7); c.fill(); c.fillStyle = '#2a211c'; c.fillRect(-1, -2.6, 1.2, 5.2); c.globalAlpha = 0.5; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-1, -4, 3, 1.6 + Math.sin(a.t * 40), 0, 0, 7); c.fill(); break;
    case 'turtle': c.fillStyle = '#4c6b4f'; c.beginPath(); c.ellipse(0, 0, 13, 9, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#a7c9a0'; c.globalAlpha = 0.7;
      for (let i = 0; i < 6; i++){ const an = i / 6 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(an) * 11, Math.sin(an) * 7); c.stroke(); } c.globalAlpha = 1; c.fillStyle = '#6d8a62'; c.beginPath(); c.arc(14, -1, 4, 0, 7); c.fill(); break;
    case 'roc': { const f = Math.sin(a.t * 6) * 8; c.fillStyle = ev ? '#e6b64a' : '#c9a35a'; c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(-14, -12 - f, -28, -4 - f); c.quadraticCurveTo(-14, -2, -4, 4);
      c.moveTo(4, 0); c.quadraticCurveTo(14, -12 - f, 28, -4 - f); c.quadraticCurveTo(14, -2, 4, 4); c.fill(); c.beginPath(); c.ellipse(0, 0, 7, 5, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#d4513a'; c.beginPath(); c.moveTo(6, -2); c.lineTo(12, 0); c.lineTo(6, 2); c.fill(); break; }
    case 'wood': case 'iron': { const col = a.kind === 'wood' ? '#9a6b3d' : '#7c8790', s2 = a.kind === 'iron' ? 1.3 : 1, st2 = Math.sin(a.t * 9) * 3;
      c.scale(s2, s2); c.fillStyle = col; c.fillRect(-5, -6, 10, 11); c.strokeRect(-5, -6, 10, 11); c.beginPath(); c.arc(0, -10, 4.2, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-3, 5); c.lineTo(-4 + st2, 12); c.moveTo(3, 5); c.lineTo(4 - st2, 12); c.moveTo(-5, -4); c.lineTo(-9, 2 + st2); c.moveTo(5, -4); c.lineTo(9, 2 - st2); c.stroke();
      c.fillStyle = a.kind === 'wood' ? '#f0c24b' : '#6fd6b4'; c.fillRect(-2.5, -11, 1.6, 1.6); c.fillRect(1, -11, 1.6, 1.6);
      if (a.kind === 'iron'){ c.fillStyle = '#4a5258'; c.fillRect(-8, -7, 4, 3); c.fillRect(4, -7, 4, 3); } break; }
    case 'turret': c.scale(flip ? -1 : 1, 1); c.fillStyle = '#7a5a36'; c.fillRect(-9, 2, 18, 8); c.strokeRect(-9, 2, 18, 8); c.save(); c.rotate(a.face); c.fillStyle = '#5c4a35'; c.fillRect(-2, -3, 16, 6);
      c.strokeStyle = '#2a211c'; c.lineWidth = 1.6; c.beginPath(); c.arc(10, 0, 8, -1.3, 1.3); c.stroke(); c.restore(); break;
    case 'bomb': c.fillStyle = '#b8452e'; c.beginPath(); c.ellipse(0, 0, 9, 10, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#2a211c'; c.fillRect(-9, -2, 18, 3);
      c.strokeStyle = '#2a211c'; c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(4, -15, 2, -18); c.stroke(); c.fillStyle = Math.sin(a.t * 30) > 0 ? '#ffd76a' : '#ff7a3a'; c.beginPath(); c.arc(2, -18, 2.2, 0, 7); c.fill(); break;
    case 'spider': c.fillStyle = '#b08a4a'; c.beginPath(); c.ellipse(0, 0, 5, 4, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#6b5434'; c.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) for (const sg of [-1, 1]){ c.beginPath(); c.moveTo(-3 + i * 2, sg * 3); c.lineTo(-6 + i * 4, sg * (8 + Math.sin(a.t * 20 + i) * 2)); c.stroke(); } c.fillStyle = '#6fd6b4'; c.fillRect(3, -1.5, 1.4, 1.4); break;
    case 'gu': c.fillStyle = ev ? '#e6b64a' : '#7ccf6b'; for (let i = 0; i < 5; i++){ c.beginPath(); c.arc(-i * 4, Math.sin(a.t * 10 + i) * 2, 3.4 - i * 0.4, 0, 7); c.fill(); } c.fillStyle = '#2a211c'; c.fillRect(1, -1.5, 1.4, 1.4); break;
  }
  c.restore();
}
function drawPhase1World(){
  const c = ctx, S0 = STAGE;
  if (S0.fz) for (const z of S0.fz){ const k = 1 - z.t / z.dur; c.save(); c.translate(z.x, z.y);
    c.globalAlpha = 0.12 * k + 0.05; c.fillStyle = '#e6b64a'; c.beginPath(); c.arc(0, 0, z.r, 0, 7); c.fill();
    c.globalAlpha = 0.6 * k + 0.2; c.strokeStyle = '#e6b64a'; c.lineWidth = 2; c.rotate(time * 0.5); c.beginPath();
    for (let i = 0; i <= 8; i++){ const an = i / 8 * Math.PI * 2; c.lineTo(Math.cos(an) * z.r, Math.sin(an) * z.r); } c.stroke();
    c.font = '14px "Ma Shan Zheng","Kaiti SC",serif'; c.fillStyle = '#e6b64a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['乾','坤','震','巽','坎','离','艮','兑'].forEach((g, i) => { const an = i / 8 * Math.PI * 2 + Math.PI / 8; c.fillText(g, Math.cos(an) * z.r * 0.82, Math.sin(an) * z.r * 0.82); });
    c.restore(); c.textBaseline = 'alphabetic'; }
  if (S0.pz) for (const z of S0.pz){ const k = 1 - z.t / z.dur;
    for (let i = 0; i < 5; i++){ const an = i * 1.3 + z.t * 0.6; c.globalAlpha = 0.16 * k + 0.04; c.fillStyle = '#7ccf6b'; c.beginPath(); c.arc(z.x + Math.cos(an) * z.r * 0.4, z.y + Math.sin(an) * z.r * 0.3, z.r * 0.6, 0, 7); c.fill(); } }
  if (S0.ores) for (const o of S0.ores){ if (artDraw('ore', o.x, o.y, 40)) continue;
    c.globalAlpha = 0.3 + 0.15 * Math.sin(time * 4 + o.seed); c.fillStyle = '#6fd6b4'; c.beginPath(); c.arc(o.x, o.y, 20, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#8c8577'; c.beginPath(); c.ellipse(o.x, o.y + 6, 16, 7, 0, 0, 7); c.fill(); c.fillStyle = '#6fd6b4'; c.strokeStyle = '#1b1712'; c.lineWidth = 1;
    for (const [dx, h] of [[-6, 16], [1, 22], [7, 13]]){ c.beginPath(); c.moveTo(o.x + dx - 3, o.y + 4); c.lineTo(o.x + dx, o.y + 4 - h); c.lineTo(o.x + dx + 3, o.y + 4); c.closePath(); c.fill(); c.stroke(); } }
  c.globalAlpha = 1;
  for (const e of enemies){ if (e.dead || !e.psn) continue; c.fillStyle = '#7ccf6b';
    for (let i = 0; i < 3; i++){ const ph = (time * 1.2 + i / 3 + e.wob) % 1; c.globalAlpha = 0.8 * (1 - ph); c.beginPath(); c.arc(e.x + (i - 1) * e.r * 0.5, e.y - e.r - ph * 16, 2.4, 0, 7); c.fill(); } }
  c.globalAlpha = 1;
  for (const a of SUMS) drawSummon(a); pack.mark();
  for (const f of FXX){ const k = f.t / f.dur;
    if (f.k === 'thread' || f.k === 'spread'){ c.globalAlpha = 1 - k; c.strokeStyle = f.k === 'thread' ? '#e6b64a' : '#7ccf6b'; c.lineWidth = f.k === 'thread' ? 1.4 : 2; c.beginPath(); c.moveTo(f.x, f.y); c.quadraticCurveTo((f.x + f.x2) / 2, (f.y + f.y2) / 2 - 20, f.x2, f.y2); c.stroke(); }
    if (f.k === 'shieldup'){ c.globalAlpha = 1 - k; c.strokeStyle = '#80c8ec'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, 14 + k * 26, 0, 7); c.stroke(); } }
  c.globalAlpha = 1;
  if (P.shield > 1){ const k = Math.min(1, P.shield / (P.st.maxHp * 0.3)); c.globalAlpha = 0.15 + 0.15 * k; c.fillStyle = '#80c8ec'; c.beginPath(); c.arc(P.x, P.y - 4, 24, 0, 7); c.fill();
    c.globalAlpha = 0.6; c.strokeStyle = '#80c8ec'; c.lineWidth = 1.6; c.beginPath(); c.arc(P.x, P.y - 4, 24, 0, 7); c.stroke(); c.globalAlpha = 1; }
}
const _draw1 = draw;
draw = function(){
  _draw1();
  if (!P || !STAGE || !worldT || !['play','pause','levelup','event','bingjie'].includes(state)) return;
  ctx.save(); ctx.setTransform(worldT); drawPhase1World(); ctx.restore();
};

/* —— 功法面板显示主修与副业 —— */
const _showSkills1 = showSkills;
showSkills = function(back){
  _showSkills1(back);
  const c = CLS(), p = P && PROFS[P.prof], sub = overlay.querySelector('.sub');
  if (c && sub) sub.insertAdjacentHTML('afterend', `<p class="help">主修「${c.name}」：${c.desc}<br>本命兵器「${WT[c.weapon].name}」${isMatch() ? '（已装备：' + c.matchDesc + '）' : '（未装备本命兵器，无额外加成）'}${p ? `<br>副业「${p.name}」：${p.desc}` : ''}</p>`);
};

/* Registered before save validation, including when reopening a 1.1 save. */
defSummon('spiritfox',{name:'灵狐',icon:'狐',kind:'fox',beh:'heal',unit:'灵狐',first:'灵狐随行，每三秒治疗主人；遵循战斗治疗上限',evo:{name:'九尾仙狐',pair:'beastsoul',desc:'仙狐疗愈更强，治疗时获得少量护盾'},stat:(l,ev)=>({n:1,dmg:0,cd:3,heal:ev?.08:.025+.005*l}),desc(l){return `每三秒治疗 ${Math.round(this.stat(l).heal*100)}% 最大气血，受持续治疗上限约束`;}});
ACTIVE.push('spiritfox');
CLASSES.yushou.pool=CLASSES.yushou.pool.map(k=>k==='beast'?'spiritfox':k);
CLASSES.yushou.matchSt={};CLASSES.kuilei.matchSt={};
function isPureSummoner(){return !!P&&['yushou','kuilei'].includes(P.cls);}
function migrateSummoner(){
 if(!isPureSummoner())return;
 const pool=CLS().pool;P.legacySkills=P.legacySkills||{};
 let points=0;
 for(const k of Object.keys(P.sk))if(SK[k].cat!=='p'&&!pool.includes(k)){
  P.legacySkills[k]={level:P.sk[k],evolved:!!P.evo[k]};points+=P.sk[k];delete P.sk[k];delete P.evo[k];
 }
 if(!points)return;
 // Preserve earned ranks by redistributing them to six summon slots, then refund overflow.
 const keys=[CLS().start,...pool.filter(k=>k!==CLS().start)].slice(0,MAX_ACTIVE);
 for(const k of keys){const n=Math.min(points,SK[k].max-(P.sk[k]||0));if(n>0){P.sk[k]=(P.sk[k]||0)+n;points-=n;}if(!points)break;}
 P.attrPts+=points;P.summonMigrationNotice=true;
}

/* Independent active pools and class-specific passive IDs, before save validation. */
function defineTreeArtSkill(id,name,icon,style,pair){def(id,{cat:'g',name,icon,max:6,evo:{name:name+'·真意',pair,desc:'范围、伤害或护持效果增强'},stat:(l,ev)=>({dmg:(9+l*7)*(ev?1.8:1),r:(95+l*9)*(ev?1.25:1),cd:Math.max(1.4,4.6-l*.3),n:ev?5:3,style}),desc(l){return ({line:'剑意贯穿前方，伤害随重数提高',rain:'在妖群脚下留下预兆，随后落下剑雨',shield:'周期凝聚护盾，并震退近身妖物',return:'旋刃环身，命中周围妖物',quake:'重击地面，震伤并短暂定身近敌',soul:'冥火吞噬周围妖物，附加减速',prison:'布下禁锢印记，短暂定身妖群',heal:'以清音调息，少量治疗并击退近敌',wave:'扩散音波，对周围妖物造成伤害',slow:'寒音贯耳，范围减速并造成伤害',storm:'布下雷阵，延时轰击并定身',flame:'布下火阵，持续灼烧阵内妖物',spring:'灵阵凝元，为自身提供护盾',chain:'符光连锁，轰击并眩晕周围妖物',burst:'爆裂符印延时炸开，造成范围伤害',poison:'播下蛊毒，范围中毒并减速'})[style]+` · 第 ${l} 重`;},upd(dt,s){P.t[id]=(P.t[id]||0)-dt;if(P.t[id]>0)return;const t=nearest(P.x,P.y,450);if(!t&&!['heal','shield','spring'].includes(style))return;P.t[id]=s.cd*P.st.cdMul;const r=s.r*P.st.area;
 if(style==='line'){const a=Math.atan2(t.y-P.y,t.x-P.x);line(P.x,P.y,a,r*2.3,20,s.dmg,90,'g');fx.push({k:'thrust',x:P.x,y:P.y,a,len:r*2.3,w:20,t:0,dur:.25});}
 else if(['rain','storm','burst','prison'].includes(style)){strikes.push({k:style==='rain'?'thunder':'seal',x:t.x,y:t.y,r,dmg:s.dmg,t:0,delay:.65,cat:'g',stun:style!=='rain'});}
 else if(['shield','spring'].includes(style)){addShield(P.st.maxHp*(.035+.007*(P.sk[id]||1)),0);aoe(P.x,P.y,r,s.dmg*.4,120,'g');fx.push({k:'ring',x:P.x,y:P.y,r,t:0,dur:.45});}
 else if(style==='heal'){heal(P.st.maxHp*.025);aoe(P.x,P.y,r,s.dmg*.35,100,'g');fx.push({k:'ring',x:P.x,y:P.y,r,t:0,dur:.6});}
 else if(style==='flame'){zones.push({x:t.x,y:t.y,r:r*.7,t:0,dur:2.3,tick:0,dmg:s.dmg*.3});}
 else if(style==='poison'){for(const e of enemies)if(!e.dead&&d2(e,P)<r*r)applyPoison(e,s.dmg*.25,3);aoe(P.x,P.y,r,s.dmg*.3,20,'g',{slow:1.5});}
 else {aoe(P.x,P.y,r,s.dmg,style==='return'?40:110,'g',{slow:['soul','slow'].includes(style)?1.5:0,stun:(style==='quake'||style==='chain')?.5:0});fx.push({k:'ring',x:P.x,y:P.y,r,t:0,dur:.45});}
 }});ACTIVE.push(id);}
for(const row of [
 ['jian_line','穿云剑意','剑','line','focus'],['jian_rain','落星剑雨','剑','rain','mind'],['jian_guard','护体剑罡','剑','shield','armor'],['jian_return','回风剑轮','剑','return','heart'],
 ['ti_quake','撼山震','拳','quake','heart'],['ti_guard','不动明王','体','shield','body'],
 ['hun_fire','幽冥魂焰','魂','soul','heart'],['hun_prison','锁魂狱','魂','prison','mind'],
 ['yue_heal','清心曲','音','heal','body'],['yue_shield','护心弦','音','shield','armor'],['yue_slow','寒江吟','音','slow','mind'],['yue_wave','破阵曲','音','wave','heart'],
 ['array_storm','九霄雷阵','阵','storm','mind'],['array_flame','离火阵','阵','flame','heart'],['array_spring','聚灵阵','阵','spring','body'],['array_prison','困龙阵','阵','prison','focus'],
 ['fu_chain','五雷连符','符','chain','mind'],['fu_burst','焚天符印','符','burst','heart'],['du_seed','蚀心蛊毒','毒','poison','toxin']
])defineTreeArtSkill(...row);
const V7_POOLS={jian:['sword','jian_line','jian_guard','jian_rain','jian_return'],fa:['ice','wind','wood','thunder','meteor'],ti:['fist','staff','aura','ti_guard','ti_quake'],hun:['banner','drain','seal','hun_fire','hun_prison'],yue:['sonic','yue_heal','yue_shield','yue_slow','yue_wave'],array:['zhenpan','array_spring','array_flame','array_prison','array_storm'],fu:['fire','hushen','zhenyao','fu_chain','fu_burst'],yushou:['wolfpack','spiritfox','crows','stoneling','bees','turtle','roc'],kuilei:['muku','tieku','nuku','zhizhu','huoku'],du:['dart','miasma','gu','rot','du_seed']};
const V7_TREE={},V7_OWNER={},V7_PASSIVES={};
const basePassives=Object.keys(SK).filter(k=>SK[k].cat==='p');
for(const [cls,pool]of Object.entries(V7_POOLS)){
 CLASSES[cls].pool=pool;V7_PASSIVES[cls]=[];
 for(const k of basePassives){if(CLASS_ONLY_PASSIVES.has(k)&&!CLASSES[cls].passives?.includes(k))continue;const id=cls+'_'+k;def(id,{...SK[k],id,name:CLASSES[cls].name+'·'+SK[k].name,sourcePassive:k});V7_PASSIVES[cls].push(id);V7_OWNER[id]=cls;}
 CLASSES[cls].passives=V7_PASSIVES[cls];
 pool.forEach((k,i)=>{V7_OWNER[k]=cls;V7_TREE[k]={tier:[0,0,1,1,2,2,3][i],parent:i===0?null:pool[i<=2?0:i-2],rank:i?2:0};const pair=cls+'_'+SK[k].evo.pair;SK[k].evo={...SK[k].evo,pair:SK[pair]?pair:V7_PASSIVES[cls][0]};});
}
// Pact/toxin passives used by poison evolutions remain in the poison tree.
for(const k of ['pact','toxin','contagion']){const id='du_'+k;if(!SK[id]){def(id,{...SK[k],id,name:'毒师·'+SK[k].name,sourcePassive:k});V7_PASSIVES.du.push(id);V7_OWNER[id]='du';}}
SK.gu.evo.pair='du_pact';SK.rot.evo.pair='du_contagion';SK.miasma.evo.pair='du_toxin';SK.du_seed.evo.pair='du_toxin';

const SHANHAI_VERSION = '1.6.3';
const SAVE_KEY = 'yjwx-save-stable', BACKUP_KEY = 'yjwx-save-previous';
const META_DEFAULT = JSON.parse(JSON.stringify(META));
const clone = o => JSON.parse(JSON.stringify(o));
let checkpoint = null, savedAt = null, saveOK = true, inEncounter = false;
let settings = { fast:true }, saveReturn = null, bookReturn = null;
const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
document.documentElement.dataset.theme = 'dark'; readTheme();
const chip = document.createElement('div'); chip.id='save-chip'; chip.setAttribute('role','status'); document.body.appendChild(chip);
const toastEl=document.createElement('div');toastEl.id='toast';toastEl.hidden=true;toastEl.setAttribute('role','status');document.body.appendChild(toastEl);
const advanceEl=document.createElement('div');advanceEl.id='advance';advanceEl.hidden=true;advanceEl.innerHTML='<button class="btn" id="rush-btn">鸣钟 · 提前迎战 [F]</button><small id="rush-note"></small>';document.body.appendChild(advanceEl);
let toastTimer;
function toast(t){toastEl.textContent=t;toastEl.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.hidden=true,4200);}
function saveStatus(){chip.classList.toggle('error',!saveOK);chip.textContent=!saveOK?'保存失败：请打开「存档」复制备份':savedAt?`已自动保存 ${new Date(savedAt).toLocaleTimeString('zh-CN',{hour12:false})}${isWeChat?' · 微信关闭前请复制存档码':''}`:'地图与战斗自动存档 · 更新前请备份';}
function envelope(){return {format:'yjwx-shanhai',schema:1,version:SHANHAI_VERSION,at:savedAt||new Date().toISOString(),meta:clone(META),settings:clone(settings),checkpoint:clone(checkpoint)};}
function persist(){
  savedAt=new Date().toISOString();
  try{const value=JSON.stringify(envelope()); const prev=localStorage.getItem(SAVE_KEY);if(prev)localStorage.setItem(BACKUP_KEY,prev);localStorage.setItem(SAVE_KEY,value);localStorage.setItem(META_KEY,JSON.stringify(META));saveOK=true;}
  catch(e){saveOK=false;}saveStatus();
}
saveMeta = function(){persist();};
function captureMap(){if(!P||!RUN)return;const p=clone(P);delete p.st;checkpoint={kind:'map',P:p,RUN:clone(RUN)};persist();}
function captureBattle(){
  if(!P||!RUN||!STAGE||STAGE.done||!['play','pause'].includes(state))return false;
  checkpoint={kind:'battle',P:clone(P),RUN:clone(RUN),stage:clone(STAGE),bossIndex:enemies.indexOf(STAGE.boss),guardianIndex:enemies.indexOf(STAGE.guardian),
    world:JSON.parse(JSON.stringify({summons:SUMS.map(({tgt,...a})=>({...a,targetIndex:enemies.indexOf(tgt)})),enemies,projs,orbs,fx,texts,swords,ebullets,zones,strikes,allies,marks,beams,waves,loot,bombs,time,spawnAcc,pendingLv,shake,curOpts},(k,v)=>v instanceof Set?{enemyIndices:[...v].map(e=>enemies.indexOf(e)).filter(i=>i>=0)}:v))};
  delete checkpoint.P.st;persist();return true;
}
saveRun=function(){if(!P||!RUN)return;if(STAGE){captureBattle();return;}captureMap();};
clearRun=function(){checkpoint=null;try{localStorage.removeItem(RUN_KEY);}catch(e){}persist();};
hasRun=()=>!!checkpoint;
function validateSave(d){
  if(!d||d.format!=='yjwx-shanhai'||d.schema!==1)throw Error('不是支持的存档，或需要更新游戏后才能导入。');
  if(!d.meta||typeof d.meta!=='object'||Array.isArray(d.meta))throw Error('轮回数据不完整。');
  const nums=['pts','runs','wins','best','maxJie'];for(const k of nums)if(d.meta[k]!==undefined&&(!Number.isFinite(d.meta[k])||d.meta[k]<0||d.meta[k]>1e9))throw Error('轮回数据异常。');
  if(d.meta.maxJie>5)throw Error('劫数数据异常。');
  if(d.meta.up)for(const [k,v]of Object.entries(d.meta.up))if(!UPS[k]||!Number.isInteger(v)||v<0||v>UPS[k].max)throw Error('天赋数据异常。');
  if(d.meta.lastSect&&!SECTS[d.meta.lastSect])throw Error('宗门数据异常。');
  const cp=d.checkpoint;if(!cp)return d;
  if(!['map','battle'].includes(cp.kind)||!cp.P||!cp.RUN||!SECTS[cp.P.sect])throw Error('角色数据不完整。');
  const p=cp.P,r=cp.RUN;
  if(p.journey){const j=p.journey;if(!j||typeof j!=='object'||!j.stock||!j.routes||!j.seen||!j.talks||!j.gifts||!j.quests||!Array.isArray(j.log)||!Array.isArray(j.claims)||!Array.isArray(j.relics))throw Error('行旅数据异常');for(const v of Object.values(j.stock))if(!Number.isInteger(v)||v<0||v>99999)throw Error('物资数量异常');for(const v of Object.values(j.routes))if(!Number.isInteger(v)||v<0||v>2)throw Error('地域路线异常');}
  if(d.meta.contacts&&Object.values(d.meta.contacts).some(v=>!Number.isInteger(v)||v<0||v>100))throw Error('好感数据异常');
  if(p.cls!==undefined&&!CLASSES[p.cls])throw Error("主修无效");if(p.prof!=null&&!PROFS[p.prof])throw Error("副业无效");
  if(cp.world?.summons&&(!Array.isArray(cp.world.summons)||cp.world.summons.length>100||cp.world.summons.some(a=>!SK[a.sk]?.summon||![a.x,a.y,a.cd,a.t,a.face,a.cool].every(Number.isFinite))))throw Error("召唤物数据异常");
  if(!Number.isInteger(r.ch)||r.ch<0||r.ch>=CHAPTERS.length||!Number.isInteger(r.jie)||r.jie<0||r.jie>5||!r.map||!Array.isArray(r.map.rows)||r.map.rows.length<2||r.map.rows.length>30||!Array.isArray(r.path))throw Error('地图数据异常。');
  const nodes=r.map.rows.flat();if(nodes.length>200||nodes.some(n=>!n||!NODE[n.type]||typeof n.id!=='string'||!Array.isArray(n.next)||!Number.isFinite(n.x)||!Number.isInteger(n.r)))throw Error('地图节点异常。');
  const ids=new Set(nodes.map(n=>n.id));if(ids.size!==nodes.length||nodes.some(n=>n.next.some(id=>!ids.has(id)))||(r.pos!==null&&!ids.has(r.pos))||r.path.some(id=>!ids.has(id)))throw Error('路线连接异常。');
  if(!p.eq||!p.sk||!p.attr||!p.bonus||!p.evo||!Array.isArray(p.bag)||p.bag.length>2000||!Number.isFinite(p.hp)||p.hp<=0||!Number.isInteger(p.lvl)||p.lvl<1||p.lvl>10000)throw Error('角色属性异常。');
  for(const[k,v]of Object.entries(p.sk))if(!SK[k]||!Number.isInteger(v)||v<0||v>SK[k].max)throw Error('功法数据异常。');
  if(cp.kind==='battle'){
    if(!cp.stage||!ids.has(cp.stage.node)||cp.stage.ch!==r.ch||!OBJ_NAME[cp.stage.obj]||!cp.world)throw Error('战斗数据异常。');
    for(const k of ['enemies','projs','orbs','fx','texts','swords','ebullets','zones','strikes','allies','marks','beams','waves','loot','bombs'])if(!Array.isArray(cp.world[k])||cp.world[k].length>20000)throw Error('战斗对象异常。');
  }
  function safe(o,depth=0){if(depth>45)throw Error('存档嵌套异常。');if(typeof o==='number'&&!Number.isFinite(o))throw Error('数值异常。');if(typeof o==='string'&&/[<>]/.test(o))throw Error('存档含无效字符。');if(o&&typeof o==='object')for(const k of Object.keys(o)){if(['__proto__','constructor','prototype'].includes(k))throw Error('无效字段。');safe(o[k],depth+1);}}
  safe(d);return d;
}
function applySave(d){validateSave(d);META={...META_DEFAULT,...clone(d.meta),up:{...(d.meta.up||{})},sects:{jian:true,...(d.meta.sects||{})}};settings={fast:true,...d.settings};checkpoint=clone(d.checkpoint);savedAt=d.at;setupSel={sect:META.lastSect||'jian',jie:META.lastJie||0};applyMute();}
try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(raw)applySave(JSON.parse(raw));
  else{const legacy=JSON.parse(localStorage.getItem(RUN_KEY)||'null');if(legacy){const d={format:'yjwx-shanhai',schema:1,meta:META,checkpoint:{kind:'map',P:legacy.P,RUN:legacy.RUN}};applySave(d);persist();}}
}catch(e){
  try{const previous=localStorage.getItem(BACKUP_KEY);if(previous){applySave(JSON.parse(previous));toast('主存档异常，已读取上一份自动备份。');}else toast('旧存档暂时无法读取，原数据未删除。');}catch(e2){toast('存档读取失败，请导入备份；原数据未删除。');}
}
saveStatus();
loadRun=function(){
  if(!checkpoint)return false;
  const cp=clone(checkpoint);P=cp.P;RUN=cp.RUN;mapView=RUN.ch;P.seenMev=P.seenMev||[];P.seenEv=P.seenEv||[];P.journal=P.journal||[];
  if(cp.kind==='battle'){
    STAGE=cp.stage;const a=cp.world;({enemies,projs,orbs,fx,texts,swords,ebullets,zones,strikes,allies,marks,beams,waves,loot,bombs,time,spawnAcc,pendingLv,shake,curOpts}=a);
    for(const o of [...swords,...projs,...waves])o.hits=new Set((o.hits?.enemyIndices||[]).map(i=>enemies[i]).filter(Boolean));
    if(cp.bossIndex>=0)STAGE.boss=enemies[cp.bossIndex];if(cp.guardianIndex>=0)STAGE.guardian=enemies[cp.guardianIndex];
    recalc();state='play';inEncounter=true;initWeather();updSkillsHud();hud();overlay.hidden=true;overlay.classList.remove('title-overlay');$('hud').hidden=false;pause();toast('战斗已恢复，点击「继续」后迎战。');
  }else{STAGE=null;initTransient();recalc();inEncounter=false;showMap();}return true;
};
setInterval(()=>{if(state==='play')captureBattle();},5000);
window.addEventListener('pagehide',()=>{if(state==='play'||state==='pause')captureBattle();else if(P&&RUN&&!inEncounter&&!['over','win','title','setup','meta'].includes(state))captureMap();});
const oldPause=pause;pause=function(){captureBattle();oldPause();if(state==='pause'){const actions=overlay.querySelector('.actions');actions.insertAdjacentHTML('beforeend',btn('savehub','存档与备份',null,'ghost'));}};
$('pauseBtn').addEventListener('click',e=>{e.stopImmediatePropagation();pause();},true);
const oldOverlay=showOverlay;showOverlay=function(html){overlay.classList.toggle('title-overlay',state==='title');advanceEl.hidden=true;oldOverlay(html);};
function saveCode(){const bytes=new TextEncoder().encode(JSON.stringify(envelope()));let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return 'YJWX1.'+btoa(binary);}
function decodeSave(t){t=t.trim();if(t.startsWith('YJWX1.')){t=t.slice(6).replace(/\s/g,'');const bytes=Uint8Array.from(atob(t),c=>c.charCodeAt(0));t=new TextDecoder().decode(bytes);}if(t.length>12000000)throw Error('文件太大。');const d=JSON.parse(t);if(d.P&&d.RUN)return validateSave({format:'yjwx-shanhai',schema:1,meta:META,checkpoint:{kind:'map',P:d.P,RUN:d.RUN}});return validateSave(d);}
function download(name,text,type='application/json'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);}
function showSaveHub(){
  if(state==='play'){pause();}if(state==='pause')captureBattle();
  const old=state;saveReturn=()=>{if(old==='title')showTitle();else if(old==='pause'){state='play';pause();}else if(P&&RUN)showMap();else showTitle();};state='savehub';
  showOverlay(`<div class="panel"><p class="eyebrow">THE MEMORY OF YOUR JOURNEY</p><h2>山海留痕</h2><p class="sub">存档与迁移 · ${checkpoint?(checkpoint.kind==='battle'?'战斗现场已记录':'已记录地图进度'):'尚无进行中的修行'}</p>
    <div class="notice"><b>怎样自动保存？</b> 战斗每 5 秒及暂停时保存；完成节点、地图加点或换装后保存。奇遇和商店请点击「继续前行／离开」回到地图，才会提交本次收获。战斗中的升级选择、奇遇和结算页面关闭后，将回到最近一次战斗保存点。<br><b>微信与更新：</b>微信可能更换临时页面，清理缓存、换浏览器或换手机也可能丢失本地记录。关闭前复制存档码保存在自己的备忘录，或下载备份。新版使用相同存档格式；打开新版后粘贴即可恢复。</div>
    <div class="savegrid"><section><h3>带走进度</h3><p class="help">包含轮回点、宗门、装备、地图与最近战斗现场。微信无法下载时使用存档码。</p><div class="actions">${btn('export-save','下载备份')}${btn('copy-save','生成存档码',null,'ghost')}</div><textarea id="export-code" class="savebox" readonly placeholder="点击生成后，长按全选复制" aria-label="导出的存档码"></textarea></section><section><h3>恢复旅程</h3><p class="help">导入前会显示存档摘要，并允许先备份当前进度。</p><textarea id="import-code" class="savebox" placeholder="在这里粘贴 YJWX 开头的存档码，或 JSON 备份内容" aria-label="待导入的存档码"></textarea><div class="actions">${btn('preview-import','检查存档')}${btn('pick-save','选择备份文件',null,'ghost')}</div><input type="file" id="save-file" accept=".json,.txt" hidden><div id="import-preview" class="notice" hidden></div></section></div><div class="actions">${btn('saveback','返回',null,'ghost')}</div></div>`);
  $('save-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(file.size>12000000)return toast('备份文件过大。');try{$('import-code').value=await file.text();previewImport();}catch(e){toast('读取文件失败：'+e.message);}});
}
let importCandidate=null;
async function compactCode(){if(!globalThis.CompressionStream)return saveCode();const bytes=new Uint8Array(await new Response(new Blob([JSON.stringify(envelope())]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return'YJWX2.'+btoa(binary);}
async function decodeInput(t){t=t.trim();if(!t.startsWith('YJWX2.'))return decodeSave(t);if(!globalThis.DecompressionStream)throw Error('此浏览器无法读取压缩存档码，请使用较新版浏览器，或导入 JSON 备份。');const bytes=Uint8Array.from(atob(t.slice(6).replace(/\s/g,'')),c=>c.charCodeAt(0));return decodeSave(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());}
async function previewImport(){try{const value=$('import-code').value;importCandidate=await decodeInput(value);if(!$('import-preview'))return;const p=importCandidate.checkpoint?.P,r=importCandidate.checkpoint?.RUN;const box=$('import-preview');box.hidden=false;box.textContent=`存档有效：轮回点 ${importCandidate.meta.pts||0}${p?`，${SECTS[p.sect].name}，${CHAPTERS[r.ch].name}，等级 ${p.lvl}`:'，无进行中的修行'}。恢复会覆盖当前进度；可先下载当前备份。`;box.insertAdjacentHTML('beforeend',`<div class="actions">${btn('confirm-import','确认恢复',null,'red')}${btn('export-save','先备份当前进度',null,'ghost')}</div>`);}catch(e){importCandidate=null;toast('无法导入：'+e.message);}}

/* Readable title and world atlas */
showTitle=function(){state='title';STAGE=null;MEV=null;inEncounter=false;$('hud').hidden=true;$('boss').hidden=true;advanceEl.hidden=true;
  showOverlay(`<div class="panel title-panel"><div class="title-top"><span class="eyebrow">YU JIAN WEN XIAN / 01</span><span class="chapter-tag">山 海 纪 · 问道篇 v1.6.3</span></div><h1>御剑问仙<span>山 海 纪</span></h1><p class="story">踏遍青山，问道长生。<br>一柄剑，一卷山海，一场由你选择的修行。</p><div class="title-numbers"><div><b>09</b>地域路线</div><div><b>36</b>地域奇遇</div><div><b>06</b>可结交故人</div></div><div class="actions">${checkpoint?btn('continue','继续修行 →',null,''):btn('setup','执剑入山 →')}${checkpoint?btn('new-confirm','新的轮回',null,'ghost'):''}${btn('meta','轮回殿',null,'ghost')}${btn('savehub','存档与恢复',null,'ghost')}${btn('journal','山海奇遇录',null,'ghost')}</div><p class="help">WASD / 方向键移动 · 自动攻击 · F 提前迎战 · P 暂停<br>手机：按住战场拖动。战斗与地图自动保存。</p>${isWeChat?'<div class="notice" style="max-width:500px">微信临时页面可能丢失本地存档。关闭前请到「存档与恢复」复制存档码，或使用固定网址在浏览器打开。</div>':''}${toggles()}<p class="help">${META.runs||0} 次轮回 · ${META.wins||0} 次飞升 · 轮回点 ${META.pts||0}</p></div>`);
};
const REGIONS=[
 {name:'青竹林',sub:'竹海 · 云台 · 灵泉',color:'#83cbb0',intro:'群峰藏于薄雾，竹海通向古老仙门。循溪寻药、听琴悟道，也可探访云间灵兽。',areas:['听雨竹径','碧泉渡','栖鹤峰','青云台'],landmarks:['竹隐小径','听雨亭','灵泉涧','栖鹤台','云隐观','青石桥','百草坞','望月坡','山神祠','剑冢','伏妖坪','青云峰']},
 {name:'古战场',sub:'沙海 · 残城 · 星垣',color:'#dfbd7b',intro:'千年兵戈埋在黄沙之下。追随驼铃、修复机关，或在旧战旗之间寻找失落的军阵。',areas:['鸣沙海','残阳关','星陨城','古王陵'],landmarks:['断戟沙丘','孤烟驿','鸣沙井','残阳关','百战台','机关城','星陨坑','旧王帐','飞沙渡','藏锋窟','镇军台','古王陵']},
 {name:'幽冥鬼域',sub:'忘川 · 鬼市 · 冥殿',color:'#b7a3df',intro:'灯火照不透忘川。辨认真名、渡送游魂、修补封印，鬼王在冥殿等候最后的来客。',areas:['忘川岸','灯火街','镇魂山','冥王殿'],landmarks:['彼岸花径','忘川渡','引魂桥','百鬼市','旧梦巷','轮回井','镇魂碑','寒骨原','无常台','幽灯阁','封魔门','冥王殿']}
];
const oldGenMap=genMap;
genMap=function(ch){const rows=[],eventDeck=shuffle(ATLAS_EVENTS.filter(e=>e.ch===ch).map(e=>e.id));let eventIndex=0;for(let r=0;r<12;r++){const count=(r===0||r===11)?1:3;const row=[];for(let i=0;i<count;i++){
  let type=r===0?'combat':r===11?'boss':r===10?(i===1?'rest':'shop'):['event','event','combat','elite','treasure','shop','rest'][(r*3+i+ch*2)%7];
  if([2,5,8].includes(r))type=i===1?'combat':'event';
  row.push({id:r+'-'+i,r,i,type,x:(i+1)/(count+1),next:[],label:REGIONS[ch].landmarks[r]+(count>1?['·溪','·径','·崖'][i]:''),eventId:type==='event'?eventDeck[eventIndex++%eventDeck.length]:null});}rows.push(row);}
  for(let r=0;r<11;r++){const a=rows[r],b=rows[r+1];for(const n of a)n.next=b.filter(m=>a.length===1||b.length===1||Math.abs(m.i-n.i)<=1).map(m=>m.id);}
  return{rows,atlas:true};};
let mapView=0;
const mapIcon=(type,x,y)=>{
  const paths={combat:'M-9 9L8-10M-7-9L9 8M-11 3L-3 11M3-11L11-3',elite:'M-10 10L0-11L10 10Z M0-5V4 M0 7V8',event:'M0-12L4-4L12 0L4 4L0 12L-4 4L-12 0L-4-4Z',shop:'M-11-4H11L8-11H-8Z M-9-4V10H9V-4 M-3 10V2H3V10',rest:'M-12-2L0-12L12-2 M-9-1V10H9V-1 M-3 10V3H3V10',treasure:'M-11-6Q0-15 11-6V10H-11Z M-11 0H11 M-2-2H2V4H-2Z',boss:'M-11-7L-5-1L0-12L5-1L11-7L8 9H-8Z'};
  return `<g transform="translate(${x} ${y})" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[type]}"/></g>`;
};
function renderAtlas(ch){
  if(ch!==RUN.ch)return `<div class="map-locked"><p class="eyebrow">${ch<RUN.ch?'COMPLETED REGION':'UNEXPLORED REGION'}</p><h3>${REGIONS[ch].name}</h3><p>${REGIONS[ch].intro}</p><p class="help">${ch<RUN.ch?'此地域已平定，本次修行继续向前。':'击败当前地域妖王后解锁。'}本地域有 12 个专属交互奇遇。</p>${btn('region', '返回当前地域',RUN.ch,'ghost')}</div>`;
  const rows=RUN.map.rows,cols=rows.length,available=openNodes().map(n=>n.id),width=Math.max(1050,cols*88),height=480;
  const pos=n=>[50+n.r*(width-100)/(cols-1),85+n.x*310+(n.r%2?15:-15)];let edges='',nodes='';
  for(const row of rows)for(const n of row){const[x,y]=pos(n);for(const id of n.next){const m=nodeById(id),[xx,yy]=pos(m);const walked=RUN.path.some((v,i)=>v===n.id&&RUN.path[i+1]===id);edges+=`<path class="route${walked?' done':''}" d="M${x} ${y} C${(x+xx)/2} ${y},${(x+xx)/2} ${yy},${xx} ${yy}"/>`;}
    const open=available.includes(n.id),done=RUN.path.includes(n.id),here=RUN.pos===n.id;const name=n.label||REGIONS[ch].landmarks[Math.min(11,n.r)]+'·'+NODE[n.type].n;
    nodes+=`<g class="place ${open?'open':done?'done':'locked'} ${here?'here':''}" style="color:${open?'#f3dfa6':REGIONS[ch].color}" ${open?`data-act="node" data-k="${n.id}" tabindex="0" role="button" aria-label="${name} ${NODE[n.type].n}"`:''}><title>${name} · ${NODE[n.type].n}${n.eventId?' · '+ATLAS_EVENTS.find(e=>e.id===n.eventId)?.title:''}</title>${open?`<circle cx="${x}" cy="${y}" r="27" fill="none" stroke="#d9be7877" stroke-dasharray="3 5"/>`:''}<circle class="disc" cx="${x}" cy="${y}" r="21"/>${paintedMapIcon(n.type,x,y)}<text x="${x}" y="${y+39}" text-anchor="middle" font-size="10">${name}</text><text x="${x}" y="${y+54}" text-anchor="middle" font-size="9" opacity=".7">${here?'当前位置':done?'已走过':NODE[n.type].n}</text></g>`;
  }
  return `<div class="map-viewport"><svg class="worldsvg" viewBox="0 0 ${width} ${height}" aria-label="${REGIONS[ch].name}探索地图"><defs><linearGradient id="mountain"><stop stop-color="#317266" stop-opacity=".3"/><stop offset="1" stop-color="#102f37" stop-opacity=".15"/></linearGradient></defs><path d="M0 220L90 85L145 175L240 32L365 230L460 75L530 180L650 40L770 215L850 70L970 180L${width} 100V480H0Z" fill="url(#mountain)"/><path d="M0 400Q250 220 420 365T${width} 285" stroke="#9bd9c233" stroke-width="25" fill="none"/>${REGIONS[ch].areas.map((s,i)=>`<text x="${60+i*(width-120)/4}" y="42" font-size="16" opacity=".65" style="letter-spacing:4px">${s}</text>`).join('')}${edges}${nodes}</svg></div>`;
}
showMap=function(){state='map';inEncounter=false;MEV=null;$('hud').hidden=true;$('boss').hidden=true;advanceEl.hidden=true;P.scene=CHAPTERS[RUN.ch].scene;initWeather();if(mapView<0||mapView>2)mapView=RUN.ch;
  const region=REGIONS[mapView];showOverlay(`<div class="panel world-panel"><div class="world-top"><div><p class="eyebrow">THE SHANHAI ATLAS / 山海行旅</p><h2>${region.name}</h2><div class="maphead"><span>${realmName(P.lvl)}</span><span>气血 <b>${Math.ceil(P.hp)}/${P.st.maxHp}</b></span><span>灵石 <b>${P.stones}</b></span><span>机缘 <b>${P.st.luck}</b></span></div></div><div class="actions">${btn('bag','行囊',null,'ghost sm')}${btn('attr','加点'+(P.attrPts?' · '+P.attrPts:''),null,'ghost sm')}${btn('skills','功法',null,'ghost sm')}${btn('savehub','存档',null,'ghost sm')}${btn('leave','暂离',null,'ghost sm')}</div></div><div class="region-tabs">${REGIONS.map((r,i)=>`<button class="region-tab ${mapView===i?'active':''}" data-act="region" data-k="${i}"><small>0${i+1} / ${i<RUN.ch?'已平定':i===RUN.ch?'修行中':'待解锁'}</small><b>${r.name}</b><small>${r.sub}</small></button>`).join('')}</div><div class="world-layout"><div>${renderAtlas(mapView)}<div class="legend">${Object.keys(NODE).map(k=>`<span>${NODE[k].g} · ${NODE[k].n}</span>`).join('')}</div><p class="world-tip">点击金色节点探索 · 可左右滑动地图 · 每章择路行进，无法回头刷取奖励</p></div><aside class="map-aside"><span class="eyebrow">FIELD NOTES</span><h3>${region.sub.split(' · ')[0]}行记</h3><p>${region.intro}</p>${btn('journal','查看 36 则奇遇',null,'ghost sm')}${btn('fast-toggle',settings.fast?'迅行模式 · 已开启':'迅行模式 · 已关闭',null,'ghost sm')}<div class="map-notes"><p><b>迅行模式</b><br>普通关改为完成三轮兽潮，清剿目标缩短，首领更早现身。随时按 F 提前迎战。</p><p><b>旅途留痕</b><br>节点完成自动保存。微信关闭前请复制存档码。</p></div></aside></div><div class="actions">${btn('fast-toggle',settings.fast?'迅行：开 · 点击切换':'迅行：关 · 点击切换',null,'ghost sm')}${btn('journal','奇遇图鉴',null,'ghost sm')}</div></div>`);
};
const baseEnterNode=enterNode;enterNode=function(id){const n=nodeById(id);if(!n||!openNodes().some(v=>v.id===id))return;captureMap();inEncounter=true;if(n.type==='event')return openAtlasEvent(n);baseEnterNode(id);};
const baseCompleteNode=completeNode;completeNode=function(id){if(RUN.path.includes(id))return;inEncounter=false;MEV=null;baseCompleteNode(id);mapView=RUN.ch;if(state==='map')showMap();};
const baseBeginRun=beginRun;beginRun=function(){mapView=0;inEncounter=false;baseBeginRun();P.journal=[];captureMap();};
const baseChapter=chapterClear;chapterClear=function(){baseChapter();mapView=RUN.ch;};

/* Combat pacing: waves are advanced, never simulation speed. */
const baseStartStage=startStage;
startStage=function(node){baseStartStage(node);STAGE.fast=!!settings.fast;STAGE.clock=0;STAGE.nextWave=STAGE.fast?12:40;STAGE.rushReady=4;STAGE.assaultCount=0;STAGE.assaultKills=0;
  if(STAGE.fast&&STAGE.obj==='clear')STAGE.need=Math.round(100*(1+.4*STAGE.ch));
  if(STAGE.fast)banner(CHAPTERS[RUN.ch].name+' · '+(['survive','guard'].includes(STAGE.obj)?'三轮兽潮':STAGE.obj==='clear'?'清剿 '+STAGE.need+' 只':'鸣钟可立即召唤首领'));
  captureBattle();};
function assault(){const s=STAGE;if(!s||s.done)return;s.wave++;s.assaultCount=(s.assaultCount||0)+1;s.assaultKills=s.kills;
  const count=Math.min(44,14+s.wave*4+s.ch*4),R=Math.min(W,H)/2+100;for(let i=0;i<count;i++){const a=i/count*Math.PI*2;spawn(s.wave>=3?'fast':'chase',P.x+Math.cos(a)*R,P.y+Math.sin(a)*R);}
  if(s.wave>=2)spawn('elite');s.nextWave=s.clock+(s.fast?22:40);s.rushReady=s.clock+8;banner(`第 ${s.wave} 波兽潮 · 迎战`);sfx('drum');}
function summonFinal(){const s=STAGE;if(s.obj==='boss'&&!s.boss){s.boss=spawn('boss');banner(s.boss.name+'现身');sfx('boss');}
  else if(s.obj==='elite'&&!s.guardian){s.guardian=spawn('elite',undefined,undefined,{r:30,afxN:Math.min(3,2+s.ch),guardian:true});s.guardian.hp*=s.ch?3.5:2.6;s.guardian.maxHp=s.guardian.hp;s.guardian.name='镇守·'+s.guardian.name;banner(s.guardian.name+'现身');sfx('boss');}}
function rush(){if(state!=='play'||!STAGE||STAGE.done)return;const s=STAGE;if(s.clock<s.rushReady)return toast('鸣钟尚未冷却。');
  if(s.obj==='boss'||s.obj==='elite'){if(s.boss||s.guardian)return;summonFinal();}
  else if((s.obj==='survive'||s.obj==='guard')&&s.assaultCount>=3)return toast('击败本波妖物即可完成本关。');else assault();
  captureBattle();}
$('rush-btn').addEventListener('click',()=>{audioInit();rush();});document.addEventListener('keydown',e=>{if(e.code==='KeyF'&&state==='play'&&!e.repeat){e.preventDefault();rush();}});
const baseUpdStage=updStage;
updStage=function(dt){const s=STAGE;s.clock=(s.clock||0)+dt;s.nextWave??=40;s.assaultCount??=0;s.rushReady??=0;s.assaultKills??=0;
  const controlled=['survive','guard'].includes(s.obj),final=['elite','boss'].includes(s.obj);
  if(!s.done){
    if(final&&!s.boss&&!s.guardian&&s.clock>=(s.fast?12:s.obj==='boss'?150:120))summonFinal();
    if(!final&&s.clock>=s.nextWave&&(!controlled||!s.fast||s.assaultCount<3))assault();
  }
  // The original clock drives continuous spawning; suppress only its periodic wave and delayed boss logic.
  const realT=s.t,oldDur=s.dur,oldObj=s.obj;
  let complete=false;
  if(controlled&&s.assaultCount>=3)complete=s.kills-s.assaultKills>=Math.round(18+6*s.ch)&&!enemies.some(e=>!e.dead&&e.elite);
  if(controlled&&s.fast&&!complete)s.dur=Infinity;
  if(controlled&&complete)s.dur=0;
  // Offset exact 40s boundaries so baseUpdStage doesn't duplicate the manually scheduled wave.
  if(Math.floor(s.t/40)!==Math.floor((s.t-dt)/40)&&s.t>5)s.t+=dt;
  if(final&&!s.boss&&!s.guardian)s.t=Math.min(s.t,119);
  baseUpdStage(dt);s.t=realT;s.dur=oldDur;s.obj=oldObj;
};
const baseHud=hud;hud=function(){baseHud();if(!STAGE)return;const s=STAGE,final=['boss','elite'].includes(s.obj),active=state==='play'&&!s.done;
  advanceEl.hidden=!active;const done=final?(s.boss||s.guardian):(['survive','guard'].includes(s.obj)&&s.assaultCount>=3);$('rush-btn').disabled=!!done||s.clock<s.rushReady;
  $('rush-btn').textContent=done?(final?'首领已现身':'清理本波妖物'):s.clock<s.rushReady?`鸣钟冷却 ${Math.ceil(s.rushReady-s.clock)} 秒`:(final?'鸣钟 · 立即召唤首领 [F]':'鸣钟 · 提前召唤兽潮 [F]');
  $('rush-note').textContent='提前迎战会叠加敌人，请量力而行';
  if(['survive','guard'].includes(s.obj)&&s.fast){$('obj').textContent=`${OBJ_NAME[s.obj]} · 兽潮 ${Math.min(3,s.assaultCount)}/3`;if(s.assaultCount>=3)$('obj').textContent+=` · 本波斩妖 ${s.kills-s.assaultKills}/${18+6*s.ch}`;}
};

/* Original vector art retained, with a richer ground palette and atmosphere. */
const baseGround=drawGround;drawGround=function(cx,cy,scene){const palettes={bamboo:['#102f30','#194342'],desert:['#342e27','#514335'],underworld:['#1c2538','#34324b']},pal=palettes[scene];ctx.fillStyle=pal[0];ctx.fillRect(cx,cy,W,H);const g=ctx.createRadialGradient(cx+W*.45,cy+H*.4,30,cx+W*.5,cy+H*.5,Math.max(W,H));g.addColorStop(0,pal[1]);g.addColorStop(1,pal[0]);ctx.fillStyle=g;ctx.fillRect(cx,cy,W,H);baseGround(cx,cy,scene);
  ctx.save();ctx.strokeStyle=scene==='desert'?'#d6b97f':'#a4cfbd';ctx.globalAlpha=.065;ctx.lineWidth=1;for(let j=Math.floor(cy/145)-1;j<(cy+H)/145+1;j++)for(let i=Math.floor(cx/145)-1;i<(cx+W)/145+1;i++){const h=hash(i,j),x=i*145+h*100,y=j*145+hash(j,i)*100;ctx.fillStyle=scene==='bamboo'?'#91bc9c':scene==='desert'?'#d3b177':'#b2a2cb';ctx.beginPath();ctx.ellipse(x,y,28+h*62,9+h*16,h*3,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(x-25,y+7);ctx.bezierCurveTo(x-12,y-13,x+15,y+14,x+37,y-6);ctx.stroke();}ctx.restore();};

/* 36 authored regional encounters; nine interaction families. */
const ATLAS_EVENTS = [];
const eventRows=[
 [0,'竹海听音','sequence','竹叶随风奏出三个音。记住亮起的顺序，再叩响竹节。','竹,风,泉,雨,鹤,月','听音辨位，灵台澄明。','attr',2],
 [0,'灵泉引流','pipes','石渠阻塞，转动九块水渠，让灵泉连通。点亮全部石块；每次拨动会翻转十字相邻石块。','泉','泉水复苏，洗去满身疲惫。','heal',0.65],
 [0,'山门问道','riddle','守门老者问：何物无形，却能磨平山石？','岁月|剑锋|灵石','老者微笑，让你带走一缕道意。','luck',2],
 [0,'百草辨药','memory','药童展示三味药材的位置。记住后，从九格中找齐它们。','芝,参,莲','你配成了一炉益气丹。','hp',22],
 [0,'云台调息','balance','云台灵气紊乱。每次吐纳改变气息，五步内将其稳定在 45～55。','息','吐纳归一，根基更稳。','armor',0.035],
 [0,'受伤白鹤','choice','一只白鹤被藤蔓缠住，伤口渗出鲜血。','喂食灵药（20 灵石）|割开藤蔓（损失 10% 气血）|静候片刻','白鹤衔来一枚玉简，向云中飞去。','item',1],
 [0,'竹林追萤','catch','五点灵萤在竹间流转。点击亮起的格子，捕获五次，失误三次前完成。','萤','灵萤化作流光，汇入你的经脉。','xp',1],
 [0,'棋亭残局','route','黑白棋子封住前路。从左下「起」走到右上「终」，只能走相邻的亮格。','棋','一子落定，棋中天地豁然开朗。','attr',3],
 [0,'古剑共鸣','timing','剑鸣起伏。让游标停在金色区域，唤醒古剑。','剑','古剑将积蓄百年的剑意传给你。','wdmg',0.08],
 [0,'茶舍换物','trade','茶舍主人摆出三件珍藏，只许买下一件。','灵茶（15）|云纹玉（35）|无名剑匣（55）','茶香散去，一段善缘留在山中。','stones',35],
 [0,'石桥采莲','risk','灵莲生在断桥之外。每前进一步收获增加，桥却更容易断裂。随时收手。','莲','你抱着灵莲回到岸边。','attr',1],
 [0,'月下抚琴','sequence','琴师邀你和奏。记住四个音符，依次弹奏。','宫,商,角,徵,羽,月','琴音入道，法术愈发凝练。','gdmg',0.08],
 [1,'残碑译文','riddle','古碑写道：兵者何以为上？','止戈|逞强|夺宝','石碑裂开，露出旧将的兵书。','wdmg',0.09],
 [1,'沙井取水','balance','水井机关以压力开合。五步内，把压力调至 45～55。','水','井底清泉涌出，暑气尽消。','heal',0.7],
 [1,'机关连阵','pipes','转动失落的机关阵。每次按下齿轮会翻转十字相邻的机关，令九枚机关全部点亮。','阵','机关城的核心重新开始转动。','armor',0.04],
 [1,'古阵演兵','route','从左下兵营出发，沿亮格行军到右上主帐。每步只走相邻一格。','兵','古阵认你为主，一道军魂护住周身。','hp',30],
 [1,'驼铃寻路','sequence','沙暴遮住天日。记住四声驼铃的顺序，寻回商队。','东,南,西,北,星,沙','商队平安走出沙暴，赠你路资。','stones',70],
 [1,'流沙夺宝','risk','沙下露出宝库。每深入一次，宝物更多，塌陷风险也更高。','砂','你带着战场遗宝冲出沙坑。','stones',30],
 [1,'军需旧铺','trade','守铺傀儡仍按千年前的价目售卖军需。','止血散（15）|护军符（35）|旧将兵器（55）','傀儡郑重记下一笔早已无人查验的账。','stones',45],
 [1,'铸剑余火','timing','炉火仅剩一线。趁游标进入金色区域，挥锤成器。','炉','余火重燃，一柄旧兵器焕发生机。','item',2],
 [1,'星盘校准','memory','星盘上三颗真星闪烁。记住它们的位置，避开陨星。','星,辰,斗','星光指明前路，机缘随之而来。','luck',3],
 [1,'破旗招魂','choice','残旗中藏着不愿散去的军魂。','献祭灵石（20）|以血祭旗（损失 10% 气血）|向英魂行礼','军魂终于放下长戈，留下一道护佑。','armor',0.04],
 [1,'沙蝎猎场','catch','沙蝎藏在九处洞穴。趁其露头点击，连续捕获五只。','蝎','猎场守人把赏金交给了你。','stones',65],
 [1,'将军遗策','riddle','遗策问：孤军断粮，敌势正盛，应如何行？','退守待援|孤注一掷|弃甲争宝','将军残影点头，授你守心之法。','attr',3],
 [2,'忘川渡魂','route','引魂灯只能照亮相邻的岸石。从左下渡口走到右上彼岸。','渡','游魂抵达彼岸，向你郑重道谢。','luck',3],
 [2,'幽灯续火','timing','魂火将熄。在金色区域停下游标，续上最后一盏灯。','灯','长街灯火相连，照出归途。','gdmg',0.1],
 [2,'鬼市辨真','memory','摊主给你看三件真货的位置。翻牌后记住它们，别碰赝品。','玉,骨,珠','鬼商失去笑意，却仍守约交出宝物。','item',2],
 [2,'判官问名','riddle','判官问：何人不在生死簿中？','尚未出生之人|富贵之人|持剑之人','判官合上册页，准你带走一笔阴德。','attr',3],
 [2,'阴阳天平','balance','生魂与死气失衡。五次以内将天平调到 45～55。','衡','阴阳回到平衡，护体灵气愈发凝实。','armor',0.045],
 [2,'镇魂封印','pipes','九枚封印熄灭。点一枚会翻转十字相邻封印，令它们全部亮起。','封','封印闭合，怨念化为清气。','hp',35],
 [2,'无常步法','sequence','无常在石板上踏出四步。记住顺序，依样而行。','生,死,阴,阳,归,去','你踏过阴阳交界，身法更轻。','spd',0.07],
 [2,'彼岸采花','risk','彼岸花越深越艳。继续采摘能积攒属性点，迷失则失去本次收获。','花','你循着心中的灯，走出了花海。','attr',1],
 [2,'旧梦还愿','choice','老妇守着一盏灯，等一个永远不会归来的人。','买下纸灯（20 灵石）|分出心血（损失 10% 气血）|陪她听完故事','旧梦散去，灯中留下一份温柔的祝福。','heal',0.8],
 [2,'冥河捞星','catch','星屑在冥河中闪动。点击亮起的位置，捞起五颗星屑。','星','星屑聚成一块温暖的灵石。','stones',85],
 [2,'阴市契约','trade','鬼商只收现付灵石，不欠来世之债。','还魂露（15）|镇魂佩（35）|冥王宝匣（55）','契约焚尽，货物安然留在你的手中。','stones',55],
 [2,'轮回井影','riddle','井中倒影问：若可重来，何物能由你亲手改变？','此刻的选择|过去的出生|他人的心念','倒影化作你自己，向你递来新的可能。','attr',4]
];
const perRegion=[0,0,0];for(const row of eventRows){const[ch,title,mode,story,symbols,ending,reward,amount]=row;ATLAS_EVENTS.push({id:'region'+ch+'_'+perRegion[ch]++,ch,title,mode,story,symbols,ending,reward,amount});}
const modeNames={sequence:'听音记序',pipes:'机关连阵',riddle:'问道解谜',memory:'辨识记忆',balance:'调息平衡',choice:'取舍抉择',catch:'追踪捕获',route:'择路前行',timing:'时机掌握',trade:'以物易缘',risk:'进退取舍'};
function eventIllustration(e){return `<div class="event-art"><div class="event-label"><b>${e.title}</b><span>${REGIONS[e.ch].name} · ${modeNames[e.mode]}</span></div><svg viewBox="0 0 150 150" fill="none" stroke="#dac592" stroke-width="1.5"><circle cx="75" cy="74" r="52" opacity=".3"/><circle cx="75" cy="74" r="42" stroke-dasharray="3 8"/><path d="M30 120L75 20L120 120M44 90H106M57 62H93" opacity=".5"/><path d="M75 26L84 62L114 75L84 84L75 123L66 84L36 75L66 62Z" fill="#aac9b222"/><text x="75" y="87" text-anchor="middle" fill="#eee0b8" stroke="none" font-family="KaiTi" font-size="34">${e.symbols.split(/[|,]/)[0].slice(0,1)}</text></svg></div>`;}
function grantEncounter(e,mult=1){const n=e.amount*mult;let text='';switch(e.reward){case'attr':P.attrPts+=Math.max(1,Math.round(n));text=`属性点 +${Math.max(1,Math.round(n))}`;break;case'heal':heal(P.st.maxHp*Math.min(1,n));text=`回复 ${Math.round(Math.min(1,n)*100)}% 气血`;break;case'item':text=addToBag(genItem(null,Math.min(4,e.amount+Math.floor(mult-1)),RUN.ch));break;case'xp':gainXp(P.xpNext*.65);text='获得大量修为';break;case'stones':P.stones+=Math.round(n*(RUN.ch+1));text=`灵石 +${Math.round(n*(RUN.ch+1))}`;break;default:bonus(e.reward,n);text=e.reward==='hp'?`气血上限 +${Math.round(n)}`:e.reward==='luck'?`机缘 +${n}`:`${{wdmg:'兵器伤害',gdmg:'功法伤害',armor:'减伤',spd:'移速'}[e.reward]} +${Math.round(n*100)}%`;}
  return text;
}
function openAtlasEvent(node){
  const candidates=ATLAS_EVENTS.filter(e=>e.ch===RUN.ch),seen=new Set(P.journal||[]);let e=candidates.find(e=>e.id===node.eventId&&!seen.has(e.id))||pick(candidates.filter(e=>!seen.has(e.id)).length?candidates.filter(e=>!seen.has(e.id)):candidates);
  state='mev';MEV={node:node.id,event:e,phase:'intro',step:0,mistakes:0,energy:randi(18,32),moves:0,score:0,seq:[],picked:[],target:0,cells:[],path:[6],time:0,needle:0,done:false,act(k){atlasAct(k);},tick(dt){if(state!=='mev'||this.done)return;this.time+=dt;if(this.phase==='watch'&&this.time>3){this.phase='solve';this.time=0;renderEncounter();}if(this.phase==='timing'){this.needle=(Math.sin(this.time*2.4)+1)/2;const bar=$('atlas-needle');if(bar)bar.style.left=(this.needle*100)+'%';}}};
  renderEncounter();
}
function renderEncounter(){const m=MEV;if(!m||!m.event)return;const e=m.event;let body='';const buttons=(labels)=>`<div class="actions">${labels.map(([k,t])=>btn('mev',t,k,'ghost')).join('')}</div>`;
  if(m.phase==='intro')body=buttons([['start','开始探索'],['leave','绕路离开']]);
  else if(m.phase==='result')body=`<div class="notice">${m.result}</div><div class="actions">${btn('atlas-finish','继续前行',m.node)}</div>`;
  else switch(e.mode){
    case'sequence':{const symbols=e.symbols.split(',');body=m.phase==='watch'?`<p class="sub">记住顺序：${m.seq.map(i=>symbols[i]).join(' → ')}</p><p class="help">3 秒后开始作答</p>`:`<p class="sub">已奏 ${m.step}/${m.seq.length} · 可错 ${2-m.mistakes} 次</p><div class="puzzle-grid">${symbols.map((s,i)=>btn('mev',s,'cell:'+i,'ghost')).join('')}</div>`;break;}
    case'memory':body=`<p class="sub">${m.phase==='watch'?'记住金色格子，3 秒后翻面':`已找到 ${m.score}/3 · 失误 ${m.mistakes}/2`}</p><div class="puzzle-grid">${Array.from({length:9},(_,i)=>`<button data-act="mev" data-k="cell:${i}" ${m.phase==='watch'||m.picked.includes(i)?'disabled':''} class="${(m.phase==='watch'&&m.seq.includes(i))||m.picked.includes(i)?'lit':''}">${m.phase==='watch'&&m.seq.includes(i)?e.symbols.split(',')[m.seq.indexOf(i)]||'真':m.picked.includes(i)?'✓':'？'}</button>`).join('')}</div>`;break;
    case'pipes':body=`<p class="sub">${m.cells.filter(Boolean).length}/9 已亮 · ${18-m.moves} 步可用</p><div class="puzzle-grid">${m.cells.map((v,i)=>`<button data-act="mev" data-k="cell:${i}" class="${v?'lit':''}">${v?'✦':'·'}</button>`).join('')}</div>`;break;
    case'route':body=`<p class="sub">沿亮格移动 · 当前位置 ${m.path.at(-1)+1}</p><div class="puzzle-grid">${Array.from({length:9},(_,i)=>`<button data-act="mev" data-k="cell:${i}" class="${m.seq.includes(i)?'lit':''}">${m.path.at(-1)===i?'你':i===2?'终':m.seq.includes(i)?'·':'山'}</button>`).join('')}</div>`;break;
    case'riddle':body=`<div class="vlist">${m.answers.map((a,i)=>btn('mev',a.text,'answer:'+i,'ghost')).join('')}</div>`;break;
    case'balance':body=`<p class="sub">${m.energy} / 100 · 目标 45～55 · 剩余 ${5-m.moves} 步</p><div class="event-progress"><i style="width:${m.energy}%"></i></div>${buttons([['adjust:-13','缓吐 −13'],['adjust:9','轻纳 +9'],['adjust:21','深纳 +21'],['settle','收功']])}`;break;
    case'choice':body=`<div class="vlist">${e.symbols.split('|').map((t,i)=>btn('mev',t,'choice:'+i,'ghost',i===0&&P.stones<20)).join('')}</div>`;break;
    case'catch':body=`<p class="sub">捕获 ${m.score}/5 · 失误 ${m.mistakes}/3</p><div class="puzzle-grid">${Array.from({length:9},(_,i)=>`<button data-act="mev" data-k="cell:${i}" class="${i===m.target?'lit':''}">${i===m.target?e.symbols:'·'}</button>`).join('')}</div>`;break;
    case'timing':body=`<div class="gauge"><span class="zg" style="left:35%;width:30%"></span><span class="zp" style="left:43%;width:14%"></span><span id="atlas-needle" class="needle"></span></div><p class="help">绿色范围可成，金色范围收获更佳 · 剩余 ${3-m.mistakes} 次</p>${buttons([['stop','此刻出手']])}`;break;
    case'trade':body=`<p class="sub">现有灵石 ${P.stones}</p><div class="vlist">${e.symbols.split('|').map((t,i)=>btn('mev',t+[' · 回复 45% 气血',' · 属性点 +2',' · 获得稀有装备'][i],'trade:'+i,'ghost',P.stones<[15,35,55][i])).join('')}</div>`;break;
    case'risk':body=`<p class="sub">已获得 ${m.score} 份收获 · 下次成功率 ${Math.round(Math.max(.25,.95-m.score*.15)*100)}%</p><div class="actions">${btn('mev','再前进一步','risk','red')}${btn('mev','收手带走','bank','ghost',m.score===0)}</div>`;break;
  }
  showOverlay(`<div class="panel" style="max-width:800px"><p class="eyebrow">ENCOUNTER / ${REGIONS[e.ch].name}</p>${eventIllustration(e)}<p class="story">${e.story}</p>${body}${!['intro','result'].includes(m.phase)?`<div class="actions">${btn('mev','放弃本次探索','leave','ghost sm')}</div>`:''}<p class="help">完成后点击「继续前行」回到地图，即可自动保存收获。</p></div>`);
}
function encounterResult(success,text='',mult=1){const m=MEV;if(!m||m.done)return;m.done=true;m.phase='result';P.journal=P.journal||[];if(!P.journal.includes(m.event.id))P.journal.push(m.event.id);m.result=(success?m.event.ending+' '+grantEncounter(m.event,mult):text||'这一次机缘未成。你收拾心情，继续前行。');sfx(success?'chest':'fail');renderEncounter();}
function flipCell(a,i){for(const j of [i,i-3,i+3,i%3>0?i-1:-1,i%3<2?i+1:-1])if(j>=0&&j<9)a[j]=!a[j];}
function atlasAct(k){const m=MEV;if(!m||!m.event||m.done)return;const e=m.event;
  if(k==='leave')return encounterResult(false,'你记下此地风物，决定继续赶路。');
  if(k==='start'){
    m.time=0;m.phase='solve';if(e.mode==='sequence'){m.seq=Array.from({length:e.ch===0&&e.id.endsWith('_0')?3:4},()=>randi(0,5));m.phase='watch';}
    if(e.mode==='memory'){m.seq=shuffle([0,1,2,3,4,5,6,7,8]).slice(0,3);m.phase='watch';}
    if(e.mode==='pipes'){m.cells=Array(9).fill(true);for(const i of shuffle([0,1,2,3,4,5,6,7,8]).slice(0,4))flipCell(m.cells,i);}
    if(e.mode==='route')m.seq=pick([[6,3,4,1,2],[6,7,4,5,2],[6,3,0,1,2]]);
    if(e.mode==='riddle')m.answers=shuffle(e.symbols.split('|').map((text,i)=>({text,correct:i===0})));
    if(e.mode==='catch')m.target=randi(0,8);if(e.mode==='timing')m.phase='timing';return renderEncounter();
  }
  if(m.phase==='watch')return;
  if(k.startsWith('cell:')){const i=+k.slice(5);if(!Number.isInteger(i)||i<0||i>8)return;
    if(e.mode==='sequence'){if(i===m.seq[m.step]){m.step++;sfx('pick');if(m.step===m.seq.length)return encounterResult(true);}else if(++m.mistakes>=2)return encounterResult(false);}
    if(e.mode==='memory'){if(m.picked.includes(i))return;if(m.seq.includes(i)){m.picked.push(i);m.score++;if(m.score===3)return encounterResult(true);}else if(++m.mistakes>=2)return encounterResult(false);}
    if(e.mode==='pipes'){flipCell(m.cells,i);m.moves++;if(m.cells.every(Boolean))return encounterResult(true);if(m.moves>=18)return encounterResult(false);}
    if(e.mode==='route'){const current=m.path.at(-1),adj=Math.abs(Math.floor(current/3)-Math.floor(i/3))+Math.abs(current%3-i%3)===1;if(!adj||!m.seq.includes(i))return toast('只能移动到相邻的亮格。');m.path.push(i);if(i===2)return encounterResult(true);}
    if(e.mode==='catch'){if(i===m.target){if(++m.score===5)return encounterResult(true);m.target=(m.target+randi(1,8))%9;sfx('pick');}else if(++m.mistakes>=3)return encounterResult(false);}
  }else if(k.startsWith('answer:'))return encounterResult(!!m.answers[+k.slice(7)]?.correct);
  else if(k.startsWith('adjust:')){if(m.moves>=5)return;const d=+k.slice(7);if(![-13,9,21].includes(d))return;m.energy=Math.max(0,Math.min(100,m.energy+d));m.moves++;if(m.energy>=45&&m.energy<=55)return encounterResult(true);if(m.moves>=5)return encounterResult(false);}
  else if(k==='settle')return encounterResult(m.energy>=45&&m.energy<=55);
  else if(k.startsWith('choice:')){const i=+k.slice(7);if(i===0){if(P.stones<20)return;P.stones-=20;}else if(i===1)hpCost(P.st.maxHp*.1);return encounterResult(true,'',i===2?.5:1);}
  else if(k==='stop'&&e.mode==='timing'){if(m.needle>=.35&&m.needle<=.65)return encounterResult(true,'',m.needle>=.43&&m.needle<=.57?1.5:1);if(++m.mistakes>=3)return encounterResult(false);}
  else if(k.startsWith('trade:')){const i=+k.slice(6),cost=[15,35,55][i];if(!cost||P.stones<cost)return;P.stones-=cost;const reward=i===0?(heal(P.st.maxHp*.45),'回复 45% 气血'):i===1?(P.attrPts+=2,'属性点 +2'):addToBag(genItem(null,2,RUN.ch));encounterResult(false,e.ending+' '+reward);return;}
  else if(k==='risk'){if(Math.random()<Math.max(.25,.95-m.score*.15)){m.score++;sfx('pick');}else{hpCost(P.st.maxHp*.12);return encounterResult(false,'探索失手，本次收获散去，气血 -12%。');}}
  else if(k==='bank'&&m.score>0)return encounterResult(true,'',m.score);
  renderEncounter();
}
function showJournal(){const prev=state;bookReturn=()=>prev==='title'?showTitle():showMap();state='journal';showOverlay(`<div class="panel"><p class="eyebrow">A FIELD GUIDE TO CHANCE</p><h2>山海奇遇录</h2><p class="sub">36 则地域奇遇 · 11 种交互方式 · ${P?.journal?.length||0} 则已见闻</p><p class="help">在地图的奇遇节点探索。每章优先遇见未体验的奇遇，不同路线带来不同见闻。</p>${REGIONS.map((r,ch)=>`<h3>${r.name} · 12 则</h3><div class="codex-grid">${ATLAS_EVENTS.filter(e=>e.ch===ch).map(e=>`<article class="codex-entry"><h3>${e.title}</h3><small>${modeNames[e.mode]}${P?.journal?.includes(e.id)?' · 已见闻':''}</small><p>${e.story}</p></article>`).join('')}</div>`).join('')}<div class="actions">${btn('journalback','返回',null,'ghost')}</div></div>`);}

/* Extension event routing: capture keeps original actions intact. */
overlay.addEventListener('click',async ev=>{const b=ev.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,k=b.dataset.k;
  const custom=['savehub','saveback','export-save','copy-save','preview-import','pick-save','confirm-import','region','journal','journalback','fast-toggle','atlas-finish','continue','new-confirm'];
  if(!custom.includes(a)){
    if(a==='mev'&&MEV?.event){ev.stopImmediatePropagation();audioInit();MEV.act(k);return;}
    setTimeout(()=>{if(P&&RUN&&!inEncounter&&['map','bag','attr','skills'].includes(state))captureMap();},0);return;
  }
  ev.stopImmediatePropagation();audioInit();
  if(a==='continue'){if(!loadRun())showTitle();}
  else if(a==='new-confirm'){showOverlay(`<div class="panel"><h2>开启新的轮回？</h2><p class="story">当前这一世的进度会在入山时被替换。轮回点和已解锁宗门会保留。建议先备份。</p><div class="actions">${btn('setup','选择宗门',null,'red')}${btn('savehub','先备份',null,'ghost')}${btn('title','返回',null,'ghost')}</div></div>`);}
  else if(a==='savehub')showSaveHub();else if(a==='saveback'){importCandidate=null;saveReturn?.();}
  else if(a==='export-save'){download('御剑问仙-存档-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(envelope(),null,2));toast('已请求下载备份；微信不支持时请使用存档码。');}
  else if(a==='copy-save'){const code=await compactCode();if(!$('export-code'))return;$('export-code').value=code;$('export-code').focus();$('export-code').select();try{await navigator.clipboard.writeText(code);toast('存档码已复制，请粘贴到备忘录妥善保存。');}catch(e){toast('存档码已生成，请长按文本框全选并复制。');}}
  else if(a==='preview-import')previewImport();else if(a==='pick-save')$('save-file').click();
  else if(a==='confirm-import'&&importCandidate){applySave(importCandidate);persist();importCandidate=null;P=null;RUN=null;STAGE=null;MEV=null;showTitle();toast('存档已恢复，点击「继续修行」。');}
  else if(a==='region'){mapView=+k;showMap();}else if(a==='journal')showJournal();else if(a==='journalback')bookReturn?.();
  else if(a==='fast-toggle'){settings.fast=!settings.fast;persist();showMap();toast(settings.fast?'迅行模式开启：普通关以三轮兽潮为目标。':'标准模式开启：保留计时，也能按 F 提前迎战。');}
  else if(a==='atlas-finish'){if(!MEV?.done||k!==MEV.node)return;const node=MEV.node;MEV=null;if(pendingLv>0)openLevelUp(()=>completeNode(node));else completeNode(node);}
},true);

/* Painted character and creature atlas, embedded for sharing a single HTML. */
const spriteAtlas=new Image();deferBattleArt(spriteAtlas,'assets/characters.webp');
function paintSprite(cell,x,y,size,flip=false,bob=0){if(!spriteAtlas.complete||!spriteAtlas.naturalWidth)return false;const sw=spriteAtlas.naturalWidth/4,sh=spriteAtlas.naturalHeight/3;ctx.save();ctx.translate(x,y+bob);if(flip)ctx.scale(-1,1);ctx.drawImage(spriteAtlas,(cell%4)*sw,Math.floor(cell/4)*sh,sw,sh,-size/2,-size*.66,size,size*sh/sw);ctx.restore();return true;}
const vectorPlayer=drawPlayer;
drawPlayer=function(){if(!spriteAtlas.complete||!spriteAtlas.naturalWidth)return vectorPlayer();const c=ctx;c.save();c.fillStyle='#0006';c.beginPath();c.ellipse(P.x,P.y+10,19,7,0,0,7);c.fill();c.strokeStyle=C[SECTS[P.sect].robe]||C.jade;c.globalAlpha=.7;c.lineWidth=1.3;c.beginPath();c.ellipse(P.x,P.y+10,26,10,0,0,7);c.stroke();c.globalAlpha=P.inv>0&&Math.floor(P.inv*15)%2===0?.5:1;paintSprite(0,P.x,P.y,83,Math.cos(P.faceA)<0,Math.sin(P.walk*10)*1.7);c.globalAlpha=1;if(P.atkT>0&&P.eq.weapon)drawHeld(P.eq.weapon.type,P.x+7,P.y,P.atkA,true);c.fillStyle='#092024';c.fillRect(P.x-19,P.y+19,38,4);c.fillStyle=P.hp/P.st.maxHp<.3?C.cinnabar:C.jade;c.fillRect(P.x-19,P.y+19,38*Math.max(0,P.hp/P.st.maxHp),4);c.restore();};
const vectorEnemy=drawEnemy;
drawEnemy=function(e){const sprite={imp:1,wolf:2,hound:2,golem:3,tree:4,skel:5,archer:5,armorcorpse:5,ghost:6,zombie:5,wuchang:6,bull:3,bear:3,fox:8,general:9,drought:9,demon:7}[e.skin];if(sprite===undefined||!spriteAtlas.complete||!spriteAtlas.naturalWidth)return vectorEnemy(e);const c=ctx;c.save();const size=Math.max(46,e.r*(e.boss?4.4:4));c.fillStyle='#0005';c.beginPath();c.ellipse(e.x,e.y+e.r*.6,e.r,e.r*.34,0,0,7);c.fill();if(e.boss||e.elite){c.strokeStyle=e.boss?C.cinnabar:C.gold;c.globalAlpha=.65;c.lineWidth=2;c.beginPath();c.ellipse(e.x,e.y+e.r*.6,e.r*1.4,e.r*.7,0,0,7);c.stroke();c.globalAlpha=1;}if(e.flash>0)c.globalAlpha=.55;paintSprite(sprite,e.x,e.y,size,P.x<e.x,Math.sin(time*7+e.wob)*1.5);c.globalAlpha=1;if(e.hp<e.maxHp){c.fillStyle='#061d24';c.fillRect(e.x-17,e.y-e.r-20,34,3);c.fillStyle=e.boss?C.cinnabar:C.gold;c.fillRect(e.x-17,e.y-e.r-20,34*Math.max(0,e.hp/e.maxHp),3);}if(e.boss&&!e.bossV7&&e.cc<.6&&e.charge<=0){const a=Math.atan2(P.y-e.y,P.x-e.x);c.strokeStyle='#f69771';c.lineWidth=7;c.globalAlpha=.55;c.beginPath();c.moveTo(e.x,e.y);c.lineTo(e.x+Math.cos(a)*200,e.y+Math.sin(a)*200);c.stroke();}c.restore();};
const vectorBamboo=groundBamboo;groundBamboo=function(x,y,h,h2){if(h>.38&&h<.55&&paintSprite(10,x,y,145,false))return;vectorBamboo(x,y,h,h2);};
const vectorUnder=groundUnder;groundUnder=function(x,y,h,h2){if(h>.62&&h<.7&&paintSprite(11,x,y,110,false))return;vectorUnder(x,y,h,h2);};

/* Growth balance: bounded stacking, effective-damage lifesteal, readable hazards. */
const soft=(value,knee,limit)=>value<=knee?value:knee+(limit-knee)*(1-Math.exp(-(value-knee)/(limit-knee)));
const baseRecalc=recalc;
recalc=function(){const hpBefore=P?.hp;const hadStats=!!P?.st;baseRecalc();const s=P.st,b=s.raw;
  s.dmg=1+soft(Math.max(0,b.dmg),.5,1.4);s.wMul=1+soft(Math.max(0,b.wdmg),.4,1.1);s.gMul=1+soft(Math.max(0,b.gdmg),.4,1.1);
  s.armorMul=1-soft(Math.max(0,b.armor),.25,.55);s.dodge=soft(Math.max(0,b.dodge),.1,.3);s.crit=soft(Math.max(0,b.crit+b.luck*.0015),.2,.5);
  s.cdMul=1-soft(Math.max(0,b.cd),.2,.4);s.area=1+soft(Math.max(0,b.area),.25,.7);s.lifesteal=soft(Math.max(0,b.lifesteal),.015,.045);s.healMul=1+soft(Math.max(0,b.heal),.3,.65);
  s.regen=Math.min(s.regen,s.maxHp*.004,1.8);s.critMul=Math.min(s.critMul,2.1);s.xpMul=1+soft(Math.max(0,b.xp),.4,1.2);s.petMul=1+soft(Math.max(0,b.pet),.6,1.4);s.speed=Math.min(s.speed,280);
  if(hadStats)P.hp=Math.min(hpBefore,s.maxHp);
};
dmgFactor=function(cat){const raw=P.st.raw;let m=1+soft(Math.max(0,raw.dmg)+(cat==='w'?Math.max(0,raw.wdmg):cat==='g'?Math.max(0,raw.gdmg):0),.6,1.8);if(P.st.body)m*=1+.15*P.hp/P.st.maxHp;if(P.st.soul)m*=1+Math.min(.2,P.soulKills*.00015);return m;};
SECTS.jingang.perk='气血 +60，减伤 +15%，高气血最多额外增伤 15%';SECTS.youming.perk='斩妖积累魂力，额外伤害最多 +20%，击杀有几率回血';
const baseHeal=heal;
heal=function(n,show){if(state==='play'&&STAGE&&!show){const allowed=Math.max(0,P.healCredit||0);const actual=Math.min(n*P.st.healMul,allowed);P.healCredit=allowed-actual;return baseHeal(actual/P.st.healMul,show);}return baseHeal(n,show);};
const baseHit=hit;
hit=function(e,dmg,sx,sy,kb,cat,eff){if(e.dead)return;const before=e.hp,ls=P.st.lifesteal;let proposed=dmg;
  if(e.boss||e.guardian){const slot=Math.floor(STAGE.clock||0);if(e.burstSlot!==slot){e.burstSlot=slot;e.burstUsed=0;}const exposed=((STAGE.clock||0)%9)>=6;const budget=e.maxHp*(exposed?.16:.08);const remaining=Math.max(0,budget-(e.burstUsed||0));if(remaining<=0)return;proposed=Math.min(proposed,remaining/(Math.max(1,dmgFactor(cat))*P.st.critMul*1.1));}
  P.st.lifesteal=0;try{baseHit(e,proposed,sx,sy,kb,cat,eff);}finally{P.st.lifesteal=ls;}
  const actual=Math.min(before,Math.max(0,before-e.hp));if(e.boss||e.guardian)e.burstUsed=(e.burstUsed||0)+actual;if(ls&&actual>0)heal(actual*ls*.5);
};
const baseUpdate=update;
update=function(dt){if(!STAGE)return;P.healCredit=Math.min(Math.min(6,P.st.maxHp*.012),(P.healCredit||0)+Math.min(6,P.st.maxHp*.012)*dt);baseUpdate(dt);};
const paceStage=updStage;
updStage=function(dt){const s=STAGE;paceStage(dt);if(!STAGE||state!=='play'||s.done)return;s.telegraphs=s.telegraphs||[];s.hazardAt??=14;
  if(s.clock>=s.hazardAt&&!enemies.some(e=>e.bossV7&&!e.dead)){s.hazardAt=s.clock+Math.max(4.5,7-s.ch*.7);s.telegraphs.push({x:P.x,y:P.y,r:65+s.ch*5,t:0,dur:1.45});if(!s.warnedHazard){s.warnedHazard=true;banner('妖气锁定 · 离开红圈');}}
  for(const h of s.telegraphs){h.t+=dt;if(h.t>=h.dur&&!h.done){h.done=true;fx.push({k:'boom',x:h.x,y:h.y,r:h.r,t:0,dur:.5});if(d2(P,h)<(h.r+P.r*.5)**2){const armor=P.st.armorMul,dodge=P.st.dodge;P.st.armorMul=1;P.st.dodge=0;try{hurt(P.st.maxHp*.22);}finally{P.st.armorMul=armor;P.st.dodge=dodge;}if(!STAGE||state!=='play')return;}}}
  s.telegraphs=s.telegraphs.filter(h=>!h.done);
};
const paintedGround=drawGround;
drawGround=function(cx,cy,scene){paintedGround(cx,cy,scene);if(!STAGE?.telegraphs)return;const c=ctx;c.save();for(const h of STAGE.telegraphs){const k=Math.min(1,h.t/h.dur);c.fillStyle=`rgba(228,100,73,${.08+.12*k})`;c.strokeStyle='#f5a383';c.lineWidth=2;c.beginPath();c.arc(h.x,h.y,h.r,0,7);c.fill();c.stroke();c.fillStyle='#ef886b';c.globalAlpha=.24;c.beginPath();c.arc(h.x,h.y,h.r*k,0,7);c.fill();c.globalAlpha=1;c.strokeStyle='#ffe1af';c.beginPath();c.moveTo(h.x-9,h.y);c.lineTo(h.x+9,h.y);c.moveTo(h.x,h.y-9);c.lineTo(h.x,h.y+9);c.stroke();}c.restore();};
const balancedStats=statPanel;statPanel=function(){return balancedStats()+`<div class="notice"><b>成长规则</b>：高额属性收益递减。减伤上限 55%，闪避 30%，冷却缩减 40%，暴击 50%。伤害与兵器／功法加成合并计算；吸血按有效伤害结算，战斗治疗每秒最多回复 1.2% 气血（上限 6），自然回复另计。更换装备或心法不会免费回血。<br><b>走位提示</b>：红圈锁定 1.45 秒后落雷，命中损失 22% 最大气血，不受减伤和闪避属性影响。离开红圈即可躲开。首领每 9 秒露出 3 秒破绽，护体罡气抑制瞬间秒杀。</div>`;};

/* Loadout management: store passive levels, swap on map or in paused combat. */
let manualBack=null,swapTarget=null;
function backToPause(){state='play';pause();}
function persistLoadout(){if(STAGE){const prev=state;state='pause';captureBattle();state=prev;}else if(!inEncounter)captureMap();updSkillsHud();}
function refreshEvolution(){P.unboundEvo=P.unboundEvo||{};for(const k of ACTIVE){if(P.evo[k]&&!P.sk[SK[k].evo.pair]){P.unboundEvo[k]=true;delete P.evo[k];}if(P.unboundEvo[k]&&P.sk[SK[k].evo.pair]){P.evo[k]=true;delete P.unboundEvo[k];}}if(P.sk.sword&&STAGE){swords=[];syncSwords();}recalc();}
function showManuals(back){if(back)manualBack=back;state='manuals';P.manualArchive=P.manualArchive||{};const equipped=Object.keys(P.sk).filter(k=>SK[k].cat==='p');const stored=Object.keys(P.manualArchive).filter(k=>P.manualArchive[k]>0);
  showOverlay(`<div class="panel"><p class="eyebrow">CULTIVATION / LOADOUT</p><h2>心法行箧</h2><p class="sub">已装备 ${equipped.length}/${MAX_PASSIVE} · 学过的重数永久保留在本轮回内</p><div class="notice">卸下心法后，其属性和对应进化会暂停生效；重新装备即可恢复。六格已满时，先选择一本收纳心法，再选择要替换的槽位。卸下一本还能腾出位置，在后续突破时学习新的心法。战斗中调整会暂停时间，返回后继续。</div><h3>${swapTarget?'选择被替换的心法 → '+SK[swapTarget].name:'当前装备'}</h3><div class="picks">${equipped.map(k=>`<div class="pickc"><b>${SK[k].name} · ${P.sk[k]} 重</b><span>${SK[k].desc()}（每重）</span>${btn(swapTarget?'manual-swap':'manual-off',swapTarget?'替换此心法':'卸下收纳',k,'ghost sm')}</div>`).join('')||'<p class="help">尚未装备心法。</p>'}</div><h3>已收纳</h3><div class="picks">${stored.map(k=>`<div class="pickc"><b>${SK[k].name} · ${P.manualArchive[k]} 重</b><span>${SK[k].desc()}（每重）</span>${btn('manual-on',equipped.length>=MAX_PASSIVE?'选择替换':'装备心法',k,'sm')}</div>`).join('')||'<p class="help">卸下的心法会保存在这里，不会丢失重数。</p>'}</div><div class="actions">${btn('manual-back','返回',null,'ghost')}${swapTarget?btn('manual-cancel','取消替换',null,'ghost'):''}</div></div>`);
}
function manualAction(a,k){P.manualArchive=P.manualArchive||{};if(a==='manual-off'&&SK[k]?.cat==='p'&&P.sk[k]){P.manualArchive[k]=P.sk[k];delete P.sk[k];}
  else if(a==='manual-on'&&P.manualArchive[k]){if(passiveCount()>=MAX_PASSIVE){swapTarget=k;return showManuals();}P.sk[k]=P.manualArchive[k];delete P.manualArchive[k];}
  else if(a==='manual-swap'&&swapTarget&&P.manualArchive[swapTarget]&&SK[k]?.cat==='p'&&P.sk[k]){P.manualArchive[k]=P.sk[k];delete P.sk[k];P.sk[swapTarget]=P.manualArchive[swapTarget];delete P.manualArchive[swapTarget];swapTarget=null;}
  else return;refreshEvolution();persistLoadout();showManuals();
}
const baseAddSkill=addSkill;addSkill=function(k,n){if(SK[k]?.cat==='p'&&!P.sk[k]&&P.manualArchive?.[k]){if(passiveCount()>=MAX_PASSIVE)return 0;const archived=P.manualArchive[k];delete P.manualArchive[k];P.sk[k]=archived;refreshEvolution();}const result=baseAddSkill(k,n);if(P.unboundEvo)refreshEvolution();return result;};
const baseCanTake=canTake;canTake=function(k){if(SK[k]?.cat==='p'&&!P.sk[k]&&P.manualArchive?.[k]>=SK[k].max)return false;return baseCanTake(k);};
const pauseWithSave=pause;pause=function(){pauseWithSave();if(state==='pause'){overlay.querySelector('.actions').insertAdjacentHTML('beforeend',btn('combat-bag','行囊 · 换装备',null,'ghost')+btn('manual-open','调整心法',null,'ghost'));overlay.querySelector('.panel').insertAdjacentHTML('beforeend','<p class="help">B 打开行囊 · 心法可卸下重配 · 离开红圈躲避落雷</p>');}};
const baseShowSkills=showSkills;showSkills=function(back){baseShowSkills(back);overlay.querySelector('.actions').insertAdjacentHTML('afterbegin',btn('manual-open','调整心法',null,'ghost'));};
const baseBagAct=bagAct;bagAct=function(a,k){baseBagAct(a,k);if(['equip','unequip','sell'].includes(a)){if(P.t&&a==='equip')P.t.weapon=Math.max(P.t.weapon||0,.4);persistLoadout();}};
document.addEventListener('keydown',e=>{if(e.code==='KeyB'&&!e.repeat&&['play','pause','map'].includes(state)){e.preventDefault();if(state==='play')pause();bagSel=null;showBag(STAGE?backToPause:backToMap);}});
const mapWithAtlas=showMap;showMap=function(){mapWithAtlas();overlay.querySelector('.world-top .actions').insertAdjacentHTML('beforeend',btn('manual-open','心法',null,'ghost sm'));};
overlay.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,k=b.dataset.k;if(!['combat-bag','manual-open','manual-back','manual-cancel','manual-on','manual-off','manual-swap'].includes(a))return;e.stopImmediatePropagation();
  if(a==='combat-bag'){bagSel=null;showBag(backToPause);}else if(a==='manual-open'){swapTarget=null;showManuals(STAGE?backToPause:backToMap);}else if(a==='manual-back'){swapTarget=null;manualBack?.();}else if(a==='manual-cancel'){swapTarget=null;showManuals();}else manualAction(a,k);
},true);



/* ================================================================
   PHASE1-ART：美术接口
   单张图：registerArt('键名', 'data:image/webp;base64,...')
   图集：registerAtlas('data:image/webp;base64,...', 列数, 行数, ['键名1','键名2',...])  按从左到右、从上到下的顺序对应格子
   在本段末尾（showTitle() 之前）添加注册代码即可替换矢量画。
   键名清单见《美术需求清单.md》。没有图片时自动使用矢量画，不影响游玩。
   ================================================================ */
/* Battle art v2: rendering-only changes; save schema and combat rules unchanged. */
const monsterArt = new Image(); deferBattleArt(monsterArt,'assets/monsters.webp');
const terrainArt = new Image(); deferBattleArt(terrainArt,'assets/terrain.webp');
const sceneryArt = new Image(); deferBattleArt(sceneryArt,'assets/scenery.webp');
const artSceneIndex={bamboo:0,desert:1,underworld:2};
const artColors={bamboo:['#0d2929','#74d7bd','#dbd0a0'],desert:['#36291e','#efa854','#ffe0a0'],underworld:['#171b30','#9b9dfb','#70e9e0']};
const terrainPatterns={};
let vividCombat=true;
try{vividCombat=localStorage.getItem('yjwx-vivid-combat')!=='off';}catch{}
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function artGlow(x,y,r,col,alpha=.25){const c=ctx;c.save();const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function artRune(x,y,r,col,t=0){const c=ctx;c.save();c.translate(x,y);c.rotate(t);c.strokeStyle=col;c.lineWidth=1.3;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.moveTo(r*.78,0);c.arc(0,0,r*.78,0,Math.PI*2);c.stroke();for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);c.beginPath();c.moveTo(r*.83,-3);c.lineTo(r*.94,-3);c.moveTo(r*.85,2);c.lineTo(r*.92,2);c.stroke();c.restore();}c.restore();}
drawGround=function(cx,cy,scene){
 const c=ctx,colors=artColors[scene]||artColors.bamboo;c.save();if(!hdView.active||!P||!STAGE||MENU_STATES.includes(state)){c.fillStyle=colors[0];c.fillRect(cx,cy,W,H);
 if(terrainArt.complete&&terrainArt.naturalWidth){if(!terrainPatterns[scene]){const tile=document.createElement('canvas');tile.width=1536;tile.height=1536;const tc=tile.getContext('2d');const sw=terrainArt.naturalWidth/3;for(let ty=0;ty<2;ty++)for(let tx=0;tx<2;tx++){tc.save();tc.translate(tx?1536:0,ty?1536:0);tc.scale(tx?-1:1,ty?-1:1);tc.drawImage(terrainArt,(artSceneIndex[scene]||0)*sw,0,sw,terrainArt.naturalHeight,0,0,768,768);tc.restore();}terrainPatterns[scene]=c.createPattern(tile,'repeat');}c.globalAlpha=settings.clearBattle?.2:.43;c.fillStyle=terrainPatterns[scene];c.fillRect(cx,cy,W,H);c.globalAlpha=1;}
 // World-anchored landmarks vary by cell; never scroll with the camera.
 const step=510;
 for(let j=Math.floor(cy/step)-1;j<=Math.ceil((cy+H)/step);j++)for(let i=Math.floor(cx/step)-1;i<=Math.ceil((cx+W)/step);i++){
  const h=hash(i+33,j-12),x=i*step+60+h*260,y=j*step+hash(j+18,i)*260;
  c.save();c.translate(x,y);
  if(sceneryArt.complete&&sceneryArt.naturalWidth){const cell=(artSceneIndex[scene]||0)+(h>.5?3:0),sw=sceneryArt.naturalWidth/3,sh=sceneryArt.naturalHeight/2,size=h>.5?150:230;c.globalAlpha=settings.clearBattle?.28:.82;c.drawImage(sceneryArt,(cell%3)*sw,Math.floor(cell/3)*sh,sw,sh,-size/2,-size*.78,size,size*sh/sw);c.restore();continue;}
  if(h<.32){ // Ancient circular dais with broken paving.
   c.fillStyle=scene==='desert'?'#493824':'#142a31';c.strokeStyle=colors[2]+'40';c.lineWidth=3;c.beginPath();c.ellipse(0,0,108,66,0,0,7);c.fill();c.stroke();c.globalAlpha=.22;artRune(0,0,55,colors[1],Math.PI/8);c.globalAlpha=.5;c.strokeStyle=colors[2];c.lineWidth=1;for(let k=0;k<7;k++){const a=k*.9+h;c.beginPath();c.moveTo(Math.cos(a)*67,Math.sin(a)*40);c.lineTo(Math.cos(a)*100,Math.sin(a)*62);c.stroke();}
  }else if(h<.62){ // Reflecting pools, hot fissures, or soul pools.
   c.fillStyle=scene==='desert'?'#271e1b':'#0a222b';c.strokeStyle=colors[1]+'55';c.lineWidth=2;c.beginPath();c.ellipse(0,0,80,29,h,0,7);c.fill();c.stroke();c.globalAlpha=.24;for(let k=0;k<3;k++){c.beginPath();c.ellipse(k*9-12,0,28+k*14,7+k*5,h,0,Math.PI*1.5);c.stroke();}if(vividCombat)artGlow(0,0,75,colors[1],.1);
  }else{ // Carved waystones with a warm/cold lantern.
   c.fillStyle='#0005';c.beginPath();c.ellipse(10,12,31,12,0,0,7);c.fill();c.fillStyle=scene==='desert'?'#76604a':'#35444c';c.strokeStyle=colors[2]+'70';c.lineWidth=1.5;c.beginPath();c.moveTo(-15,8);c.lineTo(-19,-31);c.lineTo(-9,-49);c.lineTo(12,-43);c.lineTo(20,7);c.closePath();c.fill();c.stroke();c.fillStyle=colors[1];c.globalAlpha=.7;c.fillRect(-3,-32,3,22);c.fillRect(-8,-24,13,2);c.globalAlpha=1;if(vividCombat)artGlow(0,-22,38,colors[1],.2);
  }
  c.restore();
 }
 // A few vegetation silhouettes, rather than repeated dense props.
 for(let j=Math.floor(cy/230);j<Math.ceil((cy+H)/230)+1;j++)for(let i=Math.floor(cx/230);i<Math.ceil((cx+W)/230)+1;i++){
  const h=hash(i+70,j+30);if(h<.82)continue;const x=i*230+h*120,y=j*230+hash(j,i)*130;c.save();c.globalAlpha=.15;c.strokeStyle=colors[1];c.lineWidth=1;for(let k=0;k<5;k++){c.beginPath();c.moveTo(x+k*3,y);c.quadraticCurveTo(x+k*4,y-8,x+k*5-6,y-14-h*7);c.stroke();}c.restore();
 }
 }
 // Enemy danger indicators are drawn LAST, above every terrain layer.
 for(const h of STAGE?.telegraphs||[]){const k=Math.min(1,h.t/h.dur);c.save();c.fillStyle='#f34f372b';c.strokeStyle='#ff765c';c.lineWidth=2.5;c.beginPath();c.arc(h.x,h.y,h.r,0,7);c.fill();c.stroke();c.globalAlpha=.3;c.fillStyle='#ff654c';c.beginPath();c.arc(h.x,h.y,h.r*k,0,7);c.fill();c.globalAlpha=1;artRune(h.x,h.y,h.r*.87,'#ffaf87',quietMotion?0:-time*.4);c.fillStyle='#ffe1b5';c.font='bold 13px sans-serif';c.textAlign='center';c.fillText('避',h.x,h.y+5);c.restore();}
 c.restore();
};
const previousArtEnemy=drawEnemy;
const monsterCells={imp:0,wolf:1,hound:1,golem:2,bear:2,tree:3,skel:4,archer:4,ghost:5,zombie:6,armorcorpse:6,wuchang:7,fox:8,bull:9,general:9,drought:10,demon:11};
drawEnemy=function(e){
 if(!monsterArt.complete||!monsterArt.naturalWidth||monsterCells[e.skin]===undefined)return previousArtEnemy(e);
 const c=ctx,cell=monsterCells[e.skin],sw=monsterArt.naturalWidth/4,sh=monsterArt.naturalHeight/3;
 const size=Math.max(62,e.r*(e.boss?4.5:e.elite?4.1:3.7)),floating=['ghost','wuchang','drought','fox','demon'].includes(e.skin),phase=time*(floating?3:8)+e.wob;
 const bob=quietMotion?0:Math.sin(phase)*(floating?5:2.2),col=e.boss?'#ff9b62':e.elite?'#f4d183':'#78e5d5';
 c.save();c.fillStyle='#0008';c.beginPath();c.ellipse(e.x,e.y+e.r*.65,e.r*1.05,e.r*.36,0,0,7);c.fill();
 if(e.boss||e.elite){c.save();c.globalAlpha=.65;artRune(e.x,e.y,e.r*1.35,col,quietMotion?0:time*.32);c.restore();if(vividCombat)artGlow(e.x,e.y,e.r*1.8,col,.18);}
 if(e.charge>0&&vividCombat){c.save();c.globalAlpha=.19;c.translate(e.x-e.cdx*12,e.y-e.cdy*12);c.drawImage(monsterArt,(cell%4)*sw,Math.floor(cell/4)*sh,sw,sh,-size/2,-size*.69,size,size*sh/sw);c.restore();}
 c.save();c.translate(e.x,e.y+bob);if(P.x>e.x)c.scale(-1,1);if(!quietMotion&&!floating)c.rotate(Math.sin(phase)*.025);if(e.flash>0)c.globalAlpha=.65;if(!hdView.pose(e,size))c.drawImage(monsterArt,(cell%4)*sw,Math.floor(cell/4)*sh,sw,sh,-size/2,-size*.69,size,size*sh/sw);c.restore();
 if(e.slowT>0){c.strokeStyle='#8edfff';c.lineWidth=2;c.beginPath();c.ellipse(e.x,e.y+6,e.r+5,e.r*.5,0,0,7);c.stroke();}
 if(e.stunT>0){c.fillStyle='#ffe1a5';c.font='16px serif';c.textAlign='center';c.fillText('✦',e.x,e.y-size*.57);}
 if(e.hp<e.maxHp||e.boss||e.elite){const w=e.boss?64:34,y=e.y-size*.61;c.fillStyle='#07191de6';c.fillRect(e.x-w/2-1,y-1,w+2,6);c.fillStyle=col;c.fillRect(e.x-w/2,y,w*Math.max(0,e.hp/e.maxHp),4);}
 if(e.boss&&e.cc<.6&&e.charge<=0){const a=Math.atan2(P.y-e.y,P.x-e.x);c.save();c.translate(e.x,e.y);c.rotate(a);c.fillStyle='#ff603a35';c.fillRect(0,-e.r,210,e.r*2);c.strokeStyle='#ff9779';c.lineWidth=2;c.strokeRect(0,-e.r,210,e.r*2);c.restore();}
 c.restore();
};
const artHit=hit;
hit=function(e,...args){const hp=e.hp;artHit(e,...args);if(e.hp>=hp)return;const count=fx.reduce((n,f)=>n+(f.k==='impact'||f.k==='dissolve'),0);if(count<(vividCombat?65:20))fx.push({k:e.dead?'dissolve':'impact',x:e.x,y:e.y-8,t:0,dur:e.dead?.65:.23,r:e.r,a:Math.atan2(e.y-args[2],e.x-args[1]),col:e.dead?'#88e7da':'#ffe6ad',seed:e.wob});};
const artOldFx=drawFx;
drawFx=function(f){
 const c=ctx,k=Math.min(1,f.t/f.dur),fade=1-k;
 if(f.k==='impact'||f.k==='dissolve'){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=fade;c.strokeStyle=f.col;c.fillStyle=f.col;c.lineWidth=1.8;const n=vividCombat?8:4;for(let i=0;i<n;i++){const a=f.seed+i*Math.PI*2/n,r=(f.k==='dissolve'?55:26)*k+3,x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r-(f.k==='dissolve'?k*25:0);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*8*fade,y+Math.sin(a)*8*fade);c.stroke();}if(f.k==='impact'){c.lineWidth=2.5;c.beginPath();c.moveTo(f.x-12*fade,f.y+12*fade);c.lineTo(f.x+12*fade,f.y-12*fade);c.stroke();}c.restore();return;}
 c.save();
 if(vividCombat&&['slash','spin','bolt','boom','slam','thrust'].includes(f.k)){
  c.globalCompositeOperation='lighter';c.globalAlpha=fade*.65;c.strokeStyle=f.k==='boom'?'#ff9548':'#88e9f2';c.lineWidth=8;
  if(f.k==='slash'||f.k==='spin'){const a=f.k==='spin'?f.a0+k*6.28:f.a-(f.arc||2)/2;const end=f.k==='spin'?a+1.8:a+(f.arc||2)*Math.min(1,k*1.6);c.beginPath();c.arc(f.x,f.y,f.r*.85,a,end);c.stroke();c.lineWidth=1.2;c.strokeStyle='#fff3bd';for(let i=0;i<3;i++){c.beginPath();c.arc(f.x,f.y,f.r*(.65+i*.13),a+.1,end);c.stroke();}}
  else if(f.k==='bolt'&&f.pts){c.lineWidth=9;c.globalAlpha=fade*.25;c.beginPath();f.pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();}
  else if(f.k==='boom'||f.k==='slam'){artGlow(f.x,f.y,f.r*1.4,f.k==='boom'?'#ff8b49':'#8ce6e8',fade*.35);c.lineWidth=2;c.beginPath();c.arc(f.x,f.y,f.r*(.4+k),0,7);c.stroke();for(let i=0;i<10;i++){const a=i*.628;const rr=f.r*(.5+k*.7);c.fillStyle='#ffe6ac';c.fillRect(f.x+Math.cos(a)*rr,f.y+Math.sin(a)*rr,3*fade,3*fade);}}
 }
 c.restore();
 if(vividCombat&&(f.k==='boom'||f.k==='slam')){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=fade;c.strokeStyle=f.k==='boom'?'#ffc278':'#bcfff4';c.lineWidth=2.5;c.beginPath();c.arc(f.x,f.y,f.r*(.35+.7*k),0,7);c.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6,rr=f.r*(.2+.65*k),len=f.r*.3*fade;c.save();c.translate(f.x+Math.cos(a)*rr,f.y+Math.sin(a)*rr);c.rotate(a);c.fillStyle=i%2?'#ffe8ae':'#fda76b';c.beginPath();c.moveTo(len,0);c.quadraticCurveTo(-4,-6*fade,-len*.2,0);c.quadraticCurveTo(-4,6*fade,len,0);c.fill();c.restore();}c.restore();return;}
 artOldFx(f);
};
const artOldProjectile=drawProj;
drawProj=function(p){if(vividCombat){const c=ctx,col={fire:'#ffb15e',ice:'#90eaff',qi:'#83f4e1',wind:'#86edbd',arrow:'#f4d6a2'}[p.k]||'#a7e6ed',a=Math.atan2(p.vy||0,p.vx||1);c.save();c.translate(p.x,p.y);c.rotate(a);c.globalCompositeOperation='lighter';const g=c.createLinearGradient(-34,0,8,0);g.addColorStop(0,col+'00');g.addColorStop(1,col);c.strokeStyle=g;c.lineWidth=p.k==='fire'?8:4;c.beginPath();c.moveTo(-34,0);c.lineTo(4,0);c.stroke();c.restore();}artOldProjectile(p);};
const artOldWeather=drawWeather;
drawWeather=function(){artOldWeather();if(!P||!STAGE)return;const c=ctx,col=(artColors[P.scene]||artColors.bamboo)[1];c.save();if(vividCombat){c.globalCompositeOperation='lighter';for(let i=0;i<18;i++){const x=((i*193-P.x*.15+time*(quietMotion?0:5))%W+W)%W,y=((i*137-P.y*.12+Math.sin(time*.4+i)*12)%H+H)%H;c.globalAlpha=.14+.13*Math.sin(time+i);c.fillStyle=col;c.beginPath();c.arc(x,y,1.2+(i%3)*.5,0,7);c.fill();}}c.globalCompositeOperation='source-over';c.globalAlpha=1;const vignette=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.7);vignette.addColorStop(0,'#030d1900');vignette.addColorStop(1,'#030d1955');c.fillStyle=vignette;c.fillRect(0,0,W,H);c.restore();};
const artPause=pause;
pause=function(){artPause();if(state==='pause')overlay.querySelector('.actions')?.insertAdjacentHTML('beforeend',btn('art-toggle',vividCombat?'战斗特效：华丽':'战斗特效：简洁',null,'ghost sm'));};
document.addEventListener('click',e=>{if(e.target.closest('[data-act="art-toggle"]')){vividCombat=!vividCombat;try{localStorage.setItem('yjwx-vivid-combat',vividCombat?'on':'off');}catch{}e.target.closest('button').textContent=vividCombat?'战斗特效：华丽':'战斗特效：简洁';}},true);


const _gptLoadRun = loadRun;
loadRun = function(){
  const ok = _gptLoadRun();
  if (ok && P){ if (!P.cls) P.cls = SECT_DEFAULT_CLS[P.sect] || 'jian'; if (P.prof === undefined) P.prof = null; P.farm = P.farm || 0; P.shield = P.shield || 0; SUMS = []; recalc(); }
  return ok;
};
const _gptPlayer = drawPlayer;
drawPlayer = function(){
  if (!artReady(ARTX['player_' + P.cls])) return _gptPlayer();
  const c = ctx; c.save();
  c.fillStyle = '#0006'; c.beginPath(); c.ellipse(P.x, P.y + 10, 19, 7, 0, 0, 7); c.fill();
  c.globalAlpha = P.inv > 0 && Math.floor(P.inv * 15) % 2 === 0 ? 0.5 : 1;
  artDraw('player_' + P.cls, P.x, P.y + Math.sin(P.walk * 10) * 1.7, 70, Math.cos(P.faceA) < 0);
  c.globalAlpha = 1;
  if (P.atkT > 0 && P.eq.weapon) drawHeld(P.eq.weapon.type, P.x + 7, P.y, P.atkA, true);
  c.fillStyle = '#092024'; c.fillRect(P.x - 19, P.y + 19, 38, 4);
  c.fillStyle = P.hp / P.st.maxHp < 0.3 ? C.cinnabar : C.jade; c.fillRect(P.x - 19, P.y + 19, 38 * Math.max(0, P.hp / P.st.maxHp), 4);
  c.restore();
};

/* Ver5 integration fixes. Keep save key/schema; extend optional battle fields. */
const fixedLoadRun=loadRun;
loadRun=function(){
 const saved=checkpoint?.world?.summons;const ok=fixedLoadRun();if(!ok)return ok;
 migrateSummoner();for(const k of ACTIVE)if(P.t&&P.t[k]===undefined)P.t[k]=.4;
 SUMS=(saved||[]).map(a=>{const copy={...a};copy.tgt=enemies[a.targetIndex]||null;delete copy.targetIndex;return copy;}).filter(a=>P.sk[a.sk]&&SK[a.sk]?.summon);
 FXX.length=0;if(isPureSummoner()){swords=[];allies=[];beams=[];}
 recalc();updSkillsHud();if(state==='pause'){state='play';pause();}
 if(P.summonMigrationNotice){toast('旧召唤角色的非召唤技能已折成灵兽重数；原技能记录保留，溢出重数返还属性点。');delete P.summonMigrationNotice;}
 return true;
};
const summonWeaponUpdate=updWeapon;
updWeapon=function(dt){if(isPureSummoner()){P.atkT=0;return;}return summonWeaponUpdate(dt);};
const restrictedTake=canTake;
canTake=function(k){if(isPureSummoner()&&SK[k]?.cat!=='p'&&!CLS().pool.includes(k))return false;return restrictedTake(k);};
const summonHit=hit;
hit=function(e,...args){const before=e.hp;summonHit(e,...args);if(args[5]?.pact){const actual=Math.min(Math.max(0,before),Math.max(0,before-e.hp));if(actual>0)pactHeal(actual);}};
const matchedDamage=dmgFactor;dmgFactor=function(cat){return matchedDamage(cat)*(isMatch()&&!isPureSummoner()?1.25:1);};
sumHit=function(a,t,dmg,kb,eff){hit(t,dmg,a.x,a.y,kb,'w',{...eff,pact:true});};
summonMul=function(){const it=P.eq.weapon,w=it?weaponDmg(it):10;return P.st.petMul*(1+.0125*soft(Math.max(0,w),40,160))*(isPureSummoner()&&isMatch()?1.25:1);};
const legacyAlliesUpdate=updAllies;
updAllies=function(dt){if(isPureSummoner()){allies=[];return;}legacyAlliesUpdate(dt);};
const summonUpdater=updSummons;
updSummons=function(dt){
 const weapon=P.eq.weapon;const cooldown=weapon?Math.max(.6,Math.min(1.6,.9/weapon.cd)):1;
 // Weapon cadence affects summon attacks, not movement, poison duration or cooldown clocks twice.
 if(isPureSummoner())for(const a of SUMS)a.cd-=dt*(cooldown-1)*(1+.08*lv('swift'));
 summonUpdater(dt);
 for(const a of SUMS)if(SK[a.sk]?.beh==='heal'){
  moveTo(a,P.x-32,P.y+18,210,dt);if(a.cd<=0){const s=S(a.sk);a.cd=s.cd;heal(P.st.maxHp*s.heal*pack.support(false));if(P.evo[a.sk])addShield(P.st.maxHp*.04,0);FXX.push({k:'shieldup',x:a.x,y:a.y,t:0,dur:.4});}
 }
};
const clearTransient=initTransient;
initTransient=function(){clearTransient();SUMS=[];FXX.length=0;};
const classItemLines=itemLines;
itemLines=function(it){const result=classItemLines(it);if(it.slot==='weapon'&&CLS()){
 if(isPureSummoner())result[0]=`统御兵器：伤害与攻速转化为召唤物能力，主人不发动普攻。${WT[it.type].name}`;
 result.push(it.type===CLS().weapon?`本命契合：${CLS().matchDesc}`:'可正常装备；不触发本命加成');
 }return result;};
const restOptions=openRest;
openRest=function(node){restOptions(node);if(P.prof===null)overlay.querySelector('.panel')?.insertAdjacentHTML('beforeend','<p class="help">旧角色尚未选择副业，可在地图的「副业」中免费选择一次。</p>');};
const alchemyOptions=showAlchemy;showAlchemy=function(){alchemyOptions();overlay.querySelector('.panel').insertAdjacentHTML('beforeend',btn('rest-options','返回洞府',null,'ghost'));};
const enchantOptions=showEnchant;showEnchant=function(){enchantOptions();overlay.querySelector('.panel').insertAdjacentHTML('beforeend',btn('rest-options','返回洞府',null,'ghost'));};
const classMap=showMap;showMap=function(){classMap();overlay.querySelector('.map-aside')?.insertAdjacentHTML('afterbegin',`<div class="notice"><b>${CLS()?.name||'修士'} · ${PROFS[P.prof]?.name||'未选副业'}</b><p>${isMatch()?CLS().matchDesc:'本命兵器未装备'}${isPureSummoner()?' · 主人不普攻':''}</p>${!P.prof?btn('choose-prof','选择副业',null,'ghost sm'):''}</div>`);};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const act=b.dataset.act;
 if(act==='rest-options'&&REST){e.stopImmediatePropagation();openRest(nodeById(REST.node));}
 if(act==='choose-prof'&&!P.prof){e.stopImmediatePropagation();state='choose-prof';showOverlay(`<div class="panel"><h2>补选副业</h2><p class="help">为旧角色免费选择一次，本轮回固定。</p><div class="picks">${Object.entries(PROFS).map(([k,p])=>btn('legacy-prof',p.name,k,'ghost',false,p.desc)).join('')}</div>${btn('map','返回',null,'ghost')}</div>`);}
 if(act==='legacy-prof'&&!P.prof&&PROFS[b.dataset.k]){e.stopImmediatePropagation();P.prof=b.dataset.k;recalc();captureMap();showMap();}
},true);
// Combat art v2 replaces the ground function, so restore the world transform capture.
const mergedGround=drawGround;drawGround=function(...args){mergedGround(...args);worldT=ctx.getTransform();};
const normalSummonDraw=drawSummon;
drawSummon=function(a){if(a.kind!=='fox')return normalSummonDraw(a);const ev=P.evo[a.sk];if(artDraw('summon_fox',a.x,a.y,ev?66:54,Math.cos(a.face)<0))return;paintSprite(8,a.x,a.y,50,Math.cos(a.face)<0);};
registerAtlas('assets/summons.webp',4,4,['summon_wolf','summon_crow','summon_stone','summon_bee','summon_turtle','summon_roc','summon_wood','summon_iron','summon_turret','summon_bomb','summon_spider','summon_gu','summon_fox','ore','summon_wolf_evo','summon_iron_evo']);
registerAtlas('assets/professions.webp',5,2,['player_jian','player_fa','player_ti','player_hun','player_yue','player_array','player_fu','player_yushou','player_kuilei','player_du']);

/* 山海同行: additive save fields, three chapters with three regional routes each. */
const JOURNEY_REGIONS=[
 [{name:'青竹林',sub:'竹海 · 云台 · 灵泉',rule:'灵泉每隔十二息回复少量气血',kind:'spring',color:'#75c5ac',land:'听雨径,竹隐亭,碧泉渡,白鹿坡,云台,旧书院,灵泉涧,百草坞,望月坡,山神祠,伏妖坪,青云峰'},
  {name:'落樱泽',sub:'樱林 · 浅滩 · 花冢',rule:'花阵周期绽放，停留其中获得护盾',kind:'petal',color:'#df9ebc',land:'落花渡,樱雪汀,红绳树,白鹭滩,断桥,花神庙,桃笺亭,春水湾,旧盟石,落英丘,眠花径,千樱冢'},
  {name:'寒玉雪岭',sub:'雪原 · 冰湖 · 剑关',rule:'寒潮有明显预警，离开冰环可避免减速',kind:'frost',color:'#9dcce9',land:'听雪关,寒松径,冰镜湖,断索桥,玉屑原,暖灯驿,藏锋谷,霜华亭,白石隘,冰心洞,问剑台,寒玉顶'}],
 [{name:'古战场',sub:'沙海 · 残城 · 星垣',rule:'遗阵周期爆发，红圈预警后伤害圈内双方',kind:'ruin',color:'#dfbd7b',land:'断戟丘,孤烟驿,鸣沙井,残阳关,百战台,机关城,星陨坑,旧王帐,飞沙渡,藏锋窟,镇军台,古王陵'},
  {name:'赤焰火山',sub:'黑岩 · 熔河 · 炎宫',rule:'熔火周期喷发，躲开红圈；妖物同样会受伤',kind:'lava',color:'#e89365',land:'赤岩口,硫烟径,冷灰台,熔火桥,铸剑炉,炎砂市,地火井,焚风谷,黑曜湖,落日关,烬骨阶,赤帝宫'},
  {name:'沧溟海墟',sub:'潮汐 · 珊瑚 · 龙庭',rule:'潮涌带来灵息，周期恢复气血并推离附近妖物',kind:'tide',color:'#6dc7d5',land:'潮生岸,听鲸湾,珊瑚桥,沉舟港,水月台,鲛人市,玄贝庭,海眼,旧龙碑,归潮廊,沉星阶,龙王庭'}],
 [{name:'幽冥鬼域',sub:'忘川 · 鬼市 · 冥殿',rule:'幽灯定期形成护阵，靠近灯阵获得护盾',kind:'lantern',color:'#b7a3df',land:'彼岸径,忘川渡,引魂桥,百鬼市,旧梦巷,轮回井,镇魂碑,寒骨原,无常台,幽灯阁,封魔门,冥王殿'},
  {name:'天机浮城',sub:'云轨 · 铜楼 · 星核',rule:'机关阵周期放电，观察预警让妖物进入阵心',kind:'thunder',color:'#d6c178',land:'接云台,悬丝桥,铜羽坊,流光轨,星盘庭,巧匠市,千机阁,无字库,观星台,断天门,问心阶,天机核'},
  {name:'归墟星渊',sub:'陨石 · 悬岛 · 界门',rule:'星陨周期坠落，红圈结束时伤害圈内双方',kind:'star',color:'#a9b0f0',land:'星落岸,碎月桥,无声海,流星屿,归梦台,拾星市,残月庭,空明镜,长夜渡,天外阶,问道门,归墟心'}]
];
const TRAVELERS={
 yun:{name:'沈青蘅',title:'背药篓的医修',glyph:'蘅',cls:'fa',ch:0,item:'herb',support:'每十二息治疗你 5% 气血',lines:['我在竹根下找到了你师父的衣角。他没有被妖物拖走，是自己走向封印的。','救人有时要先问一句：他希望活成什么样。你师父也不例外。','我会守住身后这些人的灯火，你去走完前面的路。'],quest:'替山下疫村收集三株灵草',gift:'herb'},
 yan:{name:'燕归舟',title:'失去佩剑的散修',glyph:'燕',cls:'jian',ch:0,item:'ore',support:'每十二息挥剑斩击附近妖物',lines:['那柄断剑不是败给了妖物。剑痕从封印里面切出来，有人在求救。','我追过一个答案很多年。后来才知道，同路的人比答案难找。','走到尽头时别一个人作决定。回头看看，总有人愿意跟你走。'],quest:'收集三份玄铁修复断剑',gift:'ore'},
 tang:{name:'唐问机',title:'游历四方的机关师',glyph:'机',cls:'kuilei',ch:1,item:'gear',support:'每十二息发出震荡，减速附近妖物',lines:['这不是镇妖阵，是一架用人命运转的机器。你师父拆掉了第一枚齿轮。','旧时代的机关总让后来者付账。我想造点能让人歇口气的东西。','若你要拆这座阵，我来算退路；若你要留它，我来改它。'],quest:'收集三枚机枢修复渡船',gift:'gear'},
 li:{name:'鲤七',title:'替人保管名字的行商',glyph:'鲤',cls:'yue',ch:1,item:'pearl',support:'每十二息赠予 6% 气血上限的护盾',lines:['你师父典当的不是宝物，是名字。名字被忘掉，追杀他的东西便找不到他。','我收珠子也收故事。前者能标价，后者只换真心。','把名字交还给该记得的人，这一单就算两清了。'],quest:'收集三颗潮珠换回失落名册',gift:'pearl'},
 deng:{name:'无灯',title:'忘川摆渡人',glyph:'渡',cls:'hun',ch:2,item:'ash',support:'每十二息驱散身上的减速并补充护盾',lines:['你找的人还在界门另一边。他用自己补住裂隙，不许我们告诉你。','摆渡久了才明白，执念不一定是错，替别人决定归处才是。','界门已经听到你的脚步。你想留住一个人，还是给所有人另一条路？'],quest:'收集三份魂灰安置无名游魂',gift:'ash'},
 su:{name:'苏照夜',title:'观星台的守望者',glyph:'星',cls:'array',ch:2,item:'shard',support:'每十二息星光击退附近妖物',lines:['星图记录的是可能，不是命令。你的师父留下三条路，没有替你选。','封印每隔百年就要吞下一名守门人。所谓太平，从来不是免费的。','你结交的这些人，或许就是旧星图上没有的第四笔。'],quest:'收集三片星砂重绘回程星图',gift:'shard'}
};
const SUPPLIES={
 herb:{name:'灵草',icon:'草',type:'材料',desc:'交付医修委托；三株合成一枚回春丹。'},ore:{name:'玄铁',icon:'铁',type:'材料',desc:'修剑与赠礼；三份合成护身符。'},gear:{name:'机枢',icon:'枢',type:'材料',desc:'机关师委托与赠礼。'},pearl:{name:'潮珠',icon:'珠',type:'材料',desc:'行商委托与赠礼。'},ash:{name:'魂灰',icon:'灰',type:'材料',desc:'摆渡人委托与赠礼。'},shard:{name:'星砂',icon:'砂',type:'材料',desc:'观星者委托；三份合成一卷悟道札。'},
 potion:{name:'回春丹',icon:'丹',type:'消耗品',desc:'回复 25% 气血。满血时不消耗。每战最多使用两枚。'},ward:{name:'护身符',icon:'符',type:'消耗品',desc:'获得 15% 气血上限护盾。仅战斗暂停时可用，每战最多两张。'},insight:{name:'悟道札',icon:'卷',type:'消耗品',desc:'获得一个属性点。本轮回最多使用五卷。'},
 compass:{name:'旧铜罗盘',icon:'盘',type:'随身奇珍',desc:'携带生效：每次获胜额外得到五枚灵石；唯一，不叠加。'},jade:{name:'同心玉',icon:'玉',type:'随身奇珍',desc:'携带生效：同行支援间隔从十二息缩短为十息；唯一，不叠加。'},seed:{name:'不熄灯种',icon:'灯',type:'随身奇珍',desc:'携带生效：每场战斗开场获得 8% 气血上限护盾；唯一，不叠加。'}
};
function journey(){if(!P)return null;P.journey ||= {routes:{},seen:{},talks:{},gifts:{},quests:{},stock:{},relics:[],claims:[],log:[],choices:[],companion:null,insights:0};const j=P.journey;j.choices||=[];META.contacts||={};return j;}
function route(){return JOURNEY_REGIONS[RUN?.ch||0][journey()?.routes[RUN?.ch||0]||0];}
function contact(k){return META.contacts?.[k]||0;}
function addContact(k,n){journey();META.contacts[k]=Math.min(100,Math.max(0,contact(k)+n));}
function record(t){const j=journey();j.log.push(t);if(j.log.length>45)j.log.shift();}
function grantSupply(k,n=1){const j=journey();if(!SUPPLIES[k])return;if(SUPPLIES[k].type==='随身奇珍'){if(j.relics.includes(k)){P.stones+=15;return;}j.relics.push(k);}else j.stock[k]=Math.min(99999,(j.stock[k]||0)+n);}
function travelSave(){persistLoadout();}
function setRegion(){if(!P||!RUN)return;for(let ch=0;ch<3;ch++){const rr=JOURNEY_REGIONS[ch][journey().routes[ch]||0];REGIONS[ch].name=rr.name;REGIONS[ch].sub=rr.sub;CHAPTERS[ch].name=rr.name;}const r=route();Object.assign(REGIONS[RUN.ch],{name:r.name,sub:r.sub,color:r.color,intro:r.rule+'。'+['追寻失踪师父留下的断简，寻找第一枚界印。','调查旧阵的真正用途，找回师父被典当的名字。','抵达界门，为师父与守门人的命运作出选择。'][RUN.ch],areas:r.sub.split(' · ').concat('界印'),landmarks:r.land.split(',')});for(const row of RUN.map.rows)for(const n of row)n.label=r.land.split(',')[n.r]+(row.length>1?['·左路','·中路','·右路'][n.i]:'');CHAPTERS[RUN.ch].name=r.name;}
const travelMap=showMap;
showMap=function(){journey();setRegion();travelMap();const j=journey(),ch=RUN.ch;overlay.querySelector('.world-top').insertAdjacentHTML('afterend',`<section class="journey-banner"><span class="journey-kicker">主线 · 失落的守门人 / 第 ${ch+1} 章</span><h3>${['一封没有署名的信','被典当的名字','界门另一边'][ch]}</h3><p>${['循师父遗信寻找界印：沿当前路线前行，第四层和第八层会发现新线索。','旧阵以活人为薪：寻找机关证据与名册，查明师父失踪的真相。','师父自愿成为守门人：抵达地域尽头，在最后的选择前听听同伴的意见。'][ch]}</p><div class="actions">${btn('j-story','剧情手札',null,'ghost')}${btn('j-people','人物与同行',null,'ghost')}${btn('j-routes',RUN.path.length?'查看地域路线':'选择本章地域',null,'ghost')}${btn('j-size',settings.largeText?'字号：大':'字号：标准',null,'ghost')}</div></section>`);overlay.querySelector('.map-viewport')?.insertAdjacentHTML('afterend',`<section class="mobile-route-list"><h3>下一步去哪</h3><p>可直接点下面的路线，不必在小地图上找按钮。</p>${openNodes().map(n=>btn('node',`${n.label} · ${NODE[n.type].n}`,n.id,'ghost')).join('')}</section>`);applyReading();};
function applyReading(){document.body.classList.toggle('large-type',!!settings.largeText);}
applyReading();
function showRoutes(){state='journey';showOverlay(`<div class="panel"><p class="journey-kicker">九处地域 · 每局走三处</p><h2>择路入山</h2><p class="help">每章三选一。踏入第一个节点后，本章路线固定；下次轮回可探索另一条。沿用三章强度，避免单纯延长刷怪时间。</p><div class="journey-grid">${JOURNEY_REGIONS[RUN.ch].map((r,i)=>`<article class="journey-card"><h3>${r.name}</h3><p>${r.sub}</p><p>${r.rule}</p>${btn('j-route',journey().routes[RUN.ch]===i||(!journey().routes[RUN.ch]&&i===0)?'当前路线':'选择此路',i,'ghost',RUN.path.length>0)}</article>`).join('')}</div><div class="actions">${btn('map','返回地图',null,'ghost')}</div></div>`);}
const STORY=[
 [{title:'师父留下的信',body:'山门钟声响了三夜，师父始终没有回来。枕下只有一页断简：“若我失约，带此信去找界印。不要信所有刻在碑上的话。”沈青蘅在山下等你，她认得信上的药香。',choices:['先救沿路受困的人，再找师父','顺着断简追查，不放过任何线索']},{title:'封印里传出的剑声',body:'燕归舟将断剑贴上石碑，石中竟响起师父的剑鸣。碑文称此处镇着恶妖，剑鸣却在重复一个人的名字。你抄下碑文，发现守门人的名字每百年就会被凿掉。',choices:['把被抹去的名字记下来','先查清是谁篡改了碑文']},{title:'没有妖血的祭坛',body:'祭坛下没有妖骨，只有一排修士留下的腰牌。师父的腰牌也在其中，却尚有余温。断简显出下一行：“阵在吃人。去找那个替人保管名字的行商。”',choices:['将腰牌交给等候的人','保留证物，继续追查旧阵']}],
 [{title:'渡船不载无名客',body:'唐问机拦住你：旧阵的渡船只认名字，而师父的名字已不在世间。鲤七翻开账册，承认师父来过。他换走了一个孩子的命，用自己的名字结了账。',choices:['先修好渡船，让众人都能离开','先找回名册，追上师父']},{title:'炉心的证词',body:'机关炉中传出百年守门人的留言。所谓妖潮，源于界门另一侧被遗弃的灵脉。师父不是叛宗，他想让封印不再需要活人的魂火。',choices:['答应唐问机寻找新的阵心','完整保存证词，让真相传出去']},{title:'重见名字',body:'鲤七归还名册。你一笔一画念出师父的名字，渡船亮起灯火。信纸最后一行浮现：“我若回不去，别只为我一人拆掉这道门。”',choices:['向同伴承诺一起回来','承诺由自己承担最后的选择']}],
 [{title:'守门人的背影',body:'无灯领你走过无人记得的渡口。界门后，师父的身影与裂隙连在一起。他听见你来，却只说：别再让下一个人站到这里。',choices:['请同伴一起寻找替代的阵心','先稳住裂隙，再作打算']},{title:'星图没有写完',body:'苏照夜展开旧星图：封印可以续存，也可以被重铸。旧办法只要一个人牺牲；新办法需要同行者愿意把各自的灵力交给彼此。你一路的选择终于有了重量。',choices:['把决定告诉一路同行的人','独自查看所有可能的代价']},{title:'归途尚有灯',body:'你找齐界印，妖王阻在最后的门前。师父说，救他不是这趟旅程唯一的意义。门外还有被你记住名字的人，等着一条不再需要牺牲的归途。',choices:['携界印迎战，准备重铸封印','携界印迎战，准备稳住界门']}]
];
let storyPending=null;
const travelEnter=enterNode;
enterNode=function(id){const n=nodeById(id);if(!n||!openNodes().some(x=>x.id===id))return;const j=journey(),beat=n.r>=8?2:n.r>=4?1:0,key=RUN.ch+':'+beat;
 if(!j.seen[key]){storyPending={id,key,beat,ch:RUN.ch};state='story';const s=STORY[RUN.ch][beat];showOverlay(`<div class="panel"><p class="journey-kicker">失落的守门人 · ${route().name}</p><h2>${s.title}</h2><p class="story">${s.body}</p>${s.choices.map((t,i)=>btn('j-choice',t,i,'story-choice ghost')).join('')}<div class="actions">${btn('map','稍后再出发',null,'ghost')}</div></div>`);return;}
 if(n.type==='boss'&&RUN.ch===2&&!j.ending){showEndingChoice(id);return;}travelEnter(id);
};
function chooseStory(i){if(state!=='story'||!storyPending||![0,1].includes(i))return;const s=storyPending,j=journey();if(j.seen[s.key])return;j.seen[s.key]=true;j.choices.push(i);record(STORY[s.ch][s.beat].title+'：'+STORY[s.ch][s.beat].choices[i]);storyPending=null;captureMap();enterNode(s.id);}
function showEndingChoice(id){state='ending-choice';const friends=Object.keys(TRAVELERS).filter(k=>contact(k)>=30).length;storyPending={id};showOverlay(`<div class="panel"><h2>界门之前</h2><p class="story">这不是胜利后的空话。你现在决定破阵后如何使用界印。击败妖王，才能兑现承诺。</p>${btn('j-ending','重铸封印 · 与至少三位知交共同承担，不再献祭守门人','renew','story-choice',friends<3)}<p class="help">知交 ${friends}/3（好感至少 30）；可以先返回地图与修士交谈、赠礼、完成委托。</p>${btn('j-ending','续燃灯火 · 先稳定界门，接回师父，留下寻找新阵心的约定','guard','story-choice ghost')}${btn('j-ending','打开归途 · 放弃飞升，将界印化为凡人撤离的桥','bridge','story-choice ghost')}${btn('map','返回准备',null,'ghost')}</div>`);}
function showStoryBook(){state='journey';showOverlay(`<div class="panel"><h2>剧情手札</h2><p class="story">师父留下断简后失踪。你要循三枚界印追到界门，查明守门人为何不断消失。</p>${journey().log.length?journey().log.map(t=>`<p class="journey-log">${t}</p>`).join(''):'<p>踏入地图节点，开始追查师父的下落。</p>'}${btn('map','返回地图',null,'ghost')}</div>`);}
function availablePeople(){return Object.entries(TRAVELERS).filter(([k,n])=>n.ch<=RUN.ch);}
function showPeople(){state='people';const j=journey();showOverlay(`<div class="panel"><p class="journey-kicker">有人记得你走过的路</p><h2>山海故人</h2><p class="help">好感跨轮回保留。每走完一个节点可再聊一次，每人每章接受三次赠礼；好感 20 可邀请同行，30 成为知交。每次只带一人。</p><div class="journey-grid">${availablePeople().map(([k,n])=>`<article class="journey-card"><div class="journey-avatar">${n.glyph} · ${n.name}</div><small>${n.title}</small><p>好感 ${contact(k)}/100 · ${contact(k)>=30?'知交':contact(k)>=20?'熟识':'初识'}</p><p>${n.support}</p><div class="actions">${btn('j-npc','交谈 / 委托',k,'ghost')}${btn('j-follow',j.companion===k?'取消同行':'邀请同行',k,'ghost',contact(k)<20)}</div></article>`).join('')}</div>${btn('map','返回地图',null,'ghost')}</div>`);}
function showPerson(k){const n=TRAVELERS[k];if(!n||n.ch>RUN.ch)return;state='person';const j=journey(),key=k+':'+RUN.ch,spoken=j.talks[k]===RUN.nodes,done=j.quests[key];showOverlay(`<div class="panel"><p class="journey-kicker">${n.title} · 好感 ${contact(k)}</p><h2>${n.name}</h2><p class="story">“${n.lines[Math.min(2,RUN.ch)]}”</p><div class="actions">${btn('j-talk',spoken?'这一程已交谈':'倾听并回应 · 好感 +5',k,'ghost',spoken)}${btn('j-gift',`赠一份${SUPPLIES[n.gift].name} · 好感 +5（本章 ${j.gifts[key]||0}/3）`,k,'ghost',!(j.stock[n.gift]>0)||(j.gifts[key]||0)>=3)}</div><section class="journey-banner"><h3>${n.quest}</h3><p>需要 ${SUPPLIES[n.item].name} ×3，持有 ${j.stock[n.item]||0}。完成后好感 +15，获得回春丹、护身符各一份；每人每章一次。</p>${btn('j-quest',done?'本章已完成':'交付物资',k,'ghost',done||!(j.stock[n.item]>=3))}</section>${btn('j-people','返回故人列表',null,'ghost')}</div>`);}
function npcAct(a,k){const n=TRAVELERS[k];if(!n||n.ch>RUN.ch)return;const j=journey(),key=k+':'+RUN.ch;if(a==='j-talk'&&j.talks[k]!==RUN.nodes){j.talks[k]=RUN.nodes;addContact(k,5);record('与'+n.name+'谈起了'+route().name+'的往事。');}else if(a==='j-gift'&&j.stock[n.gift]>0&&(j.gifts[key]||0)<3){j.stock[n.gift]--;j.gifts[key]=(j.gifts[key]||0)+1;addContact(k,5);}else if(a==='j-quest'&&!j.quests[key]&&j.stock[n.item]>=3){j.stock[n.item]-=3;j.quests[key]=true;addContact(k,15);grantSupply('potion');grantSupply('ward');record(n.name+'的委托已完成。');}captureMap();showPerson(k);}
function showSupplies(){state='supplies';const j=journey();showOverlay(`<div class="panel"><h2>物资与奇珍</h2><p class="help">独立收纳，不占装备格。完成节点获得地域材料；精英掉落消耗品，妖王赠予奇珍。物资随当前轮回保存。</p><div class="supply-grid">${Object.entries(SUPPLIES).map(([k,it])=>{const n=it.type==='随身奇珍'?(j.relics.includes(k)?1:0):(j.stock[k]||0);return `<article><span class="supply-count">×${n}</span><h3>${iconMarkup("supply_"+k,it.icon)} ${it.name}</h3><small>${it.type}</small><p>${it.desc}</p>${it.type==='消耗品'?btn('j-use','使用',k,'ghost',n<1):''}</article>`;}).join('')}</div><section class="journey-banner"><h3>随身合成</h3><div class="actions">${btn('j-craft','灵草 ×3 → 回春丹','potion','ghost',(j.stock.herb||0)<3)}${btn('j-craft','玄铁 ×3 → 护身符','ward','ghost',(j.stock.ore||0)<3)}${btn('j-craft','星砂 ×3 → 悟道札','insight','ghost',(j.stock.shard||0)<3)}</div></section>${btn('j-bag','返回行囊',null,'ghost')}</div>`);}
function useSupply(k){const j=journey();if(!['potion','ward','insight'].includes(k)||!(j.stock[k]>0))return false;if(k==='potion'){if(P.hp>=P.st.maxHp)return toast('气血已满，丹药未消耗。');if(STAGE&&(STAGE.potionsUsed||0)>=2)return toast('本场已服用两枚回春丹。');P.hp=Math.min(P.st.maxHp,P.hp+P.st.maxHp*.25);if(STAGE)STAGE.potionsUsed=(STAGE.potionsUsed||0)+1;}if(k==='ward'){if(!STAGE)return toast('进入战斗后暂停，再使用护身符。');if((STAGE.wardsUsed||0)>=2)return toast('本场已使用两张护身符。');addShield(P.st.maxHp*.15,0);STAGE.wardsUsed=(STAGE.wardsUsed||0)+1;}if(k==='insight'){if((j.insights||0)>=5)return toast('本轮回已参悟五卷，留待其他用途。');j.insights=(j.insights||0)+1;P.attrPts++;}j.stock[k]--;travelSave();showSupplies();toast('已使用'+SUPPLIES[k].name);return true;}
let bulkLimit=0,bulkUndo=null;
function salvageCandidates(){return P.bag.filter(it=>it.rar<=bulkLimit&&!it.locked&&!it.lvl&&!it.ench);}
function salvageValue(it){return itemValue(it)+(P.prof==='smith'?Math.round(itemValue(it)*.5):0);}
const travelBag=showBag;
showBag=function(back,forge){journey();travelBag(back,forge);const panel=overlay.querySelector('.panel');if(!bagForge){panel.querySelector('h2').insertAdjacentHTML('afterend',`<div class="actions">${btn('j-supplies','物资与奇珍',null,'ghost')}</div><section class="bulk-tools"><label for="bulk-limit">批量分解范围 </label><select id="bulk-limit"><option value="0" ${bulkLimit===0?'selected':''}>仅凡品</option><option value="1" ${bulkLimit===1?'selected':''}>凡品 + 灵品</option><option value="2" ${bulkLimit===2?'selected':''}>宝品及以下</option></select><p class="help">只处理行囊；已装备、已强化、已附魔和锁定物品全部保留。</p>${btn('j-salvage','预览一键分解',null,'ghost')}${bulkUndo?btn('j-undo','撤销上次批量分解',null,'ghost'):''}</section>`);const it=bagSel?.uid?P.bag.find(x=>x.uid===bagSel.uid):null;if(it){panel.querySelector('.detail .actions')?.insertAdjacentHTML('beforeend',btn('j-lock',it.locked?'解除锁定':'锁定此物',it.uid,'ghost'));if(it.locked){const sell=panel.querySelector('[data-act="sell"]');if(sell)sell.disabled=true;}}for(const it of P.bag.filter(x=>x.locked)){const b=[...panel.querySelectorAll('[data-act="selBag"]')].find(b=>b.dataset.k===String(it.uid));b?.insertAdjacentHTML('beforeend','<small>已锁定</small>');}}};
function showSalvage(){bulkLimit=Math.max(0,Math.min(2,Number($('bulk-limit')?.value??bulkLimit)));const items=salvageCandidates(),v=items.reduce((a,it)=>a+salvageValue(it),0);state='salvage';showOverlay(`<div class="panel"><h2>分解预览</h2><p>将分解 ${items.length} 件物品，获得 ${v} 灵石。</p><div class="bulk-items">${items.map(it=>`<p>${RAR[it.rar]} · ${it.name} → ${salvageValue(it)} 灵石</p>`).join('')||'<p>没有符合条件的装备。</p>'}</div><div class="actions">${btn('j-salvage-go','确认分解',null,'red',!items.length)}${btn('j-bag','返回，不分解',null,'ghost')}</div></div>`);}
function doSalvage(){if(state!=='salvage')return;const items=salvageCandidates();if(!items.length)return;const value=items.reduce((a,it)=>a+salvageValue(it),0),ids=new Set(items.map(it=>it.uid));bulkUndo={items:clone(items),value};P.bag=P.bag.filter(it=>!ids.has(it.uid));P.stones+=value;bagSel=null;travelSave();showBag();toast(`已分解 ${items.length} 件，获得 ${value} 灵石。`);}
const travelBagAct=bagAct;bagAct=function(a,k){if(a==='sell'&&P.bag.find(x=>x.uid===bagSel?.uid)?.locked)return toast('先解锁才能分解。');return travelBagAct(a,k);};
const travelNewRun=newRun;newRun=function(...a){bulkUndo=null;storyPending=null;travelNewRun(...a);journey();};
const travelLoad=loadRun;loadRun=function(){bulkUndo=null;storyPending=null;const result=travelLoad();if(result){journey();setRegion();applyReading();}return result;};
const travelComplete=completeNode;
completeNode=function(id){if(RUN.path.includes(id))return;const n=nodeById(id),j=journey(),key=RUN.ch+':'+id;if(n&&!STAGE?.failed&&!j.claims.includes(key)){j.claims.push(key);const materials=[['herb','ore'],['gear','pearl'],['ash','shard']][RUN.ch];grantSupply(materials[n.r%2],n.type==='elite'?2:1);if(n.type==='elite')grantSupply(n.r%2?'ward':'potion');if(n.type==='treasure')grantSupply('insight');if(n.type==='boss')grantSupply(['compass','jade','seed'][RUN.ch]);if(j.relics.includes('compass')&&['combat','elite','boss'].includes(n.type))P.stones+=5;record(`${n.label||route().name}：拾得${SUPPLIES[materials[n.r%2]].name}。`);}travelComplete(id);};
const travelOver=gameOver;gameOver=function(win){const ending=journey()?.ending;travelOver(win);if(win)overlay.querySelector('.panel').insertAdjacentHTML('afterbegin',`<section class="journey-banner"><p class="journey-kicker">失落的守门人 · 终章</p><h2>${({renew:'众灯长明',guard:'归人有约',bridge:'人间归途'})[ending]||'归人有约'}</h2><p>${({renew:'你与故人重铸封印，师父终于走出界门。新阵不再吞噬一个人的余生，灯火由愿意守望的人共同点亮。',guard:'你稳住界门，将师父带回人间。旧阵仍需修补，但寻找新阵心的路上，你已不再独行。',bridge:'你把飞升之机化为通往人间的桥。师父和困在裂隙中的人都回来了，你也留在人间，开始另一种修行。'})[ending]||'你接回师父，与故人约定继续寻找不再需要牺牲的封印。'}</p></section>`);};
const travelStage=startStage;startStage=function(node){travelStage(node);const j=journey();STAGE.travelClock=0;STAGE.aidAt=8;STAGE.regionAt=6;STAGE.regionFx=null;if(j.relics.includes('seed'))addShield(P.st.maxHp*.08,0);banner(route().name+' · '+route().rule);};
function travelMechanics(dt){if(state!=='play'||!STAGE)return;const j=journey(),s=STAGE,r=route();s.travelClock=(s.travelClock||0)+dt;
 if(s.travelClock>=(s.aidAt??8)){s.aidAt=s.travelClock+(j.relics.includes('jade')?10:12);const k=j.companion;if(TRAVELERS[k]&&contact(k)>=20){if(k==='yun')heal(P.st.maxHp*.05);else if(k==='li'||k==='deng'){addShield(P.st.maxHp*.06,0);if(k==='deng')P.slowT=0;}else for(const e of enemies.filter(e=>!e.dead&&Math.hypot(e.x-P.x,e.y-P.y)<210)){if(k==='tang')e.slowT=Math.max(e.slowT||0,2);else hit(e,8+P.lvl*1.5,P.x,P.y,100,'w',null);}s.aidGlow=1;}}
 s.aidGlow=Math.max(0,(s.aidGlow||0)-dt);
 if(s.travelClock>=(s.regionAt??6)){s.regionAt=s.travelClock+12;s.regionFx={x:P.x+70,y:P.y,r:85,t:0,kind:r.kind};}
 const f=s.regionFx;if(f){f.t+=dt;if(f.t>=2.5){const near=Math.hypot(P.x-f.x,P.y-f.y)<f.r;if(['spring','tide'].includes(f.kind)){if(near)heal(P.st.maxHp*.04);if(f.kind==='tide')for(const e of enemies)if(!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<140){const a=Math.atan2(e.y-f.y,e.x-f.x);e.x+=Math.cos(a)*45;e.y+=Math.sin(a)*45;}}else if(['petal','lantern'].includes(f.kind)){if(near)addShield(P.st.maxHp*.05,0);}else if(f.kind==='frost'){if(near)P.slowT=Math.max(P.slowT||0,1.8);}else{if(near)hurt(P.st.maxHp*.035,null);if(state==='play')for(const e of enemies.filter(e=>!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<f.r))hit(e,8+P.lvl*2,f.x,f.y,30,'g',null);}if(STAGE===s)s.regionFx=null;}}
}
const travelUpdate=update;update=function(dt){travelUpdate(dt);travelMechanics(dt);};
const travelGround=drawGround;drawGround=function(cx,cy,scene){travelGround(cx,cy,scene);if(!P||!RUN)return;const r=route(),c=ctx;c.save();if((journey().routes[RUN.ch]||0)!==0){c.globalAlpha=.13;c.fillStyle=r.color;c.fillRect(cx,cy,W,H);c.globalAlpha=.7;for(let yy=Math.floor(cy/260);yy<(cy+H)/260+1;yy++)for(let xx=Math.floor(cx/260);xx<(cx+W)/260+1;xx++){const x=xx*260+hash(xx,yy)*100,y=yy*260+hash(yy+9,xx)*100;c.strokeStyle=r.color;c.fillStyle=r.color;if(r.kind==='frost'){c.beginPath();c.moveTo(x,y-40);c.lineTo(x+22,y+9);c.lineTo(x-21,y+18);c.closePath();c.stroke();}else if(r.kind==='lava'){c.lineWidth=5;c.beginPath();c.moveTo(x-65,y);c.lineTo(x,y+19);c.lineTo(x+24,y-20);c.lineTo(x+65,y);c.stroke();}else if(r.kind==='petal'){for(let a=0;a<5;a++){c.beginPath();c.ellipse(x+Math.cos(a*1.26)*10,y+Math.sin(a*1.26)*10,8,4,a,0,7);c.fill();}}else if(r.kind==='tide'){c.beginPath();c.ellipse(x,y,70,15,0,0,Math.PI);c.stroke();}else artRune(x,y,r.kind==='star'?18:42,r.color,0);}}
 const f=STAGE?.regionFx;if(f){const safe=['spring','tide','petal','lantern'].includes(f.kind);c.globalAlpha=.18;c.fillStyle=safe?'#66eac8':'#ff725b';c.beginPath();c.arc(f.x,f.y,f.r,0,7);c.fill();c.globalAlpha=1;c.strokeStyle=safe?'#9cead1':'#ffa777';c.lineWidth=3;c.beginPath();c.arc(f.x,f.y,f.r*f.t/2.5,0,7);c.stroke();c.font='bold 16px sans-serif';c.textAlign='center';c.fillStyle='#fff4d2';c.fillText(safe?'灵息 · 靠近':'地脉 · 避开',f.x,f.y);}c.restore();};
const travelDraw=drawPhase1World;drawPhase1World=function(){travelDraw();const k=P?.journey?.companion,n=TRAVELERS[k];if(!n||!STAGE||contact(k)<20)return;ctx.save();ctx.setTransform(worldT);artDraw('player_'+n.cls,P.x-52,P.y+26,58,false);ctx.font='13px sans-serif';ctx.textAlign='center';ctx.fillStyle='#e9dcb7';ctx.fillText(n.name,P.x-52,P.y-10);if(STAGE.aidGlow)artRune(P.x-52,P.y+26,34,'#b7e7d5',time);ctx.restore();};
// Each route has its own local encounter, in addition to the existing 36 puzzles.
const LOCAL_TALES={
 spring:['泉底的药匣','灵泉退潮，一只药匣卡在石缝中。沈青蘅说里面的药是留给赶路人的。','herb','将药匣整理好，取走灵草','取一枚回春丹，将余药留在岸边'],
 petal:['红绳上的姓名','满树红绳写着归人的名字，只有一根空着。树下的老人请你替远行者留下回家的记号。','herb','整理祈愿笺，换取灵草','替老人挂起红绳，获赠护身符'],
 frost:['雪中的暖灯','风雪掩住了驿站，一盏灯仍在门外燃着。掌柜认出了师父留下的路引。','ore','帮忙修好门栓，取走玄铁','给后来人添一把柴，获赠不熄灯种'],
 ruin:['未送达的军书','残旗后埋着一匣军书。最后一封没有收信人，只写着“愿后来者不再见兵戈”。','gear','修复送信机关，取走机枢','抄录军书，获得悟道札'],
 lava:['熄火的铸炉','一名老匠守着熄灭的炉子，等你帮他选出最后一件要带离火山的东西。','gear','抢救工具，获赠机枢','带走旧灯炉，获得不熄灯种'],
 tide:['鲸歌与沉舟','鲸鸣中浮出一艘沉舟。鲛人请你归还船上无主的珠串，她愿以海中灵物答谢。','pearl','归还珠串，获赠潮珠','留下返航标记，获赠护身符'],
 lantern:['最后一盏河灯','无名游魂忘记了归处，但还记得家门前的梨树。你可以替他画一幅故乡。','ash','为游魂送行，收集魂灰','留下故乡的画，获得悟道札'],
 thunder:['停止转动的铜鸟','一只铜鸟反复学着“欢迎回家”。它的主人早已离去，机芯中还存着许多星图。','shard','读取星图，获得星砂','修好铜鸟的眼睛，获得护身符'],
 star:['漂流的回信','无声星海中漂来一封尚未写完的回信。你认出师父的笔迹：“路尽头若无人等候……”','shard','替师父续写回信，获得星砂','把信送向人间，获得悟道札']
};
let localPending=null;
const localEnter=enterNode;enterNode=function(id){const n=nodeById(id);if(n&&n.type==='event'&&openNodes().some(x=>x.id===id)&&!journey().seen['local:'+RUN.ch]){localPending={id,ch:RUN.ch};state='local-story';const t=LOCAL_TALES[route().kind];showOverlay(`<div class="panel"><p class="journey-kicker">地方见闻 · ${route().name}</p><h2>${t[0]}</h2><p class="story">${t[1]}</p>${btn('j-local',t[3]+' ×3','0','story-choice ghost')}${btn('j-local',t[4],'1','story-choice ghost')}${btn('map','稍后再来',null,'ghost')}</div>`);return;}return localEnter(id);};
const endingDisplay=gameOver;gameOver=function(win){endingDisplay(win);if(win&&journey()?.ending==='bridge'){const panel=overlay.querySelector('.panel');const headings=[...panel.children].filter(x=>x.tagName==='H2');if(headings[0])headings[0].textContent='留在人间';const sub=panel.querySelector(':scope > .sub');if(sub)sub.textContent='你放弃此次飞升，将界印化为众人的归途。';}};
const firstLightQuest=npcAct;npcAct=function(a,k){const key=k+':'+RUN.ch,done=journey().quests[key];firstLightQuest(a,k);if(a==='j-quest'&&!done&&journey().quests[key]&&!journey().relics.includes('seed')){grantSupply('seed');record('故人赠予不熄灯种，愿你每次出战都有灯火相护。');captureMap();toast('故人赠予奇珍：不熄灯种');}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="j-local"]');if(!b||b.disabled)return;e.stopImmediatePropagation();if(state!=='local-story'||!localPending)return;const pending=localPending,j=journey();if(pending.ch!==RUN.ch||j.seen['local:'+RUN.ch]||!openNodes().some(n=>n.id===pending.id))return;const t=LOCAL_TALES[route().kind],v=+b.dataset.k;if(![0,1].includes(v))return;j.seen['local:'+RUN.ch]=true;localPending=null;if(v===0)grantSupply(t[2],3);else grantSupply(({spring:'potion',petal:'ward',frost:'seed',ruin:'insight',lava:'seed',tide:'ward',lantern:'insight',thunder:'ward',star:'insight'})[route().kind]);record(t[0]+'：'+t[v===0?3:4]);completeNode(pending.id);},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled||!b.dataset.act.startsWith('j-'))return;e.stopImmediatePropagation();const a=b.dataset.act,k=b.dataset.k;if(!P||!RUN)return;journey();
 if(a==='j-story')showStoryBook();else if(a==='j-people')showPeople();else if(a==='j-npc')showPerson(k);else if(['j-talk','j-gift','j-quest'].includes(a))npcAct(a,k);else if(a==='j-follow'&&TRAVELERS[k]&&TRAVELERS[k].ch<=RUN.ch&&contact(k)>=20){journey().companion=journey().companion===k?null:k;captureMap();showPeople();}
 else if(a==='j-routes')showRoutes();else if(a==='j-route'&&!RUN.path.length&&[0,1,2].includes(+k)){journey().routes[RUN.ch]=+k;setRegion();captureMap();showMap();}else if(a==='j-choice')chooseStory(+k);else if(a==='j-ending'&&state==='ending-choice'&&storyPending&&['renew','guard','bridge'].includes(k)){if(k==='renew'&&Object.keys(TRAVELERS).filter(n=>contact(n)>=30).length<3)return;journey().ending=k;const id=storyPending.id;storyPending=null;captureMap();enterNode(id);}
 else if(a==='j-size'){settings.largeText=!settings.largeText;persist();applyReading();showMap();}else if(a==='j-supplies')showSupplies();else if(a==='j-bag')showBag();else if(a==='j-use')useSupply(k);else if(a==='j-craft'){const mat={potion:'herb',ward:'ore',insight:'shard'}[k],j=journey();if(mat&&j.stock[mat]>=3){j.stock[mat]-=3;grantSupply(k);travelSave();showSupplies();}}
 else if(a==='j-lock'){const it=P.bag.find(it=>String(it.uid)===k);if(it){it.locked=!it.locked;travelSave();showBag();}}else if(a==='j-salvage')showSalvage();else if(a==='j-salvage-go')doSalvage();else if(a==='j-undo'&&bulkUndo){if(P.bag.length+bulkUndo.items.length>16)return toast('行囊空间不足，请先整理。');if(P.stones<bulkUndo.value)return toast('所得灵石已花费，暂时无法撤销。');P.stones-=bulkUndo.value;P.bag.push(...bulkUndo.items);bulkUndo=null;travelSave();showBag();}
},true);




/* Combat clarity, dedicated classes, actual siege targets, and authored bosses. */
settings.shakeEnabled??=!matchMedia('(prefers-reduced-motion: reduce)').matches;
settings.clearBattle??=matchMedia('(pointer:coarse)').matches;
settings.joyMode??='floating';
const nativeItem=genItem;genItem=function(slot,rar,ch,type){const it=nativeItem(slot,rar,ch,type);if(it.slot==='weapon'&&CLS()&&it.type!==CLS().weapon)return nativeItem('weapon',rar,ch,CLS().weapon);return it;};
function treeOwned(k){return V7_OWNER[k]===P?.cls;}
function treeGate(k){const n=V7_TREE[k];if(!n)return treeOwned(k);return treeOwned(k)&&realmTier(P.lvl)>=n.tier&&(!n.parent||(P.sk[n.parent]||0)>=n.rank);}
canTake=function(k){const s=SK[k];if(!s||!treeOwned(k))return false;const l=P.sk[k]||0;if(l>=s.max)return false;if(s.cat!=='p'&&!treeGate(k))return false;if(!l&&s.cat==='p'&&P.manualArchive?.[k]>=s.max)return false;return l>0||(s.cat==='p'?passiveCount()<MAX_PASSIVE:activeCount()<MAX_ACTIVE);};
function migrateClassTree(){if(!P||!CLS())return;P.treePoints||=0;P.legacySkills||={};P.manualArchive||={};let changed=false;
 for(const k of Object.keys(P.sk)){if(treeOwned(k))continue;const rank=P.sk[k]||0,alias=P.cls+'_'+k;if(SK[k]?.cat==='p'&&SK[alias]&&treeOwned(alias)){P.sk[alias]=Math.min(SK[alias].max,(P.sk[alias]||0)+rank);}else{P.legacySkills[k]={level:rank,evolved:!!P.evo[k]};P.treePoints+=rank;}delete P.sk[k];delete P.evo[k];changed=true;}
 for(const k of Object.keys(P.manualArchive)){if(treeOwned(k))continue;const alias=P.cls+'_'+k,rank=P.manualArchive[k];if(treeOwned(alias))P.manualArchive[alias]=Math.max(P.manualArchive[alias]||0,rank);else P.treePoints+=rank;delete P.manualArchive[k];}
 const it=P.eq.weapon;if(it&&it.type!==CLS().weapon){P.legacyWeapon=clone(it);const replacement=nativeItem('weapon',it.rar,it.ch,CLS().weapon);replacement.lvl=it.lvl;replacement.aff=clone(it.aff||{});replacement.ench=it.ench;replacement.locked=it.locked;P.eq.weapon=replacement;changed=true;}
 if(!P.sk[CLS().start]){P.sk[CLS().start]=1;changed=true;}
 P.t||={};for(const k of Object.keys(P.sk))P.t[k]??=.2;SUMS=SUMS.filter(a=>P.sk[a.sk]);recalc();updSkillsHud();if(changed)P.treeMigrationNotice=true;
}
const classNewRunV7=newRun;newRun=function(...args){classNewRunV7(...args);migrateClassTree();};
const classLoadV7=loadRun;loadRun=function(){const ok=classLoadV7();if(ok){migrateClassTree();if(STAGE?.obj==='guard'){let i=0;for(const e of enemies){if(e.boss||e.siegeRole)continue;e.toCore=++i%3!==0;if(e.toCore)e.siegeRole=e.ranged?'siege':'assault';}}if(state==='pause'){state='play';pause();}else if(state==='map')showMap();if(P.treeMigrationNotice){toast('旧跨职业技能已折为研习点；异类兵器按同品质与强化转为本命兵器。');delete P.treeMigrationNotice;}persistLoadout();}return ok;};
const classBagV7=bagAct;bagAct=function(a,k){if(a==='equip'){const it=P.bag.find(x=>x.uid===bagSel?.uid);if(it?.slot==='weapon'&&it.type!==CLS().weapon)return toast(`${CLS().name}只能装备${WT[CLS().weapon].name}。旧兵器可以保留或分解。`);}return classBagV7(a,k);};
const classShowBagV7=showBag;showBag=function(...a){classShowBagV7(...a);const it=P.bag.find(x=>x.uid===bagSel?.uid);if(it?.slot==='weapon'&&it.type!==CLS().weapon){const b=overlay.querySelector('[data-act="equip"]');if(b){b.disabled=true;b.textContent='非本职业兵器';}}};
const classManualV7=manualAction;manualAction=function(a,k){if(['manual-on','manual-swap'].includes(a)&&!treeOwned(k))return toast('此心法不属于本职业。');return classManualV7(a,k);};
const classSetupV7=showSetup;showSetup=function(){classSetupV7();const p=overlay.querySelector('.panel');for(const x of p.querySelectorAll('p'))if(x.textContent.includes('其他兵器也能用'))x.textContent='职业限定本命兵器，专属伤害加成保留。每个职业拥有独立技能树，随境界解锁。';};
const classItemsV7=itemLines;itemLines=function(it){const out=classItemsV7(it);if(it.slot==='weapon')return out.filter(t=>!t.includes('可正常装备')).concat(it.type===CLS()?.weapon?'职业专属 · 本命伤害 +25%':'非本职业兵器 · 无法装备');return out;};
let treeBack=null;
function showTree(back){if(back)treeBack=back;if(state==='play')pause();state='skill-tree';const cls=CLS();showOverlay(`<div class="panel"><p class="journey-kicker">${cls.name} · 独立传承</p><h2>本命技能树</h2><p class="sub">${realmName(P.lvl)} · 研习点 ${P.treePoints||0} · 属性点 ${P.attrPts||0}</p><p class="help">升级仍可三选一。也可主动研习：每重消耗 1 研习点，耗尽后使用 1 属性点。相连前置需要二重，突破对应境界后解锁；本命兵器伤害加成保留。</p><div class="tree-columns">${[0,1,2,3].map(t=>`<section><h3>${REALMS[t]}</h3>${cls.pool.filter(k=>V7_TREE[k].tier===t).map(k=>{const n=V7_TREE[k],s=SK[k],l=P.sk[k]||0;return `<article class="tree-node ${l?'learned':''} ${treeGate(k)?'':'locked'}"><span class="tree-icon">${skillIcon(s)}</span><h3>${s.name}</h3><small>${l}/${s.max} 重 ${P.evo[k]?'· 已悟真意':''}</small><p>${s.desc(Math.max(1,l))}</p><small>${n.parent?'↑ '+SK[n.parent].name+' 二重':'本命起点'}</small>${btn('v7-learn',l>=s.max?'已圆满':treeGate(k)?'研习一重':'尚未解锁',k,'ghost',!canTake(k)||!((P.treePoints||0)+P.attrPts))}</article>`;}).join('')}</section>`).join('')}</div><details><summary>本职业心法</summary><div class="supply-grid">${V7_PASSIVES[P.cls].map(k=>`<article><h3>${skillIcon(SK[k])} ${SK[k].name}</h3><p>${SK[k].desc()}</p>${btn('v7-learn',`${P.sk[k]||0}/${SK[k].max} · 研习`,k,'ghost',!canTake(k)||!((P.treePoints||0)+P.attrPts))}</article>`).join('')}</div></details><div class="actions">${btn('v7-tree-back','返回',null,'ghost')}</div></div>`);}
function learnTree(k){if(state!=='skill-tree'||!canTake(k))return false;const reserve=P.treePoints||0;if(reserve+P.attrPts<=0)return false;if(addSkill(k)!==1)return false;if(reserve>0)P.treePoints--;else P.attrPts--;persistLoadout();showTree();return true;}
const treeMapV7=showMap;showMap=function(){treeMapV7();overlay.querySelector('.world-top .actions')?.insertAdjacentHTML('beforeend',btn('v7-tree','技能树',null,'ghost'));};
const treePauseV7=pause;pause=function(){treePauseV7();if(state==='pause')overlay.querySelector('.panel')?.insertAdjacentHTML('beforeend',`<div class="actions">${btn('v7-tree','职业技能树',null,'ghost')}${btn('v7-options','操作与画面',null,'ghost')}</div>`);};
function optionsV7(){state='combat-options';showOverlay(`<div class="panel"><h2>操作与画面</h2><div class="battle-settings">${btn("v7-hd","视角："+(settings.hdView===false?"俯视":"斜侧"),null,"ghost")}${btn('v7-shake','屏幕震动：'+(settings.shakeEnabled?'开':'关'),null,'ghost')}${btn('v7-clear','清晰战场：'+(settings.clearBattle?'开':'关'),null,'ghost')}${btn('v7-joy','摇杆：'+(settings.joyMode==='fixed'?'固定左下':'随触点浮动'),null,'ghost')}</div><p class="help">关闭震动会同时关闭暴击、受击和技能引起的震动。清晰战场减少装饰、粒子和普通伤害数字，保留敌方预警。设置会随存档保存。</p>${btn('v7-options-back','返回',null,'ghost')}</div>`);}
// Do not let a second finger steal movement while the first is steering.
cvs.addEventListener('pointerdown',e=>{if(state!=='play')return;if(joy&&joy.id!==e.pointerId){e.stopImmediatePropagation();return;}if(settings.joyMode==='fixed'){e.stopImmediatePropagation();if(e.clientX>W*.55)return;joy={id:e.pointerId,ox:82,oy:H-112,x:e.clientX,y:e.clientY};cvs.setPointerCapture(e.pointerId);}},true);
const clearInputV7=()=>{joy=null;for(const k in keys)delete keys[k];};addEventListener('blur',clearInputV7);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInputV7();if(state==='play')pause();}});
const baseInputV7=inputVec;inputVec=function(){if(joy){const dx=joy.x-joy.ox,dy=joy.y-joy.oy,d=Math.hypot(dx,dy);if(d<=5)return{x:0,y:0};const speed=Math.min(1,(d-5)/32);return{x:dx/d*speed,y:dy/d*speed};}return baseInputV7();};
const pickUpdateV7=updOrbs;updOrbs=function(dt){for(const o of orbs)if(Math.hypot(o.x-P.x,o.y-P.y)<Math.max(110,P.st.pick*1.35))o.mag=true;pickUpdateV7(dt);};
const orbArtV7=drawOrb;drawOrb=function(o){if(o.heal||o.chest||o.stone)return orbArtV7(o);const c=ctx,r=(o.v>=10?10:7.5)*(settings.clearBattle?1.15:1);c.save();c.translate(o.x,o.y);c.fillStyle='#06332f';c.strokeStyle='#ccffed';c.lineWidth=1.5;c.shadowColor='#72ffd4';c.shadowBlur=0;c.beginPath();c.moveTo(0,-r*1.4);c.lineTo(r,0);c.lineTo(0,r);c.lineTo(-r,0);c.closePath();c.fillStyle=o.v>=10?'#f0d589':'#70e1b5';c.fill();c.stroke();c.shadowBlur=0;c.strokeStyle='#ffffff99';c.beginPath();c.moveTo(0,-r);c.lineTo(-r*.4,0);c.lineTo(0,r*.65);c.stroke();c.restore();};
let critShakeAt=-10;
const impactV7=hit;hit=function(...a){const len=texts.length,hp=a[0]?.hp;impactV7(...a);if(a[0]?.hp<hp&&texts.length>len&&texts[texts.length-1].crit&&settings.shakeEnabled&&time-critShakeAt>.12){shake=Math.max(shake,2.7);critShakeAt=time;}};
function drawDamageV7(t){if(settings.clearBattle&&!t.crit&&!t.heal&&texts.indexOf(t)%3!==0)return;const c=ctx;c.save();const alpha=Math.max(0,1-t.t/.7),scale=t.crit?1+.22*Math.max(0,1-t.t/.16):1;c.translate(t.x,t.y-t.t*(t.crit?48:30));c.scale(scale,scale);c.globalAlpha=alpha;c.textAlign='center';c.lineJoin='round';c.font=`900 ${t.crit?24:t.heal?17:15}px 'Microsoft YaHei',sans-serif`;c.strokeStyle='#082026';c.lineWidth=t.crit?4:3;const text=(t.heal&&typeof t.v==='number'?'+':'')+(typeof t.v==='number'?Math.round(t.v):t.v);c.strokeText(text,0,0);if(t.crit){const g=c.createLinearGradient(0,-23,0,3);g.addColorStop(0,'#fff5cb');g.addColorStop(.5,'#ffe388');g.addColorStop(1,'#ff8d43');c.fillStyle=g;}else c.fillStyle=t.heal?'#9affcf':'#f0efe5';c.fillText(text,0,0);if(t.crit){c.font='bold 10px sans-serif';c.fillStyle='#ffe8ab';c.fillText('暴击',0,-25);}c.restore();}
const drawingV7=draw;draw=function(){document.body.classList.toggle('in-combat',!!STAGE);if(!settings.shakeEnabled)shake=0;else shake=Math.min(shake,4);drawingV7();if(STAGE&&state==='play'&&settings.joyMode==='fixed'&&!joy){ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.strokeStyle='#c5e5d277';ctx.lineWidth=2;ctx.fillStyle='#09242b66';ctx.beginPath();ctx.arc(82,H-112,47,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#c5e5d266';ctx.beginPath();ctx.arc(82,H-112,18,0,7);ctx.fill();ctx.restore();}};
const siegeSpawnV7=spawn;spawn=function(beh,x,y,extra){const core=STAGE?.obj==='guard'&&STAGE.core,idx=core?(STAGE.siegeSpawnIndex=(STAGE.siegeSpawnIndex||0)+1):0,attacker=!!core&&beh!=='boss'&&idx%3!==0;let ex={...extra};if(attacker){const angle=idx*2.399963,r=300+idx%3*45;x=core.x+Math.cos(angle)*r;y=core.y+Math.sin(angle)*r;ex.toCore=true;ex.siegeRole=beh==='ranged'?'siege':'assault';}const e=siegeSpawnV7(beh,x,y,ex);if(core&&!attacker)e.toCore=false;if(e.boss){e.bossV7=true;e.pattern=({bamboo:['bear','fox'],desert:['general','drought'],underworld:['wuchang','demon']})[P.scene]?.[(journey().routes[RUN.ch]||0)%2]||e.skin;e.skin=e.pattern;e.name=SKIN_NAME[e.skin]||e.name;e.intent=null;e.bossNext=2.5;e.bossStep=0;e.kind=-1;e.cc=999;e.shot=999;}else if(e.elite){e.specialNext=4;}return e;};
function initBossV7(e){if(!e.bossV7){e.bossV7=true;e.pattern=e.skin;e.intent=null;e.bossNext=2;e.bossStep=0;}e.kind=-1;e.cc=999;e.shot=999;e.charge=0;}
function planBoss(e){const n=e.bossStep||0,enr=e.hp<e.maxHp*.5,angle=Math.atan2(P.y-e.y,P.x-e.x);let a={t:0,dur:enr?.9:1.25,x:e.x,y:e.y,angle,r:125,len:300,w:60,label:'蓄势'};
 switch(e.pattern){case'bear':Object.assign(a,n%2?{shape:'circle',r:150,label:'撼地重踏'}:{shape:'line',label:'蛮荒冲锋',len:330,w:70});break;case'fox':Object.assign(a,{shape:'fan',label:'狐火扇舞',gap:.6});break;case'general':Object.assign(a,n%2?{shape:'cross',label:'十字军令',len:360,w:36}:{shape:'line',label:'破军斩',len:330,w:85});break;case'drought':Object.assign(a,{shape:'meteors',label:'赤地炎狱',spots:[{x:P.x,y:P.y},{x:P.x+130,y:P.y-90},{x:P.x-140,y:P.y+80}],r:65});break;case'wuchang':Object.assign(a,{shape:'ring',label:'阴阳锁魂 · 靠近或远离',r:195,inner:80});break;default:Object.assign(a,n%3===2?{shape:'summon',label:'百鬼来朝'}:{shape:'fan',label:enr?'冥门双轮':'冥门轮转',gap:.78});break;}
 e.intent=a;e.bossStep=n+1;e.bossNext=enr?3.8:5.2;
}
function intentHit(a,x,y){const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy),forward=dx*Math.cos(a.angle)+dy*Math.sin(a.angle),side=-dx*Math.sin(a.angle)+dy*Math.cos(a.angle);if(a.shape==='line')return forward>=0&&forward<=a.len&&Math.abs(side)<a.w/2;if(a.shape==='cross')return(Math.abs(dx)<a.w/2&&Math.abs(dy)<a.len/2)||(Math.abs(dy)<a.w/2&&Math.abs(dx)<a.len/2);if(a.shape==='ring')return d>a.inner&&d<a.r;if(a.shape==='meteors')return a.spots.some(p=>Math.hypot(x-p.x,y-p.y)<a.r);return a.shape==='circle'&&d<a.r;}
function executeBoss(e,a){if(['fan'].includes(a.shape)){const count=e.hp<e.maxHp*.5?20:14;for(let i=0;i<count;i++){const ang=a.angle-Math.PI+i*Math.PI*2/count;if(Math.abs(Math.atan2(Math.sin(ang-a.angle),Math.cos(ang-a.angle)))<a.gap)continue;shoot(e,ang,155,e.dmg*.55);const b=ebullets[ebullets.length-1];b.r=7;b.color=e.pattern==='fox'?'#ffaf69':'#c4a1ff';}return;}if(a.shape==='summon'){for(let i=0;i<5;i++)spawn('swarm',e.x+Math.cos(i*1.26)*85,e.y+Math.sin(i*1.26)*85,{afxN:0});return;}pack.hazard(a,e);if(intentHit(a,P.x,P.y))hurt(e.dmg*.9,e);if(STAGE?.core&&intentHit(a,STAGE.core.x,STAGE.core.y))STAGE.core.hp-=e.dmg*.65;
 if(a.shape==='line'&&e.pattern==='bear'){e.x=a.x+Math.cos(a.angle)*a.len;e.y=a.y+Math.sin(a.angle)*a.len;}
 const stage=STAGE;if(stage){stage.bossAfterglows||=[];stage.bossAfterglows.push({...a,t:0,dur:.45});if(a.shape==='meteors'){stage.bossFire||=[];for(const p of a.spots)stage.bossFire.push({...p,r:50,t:0,tick:0,dur:3.2,dmg:e.dmg*.13});}}
}
const aiV7=updEnemies;updEnemies=function(dt){const core=STAGE?.core,frozen=[];for(const e of enemies){if(e.dead)continue;if(e.boss){initBossV7(e);e.bossNext-=dt;if(!e.intent&&e.bossNext<=0)planBoss(e);if(e.intent){e.intent.t+=dt;frozen.push([e,e.spd]);e.spd=0;if(e.intent.t>=e.intent.dur){const a=e.intent;e.intent=null;executeBoss(e,a);if(state!=='play')return;}}}else if(e.elite){e.specialNext=(e.specialNext??4)-dt;if(e.specialNext<=0){e.specialNext=6;const target=e.toCore&&core?core:P;e.intent={shape:'circle',x:target.x,y:target.y,r:60,angle:0,t:0,dur:1.2,label:'妖将落印'};}if(e.intent){e.intent.t+=dt;if(e.intent.t>=e.intent.dur){const a=e.intent;e.intent=null;executeBoss(e,a);if(state!=='play')return;}}}
 if(core&&e.toCore&&e.ranged&&Math.hypot(e.x-core.x,e.y-core.y)<290){frozen.push([e,e.spd]);e.spd=0;e.siegeShot=(e.siegeShot||0)-dt;if(e.siegeShot<=0){e.siegeShot=2.4;const a=Math.atan2(core.y-e.y,core.x-e.x);shoot(e,a,150,e.dmg*.3);ebullets[ebullets.length-1].coreTarget=true;}}
 }aiV7(dt);for(const [e,speed]of frozen)e.spd=speed;
};
const bulletV7=updBullets;updBullets=function(dt){const shots=ebullets.filter(b=>b.coreTarget);ebullets=ebullets.filter(b=>!b.coreTarget);for(const b of shots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;const core=STAGE?.core;if(core&&Math.hypot(b.x-core.x,b.y-core.y)<core.r+b.r){core.hp-=b.dmg;b.life=0;}if(b.life>0)ebullets.push(b);}const keep=ebullets.filter(b=>b.coreTarget);ebullets=ebullets.filter(b=>!b.coreTarget);bulletV7(dt);ebullets.push(...keep);};
const stageV7=startStage;startStage=function(n){migrateClassTree();stageV7(n);critShakeAt=-10;STAGE.bossAfterglows=[];STAGE.bossFire=[];if(STAGE.core)banner('守阵：红色攻阵妖物会直扑阵眼，离开也不会转移目标。');};
const updateV7=update;update=function(dt){updateV7(dt);if(state!=='play'||!STAGE)return;const s=STAGE;s.bossAfterglows=(s.bossAfterglows||[]).filter(a=>(a.t+=dt)<a.dur);s.bossFire=(s.bossFire||[]).filter(a=>(a.t+=dt)<a.dur);for(const a of s.bossFire){a.tick-=dt;if(a.tick<=0){a.tick=.7;if(Math.hypot(P.x-a.x,P.y-a.y)<a.r)hurt(a.dmg,null);if(state!=='play')break;}}if(settings.clearBattle){if(fx.length>100)fx.splice(0,fx.length-100);if(texts.length>40)texts.splice(0,texts.length-40);}};
function paintIntent(a,after=false){const c=ctx;c.save();c.translate(a.x,a.y);c.strokeStyle=after?'#fff0bc':'#ffb087';c.fillStyle=after?'#fff0ad24':'#ed4d3a35';c.lineWidth=after?4:2.5;c.setLineDash(after?[]:[10,5]);c.beginPath();if(a.shape==='line'){c.rotate(a.angle);c.rect(0,-a.w/2,a.len,a.w);}else if(a.shape==='cross'){c.rect(-a.w/2,-a.len/2,a.w,a.len);c.rect(-a.len/2,-a.w/2,a.len,a.w);}else if(a.shape==='ring'){c.arc(0,0,a.r,0,7);c.moveTo(a.inner,0);c.arc(0,0,a.inner,0,7,true);}else if(a.shape==='meteors'){for(const p of a.spots){c.moveTo(p.x-a.x+a.r,p.y-a.y);c.arc(p.x-a.x,p.y-a.y,a.r,0,7);}}else if(a.shape==='fan'){c.arc(0,0,150,a.angle+a.gap,a.angle+Math.PI*2-a.gap);c.lineTo(0,0);c.closePath();}else c.arc(0,0,a.r||90,0,7);c.fill('evenodd');c.stroke();c.setLineDash([]);c.restore();if(!after){c.save();c.textAlign='center';c.font='bold 15px sans-serif';c.strokeStyle='#071d26';c.lineWidth=4;c.fillStyle='#fff0c9';const label=a.label+' '+Math.max(0,a.dur-a.t).toFixed(1)+'s';hdView.intent(c,a,label);c.restore();}}
const worldV7=drawPhase1World;drawPhase1World=function(){worldV7();if(!STAGE)return;for(const a of STAGE.bossFire||[]){ctx.save();ctx.fillStyle='#ee723944';ctx.strokeStyle='#efad60';ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,7);ctx.fill();ctx.stroke();ctx.restore();}for(const a of STAGE.bossAfterglows||[])paintIntent(a,true);for(const e of enemies){if(e.dead)continue;if(e.intent)paintIntent(e.intent);if(e.toCore){ctx.save();ctx.strokeStyle='#ff9077';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x-8,e.y-e.r-12);ctx.lineTo(e.x,e.y-e.r-5);ctx.lineTo(e.x+8,e.y-e.r-12);ctx.stroke();ctx.restore();}}};
// Replace dexterity/minigame encounters with visible costs and optional real combat.
const replacedModes=new Set(['sequence','memory','catch','pipes','balance','route','timing']);let encounterV7=null;
const atlasV7=openAtlasEvent;openAtlasEvent=function(n){atlasV7(n);const e=MEV?.event;if(!e||!replacedModes.has(e.mode))return;encounterV7={node:n.id,event:e.id};state='encounter-choice';inEncounter=true;const material=['herb','gear','ash'][RUN.ch];showOverlay(`<div class="panel"><p class="journey-kicker">${route().name} · 修行中的抉择</p>${eventIllustration(e)}<p class="story">${encounterStoryV7(e)}</p><div class="encounter-paths">${btn('v7-event','稳妥疏导','safe','card',P.stones<20,'消耗 20 灵石，获得 '+SUPPLIES[material].name+' ×2 与回春丹。')}${btn('v7-event','迎战守护者','fight','card',false,'进入一场精英战，额外获得地域材料 ×4、悟道札。胜利后领取。')}${btn('v7-event','带走散落灵物','leave','card',false,'无需小游戏，获得一份地域材料，继续上路。')}</div></div>`);};
const completeV7=completeNode;completeNode=function(id){if(STAGE?.encounterLoot&&!STAGE.failed&&!RUN.path.includes(id)){grantSupply(['herb','gear','ash'][RUN.ch],4);grantSupply('insight');STAGE.encounterLoot=false;}return completeV7(id);};
// Six portraits are sliced once and reused by the list and conversations.
const npcPortraits=Object.fromEntries(Object.keys(TRAVELERS).map(k=>[k,'assets/npc-'+k+'.webp']));
function portraitMarkup(k){return npcPortraits[k]?artImage(npcPortraits[k],TRAVELERS[k].name+'立绘','npc-portrait'):'';}
const peopleV7=showPeople;showPeople=function(){peopleV7();const cards=overlay.querySelectorAll('.journey-card');availablePeople().forEach(([k],i)=>{cards[i]?.querySelector('.journey-avatar')?.insertAdjacentHTML('beforebegin',portraitMarkup(k));});};
const personV7=showPerson;showPerson=function(k){personV7(k);const panel=overlay.querySelector('.panel');if(panel&&npcPortraits[k]){const content=document.createElement('div');while(panel.firstChild)content.appendChild(panel.firstChild);panel.classList.add('portrait-dialog');panel.innerHTML=portraitMarkup(k);panel.appendChild(content);}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled||!b.dataset.act.startsWith('v7-'))return;e.stopImmediatePropagation();const a=b.dataset.act,k=b.dataset.k;
 if(a==='v7-hd'){settings.hdView=settings.hdView===false;persist();optionsV7();}else if(a==='v7-tree'){const back=STAGE?()=>{state='play';pause();}:showMap;showTree(back);}else if(a==='v7-tree-back')treeBack?.();else if(a==='v7-learn')learnTree(k);else if(a==='v7-options')optionsV7();else if(a==='v7-options-back'){state='play';pause();}else if(a==='v7-shake'){settings.shakeEnabled=!settings.shakeEnabled;persist();optionsV7();}else if(a==='v7-clear'){settings.clearBattle=!settings.clearBattle;persist();optionsV7();}else if(a==='v7-joy'){settings.joyMode=settings.joyMode==='fixed'?'floating':'fixed';clearInputV7();persist();optionsV7();}
 else if(a==='v7-event'&&state==='encounter-choice'&&encounterV7){const n=nodeById(encounterV7.node);if(!n||RUN.path.includes(n.id))return;if(k==='safe'&&P.stones<20)return;P.journal||=[];if(!P.journal.includes(encounterV7.event))P.journal.push(encounterV7.event);encounterV7=null;if(k==='fight'){startStage({...n,type:'elite'});STAGE.encounterLoot=true;STAGE.rushReady=0;summonFinal();}else if(k==='safe'||k==='leave'){const mat=['herb','gear','ash'][RUN.ch];if(k==='safe'){P.stones-=20;grantSupply(mat,2);grantSupply('potion');}else grantSupply(mat);completeNode(n.id);}}
},true);

const journalV7=showJournal;showJournal=function(){journalV7();const sub=overlay.querySelector('.sub');if(sub)sub.textContent='36 则地域奇遇 · 抉择、迎战、交易与问道 · '+(P?.journal?.length||0)+' 则已见闻';for(const card of overlay.querySelectorAll('.codex-entry')){const e=ATLAS_EVENTS.find(e=>e.title===card.querySelector('h3')?.textContent);if(e&&replacedModes.has(e.mode)){card.querySelector('small').textContent='疏导灵脉 / 迎战守护者 / 取走灵物'+(P?.journal?.includes(e.id)?' · 已见闻':'');card.querySelector('p').textContent=encounterStoryV7(e);}}};

function encounterStoryV7(e){return ({sequence:'风声中夹着求救的传音。一位受困修士请你疏导灵脉，林中的守护妖物却已被惊动。',pipes:'断裂的水渠截住了灵泉。你可以雇人疏导灵脉，也可以击败盘踞泉眼的妖将，拿走它守护的材料。',memory:'药圃的主人受了伤，药童正在抢救残存灵草。帮助他们稳住灵脉，或深入药圃驱逐妖物，都能带回收获。',balance:'此地灵气逆流，闭关的修士不敢出定。花费灵石请人稳住灵脉，或迎战引发异变的守护者，由你决定。',catch:'灵物循着光芒逃进妖物领地。你可以布下灵石诱回它们，也可以闯入领地迎战，或者只收集路边遗落的材料。',route:'前路被守护妖物盘踞。同行修士愿意收取灵石开辟安全通路；若有把握，也可以正面迎战，取走更多遗珍。',timing:'古老法器正在苏醒，逸散的灵力引来了守护者。可请人封住灵脉稳妥取宝，也可迎战它，独取深处的珍藏。'})[e.mode]||'此地灵力流动，前路有多种选择。';}

/* Presentation-only handbook; no change to combat, drops or progression rules. */
const GUIDE131=[
 {tab:'怎么移动',title:'你负责走位，角色自动攻击',art:'✥ <span>拖动移动<br>自动出招</span> → ◇',steps:['电脑用 WASD 或方向键；手机按住战场拖动。','靠近妖物进入攻击范围即可自动出招，不需要连点攻击。','危险区域亮起时先离开，再回来输出。'],tip:'暂停 → 操作与画面，可以切换固定左下摇杆、关闭震动或开启清晰战场。'},
 {tab:'升级选技',title:'捡灵气，突破后选一个成长方向',art:'◇ ◇ → <span>修为积累</span> → ↑',steps:['打败妖物后，靠近发光的灵气结晶即可吸收。','突破时从三个选项中选一个：学新招或提高已有技能。','职业技能树可在地图或暂停菜单打开。新招可能需要更高境界和前置技能二重。'],tip:'主动研习先用研习点，不足时消耗属性点。不要把所有点数当成免费技能点。'},
 {tab:'过关目标',title:'先看目标，再决定站在哪里',art:'<span>坚守 / 清剿<br>守阵 / 斩将 / 伏魔</span>',steps:['屏幕上方显示本关目标。坚守应对兽潮，清剿击败足够妖物，斩将或伏魔击败指定敌人。','守阵要保护阵眼：红色标记妖物会攻击阵眼，跑远不能保住它。','首领攻击有范围和倒计时，优先避开危险区域。'],tip:'右下角鸣钟可以提前迎战，但也会更早带来敌人。新手先稳住当前局面，不必每次都按。'},
 {tab:'地图与行囊',title:'选路线，整理装备，再出发',art:'<span>地图选路</span> → <span>行囊整备</span> → ⚔',steps:['地图上只有可通行节点能进入；每章首个节点前可以选择地域路线。','行囊可换装备和使用物资。武器必须属于本职业；战斗中先暂停再操作。','低品阶装备可预览一键分解；珍贵装备可以锁定。人物与同行里可交谈、接委托和邀请已熟悉的故人。'],tip:'奇遇会写明消耗与奖励。看清代价再选择，不想冒险就选择稳妥或少量收益的路线。'},
 {tab:'存档与备份',title:'自动保存，也给自己留一份备份',art:'<span>自动保存</span> → <span>导出备份</span> → <span>导入恢复</span>',steps:['战斗每 5 秒及暂停时保存，完成节点回到地图后也会保存。','商店和奇遇请完成操作并返回地图；中途退出可能回到最近检查点。','首页「存档与恢复」或暂停「存档与备份」可以导出、复制存档码和导入。'],tip:'目前没有账号云存档。微信清理数据、换浏览器或换设备前，请把备份保存到游戏外。'},
 {tab:'随时重看',title:'第一轮，先学会活下来',art:'<span>躲预警</span> → <span>捡灵气</span> → <span>看目标</span>',steps:['遇到压力先走位，不要站在危险范围内硬打。','守阵优先清理攻阵妖物；状态不好时别急着鸣钟。','首页、地图和战斗暂停菜单都有「新手指引」，随时可以重看。'],tip:'这是操作手册，不会替你花资源、改变职业或重置存档。现在可以回去开始修行。'}
];
let guideContext131=null,guideIndex131=0;
const guideLayer131=document.createElement('div');guideLayer131.id='guide-layer';guideLayer131.hidden=true;guideLayer131.setAttribute('role','dialog');guideLayer131.setAttribute('aria-modal','true');guideLayer131.setAttribute('aria-labelledby','guide-heading');document.body.appendChild(guideLayer131);
function showGuide131(i=0,first=false){if(guideContext131)return;if(state==='play')pause();guideContext131={state,focus:document.activeElement,first};state='guide';joy=null;guideIndex131=i;overlay.inert=true;renderGuide131();}
function renderGuide131(){const g=GUIDE131[guideIndex131];guideLayer131.hidden=false;guideLayer131.innerHTML=`<section class="guide-panel"><div class="guide-top"><span>新手指引 · ${guideIndex131+1} / ${GUIDE131.length}</span><button class="btn ghost" data-guide="close">${guideContext131.first?'跳过指引':'关闭指引'}</button></div><nav class="guide-tabs" aria-label="指引章节">${GUIDE131.map((g,i)=>`<button class="btn ghost" data-guide="tab" data-page="${i}" aria-current="${i===guideIndex131}">${g.tab}</button>`).join('')}</nav><h2 id="guide-heading" tabindex="-1">${g.title}</h2><div class="guide-visual" aria-hidden="true">${g.art}</div><ol>${g.steps.map(x=>`<li>${x}</li>`).join('')}</ol><p class="guide-tip">${g.tip}</p><div class="actions"><button class="btn ghost" data-guide="prev" ${guideIndex131===0?'disabled':''}>上一步</button><button class="btn" data-guide="next">${guideIndex131===GUIDE131.length-1?'明白了，返回游戏':'下一步'}</button></div></section>`;guideLayer131.scrollTop=0;guideLayer131.querySelector('h2').focus({preventScroll:true});}
function closeGuide131(){if(!guideContext131)return;const prev=guideContext131;guideContext131=null;guideLayer131.hidden=true;overlay.inert=false;state=prev.state;settings.guideSeen131=true;persist();prev.focus?.focus?.({preventScroll:true});}
guideLayer131.addEventListener('click',e=>{const b=e.target.closest('[data-guide]');if(!b||b.disabled)return;const a=b.dataset.guide;if(a==='close'||a==='next'&&guideIndex131===GUIDE131.length-1)return closeGuide131();if(a==='next')guideIndex131++;if(a==='prev')guideIndex131--;if(a==='tab'){const i=+b.dataset.page;if(!Number.isInteger(i)||i<0||i>=GUIDE131.length)return;guideIndex131=i;}renderGuide131();});
document.addEventListener('keydown',e=>{if(!guideContext131)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();return closeGuide131();}if(e.key==='Tab'){const list=[...guideLayer131.querySelectorAll('button:not(:disabled)')],idx=list.indexOf(document.activeElement);if(e.shiftKey&&(idx<=0)||!e.shiftKey&&(idx<0||idx===list.length-1)){e.preventDefault();list[e.shiftKey?list.length-1:0].focus();}}else if(e.target.tagName!=='BUTTON')e.preventDefault();e.stopImmediatePropagation();},true);
function addGuideButton131(){const area=overlay.querySelector('.world-top .actions')||overlay.querySelector('.panel .actions');if(area&&!area.querySelector('[data-act="guide131"]'))area.insertAdjacentHTML('beforeend',btn('guide131','新手指引',null,'ghost'));}
for(const entry of ['title','map','pause']){if(entry==='title'){const f=showTitle;showTitle=function(...a){f(...a);addGuideButton131();};}if(entry==='map'){const f=showMap;showMap=function(...a){f(...a);addGuideButton131();};}if(entry==='pause'){const f=pause;pause=function(...a){f(...a);if(state==='pause')addGuideButton131();};}}
const beginGuide131=beginRun;beginRun=function(...a){beginGuide131(...a);if(!settings.guideSeen131)showGuide131(0,true);};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="guide131"]');if(!b)return;e.stopImmediatePropagation();showGuide131();},true);
// Preserve a paused battle when the browser closes while the handbook is open.
window.addEventListener('pagehide',e=>{if(!guideContext131)return;e.stopImmediatePropagation();const current=state;state=guideContext131.state;if(state==='pause'&&STAGE)captureBattle();state=current;},true);

/* Clear completion feedback; rewards and completion criteria remain unchanged. */
const uxReward=showReward;
showReward=function(){uxReward();if(RW&&!RW.fail){const panel=overlay.querySelector('.panel');if(panel&&!panel.querySelector('.completion-note'))panel.insertAdjacentHTML('afterbegin','<p class="completion-note" role="status">✓ 本关目标已完成 · 领取一项奖励后，即可进入下一节点</p>');}};


/* ================================================================
   问道篇 · 因果与暗线（v1.4.0，Claude）
   独立模块：只包装现有函数，不修改原有代码。
   永久数据：META.karma；本世数据：P.journey.karma
   ================================================================ */
const WENDAO_VERSION = '1.4.0';

/* —— 剧情数据 —— */
// 主线 9 段 × 2 个选择 → 心性（ren 仁 / zhi 执 / qi 契）与关键因果
const K_STORY = [
  [ [{ x:'ren' }, { x:'zhi' }], [{ x:'ren', f:'jiming' }, { x:'zhi' }], [{ x:'ren' }, { x:'zhi', f:'zhengwu' }] ],
  [ [{ x:'ren' }, { x:'zhi' }], [{ x:'qi', f:'gaizhen' }, { x:'zhi', f:'zhengci' }], [{ x:'qi' }, { x:'zhi' }] ],
  [ [{ x:'qi' }, { x:'ren' }], [{ x:'qi' }, { x:'zhi' }], [{ x:'qi' }, { x:'ren' }] ],
];
const XIN_NAME = { ren:'仁', zhi:'执', qi:'契' };
const XIN_DESC = { ren:'救人、记名、守护他人', zhi:'追查真相、独自决定', qi:'信任同伴、共同承担' };

// 主线段落的「因果回响」：满足条件时，在原文后多出一句
const K_ECHO = {
  '0:0': [ M => M.mem.includes(1) && M.life > 1, '这页断简，你好像读过很多遍了。连纸角那道折痕，都折在同一个地方。' ],
  '0:1': [ M => (M.bonds.yan || 0) >= 1, '燕归舟的手按在碑上很久，像是在等碑里的人先开口。' ],
  '0:2': [ M => M.mem.includes(3), '你下意识去找最后一块腰牌。它还不在这里——至少这一世还不在。' ],
  '1:0': [ (M, k) => k.flags.jiming, '你抄下的那些名字里，有一个的笔迹，与鲤七账册上的一模一样。' ],
  '1:2': [ M => M.stele >= 1, '念到师父的名字之前，你先默念了一遍碑上那些被凿掉的名字。' ],
  '2:0': [ M => M.mem.includes(4), '那个背影，和梦里提灯把你抱出黑暗的人，一模一样。' ],
  '2:1': [ M => (M.bonds.su || 0) >= 1, '苏照夜指着星图一角：“看，这一颗是你。它亮过很多次了。”' ],
  '2:2': [ M => M.mem.includes(7), '你想起断简的后半句。这一次，你没有回头，也没有一个人走。' ],
};

// 七片记忆
const K_MEMORY = {
  1: ['钟声', '你梦见山门的钟响了三夜。你数着钟声，忽然发现这不是第一次数——每一次，都是第三夜之后，师父没有回来。醒来时，枕下仍是那页断简。'],
  2: ['渡口', '灰白的河上有一只小船。摆渡人没有回头，只说了一句：“又是你。”你想问他是谁，船已经靠岸。岸边的石阶，你好像走过很多遍。'],
  3: ['腰牌', '祭坛下那一排腰牌，你一块块看过去。最后一块是新的，木纹还泛着光，上面刻的是你的名字。你伸手去拿，它碎成了灰。'],
  4: ['师父的手', '很小的时候，你在一片黑暗里哭。有人提着灯走进来，衣袖上全是血。他把你抱起来，说：“别怕，这一次我带你出去。”是师父的声音。'],
  5: ['轮回井', '井很深，井底沉着无数点微光，像落进水里的星。你认出其中一点在发抖——那是你自己的魂火，正被一寸寸拉回井底。'],
  6: ['账本', '摆渡人的账本摊在船头。每一页都是同一个名字，后面只写一个字：“归”。这个名字写满了整整一本。那是你的名字。'],
  7: ['师父的信', '断简缺的那一半，终于完整了。师父的字很稳：“阵会把你一次次送回来。我去做守门人，你就不必再回来了。若你还是来了——别回头，也别一个人走。”'],
};
const K_MEMORY_HINT = {
  1: '走完一世，便会想起。', 2: '走得再远一些。', 3: '祭坛下的证物，或许不该交出去。', 4: '摆渡人知道你的过去。',
  5: '幽冥深处有一口井。', 6: '与摆渡人相识多世，又轮回多次之后。', 7: '把被凿去的名字，一个个找回来。',
};

// 无名碑：每一世补全三个名字（第一章「记下被抹去的名字」+ 第二章「完整保存证词」）
const K_STELE = [
  ['顾长庚', '许观澜', '温在野'],
  ['陆听潮', '沈无咎', '阮青禾'],
  ['宋知秋', '白守拙', '第九行墨迹最新，刻的是你师父的名字。'],
];

// 故人：宿缘台词（第 1 世相识 / 第 2 世起）
const K_KNOWN = {
  yun:  ['“你……我们在哪里见过吗？你的脉象，我好像摸过。”', '“又见面了。这一次，别再一个人走到最后。”'],
  yan:  ['“这把断剑见了你就鸣。奇怪，它从不认生。”', '“你来了。我还欠你一壶酒，上一回没来得及喝。”'],
  tang: ['“你看机关的眼神，像是早就拆过一次。”', '“老朋友。图纸我又改了一版，这次你得活着看完。”'],
  li:   ['“客官面熟。我们做过生意？”', '“你的账我一直记着。这一世，先别急着结清。”'],
  deng: ['“……又是你。”', '“我替你记着每一次。这一程，我陪你多渡一段。”'],
  su:   ['“星图上有一颗星，和你同时亮起。”', '“你回来了。星图上你那一串，又长了一颗。”'],
};

// 故人个人线（第一、二段；第三段留待下个版本）
const K_ARCS = {
  yun: [
    { t:'疫村的井', b:'山下疫村的病人，身上都有同样的青斑。沈青蘅蹲在井边，舀起一瓢水对着光看：“不是毒。是灵气，浓得不该出现在凡人的井里。”她抬头看你，等你决定先做什么。',
      c:[['先帮她煎药救人', 'ren', '你们守着药炉熬了一夜。天亮时，第一个孩子退了热。沈青蘅说：“病根还在，但人先活下来了。”'],
         ['随她去查井的源头', 'zhi', '井脉一路通向山腹，越往深处，灵气越浊。沈青蘅在石壁上做了个记号：“这股气，是从某座阵里漏出来的。”']] },
    { t:'阵下之泉', b:'你们循着井脉，找到旧阵漏出浊气的泉眼。沈青蘅按住泉边的石头，忽然停住：“我是不是……也这样找过一次？和你一起？”封住泉眼能救下这一村，浊气却会流向下游。',
      c:[['封住泉眼，先救眼前的人', 'ren', '泉眼封住了。沈青蘅背起药篓往下游走：“那边的人，我去一个个看。你别管我，往前走。”'],
         ['留着泉眼，记下它的位置', 'qi', '沈青蘅把泉眼画进随身的药谱：“等你找到不吃人的阵心，这里就是第一处要补的地方。我等你回来。”']] },
  ],
  yan: [
    { t:'剑鸣', b:'修剑的炉火映在燕归舟脸上。他第一次说起那柄断剑的来历：“是我师兄的。我们约好一起出关，他先一步进了封印，再没出来。”',
      c:[['帮他继续修剑', 'qi', '你们一锤一锤敲到天亮。断剑仍是断的，剑鸣却比昨夜清亮了许多。燕归舟难得笑了：“它认你。”'],
         ['问他师兄为何入封印', 'zhi', '燕归舟沉默很久：“宗门说他是去镇妖。可镇妖的人，为什么要提前写好遗书？”']] },
    { t:'剑魂', b:'界碑前，断剑忽然自己鸣响。一道剑影从碑中走出，向燕归舟抱拳——是他的师兄。剑影只说了一句：“归舟，别等了。”燕归舟握剑的手在抖。',
      c:[['劝燕归舟放下', 'ren', '剑影散去前，向你点了点头。燕归舟把断剑收回鞘中：“他让我别等。可我总得送他一程。”'],
         ['答应他，一起把师兄带出来', 'qi', '燕归舟把断剑横在你们之间：“这句话，我记下了。哪一世都算数。”']] },
  ],
  tang: [
    { t:'祖传的齿轮', b:'唐问机腰间挂着一枚老齿轮，刻着一个“唐”字。你在旧阵炉心见过一模一样的齿轮。他察觉你的目光，下意识用袖子遮了遮。',
      c:[['装作没看见', 'ren', '你移开目光，聊起渡船的榫卯。唐问机松了口气，过了一会儿，自己低声说：“谢谢。等我想好怎么说。”'],
         ['当面问他', 'zhi', '唐问机苦笑：“你眼睛真尖。那是我家的东西。至于它为什么会在阵里……让我再查查，查清了一定告诉你。”']] },
    { t:'先祖手稿', b:'唐问机摊开一卷发黄的手稿：“旧阵是我先祖造的。他本意是镇住妖潮，后来宗门改了阵心，让它吃人的魂火。我修了一辈子机关，都在替他还账。”',
      c:[['这不是你的罪', 'ren', '唐问机把手稿卷起来，又慢慢展开：“你说得对。可总得有人把它改回来——那个人，可以是我。”'],
         ['那就一起把账算清', 'qi', '唐问机在手稿空白处画下第一笔：“好。先祖造了一座吃人的阵，我就造一座不吃人的。你替我盯着。”']] },
  ],
  li: [
    { t:'不收的珠子', b:'鲤七什么都收，唯独把你递来的潮珠推了回来：“你的东西，我收过一次了。”说完他自己也愣住，像是说漏了嘴。',
      c:[['追问“一次”是什么时候', 'zhi', '鲤七摇着扇子打哈哈：“说错了，说错了。做买卖的，嘴快。”可他翻账册的手，停在了某一页上。'],
         ['笑着收回珠子', 'ren', '鲤七看着你，忽然叹了口气：“你这人，每次都这样。”你问他“每次”是什么意思，他已经去招呼别的客人了。']] },
    { t:'不翻的那一页', b:'鲤七的账册里，有一页用红线缝死了。他说那是“欠得最久的一笔账”。红线的缝隙里，你看见了两个字：守门。',
      c:[['替他保守秘密', 'ren', '鲤七把账册合上，第一次没有讨价还价：“这份人情，我记一辈子。也许不止一辈子。”'],
         ['请他拆开那一页', 'zhi', '鲤七摸着红线，摇了摇头：“还不是时候。等你把碑上的名字都找回来，我就拆给你看。”']] },
  ],
  deng: [
    { t:'无名游魂', b:'安置游魂时，一个游魂忽然向你深深一拜，叫你“恩人”。你不记得自己救过谁。无灯在船头淡淡地说：“它比你记性好。”',
      c:[['送它过河', 'ren', '游魂上了船，回头望了你三次。无灯撑篙离岸：“上一回，你也是这样送它的。”'],
         ['问它在哪里见过你', 'zhi', '游魂张了张嘴，却说不出话。无灯替它答：“在你不记得的地方。别急，有些事，你会一点点想起来。”']] },
    { t:'又是你', b:'船行到河心，无灯终于开口：“你还记得上一次吗？你也站在这个位置，问我同一句话。”河水下有无数点微光，正缓缓沉向深处。',
      c:[['我记得一点', 'qi', '无灯第一次回头看你：“那就够了。记得一点的人，才走得出去。”'],
         ['告诉我上一次发生了什么', 'zhi', '无灯沉默了很久：“上一次，你死在界门前。再上一次，也是。这条河，送你回来过很多回。”']] },
  ],
  su: [
    { t:'多出来的星', b:'苏照夜的星图上，有一颗星本不该存在。她核了三百年的旧图，每一份都没有它；可每次观星，它都在同一个位置亮起。',
      c:[['那颗星是什么？', 'zhi', '苏照夜在那颗星旁写了个问号：“我也想知道。但我注意到，它亮起的那一天，你恰好上了山。”'],
         ['也许是有人在等', 'ren', '苏照夜怔了一下，笑了：“观星的人，很少这样想。不过……也许你说得对。”']] },
    { t:'往世之星', b:'苏照夜把那颗星周围的暗星连成一条线：“这些都是你。每一颗，是你的一世。你死过很多次，每次都回到这里。”',
      c:[['这些星会一直增加吗？', 'zhi', '苏照夜的笔停在半空：“按旧星图，会。直到某一世，有人在这串星的末尾，补上第四笔。”'],
         ['那就让下一颗亮得久一点', 'qi', '苏照夜把这句话写在星图边上：“我会看着它。这一次，别让我看着它熄灭。”']] },
  ],
};

// 秘闻（暗线）在因果簿中的显示
const K_SECRETS = [
  { id:'fourth', name:'第四笔', hint:'苏照夜说，旧星图上少了一笔。', done:M => M.ends.includes('renew') },
  { id:'stele', name:'无名碑', hint:'碑上被凿去的名字，需要有人一世一世地找回来。', done:M => M.stele >= 3, prog:M => M.stele + '/3' },
  { id:'liname', name:'鲤七的真名', hint:'鲤七的账册里，有一页从不翻开。', done:() => false },
  { id:'ledger', name:'摆渡人的账本', hint:'无灯总是说：“又是你。”', done:M => M.mem.includes(6) },
  { id:'sword', name:'断剑重铸', hint:'燕归舟的断剑，鸣声里藏着另一个人。', done:() => false },
  { id:'plan', name:'改阵图', hint:'唐问机说过：若你要留这座阵，他来改它。', done:() => false },
  { id:'end', name:'轮回尽处', hint:'当你想起一切的时候。', done:() => false },
];
const XIN_EPILOGUE = {
  ren:'你记住了许多人的名字，他们也记住了你。',
  zhi:'你把真相一寸寸挖了出来，代价也由你一寸寸承受。',
  qi:'最后那一步，你不是一个人迈出去的。',
};

/* —— 数据存取 —— */
function kmeta(){
  META.karma ||= {};
  const M = META.karma;
  if (!M.v){
    M.v = 1; M.life = M.life || META.runs || 0; M.mem = M.mem || []; M.bonds = M.bonds || {}; M.arcs = M.arcs || {};
    M.ends = M.ends || []; M.deaths = M.deaths || 0; M.stele = M.stele || 0; M.pendingDream = M.pendingDream || null;
    if ((META.runs || 0) > 0 && !M.mem.includes(1)) M.mem.push(1);
    for (const k of Object.keys(TRAVELERS)) if (contact(k) >= 30 && !M.bonds[k]) M.bonds[k] = 1;
  }
  M.mem ||= []; M.bonds ||= {}; M.arcs ||= {}; M.ends ||= [];
  return M;
}
function jk(){
  const j = journey(); if (!j) return null;
  j.karma ||= { flags:{}, xin:{ ren:0, zhi:0, qi:0 }, arcDone:{}, dream:null, dreamShown:false, ended:false };
  const k = j.karma; k.flags ||= {}; k.xin ||= { ren:0, zhi:0, qi:0 }; k.arcDone ||= {};
  return k;
}
const topXin = k => ['qi', 'ren', 'zhi'].sort((a, b) => k.xin[b] - k.xin[a])[0];
const bondOf = n => kmeta().bonds[n] || 0;
const esc = s => String(s).replace(/[<>&]/g, c => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;' })[c]);
if (!document.getElementById('wendao-style')) document.head.insertAdjacentHTML('beforeend', `<style id="wendao-style">
.karma-echo{color:#e6c879;font-style:italic;border-left:3px solid #e6c87966;padding-left:12px}
.karma-sec{margin-top:18px;text-align:left}.karma-sec h3{margin:0 0 8px;color:#e6c879}
.karma-row{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:15px;line-height:1.7}
.karma-list p{margin:4px 0;line-height:1.7}.karma-dim{opacity:1;color:#c7d8d3}
.karma-line{margin:6px 0 0;font-size:14px;color:#e6c879}
</style>`);

/* —— 主线选择写入因果 —— */
const kChooseStory = chooseStory;
chooseStory = function(i){
  try {
    if (state === 'story' && storyPending && [0, 1].includes(i) && !journey().seen[storyPending.key]){
      const { ch, beat } = storyPending, m = K_STORY[ch] && K_STORY[ch][beat] && K_STORY[ch][beat][i], k = jk();
      if (m && k){ k.flags['s' + ch + beat + i] = true; if (m.f) k.flags[m.f] = true; k.xin[m.x]++; }
    }
  } catch (e) {}
  return kChooseStory(i);
};

/* —— 主线段落加入因果回响 —— */
const kEnterNode = enterNode;
enterNode = function(id){
  const r = kEnterNode(id);
  try {
    if (state === 'story' && storyPending){
      const e = K_ECHO[storyPending.ch + ':' + storyPending.beat], body = overlay.querySelector('.panel .story');
      if (e && body && e[0](kmeta(), jk())) body.insertAdjacentHTML('afterend', `<p class="story karma-echo">${e[1]}</p>`);
    }
  } catch (e) {}
  return r;
};

/* —— 开局：计入世数，准备前世的梦 —— */
const kNewRun = newRun;
newRun = function(...a){
  const r = kNewRun(...a);
  try { const M = kmeta(), k = jk(); M.life++; if (M.pendingDream){ k.dream = M.pendingDream; M.pendingDream = null; } } catch (e) {}
  return r;
};
function showDream(n, first){
  const m = K_MEMORY[n]; if (!m) return;
  state = 'dream';
  showOverlay(`<div class="panel"><p class="journey-kicker">记忆碎片 · ${n}/7</p><h2>${m[0]}</h2><p class="story">${m[1]}</p>
    <div class="actions">${first ? btn('k-dream-ok', '醒来', null, 'red') : btn('j-story', '返回剧情手札', null, 'ghost')}</div></div>`);
}
const kShowMap = showMap;
showMap = function(){
  const k = P && RUN ? jk() : null;
  if (k && k.dream && !k.dreamShown) return showDream(k.dream, true);
  const r = kShowMap();
  try {
    const M = kmeta(), ban = overlay.querySelector('.journey-banner');
    if (ban && P) ban.insertAdjacentHTML('beforeend', `<p class="karma-line">第 ${M.life} 世 · 记忆 ${M.mem.length}/7 · 心性 ${XIN_NAME[topXin(k)]}</p>`);
  } catch (e) {}
  return r;
};

/* —— 故人：宿缘台词与个人线 —— */
function arcState(n){
  const M = kmeta(), k = jk(), seg = (M.arcs[n] || 0) + 1;
  if (seg > 2 || k.arcDone[n]) return null;
  if (seg === 1 && contact(n) < 15) return { seg, lock:'好感达到 15 后，会愿意和你说起往事。' };
  if (seg === 2 && bondOf(n) < 1) return { seg, lock:'需要在某一世与他结为知交（宿缘 1 世）。' };
  return { seg };
}
const kShowPerson = showPerson;
showPerson = function(n){
  const r = kShowPerson(n);
  try {
    if (state !== 'person' || !TRAVELERS[n]) return r;
    const b = bondOf(n), story = overlay.querySelector('.panel .story');
    if (b >= 1 && story) story.insertAdjacentHTML('beforebegin', `<p class="story karma-echo">${K_KNOWN[n][b >= 2 ? 1 : 0]}</p>`);
    const st = arcState(n), back = overlay.querySelector('[data-act="j-people"]'), A = K_ARCS[n];
    if (back && A){
      let html = `<section class="journey-banner"><h3>往事 · 宿缘 ${b} 世</h3>`;
      if (!st) html += `<p>${(kmeta().arcs[n] || 0) >= 2 ? '他的往事，你已听到这里。后面的故事，要等以后。' : '这一世，他已经说过一段往事了。'}</p>`;
      else if (st.lock) html += `<p>${st.lock}</p>`;
      else html += `<p>第 ${st.seg} 段：「${A[st.seg - 1].t}」</p>${btn('k-arc', '听他说起往事', n, 'ghost')}`;
      back.insertAdjacentHTML('beforebegin', html + '</section>');
    }
  } catch (e) {}
  return r;
};
function showArc(n){
  const st = arcState(n); if (!st || st.lock) return;
  const a = K_ARCS[n][st.seg - 1]; state = 'arc';
  showOverlay(`<div class="panel">${typeof portraitMarkup === 'function' ? portraitMarkup(n) : ''}<p class="journey-kicker">${TRAVELERS[n].name} · 往事 ${st.seg}</p><h2>${a.t}</h2>
    <p class="story">${a.b}</p>${a.c.map((c, i) => btn('k-arcc', c[0], n + ':' + i, 'story-choice ghost')).join('')}
    <div class="actions">${btn('j-npc', '以后再说', n, 'ghost')}</div></div>`);
}
function chooseArc(v){
  const [n, si] = String(v).split(':'), i = +si, st = arcState(n);
  if (state !== 'arc' || !st || st.lock || ![0, 1].includes(i)) return;
  const a = K_ARCS[n][st.seg - 1], c = a.c[i], M = kmeta(), k = jk();
  M.arcs[n] = st.seg; k.arcDone[n] = true; k.flags['arc:' + n + ':' + st.seg + ':' + i] = true; k.xin[c[1]]++;
  addContact(n, 5); record(`${TRAVELERS[n].name}说起「${a.t}」：你选择${c[0]}。`);
  captureMap();
  showOverlay(`<div class="panel"><p class="journey-kicker">${TRAVELERS[n].name} · 往事 ${st.seg} · 心性 ${XIN_NAME[c[1]]} +1</p><h2>${a.t}</h2>
    <p class="story">${c[2]}</p><p class="help">好感 +5</p><div class="actions">${btn('j-npc', '返回', n, 'red')}</div></div>`);
}

/* —— 一世结束：结算记忆、宿缘、无名碑 —— */
function lifeEnd(win){
  const M = kmeta(), k = jk(), j = journey(), rep = { bonds:[], mem:null, stele:false };
  if (!win) M.deaths++;
  if (win){ const e = j.ending || 'guard'; if (!M.ends.includes(e)) M.ends.push(e); }
  for (const n of Object.keys(TRAVELERS)) if (contact(n) >= 30){ M.bonds[n] = (M.bonds[n] || 0) + 1; rep.bonds.push(n); }
  if (k.flags.jiming && k.flags.zhengci && M.stele < 3){ M.stele++; rep.stele = true; }
  const ok = { 1:true, 2:RUN.ch >= 1, 3:!!k.flags.zhengwu, 4:contact('deng') >= 30, 5:RUN.ch >= 2 && (j.routes[2] || 0) === 0,
               6:(M.bonds.deng || 0) >= 2 && M.life >= 5, 7:M.stele >= 3 };
  const got = [1, 2, 3, 4, 5, 6, 7].find(n => !M.mem.includes(n) && ok[n]);
  if (got){ M.mem.push(got); M.mem.sort((a, b) => a - b); M.pendingDream = got; rep.mem = got; }
  rep.xin = topXin(k);
  return rep;
}
const kGameOver = gameOver;
gameOver = function(win){
  let rep = null;
  try { if (P && RUN){ const k = jk(); if (k && !k.ended){ k.ended = true; rep = lifeEnd(win); } } } catch (e) {}
  const r = kGameOver(win);
  try {
    persist();
    const panel = overlay.querySelector('.panel');
    if (rep && panel){
      const M = kmeta(), lines = [];
      if (rep.mem) lines.push(`你想起了一些事：记忆碎片「${K_MEMORY[rep.mem][0]}」（${M.mem.length}/7），下一世开始时会梦见它。`);
      if (rep.bonds.length) lines.push(`宿缘加深：${rep.bonds.map(n => `${TRAVELERS[n].name}（${M.bonds[n]} 世）`).join('、')}。`);
      if (rep.stele) lines.push(`无名碑上又找回了三个名字（${M.stele}/3）。`);
      if (win) lines.push(XIN_EPILOGUE[rep.xin]);
      if (lines.length) panel.insertAdjacentHTML('beforeend', `<section class="journey-banner karma-sec"><h3>因果 · 第 ${M.life} 世</h3>${lines.map(t => `<p>${t}</p>`).join('')}</section>`);
    }
  } catch (e) {}
  return r;
};

/* —— 剧情手札：因果簿 —— */
const kShowStoryBook = showStoryBook;
showStoryBook = function(){
  const r = kShowStoryBook();
  try {
    const M = kmeta(), k = jk(), back = overlay.querySelector('.panel [data-act="map"]'); if (!back || !k) return r;
    const xin = Object.keys(XIN_NAME).map(x => `<span>${XIN_NAME[x]} ${k.xin[x]}<small class="karma-dim">（${XIN_DESC[x]}）</small></span>`).join('');
    const mem = [1, 2, 3, 4, 5, 6, 7].map(n => M.mem.includes(n)
      ? btn('k-mem', `${n} · ${K_MEMORY[n][0]}`, n, 'ghost sm')
      : `<span class="karma-dim">${n} · ？？？ —— ${K_MEMORY_HINT[n]}</span>`).join('');
    const bonds = Object.keys(TRAVELERS).filter(n => TRAVELERS[n].ch <= RUN.ch || bondOf(n) > 0)
      .map(n => `<span>${TRAVELERS[n].name}：好感 ${contact(n)} · 宿缘 ${bondOf(n)} 世 · 往事 ${M.arcs[n] || 0}/3</span>`).join('');
    const names = K_STELE.slice(0, M.stele).flat();
    const stele = names.length ? names.map(t => `<p>${t}</p>`).join('') : '<p class="karma-dim">碑面空空。被凿去的名字，要在同一世里「记下名字」并「保存证词」才能找回。</p>';
    const sec = K_SECRETS.map(s => s.done(M) ? `<p>✦ ${s.name} · 已解开${s.prog ? '（' + s.prog(M) + '）' : ''}</p>`
      : `<p class="karma-dim">？？？ · ${s.hint}${s.prog ? '（' + s.prog(M) + '）' : ''}</p>`).join('');
    back.insertAdjacentHTML('beforebegin', `
      <section class="karma-sec"><h3>因果簿 · 第 ${M.life} 世</h3><p class="help" style="text-align:left">你的选择会被记住。有些因果跨越轮回，在很久以后才结出果。</p></section>
      <section class="karma-sec"><h3>本世心性</h3><div class="karma-row">${xin}</div></section>
      <section class="karma-sec"><h3>记忆碎片 ${M.mem.length}/7</h3><div class="karma-row">${mem}</div></section>
      <section class="karma-sec"><h3>宿缘</h3><div class="karma-row">${bonds || '<span class="karma-dim">尚未结识故人。</span>'}</div></section>
      <section class="karma-sec karma-list"><h3>无名碑 ${M.stele}/3</h3>${stele}</section>
      <section class="karma-sec karma-list"><h3>秘闻</h3>${sec}</section>`);
  } catch (e) {}
  return r;
};

/* —— 按钮处理 —— */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled || !b.dataset.act.startsWith('k-')) return;
  e.stopImmediatePropagation(); if (!P || !RUN) return;
  const a = b.dataset.act, k = b.dataset.k;
  try { audioInit(); sfx('click'); } catch (err) {}
  if (a === 'k-dream-ok'){ const c = jk(); c.dreamShown = true; captureMap(); showMap(); }
  else if (a === 'k-mem') showDream(+k, false);
  else if (a === 'k-arc') showArc(k);
  else if (a === 'k-arcc') chooseArc(k);
}, true);
kmeta();


/* ================================================================
   配乐模块（v1.5，Claude）：场景配乐、交叉淡化、按需加载
   曲目放在 assets/music/；任一曲目加载失败时，自动退回原有的合成古筝。
   ================================================================ */
const MUSIC_BASE = 'assets/music/';
const MUSIC_VOL = 0.55, MUSIC_FADE = 1.8, MUSIC_LOOP_XF = 2.5;
const MUSIC = { cur:null, want:null, a:null, b:null, unlocked:false, failed:{}, playing:false };
function musicScene(){
  const sc = (P && P.scene) || (RUN && CHAPTERS[RUN.ch] && CHAPTERS[RUN.ch].scene) || 'bamboo';
  return ['bamboo', 'desert', 'underworld'].includes(sc) ? sc : 'bamboo';
}
function musicWant(){
  const s = state;
  if (s === 'win') return 'ending';
  if (['story', 'dream', 'arc', 'local-story', 'ending-choice', 'over'].includes(s)) return 'story';
  if (STAGE && ['play', 'pause', 'levelup', 'event', 'bingjie'].includes(s)){
    const boss = STAGE.obj === 'boss' || (STAGE.boss && !STAGE.boss.dead);
    return boss ? 'battle_boss' : 'battle_' + musicScene();
  }
  if (!P || !RUN || ['title', 'setup', 'meta', 'savehub', 'journal'].includes(s)) return 'title';
  return 'map_' + musicScene();
}
// iOS 的 Safari 不允许网页直接改音量，所以经 Web Audio 增益节点控制；本地 file:// 打开时退回 el.volume
function musicEl(){
  const el = new Audio(); el.preload = 'auto'; el.loop = false; el.crossOrigin = 'anonymous';
  el.addEventListener('error', () => { if (el.dataset.track) MUSIC.failed[el.dataset.track] = true; });
  try {
    if (location.protocol !== 'file:' && SFX.ctx){ const src = SFX.ctx.createMediaElementSource(el), g = SFX.ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(SFX.ctx.destination); el._gain = g; }
  } catch (e) { el._gain = null; }
  if (!el._gain) el.volume = 0;
  return el;
}
const getVol = el => el._gain ? el._gain.gain.value : el.volume;
const setVol = (el, v) => { v = Math.max(0, Math.min(1, v)); if (el._gain) el._gain.gain.value = v; else el.volume = v; };
const musicOn = () => !META.muted && META.bgm !== false;
function musicFade(el, to, sec, done){
  if (!el) return;
  const from = getVol(el), t0 = performance.now();
  clearInterval(el._fade);
  el._fade = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
    try { setVol(el, from + (to - from) * k); } catch (e) {}
    if (k >= 1){ clearInterval(el._fade); if (done) done(); }
  }, 50);
}
function musicStart(track){
  const el = MUSIC.a && !MUSIC.a.paused && MUSIC.a.dataset.track ? (MUSIC.b ||= musicEl()) : (MUSIC.a ||= musicEl());
  const old = el === MUSIC.a ? MUSIC.b : MUSIC.a;
  el.dataset.track = track;
  if (!el.src || !el.src.endsWith(track + '.mp3')) el.src = MUSIC_BASE + track + '.mp3';
  try { el.currentTime = 0; } catch (e) {}
  setVol(el, 0);
  const p = el.play();
  if (p && p.catch) p.catch(() => { MUSIC.playing = false; });
  musicFade(el, MUSIC_VOL, MUSIC_FADE);
  if (old && !old.paused) musicFade(old, 0, MUSIC_FADE, () => { try { old.pause(); } catch (e) {} });
  MUSIC.cur = track; MUSIC.playing = true;
}
function musicStop(){
  for (const el of [MUSIC.a, MUSIC.b]) if (el && !el.paused) musicFade(el, 0, 0.8, () => { try { el.pause(); } catch (e) {} });
  MUSIC.cur = null; MUSIC.playing = false;
}
function musicTick(){
  if (!MUSIC.unlocked || document.hidden) return;
  if (!musicOn()){ if (MUSIC.cur) musicStop(); return; }
  const want = musicWant();
  if (MUSIC.failed[want]){ if (MUSIC.cur) musicStop(); return; }
  if (want !== MUSIC.cur){ musicStart(want); return; }
  const el = [MUSIC.a, MUSIC.b].find(e => e && !e.paused && e.dataset.track === MUSIC.cur);
  if (el && el.duration && el.duration - el.currentTime < MUSIC_LOOP_XF) musicStart(MUSIC.cur);
}
const musicActive = () => MUSIC.unlocked && musicOn() && !MUSIC.failed[musicWant()];
const _bgmTickM = bgmTick;
bgmTick = function(){ if (musicActive()) return; return _bgmTickM(); };
function musicUnlock(){
  if (MUSIC.unlocked) return;
  MUSIC.unlocked = true;
  try { audioInit(); } catch (e) {}
  MUSIC.a ||= musicEl(); MUSIC.b ||= musicEl();
  // 在用户手势内先把备用播放器「激活」一次，iOS 之后才允许它自动播放（交叉淡化要用）
  const b = MUSIC.b, t = musicWant();
  try { b.src = MUSIC_BASE + t + '.mp3'; b.dataset.track = t; b.muted = true; const p = b.play();
    if (p && p.then) p.then(() => { b.pause(); b.muted = false; }).catch(() => { b.muted = false; }); else { b.pause(); b.muted = false; } } catch (e) { b.muted = false; }
  musicTick();
}
addEventListener('pointerdown', musicUnlock, { capture:true });
addEventListener('keydown', musicUnlock, { capture:true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden){ for (const el of [MUSIC.a, MUSIC.b]) if (el && !el.paused){ el._resume = true; try { el.pause(); } catch (e) {} } }
  else for (const el of [MUSIC.a, MUSIC.b]) if (el && el._resume){ el._resume = false; const p = el.play(); if (p && p.catch) p.catch(() => {}); }
});
setInterval(musicTick, 400);


/* ================================================================
   v1.5.1 修复（Claude）
   1. 群体召唤每升一重都多 1 只；统御每重 +1（最多 3 重）；升级卡片写明「几只→几只」。
   2. 技能树、加点、行囊等页面重绘时，保留滚动位置与折叠区的展开状态。
   ================================================================ */
const SUMMON_EVERY_LEVEL = {
  wolfpack: { n:(l, ev) => ev ? 8 : 1 + l, dmg:(l, ev) => ev ? 30 : 7 + 3 * l },
  crows:    { n:(l, ev) => ev ? 7 : l,     dmg:(l, ev) => ev ? 26 : 7 + 3 * l },
  muku:     { n:(l, ev) => ev ? 7 : l,     dmg:(l, ev) => ev ? 36 : 10 + 4 * l },
  zhizhu:   { n:(l, ev) => ev ? 9 : 1 + l, dmg:(l, ev) => ev ? 14 : 4 + 2 * l },
  gu:       { n:(l, ev) => ev ? 8 : 1 + l, dmg:(l, ev) => ev ? 7 : 3 + 1.2 * l },
};
for (const [k, f] of Object.entries(SUMMON_EVERY_LEVEL)){
  if (!SK[k]) continue;
  const base = SK[k].stat;
  SK[k].stat = (l, ev) => Object.assign({}, base(l, ev), { n:f.n(l, ev), dmg:f.dmg(l, ev) });
}
const LEGION_MAX = 3;
const legionBonus = () => Math.min(LEGION_MAX, lv('legion'));
for (const k of Object.keys(SK)){
  const s = SK[k];
  if (k === 'legion' || s.sourcePassive === 'legion'){ s.max = LEGION_MAX; s.desc = () => '每个召唤技能的召唤数量 +1（每重 +1，最多 3 重）'; }
  if (s.summon && s.unit && ['melee', 'swarm', 'ranged'].includes(s.beh)){
    const first = s.desc;
    s.desc = function(l){
      if (l <= 1) return first.call(this, l);
      const a = this.stat(l - 1), b = this.stat(l), c = this.cnt || '只';
      return `${this.unit} ${a.n === b.n ? b.n : a.n + '→' + b.n} ${c}，伤害 ${Math.round(a.dmg)}→${Math.round(b.dmg)}`;
    };
  }
}
syncSummons = function(){
  const bonus = legionBonus();
  for (const k of Object.keys(SK)){
    if (!SK[k].summon) continue;
    const want = pack.count(k,P.sk[k] ? Math.min(12, S(k).n + bonus) : 0);
    let cur = SUMS.filter(a => a.sk === k);
    if (cur.length > want){ const drop = new Set(cur.slice(want)); SUMS = SUMS.filter(a => !drop.has(a)); cur = cur.slice(0, want); }
    while (cur.length < want){
      const a = { sk:k, kind:SK[k].kind, i:cur.length, x:P.x + rand(-30, 30), y:P.y + rand(-30, 30), cd:rand(0, 0.6), t:Math.random() * 6, face:0, cool:0 };
      SUMS.push(a); cur.push(a); FXX.push({ k:'shieldup', x:a.x, y:a.y, t:0, dur:0.4 });
    }
  }
};

/* —— 同一页面重绘时保留滚动位置和折叠状态 —— */
const screenKey = () => state + '|' + ((overlay.querySelector('.panel h2') || {}).textContent || '');
const _showOverlayKeep = showOverlay;
showOverlay = function(html){
  const same = !overlay.hidden ? screenKey() : null;
  const panel = overlay.querySelector('.panel');
  const top = overlay.scrollTop, ptop = panel ? panel.scrollTop : 0;
  const open = [...overlay.querySelectorAll('details[open] > summary')].map(s => s.textContent);
  _showOverlayKeep(html);
  if (same && same === screenKey()){
    overlay.querySelectorAll('details > summary').forEach(s => { if (open.includes(s.textContent)) s.parentElement.open = true; });
    overlay.scrollTop = top;
    const p2 = overlay.querySelector('.panel'); if (p2) p2.scrollTop = ptop;
  }
};

/* —— 轮回殿 · 道果（高阶修习）：给大量轮回点提供长期用途 —— */
Object.assign(UPS, {
  suhui:   { name:'宿慧',     max:3,  base:150, tier:2, eff:l => `开局境界 +${2 * l} 级，并获得 ${2 * l} 研习点和 ${2 * l} 属性点` },
  wenyang: { name:'本命温养', max:3,  base:200, tier:2, eff:l => `开局本命兵器为${['', '灵品', '宝品', '仙品'][l]}` },
  daoti:   { name:'先天道体', max:2,  base:300, tier:2, eff:l => `本命技能开局 +${l} 重` },
  hudao:   { name:'护道',     max:1,  base:500, tier:2, eff:() => '每一世额外复生 1 次' },
  fuze:    { name:'福泽',     max:3,  base:120, tier:2, eff:l => `开局灵石 +${150 * l}，机缘 +${2 * l}` },
  daoji:   { name:'道基',     max:50, base:40,  tier:2, eff:l => `所有伤害 +${2 * l}%，气血 +${8 * l}（可一直修习，花费逐重提高）` },
});
function applyDaoguo(){
  const c = CLS(), L = upLv;
  if (L('wenyang') && c) P.eq.weapon = genItem('weapon', L('wenyang'), 0, c.weapon);
  if (L('daoti') && c) for (let i = 0; i < L('daoti'); i++) addSkill(c.start);
  if (L('suhui')){ const n = 2 * L('suhui'); P.lvl += n; P.xpNext = need(P.lvl); P.attrPts += n; P.treePoints = (P.treePoints || 0) + n; }
  if (L('hudao')) P.revives += 1;
  if (L('fuze')){ P.stones += 150 * L('fuze'); P.bonus.luck = (P.bonus.luck || 0) + 2 * L('fuze'); }
  if (L('daoji')){ P.bonus.dmg = (P.bonus.dmg || 0) + 0.02 * L('daoji'); P.bonus.hp = (P.bonus.hp || 0) + 8 * L('daoji'); }
  recalc(); P.hp = P.st.maxHp;
}
const _newRunDaoguo = newRun;
newRun = function(...a){ const r = _newRunDaoguo(...a); try { applyDaoguo(); } catch (e) {} return r; };
const _showMetaDaoguo = showMeta;
showMeta = function(){
  _showMetaDaoguo();
  try {
    const rows = [...overlay.querySelectorAll('[data-act="buy"]')].filter(b => UPS[b.dataset.k] && UPS[b.dataset.k].tier === 2).map(b => b.closest('.mrow')).filter(Boolean);
    const first = overlay.querySelector('.mlist'); if (!rows.length || !first) return;
    first.insertAdjacentHTML('afterend', '<h3>道果 · 高阶修习</h3><p class="help" style="text-align:left;margin:0 0 8px">轮回点的长期用途。前五项强化开局，「道基」可以一直修习下去。</p><div class="mlist" id="daoguo-list"></div>');
    const box = overlay.querySelector('#daoguo-list'); rows.forEach(r => box.appendChild(r));
  } catch (e) {}
};


/* ================================================================
   v1.6.0 轻功（Claude）
   电脑按空格，手机双击屏幕：朝移动方向短距离冲刺，起步瞬间无敌。
   次数、无敌时间、距离、回复速度随境界成长；高品质云履与轮回殿「凌波」可再提升。
   ================================================================ */
const QG = { lastTapUp:0, lastTapX:0, lastTapY:0, down:null, fx:[] };
const QG_DUR = 0.13;
UPS.lingbo = { name:'凌波', max:1, base:400, tier:2, eff:() => '轻功次数 +1，轻功无敌时间 +0.04 秒' };
function qgStats(){
  const tier = Math.min(5, realmTier(P.lvl)), meta = upLv('lingbo'), boots = P.eq && P.eq.boots;
  const bootIf = boots ? (boots.rar >= 4 ? 0.08 : boots.rar >= 3 ? 0.04 : 0) : 0;
  return {
    charges:Math.min(3, 1 + (tier >= 2 ? 1 : 0) + (tier >= 4 ? 1 : 0) + (meta ? 1 : 0)),
    iframe:Math.min(0.3, 0.10 + 0.04 * Math.min(tier, 3) + bootIf + (meta ? 0.04 : 0)),
    dist:110 + 6 * tier,
    cd:Math.max(2.0, 3.2 - 0.24 * tier),
  };
}
function qgState(){ const s = qgStats(); P.qg ||= { c:s.charges, t:0 }; if (P.qg.c > s.charges) P.qg.c = s.charges; return s; }
function qgDash(){
  if (state !== 'play' || !P || !STAGE) return false;
  const s = qgState();
  if (P.dash && P.dash.t < P.dash.dur) return false;
  if (P.qg.c <= 0){ texts.push({ x:P.x, y:P.y - 30, v:'轻功回复中', t:0 }); return false; }
  const v = inputVec(), a = (v.x || v.y) ? Math.atan2(v.y, v.x) : (P.faceA || 0);
  P.dash = { t:0, dur:QG_DUR, vx:Math.cos(a) * s.dist / QG_DUR, vy:Math.sin(a) * s.dist / QG_DUR, a };
  P.qg.c--; P.inv = Math.max(P.inv, s.iframe);
  try { sfx('wind'); } catch (e) {}
  if (!META.qgUsed){ META.qgUsed = true; try { persist(); } catch (e) {} }
  return true;
}
const _updateQG = update;
update = function(dt){
  _updateQG(dt);
  if (state !== 'play' || !P || !STAGE) return;
  const s = qgState();
  if (P.qg.c < s.charges){ P.qg.t += dt; if (P.qg.t >= s.cd){ P.qg.t = 0; P.qg.c++; } } else P.qg.t = 0;
  const d = P.dash;
  if (d && d.t < d.dur){
    const k = Math.min(dt, d.dur - d.t); P.x += d.vx * k; P.y += d.vy * k; d.t += dt;
    QG.fx.push({ x:P.x, y:P.y, t:0, dur:0.25, a:d.a });
  }
  for (const f of QG.fx) f.t += dt;
  QG.fx = QG.fx.filter(f => f.t < f.dur);
  qgHud(s);
};
const _startStageQG = startStage;
startStage = function(node){
  if (P){ P.dash = null; P.qg = null; }
  QG.fx = [];
  const r = _startStageQG(node);
  try {
    qgState();
    if (!META.qgUsed && state === 'play') setTimeout(() => { if (state === 'play') banner(matchMedia('(pointer: coarse)').matches ? '双击屏幕 · 施展轻功' : '按空格 · 施展轻功'); }, 2600);
  } catch (e) {}
  return r;
};

/* —— 输入：空格 / 双击 —— */
addEventListener('keydown', e => {
  if (e.code !== 'Space' || state !== 'play') return;
  e.preventDefault(); if (!e.repeat) qgDash();
}, true);
addEventListener('keyup', e => { if (e.code === 'Space' && state === 'play') e.preventDefault(); }, true);
cvs.addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  const now = performance.now();
  if (now - QG.lastTapUp < 300 && Math.hypot(e.clientX - QG.lastTapX, e.clientY - QG.lastTapY) < 70){ QG.lastTapUp = 0; qgDash(); }
  QG.down = { t:now, x:e.clientX, y:e.clientY, id:e.pointerId };
}, true);
cvs.addEventListener('pointerup', e => {
  const d = QG.down; if (!d || d.id !== e.pointerId) return;
  const now = performance.now();
  if (now - d.t < 230 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 16){ QG.lastTapUp = now; QG.lastTapX = e.clientX; QG.lastTapY = e.clientY; }
  QG.down = null;
}, true);

/* —— 界面：次数显示与残影 —— */
function qgHud(s){
  let el = document.getElementById('qg-pips');
  if (!el){
    const bar = document.getElementById('hpbar'); if (!bar) return;
    bar.insertAdjacentHTML('afterend', '<span id="qg-pips" style="font-size:12px;letter-spacing:1px;color:#80c8ec;white-space:nowrap;pointer-events:none"></span>');
    el = document.getElementById('qg-pips');
  }
  const full = P.qg.c, prog = full < s.charges ? Math.floor(P.qg.t / s.cd * 100) : 100;
  const txt = '轻功 ' + '◆'.repeat(full) + '◇'.repeat(s.charges - full) + (full < s.charges ? ' ' + prog + '%' : '');
  if (el.textContent !== txt) el.textContent = txt;
}
const _drawWorldQG = drawPhase1World;
drawPhase1World = function(){
  _drawWorldQG();
  const c = ctx;
  for (const f of QG.fx){
    const k = f.t / f.dur;
    c.globalAlpha = 0.35 * (1 - k); c.fillStyle = '#80c8ec';
    c.beginPath(); c.ellipse(f.x, f.y - 4, 9, 15, 0, 0, 7); c.fill();
    c.globalAlpha = 0.5 * (1 - k); c.strokeStyle = '#e6f6ff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - Math.cos(f.a) * 26, f.y - Math.sin(f.a) * 26); c.stroke();
  }
  c.globalAlpha = 1;
};


/* ================================================================
   v1.6.0 轻功联动（Claude）
   职业轻功：学会本职业核心技能后自动激活，技能重数越高、进化后越强。
   云履轻功词条：宝品以上云履可能带，神品必带；可与职业轻功叠加。
   ================================================================ */
const SUMMON_KEYS = () => Object.keys(SK).filter(k => SK[k].summon);
const DASH_ARTS = {
  jian:   { need:['sword'], name:'剑气穿行', desc:'冲刺路径上的妖物全部受到剑气伤害' },
  fa:     { need:['ice', 'wind'], name:'寒霜步', desc:'冲刺路径结霜，妖物受伤并减速 2 秒' },
  ti:     { need:['fist', 'staff'], name:'崩山落', desc:'落地时震荡周围，造成伤害并短暂定身' },
  hun:    { need:['banner', 'drain'], name:'噬魂步', desc:'吸取穿过的妖物，造成伤害并回复气血' },
  yue:    { need:['sonic'], name:'惊弦', desc:'起步时奏出一圈音波，伤害并减速周围妖物' },
  array:  { need:['zhenpan'], name:'阵步', desc:'在起步处留下一座小阵盘，减速并持续伤害' },
  fu:     { need:['fire', 'zhenyao'], name:'遁符', desc:'起步处留下两道爆符，片刻后炸开' },
  yushou: { need:null, name:'唤灵', desc:'所有召唤物立即出击，并跟随你到落点' },
  kuilei: { need:['muku', 'tieku', 'nuku', 'huoku', 'zhizhu'], name:'替身傀', desc:'起步处留下一具替身傀儡，片刻后自爆' },
  du:     { need:['dart', 'miasma', 'gu', 'rot'], name:'毒影', desc:'冲刺路径上的妖物全部中毒' },
};
const DASH_FX = {
  pierce: { name:'穿影', desc:'冲刺路径上的妖物受到伤害' },
  burn:   { name:'焰踪', desc:'冲刺路径留下灼烧的火焰' },
  shield: { name:'护体', desc:'每次轻功后获得 6% 气血的护盾' },
  refund: { name:'回风', desc:'30% 几率不消耗轻功次数' },
};
function dashArt(){
  const a = P && DASH_ARTS[P.cls]; if (!a) return null;
  const need = a.need || SUMMON_KEYS();
  const lvl = Math.max(0, ...need.map(k => P.sk[k] || 0)); if (!lvl) return null;
  return Object.assign({ lvl, ev:need.some(k => P.evo[k]), cls:P.cls }, a);
}
const dashBase = () => Math.max(P.eq.weapon ? weaponDmg(P.eq.weapon) : 10, 12 + P.lvl * 1.5);
function pathEnemies(sx, sy, ex, ey, w){
  const dx = ex - sx, dy = ey - sy, L2 = dx * dx + dy * dy || 1;
  return enemies.filter(e => {
    if (e.dead) return false;
    const t = Math.max(0, Math.min(1, ((e.x - sx) * dx + (e.y - sy) * dy) / L2));
    return (e.x - sx - dx * t) ** 2 + (e.y - sy - dy * t) ** 2 < (w + e.r) ** 2;
  });
}
const DASH_TIMERS = [];
function dashStart(sx, sy){
  const art = dashArt(), base = dashBase(), A = P.st.area;
  if (!art) return;
  const f = (0.8 + 0.2 * art.lvl) * (art.ev ? 1.6 : 1);
  if (art.cls === 'yue'){ aoe(sx, sy, 110 * A, base * 0.6 * f, 160, 'g', { slow:1.5 }); fx.push({ k:'notes', x:sx, y:sy, r:110 * A, t:0, dur:0.6, seed:Math.random() * 9 }); }
  if (art.cls === 'array'){ STAGE.fz = STAGE.fz || []; STAGE.fz.push({ x:sx, y:sy, r:85 * A, t:0, dur:2.5, dmg:base * 0.3 * f, tick:0, stunT:0, stun:art.ev }); }
  if (art.cls === 'fu') for (let i = 0; i < 2; i++){ const x = sx + rand(-22, 22), y = sy + rand(-22, 22); DASH_TIMERS.push({ t:0.55, x, y, k:'fu', fn:() => explode(x, y, 60 * A, base * 1.0 * f, 'g') }); }
  if (art.cls === 'kuilei'){ DASH_TIMERS.push({ t:0.7, x:sx, y:sy, k:'kuilei', fn:() => { explode(sx, sy, 85 * A, base * 1.4 * f, 'w'); shake = Math.max(shake, 4); } }); }
  if (art.cls === 'yushou') for (const a of SUMS) a.cd = 0;
}
function dashEnd(sx, sy, ex, ey){
  const art = dashArt(), base = dashBase(), A = P.st.area, boots = P.eq.boots, dfx = boots && boots.dashFx;
  const ang = Math.atan2(ey - sy, ex - sx), len = Math.hypot(ex - sx, ey - sy);
  if (art){
    const f = (0.8 + 0.2 * art.lvl) * (art.ev ? 1.6 : 1);
    if (art.cls === 'jian'){ const crossed=pathEnemies(sx,sy,ex,ey,22), boost=swordSpirit.dash(crossed.length); for(const e of crossed)hit(e,base*1.2*f*boost,sx,sy,60,'w'); fx.push({ k:'thrust', x:sx, y:sy, a:ang, len, w:16, t:0, dur:0.25 }); }
    if (art.cls === 'fa') for (const e of pathEnemies(sx, sy, ex, ey, 26)) hit(e, base * 0.5 * f, sx, sy, 20, 'g', { slow:2 });
    if (art.cls === 'du') for (const e of pathEnemies(sx, sy, ex, ey, 26)){ hit(e, base * 0.2 * f, sx, sy, 10, 'g'); applyPoison(e, base * 0.4 * f, 4); }
    if (art.cls === 'hun'){ const hs = pathEnemies(sx, sy, ex, ey, 24); for (const e of hs) hit(e, base * 0.7 * f, sx, sy, 30, 'g'); heal(P.st.maxHp * 0.015 * Math.min(5, hs.length), true); }
    if (art.cls === 'ti'){ aoe(ex, ey, 90 * A, base * 1.3 * f, 200, 'w', { stun:0.5 }); fx.push({ k:'slam', x:ex, y:ey, r:90 * A, t:0, dur:0.35 }); shake = Math.max(shake, 5); }
    if (art.cls === 'yushou') for (const a of SUMS){ a.x = ex + rand(-40, 40); a.y = ey + rand(-40, 40); a.cd = 0; }
  }
  if (dfx === 'pierce') for (const e of pathEnemies(sx, sy, ex, ey, 22)) hit(e, base * 0.8, sx, sy, 40, 'w');
  if (dfx === 'burn') for (let i = 1; i <= 3; i++) zones.push({ x:sx + (ex - sx) * i / 3, y:sy + (ey - sy) * i / 3, r:34 * A, t:0, dur:2, tick:0, dmg:base * 0.25 });
  if (dfx === 'shield') addShield(P.st.maxHp * 0.06, 0);
  if (dfx === 'refund' && Math.random() < 0.3){ const s = qgStats(); if (P.qg.c < s.charges){ P.qg.c++; texts.push({ x:P.x, y:P.y - 30, v:'回风', t:0, heal:true }); } }
}
const _qgDashArts = qgDash;
qgDash = function(){
  const sx = P ? P.x : 0, sy = P ? P.y : 0, ok = _qgDashArts();
  if (ok){ P.dash.sx = sx; P.dash.sy = sy; try { dashStart(sx, sy); } catch (e) {} }
  return ok;
};
const _updateArts = update;
update = function(dt){
  _updateArts(dt);
  if (state !== 'play' || !P || !STAGE) return;
  const d = P.dash;
  if (d && d.sx != null && d.t >= d.dur && !d.ended){ d.ended = true; try { dashEnd(d.sx, d.sy, P.x, P.y); } catch (e) {} }
  for (let i = DASH_TIMERS.length - 1; i >= 0; i--){ const t = DASH_TIMERS[i]; t.t -= dt; if (t.t <= 0){ DASH_TIMERS.splice(i, 1); try { t.fn(); } catch (e) {} } }
};
const _startStageArts = startStage;
startStage = function(node){ DASH_TIMERS.length = 0; return _startStageArts(node); };
const _drawWorldArts = drawPhase1World;
drawPhase1World = function(){
  _drawWorldArts();
  const c = ctx;
  for (const t of DASH_TIMERS){
    c.globalAlpha = 0.6 + 0.4 * Math.sin(time * 20);
    if (t.k === 'fu'){ c.fillStyle = '#e6c879'; c.fillRect(t.x - 5, t.y - 8, 10, 16); c.fillStyle = '#c0392b'; c.fillRect(t.x - 1.5, t.y - 5, 3, 10); }
    else { c.fillStyle = '#9a6b3d'; c.fillRect(t.x - 5, t.y - 6, 10, 11); c.beginPath(); c.arc(t.x, t.y - 10, 4, 0, 7); c.fill(); c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(t.x, t.y - 16, 2, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
};

/* —— 云履轻功词条 —— */
const _genItemArts = genItem;
genItem = function(slot, rar, ch, type){
  const it = _genItemArts(slot, rar, ch, type);
  if (it && it.slot === 'boots' && it.rar >= 2 && (it.rar >= 4 || Math.random() < 0.5)) it.dashFx = pick(Object.keys(DASH_FX));
  return it;
};
const _itemLinesArts = itemLines;
itemLines = function(it){
  const out = _itemLinesArts(it);
  if (it && it.dashFx && DASH_FX[it.dashFx]) out.push(`<span class="r4">轻功·${DASH_FX[it.dashFx].name}：${DASH_FX[it.dashFx].desc}</span>`);
  return out;
};

/* —— 在技能树和功法面板写明当前的轻功联动 —— */
function dashArtNote(){
  const a = DASH_ARTS[P.cls]; if (!a) return '';
  const on = dashArt(), boots = P.eq.boots && P.eq.boots.dashFx && DASH_FX[P.eq.boots.dashFx];
  const needTxt = a.need ? a.need.map(k => SK[k] ? SK[k].name : k).join('或') : '任一召唤技能';
  return `<p class="help" style="text-align:left">轻功联动「${a.name}」：${a.desc}。${on ? `已激活（第 ${on.lvl} 重${on.ev ? '，已进化' : ''}）` : `学会${needTxt}后激活`}${boots ? `；云履「${boots.name}」：${boots.desc}` : ''}。</p>`;
}
for (const fn of ['showTree', 'showSkills']){
  if (typeof window[fn] !== 'function') continue;
  const orig = window[fn];
  window[fn] = function(...args){ const r = orig.apply(this, args); try { const h = overlay.querySelector('.panel .help') || overlay.querySelector('.panel .sub'); if (h && P) h.insertAdjacentHTML('afterend', dashArtNote()); } catch (e) {} return r; };
}


/* ================================================================
   v1.6.0 鸣钟赏（Claude）：提前迎战的奖励（参考塔防的「提前叫波」）
   - 灵石：每提前 1 秒得 1.2 ×（章节+1）；上一波残余妖物超过 25 只时 ×1.5（叠浪）
   - 战意：每次提前鸣钟 +1 层（最多 5 层，本关有效），每层伤害 +5%、修为获取 +8%
   - 提前召唤妖王/镇守（提前超过 5 秒）或战意 ≥3：本关战利品装备品质 +1
   - 本关每累计提前 15 秒，额外 +1 轮回点
   ================================================================ */
const RUSH = { manual:false };
function rushReward(saved){
  const s = STAGE; if (!s || saved <= 0.5) return;
  const alive = enemies.filter(e => !e.dead).length, overlap = alive > 25;
  const stones = Math.round(saved * 1.2 * (1 + s.ch) * (overlap ? 1.5 : 1));
  s.rushSaved = (s.rushSaved || 0) + saved; s.rushStones = (s.rushStones || 0) + stones;
  s.zhanyi = Math.min(5, (s.zhanyi || 0) + 1);
  P.stones += stones;
  texts.push({ x:P.x, y:P.y - 40, v:`鸣钟赏 +${stones} 灵石${overlap ? ' · 叠浪' : ''}`, t:0, heal:true });
  toast(`提前 ${Math.round(saved)} 秒迎战：灵石 +${stones}${overlap ? '（叠浪 ×1.5）' : ''}，战意 ×${s.zhanyi}`);
}
const _rushOrig = rush;
rush = function(){ RUSH.manual = true; try { return _rushOrig(); } finally { RUSH.manual = false; } };
const _assaultRush = assault;
assault = function(){
  const s = STAGE, early = RUSH.manual && s && !s.done ? (s.nextWave || 0) - (s.clock || 0) : 0;
  const r = _assaultRush();
  try { if (early > 0.5) rushReward(early); } catch (e) {}
  return r;
};
const _summonFinalRush = summonFinal;
summonFinal = function(){
  const s = STAGE, had = s && (s.boss || s.guardian);
  const due = s ? (s.fast ? 12 : s.obj === 'boss' ? 150 : 120) : 0, early = RUSH.manual && s && !had ? due - (s.clock || 0) : 0;
  const r = _summonFinalRush();
  try { if (early > 0.5 && (s.boss || s.guardian)){ rushReward(early); if (early > 5) s.rushFinal = true; } } catch (e) {}
  return r;
};
const zhanyi = () => (STAGE && STAGE.zhanyi) || 0;
const _hitRush = hit;
hit = function(e, dmg, ...rest){ return _hitRush(e, zhanyi() ? dmg * (1 + 0.05 * zhanyi()) : dmg, ...rest); };
const _gainXpRush = gainXp;
gainXp = function(v){ return _gainXpRush(zhanyi() ? v * (1 + 0.08 * zhanyi()) : v); };
const _hudRush = hud;
hud = function(){
  _hudRush();
  try {
    const s = STAGE, note = document.getElementById('rush-note'); if (!s || !note) return;
    note.textContent = (s.zhanyi || s.rushStones)
      ? `战意 ×${s.zhanyi || 0}（伤害 +${5 * (s.zhanyi || 0)}%）· 本关鸣钟赏 ${s.rushStones || 0} 灵石`
      : '提前迎战：越早鸣钟，灵石越多，并叠加战意';
  } catch (e) {}
};
const _finishStageRush = finishStage;
finishStage = function(win){
  const s = STAGE;
  if (win && s && s.rushSaved){
    s.rushPts = Math.floor(s.rushSaved / 15);
    if (s.rushPts) META.pts = (META.pts || 0) + s.rushPts;
  }
  const r = _finishStageRush(win);
  try {
    if (win && s && (s.rushFinal || (s.zhanyi || 0) >= 3) && RW && RW.opts){
      const i = RW.opts.findIndex(o => o.item && o.item.rar < 4);
      if (i >= 0){ const old = RW.opts[i].item; RW.opts[i].item = genItem(old.slot, old.rar + 1, old.ch, old.type); s.rushUpgraded = true; }
    }
  } catch (e) {}
  return r;
};
const _showRewardRush = showReward;
showReward = function(){
  const r = _showRewardRush();
  try {
    const s = STAGE; if (!s || !s.rushSaved || !RW || RW.fail) return r;
    const parts = [`提前 ${Math.round(s.rushSaved)} 秒`, `灵石 +${s.rushStones || 0}`, `战意 ×${s.zhanyi || 0}`];
    if (s.rushPts) parts.push(`轮回点 +${s.rushPts}`);
    if (s.rushUpgraded) parts.push('一件装备品质 +1');
    const sub = overlay.querySelector('.panel .sub');
    if (sub) sub.insertAdjacentHTML('afterend', `<p class="help" style="color:#e6c879">鸣钟赏：${parts.join(' · ')}</p>`);
  } catch (e) {}
  return r;
};


/* ================================================================
   v1.6.0 试玩反馈修正（Claude）
   地图上下滑动、加点说明、职业平衡、道基进度、技能范围特效、引妖（妖物翻倍）、
   出发前提醒、自动流畅模式、从容难度。
   ================================================================ */
document.head.insertAdjacentHTML('beforeend', `<style id="feedback-style">
.map-viewport{overflow-y:hidden!important;touch-action:pan-x pan-y;overscroll-behavior-x:contain}
.overlay{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.go-remind{margin:12px 0;padding:12px 14px;border:1px solid #e6c879;border-radius:8px;background:rgba(230,200,121,.12);text-align:left}
.go-remind b{color:#e6c879}.go-remind .actions{justify-content:flex-start;margin-top:8px}
#lure-btn{margin-left:8px}
</style>`);

/* —— 职业平衡：剑修加强生存，毒师削弱后期站撸 —— */
CLASSES.jian.st = { crit:0.03, hp:30, armor:0.05 };
applyPoison = function(e, dps, dur){
  if (!e || e.dead || !(dps > 0)) return;
  const tox = (1 + 0.10 * lv('toxin')) * (P.cls === 'du' && isMatch() ? 1.25 : 1), d2u = dur * (1 + 0.2 * lv('contagion'));
  const cur = e.psn || { dps:0, t:0, tick:0.5 };
  e.psn = { dps:Math.min(cur.dps * 0.6 + dps * tox, dps * tox * 2), t:Math.max(cur.t, d2u), tick:cur.tick };
};
if (SK.rot){ const r0 = SK.rot.stat; SK.rot.stat = (l, ev) => Object.assign({}, r0(l, ev), ev ? { psn:14, spread:3 } : { psn:2 + 1.5 * l, spread:Math.max(1, Math.floor((l + 1) / 2)) }); }
for (const k of Object.keys(SK)) if ((k === 'toxin' || SK[k].sourcePassive === 'toxin') && SK[k].cat === 'p') SK[k].desc = () => '毒素伤害 +10%';

/* —— 技能范围特效：回风剑轮等「环身」类技能 —— */
const RING_STYLES = { return:['#9fe3ff', '剑'], quake:['#d9a35b', '震'], soul:['#b597dc', '魂'], wave:['#80c8ec', '音'], slow:['#a9d8ff', '寒'], chain:['#ffd76a', '雷'], shield:['#e6c879', '罡'], spring:['#72ccab', '元'], heal:['#72ccab', '清'] };
const TVFX = [];
for (const k of Object.keys(SK)){
  const s = SK[k]; if (!s.upd || !k.includes('_') || s.cat === 'p') continue;
  let style; try { style = s.stat(1, false).style; } catch (e) {}
  if (!RING_STYLES[style]) continue;
  const u = s.upd;
  s.upd = function(dt, st){ const before = P.t[k] || 0, r = u.call(this, dt, st); if ((P.t[k] || 0) > before + 0.3) TVFX.push({ style, x:P.x, y:P.y, r:(st.r || 100) * P.st.area, t:0, dur:style === 'return' ? 0.6 : 0.5 }); return r; };
}

/* —— 引妖：本关妖物翻倍 —— */
const LURE = { inside:false };
advanceEl.insertAdjacentHTML('beforeend', '<button class="btn" id="lure-btn">引妖 · 妖物翻倍 [G]</button>');
const lureBtn = document.getElementById('lure-btn');
function lure(){
  const s = STAGE; if (state !== 'play' || !s || s.done || s.lured) return;
  s.lured = true; s.zhanyi = Math.min(5, (s.zhanyi || 0) + 1);
  banner('引妖 · 妖物翻倍'); try { sfx('drum'); } catch (e) {}
  toast('本关妖物翻倍：修为更多，战意 +1，通关额外奖励灵石。');
  try { captureBattle(); } catch (e) {}
}
lureBtn.addEventListener('click', () => { audioInit(); lure(); });
document.addEventListener('keydown', e => { if (e.code === 'KeyG' && state === 'play' && !e.repeat){ e.preventDefault(); lure(); } });
const _spawnLure = spawn;
spawn = function(beh, x, y, extra){
  const e = _spawnLure(beh, x, y, extra);
  const s = STAGE;
  if (s && s.lured && !s.done && !LURE.inside && !['boss', 'elite'].includes(beh) && enemies.length < 380){
    LURE.inside = true;
    try { _spawnLure(beh, x === undefined ? undefined : x + rand(-24, 24), y === undefined ? undefined : y + rand(-24, 24), extra); } finally { LURE.inside = false; }
  }
  return e;
};
const _hudLure = hud;
hud = function(){
  _hudLure();
  const s = STAGE; if (!s || !lureBtn) return;
  lureBtn.disabled = !!s.lured || !!s.done;
  lureBtn.textContent = s.lured ? '已引妖 · 妖物翻倍中' : '引妖 · 妖物翻倍 [G]';
};
const _finishLure = finishStage;
finishStage = function(win){
  const s = STAGE;
  if (win && s && s.lured){ s.lureStones = Math.round(25 * (1 + s.ch)); P.stones += s.lureStones; }
  return _finishLure(win);
};
const _rewardLure = showReward;
showReward = function(){
  const r = _rewardLure();
  try { const s = STAGE; if (s && s.lureStones && RW && !RW.fail){ const sub = overlay.querySelector('.panel .sub'); if (sub) sub.insertAdjacentHTML('afterend', `<p class="help" style="color:#e6c879">引妖赏：灵石 +${s.lureStones}</p>`); } } catch (e) {}
  return r;
};

/* —— 出发前提醒：未分配的属性点、更好的装备、研习点 —— */
function betterGearCount(){
  const c = CLS();
  return P.bag.filter(it => {
    if (it.slot === 'weapon' && c && it.type !== c.weapon) return false;
    const cur = P.eq[it.slot];
    return !cur || it.rar > cur.rar || (it.rar === cur.rar && it.ch > cur.ch);
  }).length;
}
const _showMapRemind = showMap;
showMap = function(){
  const r = _showMapRemind();
  try {
    if (state !== 'map' || !P) return r;
    const pts = P.attrPts || 0, gear = betterGearCount(), tree = P.treePoints || 0, parts = [], acts = [];
    if (pts){ parts.push(`<b>${pts}</b> 个属性点未分配`); acts.push(btn('attr', '去加点', null, 'sm')); }
    if (gear){ parts.push(`行囊里有 <b>${gear}</b> 件更好的装备`); acts.push(btn('bag', '去换装', null, 'sm')); }
    if (tree){ parts.push(`<b>${tree}</b> 个研习点未使用`); acts.push(btn('skills', '去研习', null, 'sm')); }
    const top = overlay.querySelector('.world-top');
    if (parts.length && top) top.insertAdjacentHTML('afterend', `<div class="go-remind">出发前别忘了：${parts.join(' · ')}<div class="actions">${acts.join('')}</div></div>`);
  } catch (e) {}
  return r;
};

/* —— 加点页：说明没有上限、收益递减 —— */
const _showAttrNote = showAttr;
showAttr = function(back){
  const r = _showAttrNote(back);
  try { const pts = overlay.querySelector('.panel .pts'); if (pts) pts.insertAdjacentHTML('afterend', '<p class="help">属性点<b>没有上限</b>，可以一直加；但加成越高，每一点的实际收益越低。封顶值：减伤 55%、闪避 30%、冷却缩减 40%、暴击 50%。建议均衡分配。</p>'); } catch (e) {}
  return r;
};

/* —— 轮回殿：超过 10 重的项目用数字显示进度 —— */
const _showMetaPips = showMeta;
showMeta = function(){
  const r = _showMetaPips();
  try { for (const b of overlay.querySelectorAll('[data-act="buy"]')){ const k = b.dataset.k, u = UPS[k]; if (!u || u.max <= 10) continue; const pip = b.closest('.mrow')?.querySelector('.pips'); if (pip) pip.textContent = `${upLv(k)} / ${u.max}`; } } catch (e) {}
  return r;
};

/* —— 从容难度（新手推荐）：妖物血量 ×0.65、伤害 ×0.6，轮回点减半 —— */
const _stageMultEasy = stageMult, _dmgMultEasy = dmgMult;
stageMult = function(){ return _stageMultEasy() * (RUN && RUN.easy ? 0.65 : 1); };
dmgMult = function(){ return _dmgMultEasy() * (RUN && RUN.easy ? 0.6 : 1); };
const _showSetupEasy = showSetup;
showSetup = function(){
  if (setupSel.easy === undefined) setupSel.easy = META.lastEasy !== undefined ? !!META.lastEasy : (META.runs || 0) < 3;
  const r = _showSetupEasy();
  try {
    const h = [...overlay.querySelectorAll('.panel h3')].find(x => x.textContent.includes('劫数'));
    const row = `<h3>难度</h3><div class="toggles" style="justify-content:flex-start;flex-wrap:wrap">
      <button class="toggle" data-act="sdiff" data-k="easy" aria-pressed="${!!setupSel.easy}">从容（推荐新手）</button>
      <button class="toggle" data-act="sdiff" data-k="std" aria-pressed="${!setupSel.easy}">标准</button></div>
      <p class="help" style="text-align:left;margin:6px 0 0">从容：妖物血量 ×0.65、伤害 ×0.6，轮回点减半。标准难度才能挑战劫数。</p>`;
    if (h) h.insertAdjacentHTML('beforebegin', row);
  } catch (e) {}
  return r;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="sdiff"]'); if (!b) return;
  e.stopImmediatePropagation(); setupSel.easy = b.dataset.k === 'easy'; if (setupSel.easy) setupSel.jie = 0; showSetup();
}, true);
const _newRunEasy = newRun;
newRun = function(...a){ const r = _newRunEasy(...a); try { RUN.easy = !!setupSel.easy; if (RUN.easy) RUN.jie = 0; META.lastEasy = RUN.easy; } catch (e) {} return r; };
const _gameOverEasy = gameOver;
gameOver = function(win){
  const before = META.pts || 0, easy = RUN && RUN.easy, r = _gameOverEasy(win);
  try { if (easy){ const gained = (META.pts || 0) - before; if (gained > 0){ META.pts -= Math.floor(gained / 2); persist(); } } } catch (e) {}
  return r;
};

/* —— 自动流畅模式：帧率过低时降低画面精度、关闭华丽特效 —— */
const PERF = { last:0, acc:0, n:0, slow:0, done:false };
const _resizePerf = resize;
resize = function(){ _resizePerf(); if (PERF.done && DPR > 1){ DPR = 1; cvs.width = Math.round(W); cvs.height = Math.round(H); } };
const _updatePerf = update;
update = function(dt){
  _updatePerf(dt);
  if (state === 'play' && !PERF.done){
    const now = performance.now();
    if (PERF.last){ const gap = now - PERF.last; if (gap < 500){ PERF.acc += gap; PERF.n++; } }
    PERF.last = now;
    if (PERF.n >= 90){
      PERF.slow = PERF.acc / PERF.n > 30 ? PERF.slow + 1 : 0; PERF.acc = 0; PERF.n = 0;
      if (PERF.slow >= 2){ PERF.done = true; try { vividCombat = false; } catch (e) {} resize(); toast('检测到画面卡顿，已自动切换为流畅模式。'); }
    }
  } else PERF.last = 0;
  if (state === 'play'){ for (const f of TVFX){ f.t += dt; if (f.style === 'return'){ f.x = P.x; f.y = P.y; } } for (let i = TVFX.length - 1; i >= 0; i--) if (TVFX[i].t >= TVFX[i].dur) TVFX.splice(i, 1); }
};
const _drawWorldTV = drawPhase1World;
drawPhase1World = function(){
  _drawWorldTV();
  const c = ctx;
  for (const f of TVFX){
    const k = f.t / f.dur, [col, g] = RING_STYLES[f.style];
    if (f.style === 'return'){
      const rr = f.r * (0.55 + 0.45 * Math.min(1, k * 2));
      c.globalAlpha = 0.25 * (1 - k); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.stroke();
      for (let i = 0; i < 6; i++){
        const a = i / 6 * Math.PI * 2 + f.t * 11;
        c.save(); c.translate(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr); c.rotate(a + Math.PI / 2);
        c.globalAlpha = 0.9 * (1 - k); c.fillStyle = col; c.beginPath(); c.moveTo(0, -12); c.lineTo(3, 6); c.lineTo(-3, 6); c.closePath(); c.fill();
        c.globalAlpha = 0.35 * (1 - k); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 0.01, 0, 7); c.stroke();
        c.restore();
        c.globalAlpha = 0.35 * (1 - k); c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(f.x, f.y, rr, a - 0.5, a); c.stroke();
      }
    } else {
      c.globalAlpha = 0.7 * (1 - k); c.strokeStyle = col; c.lineWidth = 3;
      c.beginPath(); c.arc(f.x, f.y, f.r * (0.5 + 0.5 * k), 0, 7); c.stroke();
      c.globalAlpha = 0.12 * (1 - k); c.fillStyle = col; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill();
      c.globalAlpha = 0.8 * (1 - k); c.fillStyle = col; c.font = '15px "Ma Shan Zheng","Kaiti SC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2 + k; c.fillText(g, f.x + Math.cos(a) * f.r * (0.5 + 0.5 * k), f.y + Math.sin(a) * f.r * (0.5 + 0.5 * k)); }
      c.textBaseline = 'alphabetic';
    }
  }
  c.globalAlpha = 1;
};
addEventListener('resize', () => { if (PERF.done) resize(); });

/* UI-only follow-up: keep this after feedback.js and before notice.js. */
const pauseBeforePolish = pause;
pause = function(...args){
  // All older wrappers append controls even when the inner pause is a no-op.
  if(state !== 'play') return;
  const result = pauseBeforePolish(...args), panel = overlay.querySelector('.panel');
  if(state !== 'pause' || !panel) return result;
  panel.classList.add('pause-panel');
  const resume = panel.querySelector('[data-act="resume"]'), quit = panel.querySelector('[data-act="quit"]');
  const footer = document.createElement('div'); footer.className = 'pause-footer';
  if(resume){resume.classList.add('pause-resume');footer.append(resume);}
  if(quit){quit.classList.add('pause-quit');footer.append(quit);}
  panel.append(footer);
  return result;
};
const treeBeforePolish = showTree;
showTree = function(...args){
  const result = treeBeforePolish(...args);
  for(const summary of overlay.querySelectorAll('details > summary'))
    if(summary.textContent.trim() === '本职业心法') summary.parentElement.open = true;
  return result;
};

// Keep the existing handlers, cooldowns and rewards; only shorten touch labels.
const hudBeforePolish = hud;
hud = function(...args){
  const result = hudBeforePolish(...args);
  if(!matchMedia('(max-width:700px), (pointer:coarse)').matches) return result;
  const bell = document.getElementById('rush-btn'), lureControl = document.getElementById('lure-btn');
  if(bell){bell.setAttribute('aria-label',bell.textContent);bell.title=bell.textContent;
    bell.textContent = bell.disabled ? (STAGE && STAGE.clock < STAGE.rushReady ? `鸣钟 ${Math.ceil(STAGE.rushReady-STAGE.clock)}秒` : '鸣钟 · 已迎战') : '鸣钟 · 迎战';}
  if(lureControl){lureControl.setAttribute('aria-label',lureControl.textContent);lureControl.title=lureControl.textContent;lureControl.textContent=STAGE?.lured?'引妖 · 已启用':'引妖 · 翻倍';}
  return result;
};
for(const type of ['pointerdown','touchstart','dblclick']) advanceEl.addEventListener(type,e=>e.stopPropagation());

// Drawing metadata only: preserve strike kind, hit timing, radius and damage.
for(const id of ['jian_rain','array_storm','array_prison','hun_prison','fu_burst']){
  const skill = SK[id], original = skill.upd;
  skill.upd = function(...args){const first=strikes.length,result=original.apply(this,args);for(let i=first;i<strikes.length;i++)strikes[i].visualStyle=id;return result;};
}
function polishedSword(c,x,y,length,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);
  const metal=c.createLinearGradient(-6,0,6,0);metal.addColorStop(0,'#57a9b6');metal.addColorStop(.5,'#f1fff4');metal.addColorStop(1,'#77c8d4');
  c.fillStyle=metal;c.strokeStyle='#d6ecdf';c.lineWidth=1;
  c.beginPath();c.moveTo(0,-length);c.lineTo(5,-length*.7);c.lineTo(3,-12);c.lineTo(-3,-12);c.lineTo(-5,-length*.7);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#b99355';c.lineWidth=3;c.beginPath();c.moveTo(-10,-14);c.quadraticCurveTo(0,-8,10,-14);c.moveTo(0,-10);c.lineTo(0,1);c.stroke();
  c.strokeStyle='#ebbf75';c.lineWidth=1;c.beginPath();c.moveTo(-3,1);c.lineTo(0,5);c.lineTo(3,1);c.stroke();c.restore();
}
function polishedSigil(c,x,y,r,t,col){
  c.save();c.translate(x,y);c.strokeStyle=col;c.lineWidth=1.2;
  for(let j=0;j<2;j++){c.beginPath();c.arc(0,0,r*(.84+j*.16),t+j*.3,t+5.7+j*.3);c.stroke();}
  for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.15;c.save();c.rotate(a);c.beginPath();c.moveTo(r*.73,-4);c.lineTo(r*.81,0);c.lineTo(r*.73,4);c.moveTo(r*.92,-3);c.lineTo(r*1.02,-3);c.moveTo(r*.92,3);c.lineTo(r*1.02,3);c.stroke();c.restore();}c.restore();
}
function polishedSeal(c,x,y,size){
  c.save();c.translate(x,y);c.scale(size/80,size/80);
  const jade=c.createLinearGradient(-35,-60,35,10);jade.addColorStop(0,'#afd4ad');jade.addColorStop(.45,'#397d75');jade.addColorStop(1,'#163d40');
  c.fillStyle=jade;c.strokeStyle='#dfc280';c.lineWidth=1.5;
  // A carved jade mountain handle and bevelled stone base, rather than stacked boxes.
  c.beginPath();c.moveTo(-34,-18);c.lineTo(-28,-27);c.bezierCurveTo(-24,-30,-18,-28,-17,-37);c.lineTo(-8,-49);c.lineTo(-3,-42);c.lineTo(5,-62);c.lineTo(13,-50);c.bezierCurveTo(27,-51,28,-35,23,-27);c.lineTo(35,-18);c.lineTo(38,0);c.lineTo(0,13);c.lineTo(-38,0);c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(-34,-18);c.lineTo(0,-7);c.lineTo(35,-18);c.moveTo(0,-7);c.lineTo(0,13);c.moveTo(-8,-49);c.lineTo(-5,-24);c.lineTo(5,-17);c.moveTo(13,-50);c.lineTo(9,-29);c.stroke();
  c.strokeStyle='#f5d590';for(let i=0;i<5;i++){const x=-29+i*6;c.beginPath();c.moveTo(x,-9+i*1.6);c.lineTo(x,-1+i*1.6);c.lineTo(x+3,-2+i*1.6);c.stroke();}c.restore();
}
drawStrike = function(s){
  if(s.t<0)return;
  const c=ctx,k=Math.min(1,Math.max(0,s.t/s.delay)),style=s.visualStyle||(s.k==='thunder'?'jian_rain':s.k);
  c.save();c.globalAlpha=.35+.35*k;polishedSigil(c,s.x,s.y,s.r,k,style==='jian_rain'?'#99dfdf':'#dbbf79');c.globalAlpha=1;
  if(style==='jian_rain'){
    for(let i=0;i<(vividCombat?5:3);i++){const a=i*2.4,r=i?s.r*.55:0,x=s.x+Math.cos(a)*r,y=s.y+Math.sin(a)*r-(1-k)*230;
      c.strokeStyle='#8cded777';c.lineWidth=2;c.beginPath();c.moveTo(x,y-90);c.lineTo(x,y);c.stroke();polishedSword(c,x,y,58,Math.PI);}
  }else if(style==='seal') polishedSeal(c,s.x,s.y-(1-k)*240,Math.min(110,s.r));
  else if(style==='array_storm'){
    c.strokeStyle='#c0edff';c.lineWidth=3;c.beginPath();c.moveTo(s.x+18,s.y-220*(1-k)-60);c.lineTo(s.x-12,s.y-44);c.lineTo(s.x+9,s.y-48);c.lineTo(s.x,s.y);c.stroke();
  }else if(style.includes('prison')){
    for(let i=0;i<6;i++){const a=i*Math.PI/3,x=s.x+Math.cos(a)*s.r*.8,y=s.y+Math.sin(a)*s.r*.8;c.strokeStyle='#bdace9';c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x,y-60,s.x,s.y-90,s.x,s.y-110*k);c.stroke();}
  }else if(style==='fu_burst'){
    c.translate(s.x,s.y-80*(1-k));c.rotate(Math.sin(k*5)*.2);c.fillStyle='#e9c882';c.beginPath();c.moveTo(-12,-38);c.lineTo(14,-35);c.lineTo(10,10);c.lineTo(-14,6);c.closePath();c.fill();c.strokeStyle='#9c4231';c.lineWidth=2;c.beginPath();c.moveTo(0,-30);c.lineTo(-6,-22);c.lineTo(6,-18);c.lineTo(-5,-10);c.lineTo(4,0);c.stroke();
  }else{
    const x=s.x-(1-k)*220,y=s.y-(1-k)*320;c.fillStyle='#edaf65';c.beginPath();c.moveTo(x-48,y-90);c.bezierCurveTo(x+12,y-40,x+22,y+13,x,y+9);c.bezierCurveTo(x-25,y+10,x-25,y-24,x-48,y-90);c.fill();c.strokeStyle='#fff0bc';c.beginPath();c.moveTo(x-22,y-38);c.lineTo(x,y);c.stroke();
  }c.restore();
};
const fxBeforePolish=drawFx;
drawFx=function(f){
  if(!['thrust','ring','ringp','cone'].includes(f.k))return fxBeforePolish(f);
  const c=ctx,k=Math.min(1,f.t/f.dur);c.save();c.globalAlpha=1-k;
  if(f.k==='thrust'){polishedSword(c,f.x+Math.cos(f.a)*f.len*k,f.y+Math.sin(f.a)*f.len*k,Math.min(110,f.len*.65),f.a+Math.PI/2);}
  else if(f.k==='cone'){c.translate(f.x,f.y);c.rotate(f.a);c.strokeStyle='#e5c78c';for(let i=0;i<5;i++){c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(f.r*.6,(i-2)*14,f.r*(.5+k*.5),(i-2)*f.r*.15);c.stroke();}}
  else polishedSigil(c,f.x,f.y,Math.max(1,f.r*(.4+.6*k)),k,f.k==='ringp'?'#ba9fdf':'#a6dec5');
  c.restore();
};
// Replace only feedback.js's decorative layer; retain its underlying world draw.
drawPhase1World=function(){
  _drawWorldTV();
  for(const f of TVFX){
    const c=ctx,k=Math.min(1,f.t/f.dur),col=RING_STYLES[f.style][0],r=f.r*(.55+.45*k);
    c.save();c.globalAlpha=(1-k)*.8;
    if(f.style==='return'){
      for(let i=0;i<(vividCombat?6:3);i++){const a=i*Math.PI*2/(vividCombat?6:3)+f.t*11;polishedSword(c,f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,32,a+Math.PI);}
    }else if(['quake','chain'].includes(f.style)){
      c.strokeStyle=col;c.lineWidth=2;for(let i=0;i<8;i++){c.save();c.translate(f.x,f.y);c.rotate(i*Math.PI/4);c.beginPath();c.moveTo(8,0);c.lineTo(r*.35,5);c.lineTo(r*.5,-8);c.lineTo(r,3);c.stroke();c.restore();}
    }else{
      polishedSigil(c,f.x,f.y,r,k,col);
      // Petal/feather motifs give healing, soul and protective a readable silhouette.
      for(let i=0;i<(vividCombat?8:4);i++){const a=i*Math.PI/4+k;c.save();c.translate(f.x+Math.cos(a)*r*.68,f.y+Math.sin(a)*r*.68);c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(16,0);c.bezierCurveTo(-4,-11,-15,-5,-4,0);c.bezierCurveTo(-15,5,-4,11,16,0);c.fill();c.restore();}
    }c.restore();
  }
};

/* ================================================================
   v1.6.1 防误点、研习引导、开局宗门、战斗爽（Claude）
   1. 确认步骤：属性加点改为「先选后确认」；离开坊市、放弃此世弹出确认框。
   2. 技能树引导：有未用研习点时出发——首次强制打开技能树，之后弹出提醒。
   3. 开局宗门：除青云剑宗外，天符宗、金刚寺默认开放。
   4. 战斗爽：杂兵（成群、好杀）按难度与章节追加；兽潮外圈加一圈杂兵。
   5. 流派共鸣：主动技能分五个流派（锋、域、控、护、灵），
      单修（同流派 ≥3）与混搭（≥3 个不同流派）各有成型加成和招牌爽点。
   数值都在下面的 V161 常量里。
   ================================================================ */
const V161 = {
  // 杂兵追加比例（相对原刷怪速度），按章节 [第一章, 第二章, 第三章]
  fodderEasy:[0.30, 0.60, 0.80], fodderStd:[0.20, 0.45, 0.60], fodderJie:0.15,
  fodderHp:0.55, fodderDmg:0.7, fodderXp:0.5,
  // 兽潮外圈杂兵（相对本波数量）
  ringEasy:[0.25, 0.50, 0.50], ringStd:[0.18, 0.35, 0.35], ringJie:0.15, waveCap:70,
  cap:330, freeSects:['fu', 'jingang'],
};

document.head.insertAdjacentHTML('beforeend', `<style id="v161-style">
#v161-modal{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(5,12,14,.66);padding:16px}
#v161-modal .box{max-width:420px;width:100%;background:#13272a;border:1px solid #e6c879;border-radius:10px;padding:18px 16px;color:#f1ead6;box-shadow:0 10px 40px #000a;text-align:center}
#v161-modal h3{margin:0 0 8px;color:#e6c879}#v161-modal p{margin:0 0 14px;line-height:1.6}
#v161-modal .actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#v161-modal .btn{min-height:44px}
.attr .pend{color:#e6c879;font-weight:700;margin-left:4px}
.flow-panel{margin:10px 0;padding:10px 12px;border:1px solid #e6c87988;border-radius:8px;background:rgba(230,200,121,.08);text-align:left}
.flow-panel b{color:#e6c879}.flow-panel p{margin:4px 0}
.flow-tag{display:inline-block;margin-left:6px;padding:0 6px;border-radius:9px;font-size:12px;line-height:18px;border:1px solid currentColor;vertical-align:middle}
.flow-guide{margin:8px 0;padding:10px 12px;border:1px solid #e6c879;border-radius:8px;background:rgba(230,200,121,.14);text-align:left}
#flow-hud{font-size:12px;color:#e6c879;margin-top:2px;text-shadow:0 1px 2px #000}
</style>`);

/* ---------------- 通用确认框 ---------------- */
function askConfirm(title, text, buttons){
  closeConfirm();
  const box = document.createElement('div'); box.id = 'v161-modal'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = `<div class="box"><h3>${title}</h3><p>${text}</p><div class="actions">${buttons.map((b, i) => `<button class="btn ${b.cls || 'ghost'}" data-i="${i}">${b.label}</button>`).join('')}</div></div>`;
  box.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (!b){ if (e.target === box) closeConfirm(); return; }
    e.stopPropagation(); const f = buttons[+b.dataset.i].fn; closeConfirm();
    try { audioInit(); sfx('click'); } catch (err) {}
    if (f) f();
  });
  document.body.appendChild(box);
  box.querySelector('button')?.focus();
}
function closeConfirm(){ document.getElementById('v161-modal')?.remove(); }
document.addEventListener('keydown', e => {
  if (!document.getElementById('v161-modal')) return;
  if (e.code === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeConfirm(); }
  else if (!['Enter', 'Space', 'Tab'].includes(e.code)) e.stopImmediatePropagation();
}, true);

/* ---------------- 属性加点：先选后确认 ---------------- */
let ATTRQ = {};
const attrPending = () => Object.values(ATTRQ).reduce((a, b) => a + b, 0);
function commitAttr(){
  const n = attrPending(); if (!n || !P) return;
  for (const k in ATTRQ){ const v = Math.min(ATTRQ[k], P.attrPts); if (v > 0){ P.attrPts -= v; P.attr[k] = (P.attr[k] || 0) + v; } }
  ATTRQ = {}; recalc();
  try { persistLoadout(); } catch (e) {}
  toast(`加点完成：共 ${n} 点。`);
}
const _showAttr161 = showAttr;
showAttr = function(back){
  if (back) ATTRQ = {};
  const r = _showAttr161(back);
  try {
    const pend = attrPending(), avail = (P.attrPts || 0) - pend, keys = Object.keys(ATTRS);
    overlay.querySelectorAll('.attrs .attr').forEach((row, i) => {
      const k = keys[i], p = ATTRQ[k] || 0, b = row.querySelector('b');
      if (p && b) b.insertAdjacentHTML('beforeend', `<span class="pend">+${p}</span>`);
      const add = row.querySelector('[data-act="addattr"]'); if (add) add.disabled = avail <= 0;
    });
    const pts = overlay.querySelector('.panel .pts');
    if (pts) pts.innerHTML = `可用属性点<b>${avail}</b>${pend ? `　<span style="color:#e6c879">待确认 ${pend} 点</span>` : ''}`;
    const back = overlay.querySelector('[data-act="attrback"]');
    if (back && pend) back.insertAdjacentHTML('beforebegin', `${btn('attr-commit', `确认加点（${pend}）`, null, 'red')}${btn('attr-reset', '重置', null, 'ghost')}`);
    if (back && !pend && (P.attrPts || 0) > 0) back.insertAdjacentHTML('beforebegin', '<p class="help" style="width:100%">点「+」先选好，再按「确认加点」才会生效。</p>');
  } catch (e) {}
  return r;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, k = b.dataset.k;
  if (!['addattr', 'attr-commit', 'attr-reset', 'attrback'].includes(a) || state !== 'attr' || !P) return;
  if (a === 'attrback' && !attrPending()) return;
  e.stopImmediatePropagation(); try { audioInit(); sfx('click'); } catch (err) {}
  if (a === 'addattr'){ if ((P.attrPts || 0) - attrPending() > 0) ATTRQ[k] = (ATTRQ[k] || 0) + 1; return showAttr(); }
  if (a === 'attr-reset'){ ATTRQ = {}; return showAttr(); }
  if (a === 'attr-commit'){ commitAttr(); return showAttr(); }
  const leave = () => { const f = attrBack; attrBack = null; return f ? f() : showMap(); };
  askConfirm('还有加点没有确认', `你选了 ${attrPending()} 个属性点，还没有确认。`, [
    { label:'确认加点并返回', cls:'red', fn:() => { commitAttr(); leave(); } },
    { label:'放弃这次加点', fn:() => { ATTRQ = {}; leave(); } },
    { label:'继续调整' } ]);
}, true);

/* ---------------- 离开坊市、放弃此世：确认 ---------------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === 'leave-node' && state === 'shop' && typeof SHOP !== 'undefined' && SHOP){
    e.stopImmediatePropagation();
    askConfirm('离开坊市？', `离开后这家坊市就关闭了，不能再回来购买。当前灵石 ${P.stones}。`, [
      { label:'离开坊市', cls:'red', fn:() => completeNode(SHOP.node) }, { label:'再看看' } ]);
  } else if (a === 'quit'){
    e.stopImmediatePropagation();
    askConfirm('放弃此世？', '这一世的修行会立刻结束，按当前进度结算轮回点，无法撤销。', [
      { label:'放弃此世', cls:'red', fn:() => gameOver(false) }, { label:'继续修行' } ]);
  }
}, true);

/* ---------------- 技能树引导：首次强制，之后提醒 ---------------- */
let TREE_GUIDE = false;
function goTree(){ TREE_GUIDE = true; try { showTree(showMap); } finally { TREE_GUIDE = false; } }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="node"]'); if (!b || state !== 'map' || !P || !RUN) return;
  const pts = P.treePoints || 0; if (pts <= 0) return;
  if (META.treeGuided && RUN.treeRemindOff) return;
  e.stopImmediatePropagation();
  const k = b.dataset.k;
  if (!META.treeGuided){
    META.treeGuided = true; saveMeta(); try { persist(); } catch (err) {}
    return goTree();
  }
  askConfirm(`还有 ${pts} 个研习点没用`, '研习点可以在技能树里直接学新技能或提升重数，出发前用掉更好打。', [
    { label:'去研习', cls:'red', fn:goTree },
    { label:'仍然出发', fn:() => enterNode(k) },
    { label:'本世不再提醒', fn:() => { RUN.treeRemindOff = true; enterNode(k); } } ]);
}, true);

/* ---------------- 开局宗门：天符宗、金刚寺默认开放 ---------------- */
for (const k of V161.freeSects) if (SECTS[k]) SECTS[k].cost = 0;
function ensureSects(){ if (META){ META.sects = META.sects || {}; META.sects.jian = true; for (const k of V161.freeSects) META.sects[k] = true; } }
ensureSects();
const _applySave161 = applySave;
applySave = function(...a){ const r = _applySave161(...a); ensureSects(); return r; };
const _showSetup161 = showSetup;
showSetup = function(...a){ ensureSects(); return _showSetup161(...a); };

/* ================================================================
   流派共鸣
   ================================================================ */
const FLOW_TAGS = {
  feng:{ n:'锋', name:'剑锋', col:'#9fe3ff', desc:'直接伤害' },
  yu:  { n:'域', name:'震域', col:'#d9a35b', desc:'范围伤害' },
  kong:{ n:'控', name:'镇封', col:'#a9d8ff', desc:'定身减速' },
  hu:  { n:'护', name:'护元', col:'#72ccab', desc:'护盾回复' },
  ling:{ n:'灵', name:'御灵', col:'#b597dc', desc:'召唤' },
};
const FLOW_OF = {
  sword:'feng', jian_line:'feng', jian_rain:'feng', jian_guard:'hu', jian_return:'yu',
  ice:'kong', wind:'yu', wood:'hu', thunder:'yu', meteor:'yu',
  fist:'feng', staff:'yu', aura:'yu', ti_guard:'hu', ti_quake:'yu',
  banner:'ling', drain:'hu', seal:'kong', hun_fire:'kong', hun_prison:'kong',
  sonic:'yu', yue_heal:'hu', yue_shield:'hu', yue_slow:'yu', yue_wave:'yu',
  zhenpan:'kong', array_spring:'hu', array_flame:'yu', array_prison:'kong', array_storm:'kong',
  fire:'feng', hushen:'hu', zhenyao:'kong', fu_chain:'kong', fu_burst:'kong',
  dart:'feng', miasma:'yu', gu:'ling', rot:'yu', du_seed:'yu',
};
function flowOf(k){
  if (FLOW_OF[k]) return FLOW_OF[k];
  const s = SK[k]; if (!s || s.cat === 'p') return null;
  if (s.summon || s.kind || (V7_OWNER && ['yushou', 'kuilei'].includes(V7_OWNER[k]))) return 'ling';
  return 'feng';
}
// 专精：[成型, 大成]；招牌爽点每斩 every 只触发
const FLOW_SPEC = {
  feng:{ st:[{ dmg:0.15, crit:0.05 }, { dmg:0.25, crit:0.08 }], every:20, proc:'万剑齐发', pdesc:'每斩 20 只，向四周射出 8 道剑芒（大成 12 道）' },
  yu:  { st:[{ area:0.15 }, { area:0.25 }], every:0, proc:'连环爆', pdesc:'击杀时 12% 几率原地爆炸，可连锁引爆（大成 18%）' },
  kong:{ st:[{ cd:0.10 }, { cd:0.15 }], every:25, proc:'镇压', pdesc:'被定身或减速的妖物受伤 +25%（大成 +40%）；每斩 25 只放出震慑波' },
  hu:  { st:[{ hp:0.15, regen:1 }, { hp:0.25, regen:2 }], every:25, proc:'金身', pdesc:'每斩 25 只获得护盾并震退周围妖物' },
  ling:{ st:[{ pet:0.25 }, { pet:0.40 }], every:30, proc:'万灵齐啸', pdesc:'每斩 30 只，召唤物伤害 ×1.6，持续 5 秒' },
};
const FLOW_MIX = [
  { need:3, name:'三才', st:{ dmg:0.08, cd:0.06 }, every:35, heal:0.04, pdesc:'每斩 35 只触发「万象归一」：大范围冲击、短暂定身、回复 4% 气血' },
  { need:4, name:'四象', st:{ dmg:0.12, cd:0.10, area:0.08 }, every:25, heal:0.06, pdesc:'每斩 25 只触发「万象归一」：大范围冲击、短暂定身、回复 6% 气血' },
];
const FLOW = { spec:null, specTier:0, mix:null, sig:'', kills:0, mixKills:0, booms:[], frenzyT:0 };
function flowCalc(){
  const cnt = {}, lvs = {};
  if (!P || !P.sk) return { cnt, lvs, spec:null, specTier:0, mix:null };
  for (const k of Object.keys(P.sk)){ const t = (P.sk[k] > 0) && flowOf(k); if (!t) continue; cnt[t] = (cnt[t] || 0) + 1; lvs[t] = (lvs[t] || 0) + P.sk[k]; }
  let spec = null; for (const t in cnt) if (cnt[t] >= 3 && (!spec || cnt[t] > cnt[spec] || (cnt[t] === cnt[spec] && lvs[t] > lvs[spec]))) spec = t;
  const specTier = spec ? (cnt[spec] >= 4 || lvs[spec] >= 12 ? 2 : 1) : 0;
  const kinds = Object.keys(cnt).length, mix = kinds >= 4 ? FLOW_MIX[1] : kinds >= 3 ? FLOW_MIX[0] : null;
  return { cnt, lvs, spec, specTier, mix };
}
function flowLabel(f){
  const out = [];
  if (f.spec) out.push(`${FLOW_TAGS[f.spec].name}${f.specTier > 1 ? '大成' : '专精'}`);
  if (f.mix) out.push(`混搭·${f.mix.name}`);
  return out.join(' + ');
}
const _recalc161 = recalc;
recalc = function(...a){
  const prev = P && P.st ? P.st.maxHp : 0;
  const r = _recalc161(...a);
  try {
    const f = flowCalc(); FLOW.spec = f.spec; FLOW.specTier = f.specTier; FLOW.mix = f.mix;
    const add = { dmg:0, crit:0, area:0, cd:0, hp:0, regen:0, pet:0 };
    if (f.spec) Object.entries(FLOW_SPEC[f.spec].st[f.specTier - 1]).forEach(([k, v]) => add[k] += v);
    if (f.mix) Object.entries(f.mix.st).forEach(([k, v]) => add[k] += v);
    const s = P.st, baseMax = s.maxHp;
    s.flowDamage = 1 + add.dmg; s.dmg *= s.flowDamage; s.crit = Math.min(0.75, s.crit + add.crit); s.area *= 1 + add.area;
    s.cdMul = Math.max(0.35, s.cdMul * (1 - add.cd)); s.regen += add.regen;
    s.petMul *= (1 + add.pet) * (FLOW.frenzyT > 0 ? 1.6 : 1);
    if (add.hp){ s.maxHp = Math.round(s.maxHp * (1 + add.hp)); if (prev && s.maxHp > prev) P.hp += s.maxHp - Math.max(prev, baseMax); }
    P.hp = Math.min(P.hp, s.maxHp);
    const sig = flowLabel(f);
    if (FLOW.pRef !== P){ FLOW.pRef = P; FLOW.sig = sig; }
    if (sig !== FLOW.sig){ const was = FLOW.sig; FLOW.sig = sig; if (sig && P.lvl > 0 && (!was || sig.length >= was.length) && ['play', 'levelup', 'skill-tree', 'attr', 'map'].includes(state)) { try { banner('流派成型 · ' + sig); } catch (e) {} } }
  } catch (e) {}
  return r;
};
// Final damage reads st.raw, independently of the display value st.dmg.
const damageBeforeFlow = dmgFactor;
dmgFactor = function(cat){return damageBeforeFlow(cat) * (P.st.flowDamage || 1);};
const _addSkill161 = addSkill;
addSkill = function(k, ...a){ const r = _addSkill161(k, ...a); try { if (SK[k] && SK[k].cat !== 'p') recalc(); } catch (e) {} return r; };

function procBase(){ return (10 + 1.5 * (P.lvl || 1)) * (1 + 0.8 * (STAGE ? STAGE.ch : 0)); }
function flowFloat(t, col){ if (texts.length < 90) texts.push({ x:P.x, y:P.y - 46, v:t, t:0, crit:true, color:col }); }
function procSpec(){
  const t = FLOW.spec, big = FLOW.specTier > 1, base = procBase(), area = P.st.area;
  if (t === 'feng'){
    const n = big ? 12 : 8, off = Math.random() * Math.PI;
    for (let i = 0; i < n; i++){ const a = off + i / n * Math.PI * 2; line(P.x, P.y, a, 330 * area, 16, base * 1.2, 90, 'w');  }
    emitUltArt('feng',P.x,P.y,330 * area,.6); flowFloat('万剑齐发'); try { sfx('evo'); } catch (e) {}
  } else if (t === 'kong'){
    const r = 210 * area; aoe(P.x, P.y, r, base * 0.6, 160, 'g', { stun:0.8, slow:1.5 }); emitUltArt(t,P.x,P.y,r,.5);
    flowFloat('镇压');
  } else if (t === 'hu'){
    addShield(P.st.maxHp * (big ? 0.12 : 0.08), 0); const r = 140 * area; aoe(P.x, P.y, r, base * 0.9, 240, 'g'); emitUltArt(t,P.x,P.y,r,.5);
    flowFloat('金身');
  } else if (t === 'ling'){
    FLOW.frenzyT = 5; recalc(); emitUltArt('ling',P.x,P.y,180 * area,.7); flowFloat('万灵齐啸');
  }
}
function procMix(){
  const m = FLOW.mix, r = 260 * P.st.area;
  aoe(P.x, P.y, r, procBase() * 1.6, 220, 'g', { stun:0.6 });
  emitUltArt('mix',P.x,P.y,r,.6);
  heal(P.st.maxHp * m.heal, true); flowFloat('万象归一'); try { sfx('evo'); } catch (e) {}
}
const _kill161 = kill;
kill = function(e, ...a){
  const was = e && e.dead, r = _kill161(e, ...a);
  try {
    if (!was && e && e.dead && STAGE && !STAGE.done && state === 'play'){
      if (FLOW.spec === 'yu'){ if (Math.random() < (FLOW.specTier > 1 ? 0.18 : 0.12) && FLOW.booms.length < 24) FLOW.booms.push({ x:e.x, y:e.y }); }
      else if (FLOW.spec){ FLOW.kills++; const ev = FLOW_SPEC[FLOW.spec].every; if (ev && FLOW.kills >= ev){ FLOW.kills = 0; procSpec(); } }
      if (FLOW.mix){ FLOW.mixKills++; if (FLOW.mixKills >= FLOW.mix.every){ FLOW.mixKills = 0; procMix(); } }
    }
  } catch (err) {}
  return r;
};
const _hit161 = hit;
hit = function(e, dmg, ...a){
  if (FLOW.spec === 'kong' && e && !e.dead && (e.stunT > 0 || e.slowT > 0)) dmg *= FLOW.specTier > 1 ? 1.4 : 1.25;
  return _hit161(e, dmg, ...a);
};

/* ---------------- 杂兵与兽潮 ---------------- */
function byCh(arr){ return arr[Math.min(2, STAGE ? STAGE.ch : 0)]; }
function fodderRate(){ if (!RUN) return 0; let k = RUN.jie > 0 ? V161.fodderJie : byCh(RUN.easy ? V161.fodderEasy : V161.fodderStd); if (typeof PERF !== 'undefined' && PERF.done) k *= 0.5; return k; }
function ringRate(){ if (!RUN) return 0; let k = RUN.jie > 0 ? V161.ringJie : byCh(RUN.easy ? V161.ringEasy : V161.ringStd); if (typeof PERF !== 'undefined' && PERF.done) k *= 0.5; return k; }
function spawnFodder(beh, x, y){
  const e = spawn(beh, x, y, { afxN:0 });
  if (e){ e.fodder = true; e.hp *= V161.fodderHp; e.maxHp = e.hp; e.dmg *= V161.fodderDmg; e.xp *= V161.fodderXp; }
  return e;
}
function fodderGroup(n){
  const a = Math.random() * Math.PI * 2, R = Math.hypot(W, H) / 2 + 50, beh = STAGE.ch >= 1 && Math.random() < 0.5 ? 'swarm' : 'chase';
  for (let i = 0; i < n; i++) spawnFodder(beh, P.x + Math.cos(a) * R + rand(-26, 26), P.y + Math.sin(a) * R + rand(-26, 26));
}
function waveRing(extra){
  const s = STAGE; if (!s || s.done) return;
  extra = Math.min(V161.waveCap, Math.round(extra));
  if (extra <= 0) return;
  const R = Math.min(W, H) / 2 + 170, off = Math.random();
  for (let i = 0; i < extra && enemies.length < V161.cap + 40; i++){ const a = (i + off) / extra * Math.PI * 2; spawnFodder(s.wave >= 3 ? 'fast' : 'swarm', P.x + Math.cos(a) * R, P.y + Math.sin(a) * R); }
  FLOW.ringWave = s.wave;
}
const _assault161 = assault;
assault = function(...a){
  const s = STAGE, before = s ? s.wave : 0, r = _assault161(...a);
  try {
    if (s && s.wave > before && !s.done){
      const raw = 14 + s.wave * 4 + s.ch * 4, spawned = Math.min(44, raw), overflow = Math.max(0, Math.min(V161.waveCap, raw) - 44);
      waveRing(spawned * ringRate() + overflow);
    }
  } catch (e) {}
  return r;
};
const _updStage161 = updStage;
updStage = function(dt, ...a){
  const s = STAGE, before = s ? s.wave : 0;
  const r = _updStage161(dt, ...a);
  try {
    if (s && !s.done && state === 'play'){
      if (s.wave > before && FLOW.ringWave !== s.wave) waveRing((24 + s.wave * 4 + s.ch * 6) * ringRate());
      const base = Math.min(13, 1.4 + s.t / 20 + s.ch * 1.2 + s.wave * 0.6) * (s.boss ? 0.6 : 1);
      FLOW.acc = (FLOW.acc || 0) + base * fodderRate() * dt;
      while (FLOW.acc >= 4){ FLOW.acc -= 4; if (enemies.length >= V161.cap){ FLOW.acc = 0; break; } fodderGroup(randi(3, 5)); }
    }
    let n = 0;
    while (FLOW.booms.length && n < 6){
      const b = FLOW.booms.shift(), rr = 72 * P.st.area; n++;
      aoe(b.x, b.y, rr, procBase() * 0.8, 70, 'g'); fx.push({ k:'ring', x:b.x, y:b.y, r:rr, t:0, dur:0.35 });
    }
    if (FLOW.frenzyT > 0){ FLOW.frenzyT -= dt; if (FLOW.frenzyT <= 0){ FLOW.frenzyT = 0; recalc(); } }
  } catch (e) {}
  return r;
};
const _startStage161 = startStage;
startStage = function(...a){
  FLOW.kills = 0; FLOW.mixKills = 0; FLOW.booms = []; FLOW.acc = 0; FLOW.ringWave = -1;
  if (FLOW.frenzyT){ FLOW.frenzyT = 0; }
  const r = _startStage161(...a);
  try { recalc(); } catch (e) {}
  return r;
};

/* ---------------- 界面：战斗计数、技能树流派面板、升级卡流派标签 ---------------- */
const _hud161 = hud;
hud = function(...a){
  const r = _hud161(...a);
  try {
    let el = document.getElementById('flow-hud');
    if (!el){ const o = document.getElementById('obj'); if (!o) return r; o.insertAdjacentHTML('afterend', '<div id="flow-hud"></div>'); el = document.getElementById('flow-hud'); }
    const parts = [];
    if (FLOW.spec){ const S = FLOW_SPEC[FLOW.spec]; parts.push(S.every ? `${S.proc} ${FLOW.kills}/${S.every}` : `${FLOW_TAGS[FLOW.spec].name}·${S.proc}`); }
    if (FLOW.mix) parts.push(`万象 ${FLOW.mixKills}/${FLOW.mix.every}`);
    if (FLOW.frenzyT > 0) parts.push(`齐啸 ${Math.ceil(FLOW.frenzyT)}s`);
    el.textContent = parts.join(' · '); el.hidden = !parts.length;
  } catch (e) {}
  return r;
};
function flowTag(k){ const t = flowOf(k); if (!t) return ''; const T = FLOW_TAGS[t]; return `<span class="flow-tag" style="color:${T.col}" title="${T.name}流：${T.desc}">${T.n}</span>`; }
function flowStatText(o){
  const N = { dmg:'伤害', crit:'暴击', area:'范围', cd:'冷却缩减', hp:'气血上限', regen:'回复/秒', pet:'灵兽伤害' };
  return Object.entries(o).map(([k, v]) => `${N[k]} +${k === 'regen' ? v : Math.round(v * 100) + '%'}`).join('，');
}
function flowPanel(){
  const f = flowCalc(), have = Object.keys(f.cnt).map(t => `${FLOW_TAGS[t].n}×${f.cnt[t]}`).join('　') || '尚无主动技能';
  const lines = [];
  if (f.spec) lines.push(`<p><b>单修 · ${FLOW_TAGS[f.spec].name}${f.specTier > 1 ? '大成' : '专精'}</b>：${flowStatText(FLOW_SPEC[f.spec].st[f.specTier - 1])}。${FLOW_SPEC[f.spec].pdesc}。</p>`);
  if (f.mix) lines.push(`<p><b>混搭 · ${f.mix.name}</b>：${flowStatText(f.mix.st)}。${f.mix.pdesc}。</p>`);
  if (!lines.length) lines.push('<p>同一流派学满 3 个主动技能 →「单修专精」（4 个或总重数 12 →「大成」）；学会 3 种不同流派 →「混搭三才」（4 种 →「四象」）。两者可以同时成立。</p>');
  return `<section class="flow-panel"><p><b>流派共鸣</b>　当前：${have}</p>${lines.join('')}<p class="help" style="margin:4px 0 0">锋＝直接伤害　域＝范围　控＝定身减速　护＝护盾回复　灵＝召唤</p></section>`;
}
const _showTree161 = showTree;
showTree = function(...a){
  const r = _showTree161(...a);
  try {
    const h = overlay.querySelector('.panel h2');
    if (h){
      h.insertAdjacentHTML('afterend', flowPanel());
      if (TREE_GUIDE) h.insertAdjacentHTML('afterend', `<div class="flow-guide"><b style="color:#e6c879">出发前先研习</b>：你还有 ${P.treePoints || 0} 个研习点。点技能下方的「研习」就能学会或升重，用完点「返回」回到地图。</div>`);
    }
    overlay.querySelectorAll('[data-act="v7-learn"]').forEach(b => { const k = b.dataset.k, h3 = b.closest('article')?.querySelector('h3'); if (h3 && !h3.querySelector('.flow-tag')) h3.insertAdjacentHTML('beforeend', flowTag(k)); });
  } catch (e) {}
  return r;
};
const _renderLv161 = renderLevelUp;
renderLevelUp = function(...a){
  const r = _renderLv161(...a);
  try { overlay.querySelectorAll('.card[data-act="lv"]').forEach(c => { const k = curOpts[+c.dataset.k]; if (typeof k === 'string' && SK[k] && SK[k].cat !== 'p'){ const em = c.querySelector('em'); if (em) em.insertAdjacentHTML('beforeend', flowTag(k)); } }); } catch (e) {}
  return r;
};

/* ================================================================
   PC 视角与性能、首领 / 精英方位指示
   - 电脑（精细指针）上把视野缩放到短边约 600 逻辑像素，接近手机视角的 1.5 倍；
     画布像素总量限制在约 240 万（流畅模式 100 万），大屏高分辨率不再拖慢。
   - 修灵气结晶：去掉每颗结晶的阴影模糊（构建时替换），场上结晶超过 140 颗自动合并。
   - 首领、镇守、精英在屏幕外时，屏幕边缘显示箭头、名字和距离。
   ================================================================ */
const VIEW = { short:600, budget:2.4e6, budgetSlow:1.0e6, zoom:1 };
const _resize161 = resize;
resize = function(...a){
  _resize161(...a);
  try {
    const iw = innerWidth, ih = innerHeight, fine = !matchMedia('(pointer: coarse)').matches;
    const slow = typeof PERF !== 'undefined' && PERF.done;
    const z = fine ? Math.max(1, Math.min(iw, ih) / VIEW.short) : 1;
    const sp = slow ? 1 : Math.min(Math.min(2, devicePixelRatio || 1), Math.sqrt((slow ? VIEW.budgetSlow : VIEW.budget) / (iw * ih)));
    VIEW.zoom = z; W = iw / z; H = ih / z; DPR = sp * z;
    cvs.width = Math.round(iw * sp); cvs.height = Math.round(ih * sp);
    cvs.style.width = iw + 'px'; cvs.style.height = ih + 'px';
  } catch (e) {}
};
addEventListener('resize', () => resize());
resize();
const _dropOrb161 = dropOrb;
dropOrb = function(x, y, v){
  if (orbs.length > 140){ for (let i = 0; i < 6; i++){ const o = orbs[Math.floor(Math.random() * orbs.length)]; if (o && o.v){ o.v += v; return; } } }
  return _dropOrb161(x, y, v);
};
const _draw161 = draw;
draw = function(...a){
  const r = _draw161(...a);
  try {
    if (!P || !STAGE || MENU_STATES.includes(state)) return r;
    const list = enemies.filter(e => !e.dead && (e.boss || e.elite));
    if (!list.length) return r;
    list.sort((p, q) => (q.boss || q.guardian ? 1 : 0) - (p.boss || p.guardian ? 1 : 0) || d2(p, P) - d2(q, P));
    const c = ctx, m = 30, camX = P.x - W / 2, camY = P.y - H / 2;
    c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (const e of list.slice(0, 4)){
      const sx = e.x - camX, sy = hdView.project(e.y - camY);
      if (sx > -e.r && sx < W + e.r && sy > -e.r && sy < H + e.r) continue;
      const dx = sx - W / 2, dy = sy - H / 2, k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m - 40) / Math.abs(dy || 1e-6));
      const x = W / 2 + dx * k, y = H / 2 + dy * k, ang = Math.atan2(dy, dx), big = e.boss || e.guardian;
      const col = e.boss ? '#ff6b5b' : big ? '#ffb347' : '#e6c879', pulse = 0.75 + 0.25 * Math.sin(performance.now() / 160);
      c.translate(x, y); c.rotate(ang); c.globalAlpha = pulse; c.fillStyle = col; c.strokeStyle = '#000a'; c.lineWidth = 2;
      const s = big ? 16 : 11; c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.7, s * 0.75); c.lineTo(-s * 0.35, 0); c.lineTo(-s * 0.7, -s * 0.75); c.closePath(); c.stroke(); c.fill();
      c.setTransform(DPR, 0, 0, DPR, 0, 0); c.globalAlpha = 1;
      const lx = x - Math.cos(ang) * (s + 16), ly = y - Math.sin(ang) * (s + 16);
      c.font = `${big ? 700 : 400} ${big ? 13 : 11}px "Noto Serif SC",serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const label = `${big ? (e.name || '首领') : '精英'} ${Math.round(Math.sqrt(d2(e, P)) / 10)} 丈`;
      const tw = c.measureText(label).width / 2 + s + 8, cx = Math.max(tw, Math.min(W - tw, lx)), cy = Math.max(s + 50, Math.min(H - s - 50, ly));
      c.lineWidth = 3; c.strokeStyle = '#000c'; c.strokeText(label, cx, cy); c.fillStyle = col; c.fillText(label, cx, cy);
    }
    c.restore(); c.textBaseline = 'alphabetic';
  } catch (e) {}
  return r;
};

/* ================================================================
   v1.6.2 试玩反馈（Claude）
   - 加点页「−」号；炼器师上限 +8（每次 +2 不浪费），修复炼器师 +5 后按钮变灰。
   - 新手指引不再自动弹出长说明，改为第一场战斗里的三句提示。
   - 首领限时：超时狂暴；限时内击杀得「速斩赏」。首领招式命中时加冲击特效。
   - 难度：悟性的修为加成递减；标准难度中后期妖物更强，终局妖王血量提高。
   - 引妖可叠加（最多 3 次）；坊市新增研习玉简、洗髓丹、精元丹。
   数值都在 V162。
   ================================================================ */
const V162 = {
  smithCap:8,
  bossLimit:[100, 120, 140], guardLimit:[70, 85, 100], enrageDmg:1.8, enrageSpd:1.3,
  fastKill:[40, 80, 140],                       // 速斩赏灵石（按章节）
  stdHp:[1, 1.12, 1.25], stdDmg:[1, 1.15, 1.3], finalBossHp:1.35,
  lureMax:3, lureExtra:0.5,                       // 第 2、3 次引妖各再 +50% 妖物
};

/* ---------------- 加点「−」号 ---------------- */
const _showAttr162 = showAttr;
showAttr = function(...a){
  const r = _showAttr162(...a);
  try {
    const keys = Object.keys(ATTRS);
    overlay.querySelectorAll('.attrs .attr').forEach((row, i) => {
      const k = keys[i], add = row.querySelector('[data-act="addattr"]');
      if (add && (ATTRQ[k] || 0) > 0) add.insertAdjacentHTML('beforebegin', btn('attr-minus', '−', k, 'ghost'));
    });
  } catch (e) {}
  return r;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="attr-minus"]'); if (!b || state !== 'attr') return;
  e.stopImmediatePropagation(); const k = b.dataset.k;
  if (ATTRQ[k] > 0){ ATTRQ[k]--; if (!ATTRQ[k]) delete ATTRQ[k]; }
  try { sfx('click'); } catch (err) {}
  showAttr();
}, true);

/* ---------------- 炼器师：上限 +8，按钮不再在 +5 变灰 ---------------- */
const _showBag162 = showBag;
showBag = function(...a){
  const r = _showBag162(...a);
  try {
    if (P && P.prof === 'smith' && bagForge && bagSel && bagSel.eq){
      const it = P.eq[bagSel.eq], b = overlay.querySelector('[data-act="forge"]');
      if (it && b){ const full = it.lvl >= V162.smithCap; b.disabled = full; b.textContent = full ? '炼器 · 已满 +' + V162.smithCap : `炼器 +2（+${it.lvl} → +${Math.min(V162.smithCap, it.lvl + 2)}）`; }
    }
  } catch (e) {}
  return r;
};
if (PROFS.smith) PROFS.smith.desc = PROFS.smith.desc.replace('+7', '+' + V162.smithCap);

/* ---------------- 新手指引：改为战斗内提示 ---------------- */
const _beginRun162 = beginRun;
beginRun = function(...a){
  const seen = settings.guideSeen131; settings.guideSeen131 = true;   // 不再自动弹出长指引（首页、地图、暂停仍可打开）
  const r = _beginRun162(...a);
  if (!seen){ try { persist(); } catch (e) {} }
  return r;
};
const HINTS = [
  [1.5, '移动躲开妖物，角色会自动攻击。电脑 WASD / 方向键，手机按住拖动。'],
  [9, '打败妖物会掉灵气结晶，走过去吸收就能升级选技能。'],
  [18, '看顶部的本关目标。空格 / 双击：轻功；F：提前迎战；G：引妖。'] ];

/* ---------------- 首领限时、狂暴、速斩 ---------------- */
function finalFoe(s){ return s && (s.boss || s.guardian); }
function limitFor(s){ return (s.obj === 'boss' ? V162.bossLimit : V162.guardLimit)[Math.min(2, s.ch)]; }
const _updStage162 = updStage;
updStage = function(dt, ...a){
  const s = STAGE;
  const r = _updStage162(dt, ...a);
  try {
    if (!s || state !== 'play') return r;
    if (!META.hintsDone){ s.hintT = (s.hintT || 0) + dt; s.hintI = s.hintI || 0; const h = HINTS[s.hintI];
      if (h && s.hintT >= h[0]){ toast(h[1]); s.hintI++; if (s.hintI >= HINTS.length){ META.hintsDone = true; saveMeta(); } } }
    const f = finalFoe(s);
    if (f && !f.dead && !s.done){
      s.foeT = (s.foeT || 0) + dt;
      if (!s.enraged && s.foeT >= limitFor(s)){
        s.enraged = true; f.enraged = true; f.dmg *= V162.enrageDmg; f.spd *= V162.enrageSpd;
        banner(`${f.name || '首领'}狂暴 · 伤害大增`); try { sfx('boss'); } catch (e) {}
      }
      if (f.enraged && f.bossNext > 0) f.bossNext -= dt * 0.6;
    }
  } catch (e) {}
  return r;
};
const _finish162 = finishStage;
finishStage = function(win, ...a){
  const s = STAGE;
  try {
    if (win && s && finalFoe(s) && !s.enraged){ s.fastStones = V162.fastKill[Math.min(2, s.ch)]; P.stones += s.fastStones; }
    if (win && s && (s.lureN || 0) > 1){ const extra = Math.round(25 * (1 + s.ch) * (s.lureN - 1)); s.lureStones = (s.lureStones || 0) + extra; P.stones += extra; }
  } catch (e) {}
  return _finish162(win, ...a);
};
const _reward162 = showReward;
showReward = function(...a){
  const r = _reward162(...a);
  try { const s = STAGE; if (s && s.fastStones){ const sub = overlay.querySelector('.panel .sub'); if (sub) sub.insertAdjacentHTML('afterend', `<p class="help" style="color:#e6c879">速斩赏：限时内击败首领，灵石 +${s.fastStones}</p>`); } } catch (e) {}
  return r;
};

/* ---------------- 首领招式冲击特效 ---------------- */
const BFX = [];
if (typeof executeBoss === 'function'){
  const _exec162 = executeBoss;
  executeBoss = function(e, a, ...rest){
    try {
      const col = e.enraged ? '#ff4d3d' : ({ fox:'#ffaf69', drought:'#ff7a3d', wuchang:'#c4a1ff', demon:'#b07cff', bear:'#d9a35b', general:'#e6c879' })[e.pattern] || '#ff8a5b';
      BFX.push({ artSeq:++ULT_ART.seq, ...a, spots:a.spots ? a.spots.map(p => ({ ...p })) : null, ex:e.x, ey:e.y, col, t:0, dur:0.7 });
      if (BFX.length > 12) BFX.shift();
      shake = Math.max(shake || 0, a.shape === 'fan' || a.shape === 'summon' ? 3 : 7);
      // Particles are drawn procedurally by drawBossArt within the shared 120 budget.
      if (texts.length < 90) texts.push({ x:e.x, y:e.y - (e.r || 36) - 26, v:a.label || '妖术', t:0, crit:true, hdCast:true });
    } catch (err) {}
    return _exec162(e, a, ...rest);
  };
}
function drawBFX(){
  const c=ctx,camX=P.x-W/2,camY=P.y-H/2;
  c.save();if(worldT)c.setTransform(worldT);else c.setTransform(DPR,0,0,DPR,-camX*DPR,-camY*DPR);
  for(const f of BFX){if(ULT_ART.left--<=0)break;drawBossArt(f);}
  // Persistent enrage status stays readable; no transient particles or blur.
  c.strokeStyle='#ff7665';c.lineWidth=2;c.globalAlpha=.65;
  for(const e of enemies){if(e.dead||!e.enraged)continue;c.beginPath();c.moveTo(e.x-10,e.y-e.r-12);c.lineTo(e.x,e.y-e.r-22);c.lineTo(e.x+10,e.y-e.r-12);c.stroke();}
  c.restore();
}
const _draw162 = draw;
draw = function(...a){
  const r = _draw162(...a);
  try { if (P && STAGE && !MENU_STATES.includes(state)) drawBFX(); } catch (e) {}
  return r;
};
const _update162 = update;
update = function(dt, ...a){
  const r = _update162(dt, ...a);
  for (const f of BFX) f.t += dt; for (let i = BFX.length - 1; i >= 0; i--) if (BFX[i].t >= BFX[i].dur) BFX.splice(i, 1);
  return r;
};
const _startStage162 = startStage;
startStage = function(...a){ BFX.length = 0; return _startStage162(...a); };

/* ---------------- 难度 ---------------- */
const _recalc162 = recalc;
recalc = function(...a){
  const r = _recalc162(...a);
  try {
    const n = (P.attr && P.attr.wu) || 0, full = 0.04 * n;
    const eff = 0.04 * Math.min(n, 10) + 0.02 * Math.min(Math.max(n - 10, 0), 10) + 0.01 * Math.max(n - 20, 0);
    P.st.xpMul = Math.max(1, P.st.xpMul - (full - eff));
  } catch (e) {}
  return r;
};
if (ATTRS.wu) ATTRS.wu.desc = '修为获取 +4%（10 点后 +2%，20 点后 +1%），冷却 -1.5%';
const _stageMult162 = stageMult, _dmgMult162 = dmgMult;
stageMult = function(){ const m = _stageMult162(); return RUN && !RUN.easy && STAGE ? m * V162.stdHp[Math.min(2, STAGE.ch)] : m; };
dmgMult = function(){ const m = _dmgMult162(); return RUN && !RUN.easy && STAGE ? m * V162.stdDmg[Math.min(2, STAGE.ch)] : m; };

/* ---------------- 引妖叠加（最多 3 次） ---------------- */
lure = function(){
  const s = STAGE; if (state !== 'play' || !s || s.done) return;
  const n = s.lureN || (s.lured ? 1 : 0); if (n >= V162.lureMax) return;
  s.lureN = n + 1; s.lured = true; s.zhanyi = Math.min(5, (s.zhanyi || 0) + 1);
  banner(`引妖 ×${s.lureN} · 妖物 ${['', '翻倍', '×2.5', '×3'][s.lureN]}`); try { sfx('drum'); } catch (e) {}
  toast(s.lureN < V162.lureMax ? `妖物更多，战意 +1，通关灵石更多。还能再引 ${V162.lureMax - s.lureN} 次。` : '已引妖三次：妖物 ×3，量力而行！');
  try { captureBattle(); } catch (e) {}
};
const _spawn162 = spawn;
spawn = function(beh, x, y, extra){
  const e = _spawn162(beh, x, y, extra), s = STAGE;
  try {
    if (e && beh === 'boss' && s && s.ch === 2 && RUN && !RUN.easy){ e.hp *= V162.finalBossHp; e.maxHp = e.hp; }
    const n = s && s.lureN || 0;
    if (n > 1 && !s.done && !LURE.inside && !['boss', 'elite'].includes(beh) && enemies.length < 380 && Math.random() < V162.lureExtra * (n - 1)){
      LURE.inside = true;
      try { _spawn162(beh, x === undefined ? undefined : x + rand(-24, 24), y === undefined ? undefined : y + rand(-24, 24), extra); } finally { LURE.inside = false; }
    }
  } catch (err) {}
  return e;
};
const _hud162 = hud;
hud = function(...a){
  const r = _hud162(...a);
  try {
    const s = STAGE; if (!s) return r;
    const b = document.getElementById('lure-btn'), n = s.lureN || (s.lured ? 1 : 0);
    if (b){ b.disabled = n >= V162.lureMax || !!s.done; b.textContent = n ? (n >= V162.lureMax ? '引妖 ×3 · 已满' : `再引妖 ×${n + 1} [G]`) : '引妖 · 妖物翻倍 [G]'; }
    const f = finalFoe(s), el = document.getElementById('flow-hud');
    if (f && !f.dead && !s.done && el){
      const left = Math.max(0, limitFor(s) - (s.foeT || 0));
      el.textContent = (s.enraged ? '首领狂暴中' : `速斩 ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`) + (el.textContent ? ' · ' + el.textContent : '');
      el.hidden = false;
    }
  } catch (e) {}
  return r;
};

/* ---------------- 坊市：灵石的用途 ---------------- */
const _shopGoods162 = shopGoods;
shopGoods = function(...a){
  const g = _shopGoods162(...a);
  try {
    const m = (1 + 1.2 * RUN.ch) * (P.st.tianji ? 0.9 : 1);
    g.push({ k:'v162-tree', name:'研习玉简', desc:'研习点 +1（可在技能树学技能或升重）', price:Math.round(80 * m) });
    g.push(shuffle([
      { k:'v162-wash', name:'洗髓丹', desc:'已加的属性点全部退回，重新分配', price:Math.round(40 * m) },
      { k:'v162-core', name:'精元丹', desc:'所有伤害 +8%，气血上限 +30', price:Math.round(150 * m) } ])[0]);
  } catch (e) {}
  return g;
};
const _shopBuy162 = shopBuy;
shopBuy = function(i, ...a){
  const g = SHOP && SHOP.goods[i];
  if (!g || !String(g.k || '').startsWith('v162-')) return _shopBuy162(i, ...a);
  if (g.sold || P.stones < g.price) return;
  P.stones -= g.price; g.sold = true; try { sfx('coin'); } catch (e) {}
  let msg = '';
  if (g.k === 'v162-tree'){ P.treePoints = (P.treePoints || 0) + 1; msg = '研习点 +1。'; }
  else if (g.k === 'v162-wash'){ let n = 0; for (const k in P.attr){ n += P.attr[k] || 0; P.attr[k] = 0; } P.attrPts += n; recalc(); msg = `洗髓完成：退回 ${n} 个属性点。`; }
  else if (g.k === 'v162-core'){ P.bonus.dmg = (P.bonus.dmg || 0) + 0.08; bonus('hp', 30); msg = '所有伤害 +8%，气血上限 +30。'; }
  renderShop(msg);
};

/* ================================================================
   v1.6.2 主动大招（Claude）
   每个主修一个手动释放的大招：电脑 Q 键，手机点「大招」按钮。
   开战 8 秒后可用，冷却 40 秒（冷却缩减有效，最低 24 秒）；释放瞬间无敌 0.6 秒。
   伤害随境界与章节成长（ultBase），学会的本职业技能越多越强（每个主动技能 +6%）。
   ================================================================ */
const ULT = { pet:0, cd:40, minCd:24, first:8, inv:0.6, t:0, ready:false };
document.head.insertAdjacentHTML('beforeend', `<style id="ult-style">
#advance #ult-btn{margin:0 8px 0 0;min-height:44px;width:108px;padding:7px 6px;font-size:13px!important;line-height:1.3;border-radius:12px;background:#5a2a1ced;color:#ffe9b8;border:1px solid #e6c879;box-shadow:0 2px 8px #0004}
#advance #ult-btn.ready{background:#8a3a1c;box-shadow:0 0 12px #ffb34799;animation:ultPulse 1.2s infinite}
#advance #ult-btn:disabled{opacity:.6}
@keyframes ultPulse{50%{box-shadow:0 0 20px #ffb347cc}}
</style>`);
function ultBase(){
  const ch = STAGE ? STAGE.ch : 0, act = Object.keys(P.sk || {}).filter(k => SK[k] && SK[k].cat !== 'p').length;
  return (18 + 2.2 * (P.lvl || 1)) * (1 + 0.9 * ch) * (1 + 0.06 * act);
}
const ULTS = {
  jian:  { name:'万剑归宗', desc:'向四周放出 16 道剑气，再落下一圈剑雨' },
  fa:    { name:'天火焚城', desc:'六颗陨火砸向妖群，落点留下火海' },
  ti:    { name:'金刚伏魔', desc:'震碎周身妖物并定身，获得大量护盾' },
  hun:   { name:'百鬼夜行', desc:'冥火吞噬大范围妖物，减速并按伤害回血' },
  yue:   { name:'十面埋伏', desc:'连续三圈音浪向外扩散，击退并重创妖物' },
  array: { name:'周天大阵', desc:'以自身为阵心，八方雷落并定身阵中妖物' },
  fu:    { name:'五雷轰顶', desc:'十道天雷劈向最近的妖物' },
  yushou:{ name:'万兽奔腾', desc:'灵兽狂暴 8 秒（伤害 ×1.8），并震退周围妖物' },
  kuilei:{ name:'机关城',   desc:'傀儡狂暴 8 秒（伤害 ×1.8），自身获得护盾' },
  du:    { name:'万毒归宗', desc:'剧毒覆盖大范围妖物，持续重创并减速' },
};
function ultCd(){ return Math.max(ULT.minCd, ULT.cd * (P && P.st ? P.st.cdMul : 1)); }
function castUlt(){
  const s = STAGE; if (state !== 'play' || !s || s.done || !P) return;
  if (ULT.t > 0) return toast(`大招冷却中：${Math.ceil(ULT.t)} 秒`);
  const cls = P.cls in ULTS ? P.cls : 'jian', U = ULTS[cls], base = ultBase() * (cls === 'jian' ? swordSpirit.ultimate() : 1), area = P.st.area;
  ULT.t = ultCd(); P.inv = Math.max(P.inv || 0, ULT.inv);
  banner(U.name); try { sfx('evo'); } catch (e) {} shake = Math.max(shake || 0, 8);
  const ring = (r, dur = 0.6) => emitUltArt(cls, P.x, P.y, r, dur);
  if (['jian','fa','array','fu'].includes(cls)) emitUltArt(cls,P.x,P.y,220 * area,.85);
  const near = (n, R) => enemies.filter(e => !e.dead && d2(e, P) < R * R).sort((a, b) => d2(a, P) - d2(b, P)).slice(0, n);
  if (cls === 'jian'){
    for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; line(P.x, P.y, a, 420 * area, 18, base * 1.4, 120, 'w'); }
    for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; strikes.push({ ultArt:cls, k:'thunder', x:P.x + Math.cos(a) * 170 * area, y:P.y + Math.sin(a) * 170 * area, r:80 * area, dmg:base * 1.2, t:0, delay:0.5, cat:'w', stun:false }); }
  } else if (cls === 'fa'){
    const tg = near(6, 520); while (tg.length < 6) tg.push({ x:P.x + rand(-260, 260), y:P.y + rand(-200, 200) });
    tg.forEach((e, i) => { strikes.push({ ultArt:cls, k:'thunder', x:e.x, y:e.y, r:95 * area, dmg:base * 2.2, t:0, delay:0.45 + i * 0.12, cat:'g', stun:false }); zones.push({ x:e.x, y:e.y, r:70 * area, t:0, dur:3, tick:0, dmg:base * 0.25 }); });
  } else if (cls === 'ti'){
    const r = 230 * area; aoe(P.x, P.y, r, base * 2, 320, 'w', { stun:1.4 }); ring(r); ring(r * 0.6, 0.45);
    addShield(P.st.maxHp * 0.35, 0);
  } else if (cls === 'hun'){
    const r = 300 * area; let tot = 0;
    for (const e of enemies) if (!e.dead && d2(e, P) < r * r){ const h = e.hp; hit(e, base * 1.6, P.x, P.y, 60, 'g', { slow:3 }); tot += Math.max(0, h - Math.max(0, e.hp)); }
    heal(Math.min(P.st.maxHp * 0.3, tot * 0.15), true); ring(r, 0.8);
  } else if (cls === 'yue'){
    [0, 0.35, 0.7].forEach((dl, i) => setTimeout(() => { if (state !== 'play' || STAGE !== s) return; const r = (160 + i * 90) * area; aoe(P.x, P.y, r, base * 1.1, 260, 'g', { slow:1.5 }); ring(r, 0.5); }, dl * 1000));
  } else if (cls === 'array'){
    const r = 260 * area; aoe(P.x, P.y, r, base * 0.6, 40, 'g', { stun:1.8 }); ring(r, 0.9);
    for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; strikes.push({ ultArt:cls, k:'seal', x:P.x + Math.cos(a) * r * 0.6, y:P.y + Math.sin(a) * r * 0.6, r:90 * area, dmg:base * 1.5, t:0, delay:0.6, cat:'g', stun:true }); }
  } else if (cls === 'fu'){
    const tg = near(10, 600); tg.forEach((e, i) => strikes.push({ ultArt:cls, k:'thunder', x:e.x, y:e.y, r:70 * area, dmg:base * 2, t:0, delay:0.25 + i * 0.08, cat:'g', stun:true }));
    if (!tg.length) ring(200 * area);
  } else if (cls === 'yushou' || cls === 'kuilei'){
    FLOW.frenzyT = Math.max(FLOW.frenzyT || 0, 8); ULT.pet = 8; recalc();
    const r = 200 * area; aoe(P.x, P.y, r, base * 0.8, 280, 'g'); ring(r);
    if (cls === 'kuilei') addShield(P.st.maxHp * 0.25, 0);
  } else if (cls === 'du'){
    const r = 320 * area; for (const e of enemies) if (!e.dead && d2(e, P) < r * r) applyPoison(e, base * 0.45, 6);
    aoe(P.x, P.y, r, base * 0.7, 40, 'g', { slow:3 }); ring(r, 0.8);
  }
  try { captureBattle(); } catch (e) {}
  hud();
}
// 灵兽 / 傀儡大招：狂暴期间额外 ×1.125（与万灵齐啸的 ×1.6 相乘约 ×1.8）
const _recalcUlt = recalc;
recalc = function(...a){ const r = _recalcUlt(...a); try { if (P && ULT.pet > 0) P.st.petMul *= 1.125; } catch (e) {} return r; };
advanceEl.insertAdjacentHTML('afterbegin', '<button class="btn" id="ult-btn">大招 [Q]</button>');
const ultBtn = document.getElementById('ult-btn');
ultBtn.addEventListener('click', () => { try { audioInit(); } catch (e) {} castUlt(); });
document.addEventListener('keydown', e => { if (e.code === 'KeyQ' && state === 'play' && !e.repeat){ e.preventDefault(); castUlt(); } });
const _startUlt = startStage;
startStage = function(...a){ const r = _startUlt(...a); ULT.t = ULT.first; ULT.pet = 0; return r; };
const _updUlt = update;
update = function(dt, ...a){
  const r = _updUlt(dt, ...a);
  if (state === 'play'){
    if (ULT.t > 0) ULT.t = Math.max(0, ULT.t - dt);
    if (ULT.pet > 0){ ULT.pet -= dt; if (ULT.pet <= 0){ ULT.pet = 0; recalc(); } }
  }
  return r;
};
const _hudUlt = hud;
hud = function(...a){
  const r = _hudUlt(...a);
  try {
    if (!ultBtn || !P) return r;
    const U = ULTS[P.cls] || ULTS.jian, ready = ULT.t <= 0 && STAGE && !STAGE.done;
    ultBtn.textContent = ready ? `${U.name} [Q]` : `${U.name} ${Math.ceil(ULT.t)}s`;
    ultBtn.classList.toggle('ready', !!ready); ultBtn.disabled = !ready; ultBtn.title = U.desc;
  } catch (e) {}
  return r;
};
// 技能树顶部说明本职业大招
const _showTreeUlt = showTree;
showTree = function(...a){
  const r = _showTreeUlt(...a);
  try { const U = ULTS[P.cls]; const h = overlay.querySelector('.panel h2'); if (U && h) h.insertAdjacentHTML('afterend', `<section class="flow-panel"><p><b>主动大招 · ${U.name}</b>　${U.desc}。电脑按 Q，手机点战斗右下的大招按钮；冷却 ${Math.round(ultCd())} 秒，释放瞬间无敌。</p></section>`); } catch (e) {}
  return r;
};

/* Cosmetic only. Never remove strikes/zones/projectiles: those own hit tests. */
const ULT_ART = { seq:0, objects:40, particles:120, sprites:[], loading:false, left:40, dust:120 };
const ULT_ART_IDS=['jian','fa','ti','hun','yue','array','fu','yushou','kuilei','du'];
const ULT_ART_COLORS=['#c7f4ec','#ffae63','#f1d28a','#c5a4ef','#9ce1ec','#a3dbff','#ffdf93','#acdfad','#dbbb82','#9cd691'];
function artSimple(){return PERF.done || !vividCombat;}
function loadUltArt(){
  if(ULT_ART.loading)return;ULT_ART.loading=true;
  const im=new Image();im.decoding='async';
  im.onload=()=>{for(let i=0;i<10;i++){const tile=document.createElement('canvas');tile.width=tile.height=64;const c=tile.getContext('2d');c.beginPath();c.arc(32,32,29,0,Math.PI*2);c.clip();c.drawImage(im,(i%5)*128+12,Math.floor(i/5)*128+12,104,104,0,0,64,64);ULT_ART.sprites[i]=tile;}};
  im.src='src/assets/ult/ultimate-atlas.webp';
}
function trimArt(){
  const pools=[fx,BFX,TVFX],all=[];let particles=0;
  for(const pool of pools)for(const f of pool){
    f.artSeq ||= ++ULT_ART.seq;f.dur=Math.min(1,f.dur||.5);
    if(f.k==='spark')particles++;else all.push({pool,f});
  }
  all.sort((a,b)=>a.f.artSeq-b.f.artSeq);
  for(let i=0;i<all.length-40;i++){const {pool,f}=all[i];pool.splice(pool.indexOf(f),1);}
  for(let i=0;i<fx.length&&particles>120;)if(fx[i].k==='spark'){fx.splice(i,1);particles--;}else i++;
}
function emitUltArt(style,x,y,r,dur=.75){
  fx.push({k:'ultimateArt',style,x,y,r,t:0,dur:Math.min(1,dur),artSeq:++ULT_ART.seq});trimArt();
}
// All glow is two translucent circles; no blur/filter or per-frame gradients.
function artHalo(c,x,y,r,col,alpha){
  c.fillStyle=col;c.globalAlpha=alpha*.35;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  c.globalAlpha=alpha*.65;c.beginPath();c.arc(x,y,r*.58,0,Math.PI*2);c.fill();
}
function artBlade(c,x,y,a,size,col){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;
  c.beginPath();c.moveTo(size,0);c.lineTo(size*.64,-3);c.lineTo(-8,-2);c.lineTo(-8,2);c.lineTo(size*.64,3);c.closePath();c.fill();
  c.strokeStyle='#f1d28a';c.lineWidth=2;c.beginPath();c.moveTo(-9,-7);c.lineTo(-6,0);c.lineTo(-9,7);c.moveTo(-7,0);c.lineTo(-17,0);c.stroke();c.restore();
}
function artDust(c,x,y,r,k,col,n=12){
  if(artSimple())return;n=Math.min(n,ULT_ART.dust);ULT_ART.dust-=n;c.strokeStyle=col;c.lineWidth=1.5;
  c.beginPath();for(let i=0;i<n;i++){const a=i*2.39996,rr=r*(.25+k*.7),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr;
    c.moveTo(xx,yy);c.lineTo(xx+Math.cos(a)*8*(1-k),yy+Math.sin(a)*8*(1-k));}c.stroke();
}
function artGlyphRing(c,x,y,r,k,col,n=8){
  c.strokeStyle=col;c.lineWidth=1.4;
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n+k*.25,cs=Math.cos(a),sn=Math.sin(a);c.beginPath();c.moveTo(x+cs*r*.86-sn*5,y+sn*r*.86+cs*5);c.lineTo(x+cs*r*.97,y+sn*r*.97);c.lineTo(x+cs*r*.86+sn*5,y+sn*r*.86-cs*5);c.stroke();}
}
function drawUltimateArt(f){
  const c=ctx,k=Math.min(1,f.t/f.dur),fade=1-k,idx=ULT_ART_IDS.indexOf(f.style),col=ULT_ART_COLORS[idx]||'#d6e7bd',r=f.r*(.3+.7*k);
  c.save();artHalo(c,f.x,f.y,Math.min(r,90),col,fade*.18);c.globalAlpha=fade*.85;
  if(f.style==='jian'||f.style==='feng'){
    for(let i=0;i<12;i++){const a=i*Math.PI/6;artBlade(c,f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,a,42,col);}
  }else if(f.style==='fa'){
    for(let i=0;i<6;i++){const a=i*Math.PI/3,x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r;c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-22,y-8,x-6,y-38,x-45,y-72);c.bezierCurveTo(x+18,y-38,x+20,y+8,x,y);c.fill();}
  }else if(f.style==='hun'||f.style==='yushou'||f.style==='ling'){
    for(let i=0;i<6;i++){const a=i*Math.PI/3;c.save();c.translate(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r);c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(24,0);c.quadraticCurveTo(8,-23,-8,-11);c.lineTo(-16,-26);c.lineTo(-14,0);c.quadraticCurveTo(-38,6,-48,15);c.quadraticCurveTo(-4,7,24,0);c.fill();c.restore();}
  }else if(f.style==='yue'){
    for(let j=0;j<3;j++){c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(f.x,f.y,r*(.55+j*.2),k+j*.4,k+Math.PI*1.65+j*.4);c.stroke();}
  }else if(f.style==='du'){
    c.strokeStyle=col;c.lineWidth=5;c.beginPath();for(let i=0;i<=30;i++){const a=i*.42,rr=r*i/30,x=f.x+Math.cos(a)*rr,y=f.y+Math.sin(a)*rr;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  }else{
    artGlyphRing(c,f.x,f.y,r,k,col);
    if(['array','fu','kong','mix'].includes(f.style))for(let i=0;i<6;i++){const a=i*Math.PI/3;c.save();c.translate(f.x,f.y);c.rotate(a);c.strokeStyle=col;c.beginPath();c.moveTo(r*.25,0);c.lineTo(r*.5,8);c.lineTo(r*.6,-9);c.lineTo(r,0);c.stroke();c.restore();}
    else for(let i=0;i<6;i++){const a=i*Math.PI/3,x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r;c.strokeStyle=col;c.beginPath();c.moveTo(x-10,y-16);c.lineTo(x+10,y-16);c.lineTo(x+8,y+4);c.lineTo(x,y+13);c.lineTo(x-8,y+4);c.closePath();c.stroke();}
  }
  artDust(c,f.x,f.y,r,k,col);
  // Native 64px cached tile: no draw-time image resampling or allocation.
  if(idx>=0&&ULT_ART.sprites[idx]){c.globalAlpha=fade;c.drawImage(ULT_ART.sprites[idx],f.x-32,f.y-32);}
  c.restore();
}
function drawBossArt(f){
  const c=ctx,k=Math.min(1,f.t/f.dur),fade=1-k,col=f.col;
  c.save();c.globalAlpha=fade*.85;c.strokeStyle=col;c.fillStyle=col;
  if(f.shape==='circle'||f.shape==='ring'){
    // Ring's safe inner area remains empty; render only the struck annulus.
    c.globalAlpha=.13*fade;c.beginPath();c.arc(f.x,f.y,f.r,0,Math.PI*2);if(f.shape==='ring')c.arc(f.x,f.y,f.inner,0,Math.PI*2,true);c.fill('evenodd');
    c.globalAlpha=fade;artGlyphRing(c,f.x,f.y,f.r,k,col);if(f.shape==='ring')artGlyphRing(c,f.x,f.y,f.inner,k,col);
    artDust(c,f.x,f.y,f.r,k,col,12);
  }else if(f.shape==='line'||f.shape==='cross'){
    const count=f.shape==='cross'?2:1;
    for(let j=0;j<count;j++){c.save();c.translate(f.x-(count===2&&j===0?f.len/2:0),f.y-(count===2&&j===1?f.len/2:0));c.rotate(count===2?j*Math.PI/2:f.angle);
      c.globalAlpha=.22*fade;c.beginPath();c.moveTo(0,-f.w/2);c.lineTo(f.len,0);c.lineTo(0,f.w/2);c.lineTo(f.len*.2,0);c.closePath();c.fill();
      c.globalAlpha=fade;c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(f.len*.25,-f.w*.14);c.lineTo(f.len*.42,f.w*.16);c.lineTo(f.len*.6,-f.w*.1);c.lineTo(f.len,0);c.stroke();c.restore();}
  }else if(f.shape==='meteors'){
    for(const p of f.spots||[]){c.globalAlpha=fade;artGlyphRing(c,p.x,p.y,f.r,k,col,6);artDust(c,p.x,p.y,f.r,k,col,6);}
  }else if(f.shape==='fan'){
    c.lineWidth=2;for(let i=0;i<12;i++){const a=f.angle+f.gap+(Math.PI*2-f.gap*2)*i/11;artBlade(c,f.ex+Math.cos(a)*(40+k*80),f.ey+Math.sin(a)*(40+k*80),a,20,col);}
  }else{c.globalAlpha=fade;artGlyphRing(c,f.ex,f.ey,50+k*70,k,col,5);}
  c.restore();
}
const drawFxBeforeUltArt=drawFx;
drawFx=function(f){
  if(f.k==='spark'){
    if(artSimple()||ULT_ART.dust<=0)return;ULT_ART.dust--;ctx.save();ctx.globalAlpha=1-f.t/f.dur;ctx.strokeStyle='#ebd9a1';ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.x+3,f.y-3);ctx.stroke();ctx.restore();return;
  }
  if(ULT_ART.left--<=0)return;
  if(f.k==='ultimateArt')return drawUltimateArt(f);
  if(['impact','dissolve','boom','slam'].includes(f.k)){
    const c=ctx,k=Math.min(1,f.t/f.dur),col=f.col||'#d5e8c6';c.save();
    artHalo(c,f.x,f.y,Math.max(4,(f.r||16)*(.3+.7*k)),col,(1-k)*.2);c.globalAlpha=1-k;
    artDust(c,f.x,f.y,f.r||22,k,col,8);c.restore();return;
  }
  return drawFxBeforeUltArt(f);
};
const strikeBeforeUltArt=drawStrike;
drawStrike=function(s){
  if(ULT_ART.left--<=0)return;
  if(!s.ultArt)return strikeBeforeUltArt(s);
  if(s.t<0||s.t>=1)return;
  const c=ctx,k=Math.min(1,s.t/s.delay),col=ULT_ART_COLORS[ULT_ART_IDS.indexOf(s.ultArt)];
  c.save();c.globalAlpha=.55;artGlyphRing(c,s.x,s.y,s.r,k,col,6);c.globalAlpha=.95;
  if(s.ultArt==='jian')artBlade(c,s.x,s.y-(1-k)*150,Math.PI/2,50,col);
  else if(s.ultArt==='fa'){const y=s.y-(1-k)*180;c.fillStyle=col;c.beginPath();c.moveTo(s.x-36,y-65);c.quadraticCurveTo(s.x+26,y-12,s.x,y+8);c.quadraticCurveTo(s.x-18,y+7,s.x-36,y-65);c.fill();}
  else{c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(s.x+12,s.y-160*(1-k)-25);c.lineTo(s.x-10,s.y-26);c.lineTo(s.x+8,s.y-30);c.lineTo(s.x,s.y);c.stroke();}c.restore();
};
const drawBeforeUltArt=draw;
draw=function(...a){trimArt();ULT_ART.left=Math.max(0,40-TVFX.length);ULT_ART.dust=artSimple()?0:120;return drawBeforeUltArt(...a);};
const startBeforeUltArt=startStage;
startStage=function(...a){loadUltArt();return startBeforeUltArt(...a);};
// UI icons are demand-loaded, with the existing text label as fallback.
const hudBeforeUltArt=hud;
hud=function(...a){const r=hudBeforeUltArt(...a);if(P&&ultBtn){const key='ult_'+P.cls;if(ultBtn.dataset.artKey!==key){ultBtn.dataset.artKey=key;ultBtn.style.backgroundImage=`url("${ICONS[key]||''}")`;ultBtn.style.backgroundSize='32px 32px';ultBtn.style.backgroundRepeat='no-repeat';ultBtn.style.backgroundPosition='4px center';ultBtn.style.paddingLeft='39px';}}return r;};
const treeBeforeUltArt=showTree;
showTree=function(...a){const r=treeBeforeUltArt(...a);const p=overlay.querySelector('.flow-panel p');if(P&&p&&p.textContent.includes('主动大招')&&!p.querySelector('.paint-icon'))p.insertAdjacentHTML('afterbegin',iconMarkup('ult_'+P.cls,'绝','g'));return r;};

/* ================================================================
   v1.6.3 二十层引妖（Claude）
   G 键 / 按钮最多叠 20 层。第 1 层妖物 ×2，之后每层 +20%（20 层约 ×5.8）。
   每批首只普通妖物每层：血量 +8%、伤害 +6%、移速 +2%（20 层 ×2.6 / ×2.2 / ×1.4）。
   5 层起混入精英，10 层起每次引妖召来「妖潮头领」。场上数量到上限后，层数只加强妖物。
   奖励：通关灵石随层数增加；10 层以上额外一件装备；15 层以上轮回点 +1。
   ================================================================ */
const LURE20 = { max:20, per:0.2, hp:0.08, dmg:0.06, spd:0.02, cap:380, eliteCap:12 };
V162.lureMax = LURE20.max; V162.lureExtra = 0;
function lureN(s){ return s ? (s.lureN || (s.lured ? 1 : 0)) : 0; }
lure = function(){
  const s = STAGE; if (state !== 'play' || !s || s.done) return;
  const n = lureN(s); if (n >= LURE20.max) return toast('已引妖 20 层，妖潮已至极限。');
  s.lureN = n + 1; s.lured = true; s.zhanyi = Math.min(5, (s.zhanyi || 0) + 1);
  const m = s.lureN;
  banner(`引妖 ${m} 层 · 妖物 ×${(2 + LURE20.per * (m - 1)).toFixed(1)}`); try { sfx('drum'); } catch (e) {}
  if (m >= 10){
    try { const h = spawn('elite', undefined, undefined, { afxN:Math.min(3, 1 + Math.floor(m / 7)), lureBoss:true });
      if (h){ h.hp *= 2.5 + 0.15 * m; h.maxHp = h.hp; h.dmg *= 1.3; h.name = '妖潮头领'; } } catch (e) {}
  }
  if (m === 1) banner('引妖 ×2 · 每批首只普通妖物强化');
  if (m === 5) toast('引妖 5 层：妖潮中开始混入精英。');
  else if (m === 10) toast('引妖 10 层：每次引妖都会召来妖潮头领；通关额外得一件装备。');
  else if (m === 15) toast('引妖 15 层：通关额外 +1 轮回点。');
  try { captureBattle(); } catch (e) {}
};
const _spawn163 = spawn;
spawn = function(beh, x, y, extra){
  const e = _spawn163(beh, x, y, extra), s = STAGE, n = lureN(s);
  try {
    if (e && n && s && !s.done && !e.boss && !(extra && extra.lureBoss)){
      e.hp *= 1 + LURE20.hp * n; e.maxHp = e.hp; e.dmg *= 1 + LURE20.dmg * n; e.spd *= 1 + LURE20.spd * n;
    }
    if (e && n > 1 && s && !s.done && !LURE.inside && !['boss', 'elite'].includes(beh)){
      let extraCopies = LURE20.per * (n - 1); const copies = Math.floor(extraCopies) + (Math.random() < extraCopies % 1 ? 1 : 0);
      LURE.inside = true;
      try {
        for (let i = 0; i < copies && enemies.length < LURE20.cap; i++) _spawn163(beh, x === undefined ? undefined : x + rand(-30, 30), y === undefined ? undefined : y + rand(-30, 30), extra);
        if (n >= 5 && Math.random() < 0.01 * (n - 4) && enemies.filter(q => !q.dead && q.elite).length < LURE20.eliteCap) _spawn163('elite');
      } finally { LURE.inside = false; }
    }
  } catch (err) {}
  return e;
};
const _finish163 = finishStage;
finishStage = function(win, ...a){
  const s = STAGE, n = lureN(s);
  try {
    if (win && s && n >= 10){ const it = genItem(null, rollRarity(s.ch, 1.2), s.ch); s.lureLoot = addToBag(it); }
    if (win && s && n >= 15){ META.pts = (META.pts || 0) + 1; s.lurePt = 1; saveMeta(); }
  } catch (e) {}
  return _finish163(win, ...a);
};
const _reward163 = showReward;
showReward = function(...a){
  const r = _reward163(...a);
  try { const s = STAGE, n = lureN(s); if (s && n >= 10 && !RW?.fail){ const sub = overlay.querySelector('.panel .sub'); if (sub) sub.insertAdjacentHTML('afterend', `<p class="help" style="color:#ff8a5b">引妖 ${n} 层：${s.lureLoot || '额外装备'}${s.lurePt ? '；轮回点 +1' : ''}</p>`); } } catch (e) {}
  return r;
};
const _hud163 = hud;
hud = function(...a){
  const r = _hud163(...a);
  try {
    const s = STAGE, b = document.getElementById('lure-btn'); if (!s || !b) return r;
    const n = lureN(s), heat = Math.min(1, n / LURE20.max);
    b.disabled = n >= LURE20.max || !!s.done;
    b.textContent = n ? (n >= LURE20.max ? '引妖 20/20 · 极限' : `引妖 ${n}/20 · 再引 [G]`) : '引妖 · 妖物翻倍 [G]';
    b.title = b.textContent + ' · 每批首只普通妖物额外强化';
    b.setAttribute('aria-label',b.title);
    b.style.borderColor = n ? `rgb(${200 + 55 * heat},${170 - 120 * heat},${110 - 80 * heat})` : '';
    b.style.color = n ? `rgb(255,${235 - 120 * heat},${200 - 150 * heat})` : '';
  } catch (e) {}
  return r;
};



/* ================================================================
   更新公告（Claude）：老玩家打开游戏时显示本次更新内容。
   「知道了」：本版本不再显示；「以后不再弹出」：之后都不自动弹出（首页仍可手动查看）。
   新增版本时，在 NOTICES 最前面加一条即可。
   ================================================================ */
const NOTICES = [
  { v:'1.6.3', title:'二十层引妖与大招美术', items:[
    '引妖改为最多 20 层（G 键或按钮）：第 1 层妖物 ×2，之后每层再 +20%，20 层约 ×5.8。',
    '引出来的妖物会越来越强：每层血量 +8%、伤害 +6%、移速 +2%。5 层起混入精英，10 层起每次引妖都会召来「妖潮头领」。',
    '高层奖励：通关灵石随层数增加；10 层以上额外得一件装备；15 层以上额外 +1 轮回点。按钮颜色随层数变红。',
    '十个主修的大招、首领招式和流派爽点换上了新特效（Codex），并补上十张大招图标；已做性能验收。' ] },
  { v:'1.6.2', title:'主动大招与试玩反馈', items:[
    '新增主动大招：每个主修一个，电脑按 Q，手机点战斗右下的大招按钮；冷却 40 秒（冷却缩减有效），释放瞬间无敌。万剑归宗、天火焚城、金刚伏魔、百鬼夜行、十面埋伏、周天大阵、五雷轰顶、万兽奔腾、机关城、万毒归宗。',
    '首领限时：妖王、镇守现身后开始计时（目标栏显示「速斩」倒计时），限时内击败得「速斩赏」灵石；超时会狂暴，伤害大增、出招更快，不能再一直跑着磨。',
    '首领出招时加入冲击特效：落地震波、冲锋剑光、陨火坠落，命中时屏幕震动并显示招式名。',
    '引妖可以叠加：最多按 3 次（G 键或按钮），妖物 ×2 / ×2.5 / ×3，战意和通关灵石逐次增加。标准难度终局妖王血量提高，前面多引妖、多攒实力才好打。',
    '难度调整：悟性的修为加成改为递减（10 点后减半），标准难度第二、三章妖物更强，不再能站着不动通关。从容难度不变。',
    '坊市新货：研习玉简（研习点 +1）、洗髓丹（退回全部属性点重新分配）、精元丹（伤害 +8%、气血 +30），灵石终于有地方花。',
    '加点页新增「−」号，选错了直接减回去。',
    '炼器师强化上限改为 +8（每次 +2 不浪费），并修复强化到 +5 后按钮变灰无法继续的问题。',
    '新手指引不再一开局就弹出长说明，改为第一场战斗里的三句提示；完整指引在首页、地图和暂停菜单里随时可看。' ] },
  { v:'1.6.1', title:'流派共鸣与防误点', items:[
    '新增「流派共鸣」：主动技能分为锋（直伤）、域（范围）、控（定身减速）、护（护盾回复）、灵（召唤）五个流派，技能树和升级卡片上都有标记。',
    '单修专精：同一流派学会 3 个主动技能即成型（4 个或总重数 12 为大成），获得属性加成和招牌效果——万剑齐发、连环爆、镇压、金身、万灵齐啸。',
    '混搭三才 / 四象：学会 3 / 4 种不同流派，伤害与冷却提升，并定期触发「万象归一」大范围冲击并回血。专精与混搭可以同时成立。',
    '战斗更爽：新增成群出现的「杂兵」（血少、好杀），兽潮外圈多一圈妖物，从容与标准难度的中后期最明显；卡顿设备会自动减量。',
    '防误点：属性加点改为先选好再按「确认加点」；离开坊市、放弃此世都会先弹出确认。',
    '有未用的研习点时出发：第一次会先打开技能树，之后会提醒（可选本世不再提醒）。',
    '开局宗门：除青云剑宗外，天符宗、金刚寺也默认开放，不用非得选剑。',
    '电脑版：修复战斗越打越卡的问题（灵气结晶的发光效果在大屏上非常耗性能，已去掉并自动合并），画面像素量限制在合理范围；视角拉近到接近手机的 1.5 倍。',
    '妖王、镇守和精英在屏幕外时，屏幕边缘会显示箭头、名字和距离，方便找到它们过关。',
    '手机界面：卡片和按钮更紧凑好点，暂停菜单「继续」放到底部，鸣钟 / 引妖有触屏按钮，修复暂停菜单重复弹出，落剑、雷阵等技能特效重绘。' ] },
  { v:'1.6.0', title:'轻功', items:[
    '新增轻功：电脑按空格，手机快速双击屏幕，朝移动方向短距离冲刺，起步瞬间无敌，可以闪避妖王的范围攻击和落雷。',
    '轻功次数随境界增加（金丹、化神各 +1，最多 3 次），用完后自动回复；气血条旁显示剩余次数。',
    '仙品、神品云履可以延长无敌时间；轮回殿「道果」新增「凌波」：轻功次数 +1。',
    '轻功联动：学会本职业核心技能后，轻功会附带职业效果。剑修剑气穿行、法修寒霜步、体修崩山落、魂修噬魂步、乐修惊弦、阵修阵步、符箓师遁符、驭兽师唤灵、傀儡师替身傀、毒师毒影；技能重数越高、进化后越强。',
    '云履新增轻功词条：宝品以上可能出现，神品必定带有。穿影（路径伤害）、焰踪（路径起火）、护体（冲刺后护盾）、回风（30% 不耗次数），可与职业轻功叠加。',
    '鸣钟赏：提前迎战（F 键或鸣钟按钮）现在有奖励——每提前 1 秒都得灵石，残余妖物多时再 ×1.5；每次鸣钟叠一层战意（伤害 +5%、修为 +8%，最多 5 层）；提前召唤首领或战意 3 层以上，战利品装备品质 +1；节省的时间还能换轮回点。',
    '新增「引妖」（G 键或战斗中的按钮）：本关妖物翻倍，修为更多，战意 +1，通关额外奖励灵石。',
    '新增「从容」难度：妖物血量和伤害大幅降低，适合新手（轮回点减半）；前三世默认选择从容。',
    '地图出发前会提醒未分配的属性点、行囊里更好的装备和未用的研习点。',
    '平衡调整：剑修气血 +30、减伤 +5%；毒师毒素叠加上限降低，腐骨散毒性与传染数量下调。',
    '修复：地图区域无法上下滑动；加点页说明属性没有上限但收益递减；道基进度改为数字显示；回风剑轮等环身技能新增清楚的范围特效；画面卡顿时自动切换流畅模式。',
    '新增更新公告：每次更新后首次打开时显示一次。' ] },
  { v:'1.5.1', title:'修复与道果', items:[
    '修复召唤流加点无效：青狼、火鸦、木傀、机关蛛、蛊虫每升一重都多一只；「统御」每重 +1 只。升级卡片会写明「青狼 2→3 只」。',
    '修复技能树、属性加点、行囊、坊市等页面操作后跳回顶部、折叠区自动收起的问题。',
    '轮回殿新增「道果 · 高阶修习」：宿慧、本命温养、先天道体、护道、福泽、道基，攒下的轮回点终于有用处了。' ] },
  { v:'1.5.0', title:'配乐', items:[
    '新增 10 首场景配乐：首页、三大地域的地图与战斗、妖王决战、剧情回忆、结局，随场景自动切换。',
    '手机上需要先点一下屏幕才会出声；设置中可以关闭音乐。' ] },
];
const verNum = v => v.split('.').reduce((a, n) => a * 1000 + (+n || 0), 0);
const NOTICE_LATEST = NOTICES[0].v;
function unseenNotices(){ const seen = settings.noticeSeen || '0.0.0'; return NOTICES.filter(n => verNum(n.v) > verNum(seen)); }
function isVeteran(){ return (META.runs || 0) > 0 || !!(META.karma && META.karma.life > 0) || (typeof hasRun === 'function' && hasRun()); }
function showNotice(list, auto){
  const items = (list && list.length ? list : NOTICES.slice(0, 1));
  state = 'notice';
  showOverlay(`<div class="panel"><p class="journey-kicker">更新公告</p><h2>问道篇 v${items[0].v}</h2>
    ${items.map(n => `<section class="journey-banner" style="text-align:left"><h3>v${n.v} · ${n.title}</h3>${n.items.map(t => `<p>· ${t}</p>`).join('')}</section>`).join('')}
    <p class="help">如果画面仍是旧版，请在网址后加上 ?v=${NOTICE_LATEST.replace(/\./g, '')} 重新打开。</p>
    <div class="actions">${btn('notice-ok', '知道了', null, 'red')}${auto ? btn('notice-never', '以后不再弹出', null, 'ghost') : ''}</div></div>`);
}
function closeNotice(never){
  settings.noticeSeen = NOTICE_LATEST;
  if (never) settings.noticeNever = true;
  try { persist(); } catch (e) {}
  showTitle();
}
const _showTitleNotice = showTitle;
showTitle = function(...a){
  const r = _showTitleNotice(...a);
  try {
    const anchor = overlay.querySelector('[data-act="setup"]') || overlay.querySelector('[data-act="continue"]');
    if (anchor && !overlay.querySelector('[data-act="notice-open"]')) anchor.insertAdjacentHTML('afterend', btn('notice-open', '更新公告', null, 'ghost'));
    if (!settings.noticeSeen && !isVeteran()){ settings.noticeSeen = NOTICE_LATEST; try { persist(); } catch (e) {} return r; }
    const list = unseenNotices();
    if (list.length && !settings.noticeNever) showNotice(list, true);
  } catch (e) {}
  return r;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act; if (!['notice-ok', 'notice-never', 'notice-open'].includes(a)) return;
  e.stopImmediatePropagation(); try { audioInit(); sfx('click'); } catch (err) {}
  if (a === 'notice-open') showNotice(NOTICES.slice(0, 3), false);
  else closeNotice(a === 'notice-never');
}, true);


/* Painted UI only; identifiers, skill effects and save data stay unchanged. */
const ICONS={"node_combat":"assets/icon-node-combat.webp","node_elite":"assets/icon-node-elite.webp","node_event":"assets/icon-node-event.webp","node_shop":"assets/icon-node-shop.webp","node_rest":"assets/icon-node-rest.webp","node_treasure":"assets/icon-node-treasure.webp","node_boss":"assets/icon-node-boss.webp","sect_jian":"assets/icon-sect-jian.webp","sect_fu":"assets/icon-sect-fu.webp","sect_jingang":"assets/icon-sect-jingang.webp","sect_youming":"assets/icon-sect-youming.webp","sect_baihua":"assets/icon-sect-baihua.webp","sect_tianyin":"assets/icon-sect-tianyin.webp","sect_wanyao":"assets/icon-sect-wanyao.webp","sect_xuesha":"assets/icon-sect-xuesha.webp","sect_tianji":"assets/icon-sect-tianji.webp","sword":"assets/icon-sword.webp","fist":"assets/icon-fist.webp","staff":"assets/icon-staff.webp","spear":"assets/icon-spear.webp","bow":"assets/icon-bow.webp","seal":"assets/icon-seal.webp","banner":"assets/icon-banner.webp","fire":"assets/icon-fire.webp","thunder":"assets/icon-thunder.webp","aura":"assets/icon-aura.webp","ice":"assets/icon-ice.webp","wind":"assets/icon-wind.webp","meteor":"assets/icon-meteor.webp","wood":"assets/icon-wood.webp","drain":"assets/icon-drain.webp","beast":"assets/icon-beast.webp","sonic":"assets/icon-sonic.webp","wolfpack":"assets/icon-wolfpack.webp","crows":"assets/icon-crows.webp","stoneling":"assets/icon-stoneling.webp","bees":"assets/icon-bees.webp","turtle":"assets/icon-turtle.webp","roc":"assets/icon-roc.webp","muku":"assets/icon-muku.webp","tieku":"assets/icon-tieku.webp","nuku":"assets/icon-nuku.webp","huoku":"assets/icon-huoku.webp","zhizhu":"assets/icon-zhizhu.webp","gu":"assets/icon-gu.webp","dart":"assets/icon-dart.webp","miasma":"assets/icon-miasma.webp","rot":"assets/icon-rot.webp","zhenyao":"assets/icon-zhenyao.webp","hushen":"assets/icon-hushen.webp","zhenpan":"assets/icon-zhenpan.webp","spiritfox":"assets/icon-spiritfox.webp","jian_line":"assets/icon-jian-line.webp","jian_rain":"assets/icon-jian-rain.webp","jian_guard":"assets/icon-jian-guard.webp","jian_return":"assets/icon-jian-return.webp","ti_quake":"assets/icon-ti-quake.webp","ti_guard":"assets/icon-ti-guard.webp","hun_fire":"assets/icon-hun-fire.webp","hun_prison":"assets/icon-hun-prison.webp","yue_heal":"assets/icon-yue-heal.webp","yue_shield":"assets/icon-yue-shield.webp","yue_slow":"assets/icon-yue-slow.webp","yue_wave":"assets/icon-yue-wave.webp","array_storm":"assets/icon-array-storm.webp","array_flame":"assets/icon-array-flame.webp","array_spring":"assets/icon-array-spring.webp","array_prison":"assets/icon-array-prison.webp","fu_chain":"assets/icon-fu-chain.webp","fu_burst":"assets/icon-fu-burst.webp","du_seed":"assets/icon-du-seed.webp","move":"assets/icon-move.webp","body":"assets/icon-body.webp","wisdom":"assets/icon-wisdom.webp","gather":"assets/icon-gather.webp","heart":"assets/icon-heart.webp","focus":"assets/icon-focus.webp","luck":"assets/icon-luck.webp","armor":"assets/icon-armor.webp","shen":"assets/icon-shen.webp","blade":"assets/icon-blade.webp","mind":"assets/icon-mind.webp","blood":"assets/icon-blood.webp","beastsoul":"assets/icon-beastsoul.webp","mech":"assets/icon-mech.webp","legion":"assets/icon-legion.webp","pact":"assets/icon-pact.webp","swift":"assets/icon-swift.webp","toxin":"assets/icon-toxin.webp","contagion":"assets/icon-contagion.webp","weapon_gong":"assets/icon-weapon-gong.webp","weapon_di":"assets/icon-weapon-di.webp","weapon_jian":"assets/icon-weapon-jian.webp","weapon_dao":"assets/icon-weapon-dao.webp","weapon_qiang":"assets/icon-weapon-qiang.webp","weapon_chui":"assets/icon-weapon-chui.webp","weapon_shan":"assets/icon-weapon-shan.webp","weapon_qin":"assets/icon-weapon-qin.webp","weapon_ling":"assets/icon-weapon-ling.webp","equip_armor":"assets/icon-equip-armor.webp","equip_jade":"assets/icon-equip-jade.webp","equip_boots":"assets/icon-equip-boots.webp","supply_herb":"assets/icon-supply-herb.webp","supply_ore":"assets/icon-supply-ore.webp","supply_gear":"assets/icon-supply-gear.webp","supply_pearl":"assets/icon-supply-pearl.webp","supply_ash":"assets/icon-supply-ash.webp","supply_shard":"assets/icon-supply-shard.webp","supply_potion":"assets/icon-supply-potion.webp","supply_ward":"assets/icon-supply-ward.webp","supply_insight":"assets/icon-supply-insight.webp","supply_compass":"assets/icon-supply-compass.webp","supply_jade":"assets/icon-supply-jade.webp","supply_seed":"assets/icon-supply-seed.webp","weapon_bi":"assets/icon-weapon-bi.webp","weapon_si":"assets/icon-weapon-si.webp","weapon_zhen":"assets/icon-weapon-zhen.webp","ult_jian":"src/assets/ult/icon-ult-jian.webp","ult_fa":"src/assets/ult/icon-ult-fa.webp","ult_ti":"src/assets/ult/icon-ult-ti.webp","ult_hun":"src/assets/ult/icon-ult-hun.webp","ult_yue":"src/assets/ult/icon-ult-yue.webp","ult_array":"src/assets/ult/icon-ult-array.webp","ult_fu":"src/assets/ult/icon-ult-fu.webp","ult_yushou":"src/assets/ult/icon-ult-yushou.webp","ult_kuilei":"src/assets/ult/icon-ult-kuilei.webp","ult_du":"src/assets/ult/icon-ult-du.webp","supply_warmTea":"assets/icon-supply-potion.webp","supply_rubbing":"assets/icon-supply-ward.webp","supply_cups":"assets/icon-supply-jade.webp","supply_sand":"assets/icon-supply-shard.webp","supply_lamp":"assets/icon-supply-pearl.webp","supply_yuScore":"assets/icon-supply-insight.webp","supply_wickShears":"assets/icon-supply-gear.webp","supply_lanternCover":"assets/icon-supply-compass.webp"};
function iconMarkup(key,fallback,category='',rarity=null){
 const url=ICONS[key];if(!url)return fallback;
 return `<span class="paint-icon icon-${category}"${rarity===null?'':` style="--icon-rarity:${['#a8aaa1','#7edeb4','#82c9ff','#d5a3ff','#ffd676'][rarity]||'#a8aaa1'}"`}><span aria-hidden="true">${fallback}</span><img src="${url}" alt="" loading="lazy" decoding="async" onerror="this.hidden=true"></span>`;
}
function skillIcon(s){return iconMarkup(s.sourcePassive||s.id,s.icon,s.cat);}
function itemArt(it){return iconMarkup(it.slot==='weapon'?'weapon_'+it.type:'equip_'+it.slot,itemGlyph(it),'equipment',it.rar);}
function paintedMapIcon(type,x,y){return mapIcon(type,x,y)+`<image href="${ICONS['node_'+type]}" x="${x-18}" y="${y-18}" width="36" height="36" style="pointer-events:none" onerror="this.style.display='none'"/>`;}
const setupIcons=showSetup;showSetup=function(){setupIcons();overlay.querySelectorAll('[data-act="ssect"]').forEach(el=>{const k=el.dataset.k;el.insertAdjacentHTML('afterbegin',iconMarkup('sect_'+k,SECTS[k].name[0],'sect'));});overlay.querySelectorAll('[data-act="scls"]').forEach(el=>{const s=SK[CLASSES[el.dataset.k].start];el.insertAdjacentHTML('afterbegin',skillIcon(s));});};
const shopIcons=renderShop;renderShop=function(...args){shopIcons(...args);overlay.querySelectorAll('.good').forEach((el,i)=>{const it=SHOP.goods[i]?.item;if(it)el.insertAdjacentHTML('afterbegin',itemArt(it));});};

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


// Chapter towns run only from the route map. All saves use the game's checkpoint.
;(()=>{
const places=['青竹镇','孤烟驿','百鬼市']
const prizes={wickShears:'灯芯剪',lanternCover:'榆铭旧灯罩',yuScore:'于氏谱抄本',warmTea:'暖茶',rubbing:'手印拓片',cups:'泉脉双陶杯',sand:'流沙佩',lamp:'忘川灯'}
for(const [k,name] of Object.entries(prizes))SUPPLIES[k]={name,type:'行旅纪念',icon:name[0],desc:'本世城镇委托所得，留作纪念。'}
const beforeDrawTown=draw
draw=function(...args){if(state!=='town')return beforeDrawTown(...args)}
const mapBeforeTown=showMap
showMap=function(...args){
 const ret=mapBeforeTown(...args)
 const el=overlay.querySelector('.world-top')
 if(!el||state!=='map')return ret
 const bar=document.createElement('div')
 bar.className='actions town-links'
 for(let r=RUN.ch;r>=0;r--){
  const b=document.createElement('button'),st=journey().towns?.[r]
  b.textContent=(r===RUN.ch?'进镇 · ':'回访 · ')+places[r]+(st?.ready?' · 可交差':st?.done?' ✓':'')
  const art=['town','outpost','market'][r]
  b.style.cssText='flex:1 1 100px;min-height:50px;color:#fff3ca;border:1px solid #b19452;border-radius:9px;font:600 15px serif;text-shadow:0 2px 4px #000;background:linear-gradient(90deg,#051b21ef,#0b1b2480),url(assets/hd/'+art+'.webp) center 54%/cover;cursor:pointer'
  b.dataset.town=r;b.onclick=()=>enter(r);bar.append(b)
 }
 el.after(bar);return ret
}
const beforeComplete=completeNode
completeNode=function(id){
 const n=nodeById(id),r=RUN.ch
 if(n&&!RUN.path.includes(id)&&!STAGE?.failed&&!(STAGE&&RW?.fail)&&['combat','elite','boss'].includes(n.type)){
  const st=journey().towns?.[r]
  if(st&&!st.done){
   if(!r&&st.stage===2){st.stage=4;st.ready=true;record('雷雨借檐 · 取得旧竹梁')}
   if(r&&st['quest'+r]===1){st['quest'+r]=2;st.ready=true;record(places[r]+' · '+(r===1?'取得驼铃的铃舌':'取得灯芯'))}
  }
 }
 return beforeComplete(id)
}
function enter(r){
 if(state!=='map'||!P||!RUN||r>RUN.ch||STAGE)return
 state='town';overlay.hidden=true;joy=null
 const j=journey();j.towns||={}
 const st=j.towns[r]||={stage:0}
 const host=document.createElement('div')
 host.id='hd-town';host.style.cssText='position:fixed;inset:0;z-index:2147483600;background:#071420'
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML="<style>\n*{box-sizing:border-box;touch-action:none;user-select:none}\n:host{margin:0;background:#071420;color:#ffecc3;font:16px/1.6 \"STKaiti\",\"KaiTi\",serif;overflow:hidden}\ncanvas{inset:0;position:fixed;width:100%;height:100%}\nheader,footer{position:fixed;left:0;right:0;padding:clamp(14px,3vw,40px);display:flex;align-items:center;justify-content:space-between;pointer-events:none}\nheader{top:0;padding-top:max(20px,env(safe-area-inset-top));background:linear-gradient(#04111cde,transparent)}\nfooter{bottom:0;padding-bottom:max(20px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#030f1ad9);gap:12px}\nbutton,article{background:#0a1d27f5;color:#ffe8b4;border:1px solid #bda16b;border-radius:6px;box-shadow:inset 0 0 0 3px #0d2329,inset 0 0 0 4px #baa57842,0 6px 18px #0005}\nbutton{font:inherit;padding:10px 16px;cursor:pointer;pointer-events:auto;min-height:46px;white-space:nowrap}\nbutton:hover,button:active,#act{background:#f5d79e;color:#1a211c}\nh1{font-size:clamp(23px,3vw,34px);font-weight:500;letter-spacing:.18em;margin:0}\nsmall{font:13px sans-serif;color:#b7d4d5;letter-spacing:.13em}\n#goal{pointer-events:auto;cursor:pointer;padding:10px 14px;background:#051a24df;border-left:3px solid #efcb87;border-radius:4px;color:#fbf7e6;text-shadow:1px 1px 3px black}\n#modal{position:fixed;inset:0;background:#020a1244;display:grid;align-items:end;justify-items:center;padding:3vh 12px}\narticle{width:min(560px,100%);padding:20px;max-height:92dvh;overflow:auto;touch-action:pan-y}\narticle *{touch-action:pan-y}\nb{font-size:21px;letter-spacing:.15em}\np{color:#f6f5e8;margin:8px 0 14px}\narticle button:first-of-type{background:#f8d894;color:#182428}article button{display:block;width:100%;margin-top:6px;white-space:normal}\n[hidden]{display:none!important}\n@media(max-height:500px){article{padding:12px}article button{padding:6px;min-height:38px}header,footer{padding:8px 16px}p{margin:3px 0}}\n@media(max-width:520px){button{padding:8px 12px}#goal{font-size:14px}}header{background:linear-gradient(110deg,#03142099,transparent 38%)}h1,small{text-shadow:1px 2px 4px black}@media(max-width:420px){header button{padding:7px 9px;font-size:14px}h1{font-size:20px}small{letter-spacing:0}} button{min-height:42px;padding:8px 13px}header{gap:6px}#goal{font-size:15px}button:disabled{opacity:.55}</style>\n<canvas></canvas><header><div><small id=\"sub\">山海行旅</small><h1 id=\"area\"></h1></div><div><button id=\"menu\">手札</button> <button id=\"return\">回地图</button></div></header>\n<footer><div id=\"goal\">行至镇口…</div><button id=\"act\" hidden></button></footer><div id=\"modal\" hidden><article></article></div>"
 const abort=new AbortController()
 function listen(event,fn){window.addEventListener(event,fn,{capture:true,signal:abort.signal})}
 function exit(){
  if(!host.isConnected)return
  abort.abort();host.remove();captureMap();showMap()
 }
 const job=Math.max(0,'jian fa ti hun yue array fu yushou kuilei du'.split(' ').indexOf(P.cls))
 function settle(stage,extra){
  if(extra.route&&!st.route){
   j.karma||={flags:{},xin:{ren:0,zhi:0,qi:0},arcDone:{}}
   const key={'契':'qi','仁':'ren','执':'zhi'}[extra.route]
   j.karma.xin[key]=(j.karma.xin[key]||0)+1
   addContact('he_yinxi',1)
  }
  if(!r&&stage===7)st.ready=true
  if(!st.done&&(!r&&stage===8||r&&extra['quest'+r]===3)){
   st.done=true;st.ready=false
   if(!r){
    P.stones+=extra.stones;grantSupply('warmTea',2);addContact('he_yinxi',5)
    if(extra.item)grantSupply(st.sealed?'rubbing':'cups')
    record('雷雨借檐 · '+st.route+' · '+st.memory)
   }else{
    grantSupply(r===1?'sand':'lamp')
    record(places[r]+' · '+(r===1?'流沙佩':'忘川灯')+' · '+roads[r].outcomes[extra['choice'+r]])
   }
  }
  Object.assign(st,extra,{stage,academy});captureMap()
  return saveOK
 }
 function fight(){exit()}
 
 const $=id=>root.getElementById(id),cv=root.querySelector('canvas'),g=cv.getContext('2d'),panel=root.querySelector('article')
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 let stored=saveOK,q=st.stage||0,academy=!r&&!!st.academy,region=r
const p={x:academy?780:925,y:598}, tea={x:1210,y:569,i:5,name:'何饮溪'},old={x:426,y:565,i:4,name:'乌长灯'},gate={x:688,y:509,name:'竹林'},bridge={x:1150,y:719,name:'旧书院'}
const book={x:425,y:585,i:9,name:'余补页'},hall={x:935,y:564,i:10,name:'闻素笺'},inn={x:1460,y:574,i:11,name:'客栈'},back={x:838,y:709,name:'茶摊'}
const door={x:650,y:553,name:'琴室'},wen={x:1440,y:558,i:6,name:'温借芜'}
const teacher={x:825,y:633,i:7,name:'于弦生'},rack={x:410,y:631,name:'听音谱架'},desk={x:1260,y:634,name:'压谱案'},leave={x:827,y:744,name:'出琴室'}
const pages=()=>META.qzPages||{step:0}
let inside=false,room,following=false,loading=false
const instructions=['旧书院 · 访于弦生','琴室 · 听音辨湿页','茶摊取纸或找温借芜','琴室 · 压谱案修谱','琴室 · 交还谱页','两页难干的谱 · 已完成']
function step(n,more={}){
 META.qzPages={...pages(),...more,step:n}
 trail=false;following=n<5;save(q);draw()
}
async function openRoom(){
 if(loading)return
 loading=true;stop()
 try{
  if(!room){dialog('旧书院','琴室开门中…',['取消']);room=await asset('qin')
   if(!host.isConnected||$('modal').hidden||panel.querySelector('b')?.textContent!=='旧书院')return
   closeBox()
  }
  inside=true;p.x=715;p.y=684;$('area').textContent='听雨琴室';draw()
 }catch{if(host.isConnected)dialog('琴室','内景加载失败，请检查离线包中的 assets 文件夹。',['重试',openRoom],['返回'])}
 finally{loading=false}
}
function sideGoal(){
 const n=pages().step
 if(inside)return n===2?leave:n===1?rack:n===3?desk:teacher
 if(academy)return n===2?back:door
 return n===2?tea:bridge
}
function pagesJournal(){
 const n=pages().step
 dialog('两页难干的谱',instructions[n]+'\n'+(n===5?pages().ending+'\n于氏谱抄本 · 已收入手札':'檐水和茶汽浸湿了两页谱。去旧书院的琴室看看。\n可随时在手札中切回主线。')+'\n于弦生好感　'+contact('yu_xuansheng'),[n===5?'回访琴室':'追踪支线',()=>{trail=false;following=true;guide()}],['追踪主线',mainGuide],['继续游历'])
}
function paper(paid){
 if(pages().step!==2)return
 const price=paid?6:0
 dialog(paid?'温借芜 · 药铺':'何饮溪 · 茶摊',paid?'「这叠没熏过药，压谱正合用。」\n现有灵石 '+P.stones:'「拿去吧。记得垫在湿页下，别来回擦。」',
 ...(P.stones>=price?[[paid?'支付 6 灵石':'收下竹纸',()=>{if(pages().step===2&&P.stones>=price){P.stones-=price;step(3)}}]]:[['去茶摊免费取纸',()=>{following=true;guide()}]]),['稍后再取'])
}
function listenPages(){
 dialog('听音谱架','轻叩三页纸，找出受潮的两页。\n一　纸边发软，颤了一下就停了。\n二　纸面挺括，余声清亮。\n三　纸角微卷，响声短促。',['听一遍',()=>{
  try{audioInit();if(SFX.ctx&&META.sfx&&!META.muted)for(let i=0;i<3;i++)noise(i===1?.36:.09,.12,'lowpass',i===1?5200:900,350,SFX.ctx.currentTime+.55*i)}catch{}
  listenPages()
 }],...['一、二','一、三','二、三'].map((v,i)=>[v,()=>{
  if(i!==1)return dialog('于弦生','「再听听第二页。干纸响得久些。」',['再试一次',listenPages],['先离开'])
  step(2);dialog('于弦生','「一页是檐水，一页是茶汽。压平之前，得先吸干。」\n回茶摊免费取纸，或找温借芜买一叠。',['收好湿谱'])
 }]),['先离开'])
}
function roomTalk(a){
 const n=pages().step
 if(a===leave){inside=false;p.x=650;p.y=607;stop();$('area').textContent='旧书院';draw();return}
 if(a===teacher){
  if(n===0)return dialog('于弦生 · 两页难干的谱','他把谱架转向窗边。「你听，纸也有自己的声音。」',['接下委托',()=>step(1)],['先看看'])
  if(n===4)return dialog('于弦生',pages().ending,['交还谱页',()=>{
   if(pages().step!==4)return
   P.stones+=50;addContact('yu_xuansheng',8);grantSupply('yuScore');record('两页难干的谱 · '+pages().ending);step(5)
   dialog('委托完成','灵石 +50　于弦生好感 +8\n于氏谱抄本 ×1 · 首次领取',['收入手札'])
  }],['稍后再交'])
  return dialog('于弦生',pages().ending||instructions[n],['告辞'])
 }
 if(a===rack&&n===1)return listenPages()
 if(a===desk&&n===3)return dialog('压谱案','竹纸吸走了水痕。于弦生指着一处错音，等你落笔。',['留下错音，朱笔批注',()=>step(4,{ending:'谱架上留着一道朱批。「后来的人总得知道从哪儿改。」'})],['另抄正谱，封存原稿',()=>step(4,{ending:'案上换成了清抄本。原稿收进匣中，封签写着「待本人同意」。'})],['再想想'])
 dialog(a.name,pages().ending||instructions[n],['离开'])
}

// Qingzhu side locations. Coordinates are in the town's 1671 x 941 world.
let place='',trail=false,visit=0
const scenes={},clinic={name:'温借芜',x:1110,y:660,i:6},pot={name:'药炉',x:355,y:660}
const sap={name:'老竹脂',x:1380,y:678},plants={name:'药草',x:340,y:682}
const lamps=[295,660,1360].map((x,i)=>({x,y:680,name:['西灯座','中灯座','东灯座'][i]}))
const tablet={x:1010,y:628,name:'偏殿烛牌'},out={x:832,y:757,name:'回镇'}
const rooms={herbs:['青竹药铺',pot,clinic,out],grove:['竹林深处',plants,sap,out],shrine:['旧山祠',...lamps,tablet,out]}
const lamp=()=>META.qzLamp||{n:0,mask:0}
const tips=['找乌长灯借铜尺','敲听三处灯座','去竹林采老竹脂','回旧山祠补东灯','点亮偏殿烛牌','挑战榆铭灯守','烛牌续火 · 已完成']
function advance(n,mask=lamp().mask){
 META.qzLamp={n,mask};following=false;trail=n<6;save(q);draw()
}
function outside(){
 ++visit;stop()
 p.x=place==='herbs'?1370:place==='grove'?696:463;p.y=584
 place='';$('area').textContent='青竹镇';draw()
}
async function travel(k){
 const ticket=++visit;stop()
 if(!scenes[k]){
  dialog('山路','正在前往'+rooms[k][0]+'…',['取消',()=>visit++])
  try{scenes[k]=await asset(k)}
  catch{if(host.isConnected&&ticket===visit)dialog('山路','场景未载入，请检查网络或离线资源。',['重试',()=>travel(k)],['留下']);return}
  if(ticket!==visit||!host.isConnected||$('modal').hidden)return
  closeBox()
 }
 place=k;stop();p.x=816;p.y=700;$('area').textContent=rooms[k][0];draw()
}
function lampGoal(){
 const {n,mask}=lamp()
 if(inside)return leave
 if(academy)return back
 if(place==='shrine')return n===1?lamps.find((a,i)=>!(mask&(1<<i)))||tablet:n===3?lamps[2]:n>=4?tablet:out
 if(place==='grove'&&n===2)return sap
 if(place)return out
 return n===2?gate:old
}
function lampJournal(){
 const {n,mask}=lamp()
 dialog('烛牌续火',tips[n]+(n===1?' · '+lamps.filter((a,i)=>mask&(1<<i)).length+'/3':'')+'\n乌长灯好感 '+contact('wu_changdeng')+'\n'+(n===6?'灯芯剪与榆铭旧灯罩已领取。':'首次胜利可得灵石 80、灯芯剪与榆铭旧灯罩。失败可重试，退出或刷新从入场前继续。'),[n===6?'重访旧山祠':'追踪灯守',()=>{following=false;trail=true;guide()}],['追踪主线',mainGuide],['返回'])
}
function mainGuide(){following=trail=false;guide()}
function localGoal(){
 if(trail)return tips[lamp().n]+(lamp().n===1?' '+lamps.filter((a,i)=>lamp().mask&(1<<i)).length+'/3':'')
 if(following)return instructions[pages().step]
 return '回镇 · 追踪主线'
}
function townGuide(){
 dialog('青竹镇 · 行路', '选一处前往，点左下角提示可继续寻路。',[ '药铺 · 温借芜',()=>travel('herbs')],['竹林深处 · 采药',()=>travel('grove')],['旧山祠 · 偏殿',()=>travel('shrine')],['回到街上'])
}
function keeper(){
 if(!lamp().n)return dialog('乌长灯 · 烛牌续火','「三盏灯只亮两盏。拿这把铜尺试试，哪座里头空了，哪座就得补。」',['借尺入祠',()=>{advance(1);travel('shrine')}],['改日再来'])
 travel('shrine')
}
function explore(a){
 if(a===out)return outside()
 if(a===clinic){
  if(pages().step===2)return paper(true)
  return dialog('温借芜','「竹林里的药草，摘叶留根。带两份来，我这炉子正空着。」',['查看药炉',()=>explore(pot)],['告辞'])
 }
 if(a===pot){
  const stock=journey().stock
  return dialog('药炉','两份灵草可换一枚回春丹。\n现有灵草 '+(stock.herb||0),...(stock.herb>=2?[['炼制一枚',()=>{if(stock.herb>=2){stock.herb-=2;grantSupply('potion');save(q);dialog('丹成','回春丹已收入行囊。',['收好'])}}]]:[]),['离开'])
 }
 if(a===plants)return dialog('留根坡',st.picked?'新芽刚冒头，留到来年吧。':'只采上端的嫩叶，地下的根便能活。',...(!st.picked?[['采灵草 ×2 · 本世一次',()=>{if(st.picked)return;grantSupply('herb',2);save(q,{picked:true});dialog('采得灵草','可以交给药铺的药炉炼丹。',['前往药铺',()=>travel('herbs')],['继续游历'])}]]:[]),['不采'])
 const {n,mask}=lamp()
 if(a===sap)return dialog('老竹脂',n===2?'竹节上结着一小块琥珀色的脂。':'树脂清亮，能封住石缝。',...(n===2?[['收取竹脂',()=>{advance(3);travel('shrine')}]]:[]),['离开'])
 if(!n)return dialog('旧山祠','石灯底座上有铜尺敲过的痕迹。',['找乌长灯',()=>{outside();target=old}],['离开'])
 const i=lamps.indexOf(a)
 if(i>=0){
  if(n===1){
   const next=mask|(1<<i)
   advance(next===7?2:1,next)
   try{audioInit();if(SFX.ctx&&META.sfx&&!META.muted)noise(i===2?.08:.32,.15,'lowpass',i===2?600:2700,300,SFX.ctx.currentTime)}catch{}
   return dialog(a.name,(i===2?'短促空响。灯脚有一道裂缝。':'余响悠长，石座完好。')+(next===7?'\n用老竹脂就能补东灯。':''),next===7?['前往竹林',()=>travel('grove')]:['继续查验',guide],['留下'])
  }
  if(i===2&&n===3)return dialog('东灯座','裂纹从灯脚一直延到烛牌下。',['压入竹脂',()=>advance(4)],['稍后再补'])
  return dialog(a.name,n>=4?'灯火照亮了偏殿。':tips[n],['离开'])
 }
 if(n===4)return dialog('偏殿烛牌','火星顺着灯槽游到掌心。点亮后还可以暂离。',['点亮烛牌',()=>{advance(5);explore(tablet)}],['稍后'])
 if(n===5)return dialog('榆铭灯守','偏殿传来铁链声。避开灯圈、双灯回扫与直线冲击。\n失败或撤退恢复入场状态，不消耗主线路径。',['进入偏殿挑战',()=>{if(lamp().n===5){exit();startWarden()}}],['先做准备'])
 dialog('偏殿烛牌',n===6?'灯芯还暖着，旧锁链已沉入香灰。':tips[n],['离开'])
}

function save(stage,extra={}){q=stage;stored=settle(stage,extra)}
function cross(){
 academy=!academy;stop();p.x=academy?782:946;p.y=597
 $('area').textContent=academy?'旧书院':'青竹镇';save(q);draw()
}
$('area').textContent=academy?'旧书院':'青竹镇'
let W,H,z,X,Y,t=0,walk=0,face=1,target,stick,keys={},battle=false,mobs=[],shots=[],cd=0,hit=0,slash=0,hp,dash=0,burst=0,dx=1,dy=0,loaded=false
function resize(){
 W=innerWidth;H=innerHeight
 let d=Math.min(devicePixelRatio,2,Math.sqrt(2200000/W/H))
 cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)
}
listen('resize',resize);resize()
$('return').onclick=exit
$('menu').disabled=true
function stop(){keys={};stick=target=null}
function closeBox(){$('modal').hidden=true;stop()}
function dialog(title,body,...choices){
 stop();$('modal').hidden=false;panel.replaceChildren()
 const heading=document.createElement('b'),copy=document.createElement('p')
 const speaker=spots().find(a=>a.i&&title.startsWith(a.name))
 if(speaker){
  const i=speaker.i,atlas=i===6||i===7?guest:i<9?actors:i<12?locals:units
  const col=i===6?1:i===7?3:i<9?i-4:i<12?i-9:i<14?i-12:i-14
  if(atlas?.naturalWidth){
   const face=document.createElement('canvas');face.width=face.height=160
   face.style.cssText='position:static;float:left;width:clamp(66px,22vw,108px);height:auto;margin:0 12px 6px 0;image-rendering:pixelated;background:#153540;border:1px solid #bd9d66;border-radius:7px'
   const side=atlas===guest?132:160;face.getContext("2d").drawImage(atlas,side*col,0,side,side,0,0,160,160)
   panel.append(face);copy.style.minHeight='clamp(50px,16vw,86px)'
  }
 }
 heading.textContent=title;copy.style.whiteSpace='pre-line';copy.textContent=body.replace(/<br>/g,'\n').replace(/<\/?small>/g,'');panel.append(heading,copy)
 for(let [label,fn] of choices){
 let btn=document.createElement('button');btn.textContent=label
 btn.onclick=()=>{closeBox();if(fn)fn()};panel.append(btn)
 }
 panel.scrollTop=0
}
const names=['青竹林','古战场','幽冥鬼域'],towns=['青竹镇','孤烟驿','百鬼市'],fields=['月下竹林','残阳关','引魂桥']
const roads=[null,{
 title:'风里的驼铃',people:['阿绫','裴老将'],task:['向阿绫打听驼铃','历练取铃舌 · 回地图','把铃舌交给裴老将','回访阿绫'],
 start:'「商队走散那晚，我爹的铃断了。风沙里只要响三声，他就知道该往哪儿走。」',
 other:'「那铜蝎听声辨人。脚下亮出长条，立刻往两侧闪。」',
 end:'裴老将将铜舌装回驼铃。「三声是归队的号。天快黑了，谁来摇？」',
 choices:['交给阿绫，等商队归来','挂上关门，为所有人指路'],outcomes:['驼铃响了三声，沙丘后传来第四声。阿绫一下跑出了驿门。','自那天起，迷路的客商管这道关叫听风关。'],gift:'流沙佩',hint:'侧移躲开冲锋'
},{
 title:'无名渡客',people:['灯绡','摆渡人'],task:['向灯绡借一盏灯','历练取灯芯 · 回地图','交还摆渡人的灯芯','回访灯绡'],
 start:'「这盏灯在桥头等了百年。昨夜鬼面衔走了它的芯，我才看见灯底刻着你的名字。」',
 other:'「紫环只伤圈上的人。进到空心处，或越过外沿，都能避开。」',
 end:'「这灯是前世的你寄给自己的。」摆渡人拨亮灯芯。「读完这封信，灯要送去哪里？」',
 choices:['放入忘川，让往事随水远去','留在桥头，照亮下一个渡客'],outcomes:['河灯转过桥洞，远处响起一声道别。','灯芯分出一点青火。此后，过桥的影子都有了归路。'],gift:'忘川灯',hint:'躲开紫环，中心安全'
}]
for(let r of [1,2]){
 let a=roads[r];a.spots=[{name:a.people[0],i:12+(r-1)*4,x:535,y:620},{name:a.people[1],i:13+(r-1)*4,x:1160,y:617},{name:fields[r],x:842,y:666}]
}
const progress=(r=region)=>st['quest'+r]||0
function progressTo(k,extra={}){save(q,{['quest'+region]:k,...extra})}
function hasFight(){
 const pending=openNodes().slice(),seen=new Set()
 while(pending.length){
  const n=pending.pop()
  if(!n||seen.has(n.id))continue
  if(n.type==='combat'||n.type==='elite')return true
  seen.add(n.id);pending.push(...(n.next||[]).map(nodeById))
 }
 return false
}
function roadTalk(a){
 const r=roads[region],k=progress()
 if(a===r.spots[2]&&k===1&&(region<RUN.ch||!hasFight()))return dialog('驿路来信','商队捎回了遗失的物件，请交给'+r.people[1]+'。',['收下',()=>progressTo(2,{ready:true})])
 if(a===r.spots[2])return dialog(fields[region],'返回地图，完成一次本章历练、精英战或首领战，再进镇交差。',['返回地图',fight],['稍后再来'])
 if(a===r.spots[0]&&!k)return dialog(a.name+' · '+r.title,r.start,['应下委托',()=>progressTo(1)],['稍后再来'])
 if(a===r.spots[1]&&k===2)return dialog(a.name,r.end,...r.choices.map((txt,j)=>[txt,()=>{progressTo(3,{['choice'+region]:j});dialog(r.title,r.outcomes[j]+'<br>收下信物 · '+r.gift,['收入手札'])}]))
 dialog(a.name,k===3?r.outcomes[st['choice'+region]]:a===r.spots[1]?r.other:r.start,[k===3?'再会':r.task[k],k===3?null:guide],['告辞'])
}
function roadJournal(){
 let r=roads[region],k=progress()
 dialog(r.title,r.task[k]+'<br>'+ (k===3?r.outcomes[st['choice'+region]]+'<br>信物 · '+r.gift:r.other)+'<br><small>'+(stored?'随本世进度自动保存':'浏览器存档不可用')+'</small>',['追踪',guide],['返回'])
}
const quests=['找何饮溪避雨','请余补页修账','找乌长灯或入林取梁','到客栈等第二场雨','请闻素笺主持补梁','回茶摊核对雨痕','请闻素笺改棚','回茶摊交差','雷雨借檐 · 已完成','决定手印去留','檐下的空碗']
function focusSpot(){
 if(trail)return lampGoal()
 if(place)return following&&pages().step===2&&place==='herbs'?clinic:out
 if(inside||following)return following?sideGoal():leave
 if(region)return roads[region].spots[[0,2,1,0][progress()]]
 return academy?({1:book,9:book,3:inn,4:hall,6:hall}[q]||back):[1,3,4,6,9].includes(q)?bridge:q===2?old:tea
}
function guide(){if(!battle&&loaded){stop();target=focusSpot()}}
$('goal').onclick=guide
function bag(){
 return q===8?'灵石 '+st.stones+'　暖茶 ×2　何饮溪好感 +6'+(st.item?'　'+st.item:''):st.route?st.route+' +1　何饮溪好感 +1'+(q===4?'　旧竹梁':st.route==='执'?'　观察纸':''):'尚未领取物品'
}
function journal(){
 if(region)return roadJournal()
 if(place)return dialog(rooms[place][0],localGoal(),['支线 · 烛牌续火',lampJournal],['支线 · 两页难干的谱',pagesJournal],['回镇',outside],['继续游历'])
 dialog('雷雨借檐　·　'+(st.route||'初遇'),quests[q]+'<br>'+ (st.memory||'点下方任务追踪，或点名字走近交谈。按住拖动可用摇杆。WASD 移动，E 互动，空格踏风。')+'<br><br>行囊　'+bag()+'<br>何饮溪好感　'+contact('he_yinxi')+'<br><small>'+(stored?'随本世进度自动保存':'浏览器无法保存，请勿关闭页面')+'</small>',[q===8?'回访何饮溪':'追踪下一步',mainGuide],['支线 · 烛牌续火',lampJournal],...(!academy?[['药铺 · 竹林 · 旧山祠',townGuide]]:[]),['支线 · 两页难干的谱',pagesJournal],['继续游历'])
}
$('menu').onclick=journal
function choose(){
 dialog('何饮溪　·　雷雨借檐','雷符灭了。水滴落在空凳上，账页也开始洇墨。檐外的散修抱着行囊，迟迟没有进来。',['仁　让座护账 · 送湿账册去修补',()=>save(1,{route:'仁'})],['契　合力修檐 · 须还书院一段竹梁',()=>save(2,{route:'契'})],['执　勘记漏点 · 等第二场雨再复核',()=>save(3,{route:'执'})],['再想一想'])
}
function finish(){
 if(q!==7)return
 save(8,{stones:st.route==='执'?100:60,item:st.sealed?'手印拓片':st.route==='契'?'泉脉双陶杯':''})
 dialog('雷雨借檐　·　'+st.route,st.memory+'<br>「下次再来，给你留靠里的位子。」<br><br>'+bag(),['收入手札'])
}
function interact(a,mainOnly=false){
 if(region)return roadTalk(a)
 if(place)return explore(a)
 if(inside)return roomTalk(a)
 if(a===old&&trail)return keeper()
 if(a===door)return openRoom()
 if(a===wen)return pages().step===2?paper(true):dialog('温借芜','「两份灵草，能炼一枚回春丹。」',['进药铺',()=>travel('herbs')],['告辞'])
 if(a===tea&&pages().step===2&&following)return paper(false)
 if(a===tea&&pages().step===2&&!mainOnly)return dialog('何饮溪','「是来拿纸的，还是来避雨的？」',['取吸水竹纸',()=>paper(false)],['雷雨借檐',()=>interact(tea,true)],['离开'])
 if(a===bridge||a===back)return cross()
 if(a===tea){
 if(!q)return dialog('何饮溪　·　檐下','「不喝也可以。空碗也是位置。」<br>她没有替你倒茶，只把铁壶往炭火上挪了挪。',['把空碗挪开一点',()=>{save(10);choose()}],['先去转转'])
 if(q===10)return choose()
 if(q===5)return dialog('第二场雨','两道水线恰好落在炭痕上，第三道却偏了半掌。何饮溪把一张干纸垫到你的手肘下。',['标出偏移，去书祠',()=>save(6)])
 if(q===7)return dialog('何饮溪',st.memory,['交还物件，喝一杯茶',finish],['稍后再来'])
 return dialog('何饮溪',q===8?'「坐吧。今天这张凳子是干的。」<br>'+st.memory:'「别淋坏了。'+quests[q]+'，再回来喝茶。」',['告辞'])
 }
 if(a===book){
 if(q===1)return dialog('余补页　·　修书铺','「湿页要一张张揭。咦，这枚手印，是有人替你托住了账底吧？」',['摊开账册',()=>{save(9);interact(book)}])
 if(q===9)return dialog('余补页','「纸能补，印子洗不掉。要让后来人也看见吗？」',['公开陈列 · 手印留在账上',()=>save(7,{sealed:false,memory:'账页摊在书院窗前。人人都看得见，那晚有人托住了湿透的账册。'})],['封存 · 回茶摊领取拓片',()=>save(7,{sealed:true,memory:'余补页用素纸封住了手印，只拓了一张，托何饮溪转交给你。'})])
 return dialog('余补页',st.route==='仁'&&q>=7?st.memory:'「纸起了皱别急着压，得先等它自己把水吐干净。」',['告辞'])
 }
 if(a===inn)return dialog('客栈掌柜',q===3?'「楼上有间空房。等瓦响了，我来敲门。」':'「从门前的桥过去就是茶摊。茶凉了，喊一声便能续。」',q===3?['歇到第二场雨',()=>save(5)]:['多谢'])
 if(a===hall){
 if(q===4)return dialog('闻素笺　·　还梁','竹梁架好了。和雨者把铁锤放在你面前，掌心还沾着湿泥。',['请和雨者落钉',()=>save(7,{memory:'和雨者把最后一根钉敲歪了半分。何饮溪说，循着那点歪就能认出自家修的梁。'})],['交给书祠收尾',()=>save(7,{memory:'书祠按旧例嵌好平头钉。新旧两段竹梁，再看不出接缝。'})])
 if(q===6)return dialog('闻素笺　·　书祠','「差了半掌。把凳子往里收，或让雨棚往外多走半掌，你看呢？」',['把座位挪进来',()=>save(7,{memory:'长凳挪进半掌。雨还落在原处，人却坐得更近了。'})],['把棚沿加宽半掌',()=>save(7,{memory:'新棚宽了半掌。最后一滴雨绕过凳角，落在石板上。'})])
 return dialog('闻素笺',st.memory||'「书祠记的不全是大事。哪户借了哪根梁，也要有人记得。」',['告辞'])
 }
 if(a===old)return dialog('乌长灯',q===2?'「帮我把旧灯架卸下来，横梁就归你。也可以去竹林取材。」':'「亮不亮容易哄人，能不能续才算数。」',...(q===2?[['帮工取梁',()=>save(4)]]:[]),['烛牌续火 · 旧山祠',keeper],['往竹林去',fight],['告辞'])
 dialog('竹林 · 伏妖','返回地图，完成本章历练或精英战即可取梁。也可向乌长灯帮工。',['进入竹林深处',()=>travel('grove')],['回地图',fight],['稍后再去'])
}
function near(){return spots().filter(a=>dist(p,a)<136).sort((a,b)=>dist(p,a)-dist(p,b))[0]}
function act(){if(battle){if(dash<=0){dash=1.6;burst=.16}}else if(near())interact(near())}
$('act').onclick=act
listen('keydown',e=>{
 if(['ControlLeft','ControlRight','MetaLeft','MetaRight'].includes(e.code)||e.ctrlKey||e.metaKey)return
 e.stopImmediatePropagation()
 if(!loaded||e.repeat)return
 if(e.code==='Escape')return $('modal').hidden?journal():closeBox()
 if(!$('modal').hidden)return
 if(['Space','KeyE'].includes(e.code)){e.preventDefault();act();return}
 keys[e.code]=1;target=null
})
listen('keyup',e=>{delete keys[e.code]})
listen('blur',e=>{if(e.target===window)stop()})
function view(){
 z=battle?Math.min(W/460,H/466,2.2):Math.max(W/1671,H/941,Math.min(.69,W/590))
 X=battle?W/2:clamp(W/2-p.x*z,W-1671*z,0)
 Y=battle?H*(region===1?.741:.695):clamp(H*.61-p.y*z,H-941*z,0)
}
let shown=[];const spots=()=>place?rooms[place].slice(1):region?roads[region].spots:inside?[teacher,rack,desk,leave]:academy?[book,door,hall,inn,back]:[tea,old,bridge,gate,wen]
function label(a){
 const real=X+a.x*z,x=clamp(real,60,W-60)
 const rise=a.i?154:place&&a!==out?116:42
 return [x,Y+(a.y-rise)*z-(real!==x&&a!==out&&place?43:0)]
}
cv.onpointerdown=e=>{
 if(!loaded||stick)return
 target=null;cv.setPointerCapture(e.pointerId)
 stick={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0}
}
cv.onpointermove=e=>{if(stick?.id===e.pointerId){stick.u=e.clientX-stick.x;stick.v=e.clientY-stick.y}}
cv.onpointercancel=()=>stick=null
cv.onpointerup=e=>{
 if(stick?.id!==e.pointerId)return
 let {u,v}=stick;stick=null;if(Math.hypot(u,v)>7)return
 let x=(e.clientX-X)/z,y=(e.clientY-Y)/z
 let a=shown.find(o=>{let [l,m]=label(o);return Math.abs(l-e.clientX)<54&&Math.abs(m-e.clientY)<23})||shown.find(o=>{return dist(o,{x,y:y+55})<80})
 target=a||{x:clamp(x,300,1460),y:place?clamp(y,633,766):inside?clamp(y,631,742):region?clamp(y,610,690):clamp(y,548,596)}
}
function update(dt){
 let u=+(!!(keys.KeyD||keys.ArrowRight))-(!!(keys.KeyA||keys.ArrowLeft)),v=+(!!(keys.KeyS||keys.ArrowDown))-(!!(keys.KeyW||keys.ArrowUp))
 if(stick&&Math.hypot(stick.u,stick.v)>6){u=stick.u;v=stick.v}
 if(target){
 if(dist(target,p)<(target.name?108:10)){let a=target;target=null;if(a.name){interact(a);return}}
 else{
 let a=target
 if(!place&&!battle&&!region&&!academy&&p.y>606&&a.y<608)a={x:895,y:585}
 else if(a===bridge&&p.y<=607&&(p.x<863||p.x>1000))a={x:920,y:592}
 u=a.x-p.x;v=a.y-p.y
 }}
 let len=Math.hypot(u,v)
 if(len&&burst<=0){dx=u/len;dy=v/len;if(Math.abs(dx)>.05)face=Math.sign(dx)}
 walk=len||burst>0?walk+dt:0
 if(walk){let step=dt*(burst>0?765:battle?194:262);p.x+=dx*step;p.y+=dy*step}
 if(!battle){
 p.x=clamp(p.x,300,1460)
 if(place){p.y=clamp(p.y,633,766);return}
 if(inside){p.y=clamp(p.y,623,746);return}
 if(region){p.y=clamp(p.y,610,690);return}
 if(academy){p.x=clamp(p.x,250,1510);p.y=clamp(p.y,553,Math.abs(p.x-838)<95?720:637);return}
 if(p.y>606&&p.x>786&&p.x<1240){
 p.y=Math.min(729,p.y)
 let mid=890+(p.y-606)*2
 p.x=clamp(p.x,mid-99,mid+99)
 }else p.y=clamp(p.y,p.x>593&&p.x<789?450:546,606)
 return
 }
}
function ellipse(x,y,r,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fill()}
function sprite(a){
 const i=a===p?0:a.i
 let running=a===p&&walk>0
 let tile=a===p?(running?run:hero):i<9?actors:i<12?locals:units
 let col=a===p?job%5:i<9?i-4:i<12?i-9:i<14?i-12:i-14
 let size=a===p?132:160,row=running?Math.floor(walk*9)%2:0,h=(a===p?140:130)+2*Math.sin(t*3+a.x*.01)
 if(i===6||i===7){tile=guest;size=132;col=i===6?1:3}
 g.save();g.translate(a.x,a.y)
 ellipse(0,0,h*.38,h*.076,'#0008')
 if(a===p)g.scale(face,1)
 function person(){g.drawImage(tile,col*size,row*size,size,size,-h/2,-h,h,h)}
 if(region!==1){g.save();g.globalAlpha=.13;g.scale(1,-.23);person();g.restore()}
 person();g.restore()
}
const goal=$('goal'),btn=$('act')
function ui(el,s){if(el.textContent!==s)el.textContent=s}
function draw(){
 view()
 g.imageSmoothingEnabled=true
 g.drawImage(place?scenes[place]:region?street:academy?inside?room:school:village,X,Y,1671*z,941*z)
 g.save();g.translate(X,Y);g.scale(z,z)
 if(!battle){
 if(!place&&!region&&!academy)for(let x of [1123,1423]){ellipse(x,344,58,62,'#ffb03510');ellipse(x,344,38,42,'#ffc44227')}
 for(let i=0;i<48;i++){
 let x=835+Math.sin(i*279)*710+Math.sin(t+i)*23,y=521+Math.sin(i*47)*283+Math.cos(t+i)*15
 g.globalAlpha=.48+.45*Math.sin(t*2+i)
 ellipse(x,y,5,5,'#ffee6150');ellipse(x,y,2,2,'#fff599')
 }
 g.globalAlpha=1
 }
 g.imageSmoothingEnabled=false
 ;(battle?[...mobs,p]:place?(place==='herbs'?[clinic,p]:[p]):region?[...spots().slice(0,2),p]:inside?[teacher,p]:academy?[book,hall,inn,p]:[old,tea,wen,p]).sort((a,b)=>a.y-b.y).forEach(sprite)
 g.restore()
 if(region){
 g.fillStyle=region===1?'#ffdd94a1':'#8efff0bd'
 for(let j=0;j<40;j++){
 let x=(j*139+t*(region===1?130:13))%W,y=(j*71+H-(t*(region===1?8:38))%H)%H
 g.fillRect(x,y,region===1?5:2,2)
 }
 }else if(!place&&!battle&&!inside&&q!==8){
 g.strokeStyle='#b0ddff55';g.lineWidth=1;g.beginPath()
 for(let i=0;i<68;i++){let y=(i*149+t*470)%(H+25),x=(i*237+W-y*.21)%W;g.moveTo(x,y);g.lineTo(x-3,y+14)}g.stroke()
 }
 shown=[];let focus=focusSpot()
 if(!battle)for(let a of spots()){
 let [x,y]=label(a),real=X+a.x*z
 if(real!==x&&a!==focus&&a!==gate&&a!==leave&&a!==out&&!(place&&(a===pot||a===clinic||a===plants||a===sap)))continue
 if(real!==x&&a===gate&&focus===old&&X+old.x*z<60)continue
 if(a===bridge&&a!==focus&&H<510)continue
 shown.push(a);let s=(real<x?'‹ ':'')+(a===focus&&(region?progress()!==3:trail||following||q!==8)?'◆ ':'')+a.name+(real>x?' ›':'')
 g.font='bold 14px serif';g.textAlign='center'
 let w=g.measureText(s).width+18
 g.fillStyle='#061827ed';g.beginPath();g.roundRect(x-w/2,y-15,w,30,5);g.fill();g.strokeStyle=a===focus?'#ffdb85':'#ccbb8755';g.stroke();g.fillStyle=a===focus?'#ffdb85':'#f9edcf';g.fillText(s,x,y+5)
 }
 if(stick){
 let {x,y,u,v}=stick,r=Math.max(1,Math.hypot(u,v)/36)
 ellipse(x,y,48,48,'#07232975');g.strokeStyle='#ffdf98';g.stroke();ellipse(x+u/r,y+v/r,18,18,'#ffdf98cd')
 }
 ui($('sub'),(stored?'':'未保存 · ')+CLASSES[P.cls].name+' / '+(place?'探访':region===1?'风沙':region===2?'幽灯':inside?'琴室':'雨夜'))
 ui(goal,trail||place?'◆ '+localGoal()+' ›':following?'◆ '+instructions[pages().step]+' ›':inside?'回到书院 · 追踪主线 ›':region?'◆ '+roads[region].task[progress()]+' ›':(q===8?quests[q]:'◆ '+quests[q]+'　›'))
 btn.hidden=!near();ui(btn,near()?.name||'')
}
let last=0
function frame(now){
 if(!host.isConnected)return
 let dt=Math.min(.04,(now-last)/1000);last=now
 if($('modal').hidden){t+=dt;update(dt);draw()}
 requestAnimationFrame(frame)
}

let guest,hero,run,actors,locals,units,street,village,school
const suffix=job<5?'A':'B'
async function asset(name){const im=new Image();im.src='assets/hd/'+name+'.webp';await im.decode();return im}
async function prepare(){
 [hero,run]=await Promise.all(['hero','run'].map(n=>asset(n+suffix)))
 if(region)[street,units]=await Promise.all([asset(region===1?'outpost':'market'),asset('units')])
 else [village,school,actors,locals,guest]=await Promise.all(['town','academy','actors','locals','heroB'].map(asset))
 if(!host.isConnected)return
 p.x=region?(W<600?666:760):academy?780:925;p.y=region?642:598
 $('area').textContent=academy?'旧书院':towns[region]
 $('menu').disabled=false;loaded=true;requestAnimationFrame(frame)
}
prepare().catch(()=>{goal.textContent='场景未加载，请检查资源后重试。'})
}
})()





;(()=>{
 const scenes=['bamboo','desert','underworld']
 const profArt={alchemist:'potion',smith:'gear',enchanter:'ward',doctor:'herb',miner:'ore',farmer:'seed'}
 function portrait(cls){
  const j=Math.max(0,ULT_ART_IDS.indexOf(cls))
  const el=document.createElement('span')
  el.className='hd-portrait'
  el.setAttribute('aria-hidden','true')
  el.style.backgroundImage='url("assets/hd/hero'+(j<5?'A':'B')+'.webp")'
  el.style.backgroundPosition=(j%5*25)+'% 0'
  return el
 }
 const title=showTitle
 showTitle=function(...args){
  const result=title(...args),p=overlay.querySelector('.title-panel')
  if(!p)return result
  p.classList.add('hd-home')
  p.querySelector('.eyebrow').textContent='山 海 行 旅 · 青竹镇'
  const action=p.querySelector('[data-act=continue],[data-act=setup]')
  if(action)action.classList.add('hd-primary')
  const story=p.querySelector('.story')
  story.after(portrait(META.lastCls||'jian'))
  const help=p.querySelector('.help')
  if(help)help.innerHTML='<span class="hd-keys">WASD 移动 · F 迎战 · P 暂停</span><span class="hd-touch">拖动移动 · 点鸣钟提前迎战</span> · 自动攻击<br>地图与常规战斗自动保存 · 支线挑战从入场前继续'
  return result
 }
 let page=0
 const setup=showSetup
 showSetup=function(...args){
  if(!overlay.querySelector('.hd-pick'))page=0
  const r=setup(...args),p=overlay.querySelector('.panel')
  if(!p||!p.querySelector('[data-act=scls]'))return r
  p.classList.add('hd-pick')
  const groups=[],nav=document.createElement('nav'),hero=document.createElement('header')
  hero.className='hd-banner'
  const chosen=act=>p.querySelector('[data-act="'+act+'"][aria-pressed=true]')
  const cls=chosen('scls'),prof=chosen('sprof'),sect=chosen('ssect')
  hero.append(portrait(setupSel.cls))
  const label=document.createElement('div')
  label.innerHTML='<small>出 山　 /　'+sect.querySelector('b').textContent+' · '+prof.querySelector('b').textContent+'</small><strong>'+cls.querySelector('b').textContent+'</strong><span>'+cls.querySelector('em').textContent+'</span>'
  hero.append(label)
  p.querySelector('h2').replaceWith(hero,nav)
  const headings=[...p.querySelectorAll('h3')]
  for(let i=0;i<4;i++){
   const g=document.createElement('section'),b=document.createElement('button')
   g.className='hd-step';g.hidden=page!==i
   headings[i].before(g)
   while(g.nextElementSibling&&(i===3||g.nextElementSibling!==headings[i+1])&&!g.nextElementSibling.matches('.actions'))g.append(g.nextElementSibling)
   groups.push(g)
   b.textContent=['主修','副业','宗门','难度'][i]
   b.setAttribute('aria-pressed',String(page===i))
   b.onclick=()=>{
    page=i;groups.forEach((e,j)=>{e.hidden=i!==j;nav.children[j].setAttribute('aria-pressed',String(i===j))})
    overlay.scrollTop=0
   }
   nav.append(b)
  }
  for(const b of groups[0].querySelectorAll('.pickc'))b.prepend(portrait(b.dataset.k))
  for(const b of groups[1].querySelectorAll('.pickc')){
   const im=new Image();im.src='assets/icon-supply-'+profArt[b.dataset.k]+'.webp';im.alt='';im.onerror=()=>im.remove();b.prepend(im)
  }
  for(const [i,sel] of [cls,prof,sect].entries()){
   const info=document.createElement('div')
   info.className='hd-info';info.setAttribute('aria-live','polite')
   info.textContent=sel.querySelector('b').textContent+' · '+sel.lastElementChild.textContent
   groups[i].querySelector('.picks').after(info)
   for(const b of groups[i].querySelectorAll('.pickc')){
    b.title=b.lastElementChild.textContent
    b.setAttribute('aria-label',b.querySelector('b').textContent+' · '+b.title)
   }
  }
  const footer=p.querySelector('.actions')
  const back=footer.querySelector('[data-act=title]')
  footer.prepend(back)
  const summary=document.createElement('span')
  summary.textContent=(setupSel.easy?'从容':'标准')+' · '+(setupSel.jie?setupSel.jie+' 劫':'无劫')
  back.after(summary)
  p.querySelector('[data-act=begin]').classList.add('hd-primary')
  const focus=groups[page].querySelector('[aria-pressed=true]')||nav.children[page]
  focus.focus({preventScroll:true})
  return r
 }
 const route=showMap
 showMap=function(...args){
  const r=route(...args),p=overlay.querySelector('.world-panel')
  if(!p)return r
  p.classList.add('hd-route')
  p.style.setProperty('--realm','url("assets/hd/'+scenes[mapView]+'.webp")')
  p.querySelectorAll('.region-tab').forEach((b,i)=>b.style.setProperty('--land','url("assets/hd/'+scenes[i]+'.webp")'))
  const top=p.querySelector('.world-top')
  top.querySelector('.eyebrow').replaceWith(portrait(P.cls))
  const aside=p.querySelector('.map-aside'),story=p.querySelector('.journey-banner')
  if(story&&aside){
   aside.prepend(story)
   const link=document.createElement('button')
   link.className='hd-story-link'
   link.textContent='主线 · '+story.querySelector('h3').textContent+'　›'
   link.onclick=()=>{story.scrollIntoView({block:'start'});story.querySelector('button')?.focus({preventScroll:true})}
   top.after(link)
  }
  const view=p.querySelector('.map-viewport')
  if(view){
   const svg=view.querySelector('svg.worldsvg')
   if(svg){
    svg.setAttribute('viewBox','0 24 '+svg.viewBox.baseVal.width+' 430')
    for(const place of svg.querySelectorAll('.place')){
     const [name,type]=place.querySelectorAll(':scope > text')
     if(!name||!type)continue
     name.textContent=name.textContent.replace(/[·・](左|中|右)路$/,'·$1')
     if(!place.matches('.open,.here,.done'))type.style.display='none'
    }
   }
   const list=p.querySelector('.mobile-route-list')
   if(list)view.before(list)
   const node=view.querySelector('[data-act=node][data-k="'+openNodes()[0]?.id+'"]')
   if(node)requestAnimationFrame(()=>{if(view.isConnected)view.scrollLeft+=node.getBoundingClientRect().left-view.getBoundingClientRect().left-view.clientWidth*.33})
  }
  return r
 }
})()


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

// Reuse original controls so the story flags, inventory and reward logic stay in their own modules.
;(()=>{
 const landscapes=['bamboo','desert','underworld'],settlements=['town','outpost','market']
 const speakers=[['yun','yan',null],['tang',null,'li'],['deng','su',null]]
 const chapters=[['academy','bamboo','town'],['outpost','desert','market'],['market','underworld','underworld']]
 const memories=['academy','market','bamboo','town','underworld','market','academy']
 function make(tag,cls,text){
  const el=document.createElement(tag);el.className=cls
  if(text)el.textContent=text
  return el
 }
 function design(p,kind){
  p.classList.add('hd-sheet','hs-page','hs-'+kind)
 }
 function banner(p,art,caption,face){
  const h=p.querySelector('h2')
  if(!h)return
  const header=make('header','hs-land'),copy=make('div','hs-heading')
  header.style.setProperty('--scene','url("assets/hd/'+art+'.webp")')
  const kicker=p.querySelector('.journey-kicker')||make('small','journey-kicker',caption)
  p.prepend(header);copy.append(kicker,h);header.append(copy)
  if(face){
   const img=p.querySelector('img.npc-portrait')||new Image()
   if(!img.getAttribute('src')){img.src=npcPortraits[face];img.alt=TRAVELERS[face].name;img.onerror=()=>img.hidden=true}
   img.className='npc-portrait hs-face';header.append(img)
  }
  return header
 }
 function tabs(parent,groups,names){
  const nav=make('nav','hd-tabs')
  const set=i=>groups.forEach((group,j)=>{
   group.hidden=i!==j;nav.children[j].setAttribute('aria-pressed',String(i===j))
  })
  names.forEach((n,i)=>{const b=make('button','',n);b.onclick=()=>set(i);nav.append(b)})
  nav.style.gridTemplateColumns='repeat('+names.length+',1fr)'
  groups[0].before(nav);set(0)
 }
 const show=showOverlay
 showOverlay=function(...args){
  const ret=show(...args),p=overlay.querySelector('.panel')
  if(!p)return ret
  if(state==='story'&&storyPending&&p.querySelector('[data-act=j-choice]')){
   const {ch,beat}=storyPending
   design(p,'story')
   const hero=speakers[ch]?.[beat]
   const header=banner(p,chapters[ch]?.[beat]||landscapes[ch]||'town','',hero)
   header.querySelector('.journey-kicker').textContent='第 '+(ch+1)+' 章 · '+route().name+'　'+(beat+1)+' / 3'
  }else if(state==='local-story'&&p.querySelector('[data-act=j-local]')){
   design(p,'story')
   const tale=LOCAL_TALES[route().kind]
   const face=Object.keys(TRAVELERS).find(k=>tale[1].includes(TRAVELERS[k].name))
   banner(p,landscapes[RUN.ch],'地方见闻',face)
  }else if(state==='dream'&&p.querySelector('.journey-kicker')){
   design(p,'dream')
   const n=Number(p.querySelector('.journey-kicker').textContent.match(/(\d+)\//)?.[1])
   banner(p,memories[n-1]||'academy','记忆碎片')
  }else if(state==='arc'&&p.querySelector('[data-act=j-npc]')){
   const who=p.querySelector('[data-act=j-npc]').dataset.k
   design(p,'arc');banner(p,settlements[TRAVELERS[who]?.ch]||'town','往事',who)
  }else if(state==='ending-choice'&&p.querySelector('[data-act=j-ending]')){
   design(p,'ending');banner(p,'underworld','第三章 · 最后的抉择')
  }else if((state==='encounter-choice'||state==='mev')&&MEV?.event&&p.querySelector('.event-art')){
   const e=MEV.event,paths=p.querySelector('.encounter-paths')
   design(p,'event')
   const art=p.querySelector('.event-art'),kicker=p.querySelector('.journey-kicker,.eyebrow')
   const h=make('h2','',e.title)
   art.replaceWith(h);kicker?.remove()
   const locale=['trade','riddle','choice','sequence'].includes(e.mode)?settlements[e.ch]:landscapes[e.ch]
   banner(p,locale,REGIONS[e.ch].name+' · '+(paths?'奇遇抉择':modeNames[e.mode]))
   if(paths){
    const resources=['herb','gear','ash']
    const icons={safe:'supply_potion',fight:'node_elite',leave:'supply_'+resources[e.ch]}
    for(const b of paths.querySelectorAll('button')){
     const k=b.dataset.k,desc=b.querySelector('small'),title=make('b','',b.firstChild.textContent)
     const copy=make('span','hs-copy')
     copy.append(title,desc);b.replaceChildren(copy)
     b.insertAdjacentHTML('afterbegin',iconMarkup(icons[k],title.textContent[0],'g'))
     if(k==='safe'&&b.disabled)title.textContent+=' · 灵石不足'
    }
    p.querySelector('header .hs-heading').append(make('span','hs-money','灵石 '+P.stones))
   }
  }
  return ret
 }
 const people=showPeople
 showPeople=function(...args){
  const r=people(...args),p=overlay.querySelector('.panel')
  if(!p?.querySelector('.journey-grid'))return r
  design(p,'people')
  const head=banner(p,settlements[RUN.ch],'山海行旅')
  head.append(p.querySelector('[data-act=map]'))
  for(const a of p.querySelectorAll('.journey-card')){
   const k=a.querySelector('[data-act=j-npc]').dataset.k
   a.querySelector('.journey-avatar').textContent=TRAVELERS[k].name
   const bar=make('meter','hs-meter');bar.min=0;bar.max=100;bar.value=contact(k);bar.setAttribute('aria-label','好感')
   a.querySelector('p').after(bar)
  }
  return r
 }
 const npc=showPerson
 showPerson=function(k){
  const ret=npc(k),p=overlay.querySelector('.portrait-dialog')
  if(!p||!TRAVELERS[k]||state!=='person')return ret
  design(p,'person')
  const head=banner(p,settlements[TRAVELERS[k].ch],'',k)
  const back=p.querySelector('[data-act=j-people]')
  back.textContent='返回故人列表';p.append(back)
  const sections=[...p.querySelectorAll('.journey-banner')]
  if(sections.length===2)tabs(p,sections,['委托','往事'])
  const title=head.querySelector('.hs-heading')
  title.append(make('span','hs-money',contact(k)>=30?'知交':contact(k)>=20?'熟识':'初识'))
  return ret
 }
 const book=showStoryBook
 showStoryBook=function(...args){
  const ret=book(...args),p=overlay.querySelector('.panel')
  if(!p?.querySelector('.karma-sec'))return ret
  design(p,'book')
  const h=banner(p,'academy','失落的守门人')
  h.append(p.querySelector('[data-act=map]'))
  const sections=[...p.querySelectorAll('.karma-sec')]
  const pages=[0,1,2].map(()=>make('div','hs-leaf'))
  for(const node of [...p.children])if(node!==h&&!node.matches('.karma-sec'))pages[0].append(node)
  sections.forEach((el,i)=>pages[i===2?2:1].append(el))
  p.append(...pages);tabs(p,pages,['行旅记录','因果簿','记忆碎片'])
  return ret
 }
 const reward=showReward
 showReward=function(...args){
  const ret=reward(...args),p=overlay.querySelector('.panel')
  if(!p||!RW||state!=='reward'||!p.querySelector('h2'))return ret
  design(p,'reward')
  const h=banner(p,landscapes[RUN.ch]||'bamboo',REGIONS[RUN.ch].name+' · '+(RW.fail?'守阵失利':'本关完成'))
  if(RW.fail)return ret
  const notice=p.querySelector('.completion-note')
  const sub=p.querySelector('.sub')
  if(sub)h.querySelector('.hs-heading').append(sub)
  const pick=[...p.querySelectorAll('.help')].find(x=>x.textContent.trim()==='三选一')
  if(notice){notice.textContent='任选一项奖励，进入下一节点';notice.classList.add('help');pick?.replaceWith(notice)}
  for(const b of p.querySelectorAll('[data-act=rwpick]')){
   const o=RW.opts[+b.dataset.k],g=b.querySelector('.glyph')
   if(!o||!g)continue
   if(!o.item)g.innerHTML=iconMarkup(o.stones?'supply_pearl':'supply_insight',o.stones?'石':'悟','g')
   b.style.setProperty('--hue',o.item?['#b3c8cb','#78e8bc','#8cd9ff','#dfbaff','#ffdb82'][o.item.rar]:o.stones?'#ebc77c':'#b8a5ef')
  }
  return ret
 }
})()

// Sword spirit is transient. A fresh battle (including a restarted checkpoint) starts empty.
const swordSpirit=(()=>{
 const C={"max":100,"gain":{"critBonus":2,"dashThroughCap":15,"dashThroughEnemy":5,"eliteKill":15,"flowFengProc":20,"flowMixProc":15,"kill":3,"matchWeaponMul":1.25,"skillHit":2,"skillHitCapPerSkillPerSec":6,"weaponHit":1,"weaponHitCapPerSwing":3},"loss":{"decayDelaySec":4,"decayPerSec":6,"onHurt":10},"spend":{"dashCost":30,"dashDmgMul":1.8,"ultDmgPer10":0.08},"passives":{"jian_armor":{"hurtLossMin":2,"hurtLossReducePerRank":2},"jian_blade":{"jianyiMaxPerRank":4},"jian_focus":{"decayDelayPerRank":0.6},"jian_heart":{"burstDmgPerRank":0.06},"jian_move":{"dashCostMin":15,"dashCostReducePerRank":3},"jian_shen":{"arrayRadiusPerRank":0.05}},"burst":{"targets":5,"radius":420,"baseMul":1.5}},G=C.gain,L=C.loss,S=C.spend,B=C.burst,F=C.passives
 const pools=new WeakMap()
 let source='',busy=false
 const rank=k=>P.sk['jian_'+k]||0
 const max=()=>C.max+rank('blade')*F.jian_blade.jianyiMaxPerRank
 const cost=()=>Math.max(F.jian_move.dashCostMin,S.dashCost-rank('move')*F.jian_move.dashCostReducePerRank)
 function pool(){
  if(!STAGE||STAGE.done||P?.cls!=='jian')return null
  if(!pools.has(STAGE))pools.set(STAGE,{value:0,last:0,buckets:{},swing:0})
  return pools.get(STAGE)
 }
 function gain(v){
  if(busy||state!=='play'||v<=0)return
  const q=pool();if(!q)return
  q.value=Math.min(max(),q.value+v*(isMatch()?G.matchWeaponMul:1))
  q.last=STAGE.t
 }
 function withSource(k,fn){
  const prev=source;source=k
  try{return fn()}finally{source=prev}
 }
 function onHit(critical){
  if(!source||busy||P.cls!=='jian')return
  const q=pool();if(!q)return
  if(source==='weapon'){
   if(q.swing>=G.weaponHitCapPerSwing)return
   q.swing++;gain(G.weaponHit+(critical?G.critBonus:0));return
  }
  const second=Math.floor(STAGE.t)
  let slot=q.buckets[source]
  if(!slot||slot.second!==second)slot=q.buckets[source]={second,used:0}
  const add=Math.min(G.skillHitCapPerSkillPerSec-slot.used,G.skillHit+(critical?G.critBonus:0))
  slot.used+=add;gain(add)
 }
 const weapon=updWeapon
 updWeapon=function(dt){
  if(P.cls!=='jian')return weapon(dt)
  const q=pool();if(q)q.swing=0
  return withSource('weapon',()=>weapon(dt))
 }
 for(const k of V7_POOLS.jian){
  const skill=SK[k],base=skill.upd
  if(base)skill.upd=function(...args){return withSource(k,()=>base.apply(this,args))}
 }
 const died=kill
 kill=function(e,...args){
  const was=e.dead,r=died(e,...args)
  if(!was&&e.dead&&P.cls==='jian')gain(e.elite||e.boss?G.eliteKill:G.kill)
  return r
 }
 const damage=hurt
 hurt=function(...args){
  const q=pool(),before=P?.hp,r=damage(...args)
  if(q&&P?.hp<before)q.value=Math.max(0,q.value-Math.max(F.jian_armor.hurtLossMin,L.onHurt-rank('armor')*F.jian_armor.hurtLossReducePerRank))
  return r
 }
 const spec=procSpec,mix=procMix
 procSpec=function(){if(FLOW.spec==='feng')gain(G.flowFengProc);return withSource('',spec)}
 procMix=function(){gain(G.flowMixProc);return withSource('',mix)}
 function dash(n){
  const q=pool();if(!q||!n)return 1
  const empowered=q.value>=cost()
  if(empowered){q.value-=cost();flowFloat('剑意穿行')}
  gain(Math.min(G.dashThroughCap,n*G.dashThroughEnemy))
  return empowered?S.dashDmgMul:1
 }
 function ultimate(){
  const q=pool();if(!q||q.value<10)return 1
  const steps=Math.floor(q.value/10)
  q.value=0
  flowFloat('剑意入阵 +'+Math.round(steps*S.ultDmgPer10*100)+'%')
  return 1+steps*S.ultDmgPer10
 }
 function tick(dt){
  const q=pool();if(!q||state!=='play')return
  if(STAGE.t-q.last>L.decayDelaySec+rank('focus')*F.jian_focus.decayDelayPerRank)
   q.value=Math.max(0,q.value-dt*L.decayPerSec)
  if(q.value<max())return
  const radius=B.radius*(1+rank('shen')*F.jian_shen.arrayRadiusPerRank)
  const targets=enemies.filter(e=>!e.dead&&d2(P,e)<=radius*radius).sort((a,b)=>d2(a,P)-d2(b,P)).slice(0,B.targets)
  if(!targets.length)return
  q.value=0;busy=true
  try{
   const amount=procBase()*B.baseMul*(1+rank('heart')*F.jian_heart.burstDmgPerRank)
   for(const e of targets){
    if(e.dead)continue
    hit(e,amount,P.x,P.y,60,'w')
    fx.push({k:'thrust',x:P.x,y:P.y,len:Math.hypot(e.x-P.x,e.y-P.y),a:Math.atan2(e.y-P.y,e.x-P.x),t:0,dur:.23})
   }
   flowFloat('剑意迸发')
  }finally{busy=false}
 }
 const gauge=document.createElement('div')
 gauge.id='jian-spirit'
 gauge.style.cssText='display:flex;gap:7px;align-items:center;color:#e8fff5;font:600 13px sans-serif;width:max-content;background:#031b23e6;padding:4px 8px;border-radius:6px;pointer-events:none;margin-top:3px'
 gauge.innerHTML='<span></span><div style="width:74px;height:5px;background:#456063;border-radius:3px"><div style="height:100%;border-radius:3px"></div></div><span></span>'
 document.getElementById('hud').append(gauge)
 function paint(){
  const q=pool();gauge.style.display=q?'flex':'none'
  if(!q)return
  const ready=q.value>=cost(),label='剑意 '+Math.floor(q.value)+'/'+max(),bar=gauge.children[1].firstChild
  if(gauge.firstChild.textContent!==label)gauge.firstChild.textContent=label
  bar.style.width=Math.floor(q.value/max()*100)+'%'
  bar.style.background=ready?'#ffdb80':'#76e5cc'
  const msg=ready?'穿敌强化':'穿敌蓄势'
  if(gauge.lastChild.textContent!==msg)gauge.lastChild.textContent=msg
 }
 const updateBase=update,hudBase=hud
 update=function(dt,...args){
  const stage=STAGE,playing=state==='play'
  const r=updateBase(dt,...args)
  if(playing&&stage===STAGE&&P?.cls==='jian'){tick(dt);paint()}
  return r
 }
 hud=function(...args){const r=hudBase(...args);paint();return r}
 const options=optionsV7
 optionsV7=function(...a){
  const r=options(...a)
  overlay.querySelector('.battle-settings')?.insertAdjacentHTML('afterend','<p class="help">引妖最多 20 层。每批首只普通妖物每层气血 +8%、伤害 +6%、移速 +2%，额外复制的普通妖物不享有这项加成。</p>')
  return r
 }
 const notes={
  jian_move:'每重降低穿敌消耗 '+F.jian_move.dashCostReducePerRank+' 点，最低 '+F.jian_move.dashCostMin+' 点',
  jian_heart:'每重提升剑意迸发伤害 '+Math.round(F.jian_heart.burstDmgPerRank*100)+'%',
  jian_armor:'每重减少受伤损失 '+F.jian_armor.hurtLossReducePerRank+' 点剑意，最低 '+F.jian_armor.hurtLossMin+' 点',
  jian_focus:'每重延迟剑意消散 '+F.jian_focus.decayDelayPerRank+' 秒',
  jian_shen:'每重扩大剑意迸发半径 '+Math.round(F.jian_shen.arrayRadiusPerRank*100)+'%',
  jian_blade:'每重增加剑意上限 '+F.jian_blade.jianyiMaxPerRank+' 点'
 }
 for(const [id,note] of Object.entries(notes)){
  const skill=SK[id];if(!skill)continue
  const original=skill.desc
  skill.desc=function(...args){return original.apply(this,args)+'。'+note}
 }
 const tree=showTree
 showTree=function(...args){
  const r=tree(...args)
  const lore=overlay.querySelector('.hd-lore')
  if(P?.cls==='jian'&&lore){
   const text='命中、斩妖和轻功穿敌积攒剑意。本命剑额外获得 25%。受伤损失剑意，停止积攒后逐渐消散。'
   lore.insertAdjacentHTML('afterbegin','<section class="flow-panel"><b>剑意 · 每场重新积累</b><p>'+text+'</p><p>穿敌时若有 '+cost()+' 点，自动消耗并将穿行伤害提高 '+Math.round((S.dashDmgMul-1)*100)+'%。满 '+max()+' 点向附近最多 '+B.targets+' 个目标放剑。大招在剑意达到 10 点时消耗全部，每满 10 点增伤 '+Math.round(S.ultDmgPer10*100)+'%。</p></section>')
   const note=overlay.querySelector('.hd-cost')
   if(note)note.append(' 剑意说明见「大招与共鸣」。')
  }
  return r
 }
 return {onHit,dash,ultimate,strike:(s,fn)=>s.visualStyle==='jian_rain'?withSource('jian_rain',fn):fn(),value:()=>pool()?.value||0}
})()

// Only numbers and skill IDs enter the battle checkpoint. Targets live outside it.
const pack=(()=>{
 const C={"commands":{"button":"single_cycle_button","longPress":"focus_lock_elite_or_boss","matchWeaponSwitchCdSec":0.5,"modes":{"attack":{"activityRadius":440,"name":"进攻","targeting":"each_nearest"},"defend":{"activityRadius":120,"guardReductionCap":0.3,"guardReductionPerBeast":0.1,"guardShieldHealMul":1.3,"hazardDmgMul":0.5,"name":"防守","targeting":"nearest_to_owner"},"focus":{"focusDmgBonus":0.15,"name":"集火","targeting":"shared_locked_target"}},"switchCdSec":1},"lifePool":{"baseByChapter":[300,700,1400],"beastsoulPerRank":0.15,"enemyRetargetProb":0.3,"enemyRetargetProbDefend":0.6,"legionReviveCdReducePerRank":1,"perSkillGroup":true,"reviveCdSec":12,"reviveKnockback":true},"guardOwner":{"invSec":1.5,"lethalSave":true,"maxPerStage":1,"ownerHpLeft":1,"priority":["guardOwner","revive","bingjie"],"sacrificeOneGroup":true},"blood":{"autoDefault":true,"costMinFrac":0.04,"costReducePerRank":0.01,"hpCostFrac":0.08,"maxPerGroupPerStage":2},"cap":24,"cache":0.25,"overflow":0.06,"beeCap":6,"markSec":3,"wolfBonus":0.1,"shieldBonus":0.25},M=C.commands,D=M.modes.defend,L=C.lifePool,B=C.blood,H=C.guardOwner
 const runtime=new WeakMap(),aggro=new WeakMap(),sting=new WeakMap()
 const active=()=>P?.cls==='yushou'&&STAGE&&!STAGE.done
 function data(){
  return STAGE.herd??={mode:'attack',until:0,saves:0,groups:{}}
 }
 function live(){
  if(!runtime.has(STAGE))runtime.set(STAGE,{next:-1,list:[],counts:{},mult:{}})
  return runtime.get(STAGE)
 }
 const alive=k=>data().groups[k]?.hp>0
 function returnGroup(g,k){
  g.hp=g.max;g.wait=0
  for(const e of enemies)if(!e.dead&&!e.boss&&d2(e,P)<10000){
   const angle=Math.atan2(e.y-P.y,e.x-P.x)
   e.kx+=130*Math.cos(angle);e.ky+=130*Math.sin(angle)
  }
  flowFloat(SK[k].name+'归队')
 }
 function wound(k,dmg,sacrifice=false){
  const g=data().groups[k]
  if(!g||!g.hp)return
  g.hp=Math.max(0,g.hp-dmg)
  if(g.hp)return
  const rank=lv('pact'),cost=Math.ceil(P.st.maxHp*Math.max(B.costMinFrac,B.hpCostFrac-(rank-1)*B.costReducePerRank))
  if(!sacrifice&&rank&&P.bloodRescue!==false&&g.used<B.maxPerGroupPerStage&&P.hp>cost){
   P.hp-=cost;g.used++;returnGroup(g,k);flowFloat('血契 −'+cost);return
  }
  g.wait=Math.max(1,L.reviveCdSec-lv('legion')*L.legionReviveCdReducePerRank)
  SUMS=SUMS.filter(a=>a.sk!==k)
 }
 function guard(){
  if(!active()||data().saves>=H.maxPerStage)return false
  const a=SUMS.find(a=>a.sk==='stoneling')||SUMS[0]
  if(!a||!alive(a.sk))return false
  data().saves++;wound(a.sk,Infinity,true);P.hp=H.ownerHpLeft;P.inv=H.invSec
  flowFloat(SK[a.sk].name+'护主');return true
 }
 const sync=syncSummons
 syncSummons=function(){
  if(!active())return sync()
  const r=live(),groups=data().groups,keys=V7_POOLS.yushou
  const max=Math.round(L.baseByChapter[Math.min(2,RUN.ch)]*(1+lv('beastsoul')*L.beastsoulPerRank))
  let space=C.cap
  const wants={}
  for(const k of keys){
   if(!P.sk[k])continue
   const g=groups[k]??={hp:max,max,used:0,wait:0}
   if(g.max!==max){g.hp=Math.ceil(g.hp*max/g.max);g.max=max}
   if(!g.hp)continue
   const n=Math.min(12,S(k).n+legionBonus())
   wants[k]=n
   r.counts[k]=1;space--
  }
  for(const k of Object.keys(wants).sort((a,b)=>Number(b==="bees")-Number(a==="bees"))){
   const n=wants[k],want=k==='bees'?Math.min(C.beeCap,n):n
   const extra=Math.min(space,want-1)
   space-=extra;r.counts[k]+=extra;r.mult[k]=n/want*(1+C.overflow*(want-1-extra))
  }
  sync()
 }
 function count(k,n){return active()?(n&&alive(k)?live().counts[k]||0:0):n}
 function acquire(force=false){
  const r=live(),m=data().mode
  if(!force&&STAGE.t<r.next&&!r.lock?.dead)return
  r.next=STAGE.t+C.cache
  const radius=m==='defend'?D.activityRadius:M.modes.attack.activityRadius
  r.list=enemies.filter(e=>!e.dead&&d2(P,e)<=radius**2).sort((a,b)=>d2(a,P)-d2(b,P))
  if(!r.list.includes(r.lock))r.lock=null
  if(m==='focus'&&!r.lock)r.lock=r.list.find(e=>e.boss)||r.list.find(e=>e.elite)||r.list[0]
 }
 function target(a,range=Infinity){
  const r=live(),m=data().mode
  if(m==='focus')return r.lock&&!r.lock.dead&&d2(a,r.lock)<=range**2?r.lock:null
  let best=null,min=range**2
  for(const e of r.list){
   if(e.dead)continue
   const d=d2(a,e)
   if(d<=min){best=e;min=d;if(m==='defend')break}
  }
  return best
 }
 const updatePets=updSummons
 updSummons=function(dt){
  if(active()){
   for(const [k,g] of Object.entries(data().groups))if(P.sk[k]&&!g.hp&&(g.wait-=dt)<=0)returnGroup(g,k)
   acquire()
  }
  updatePets(dt)
 }
 function bait(e){
  if(!active()||!SUMS.length||e.boss||e.elite||e.ranged||e.toCore)return P
  if(!aggro.has(e))aggro.set(e,Math.random())
  if(aggro.get(e)>=(data().mode==='defend'?L.enemyRetargetProbDefend:L.enemyRetargetProb))return P
  let best=P,min=260**2
  for(const a of SUMS){const d=d2(e,a);if(d<min){best=a;min=d}}
  return best
 }
 function contact(e,a){
  if(e.stunT>0||e.packNext>STAGE.t)return
  e.packNext=STAGE.t+.85;wound(a.sk,e.dmg)
 }
 function hazard(a,e){
  if(!active())return
  const keys=new Set(SUMS.filter(b=>intentHit(a,b.x,b.y)).map(b=>b.sk))
  for(const k of keys)wound(k,e.dmg*(data().mode==='defend'?D.hazardDmgMul:1))
 }
 const damage=hurt
 hurt=function(n,...args){
  if(active()&&data().mode==='defend')n*=1-Math.min(D.guardReductionCap,SUMS.filter(a=>d2(a,P)<=D.activityRadius**2).length*D.guardReductionPerBeast)
  return damage(n,...args)
 }
 function support(shield){
  if(!active())return 1
  return (data().mode==='defend'?D.guardShieldHealMul:1)*(shield&&alive('stoneling')&&P.sk.stoneling?1+C.shieldBonus:1)
 }
 function power(a){
  if(!active())return 1
  return (live().mult[a.sk]||1)*(data().mode==='focus'&&live().lock&&!live().lock.dead?1+M.modes.focus.focusDmgBonus:1)
 }
 const bite=sumHit
 sumHit=function(a,e,d,...args){
  if(active()){
   if(a.sk==='bees')sting.set(e,STAGE.t+C.markSec)
   if(a.sk==='wolfpack'&&sting.get(e)>STAGE.t)d*=1+C.wolfBonus
  }
  return bite(a,e,d,...args)
 }
 function mark(){
  if(!active()||data().mode!=='focus')return
  const e=live().lock;if(!e||e.dead)return
  ctx.save();ctx.translate(e.x,e.y-e.r-19);ctx.strokeStyle='#ffe298';ctx.lineWidth=3
  ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(0,2);ctx.lineTo(8,-6);ctx.stroke();ctx.restore()
 }
 const btn=document.createElement('button'), strip=document.createElement('div')
 btn.id='pack-order';btn.className='btn'
 btn.style.cssText='background:#114643f5;color:#ffe6ac;border:1px solid #d8bd79;border-radius:12px;width:104px;min-height:44px;padding:5px 2px;font-size:14px!important;touch-action:none;user-select:none;-webkit-touch-callout:none'
 btn.title='点按切换指令，长按锁定首领或精英'
 advanceEl.prepend(btn)
 strip.style.cssText='display:flex;gap:4px;flex-wrap:wrap;max-width:75vw;color:#edfff9;font:600 12px sans-serif;margin-top:4px;pointer-events:none'
 document.getElementById('hud').append(strip)
 function paint(){
  const show=active()&&state==='play'
  advanceEl.classList.toggle('has-herd',!!show)
  btn.style.display=show?'block':'none';strip.style.display=show?'flex':'none'
  if(!show)return
  const q=data(),r=live(),text='御兽 · '+M.modes[q.mode].name+(q.mode==='focus'&&r.lock&&!r.lock.dead?' ◆':'')
  if(btn.textContent!==text)btn.textContent=text
  btn.style.opacity=q.until>STAGE.t?'.7':'1'
  const tip=STAGE.t<7&&q.until===0?'<span style="padding:4px;background:#051d26ed">点按御兽切换 · 长按锁敌</span>':''
  const html=tip+Object.entries(q.groups).filter(([k])=>P.sk[k]).map(([k,g])=>'<span style="padding:4px;border-radius:4px;background:#051d26ed;border-bottom:2px solid '+(g.hp?'#6be4c7':'#f8a074')+'">'+SK[k].name+' '+(g.hp?Math.ceil(100*g.hp/g.max)+'%':Math.ceil(g.wait)+'秒')+'</span>').join('')
  if(strip.dataset.last!==html){strip.innerHTML=html;strip.dataset.last=html}
 }
 const baseHud=hud
 hud=function(...args){const result=baseHud(...args);paint();return result}
 function command(lock){
  if(!active()||state!=='play'||data().until>STAGE.t)return
  const q=data(),r=live(),old=q.mode,prev=r.lock
  q.mode=lock?'focus':({attack:'defend',defend:'focus',focus:'attack'})[old]
  r.lock=null;acquire(true)
  if(lock&&!r.lock?.elite&&!r.lock?.boss){
   q.mode=old;r.lock=prev;acquire(true);flowFloat('附近无精英或首领');return
  }
  q.until=STAGE.t+(isMatch()?M.matchWeaponSwitchCdSec:M.switchCdSec)
  paint()
 }
 let timer,held=false
 btn.onpointerdown=e=>{
  if(!e.isPrimary)return
  held=false;clearTimeout(timer)
  timer=setTimeout(()=>{held=true;command(true)},480)
 }
 for(const type of ['pointerup','pointerleave','pointercancel'])btn.addEventListener(type,()=>clearTimeout(timer))
 btn.oncontextmenu=e=>e.preventDefault()
 btn.onclick=()=>{if(!held)command(false);held=false}
 const tree=showTree
 showTree=function(...args){
  const r=tree(...args),lore=overlay.querySelector('.hd-lore')
  if(P?.cls!=='yushou'||!lore)return r
  overlay.querySelector('.hd-cost')?.append(' 御兽指令与血契见「大招与共鸣」。')
  lore.insertAdjacentHTML('afterbegin','<section class="flow-panel"><b>御兽诀 · 点按切换，长按锁定首领或精英</b><p>进攻各自追敌。防守回援，附近每只灵兽减伤 10%，最多 30%，治疗与护盾增强 30%。集火合击，伤害提高 15%。</p><p>同种灵兽共用气血。阵亡后 12 秒归队，统御每重缩短 1 秒。每战可牺牲一群抵挡一次致命伤，保留 1 点气血。灵蜂标记可强化青狼，石灵可强化玄龟。</p><p>习得血契后可自动消耗最多 8% 最大气血立即复活，每群每战两次，不致死。护主时不触发。</p><button class="btn" type="button"></button></section>')
  const toggle=lore.querySelector('button')
  function label(){toggle.textContent='血契自动复活 · '+(P.bloodRescue===false?'关':'开')}
  toggle.onclick=e=>{e.stopPropagation();P.bloodRescue=P.bloodRescue===false;label();persistLoadout()}
  label();return r
 }
 return {guard,bait,contact,hazard,count,power,support,target,mark}
})()

// The shrine is a detour. Keep the map checkpoint intact throughout a trial.
function startWarden(){
 if(META.qzLamp?.n!==5||STAGE||!P||!RUN)return
 inEncounter=true
 const anchor=RUN.map.rows.flat().find(n=>n.type==='boss')||RUN.map.rows[0][0]
 wardenEntry={p:clone(P),run:clone(RUN)}
 startStage({type:'boss',id:anchor.id,r:1})
 STAGE.lampTrial=true;P.hp=P.st.maxHp;P.inv=1
 const e=STAGE.boss=spawn('boss',P.x+88,P.y-120)
 initBossV7(e)
 const hp=Math.round((1850+215*Math.min(32,P.lvl))*(1+.22*RUN.jie)*(1+RUN.ch))
 Object.assign(e,{warden:true,pattern:'warden',name:'榆铭灯守 · 点灯',hp,maxHp:hp,spd:43,dmg:Math.max(12,P.st.maxHp*.18),bossNext:1.8,phase:1,r:33,afx:[]})
 banner('旧山祠偏殿 · 榆铭灯守')
 hud()
}
let wardenEntry=null
;(()=>{
 const lureOrig=lure
 lure=function(...args){if(!STAGE?.lampTrial)return lureOrig(...args)}
 const oldHud=hud
 hud=function(...args){
  const result=oldHud(...args)
  advanceEl.classList.toggle('lamp-duel',!!STAGE?.lampTrial)
  return result
 }
 const snapshot=captureBattle
 captureBattle=function(...a){return wardenEntry?false:snapshot(...a)}
 const load=loadRun
 loadRun=function(...a){wardenEntry=null;return load(...a)}
 const title=showTitle
 showTitle=function(...a){wardenEntry=null;return title(...a)}
 const start=startStage
 startStage=function(n){if(wardenEntry&&STAGE?.lampTrial)wardenEntry=null;return start(n)}
 const plan=planBoss
 planBoss=function(e){
  if(!e.warden)return plan(e)
  const phase=e.phase=Math.max(e.phase,e.hp<=e.maxHp*.25?3:e.hp<=e.maxHp*.55?2:1)
  const angle=Math.atan2(P.y-e.y,P.x-e.x)
  const type=[[0,2],[1,0,1,2],[2,1,0]][phase-1]
  const k=type[e.bossStep++%type.length]
  const a={t:0,x:e.x,y:e.y,angle,dur:1.15-.1*phase,warden:true}
  if(k===0)Object.assign(a,{shape:'circle',x:P.x,y:P.y,r:83,label:'衔环点灯'})
  if(k===1)Object.assign(a,{shape:'fan',gap:Math.PI*.64,r:150,angle:angle+Math.PI,label:'双灯回扫'})
  if(k===2)Object.assign(a,{shape:'line',len:420,w:76,label:'灰芯开门'})
  e.intent=a;e.bossNext=[0,3.6,3,2.55][phase]
  e.name='榆铭灯守 · '+['','点灯','断链回火','熄芯归灰'][phase]
 }
 const contains=intentHit
 intentHit=function(a,x,y){
  if(!a.warden||a.shape!=='fan')return contains(a,x,y)
  const diff=Math.atan2(y-a.y,x-a.x)-a.angle
  return Math.hypot(x-a.x,y-a.y)<=a.r&&Math.cos(diff)<=Math.cos(a.gap)
 }
 const cast=executeBoss
 executeBoss=function(e,a,...args){
  if(!e.warden)return cast(e,a,...args)
  const stage=STAGE
  pack.hazard(a,e)
  if(intentHit(a,P.x,P.y))hurt(e.dmg,e)
  if(state!=='play'||stage!==STAGE)return
  stage.bossAfterglows.push({...a,t:0,dur:.32})
  if(a.shape==='fan'&&!a.returnSweep){
   e.intent={...a,t:0,angle:a.angle+Math.PI,dur:.92,returnSweep:true,label:'断链回火'}
   e.bossNext=2.45
  }else{e.stunT=.8;e.openUntil=stage.t+.85}
 }
 const damage=hit
 hit=function(e,d,...args){return damage(e,e.warden&&STAGE.t<e.openUntil?d*1.3:d,...args)}
 const death=kill
 kill=function(e,...args){
  if(!e.warden)return death(e,...args)
  if(!e.dead){e.dead=true;e.hp=0;STAGE.done=true;STAGE.endT=STAGE.t;STAGE.lampWon=true}
 }
 const stage=updStage
 updStage=function(dt){
  if(!STAGE?.lampTrial)return stage(dt)
  if(STAGE.lampWon)return
  STAGE.clock=STAGE.t
 }
 const frame=update
 update=function(dt){
  const was=STAGE?.lampTrial
  if(was&&STAGE.lampWon)return settle(true)
  frame(dt)
  if(was&&STAGE?.lampTrial&&STAGE.lampWon)settle(true)
 }
 const over=gameOver
 gameOver=function(win,...a){
  if(!STAGE?.lampTrial)return over(win,...a)
  state='reward';queueMicrotask(()=>{if(STAGE?.lampTrial)settle(false)})
 }
 const pauseBase=pause
 pause=function(...a){
  const res=pauseBase(...a)
  if(STAGE?.lampTrial&&state==='pause'){
   const quit=overlay.querySelector('[data-act=quit]')
   if(quit){quit.removeAttribute('data-act');quit.textContent='撤出偏殿';quit.onclick=()=>settle(false)}
  }
  return res
 }
 function settle(won){
  if(!wardenEntry)return
  const entry=wardenEntry;wardenEntry=null
  P=entry.p;RUN=entry.run;STAGE=null;joy=null;inEncounter=false;state='map'
  initTransient();recalc();advanceEl.hidden=true
  document.getElementById('boss').hidden=document.getElementById('hud').hidden=true
  if(won&&META.qzLamp?.n===5){
   META.qzLamp.n=6;P.stones+=80;addContact('wu_changdeng',8)
   grantSupply('wickShears');grantSupply('lanternCover');record('烛牌续火 · 榆铭灯守伏诛')
  }
  captureMap();showMap()
  toast(won?'烛牌续火完成 · 灵石 +80 · 灯芯剪与榆铭旧灯罩已入囊':'已撤出偏殿，进镇可再次挑战。')
 }
})()

showTitle();
window.gameBootReady();
requestAnimationFrame(frame);
