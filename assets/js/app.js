/* LiCraft 第四轮：统一 rAF 33ms 节流，离屏/隐藏/减动效停 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const root=document.documentElement;
const still=root.classList.contains("still");
const saveData=root.classList.contains("save-data");
const reducedMQ=matchMedia("(prefers-reduced-motion: reduce)");
function safeGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function safeSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
let mode=root.dataset.motion||"auto";
/* saveData 只压 auto；手动 on 可覆盖；still 锁定 */
const motionOn=()=>!still&&(mode==="on"||(mode==="auto"&&!reducedMQ.matches&&!saveData));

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

/* ---- splash：固定定位句，随机一条 ---- */
const splashes=["方块世界，认真做后端","先进入世界看看","源码公开，欢迎围观","黄昏模式在右上角","快捷栏可以按数字键"]; /* splash 非重复文案：不与 hero 重复 */
if(!still)$("#splash").textContent=splashes[Math.floor(Math.random()*splashes.length)];

/* ---- 黄昏状态机：busy / 失败可重试 / srcset 无条件装 / ?dusk 不落盘 ---- */
const btnDusk=$("#btn-daynight"),btnMotion=$("#btn-motion");
const labelDusk=$("#label-daynight"),labelMotion=$("#label-motion");
const duskImgs=[...document.querySelectorAll(".bg-dusk,.fg-dusk")];
let duskState="day"; /* day | loading | dusk */
function armDuskSources(){
  document.querySelectorAll("source[data-srcset]").forEach(s=>{s.srcset=s.dataset.srcset});
  duskImgs.forEach(img=>{
    if(img.dataset.srcset)img.srcset=img.dataset.srcset;
    if(img.dataset.src)img.src=img.dataset.src;
  });
}
function disarmDuskSources(){
  document.querySelectorAll("source[data-srcset]").forEach(s=>{s.removeAttribute("srcset")});
  duskImgs.forEach(img=>{img.removeAttribute("srcset");img.removeAttribute("src")});
}
let duskPromise=null,duskToken=0,duskGen=0;
function loadOneDusk(img,token){
  /* 前景层窄屏隐藏时不加载其图，避免 lazy+display:none 永不完成拖死 Promise.all */
  if(img.classList.contains("fg-dusk")&&innerWidth<=1023)return Promise.resolve(true);
  img.loading="eager";
  return new Promise(resolve=>{
    let settled=false;
    const done=ok=>{if(!settled){settled=true;resolve(ok&&token===duskToken)}};
    const timer=setTimeout(()=>done(img.complete&&img.naturalWidth>0),6000); /* 超时 6s */
    const finish=ok=>{clearTimeout(timer);done(ok)};
    if(img.decode)img.decode().then(()=>finish(true)).catch(()=>finish(img.complete&&img.naturalWidth>0));
    else{img.onload=()=>finish(true);img.onerror=()=>finish(false)}
  });
}
function loadDusk(){
  if(duskPromise)return duskPromise; /* 共享 promise：idle 预载与点击共用 */
  armDuskSources();
  const token=duskToken;
  duskPromise=Promise.all(duskImgs.map(img=>loadOneDusk(img,token))) /* 两图 Promise.all */
    .then(rs=>{const ok=rs.every(Boolean);if(!ok&&token===duskToken)duskPromise=null;return ok});
  return duskPromise;
}
function cancelDuskLoad(){
  duskToken++;duskPromise=null; /* 可取消：旧 promise 结果作废 */
  disarmDuskSources();
}
const themeMeta=document.querySelector('meta[name="theme-color"]');
function syncThemeColor(on){if(themeMeta)themeMeta.setAttribute("content",on?"#2b1a33":"#07222e")} /* theme-color 随黄昏切换 */
async function setDusk(on,persist){
  const gen=++duskGen; /* 代次：旧 await 不得回滚新一轮加载（黄昏竞态） */
  if(duskState==="loading"){
    /* 加载中再点 = 取消 */
    cancelDuskLoad();duskState="day";
    btnDusk.removeAttribute("aria-busy");
    btnDusk.setAttribute("aria-pressed","false");
    btnDusk.setAttribute("aria-label","切换黄昏模式");btnDusk.title="切换黄昏模式";
    labelDusk.textContent="黄昏";
    if(persist)safeSet("licraft-dusk","0"); /* 取消也落盘，刷新不自动重试 */
    return;
  }
  if(on){
    duskState="loading";
    btnDusk.setAttribute("aria-busy","true");
    btnDusk.setAttribute("aria-label","黄昏背景加载中");
    labelDusk.textContent="加载中";
    const ok=await loadDusk();
    if(gen!==duskGen)return; /* 已被取消/新一轮接管，旧结果作废 */
    btnDusk.removeAttribute("aria-busy");
    if(!ok){
      if(duskState!=="loading")return; /* 已取消，不回滚覆盖 */
      /* 失败回滚并允许重试 */
      duskState="day";duskPromise=null;
      disarmDuskSources();
      root.classList.remove("dusk","dusk-pending");
      btnDusk.setAttribute("aria-pressed","false");
      btnDusk.setAttribute("aria-label","黄昏背景加载失败，点击重试");
      btnDusk.title="黄昏背景加载失败，点击重试";
      labelDusk.textContent="重试";
      return;
    }
    duskState="dusk";
  }else{
    duskState="day";
  }
  root.classList.toggle("dusk",on);
  root.classList.remove("dusk-pending");
  syncThemeColor(on);
  if(!motionOn())drawStaticSea(); /* 关动效切黄昏重画静态海 */
  btnDusk.setAttribute("aria-pressed",String(on));
  btnDusk.setAttribute("aria-label",on?"切换白天模式":"切换黄昏模式");
  btnDusk.title=on?"切换白天模式":"切换黄昏模式";
  labelDusk.textContent=on?"白天":"黄昏";
  if(persist)safeSet("licraft-dusk",on?"1":"0");
}
/* Save-Data 不预加载；hover 预载改 idle 门控，共享 promise */
if(!saveData){
  const idlePreload=()=>{if(duskState==="day")loadDusk()};
  if("requestIdleCallback" in window)requestIdleCallback(idlePreload,{timeout:2500});
  else setTimeout(idlePreload,1500);
}
btnDusk.addEventListener("click",()=>setDusk(duskState!=="dusk",true));
if(root.classList.contains("dusk-pending")){
  /* ?dusk 只是本次预览，不落盘；存储里本来是 1 才保持 */
  setDusk(true,!root.classList.contains("dusk-from-query")&&safeGet("licraft-dusk")==="1");
}

