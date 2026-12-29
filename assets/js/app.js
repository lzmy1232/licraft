/* LiCraft 第四轮：统一 rAF 节流，离屏/隐藏/减动效停 */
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
let introEnding=false;
function endIntro(){
  if(!root.classList.contains("intro")||introEnding)return;
  introEnding=true;
  try{sessionStorage.setItem("licraft-intro","1")}catch(e){}
  const boot=document.querySelector(".boot");
  /* v231 手机闪修复：finish只翻状态类，boot拆除与warp-done解锁延后800ms，
     避免与萤火层恢复/动画解冻同帧拆层重绘（手机GPU分块跟不上即闪一下） */
  const finish=()=>{document.querySelectorAll("[inert]").forEach(el=>el.removeAttribute("inert"));root.classList.remove("intro","boot-leaving");root.classList.add("intro-done");
    setTimeout(()=>{root.classList.remove("warp-done");if(boot)boot.remove()},800)};
  if(!motionOn()||!boot){finish();return}
  /* v176 光圈扩散过渡：mask 圆孔自中心扩开露出海滩主页，pointer-events none 不挡首击 */
  const portal=document.createElement("div");portal.className="portal";portal.setAttribute("aria-hidden","true");
  portal.innerHTML="<i></i><i></i><i></i><b></b>";
  document.body.appendChild(portal);
  root.classList.add("boot-leaving","portal-warp");
  /* v229 摘层错帧：先摘portal/portal-warp，下一帧再finish恢复萤火层，
     避免动画结束+拆层+恢复画布同帧重绘闪白；portal此时已淡完不可见。
     v230 先加warp-done锁动画再摘portal-warp：否则menu-inner/bg-wrap的
     animation-name回退到boot-menu-in/boot-bg-in并从头重播（菜单opacity0
     消失一下、背景scale跳回1.07），即模糊结束闪消失，桌面手机都有。 */
  setTimeout(()=>{root.classList.add("warp-done");portal.remove();root.classList.remove("portal-warp");
    requestAnimationFrame(()=>requestAnimationFrame(finish))},2700);
}
if(root.classList.contains("intro")){
  document.querySelectorAll(".topbar,.menu-btns,#hud,.menu-corner-r").forEach(el=>el.setAttribute("inert","")); /* v240 开机+传送期键盘不盲达，finish才摘 */
  ["pointerdown","keydown","wheel","touchstart"].forEach(ev=>
    addEventListener(ev,endIntro,{once:true,passive:true}));
  const fill=$("#boot-fill"),pct=$("#boot-pct"),st=$("#boot-status");
  const stages=["生成地形…","加载区块…","点亮海滩…","唤醒世界…"];
  const t0=window.__licraftBootT0||performance.now();
  let lastV=-1;
  (function tick(now){const k=Math.min(1,(now-t0)/3100) /* v219 开机延长1秒，进度匀速 */;const v=Math.round(k*100);
    if(v!==lastV){lastV=v; /* v228 整数变化才写，少布局绘制，视觉一致 */
    if(fill)fill.style.clipPath="inset(0 "+(100-v)+"% 0 0)"; /* v240 零布局揭示，条纹不拉伸匀速不变 */if(pct)pct.textContent=v+"%";
    if(st)st.textContent=stages[Math.min(3,Math.floor(k*4))];}
    if(k<1&&root.classList.contains("intro")&&!introEnding)requestAnimationFrame(tick)})(t0);
  setTimeout(endIntro,Math.max(0,3300-(performance.now()-t0)));
}else{try{sessionStorage.setItem("licraft-intro","1")}catch(e){}}

/* ---- splash：固定定位句，随机一条 ---- */


