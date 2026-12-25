/* LiCraft — 主菜单视差 / 海面焦散 / HUD。动效克制：只留海、splash、快捷栏 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const root=document.documentElement;
const still=location.search.includes("still");
let motionOn=!root.classList.contains("no-motion");

/* ---- 开屏：0.9s，可跳过，只播一次 ---- */
function endIntro(){
  if(root.classList.contains("intro")){
    root.classList.remove("intro");root.classList.add("intro-done");
    try{sessionStorage.setItem("licraft-intro","1")}catch(e){}
  }
}
if(root.classList.contains("intro")){
  const skip=()=>endIntro();
  addEventListener("pointerdown",skip,{once:true});
  addEventListener("keydown",skip,{once:true});
  addEventListener("wheel",skip,{once:true,passive:true});
  addEventListener("touchstart",skip,{once:true,passive:true});
  setTimeout(endIntro,950);
}else{
  try{sessionStorage.setItem("licraft-intro","1")}catch(e){}
}

/* ---- 标语轮换 ---- */
const splashes=['把大模型做成能用的应用！','Vibe Coding!','海边光影！','Python 驱动！','RAG / Agent / LangGraph！','也试试进入世界！'];
let si=0;
setInterval(()=>{if(!motionOn)return;si=(si+1)%splashes.length;$('#splash').textContent=splashes[si];},4200);

/* ---- 点击音 ---- */
let AC=null;
function click(){if(!motionOn)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const o=AC.createOscillator(),gn=AC.createGain();
  o.type='square';o.frequency.value=660;gn.gain.setValueAtTime(.05,AC.currentTime);
  gn.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.07);
  o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+.08);}catch(e){}}
document.querySelectorAll('.mc-btn,.slot,.icon-btn').forEach(b=>b.addEventListener('click',click));

/* ---- 黄昏 / 动效开关（aria 固定标签 + pressed） ---- */
const btnDusk=$('#btn-daynight'),btnMotion=$('#btn-motion');
function syncToggles(){
  btnDusk.setAttribute('aria-pressed',String(root.classList.contains('dusk')));
  btnMotion.setAttribute('aria-pressed',String(motionOn));
}
syncToggles();
const preloadDusk=()=>{const i=new Image();i.src=innerWidth<760?'assets/img/beach-dusk-mobile.webp':'assets/img/beach-dusk.webp';};
btnDusk.addEventListener('pointerenter',preloadDusk,{once:true});
btnDusk.addEventListener('focus',preloadDusk,{once:true});
btnDusk.addEventListener('click',()=>{
  const on=root.classList.toggle('dusk');
  try{localStorage.setItem('licraft-dusk',on?'1':'0')}catch(e){}
  syncToggles();
});
btnMotion.addEventListener('click',()=>{
  motionOn=!motionOn;
  root.classList.toggle('no-motion',!motionOn);
  try{localStorage.setItem('licraft-motion',motionOn?'on':'off')}catch(e){}
  syncToggles();
  if(motionOn){startSea();startParallax();}else{stopSea();resetParallax();}
});

/* ---- 像素头像：草方块小岛（自绘，96px 整数倍） ---- */
(function(){
  const c=$('#avatar'),x=c.getContext('2d'),s=6;
  const px=(i,j,col,w,h)=>{x.fillStyle=col;x.fillRect(i*s,j*s,(w||1)*s,(h||1)*s);};
  px(0,0,'#8fd8f2',16,9);px(11,1,'#fff',3,1);px(12,2,'#fff',2,1);px(1,2,'#fff',2,1);
  px(0,9,'#2fb3c9',16,3);px(0,12,'#7fd4d8',16,1);
  px(4,6,'#57a83c',8,2);px(4,8,'#8a5a2b',8,4);px(5,9,'#6e4520',1,1);px(9,10,'#6e4520',1,1);px(7,11,'#96652f',2,1);
  px(7,3,'#6e4520',1,3);px(5,1,'#3f8a26',5,3);px(6,0,'#57a83c',3,1);
  px(0,13,'#e8dcc0',16,3);
})();