/* ---- 动效三态：auto 跟随系统 / on 开（覆盖 Save-Data）/ off 关；still 锁定 ---- */
const modeLabel={auto:"动效：跟随系统，点击切换为开",on:"动效：开，点击切换为关",off:"动效：关，点击切换为跟随系统"};
const modeShort={auto:"动效",on:"动效",off:"动效"}; /* 标签改动效，状态看图标与 aria */
function syncMotion(){
  root.dataset.motion=mode;
  root.classList.toggle("no-motion",!motionOn());
  if(still){
    btnMotion.setAttribute("aria-label","动效：截图模式已锁定");
    btnMotion.title="动效：截图模式已锁定";
    btnMotion.setAttribute("aria-disabled","true");
    labelMotion.textContent="动效";
    return;
  }
  btnMotion.setAttribute("aria-label",modeLabel[mode]+(saveData&&mode!=="on"?"（省流量模式下默认关，手动开可覆盖）":""));
  btnMotion.title=modeLabel[mode].split("，")[0];
  labelMotion.textContent=modeShort[mode];
}
btnMotion.addEventListener("click",()=>{
  if(still)return;
  mode=mode==="auto"?"on":mode==="on"?"off":"auto";
  safeSet("licraft-motion",mode);
  syncMotion();applyMotionState();
});
reducedMQ.addEventListener&&reducedMQ.addEventListener("change",()=>{syncMotion();applyMotionState()});
syncMotion();

/* ---- 像素头像 ---- */
(function(){
  const c=$("#avatar");if(!c)return;
  let x=null;try{x=c.getContext("2d")}catch(e){}
  if(!x){c.classList.add("avatar-fallback");return} /* avatar fallback */
  const s=6;
  const px=(i,j,col,w,h)=>{x.fillStyle=col;x.fillRect(i*s,j*s,(w||1)*s,(h||1)*s)};
  px(0,0,"#8fd8f2",16,9);px(11,1,"#fff",3,1);px(12,2,"#fff",2,1);px(1,2,"#fff",2,1);
  px(0,9,"#2fb3c9",16,3);px(0,12,"#7fd4d8",16,1);
  px(4,6,"#57a83c",8,2);px(4,8,"#8a5a2b",8,4);px(5,9,"#6e4520",1,1);px(9,10,"#6e4520",1,1);px(7,11,"#96652f",2,1);
  px(7,3,"#6e4520",1,3);px(5,1,"#3f8a26",5,3);px(6,0,"#57a83c",3,1);
  px(0,13,"#e8dcc0",16,3);
})();

