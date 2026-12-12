/* Background music + game-show sounds – drop-in, self-contained, 100% original (synthesized in code).
   No audio files, no changes to your site. Add before </body>:   <script src="music.js"></script>

   Optional controls (call from your own code whenever you want):
     Music.mode("calm")            relaxed ambient music (default)
     Music.mode("tension")         tense, pulsing "question" music
     Music.sfx.correct()           bright rising "correct answer" jingle
     Music.sfx.wrong()             low falling "wrong answer" buzz
     Music.sfx.lock()              deep "final answer locked" hit
     Music.sfx.tick()              single countdown tick
     const stop = Music.sfx.countdown(30, secondsLeft => {...}, () => {...})   // ticks each second
     Music.start() / Music.stop()  turn music on/off (same as the button)
   Sound effects only play while the sound button is ON (🔊).

   On the quiz page these happen AUTOMATICALLY (it watches #play, #opts, #tm): tense music during questions,
   lock / correct / wrong sounds, and countdown ticks. Turn that off with  window.MUSIC_AUTO=false  before the script. */
(function(){
 if(window.__bgMusicLoaded)return;window.__bgMusicLoaded=true;
 function boot(){
  /* ----- button + styles (injected automatically) ----- */
  const st=document.createElement("style");
  st.textContent="#bgmus{position:fixed;bottom:16px;left:16px;z-index:2147483000;width:48px;height:48px;border-radius:50%;"+
   "border:2px solid var(--line,#7c4dff);background:var(--panel,#1a1030);color:var(--pri,#c9a7ff);font-size:22px;line-height:1;"+
   "display:grid;place-items:center;box-shadow:0 0 14px var(--glow,rgba(124,77,255,.5));padding:0;cursor:pointer}"+
   "#bgmus.wait{animation:bgmuspulse 1.6s infinite}"+
   "@keyframes bgmuspulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}";
  document.head.appendChild(st);
  const btn=document.createElement("button");
  btn.id="bgmus";btn.title="تشغيل / إيقاف الموسيقى";btn.setAttribute("aria-label","الموسيقى");btn.textContent="🔇";
  document.body.appendChild(btn);

  /* ----- audio engine (synthesized, no files) ----- */
  const CH=[[146.83,220,261.63,349.23],[116.54,174.61,233.08,293.66],[130.81,196,261.63,329.63],[110,164.81,220,277.18]],
   BL=[587.33,698.46,783.99,880,1046.5],
   PULSE=[73.42,73.42,87.31,73.42,65.41,73.42,98,87.31];           /* tension bass pattern */
  let ctx,master,fx,tp,tb,tt,ci=0,si=0,playing=false,curMode="calm";
  function init(){ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;
   const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1800;
   const d=ctx.createDelay(1);d.delayTime.value=.42;const fb=ctx.createGain();fb.gain.value=.38;
   const dl=ctx.createBiquadFilter();dl.type="lowpass";dl.frequency.value=1500;
   fx=ctx.createGain();fx.connect(lp);lp.connect(master);fx.connect(d);d.connect(dl);dl.connect(fb);fb.connect(d);dl.connect(master);master.connect(ctx.destination)}
  function tone(f,t,dur,type,vol,att){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.linearRampToValueAtTime(0,t+dur);
   o.connect(g);g.connect(fx);o.start(t);o.stop(t+dur+.1)}
  const live=()=>playing&&ctx&&ctx.state==="running";

  /* calm ambient */
  function chord(){if(!live())return;const t=ctx.currentTime,c=CH[ci++%CH.length];
   c.forEach(f=>{tone(f,t,10,"sine",.07,3);tone(f*1.003,t,10,"triangle",.025,3.5)});tone(c[0]/2,t,10,"sine",.06,3)}
  function bell(){if(!playing||!ctx)return;
   if(live()&&curMode==="calm"){const f=BL[Math.random()*BL.length|0],t=ctx.currentTime+.05;
    [[f,.05],[f*2.76,.015]].forEach(([fr,v])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.value=fr;
     g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+5);
     o.connect(g);g.connect(fx);o.start(t);o.stop(t+5.2)})}
   tb=setTimeout(bell,3500+Math.random()*4500)}

  /* tense "question" music: low pulsing bass + dark cluster pad + occasional high shimmer */
  function pulse(){if(!live())return;const t=ctx.currentTime+.02,f=PULSE[si%PULSE.length];
   tone(f,t,.55,"triangle",.14,.02);tone(f*2,t,.3,"sine",.04,.01);
   if(si%8===0){tone(146.83,t,4.6,"sine",.04,1.6);tone(155.56,t,4.6,"sine",.03,1.6);tone(220,t,4.6,"triangle",.015,1.8)}
   if(si%8===5)tone(PULSE[si%PULSE.length]*16,t,.5,"sine",.012,.02);
   si++}

  function runMode(){
   clearInterval(tp);clearTimeout(tb);clearInterval(tt);
   if(curMode==="tension"){si=0;pulse();tt=setInterval(pulse,520)}
   else{chord();tp=setInterval(chord,8000);tb=setTimeout(bell,2500)}}

  function want(){try{return localStorage.getItem("kq_music")!=="off"}catch(e){return true}}
  function save(v){try{localStorage.setItem("kq_music",v?"on":"off")}catch(e){}}
  function ui(){btn.textContent=playing?"🔊":"🔇";btn.classList.toggle("wait",!playing&&want())}
  async function start(){if(playing)return;playing=true;ui();
   try{
    if(!ctx)init();
    await ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(.45,ctx.currentTime,.8);
    runMode();
   }catch(e){console.warn("[music] could not start:",e);playing=false;ui();btn.title="تعذر تشغيل الموسيقى: "+((e&&e.message)||e)}}
  function stop(){playing=false;clearInterval(tp);clearTimeout(tb);clearInterval(tt);
   if(ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.3);setTimeout(()=>{if(!playing)ctx.suspend()},1200)}
   ui()}
  function mode(m){if(m!=="calm"&&m!=="tension")return curMode;
   if(m===curMode)return curMode;curMode=m;
   if(live()){
    /* fade out whatever is ringing from the previous mode, then start the new one */
    master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(.05,ctx.currentTime,.15);
    setTimeout(()=>{if(!playing)return;master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(.45,ctx.currentTime,.4);runMode()},450)}
   return curMode}

  /* ----- sound effects (only while sound is ON) ----- */
  function slide(f1,f2,t,dur,type,vol){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
   o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.03);g.gain.linearRampToValueAtTime(0,t+dur);
   o.connect(g);g.connect(fx);o.start(t);o.stop(t+dur+.1)}
  const sfx={
   correct(){if(!live())return;const t=ctx.currentTime+.02;
    [523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>{tone(f,t+i*.11,.9,"triangle",.14,.01);tone(f*2,t+i*.11,.5,"sine",.04,.01)});
    [523.25,659.25,783.99,1046.5].forEach(f=>tone(f,t+.55,1.6,"sine",.07,.02))},
   wrong(){if(!live())return;const t=ctx.currentTime+.02;
    slide(196,98,t,.9,"sawtooth",.13);slide(207.65,92,t,.9,"sawtooth",.1);tone(65.41,t,1.1,"sine",.18,.02)},
   lock(){if(!live())return;const t=ctx.currentTime+.02;
    tone(55,t,1.6,"sine",.3,.01);tone(110,t,1.2,"triangle",.12,.01);slide(300,60,t,.5,"sine",.1)},
   tick(hi){if(!live())return;const t=ctx.currentTime+.01;tone(hi?1568:1175,t,.07,"square",.04,.004)},
   countdown(sec,onTick,onEnd){let n=sec,alive=true;
    const step=()=>{if(!alive)return;if(onTick)onTick(n);if(n<=0){alive=false;sfx.lock();if(onEnd)onEnd();return}
     sfx.tick(n<=5);n--;setTimeout(step,1000)};
    step();return()=>{alive=false}}};

  btn.onclick=()=>{if(playing){stop();save(false)}else{start();save(true)}};
  const first=e=>{["click","touchend","keydown"].forEach(t=>document.removeEventListener(t,first,true));
   if(want()&&!(e.target&&e.target.closest&&e.target.closest("#bgmus")))start()};
  ["click","touchend","keydown"].forEach(t=>document.addEventListener(t,first,true));
  document.addEventListener("visibilitychange",()=>{if(!playing||!ctx)return;
   if(document.hidden)ctx.suspend();else ctx.resume()});
  ui();
  window.Music={start,stop,mode,sfx};

  /* ----- AUTO-INTERACTION with the quiz page (no code changes needed on your site) -----
     Watches the quiz's own elements (#play, #opts, #tm, .opt classes) and reacts by itself:
       question screen  -> tense music        other screens -> calm music
       answer picked    -> "lock" hit         correct answer -> jingle      wrong / time out -> buzz
       last 8 seconds   -> countdown ticks
     If those elements don't exist on the page, nothing happens (safe). Disable with: window.MUSIC_AUTO=false */
  (function auto(){
   if(window.MUSIC_AUTO===false)return;
   const G=id=>document.getElementById(id),M=()=>window.Music,play=G("play"),opts=G("opts"),tm=G("tm");
   if(!play||!opts)return;
   const showing=()=>!play.classList.contains("hide");
   let lastShow=null;
   const syncMode=()=>{const v=showing();if(v===lastShow)return;lastShow=v;M().mode(v?"tension":"calm")};
   new MutationObserver(syncMode).observe(play,{attributes:true,attributeFilter:["class"]});
   syncMode();
   let answered=false,locked=false;
   new MutationObserver(muts=>{
    if(muts.some(m=>m.type==="childList")){answered=false;locked=false;lastT=null;return}      /* new question */
    const sel=opts.querySelector(".opt.sel"),bad=opts.querySelector(".opt.bad"),ok=opts.querySelector(".opt.ok");
    if(sel&&!locked&&!bad&&!ok){locked=true;M().sfx.lock()}
    if(!answered&&(bad||ok)){answered=true;
     if(bad)M().sfx.wrong();else if(ok&&sel)M().sfx.correct();else M().sfx.wrong()}             /* ok without a pick = time ran out */
   }).observe(opts,{childList:true,attributes:true,attributeFilter:["class"],subtree:true});
   let lastT=null;
   if(tm)new MutationObserver(()=>{const n=parseInt(tm.textContent,10);
    if(isNaN(n)||n===lastT)return;lastT=n;if(n>=1&&n<=8&&!locked)M().sfx.tick(n<=5)
   }).observe(tm,{childList:true,characterData:true,subtree:true});
  })();
 }
 if(document.body)boot();else document.addEventListener("DOMContentLoaded",boot);
})();
