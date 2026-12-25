/* LiCraft v8：统一 rAF 调度（视差+全景慢平移+海面焦散），离屏/隐藏/减动效停 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const root=document.documentElement;
const still=root.classList.contains("still");
const saveData=root.classList.contains("save-data");
const reducedMQ=matchMedia("(prefers-reduced-motion: reduce)");
let mode=root.dataset.motion||"auto";
const motionOn=()=>!still&&!saveData&&(mode==="on"||(mode==="auto"&&!reducedMQ.matches));

/* ---- 开屏 0.6s 可跳过 ---- */
function endIntro(){
  if(root.classList.contains("intro")){
    root.classList.remove("intro");root.classList.add("intro-done");
    try{sessionStorage.setItem("licraft-intro","1")}catch(e){}
  }
}
if(root.classList.contains("intro")){
  ["pointerdown","keydown","wheel","touchstart"].forEach(ev=>
    addEventListener(ev,endIntro,{once:true,passive:true}));
  setTimeout(endIntro,680);
}else{try{sessionStorage.setItem("licraft-intro","1")}catch(e){}}

/* ---- splash：固定定位句，随机一条，不轮换无关句 ---- */
const splashes=["后端开发 / 大模型应用！","Python / FastAPI 学习中！","RAG / Agent 学习中！","2027 届 · 长沙！","也试试进入世界！"];
if(!still)$("#splash").textContent=splashes[Math.floor(Math.random()*splashes.length)];

/* ---- 黄昏：懒加载 decode 后同机位淡入 ---- */
const btnDusk=$("#btn-daynight"),btnMotion=$("#btn-motion");
const duskImg=$(".bg-dusk"),duskSource=document.querySelector('source[data-srcset]');
let duskLoaded=false,duskLoading=null;
function loadDusk(){
  if(duskLoaded)return Promise.resolve(true);
  if(duskLoading)return duskLoading;
  duskLoading=new Promise(resolve=>{
    if(duskSource&&innerWidth<=760)duskSource.srcset=duskSource.dataset.srcset;
    duskImg.src=duskImg.dataset.src;
    const done=ok=>{duskLoaded=ok;resolve(ok)};
    if(duskImg.decode)duskImg.decode().then(()=>done(true)).catch(()=>done(duskImg.complete&&duskImg.naturalWidth>0));
    else{duskImg.onload=()=>done(true);duskImg.onerror=()=>done(false)}
  });
  return duskLoading;
}
async function setDusk(on){
  if(on){const ok=await loadDusk();if(!ok)return;}
  root.classList.toggle("dusk",on);
  root.classList.remove("dusk-pending");
  btnDusk.setAttribute("aria-pressed",String(on));
  try{localStorage.setItem("licraft-dusk",on?"1":"0")}catch(e){}
}
btnDusk.addEventListener("pointerenter",()=>{if(!saveData)loadDusk()},{once:true});
btnDusk.addEventListener("focus",()=>{if(!saveData)loadDusk()},{once:true});
btnDusk.addEventListener("click",()=>setDusk(!root.classList.contains("dusk")));
if(root.classList.contains("dusk-pending"))setDusk(true);

/* ---- 动效三态：auto 跟随系统 / on 开 / off 关 ---- */
const modeLabel={auto:"动效：跟随系统，点击切换为开",on:"动效：开，点击切换为关",off:"动效：关，点击切换为跟随系统"};
function syncMotion(){
  root.dataset.motion=mode;
  root.classList.toggle("no-motion",!motionOn());
  btnMotion.setAttribute("aria-label",modeLabel[mode]);
  btnMotion.title=modeLabel[mode].split("，")[0];
}
btnMotion.addEventListener("click",()=>{
  mode=mode==="auto"?"on":mode==="on"?"off":"auto";
  try{localStorage.setItem("licraft-motion",mode)}catch(e){}
  syncMotion();applyMotionState();
});
reducedMQ.addEventListener&&reducedMQ.addEventListener("change",()=>{syncMotion();applyMotionState()});
syncMotion();