/* ---- HUD：缓存 offset，DOM 写入先比对 ---- */
const hud=$("#hud"),xp=$("#xp-fill"),xpLv=$("#xp-level");let lastLv=-1;
const secs=["top","profile","skills","projects","contact"].map(id=>document.getElementById(id));
const slots=[...document.querySelectorAll(".slot")];
let secTops=[],docH=1,viewH=1,lastCur=-1,lastShow=null,lastP=-1;
function cacheOffsets(){
  viewH=innerHeight;
  docH=Math.max(1,document.documentElement.scrollHeight-viewH);
  secTops=secs.map(el=>el?el.getBoundingClientRect().top+scrollY:1e12);
}
function onScroll(){
  const y=scrollY,line=y+viewH*.45;
  let cur=0;secTops.forEach((t,i)=>{if(t<line)cur=i});
  const show=y>viewH*.55||hud.contains(document.activeElement); /* HUD focus-within 不隐藏 */
  if(show!==lastShow){lastShow=show;hud.classList.toggle("show",show)}
  const p=Math.round(Math.min(1,Math.max(0,y/docH))*200)/200;
  if(p!==lastP){lastP=p;xp.style.transform="scaleX("+p+")";
    const lv=Math.round(p*27);if(lv!==lastLv){lastLv=lv;if(xpLv)xpLv.textContent=lv}}
  if(cur!==lastCur){
    lastCur=cur;
    slots.forEach((a,i)=>{
      const on=i===cur;
      if(a.classList.contains("is-on")!==on)a.classList.toggle("is-on",on);
      if(on)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");
    });
  }
}
let scrollTick=false;
addEventListener("scroll",()=>{
  if(scrollTick)return;scrollTick=true;
  requestAnimationFrame(()=>{onScroll();scrollTick=false});
},{passive:true});
/* 快捷栏焦点：等滚动结束再落焦，不回拽 */
let focusTimer=0,focusFinish=null;
function focusAfterScroll(t){
  clearTimeout(focusTimer);
  if(focusFinish)removeEventListener("scrollend",focusFinish); /* 摘除旧监听 */
  const land=()=>{
    document.querySelectorAll(".anchor-focus").forEach(el=>el.classList.remove("anchor-focus"));
    t.classList.add("anchor-focus");
    t.focus({preventScroll:true});
    t.addEventListener("blur",()=>t.classList.remove("anchor-focus"),{once:true});
  };
  if(!motionOn()){focusFinish=null;land();return}
  let done=false;
  focusFinish=()=>{if(done)return;done=true;removeEventListener("scrollend",focusFinish);focusFinish=null;land()};
  addEventListener("scrollend",focusFinish,{once:true});
  focusTimer=setTimeout(focusFinish,900); /* scrollend 不支持时兜底 */
}
/* 锚点统一落焦：快捷栏/主菜单/跳过链接/回顶都走同一路 */
document.addEventListener("click",e=>{
  const a=e.target.closest&&e.target.closest('a[href^="#"]');
  if(!a)return;
  const id=a.getAttribute("href");
  if(id.length<2)return;
  const t=document.getElementById(id.slice(1));
  if(t){t.style.contentVisibility="visible";focusAfterScroll(t)} /* 锚点目标先解除 content-visibility */
});
/* 数字键仅 HUD 焦点内，忽略 repeat/composing/修饰键 */
hud.addEventListener("keydown",e=>{
  if(e.repeat||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
  const n=parseInt(e.key,10);
  if(n>=1&&n<=5){
    const a=hud.querySelector('.slot[data-slot="'+n+'"]');
    if(a){e.preventDefault();a.click();a.focus()}
  }
});

/* ---- 统一 rAF 33ms 节流：全景 75s 慢移 56px + 前景反向视差 + 海面焦散 ---- */
const bgPar=$("#bg-parallax"),fg=$("#fg-layer"),inner=$("#menu-inner"),cv=$("#sea-canvas"),ctx=cv.getContext("2d");
const skyCv=$("#sky-canvas"),skyCtx=skyCv?skyCv.getContext("2d"):null;
const fxCv=$("#fx-canvas"),fxCtx=fxCv?fxCv.getContext("2d"):null;
let skyW=0,skyH=0,fxW=0,fxH=0,particles=[];
const clouds=Array.from({length:5},(_,i)=>({x:(i*.173+.04)%1,y:.06+((i*37)%10)/10*.5,
  s:.7+((i*41)%10)/10*.9,sp:.004+((i*29)%10)/10*.006,seed:i*7+3}));
const flies=Array.from({length:26},(_,i)=>({x:(i*.61803)%1,y:.55+((i*43)%10)/10*.4,
  ph:i*2.399,sp:.5+((i*31)%10)/10*.7}));
function resizeFx(){
  if(skyCv){const w=Math.max(160,Math.round(skyCv.clientWidth/4)),h=Math.max(60,Math.round(skyCv.clientHeight/4));
    if(w!==skyW||h!==skyH){skyW=w;skyH=h;skyCv.width=w;skyCv.height=h}}
  if(fxCv){const w=Math.max(160,Math.round(fxCv.clientWidth/3)),h=Math.max(90,Math.round(fxCv.clientHeight/3));
    if(w!==fxW||h!==fxH){fxW=w;fxH=h;fxCv.width=w;fxCv.height=h}}
}
function drawSky(){
  if(!skyCtx)return;
  const dusk=root.classList.contains("dusk"),t=seaTime;
  skyCtx.clearRect(0,0,skyW,skyH);
  /* 像素云：方块台阶云，缓慢漂移，黄昏染粉橙 */
  for(const cl of clouds){
    const cw=skyW*.16*cl.s,ch=skyH*.16*cl.s,u=cw/8;
    const x=(((cl.x+t*cl.sp)%1.25)-.12)*skyW,y=cl.y*skyH;
    skyCtx.fillStyle=dusk?"rgba(255,170,150,.38)":"rgba(255,255,255,.5)";
    const rows=[[2+(cl.seed%2),0,3+(cl.seed%3)],[1,1,5+(cl.seed%3)],[0,2,7+(cl.seed%2)],[1+(cl.seed%3),3,4]];
    for(const r of rows)skyCtx.fillRect(x+r[0]*u,y+r[1]*u*.62,r[2]*u,u*.62+1);
    skyCtx.fillStyle=dusk?"rgba(120,60,90,.35)":"rgba(150,190,215,.45)";
    skyCtx.fillRect(x+u,y+3.4*u*.62,5*u,u*.3);
  }
}
function drawFx(dt){
  if(!fxCtx)return;
  fxCtx.clearRect(0,0,fxW,fxH);
  /* 萤火：黄昏才亮，全屏游走呼吸闪烁 */
  if(root.classList.contains("dusk")){
    fxCtx.globalCompositeOperation="lighter";
    for(const f of flies){
      const fx=(f.x+Math.sin(seaTime*f.sp+f.ph)*.025)*fxW;
      const fy=(f.y+Math.cos(seaTime*f.sp*.8+f.ph)*.04)*fxH;
      const tw=.5+.5*Math.sin(seaTime*2.2*f.sp+f.ph*3);
      fxCtx.globalAlpha=.12+tw*.8;fxCtx.fillStyle="#ffe98a";
      fxCtx.fillRect(fx,fy,2,2);
      fxCtx.globalAlpha*=.18;fxCtx.fillRect(fx-2,fy-2,6,6);
    }
    fxCtx.globalAlpha=1;fxCtx.globalCompositeOperation="source-over";
  }
  particles=particles.filter(p=>p.life>0);
  for(const p of particles){
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=55*dt;
    fxCtx.globalAlpha=Math.max(0,Math.min(1,p.life*2));
    fxCtx.fillStyle=p.col;fxCtx.fillRect(p.x,p.y,p.s,p.s);
  }
  fxCtx.globalAlpha=1;
}
addEventListener("pointerdown",e=>{
  if(!motionOn()||!fxCtx||scrollY>viewH)return;
  if(e.target.closest&&e.target.closest("a,button"))return; /* 按钮点击不撒粒子，免干扰 */
  const r=fxCv.getBoundingClientRect();
  const x=(e.clientX-r.left)/3,y=(e.clientY-r.top)/3;
  const cols=["#ffe14d","#8fe65a","#8fd8ff","#ffffff"];
  for(let i=0;i<14&&particles.length<90;i++){
    const a=Math.random()*6.28,v=14+Math.random()*38;
    particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-18,
      s:2+Math.random()*2.5,life:.55+Math.random()*.4,col:cols[i%4]});
  }
},{passive:true});
const coarse=matchMedia("(pointer: coarse)").matches;
let tx=0,ty=0,cx=0,cy=0;
let W=0,H=0,blobs=[],sprite=null,seaTime=0;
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
  const w=Math.max(160,Math.round(cv.clientWidth/3));
  const h=Math.max(90,Math.round(cv.clientHeight/3));
  if(w===W&&h===H&&blobs.length)return; /* 同尺寸跳过 */
  W=w;H=h;cv.width=W;cv.height=H;
  if(!blobs.length){
    /* 焦散分层均布：深度分位 + 黄金比横向散布，杜绝随机成团/顶部扎堆 */
    const n=innerWidth<760?26:44;
    blobs=Array.from({length:n},(_,i)=>{
      const d=Math.pow((i+.5)/n,1.25); /* 前景略密、远处稀疏 */
      return {x:(i*.61803+((i*37)%10)/90)%1,d,
        ph:(i*2.399)%6.28,sp:.35+((i*53)%10)/10*.8,drift:(((i*29)%10)/10-.5)*.012};
    });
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
let raf=0,running=false,lastT=0,lastFrame=0,heroVisible=true,panoTime=0;
function frame(now){
  if(!running)return;
  raf=requestAnimationFrame(frame);
  if(now-lastFrame<33)return; /* 33ms 节流合并所有层更新 */
  const dt=Math.min(.08,(now-lastT)/1000||.033);lastT=now;lastFrame=now;
  seaTime+=dt;panoTime+=dt; /* 累计时间：重启不跳变 */
  if(coarse){tx=Math.sin(now/1000*.3)*.5;ty=Math.cos(now/1000*.22)*.32}
  const k=1-Math.exp(-dt*5.5);
  cx+=(tx-cx)*k;cy+=(ty-cy)*k;
  const pan=Math.sin(panoTime/75*Math.PI*2)*28; /* 75s 全景慢移，全程 56px */
  bgPar.style.transform="translate3d("+(pan+cx*-18).toFixed(2)+"px,"+(cy*-7).toFixed(2)+"px,0)";
  if(fg)fg.style.transform="translate3d("+(-pan*.55+cx*24).toFixed(2)+"px,"+(cy*5).toFixed(2)+"px,0)"; /* 前景反向 */
  if(scrollY<viewH)
    inner.style.transform="translate3d("+(cx*6).toFixed(2)+"px,"+(cy*4).toFixed(2)+"px,0)";
  drawSea();drawSky();drawFx(dt);
}
function startLoop(){
  if(running||!motionOn()||!heroVisible||document.hidden)return;
  if(!sprite)makeSprite();
  resizeSea();resizeFx();
  running=true;lastT=performance.now();lastFrame=0;
  raf=requestAnimationFrame(frame);
}
function stopLoop(){running=false;cancelAnimationFrame(raf)}
function drawStaticSea(){
  if(!sprite)makeSprite();
  resizeSea();resizeFx();drawSea();drawSky();drawFx(0); /* 关动效保留静态海面+像素云一帧 */
}
function resetTransforms(){
  cx=cy=tx=ty=0;
  bgPar.style.transform="";inner.style.transform="";
  if(fg)fg.style.transform="";
}
function applyMotionState(){
  if(motionOn())startLoop();
  else{stopLoop();resetTransforms();drawStaticSea()}
}
if(!coarse)addEventListener("pointermove",e=>{
  if(!motionOn())return;
  tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
},{passive:true});
new IntersectionObserver(es=>es.forEach(en=>{
  heroVisible=en.isIntersecting;
  root.classList.toggle("hero-off",!heroVisible); /* 离屏暂停 splash/peek 动画并释放 will-change */
  if(heroVisible)startLoop();else stopLoop();
}),{threshold:.25}).observe($(".menu"));
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)stopLoop();else startLoop();
});
let rzT;
addEventListener("resize",()=>{
  clearTimeout(rzT);
  rzT=setTimeout(()=>{cacheOffsets();onScroll();resizeSea();resizeFx();if(!motionOn()){drawSea();drawSky()}},180);
},{passive:true});
addEventListener("load",()=>{
  cacheOffsets();onScroll();
  if(location.hash.length>1){
    const t=document.getElementById(location.hash.slice(1));
    if(t){t.style.contentVisibility="visible";requestAnimationFrame(()=>{t.scrollIntoView();cacheOffsets();onScroll()})}
  }
});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{cacheOffsets();onScroll()});
cacheOffsets();onScroll();setTimeout(()=>{cacheOffsets();onScroll()},400);
applyMotionState();
window.__licraftReady=true;clearTimeout(window.__licraftWatchdog); /* watchdog 解除 */
})();