/* ---- 黄昏状态机：busy / 失败可重试 / srcset 无条件装 / ?dusk 不落盘 ---- */
const btnDusk=$("#btn-daynight"),btnMotion=$("#btn-motion");
const labelDusk=$("#label-daynight"),labelMotion=$("#label-motion");
const duskImgs=[...document.querySelectorAll(".bg-dusk")];
let duskState="day"; /* day | loading | dusk */
function armDuskSources(){
  document.querySelectorAll("source[data-srcset]").forEach(s=>{s.srcset=saveData?s.dataset.srcset.split(",")[0].trim():s.dataset.srcset});
  duskImgs.forEach(img=>{img.style.display="";
    if(saveData){img.removeAttribute("srcset");img.src="assets/img/pano-dusk-1280.webp"}
    else{if(img.dataset.srcset)img.srcset=img.dataset.srcset;if(img.dataset.src)img.src=img.dataset.src}
  });
}
function restoreDaySources(){
  const pic=document.querySelector(".bg-pic");if(!pic)return;
  const s=pic.querySelector("source"),im=pic.querySelector(".bg-day");
  if(saveData){if(s)s.removeAttribute("srcset");if(im){im.removeAttribute("srcset");im.src=matchMedia("(max-width:1023px) and (orientation:portrait)").matches?"assets/img/mobile-day-540.webp":"assets/img/pano-day-1280.webp"}return}
  if(s&&s.dataset.daySrcset)s.srcset=s.dataset.daySrcset;
  if(im&&im.dataset.daySrc){if(im.dataset.daySrcset)im.srcset=im.dataset.daySrcset;im.src=im.dataset.daySrc}
}
function disarmDuskSources(){duskPromise=null; /* v219 修黄昏二次开启失效 */
  document.querySelectorAll("source[data-srcset]").forEach(s=>{s.removeAttribute("srcset")});
  duskImgs.forEach(img=>{img.removeAttribute("srcset");img.removeAttribute("src")});
}
let duskPromise=null,duskToken=0,duskGen=0;
function loadOneDusk(img,token){
  img.loading="eager";
  return new Promise(resolve=>{
    let settled=false;
    const done=ok=>{if(!settled){settled=true;resolve(ok&&token===duskToken)}};
    const timer=setTimeout(()=>done(img.complete&&img.naturalWidth>0),15000);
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
  disarmDuskSources();restoreDaySources();
}
const themeMeta=document.querySelector('meta[name="theme-color"]');
function syncThemeColor(on){if(themeMeta)themeMeta.setAttribute("content",on?"#2b1a33":"#07222e")} /* theme-color 随黄昏切换 */
function sayLive(t){var lv=document.getElementById("live-status");if(lv){lv.textContent="";setTimeout(function(){lv.textContent=t},30)}}
async function setDusk(on,persist,announce){ /* v236 播报由状态机直写，不再轮询猜标签 */
  const gen=++duskGen; /* 代次：旧 await 不得回滚新一轮加载（黄昏竞态） */
  if(duskState==="loading"){
    /* 加载中再点 = 取消 */
    cancelDuskLoad();duskState="day";
    btnDusk.removeAttribute("aria-busy");
    btnDusk.setAttribute("aria-pressed","false");
    btnDusk.setAttribute("aria-label","黄昏模式未开启，点击切换黄昏");btnDusk.title="切换黄昏模式";
    labelDusk.textContent="黄昏";syncThemeColor(false);root.classList.remove("dusk","dusk-pending");var lv=document.getElementById("live-status");if(lv)lv.textContent="已取消加载黄昏背景";
    if(persist)safeSet("licraft-dusk","0"); /* 取消也落盘，刷新不自动重试 */
    return;
  }
  if(on){
    duskState="loading";
    btnDusk.setAttribute("aria-busy","true");
    btnDusk.setAttribute("aria-label","取消加载黄昏背景");btnDusk.title="取消加载";
    labelDusk.textContent="取消";
    const ok=await loadDusk();
    if(gen!==duskGen)return; /* 已被取消/新一轮接管，旧结果作废 */
    btnDusk.removeAttribute("aria-busy");
    if(!ok){
      if(duskState!=="loading")return; /* 已取消，不回滚覆盖 */
      /* 失败回滚并允许重试 */
      duskState="day";duskPromise=null;
      disarmDuskSources();restoreDaySources();
      root.classList.remove("dusk","dusk-pending");
      btnDusk.setAttribute("aria-pressed","false");
      btnDusk.setAttribute("aria-label","黄昏背景加载失败，点击重试");
      btnDusk.title="黄昏背景加载失败，点击重试";
      labelDusk.textContent="重试";syncThemeColor(false);if(announce)sayLive("黄昏背景加载失败，可点击重试");
      return;
    }
    duskState="dusk";
  }else{
    duskState="day";restoreDaySources();const dg=duskGen;setTimeout(()=>{if(duskState==="day"&&dg===duskGen)disarmDuskSources()},1650) /* v232 过渡1.6s后才摘图，不硬切 */;
  }
  root.classList.toggle("dusk",on);
  root.classList.remove("dusk-pending");
  syncThemeColor(on);
  if(!motionOn())drawStaticSea(); /* 关动效切黄昏重画静态海 */
  btnDusk.setAttribute("aria-pressed",String(on));
  btnDusk.setAttribute("aria-label",on?"黄昏模式已开启，点击切换白天":"黄昏模式未开启，点击切换黄昏");
  btnDusk.title=on?"切换白天模式":"切换黄昏模式";
  labelDusk.textContent=on?"白天":"黄昏";
  if(persist)safeSet("licraft-dusk",on?"1":"0");
  if(announce)sayLive(on?"已切换黄昏模式":"已切换白天模式");
}
/* v160: 取消 hover 预载黄昏图，停留读标签不再白下载 */
btnDusk.addEventListener("click",()=>setDusk(duskState!=="dusk",true,true));
if(saveData&&root.classList.contains("dusk-pending")){root.classList.remove("dusk-pending");btnDusk.setAttribute("aria-pressed","false");btnDusk.setAttribute("aria-label","黄昏模式未开启，点击切换黄昏");btnDusk.title="切换黄昏模式";labelDusk.textContent="黄昏";syncThemeColor(false)}
else if(!root.classList.contains("dusk-pending")){btnDusk.setAttribute("aria-pressed","false");btnDusk.setAttribute("aria-label","黄昏模式未开启，点击切换黄昏");btnDusk.title="切换黄昏模式";labelDusk.textContent="黄昏";syncThemeColor(false)}
if(root.classList.contains("dusk-pending")&&!saveData){
  /* v240 首图已被内联脚本换成黄昏，直接置dusk态，不再叠第二层同图全屏合成；
     用户切白天再切回时才用第二层交叉淡入。?dusk不落盘。 */
  duskState="dusk";root.classList.add("dusk");root.classList.remove("dusk-pending");syncThemeColor(true);
  btnDusk.setAttribute("aria-pressed","true");btnDusk.setAttribute("aria-label","黄昏模式已开启，点击切换白天");btnDusk.title="切换白天模式";labelDusk.textContent="白天";
}

/* ---- 动效三态：auto 跟随系统 / on 开（覆盖 Save-Data）/ off 关；still 锁定 ---- */
const modeLabel=()=>({auto:"动效·自动（当前"+(motionOn()?"开":"关")+"），点击切换为"+(reducedMQ.matches||saveData?"开":"关"),on:"动效·开，点击切换为关",off:"动效·关，点击切换为跟随系统"});
const modeShort={auto:"自动",on:"开",off:"关"}; /* 标签改动效，状态看图标与 aria */
function syncMotion(){
  root.dataset.motion=mode;
  root.classList.toggle("no-motion",!motionOn());
  if(still){
    btnMotion.setAttribute("aria-label","动效：截图模式已锁定");
    btnMotion.title="动效：截图模式已锁定";
    btnMotion.setAttribute("aria-disabled","true");
    labelMotion.textContent="锁定";
    return;
  }
  btnMotion.setAttribute("aria-label",modeLabel()[mode]+(saveData&&mode!=="on"?"（省流量模式下默认关，手动开可覆盖）":""));
  btnMotion.title=modeLabel()[mode].split("，")[0];
  labelMotion.textContent=modeShort[mode];
}
btnMotion.addEventListener("click",()=>{
  if(still)return;
  mode=mode==="auto"?(reducedMQ.matches||saveData?"on":"off"):mode==="on"?"off":"auto";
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
let lastDocCheck=0;
function onScroll(){
  const nowMs=performance.now();
  if(nowMs-lastDocCheck>1000){lastDocCheck=nowMs;const dh=document.documentElement.scrollHeight-innerHeight;
  if(Math.abs(dh-docH)>2)cacheOffsets()} /* v219 高度1秒核一次，滚动不每帧量布局 */
  const y=scrollY,line=y+viewH*.45;
  let cur=0;secTops.forEach((t,i)=>{if(t<line)cur=i});
  if(y>=docH-2)cur=secs.length-1; /* 到底强制联系 */
  const show=y>viewH*.2||hud.contains(document.activeElement); /* HUD focus-within 不隐藏 */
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
function focusAfterScroll(t,detail){
  clearTimeout(focusTimer);
  if(focusFinish)removeEventListener("scrollend",focusFinish); /* 摘除旧监听 */
  const land=()=>{
    document.querySelectorAll(".anchor-focus").forEach(el=>el.classList.remove("anchor-focus"));
    if(detail===0)t.classList.add("anchor-focus");
    t.focus({preventScroll:true});
    t.addEventListener("blur",()=>t.classList.remove("anchor-focus"),{once:true});
  };
  if(!motionOn()){focusFinish=null;land();return}
  let done=false;
  focusFinish=()=>{if(done)return;done=true;removeEventListener("scrollend",focusFinish);focusFinish=null;land()};
  addEventListener("scrollend",focusFinish,{once:true});
  focusTimer=setTimeout(focusFinish,900); /* scrollend 不支持时兜底 */
  const cancel=()=>{if(done)return;done=true;clearTimeout(focusTimer);removeEventListener("scrollend",focusFinish);focusFinish=null};
  addEventListener("keydown",cancel,{once:true});addEventListener("pointerdown",cancel,{once:true,passive:true});
}
/* 锚点统一落焦：快捷栏/主菜单/跳过链接/回顶都走同一路 */
document.addEventListener("click",e=>{
  const a=e.target.closest&&e.target.closest('a[href^="#"]');
  if(!a)return;
  const id=a.getAttribute("href");
  if(id.length<2)return;
  const t=document.getElementById(id.slice(1));
  if(t){t.style.contentVisibility="visible";if(e.detail===0)focusAfterScroll(t,e.detail)} /* 锚点目标先解除 content-visibility */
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

/* ---- 统一 rAF 节流：全景 75s 慢移 56px + 海面焦散 ---- */
const bgPar=$("#bg-parallax"),inner=$("#menu-inner"),cv=$("#sea-canvas"),ctx=cv?cv.getContext("2d"):null;
const fxCv=$("#fx-canvas"),fxCtx=fxCv?fxCv.getContext("2d"):null;
let fxW=0,fxH=0,particles=[];
/* v199 萤火加量 3→8：只放左右两侧+底部，中间名字区（x .27-.73 / y .15-.65）禁入 */
const flies=Array.from({length:0} /* v200 萤火并入背景层 mega-fx */,(_,i)=>{
  const zone=i%3;let x,y;
  if(zone===0){x=.03+((i*37)%10)/10*.20;y=.30+((i*43)%10)/10*.55}       /* 左侧 */
  else if(zone===1){x=.77+((i*41)%10)/10*.20;y=.30+((i*47)%10)/10*.55}  /* 右侧 */
  else{x=.08+((i*53)%10)/10*.84;y=.74+((i*29)%10)/10*.20}               /* 底部 */
  return {x,y,ph:i*2.399,sp:.5+((i*31)%10)/10*.7};
});
function resizeFx(){
  if(fxCv){const w=Math.max(160,Math.round(fxCv.clientWidth/3)),h=Math.max(90,Math.round(fxCv.clientHeight/3));
    if(w!==fxW||h!==fxH){fxW=w;fxH=h;fxCv.width=w;fxCv.height=h}}
}
function drawFx(dt){
  if(!fxCtx)return;
  fxCtx.clearRect(0,0,fxW,fxH);
  /* 萤火：黄昏才亮，全屏游走呼吸闪烁 */
  if(root.classList.contains("dusk")){
    fxCtx.globalCompositeOperation="lighter";
    for(const f of flies){
      let fx=(f.x+Math.sin(seaTime*f.sp+f.ph)*.025)*fxW;
      let fy=(f.y+Math.cos(seaTime*f.sp*.8+f.ph)*.04)*fxH;
      /* v199 中间名字区禁入：漂进来就推到最近的边 */
      if(fx>fxW*.27&&fx<fxW*.73&&fy>fxH*.15&&fy<fxH*.65){
        if(fy>fxH*.52)fy=fxH*.68;else fx=(fx<fxW*.5?fxW*.24:fxW*.76);
      }
      const tw=.5+.5*Math.sin(seaTime*2.2*f.sp+f.ph*3);
      fxCtx.globalAlpha=.1+tw*.4;fxCtx.fillStyle="#ffe98a";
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
addEventListener("pointerdown",e=>{if(matchMedia("(pointer:coarse)").matches)return; /* v219 手机只走interact一层粒子 */ if(!e.target.closest||!e.target.closest("a,button,.logo"))return;
  if(!motionOn()||!fxCtx||scrollY>viewH)return;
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
  if(!cv)return;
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
  if(!ctx||!cv)return;ctx.clearRect(0,0,W,H);return; /* v186 去掉左下角点线 */
  const t=seaTime,dusk=root.classList.contains("dusk");
  ctx.clearRect(0,0,W,H);
  ctx.globalCompositeOperation="lighter";
  ctx.fillStyle=dusk?"#ffd9a0":"#bffcff";
  for(const b of blobs){
    const y=H*(.02+b.d*.94);
    const seaW=(W<H?.30:.30)-b.d*(W<H?.14:.10); /* v163 收窄避前景沙滩 */ /* 随深度收窄，不洒前景沙滩 */
    const rawX=((((b.x+t*b.drift)%1)+1)%1*seaW)*W+Math.sin(t*b.sp+b.ph)*(3+b.d*7)+Math.sin(t*.9+b.ph*2)*(2+b.d*6); /* v161 向岸漂移，前景位移更大 */
    const x=Math.min(rawX,seaW*W-12);
    /* 量化闪烁:3档硬切,方块簇拼焦散,不用柔光椭圆 */
    const tw=.25+.75*(.5+.5*Math.sin(t*b.sp*2+b.ph*2));
    const u=1+Math.round(b.d*1); /* v163 方块边长1-2(放大后约3-6px) */
    const n=2+Math.round(b.d*3);
    ctx.globalAlpha=(dusk?.34:.5)*(.35+b.d*.65)*tw; /* v163 核心更亮 */
    for(let k=0;k<n;k++){
      const ox=Math.round((x+((k*37+b.ph*10)%17-8)*(1+b.d))/4)*4;
      const oy=Math.round((y+((k*23)%7-3))/2)*2;
      const w=u; /* v163 方形闪点，不再横长矩形条 */
      ctx.fillRect(ox,oy,w,u);
    }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
}
let raf=0,running=false,lastT=0,lastFrame=0,heroVisible=true,panoTime=0;
function frame(now){
  if(!running)return;
  raf=requestAnimationFrame(frame);
  if(now-lastFrame<(coarse?100:33))return; /* v228 手机平移10fps足够，桌面33ms不变 */
  if(coarse&&(root.classList.contains("intro")||root.classList.contains("boot-leaving"))){lastT=now;lastFrame=now;return} /* v227 转场期停全景平移，遮罩下不可见 */
  const dt=Math.min(.08,(now-lastT)/1000||.033);lastT=now;lastFrame=now;
  seaTime+=dt;panoTime+=dt; /* 累计时间：重启不跳变 */
  if(coarse){tx=0;ty=0}
  const k=1-Math.exp(-dt*5.5);
  cx+=(tx-cx)*k;cy+=(ty-cy)*k;
  const panAmp=innerWidth<=760?8:24;const pan=Math.sin(panoTime/64*Math.PI*2)*panAmp; /* v164 手机振幅8保太阳入画 */
  bgPar.style.transform="translate3d("+(pan+cx*(innerWidth<=760?-6:-18)).toFixed(2)+"px,"+(cy*-7).toFixed(2)+"px,0)";
  /* 内容静止，只动背景，按钮不漂移 */
  if(particles.length)drawFx(dt); /* v219 sea已隐藏、flies为空，不再每帧空转clear */
}
function startLoop(){
  if(running||!motionOn()||!heroVisible||document.hidden)return;
  resizeSea();resizeFx();
  running=true;lastT=performance.now();lastFrame=0;
  raf=requestAnimationFrame(frame);
}
function stopLoop(){running=false;cancelAnimationFrame(raf)}
function drawStaticSea(){
  resizeSea();resizeFx();drawSea();particles.length=0;if(fxCtx)fxCtx.clearRect(0,0,fxW,fxH); /* 关动效只留静态海面 */
}
function resetTransforms(){
  cx=cy=tx=ty=0;
  bgPar.style.transform="";inner.style.transform="";if(cv)cv.style.transform="";
}
function applyMotionState(){
  if(motionOn())startLoop();
  else{stopLoop();resetTransforms();drawStaticSea()}
}
if(false&&!coarse)addEventListener("pointermove" /* v193 li关鼠标视差 */,e=>{
  if(!motionOn())return;
  tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
},{passive:true});
if("IntersectionObserver" in window)new IntersectionObserver(es=>es.forEach(en=>{
  heroVisible=en.isIntersecting;
  root.classList.toggle("hero-off",!heroVisible); /* 离屏暂停 splash/peek 动画并释放 will-change */
  if(heroVisible)startLoop();else stopLoop();
}),{threshold:0}).observe($(".menu"));
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)stopLoop();else startLoop();
});
let rzT,rzW=innerWidth;
addEventListener("resize",()=>{
  if(coarse&&innerWidth===rzW)return; /* v240 地址栏伸缩不触发全家桶，svh布局不变 */
  rzW=innerWidth;clearTimeout(rzT);
  rzT=setTimeout(()=>{cacheOffsets();onScroll();resizeSea();resizeFx();if(!motionOn())drawSea()},180);
},{passive:true});
addEventListener("load",()=>{
  cacheOffsets();onScroll();
  if(location.hash.length>1){
    const t=document.getElementById(location.hash.slice(1));
    if(t){t.style.contentVisibility="visible";requestAnimationFrame(()=>{if(Math.abs(scrollY-t.getBoundingClientRect().top-scrollY)<320)t.scrollIntoView();cacheOffsets();onScroll()}) /* v232 用户已滚走不拽回 */}
  }
});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{cacheOffsets();onScroll()});
cacheOffsets();onScroll();setTimeout(()=>{cacheOffsets();onScroll()},400);
applyMotionState();
window.__licraftReady=true;clearTimeout(window.__licraftWatchdog);root.classList.remove("js-watchdog");document.querySelectorAll(".topbar button.icon-btn").forEach(e=>{e.disabled=false;e.removeAttribute("aria-disabled")});syncMotion(); /* watchdog 解除并恢复慢网误禁用 */
})();

/* v128 aria-live */
(function(){var live=document.getElementById("live-status");if(!live)return;
function say(t){live.textContent="";setTimeout(function(){live.textContent=t},30)}
var d=document.getElementById("btn-daynight"),m=document.getElementById("btn-motion");
if(m)m.addEventListener("click",function(){if(document.documentElement.classList.contains("still"))return;setTimeout(function(){say("动效设置："+({auto:"自动（当前"+(document.documentElement.classList.contains("no-motion")?"关":"开")+"）",on:"开",off:"关"}[document.documentElement.dataset.motion||"auto"]))},60)});
})();

/* v138 HUD idle fade */
(function(){const h=document.querySelector('#hud');if(!h)return;let t;let lastWake=0;const arm=()=>{clearTimeout(t);t=setTimeout(()=>{var r=document.documentElement;if(!r.classList.contains('no-motion')&&!r.classList.contains('still'))h.classList.add('idle')},3000)};const wake=()=>{var n=Date.now();if(n-lastWake<250&&!h.classList.contains('idle'))return;lastWake=n;h.classList.remove('idle');arm()} /* v240 scroll churn节流 */;['scroll','touchstart','keydown','pointerdown'].forEach(e=>addEventListener(e,wake,{passive:true}));wake() /* v232 持续滚动不中途变暗 */})();


;(function(){var root=document.documentElement;if(!('IntersectionObserver' in window)||root.classList.contains('no-motion')||root.classList.contains('still'))return;var els=[].slice.call(document.querySelectorAll('.gui,.sign-wrap'));var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting)show(en.target)})},{threshold:0,rootMargin:'0px 0px -6% 0px'});function show(e){e.classList.add('in');io.unobserve(e)}els.forEach(function(e){var r=e.getBoundingClientRect();if(r.top<innerHeight*.92&&r.bottom>0)e.classList.add('in');else{e.classList.add('reveal');io.observe(e)}e.addEventListener('focusin',function(){show(e)},{once:true})});document.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a[href^="#"]');if(!a)return;var t=document.getElementById(a.hash.slice(1));if(t&&t.classList.contains('reveal'))show(t)})})();

/* v173 滚动视差：标题层随滚动轻微漂移，动效关时清零 */
;(function(){var root=document.documentElement;var secs=[].slice.call(document.querySelectorAll('.gui,.sign-wrap'));if(!secs.length)return;var tick=false;
function off(){return root.classList.contains('no-motion')||root.classList.contains('still')}
var pyCleared=false;function upd(){tick=false;if(off()||matchMedia('(pointer:coarse)').matches){if(!pyCleared){pyCleared=true;secs.forEach(function(s){s.style.removeProperty('--py');delete s.dataset.py})}return}pyCleared=false; /* v232 关再开动效视差恢复 */
var vh=innerHeight;secs.forEach(function(s){var r=s.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;
var c=(r.top+r.height/2-vh/2)/vh;var py=Math.max(-10,Math.min(10,-c*14));var v=py.toFixed(1)+'px';if(s.dataset.py!==v){s.dataset.py=v;s.style.setProperty('--py',v)}})}
addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});
var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(upd,150)},{passive:true});if(window.MutationObserver)new MutationObserver(upd).observe(root,{attributes:true,attributeFilter:['class']});upd()})();

