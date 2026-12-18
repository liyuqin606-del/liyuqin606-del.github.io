/* Optical surfaces and interaction. No remote shaders, image assets or libraries. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const root=document.documentElement;
  const fine=matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const ease='cubic-bezier(.19,.83,.24,1)';
  const start=(el,keys,ms=420,wait=0)=>{
    if(!el||motion.matches||!el.animate)return;
    return el.animate(keys,{duration:ms,easing:ease,delay:wait,fill:'backwards'});
  };

  // Encode a rounded glass edge as a normal map. The interior has no distortion.
  // Only the narrow navigation and playback surfaces need a live backdrop sample.
  const ns='http://www.w3.org/2000/svg';
  function lensStrip(el,id){
    if(!window.SVGFEDisplacementMapElement||!window.ResizeObserver||
       !CSS.supports('backdrop-filter','url("#x") blur(4px)')||!window.chrome)return;
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('width',0);svg.setAttribute('height',0);
    svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden';
    svg.setAttribute('aria-hidden','true');
    svg.innerHTML='<defs><filter id="bend-'+id+'" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'+
      '<feImage result="normal" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="normal" scale="28" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
    document.body.append(svg);
    const texture=svg.querySelector('feImage');
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    if(!ctx)return;
    function rebuild(){
      const w=el.offsetWidth,h=el.offsetHeight;
      if(w<2||h<2||w===c.width&&h===c.height)return;
      c.width=w;c.height=h;
      const data=ctx.createImageData(w,h), r=h*.5;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=x+.5,v=y+.5;
        const nx=u-Math.min(w-r,Math.max(r,u)),ny=v-r;
        const len=Math.hypot(nx,ny)||1;
        const a=Math.max(0,Math.min(1,(len-.5*r)/(.5*r)));
        const amount=(a*a*(3-2*a))*108/len;
        const n=(x+y*w)*4;
        data.data[n]=128-nx*amount;data.data[n+1]=128-ny*amount;
        data.data[n+2]=128;data.data[n+3]=255;
      }
      ctx.putImageData(data,0,0);
      texture.setAttribute('href',c.toDataURL());
      el.style.setProperty('--rays','url("#bend-'+id+'")');
    }
    new ResizeObserver(rebuild).observe(el);
  }
  all('.navigation,.instrument,.readerbar nav.liquid').forEach(lensStrip);
  // Follow the light source smoothly. Drawing stops when the reflection settles.
  all('.liquid,.drop').forEach(el=>{
    let x=.26,y=.04,tx=x,ty=y,frame=0;
    function render(){
      frame=0;x+=.22*(tx-x);y+=.22*(ty-y);
      el.style.setProperty('--mx',(x*100).toFixed(2)+'%');
      el.style.setProperty('--my',(y*100).toFixed(2)+'%');
      if(Math.abs(x-tx)+Math.abs(y-ty)>.002&&!motion.matches)frame=requestAnimationFrame(render);
    }
    function track(u,v){
      tx=u;ty=v;
      if(!frame&&!motion.matches)frame=requestAnimationFrame(render);
    }
    el.addEventListener('pointermove',e=>{
      if(!fine.matches||motion.matches)return;
      const box=el.getBoundingClientRect();
      track((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
    });
    el.addEventListener('pointerleave',()=>track(.26,.04));
  });

  // A critically damped translation with a softer, coupled width response.
  // The selection stretches during travel and retains its velocity on reversal.
  function tracker(group){
    const shade=document.createElement('i');
    shade.className='meniscus';shade.setAttribute('aria-hidden','true');
    group.prepend(shade);
    const links=group.matches('.resources,.social'), toggle=group.matches('.order');
    const reader=group.matches('.readerbar nav');
    let cursor=null,focus=null,active=null,frame=0,last=0,showing=false;
    const state=[0,0,0,0],delta=[0,0,0,0],goal=[0,0,0,0];
    function paint(){
      const [x,y,w,h]=state;
      const stretch=motion.matches?0:Math.min(Math.abs(delta[0])/2100,.18);
      shade.style.width=Math.max(1,w)+'px';shade.style.height=Math.max(1,h)+'px';
      shade.style.transform='translate3d('+(x-w/2)+'px,'+(y-h/2)+'px,0) scale('+(1+stretch)+','+(1-.43*stretch)+')';
    }
    function advance(now){
      const elapsed=Math.max(.001,((now-last)||16.67)/1000);
      const dt=Math.min(.031,elapsed);
      last=now;frame=0;
      let drift=0;
      for(let i=0;i<4;i++){
        const d=goal[i]-state[i];
        if(reader){
          // Use the elapsed time even when glass compositing skips frames.
          // Exact critically damped motion keeps velocity through reversals.
          const rate=i<2?26:30,decay=Math.exp(-rate*elapsed);
          const travel=(delta[i]-rate*d)*elapsed;
          state[i]=goal[i]+(travel-d)*decay;
          delta[i]=(delta[i]-rate*travel)*decay;
        }else{
          const k=i<2?355:452,b=i<2?29:31;
          delta[i]+=(k*d-b*delta[i])*dt;
          state[i]+=delta[i]*dt;
        }
        drift+=Math.abs(d)+Math.abs(delta[i])*.05;
      }
      paint();
      if(drift>.09&&!motion.matches)frame=requestAnimationFrame(advance);
      else {state.splice(0,4,...goal);delta.fill(0);paint()}
    }
    function update(snap=false){
      const next=toggle?group.querySelector('[aria-pressed=true]'):
        cursor||focus||group.querySelector('[aria-current]');
      if(!next||!next.getClientRects().length){
        shade.style.opacity='0';showing=false;shade.removeAttribute('data-on');active=null;return;
      }
      const base=group.getBoundingClientRect(), b=next.getBoundingClientRect();
      const pad=links?Math.min(10,innerWidth*.024):0;
      goal[0]=b.left+b.width*.5-base.left;goal[1]=b.top+b.height*.5-base.top;
      goal[2]=b.width+pad*2;goal[3]=b.height+(links?2:0);
      if(snap||!showing||motion.matches){
        delta.fill(0);state.splice(0,4,...goal);
        if(!motion.matches&&!reader){state[2]*=.78;state[3]*=.86}
        paint();
      }
      active=next;showing=true;
      shade.style.opacity='1';shade.dataset.on=next.id||next.hash||'';
      if(!snap&&!motion.matches&&!frame){last=performance.now();frame=requestAnimationFrame(advance)}
    }
    group.querySelectorAll('a,button').forEach(el=>{
      el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){cursor=el;update()}});
      el.addEventListener('pointerdown',()=>{cursor=el;update()});
      el.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){cursor=null;update()}});
      el.addEventListener('focus',()=>{if(el.matches(':focus-visible')){if(reader)cursor=null;focus=el;update()}});
      el.addEventListener('blur',()=>{focus=null;update()});
    });
    group.addEventListener('pointerleave',()=>{cursor=null;update()});
    group.addEventListener('pointercancel',()=>{cursor=null;update()});
    if(!links){
      new MutationObserver(changes=>{
        if(changes.some(c=>c.oldValue!==c.target.getAttribute(c.attributeName)))update();
      }).observe(group,{attributes:true,attributeOldValue:true,attributeFilter:['aria-current','aria-pressed'],subtree:true});
    }
    // Reflow is not a selection change. Re-align before paint, including history restores.
    const align=()=>update(reader);
    if('ResizeObserver'in window)new ResizeObserver(()=>{if(active||!links)align()}).observe(group);
    document.fonts.ready.then(align);
    window.addEventListener('resize',align,{passive:true});
    if(reader)window.addEventListener('pageshow',e=>{
      if(e.persisted){cursor=null;focus=group.querySelector('a:focus-visible');align()}
    });
    align();
  }
  all('.navigation,.instrument,.readerbar nav.liquid,.social,.resources,.order').forEach(tracker);
  // Press feedback leaves the pointer hit area exactly in place.
  all('.tool,.navigation a,#language,#formula,.order button,#bib-copy').forEach(el=>{
    el.addEventListener('pointerdown',()=>{
      const face=Array.from(el.querySelectorAll('svg,span')).find(n=>n.getClientRects().length)||el;
      start(face,[{scale:1},{scale:.88,offset:.22},{scale:1.065,offset:.62},{scale:1}],400);
    });
  });
  const mark=$('.brand .logo path');
  const signMark=()=>{
    if(mark){
      const len=mark.getTotalLength();
      start(mark,[{strokeDasharray:len,strokeDashoffset:len},{strokeDasharray:len,strokeDashoffset:0}],1280);
    }
  };
  signMark();
  $('.brand')?.addEventListener('pointerenter',signMark);

  // Preserve the user's reading position while changing schemes.
  const theme=$('#theme'),switchTheme=theme.onclick;
  let transition;
  theme.onclick=e=>{
    if(!document.startViewTransition||motion.matches||!e.detail){switchTheme();return}
    if(transition)transition.skipTransition();
    const x=e.clientX,y=e.clientY;
    const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    let applied=false;
    const swap=()=>{if(!applied){switchTheme();applied=true}};
    const t=document.startViewTransition(swap);
    transition=t;
    t.ready.then(()=>{
      root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+radius+'px at '+x+'px '+y+'px)']},
       {duration:615,easing:'cubic-bezier(.38,.08,.16,1)',pseudoElement:'::view-transition-new(root)'});
    }).catch(swap);
    t.finished.finally(()=>{if(transition===t)transition=null});
  };
  const before=new Map();
  $('#language')?.addEventListener('click',()=>{
    all('#name,.intro p,.social,.exhibit').forEach(el=>before.set(el,el.getBoundingClientRect().top));
  },true);
  new MutationObserver(()=>{
    all('#name,.intro p,.social,.exhibit').forEach((el,i)=>{
      const top=el.getBoundingClientRect().top;
      const delta=Math.max(-64,Math.min(64,(before.get(el)??top)-top));
      if(el.matches('.exhibit')){
        if(delta)start(el,[{translate:'0 '+delta+'px'},{translate:'0 0'}],460);
      }else start(el,[{opacity:.21,translate:'0 '+(delta+6)+'px'},{opacity:1,translate:'0 0'}],420,i*25);
    });
    start($('.instrument'),[{scale:.965},{scale:1}],380);
  }).observe(root,{attributes:true,attributeFilter:['lang']});
  function glide(el){
    start(el,[{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],610);
  }
  if('IntersectionObserver'in window&&!motion.matches){
    const obs=new IntersectionObserver(entries=>{
      entries.forEach(({target,isIntersecting})=>{
        if(isIntersecting){glide(target);obs.unobserve(target)}
      });
    },{rootMargin:'0px 0px 20px 0px',threshold:0});
    all('.study,.entry,.project,.sectionhead,.contact,.mast,.essay header').forEach(el=>{
      if(el.getBoundingClientRect().top>innerHeight)obs.observe(el);
    });
  }
  const budget=$('#budget');
  if(budget){
    const paint=()=>budget.style.setProperty('--level',100*Number(budget.value)/Number(budget.max)+'%');
    budget.addEventListener('input',paint);paint();
    all('.order button').forEach(button=>button.addEventListener('click',()=>{
      start($('#explain'),[{opacity:.1,translate:'0 4px'},{opacity:1,translate:'0 0'}],315);
    }));
  }
  all('dialog').forEach(node=>{
    new MutationObserver(()=>{
      if(!node.open)return;
      const o=node.getBoundingClientRect();
      const b=focusOrigin;
      const dx=b?Math.max(-230,Math.min(230,b.x-o.left-o.width/2)):0;
      const dy=b?Math.max(-210,Math.min(210,b.y-o.top-o.height/2)):40;
      node.style.setProperty('--origin',(50+dx*.12)+'% '+(50+dy*.13)+'%');
      start(node,[{opacity:0,transform:'translate('+dx*.14+'px,'+dy*.2+'px) scale(.86)'},
        {opacity:1,transform:'scale(1.012)',offset:.64},{opacity:1,transform:'scale(1)'}],450);
      start(node.querySelector('section:not([hidden]),pre,.order'),[{opacity:.08,translate:'0 8px'},{opacity:1,translate:'0 0'}],380,40);
    }).observe(node,{attributes:true,attributeFilter:['open']});
  });
  let focusOrigin;
  document.addEventListener('click',e=>{focusOrigin=e.detail?{x:e.clientX,y:e.clientY}:null},true);
  const title=$('#shape-name');
  if(title)new MutationObserver(()=>start(title,[{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],370))
    .observe(title,{childList:true});
})();
