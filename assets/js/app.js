/* LiCraft v4 — 光影海滩图片背景（AI 生成，照 li 参考图风格）+ 精致游戏 UI
   纹理程序自绘，无 Mojang 原版贴图 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const STILL=location.search.includes("still");
if(STILL){document.addEventListener("DOMContentLoaded",()=>{const l=document.getElementById("loading");if(l)l.remove();});}
let seed=20271225; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

/* ---- 程序纹理 ---- */
function texture(palette,size){
  const c=document.createElement('canvas');c.width=c.height=size||16;
  const x=c.getContext('2d');
  for(let i=0;i<c.width;i++)for(let j=0;j<c.height;j++){
    x.fillStyle=palette[Math.floor(rnd()*palette.length)];
    x.fillRect(i,j,1,1);
  }
  return 'url('+c.toDataURL()+')';
}
const root=document.documentElement.style;
root.setProperty('--dirt',texture(['#8a5a2b','#7a4e24','#96652f','#6e4520','#a06a33','#5d3a1a']));
root.setProperty('--stone',texture(['#7d7d7d','#6f6f6f','#8a8a8a','#666','#757575']));
root.setProperty('--planks',texture(['#b08d57','#a8844f','#bb975f','#9c7a45']));
root.setProperty('--sand',texture(['#e8dcc0','#dfd0ac','#f0e6cc','#d5c298','#e2d4b4']));

/* ---- 加载屏 ---- */
const tips=['正在生成海洋','正在铺沙滩','正在点亮阳光','正在生成世界'];
let li=0;const fill=$('#load-fill'),tip=$('#load-tip');
const loadTimer=setInterval(()=>{li++;fill.style.width=Math.min(100,li*28)+'%';
  tip.textContent=tips[Math.min(tips.length-1,li)];
  if(li>=4){clearInterval(loadTimer);setTimeout(()=>$('#loading').classList.add('done'),180);}},260);
$('#loading').addEventListener('click',()=>$('#loading').classList.add('done'));

/* ---- 标语轮换 ---- */
const splashes=['把大模型做成能用的应用！','Vibe Coding!','海边光影！','Python 驱动！','RAG / Agent / LangGraph！','也试试进入世界！'];
let si=0;setInterval(()=>{si=(si+1)%splashes.length;$('#splash').textContent=splashes[si];},4200);

/* ---- 主菜单：图片背景视差 + 黄昏切换 ---- */
let dusk=false;
addEventListener('pointermove',e=>{
  const r=document.documentElement.style;
  r.setProperty('--mx',((e.clientX/innerWidth-.5)*2).toFixed(3));
  r.setProperty('--my',((e.clientY/innerHeight-.5)*2).toFixed(3));
},{passive:true});
$('#btn-daynight').addEventListener('click',e=>{
  dusk=!dusk;document.body.classList.toggle('dusk',dusk);
  e.target.textContent=dusk?'切换清晨':'切换黄昏';click();
});

/* ---- 点击音 ---- */
let AC=null;
function click(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
  const o=AC.createOscillator(),gn=AC.createGain();
  o.type='square';o.frequency.value=660;gn.gain.setValueAtTime(.05,AC.currentTime);
  gn.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.07);
  o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+.08);}catch(e){}}
document.querySelectorAll('.mc-btn,.slot').forEach(b=>b.addEventListener('click',click));

/* ---- 像素头像 ---- */
(function(){
  const c=$('#avatar'),x=c.getContext('2d'),s=12;
  const skin='#e0ac69',hair='#3a2a18',eye='#2a2a6a',shirt='#3a7ca5',pants='#3a3a8a';
  const px=(i,j,col,w,h)=>{x.fillStyle=col;x.fillRect(i*s,j*s,(w||1)*s,(h||1)*s);};
  px(1,0,hair,6,1);px(1,1,hair,1,2);px(6,1,hair,1,2);
  px(2,1,skin,4,3);px(1,3,skin,1,1);px(6,3,skin,1,1);
  px(2,2,'#fff',1,1);px(5,2,'#fff',1,1);px(3,2,eye,1,1);px(4,2,eye,1,1);
  px(3,3,'#c98a5a',2,1);px(3,4,'#8a5a3a',2,1);
  px(1,5,shirt,6,2);px(0,5,skin,1,2);px(7,5,skin,1,2);px(3,5,'#2e6485',2,2);
  px(2,7,pants,2,1);px(4,7,pants,2,1);
})();

/* ---- 技能背包 ---- */
const skills=[
  ['Python','工程主力',82,'#3a7ca5','Py'],['FastAPI','接口服务',72,'#2e9a7a','Fa'],
  ['RAG','检索增强',76,'#7a4a9a','Rg'],['Agent','智能体编排',70,'#c96a2e','Ag'],
  ['LangGraph','流程编排',66,'#4a7a3a','Lg'],['PyTorch','模型基础',56,'#c94a2e','Pt'],
  ['Transformer','原理理解',62,'#3a5a9a','Tr'],['Vibe Coding','快速落地',86,'#b8922e','Vc']
];
$('#skill-grid').innerHTML=skills.map(s=>
  '<div class="inv-slot"><div class="inv-icon" style="background:'+s[3]+'">'+s[4]+'</div><h3>'+s[0]+'</h3><p>'+s[1]+'</p><div class="inv-bar"><i style="width:'+s[2]+'%"></i></div></div>'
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
  hud.classList.toggle('show',y>innerHeight*.55||(location.hash&&location.hash!=='#top'));
  xp.style.width=(h>0?Math.min(100,y/h*100):0)+'%';
  let cur='top';
  secs.forEach(id=>{const el=document.getElementById(id);
    if(el&&el.getBoundingClientRect().top<innerHeight*.45)cur=id;});
  document.querySelectorAll('.slot').forEach(a=>
    a.classList.toggle('is-on',a.getAttribute('href')==='#'+cur));
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('load',onScroll);addEventListener('hashchange',()=>setTimeout(onScroll,60));onScroll();setTimeout(onScroll,400);
addEventListener('keydown',e=>{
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
  document.body.classList.toggle("no-motion",!motionOn);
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
  if(motionOn&&!parallaxRun){parallaxRun=true;requestAnimationFrame(parallaxStep);}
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
  const nS=mobile?36:72,nB=mobile?14:28; /* 手机减半 */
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
  /* 水流波纹：三层横向光带缓慢横移+起伏 */
  for(let layer=0;layer<3;layer++){
    const baseY=H*(.60+layer*.13),amp=3+layer*2.2;
    ctx.beginPath();
    for(let x=0;x<=W;x+=14){
      const y=baseY+Math.sin(x*.008+t*(.55+layer*.22)+layer*1.7)*amp
                   +Math.sin(x*.021-t*.8)*amp*.45;
      x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    ctx.strokeStyle="rgba(220,250,255,"+(.10-layer*.022)+")";
    ctx.lineWidth=5-layer;ctx.lineCap="round";ctx.stroke();
  }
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