/* v200 动态（萤火26只全在背景层 bg-wrap 内、柔光晕染融入背景，只放两边+下面，中间名字区禁入；无粒子点点/海浪/鼠标视差）：云漂/萤火/按钮波纹，单canvas限帧，可关 */
;(function(){var root=document.documentElement;var header=document.querySelector('header')||document.body;
var cv=document.createElement('canvas');cv.id='mega-fx';cv.setAttribute('aria-hidden','true');(document.querySelector('.bg-wrap')||header).appendChild(cv); /* v200 萤火在背景层 */
var ctx=cv.getContext('2d');if(!ctx)return;var W=0,H=0,raf=0,last=0,t0=performance.now();
var flies=[],clouds=[];var coarseFx=matchMedia('(pointer:coarse)').matches;
var glow=document.createElement('canvas');glow.width=glow.height=36;
(function(){var g=glow.getContext('2d');if(!g)return;var rg=g.createRadialGradient(18,18,0,18,18,18);
rg.addColorStop(0,'rgba(255,242,190,1)');rg.addColorStop(.35,'rgba(255,224,150,.32)');rg.addColorStop(1,'rgba(255,224,150,0)');
g.fillStyle=rg;g.fillRect(0,0,36,36)})(); /* v219 萤火光晕预渲染，不再每帧建渐变 */
function off(){return root.classList.contains('no-motion')||root.classList.contains('still')}
function resize(){var r=header.getBoundingClientRect();var sc=coarseFx?.5:1;
var w=Math.min(1600,Math.round(r.width*sc)),h=Math.round(r.height*sc);
if(w===W&&h===H&&flies.length)return; /* v219 尺寸未变不重建，地址栏伸缩不跳 */
var ow=W,oh=H;W=cv.width=w;H=cv.height=h;
if(flies.length&&ow&&oh){flies.forEach(function(f){f.x*=W/ow;f.y*=H/oh});clouds.forEach(function(c){c.x*=W/ow;c.y*=H/oh});return}
flies=[];for(var i=0;i<26;i++){var zone=i%3,fx0,fy0;
if(zone===0){fx0=W*(.02+Math.random()*.21);fy0=H*(.28+Math.random()*.58)}
else if(zone===1){fx0=W*(.77+Math.random()*.21);fy0=H*(.28+Math.random()*.58)}
else{fx0=W*(.05+Math.random()*.90);fy0=H*(.72+Math.random()*.24)}
flies.push({x:fx0,y:fy0,p:Math.random()*6.28,s:.4+Math.random()});}
clouds=[];for(var k=0;k<6;k++)clouds.push({x:Math.random()*W,y:20*sc+Math.random()*H*.22,w:(90+Math.random()*150)*sc,v:(4+Math.random()*7)*sc});}
function runningFx(){return !off()&&!document.hidden&&scrollY<=H/(coarseFx?.5:1)*.85&&!(coarseFx&&(root.classList.contains('intro')||root.classList.contains('boot-leaving')))} /* v226 转场期停萤火画布，显示不变 */
function draw(now){raf=0;if(!runningFx()){ctx.clearRect(0,0,W,H);return}
raf=requestAnimationFrame(draw);var frameMs=coarseFx?50:33;if(now-last<frameMs)return;
var dt=Math.min(.05,(now-last)/1000||.033);last=now;ctx.clearRect(0,0,W,H);
var dusk=root.classList.contains('dusk')||root.classList.contains('dusk-pending');
ctx.fillStyle=dusk?'rgba(255,200,175,.13)':'rgba(255,255,255,.22)';
var sc=coarseFx?.5:1;
clouds.forEach(function(c){c.x+=c.v*dt;if(c.x-c.w>W)c.x=-c.w;var x=c.x,y=c.y;
ctx.fillRect(x,y,c.w,14*sc);ctx.fillRect(x+18*sc,y-12*sc,c.w*.55,12*sc);ctx.fillRect(x+34*sc,y+14*sc,c.w*.4,10*sc);});
flies.forEach(function(f){f.p+=dt*f.s;var x=f.x+Math.sin(f.p*1.7)*26*sc,y=f.y+Math.cos(f.p*1.3)*18*sc;
if(f.x<W*.5&&f.y<H*.7)x=Math.min(x,W*.25);else if(f.x>=W*.5&&f.y<H*.7)x=Math.max(x,W*.75);else y=Math.max(y,H*.68); /* v236 钳制漂移，萤火不硬消失/不进名字区 */
var a=(dusk?.62:.3)*(.4+.6*Math.abs(Math.sin(f.p*2.2)));
ctx.globalAlpha=a;var gs=18*sc;ctx.drawImage(glow,x-gs/2,y-gs/2,gs,gs);
ctx.globalAlpha=a*.85;ctx.beginPath();ctx.arc(x,y,1.2*sc,0,6.29);ctx.fillStyle='rgba(255,246,210,1)';ctx.fill();});
ctx.globalAlpha=1;}
function startFx(){if(!raf&&runningFx()){last=0;raf=requestAnimationFrame(draw)}} /* v232 首帧即画，萤火不淡入空画布后弹出 */
var rzFx;addEventListener('resize',function(){clearTimeout(rzFx);rzFx=setTimeout(function(){resize();startFx()},150)},{passive:true});
var fxTick=false;addEventListener('scroll',function(){if(!fxTick){fxTick=true;requestAnimationFrame(function(){fxTick=false;startFx()})}},{passive:true});
document.addEventListener('visibilitychange',function(){if(!document.hidden)startFx()});
if(window.MutationObserver)new MutationObserver(startFx).observe(root,{attributes:true,attributeFilter:['class']});
resize();startFx();
/* 按钮波纹 */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.mc-btn');if(!b||off())return;
var r=b.getBoundingClientRect(),s=document.createElement('span');s.className='ripple';
var d=Math.max(r.width,r.height);s.style.width=s.style.height=d+'px';
s.style.left=(e.clientX-r.left-d/2)+'px';s.style.top=(e.clientY-r.top-d/2)+'px';b.appendChild(s);setTimeout(function(){s.remove()},650);});
})();

