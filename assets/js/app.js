/* LiCraft v4 — 光影海滩图片背景（AI 生成，照 li 参考图风格）+ 精致游戏 UI
   纹理程序自绘，无 Mojang 原版贴图 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const STILL=location.search.includes("still");

let seed=20271225; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

/* ---- 标语轮换 ---- */
const splashes=['把大模型做成能用的应用！','Vibe Coding!','海边光影！','Python 驱动！','RAG / Agent / LangGraph！','也试试进入世界！'];
let si=0;setInterval(()=>{if(document.body.classList.contains('no-motion'))return;si=(si+1)%splashes.length;$('#splash').textContent=splashes[si];},4200);

/* ---- 主菜单：图片背景视差 + 黄昏切换 ---- */
let dusk=false;try{dusk=localStorage.getItem('licraft-dusk')==='1';if(dusk){document.body.classList.add('dusk');const b=$('#btn-daynight');b.textContent='切换清晨';b.setAttribute('aria-pressed','true');}}catch(e){} const preloadDusk=()=>{const i=new Image();i.src=innerWidth<760?'assets/img/beach-dusk-mobile.webp':'assets/img/beach-dusk.webp';};$('#btn-daynight').addEventListener('pointerenter',preloadDusk,{once:true});$('#btn-daynight').addEventListener('focus',preloadDusk,{once:true});
$('#btn-daynight').addEventListener('click',e=>{
  dusk=!dusk;document.body.classList.toggle('dusk',dusk);try{localStorage.setItem('licraft-dusk',dusk?'1':'0');}catch(e){}
  e.target.textContent=dusk?'切换清晨':'切换黄昏';e.target.setAttribute('aria-pressed',String(dusk));click();
});

/* ---- 点击音 ---- */
let AC=null;
function click(){if(document.body.classList.contains('no-motion'))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const o=AC.createOscillator(),gn=AC.createGain();
  o.type='square';o.frequency.value=660;gn.gain.setValueAtTime(.05,AC.currentTime);
  gn.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.07);
  o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+.08);}catch(e){}}
document.querySelectorAll('.mc-btn,.slot,.motion-toggle,.topnav-gh,.brand').forEach(b=>b.addEventListener('click',click));

/* ---- 像素头像：草方块小岛（自绘） ---- */
(function(){
  const c=$('#avatar'),x=c.getContext('2d'),s=6;
  const px=(i,j,col,w,h)=>{x.fillStyle=col;x.fillRect(i*s,j*s,(w||1)*s,(h||1)*s);};
  px(0,0,'#8fd8f2',16,9);px(11,1,'#fff',3,1);px(12,2,'#fff',2,1);px(1,2,'#fff',2,1);
  px(0,9,'#2fb3c9',16,3);px(0,12,'#7fd4d8',16,1);
  px(4,6,'#57a83c',8,2);px(4,8,'#8a5a2b',8,4);px(5,9,'#6e4520',1,1);px(9,10,'#6e4520',1,1);px(7,11,'#96652f',2,1);
  px(7,3,'#6e4520',1,3);px(5,1,'#3f8a26',5,3);px(6,0,'#57a83c',3,1);
  px(0,13,'#e8dcc0',16,3);
})();

/* ---- 技能背包 ---- */
const ico=p=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="'+p+'"/></svg>';
const skills=[
  ['Python','工程主力：写脚本与后端逻辑','#3a7ca5',ico('M6 3h9v3h3v6h-8v3h8v6H9v-3H6zM9 6v3h6V6z')],
  ['FastAPI','接口服务：把模型能力做成 API','#2e9a7a',ico('M13 2 4 14h6l-1 8 9-12h-6z')],
  ['RAG','检索增强：文档切分、向量检索与问答','#7a4a9a',ico('M10 3a7 7 0 1 0 4.4 12.5L21 22l1.5-1.5-6.6-6.6A7 7 0 0 0 10 3zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z')],
  ['Agent','智能体编排：工具调用与任务拆解','#c96a2e',ico('M12 2v3M5 8h14v10H5zM9 12h2v2H9zm4 0h2v2h-2zM9 20h6v2H9z')],
  ['LangGraph','流程编排：状态图组织多步流程','#4a7a3a',ico('M5 5h4v4H5zm10 0h4v4h-4zM9 15h4v4H9zM7 9v3h10V9h-2v1H9V9z')],
  ['PyTorch','模型基础：训练与推理练习','#c94a2e',ico('M12 2c1 4-3 5-3 9a3 3 0 0 0 6 0c0-2-1-3-1-5 3 2 5 5 5 8a7 7 0 1 1-14 0c0-5 5-7 7-12z')],
  ['Transformer','原理理解：注意力机制与结构','#3a5a9a',ico('M4 6h16v3H4zm0 5h16v3H4zm0 5h10v3H4z')],
  ['Vibe Coding','快速落地：本站即产出证据','#b8922e',ico('M14 3l7 7-9 9H5v-7zM3 21h18v-2H3z')]
];
$('#skill-grid').innerHTML=skills.map(s=>
  '<div class="inv-slot"><div class="inv-icon" style="background:'+s[2]+'">'+s[3]+'</div><h3>'+s[0]+'</h3><p>'+s[1]+'</p></div>'
).join('');