/* ---- 像素头像 ---- */
(function(){
  const c=$("#avatar");if(!c)return;
  const x=c.getContext("2d"),s=6;
  const px=(i,j,col,w,h)=>{x.fillStyle=col;x.fillRect(i*s,j*s,(w||1)*s,(h||1)*s)};
  px(0,0,"#8fd8f2",16,9);px(11,1,"#fff",3,1);px(12,2,"#fff",2,1);px(1,2,"#fff",2,1);
  px(0,9,"#2fb3c9",16,3);px(0,12,"#7fd4d8",16,1);
  px(4,6,"#57a83c",8,2);px(4,8,"#8a5a2b",8,4);px(5,9,"#6e4520",1,1);px(9,10,"#6e4520",1,1);px(7,11,"#96652f",2,1);
  px(7,3,"#6e4520",1,3);px(5,1,"#3f8a26",5,3);px(6,0,"#57a83c",3,1);
  px(0,13,"#e8dcc0",16,3);
})();

/* ---- HUD：缓存 offset，滚动只读缓存 ---- */
const hud=$("#hud"),xp=$("#xp-fill"),xpBar=$("#xp-bar");
const secs=["top","profile","skills","projects","contact"].map(id=>document.getElementById(id));
const slots=[...document.querySelectorAll(".slot")];
let secTops=[],docH=1,viewH=1;
function cacheOffsets(){
  viewH=innerHeight;
  docH=Math.max(1,document.documentElement.scrollHeight-viewH);
  secTops=secs.map(el=>el?el.getBoundingClientRect().top+scrollY:1e12);
}
function onScroll(){
  const y=scrollY,line=y+viewH*.45;
  let cur=0;secTops.forEach((t,i)=>{if(t<line)cur=i});
  hud.classList.toggle("show",y>viewH*.55);
  const p=Math.min(1,Math.max(0,y/docH));
  xp.style.transform="scaleX("+p+")";
  xpBar.setAttribute("aria-valuenow",String(Math.round(p*100)));
  slots.forEach((a,i)=>{
    const on=i===cur;
    if(a.classList.contains("is-on")!==on)a.classList.toggle("is-on",on);
    if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
}
let scrollTick=false;
addEventListener("scroll",()=>{
  if(scrollTick)return;scrollTick=true;
  requestAnimationFrame(()=>{onScroll();scrollTick=false});
},{passive:true});
/* 焦点跟随：点快捷栏后焦点落到区块 */
slots.forEach(a=>a.addEventListener("click",()=>{
  const t=document.querySelector(a.getAttribute("href"));
  if(t)setTimeout(()=>t.focus({preventScroll:true}),motionOn()?450:50);
}));
/* 数字键仅 HUD 焦点内，忽略 repeat/composing/修饰键 */
hud.addEventListener("keydown",e=>{
  if(e.repeat||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
  const n=parseInt(e.key,10);
  if(n>=1&&n<=5){
    const a=hud.querySelector('.slot[data-slot="'+n+'"]');
    if(a){e.preventDefault();a.click();a.focus()}
  }
});

/* ---- 统一 rAF：视差 + 75s 全景慢平移 + 海面焦散(30fps,像素化低清) ---- */
const bgPar=$("#bg-parallax"),inner=$("#menu-inner"),cv=$("#sea-canvas"),ctx=cv.getContext("2d");
const coarse=matchMedia("(pointer: coarse)").matches;
let tx=0,ty=0,cx=0,cy=0;
let W=0,H=0,blobs=[],sprite=null,seaTime=0,lastSeaDraw=0;
function makeSprite(){
  sprite=document.createElement("canvas");sprite.width=sprite.height=64;
  const g=sprite.getContext("2d");
  const rg=g.createRadialGradient(32,32,2,32,32,31);
  rg.addColorStop(0,"rgba(255,252,225,.95)");
  rg.addColorStop(.45,"rgba(210,245,255,.4)");
  rg.addColorStop(1,"rgba(210,245,255,0)");
  g.fillStyle=rg;g.fillRect(0,0,64,64);
}
function resizeSea(){
  /* 低清渲染 + CSS pixelated = 像素化焦散，省性能 */
  W=Math.max(160,Math.round(cv.clientWidth/3));
  H=Math.max(90,Math.round(cv.clientHeight/3));
  cv.width=W;cv.height=H;
  if(!blobs.length){
    const n=innerWidth<760?22:38;
    blobs=Array.from({length:n},()=>({x:Math.random(),d:Math.random(),
      ph:Math.random()*6.28,sp:.35+Math.random()*.8,drift:(Math.random()-.5)*.012}));
  }
}
function drawSea(){
  const t=seaTime,dusk=root.classList.contains("dusk");
  ctx.clearRect(0,0,W,H);
  ctx.globalCompositeOperation="lighter";
  for(const b of blobs){
    const y=H*(.08+b.d*.88);
    const x=(((b.x+t*b.drift)%1)+1)%1*W+Math.sin(t*b.sp+b.ph)*(3+b.d*7);
    const tw=.5+.5*Math.sin(t*b.sp*2+b.ph*2);
    const rx=(7+b.d*34)*(.7+tw*.5),ry=rx*(.2+b.d*.12);
    ctx.globalAlpha=(dusk?.12:.18)*(.25+b.d*.75)*(.35+tw*.65);
    ctx.drawImage(sprite,x-rx,y-ry,rx*2,ry*2);
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
}
let raf=0,running=false,lastT=0,heroVisible=true,panoTime=0;
function frame(now){
  if(!running)return;
  const dt=Math.min(.05,(now-lastT)/1000||.016);lastT=now;
  seaTime+=dt;panoTime+=dt; /* 累计时间：重启不跳变 */
  if(coarse){tx=Math.sin(now/1000*.3)*.5;ty=Math.cos(now/1000*.22)*.32}
  const k=1-Math.exp(-dt*5.5);
  cx+=(tx-cx)*k;cy+=(ty-cy)*k;
  const pan=Math.sin(panoTime/75*Math.PI*2)*14; /* 75s 全景慢平移 */
  bgPar.style.transform="translate3d("+(pan+cx*-9).toFixed(2)+"px,"+(cy*-6).toFixed(2)+"px,0)";
  if(scrollY<viewH)
    inner.style.transform="translate3d("+(cx*7).toFixed(2)+"px,"+(cy*4).toFixed(2)+"px,0)";
  if(now-lastSeaDraw>=33){lastSeaDraw=now;drawSea()}
  raf=requestAnimationFrame(frame);
}
function startLoop(){
  if(running||!motionOn()||!heroVisible||document.hidden)return;
  if(!sprite)makeSprite();
  resizeSea();
  running=true;lastT=performance.now();lastSeaDraw=0;
  raf=requestAnimationFrame(frame);
}
function stopLoop(){running=false;cancelAnimationFrame(raf)}
function resetTransforms(){
  cx=cy=tx=ty=0;
  bgPar.style.transform="";inner.style.transform="";
  ctx.clearRect(0,0,W,H);
}
function applyMotionState(){
  if(motionOn())startLoop();
  else{stopLoop();resetTransforms();if(still){if(!sprite)makeSprite();resizeSea();drawSea()}}
}
if(!coarse)addEventListener("pointermove",e=>{
  if(!motionOn())return;
  tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
},{passive:true});
new IntersectionObserver(es=>es.forEach(en=>{
  heroVisible=en.isIntersecting;
  if(heroVisible)startLoop();else stopLoop(); /* 手机视差离屏停 */
}),{threshold:.02}).observe($(".menu"));
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)stopLoop();else startLoop();
});
let rzT;
addEventListener("resize",()=>{
  clearTimeout(rzT);
  rzT=setTimeout(()=>{cacheOffsets();onScroll();if(running||still)resizeSea();if(still)drawSea()},180);
},{passive:true});
addEventListener("load",()=>{cacheOffsets();onScroll()});
cacheOffsets();onScroll();setTimeout(()=>{cacheOffsets();onScroll()},400);
applyMotionState();
})();