/* v208 互动拉满：点击粒子/拖拽挖掘/按钮卡片/生物食物/成就彩蛋（动效关全停，不改v207版式，无鼠标视差） */
;(function(){
var root=document.documentElement;
function off(){return root.classList.contains('no-motion')||root.classList.contains('still')}
var cv=document.createElement('canvas');cv.id='interact-fx';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
var ctx=cv.getContext('2d');if(!ctx)return;var W=0,H=0,parts=[],raf=0,last=0;var coarseFx=matchMedia('(pointer:coarse)').matches;
function resize(){if(innerWidth===W&&innerHeight===H&&W)return;W=innerWidth;H=innerHeight;var rs=coarseFx?.5:1;cv.width=Math.round(W*rs);cv.height=Math.round(H*rs);ctx.setTransform(rs,0,0,rs,0,0)} /* v236 手机粒子画布半分辨率 */ /* v232 地址栏伸缩后粒子坐标不偏移 */
var rzI;addEventListener('resize',function(){clearTimeout(rzI);rzI=setTimeout(resize,150)},{passive:true});resize();
var PALETTES={
  creeper:['#6cc349','#3c8527','#b6ff7a','#ffffff'],enderman:['#a64df0','#d8a6ff','#5b2a86','#ffffff'],
  sheep:['#ffffff','#f3e9d2','#ffb7d5','#8ee65a'],chicken:['#ffffff','#ffe14d','#ff8a5c','#ffd9a0'],
  apple:['#e63946','#ff8fa3','#6cc349','#ffffff'],cake:['#ff8fb8','#fff3e0','#e63946','#ffd9a0'],
  honey:['#f5b041','#ffe14d','#fff3c4','#ffffff'],carrot:['#f47c20','#ffb26b','#6cc349','#ffffff'],
  gold:['#ffe14d','#f5b041','#ffffff','#8ee65a'],sea:['#8fd8ff','#ffffff','#ffe14d','#8ee65a']};
function burst(x,y,palette,n,power){
  if(off()||!ctx)return;
  var cols=PALETTES[palette]||PALETTES.sea;n=n||16;power=power||1;
  if(coarseFx)n=Math.min(n,14);for(var i=0;i<n&&parts.length<(coarseFx?90:240);i++){
    var a=Math.random()*6.283,v=(60+Math.random()*190)*power;
    parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,s:3+Math.random()*5,
      life:.55+Math.random()*.55,t:0,col:cols[i%cols.length],rot:Math.random()*3.14,vr:(Math.random()-.5)*10});
  }
  cv.style.visibility='visible';if(!raf){last=performance.now();raf=requestAnimationFrame(draw)}
}
function draw(now){
  if(coarseFx&&now-last<33&&parts.length){raf=requestAnimationFrame(draw);return}
  raf=0;if(off()){parts=[];ctx.clearRect(0,0,W,H);return}
  var dt=Math.min(.05,(now-last)/1000||.016);last=now;ctx.clearRect(0,0,W,H);
  parts=parts.filter(function(p){return p.t<p.life});
  parts.forEach(function(p){
    p.t+=dt;p.vy+=520*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
    ctx.globalAlpha=Math.max(0,1-p.t/p.life);ctx.fillStyle=p.col;
    ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s);ctx.restore();
  });
  ctx.globalAlpha=1;
  if(parts.length)raf=requestAnimationFrame(draw);else{ctx.clearRect(0,0,W,H);cv.style.visibility='hidden'} /* v226 空闲隐藏粒子层 */
}
function fireworks(){
  if(off())return;
  var pals=['gold','creeper','enderman','apple','sea'];
  for(var i=0;i<5;i++)(function(k){setTimeout(function(){
    burst(W*(.18+.16*k),H*(.22+Math.random()*.25),pals[k],42,1.7);
  },k*180)})(i);
}
/* 成就提示（MC advancement 式） */
var toast=document.createElement('div');toast.className='mc-toast';toast.setAttribute('aria-live','polite');toast.setAttribute('aria-atomic','true');
toast.innerHTML='<b>成就达成！</b><span></span>';document.body.appendChild(toast);
var toastT=0;
function achieve(text,title){
  toast.querySelector('b').textContent=title||'成就达成！';
  toast.querySelector('span').textContent=text;
  toast.classList.add('show');clearTimeout(toastT);
  toastT=setTimeout(function(){toast.classList.remove('show')},2600);
}
function floatText(x,y,text,cls){
  if(off()||document.querySelectorAll('.float-xp,.float-heart').length>=12)return;
  var s=document.createElement('span');s.className=cls||'float-xp';s.setAttribute('aria-hidden','true');s.textContent=text;
  s.style.left=x+'px';s.style.top=y+'px';document.body.appendChild(s);
  setTimeout(function(){s.remove()},1200);
}
/* 生物/食物档案 */
var MOB={
  'mob-creeper':{pal:'creeper',line:'苦力怕：嘶——别靠太近！'},
  'mob-enderman':{pal:'enderman',line:'末影人：别盯着我看。'},
  'mob-sheep':{pal:'sheep',line:'羊：咩~'},
  'mob-chicken':{pal:'chicken',line:'鸡：咯咯哒！'},
  'food-apple':{pal:'apple',line:'苹果：+4 饱食度'},
  'food-cake':{pal:'cake',line:'蛋糕：派对时间！'},
  'food-honey':{pal:'honey',line:'蜂蜜瓶：甜甜的~'},
  'food-carrot':{pal:'carrot',line:'胡萝卜：咔嚓！'}};