/* ---- HUD ---- */
const heart='<svg viewBox="0 0 9 8"><path fill="#e0231c" d="M1 1h2V0h2v1h1V0h2v1h1v3H8v1H7v1H6v1H3V6H2V5H1V4H0V1z"/><path fill="#ff8a80" d="M1 1h2v2H1z"/></svg>';
const drum='<svg viewBox="0 0 9 8"><path fill="#b06a35" d="M4 0h4v1h1v3H8v1H5v1H4v1H3v1H1V7H0V5h1V4h1V3h1V1z"/><path fill="#e8e0d0" d="M0 6h2v2H0z"/></svg>';
$('#hearts').innerHTML=heart.repeat(10);
$('#hunger').innerHTML=drum.repeat(10);

const hud=$('#hud'),xp=$('#xp-fill');
const secs=['top','profile','skills','projects','achievements','contact'];
function onScroll(){
  const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  hud.classList.toggle('show',y>innerHeight*.55);
  xp.style.width=(h>0?Math.min(100,y/h*100):0)+'%';
  let cur='top';
  secs.forEach(id=>{const el=document.getElementById(id);
    if(el&&el.getBoundingClientRect().top<innerHeight*.45)cur=id;});
  document.querySelectorAll('.slot').forEach(a=>{
    const on=a.getAttribute('href')==='#'+cur;a.classList.toggle('is-on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
}
let scrollTick=false;addEventListener('scroll',()=>{if(!scrollTick){scrollTick=true;requestAnimationFrame(()=>{onScroll();scrollTick=false;});}},{passive:true});addEventListener('load',onScroll);addEventListener('hashchange',()=>setTimeout(onScroll,60));onScroll();setTimeout(onScroll,400);
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
  const n=parseInt(e.key,10);
  if(n>=1&&n<=6){const a=document.querySelector('.slot[data-slot="'+n+'"]');
    if(a){a.click();location.hash=a.getAttribute('href');}}
});
})();

/* ===== v6 动效：海面水流/光斑/云 + UI 入场 + 平滑视差 =====
   流畅：单 canvas、粒子上限、DPR 封顶、离屏/切后台暂停；
   手机粒子减半；系统减动效或手动开关全停 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let motionOn=!reduced;
try{if(localStorage.getItem("licraft-motion")==="off")motionOn=false;}catch(e){}
const btn=$("#btn-motion");
function applyMotion(){
  document.body.classList.toggle("no-motion",!motionOn);if(!motionOn){document.documentElement.style.setProperty('--mx',0);document.documentElement.style.setProperty('--my',0);const mi=document.querySelector('.menu-inner');if(mi)mi.style.transform='';}
  document.documentElement.classList.toggle("anim",motionOn);
  if(btn){btn.textContent=motionOn?"动效开":"动效关";btn.setAttribute("aria-pressed",String(motionOn));}
}
applyMotion();
if(location.search.includes("still"))document.documentElement.classList.add("still");
setTimeout(()=>document.documentElement.classList.add("entered"),1600);
if(btn)btn.addEventListener("click",()=>{
  motionOn=!motionOn;applyMotion();
  try{localStorage.setItem("licraft-motion",motionOn?"on":"off");}catch(e){}
  if(motionOn)startSea();else stopSea();
});

/* ---- 面板/卡片滚动入场 ---- */
const revealEls=document.querySelectorAll(".gui,.sign-wrap");
if("IntersectionObserver" in window&&motionOn){
  const io=new IntersectionObserver(es=>es.forEach(en=>{
    if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}
  }),{threshold:.14,rootMargin:"0px 0px -6% 0px"});
  revealEls.forEach(el=>io.observe(el));
  if(location.search.includes("still"))revealEls.forEach(el=>el.classList.add("in"));
}else revealEls.forEach(el=>el.classList.add("in"));