/* ---- 技能：证据式三组，图标三色 ---- */
const ico=p=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="'+p+'"/></svg>';
const groups=[
 ['工程落地','c-eng',[
   ['Python','工程主力：写脚本与后端逻辑',ico('M6 3h9v3h3v6h-8v3h8v6H9v-3H6zM9 6v3h6V6z')],
   ['FastAPI','接口服务：把模型能力做成 API',ico('M13 2 4 14h6l-1 8 9-12h-6z')],
   ['Vibe Coding','快速落地：本站即产出证据',ico('M14 3l7 7-9 9H5v-7zM3 21h18v-2H3z')]
 ]],
 ['大模型应用','c-llm',[
   ['RAG','检索增强：文档切分、向量检索与问答',ico('M10 3a7 7 0 1 0 4.4 12.5L21 22l1.5-1.5-6.6-6.6A7 7 0 0 0 10 3zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z')],
   ['Agent','智能体编排：工具调用与任务拆解',ico('M12 2v3M5 8h14v10H5zM9 12h2v2H9zm4 0h2v2h-2zM9 20h6v2H9z')],
   ['LangGraph','流程编排：状态图组织多步流程',ico('M5 5h4v4H5zm10 0h4v4h-4zM9 15h4v4H9zM7 9v3h10V9h-2v1H9V9z')]
 ]],
 ['模型基础','c-model',[
   ['PyTorch','模型基础：训练与推理练习',ico('M12 2c1 4-3 5-3 9a3 3 0 0 0 6 0c0-2-1-3-1-5 3 2 5 5 5 8a7 7 0 1 1-14 0c0-5 5-7 7-12z')],
   ['Transformer','原理理解：注意力机制与结构',ico('M4 6h16v3H4zm0 5h16v3H4zm0 5h10v3H4z')]
 ]]
];
$('#skill-groups').innerHTML=groups.map(g=>
 '<div class="skill-group"><h3>'+g[0]+'</h3><div class="inv-grid">'+
 g[2].map(s=>'<div class="inv-slot"><div class="inv-icon '+g[1]+'">'+s[2]+'</div><h4>'+s[0]+'</h4><p>'+s[1]+'</p></div>').join('')+
 '</div></div>').join('');

/* ---- HUD ---- */
const heart='<svg viewBox="0 0 9 8"><path fill="#e0231c" d="M1 1h2V0h2v1h1V0h2v1h1v3H8v1H7v1H6v1H3V6H2V5H1V4H0V1z"/><path fill="#ff8a80" d="M1 1h2v2H1z"/></svg>';
const drum='<svg viewBox="0 0 9 8"><path fill="#b06a35" d="M4 0h4v1h1v3H8v1H5v1H4v1H3v1H1V7H0V5h1V4h1V3h1V1z"/><path fill="#e8e0d0" d="M0 6h2v2H0z"/></svg>';
$('#hearts').innerHTML=heart.repeat(10);
$('#hunger').innerHTML=drum.repeat(10);

const hud=$('#hud'),xp=$('#xp-fill');
const secs=['top','profile','skills','projects','milestones','contact']
  .map(id=>document.getElementById(id));
const slots=[...document.querySelectorAll('.slot')];
function onScroll(){
  /* 先读后写，避免布局抖动 */
  const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  const line=innerHeight*.45;
  const tops=secs.map(el=>el?el.getBoundingClientRect().top:1e9);
  let cur=0;tops.forEach((t,i)=>{if(t<line)cur=i;});
  hud.classList.toggle('show',y>innerHeight*.55);
  xp.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')';
  slots.forEach((a,i)=>{
    const on=i===cur;
    if(a.classList.contains('is-on')!==on)a.classList.toggle('is-on',on);
    if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
  });
}
let scrollTick=false;
addEventListener('scroll',()=>{if(!scrollTick){scrollTick=true;
  requestAnimationFrame(()=>{onScroll();scrollTick=false;});}},{passive:true});
addEventListener('load',onScroll);
addEventListener('hashchange',()=>setTimeout(onScroll,60));
onScroll();setTimeout(onScroll,400);

/* 数字键 1-6：只跳一次 */
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const t=document.activeElement;
  if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
  const n=parseInt(e.key,10);
  if(n>=1&&n<=6){
    const a=document.querySelector('.slot[data-slot="'+n+'"]');
    if(a){e.preventDefault();click();location.hash=a.getAttribute('href');}
  }
});