function mobOf(el){
  if(!el||!el.classList)return null;
  for(var k in MOB)if(el.classList.contains(k))return k;
  return null;
}
var combo=0,comboT=0,creeperHits=0,logoHits=0,avatarHits=0,seen={};
function pop(el,cls){if(!el||off())return;if(el.classList.contains(cls)){el.classList.remove(cls);void el.offsetWidth}el.classList.add(cls);
  clearTimeout(el._popT);el._popT=setTimeout(function(){el.classList.remove(cls)},900)}
document.addEventListener('dragstart',function(e){if(e.target.closest&&e.target.closest('img,.ui-mob'))e.preventDefault()}); /* v240 只禁拖图，链接文字可拖 */ /* v236 原生拖图不劫持挖掘 */
/* 全站点击：粒子+连击；生物食物专属 */
var tapStart=null;
document.addEventListener('pointerdown',function(e){if(e.pointerType==='touch'){tapStart={x:e.clientX,y:e.clientY,t:performance.now(),target:e.target};return}handleTap(e)},{passive:true});
document.addEventListener('pointerup',function(e){if(e.pointerType!=='touch'||!tapStart)return;var dx=e.clientX-tapStart.x,dy=e.clientY-tapStart.y;if(dx*dx+dy*dy<144&&performance.now()-tapStart.t<600)handleTap({clientX:e.clientX,clientY:e.clientY,button:0,target:tapStart.target});tapStart=null},{passive:true});
document.addEventListener('pointercancel',function(){tapStart=null},{passive:true});
function handleTap(e){
  if(off()||e.button>0)return;
  var mobEl=e.target.closest&&e.target.closest('.ui-mob');
  var key=mobOf(mobEl);
  var btn=e.target.closest&&e.target.closest('.mc-btn,.sign-btn,.slot,.icon-btn');
  burst(e.clientX,e.clientY,key?MOB[key].pal:(btn?'gold':'sea'),key?22:(btn?18:12),key?1.15:1);
  combo++;clearTimeout(comboT);comboT=setTimeout(function(){combo=0},1400);
  if(combo===10){achieve('连击 x10，手速拉满！');fireworks()}
  else if(combo>0&&combo%5===0)floatText(e.clientX,e.clientY-24,'连击 x'+combo);
  if(key){
    pop(mobEl,'mob-pop');floatText(e.clientX,e.clientY-30,'♥','float-heart');
    if(!seen[key]){seen[key]=1;achieve(MOB[key].line,'新发现！')}
    else floatText(e.clientX,e.clientY-54,MOB[key].line.split('：')[1]||'');
    if(key==='mob-creeper'&&mobEl.classList.contains('ui-mob-title')){
      creeperHits++;
      if(creeperHits>=3){creeperHits=0;burst(e.clientX,e.clientY,'creeper',70,2.1);
        document.body.classList.remove('screen-shake');void document.body.offsetWidth;document.body.classList.add('screen-shake');
        clearTimeout(window.__licraftShakeT);window.__licraftShakeT=setTimeout(function(){document.body.classList.remove('screen-shake')},500);
        achieve('苦力怕爆炸了！（无伤）')}
    }
  }
  if(btn){pop(btn,'btn-pop');floatText(e.clientX,e.clientY-26,'+1 XP')}
}
/* 按住拖拽 = 挖掘轨迹（不是鼠标视差，背景不动） */
var dragging=false,lastTrail=0;
addEventListener('pointerdown',function(e){dragging=e.pointerType!=='touch'&&e.button===0&&e.isPrimary},{passive:true}); /* v219 触摸滚动不喷挖掘粒子 */
addEventListener('pointerup',function(){dragging=false},{passive:true});
addEventListener('pointercancel',function(){dragging=false},{passive:true});
addEventListener('blur',function(){dragging=false});
addEventListener('pointermove',function(e){
  if(!dragging||off())return;
  if(!(e.buttons&1)){dragging=false;return} /* v232 窗外松手不卡挖掘状态 */
  var now=performance.now();if(now-lastTrail<45)return;lastTrail=now;
  burst(e.clientX,e.clientY,'gold',3,.45);
},{passive:true});
/* v237 技能卡丝滑倾斜：目标值+阻尼插值跟随，离开平滑回正，不跳变 */
if(matchMedia('(pointer:fine)').matches){
  document.querySelectorAll('.inv-slot').forEach(function(card){
    var amp=1.6,tx=0,ty=0,cx=0,cy=0,raf=0,inside=false,rect=null;
    function loop(){
      cx+=(tx-cx)*.18;cy+=(ty-cy)*.18;
      card.style.setProperty('--ry',(cx*amp).toFixed(3)+'deg');
      card.style.setProperty('--rx',(cy*amp).toFixed(3)+'deg');
      if(!off()&&(Math.abs(tx-cx)>.001||Math.abs(ty-cy)>.001)){raf=requestAnimationFrame(loop)} /* v240 收敛即停，静止悬停零写入 */
      else{raf=0;card.classList.remove('tilting');card.style.removeProperty('--rx');card.style.removeProperty('--ry')}
    }
    function kick(){if(!raf)raf=requestAnimationFrame(loop)}
    card.addEventListener('pointerenter',function(){rect=card.getBoundingClientRect()},{passive:true});
    card.addEventListener('pointermove',function(e){
      if(off())return;inside=true;
      var r=rect||(rect=card.getBoundingClientRect()); /* v240 缓存rect，不每事件布局读 */
      tx=((e.clientX-r.left)/r.width-.5);ty=(.5-(e.clientY-r.top)/r.height);
      card.classList.add('tilting');kick();
    },{passive:true});
    card.addEventListener('pointerleave',function(){inside=false;rect=null;tx=0;ty=0;kick()},{passive:true});
  });
}
document.addEventListener('click',function(e){
  if(off())return;
  var card=e.target.closest&&e.target.closest('.inv-slot,.p-rows li,.skill-line');
  if(card&&!(e.target.closest&&e.target.closest('a'))){pop(card,'card-pop');floatText(e.clientX,e.clientY-24,'+2 XP')}
},{passive:true});
/* 彩蛋：点名字5次 / 点头像 / 双击首屏 / 键盘 licraft */
var logo=document.querySelector('.logo-wrap');
if(logo)logo.addEventListener('click',function(e){
  if(off())return;logoHits++;burst(e.clientX,e.clientY,'sea',18,1.1);
  if(logoHits>=5){logoHits=0;fireworks();achieve('LiCraft! 你发现了隐藏彩蛋');
    root.classList.add('name-party');clearTimeout(window.__licraftPartyT);window.__licraftPartyT=setTimeout(function(){root.classList.remove('name-party')},3000)}
  else floatText(e.clientX,e.clientY-30,'名字 x'+logoHits+'/5');
});
var avatar=document.querySelector('.avatar-slot');
if(avatar)avatar.addEventListener('click',function(e){
  if(off())return;avatarHits++;pop(avatar,'avatar-spin');
  burst(e.clientX,e.clientY,'apple',20,1.1);floatText(e.clientX,e.clientY-30,'♥','float-heart');
  if(avatarHits===5)achieve('头像转起来了！');
});
var menu=document.querySelector('.menu');
if(menu)menu.addEventListener('dblclick',function(e){
  if(off()||(e.target.closest&&e.target.closest('a,button')))return;
  burst(e.clientX,e.clientY,'gold',46,1.8);achieve('双击烟花！');
});
var typed='',typedT=0;
addEventListener('keydown',function(e){
  if(e.repeat||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.key.length!==1)return;
  var now=performance.now();if(now-typedT>2500)typed='';typedT=now;
  typed=(typed+e.key.toLowerCase()).slice(-7);
  if(typed==='licraft'){typed='';if(!off())fireworks();achieve('输入 licraft，世界为你点亮！')}
});
addEventListener('blur',function(){typed=''});
window.__licraftInteract={burst:burst,fireworks:fireworks,achieve:achieve};
})();
/* v239 在线简历点击转场（li）：MC加载式遮罩+进度条，再进简历页；修饰键/中键/减动效直达 */
(function(){
  var root=document.documentElement,going=false,prefetched=false;
  function prefetchResume(){if(prefetched)return;prefetched=true;var l=document.createElement('link');l.rel='prefetch';l.href='resume.html';document.head.appendChild(l)}
  document.addEventListener('pointerover',function(e){if(e.target.closest&&e.target.closest('a[href="resume.html"]'))prefetchResume()},{passive:true});
  document.addEventListener('focusin',function(e){if(e.target.closest&&e.target.closest('a[href="resume.html"]'))prefetchResume()});
  addEventListener('pageshow',function(e){if(e.persisted){going=false;root.classList.remove('resume-leaving');document.querySelectorAll('.resume-warp').forEach(function(o){o.remove()})}}); /* v240 bfcache返回不锁死 */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href="resume.html"]');
    if(!a||going||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(root.classList.contains('no-motion')||root.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    e.preventDefault();going=true;prefetchResume();var lv=document.getElementById('live-status');if(lv)lv.textContent='正在打开简历';
    var ov=document.createElement('div');ov.className='resume-warp';ov.setAttribute('aria-hidden','true');
    ov.innerHTML='<div class="resume-warp-box"><p>正在打开简历</p><div class="resume-warp-bar"><i></i></div></div>';
    document.body.appendChild(ov);root.classList.add('resume-leaving');
    requestAnimationFrame(function(){requestAnimationFrame(function(){ov.classList.add('on')})});
    setTimeout(function(){location.href='resume.html'},680);
  });
})();