/* ---- 平滑视差（lerp 跟随，不抖） ---- */
let tx=0,ty=0,cx=0,cy=0,parallaxRun=false;
addEventListener("pointermove",e=>{
  tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
  if(motionOn&&!document.body.classList.contains('no-motion')&&!parallaxRun){parallaxRun=true;requestAnimationFrame(parallaxStep);}
},{passive:true});
function parallaxStep(){
  cx+=(tx-cx)*.06;cy+=(ty-cy)*.06;
  const r=document.documentElement.style;
  r.setProperty("--mx",cx.toFixed(3));r.setProperty("--my",cy.toFixed(3));
  const inner=$(".menu-inner");
  if(inner&&scrollY<innerHeight)inner.style.transform=
    "translate3d("+(cx*7).toFixed(1)+"px,"+(cy*4).toFixed(1)+"px,0)";
  if(Math.abs(tx-cx)>.001||Math.abs(ty-cy)>.001)requestAnimationFrame(parallaxStep);
  else parallaxRun=false;
}

/* ---- 海面 canvas：波纹光带 + 闪烁光斑 + 上浮水泡光点 ---- */
const cv=$("#sea-canvas");if(!cv)return;
const ctx=cv.getContext("2d");
let W=0,H=0,raf=0,running=false,t0=performance.now();
let sparkles=[],bubbles=[];
function resize(){
  const dpr=Math.min(devicePixelRatio||1,innerWidth<760?1.25:1.6);
  W=cv.clientWidth;H=cv.clientHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const mobile=innerWidth<760;
  const nS=mobile?22:44,nB=mobile?8:16; /* 手机减半 */
  sparkles=Array.from({length:nS},()=>({
    x:Math.random(),y:.52+Math.random()*.46, /* 海面区域 */
    len:8+Math.random()*26,ph:Math.random()*6.28,sp:.6+Math.random()*1.4,drift:2+Math.random()*7}));
  bubbles=Array.from({length:nB},()=>({
    x:Math.random(),y:.55+Math.random()*.45,r:.8+Math.random()*2.2,
    ph:Math.random()*6.28,sp:.25+Math.random()*.55}));
}
function frame(now){
  if(!running)return;
  const t=(now-t0)/1000;
  ctx.clearRect(0,0,W,H);
  /* 焦散光斑（无横线划痕） */
  /* 阳光碎金光斑：横向短线闪烁+漂移 */
  ctx.lineCap="round";
  for(const s of sparkles){
    const tw=.5+.5*Math.sin(t*s.sp*2.2+s.ph);
    if(tw<.18)continue;
    const x=((s.x+t*s.drift/W)%1.05)*W, y=s.y*H+Math.sin(t*s.sp+s.ph)*3;
    const len=s.len*(.45+tw*.75);
    ctx.strokeStyle="rgba(255,252,220,"+(tw*.3).toFixed(3)+")";
    ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(x-len/2,y);ctx.lineTo(x+len/2,y);ctx.stroke();
  }
  /* 水泡光点上浮 */
  for(const b of bubbles){
    const yy=((b.y-t*b.sp*.018)%0.5+0.5)%0.5+.5;
    const x=b.x*W+Math.sin(t+b.ph)*7,y=yy*H;
    const a=.14+.22*(.5+.5*Math.sin(t*1.6+b.ph));
    ctx.fillStyle="rgba(200,245,255,"+a.toFixed(3)+")";
    ctx.beginPath();ctx.arc(x,y,b.r,0,6.283);ctx.fill();
  }
  raf=requestAnimationFrame(frame);
}
function startSea(){
  if(running||!motionOn)return;
  resize();running=true;t0=performance.now();
  raf=requestAnimationFrame(frame);
}
function stopSea(){running=false;cancelAnimationFrame(raf);ctx.clearRect(0,0,W,H);}
/* 离屏/切后台暂停，省电不卡 */
new IntersectionObserver(es=>es.forEach(en=>{
  if(en.isIntersecting&&!document.hidden)startSea();else stopSea();
}),{threshold:.02}).observe(cv);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)stopSea();else startSea();
});
let rzT;addEventListener("resize",()=>{clearTimeout(rzT);
  rzT=setTimeout(()=>{if(running)resize();},180);},{passive:true});
startSea();
})();