/* ---- 分层视差：帧率无关 lerp，直接写元素 transform（不写 root 变量） ---- */
const layerBg=document.querySelectorAll('.bg-layer');
const layerSea=$('#sea-canvas'),layerInner=$('.menu-inner');
const coarse=matchMedia('(pointer: coarse)').matches;
let tx=0,ty=0,cx=0,cy=0,parRun=false,parLast=0;
function applyParallax(){
  const bx=(cx*-9).toFixed(2),by=(cy*-6).toFixed(2);
  layerBg.forEach(el=>el.style.transform='translate3d('+bx+'px,'+by+'px,0)');
  layerSea.style.transform='translate3d('+(cx*-16).toFixed(2)+'px,'+(cy*-9).toFixed(2)+'px,0)';
  if(scrollY<innerHeight)
    layerInner.style.transform='translate3d('+(cx*7).toFixed(2)+'px,'+(cy*4).toFixed(2)+'px,0)';
}
function parallaxStep(now){
  if(!motionOn){parRun=false;return;}
  const dt=Math.min(.05,(now-parLast)/1000||.016);parLast=now;
  if(coarse){ /* 手机：自动呼吸漂移 */
    const t=now/1000;tx=Math.sin(t*.32)*.55;ty=Math.cos(t*.23)*.35;
  }
  const k=1-Math.exp(-dt*5.5); /* 帧率无关 */
  cx+=(tx-cx)*k;cy+=(ty-cy)*k;
  applyParallax();
  if(coarse||Math.abs(tx-cx)>.001||Math.abs(ty-cy)>.001)requestAnimationFrame(parallaxStep);
  else parRun=false;
}
function startParallax(){
  if(parRun||!motionOn||still)return;
  parRun=true;parLast=performance.now();requestAnimationFrame(parallaxStep);
}
function resetParallax(){
  cx=cy=tx=ty=0;applyParallax();layerInner.style.transform='';
}
if(!coarse)addEventListener('pointermove',e=>{
  tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
  startParallax();
},{passive:true});

/* ---- 海面焦散：透视光斑（无横线/气泡），30fps ---- */
const cv=layerSea,ctx=cv.getContext('2d');
let W=0,H=0,raf=0,running=false,lastFrame=0,blobs=[],sprite=null;
function makeSprite(){
  sprite=document.createElement('canvas');sprite.width=sprite.height=128;
  const g=sprite.getContext('2d');
  const rg=g.createRadialGradient(64,64,2,64,64,62);
  rg.addColorStop(0,'rgba(255,252,225,.9)');
  rg.addColorStop(.45,'rgba(210,245,255,.38)');
  rg.addColorStop(1,'rgba(210,245,255,0)');
  g.fillStyle=rg;g.fillRect(0,0,128,128);
}
function resizeSea(){
  const dpr=Math.min(devicePixelRatio||1,innerWidth<760?1.25:1.6);
  W=cv.clientWidth;H=cv.clientHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const n=innerWidth<760?26:48;
  blobs=Array.from({length:n},()=>({
    x:Math.random(),d:Math.random(), /* d=深度，越近越大越亮 */
    ph:Math.random()*6.28,sp:.35+Math.random()*.8,drift:(Math.random()-.5)*.012
  }));
}
function drawSea(now){
  const t=now/1000,dusk=root.classList.contains('dusk');
  ctx.clearRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';
  for(const b of blobs){
    const depth=b.d;
    const y=H*(.54+depth*.44);
    const x=(((b.x+t*b.drift)%1)+1)%1*W+Math.sin(t*b.sp+b.ph)*(6+depth*14);
    const tw=.5+.5*Math.sin(t*b.sp*2+b.ph*2);
    const rx=(16+depth*86)*(.7+tw*.5),ry=rx*(.16+depth*.1); /* 透视压扁 */
    ctx.globalAlpha=(dusk?.1:.16)*(.25+depth*.75)*(.35+tw*.65);
    ctx.drawImage(sprite,x-rx,y-ry,rx*2,ry*2);
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function frameSea(now){
  if(!running)return;
  if(now-lastFrame>=33){lastFrame=now;drawSea(now);} /* 30fps */
  raf=requestAnimationFrame(frameSea);
}
function startSea(){
  if(running||!motionOn)return;
  if(!sprite)makeSprite();
  resizeSea();
  if(still){drawSea(performance.now());return;}
  running=true;lastFrame=0;raf=requestAnimationFrame(frameSea);
}
function stopSea(){running=false;cancelAnimationFrame(raf);ctx.clearRect(0,0,W,H);}
new IntersectionObserver(es=>es.forEach(en=>{
  if(en.isIntersecting&&!document.hidden){startSea();startParallax();}
  else stopSea();
}),{threshold:.02}).observe(cv);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopSea();else startSea();
});
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);
  rzT=setTimeout(()=>{if(running||still)resizeSea();if(still)drawSea(performance.now());},180);
},{passive:true});
startSea();startParallax();
})();
