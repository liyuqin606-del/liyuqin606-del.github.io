(() => {
  'use strict';
  const $ = q => document.querySelector(q);
  const $$ = q => [...document.querySelectorAll(q)];
  const root = document.documentElement;
  const dark = () => root.dataset.theme === 'dark';
  const zh = () => root.lang === 'zh-CN';
  const label = (el, en, cn) => {
    const value = zh() ? cn : en;
    el.setAttribute('aria-label', value);
    if (el.matches('button,canvas,#lens')) el.title = value;
  };
  const save = (k, v) => { try { localStorage.setItem(k,v); } catch {} };
  let draw = () => {}, updateFigure = () => {};
  function auditLinks(){
    $$('.audit-link').forEach(link=>{
      const url=new URL(link.href);
      url.searchParams.set('lang',zh()?'zh':'en');
      if(link.closest('#demo')){
        url.searchParams.set('b',$('#budget').value);
        url.searchParams.set('order',$('#before').getAttribute('aria-pressed')==='true'?'before':'after');
      }
      link.href=url.href;
    });
  }
  function localize() {
    auditLinks();
    if ($(".cv")) $(".cv").href = "assets/docs/Yuqin-Li-CV"+(zh()?"-ZH":"")+".pdf";
    $$('[data-en]').forEach(el => label(el, el.dataset.en, el.dataset.zh));
    if(dark())label($('#theme'), 'Switch to light mode', '切换到浅色模式');
    updateFigure();
  }
  $('#theme').onclick = () => {
    root.dataset.theme = dark() ? 'light' : 'dark';
    save('yl-theme',root.dataset.theme);
    $('meta[name="theme-color"]').content = dark()?'#131917':'#faf9f5';
    localize();
    draw();
  };
  localize();
  if(dark())$('meta[name="theme-color"]').content='#131917';
  const header=$('.header');
  const updateHeader=()=>header.classList.toggle('over-page',scrollY>10);
  updateHeader();
  window.addEventListener('scroll',updateHeader,{passive:true});
  if (!$('#about')) return;
  const nav = $$('#menu a').map(a=>[a,$(a.hash)]);
  function markSection(){
    const current = nav.filter(([,s]) => s.getBoundingClientRect().top <= innerHeight*.28).pop();
    const end = scrollY+innerHeight >= document.documentElement.scrollHeight-3;
    for (const pair of nav) {
      if(pair === (end ? nav[nav.length-1] : current))pair[0].setAttribute('aria-current','location');
      else pair[0].removeAttribute('aria-current');
    }
  }
  markSection();
  window.addEventListener('scroll',markSection,{passive:true});
  window.addEventListener('resize',markSection);
  $('#language').onclick=()=>{
    const lang = zh() ? 'en' : 'zh';
    root.lang=lang==='zh'?'zh-CN':'en';
    save('yl-lang',lang);
    try {
      const url=new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(null,'',url);
    }catch{}
    localize();
    markSection();
  };
  const dialog=$('#citation');
  $('#cite').hidden=false;
  $('#cite').onclick=()=>dialog.showModal();
  $('#dismiss').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  });
  async function copyText(text,btn,source){
    let success=false;
    try{await navigator.clipboard.writeText(text);success=true;}catch{
      const range=document.createRange();
      range.selectNodeContents(source);
      const selection=window.getSelection();
      selection.removeAllRanges();selection.addRange(range);
      try{success=document.execCommand('copy');}catch{}
      if(success)selection.removeAllRanges();
    }
    const toast=$('#toast');
    if(dialog.open)dialog.appendChild(toast);else document.body.appendChild(toast);
    toast.textContent=success?(zh()?'已复制':'Copied'):(zh()?'内容已选中，请手动复制':'Text selected. Copy with Ctrl/Cmd + C.');
    toast.classList.add('show');
    btn.classList.toggle('done',success);
    setTimeout(()=>{btn.classList.remove('done');toast.classList.remove('show')},1700);
  }
  $('#bib-copy').onclick=e=>copyText($('#bib').textContent,e.currentTarget,$('#bib'));
  $('#email-copy').onclick=e=>copyText($('.address').textContent,e.currentTarget,$('.address'));

  // Fig. 1 uses the same edge costs for both workflows. Moving c
  // changes how much public history the auditor can use at that step.
  const example=$('#demo'), slider=$('#budget');
  function compare() {
    auditLinks();
    const b=Number(slider.value);
    const sharedLast=$('#after').getAttribute('aria-pressed')==='true';
    const fixed=Math.min(2*b,b+1.5,4);
    const path=sharedLast?Math.min(2*b,4):fixed;
    $('#amt').value=b.toFixed(2);
    for(const [key,score] of [['static',fixed],['prefix',path]]){
      const output=$('#'+key);
      output.value=score.toFixed(2);
      output.previousElementSibling.firstElementChild.style.width=(25*score)+'%';
    }
    let msg=sharedLast? (b===2?
      ['After a, the auditor can still afford c. After b, the budget is spent. Using that history raises capacity from 3.5 to 4.','走过 a 后，预算还够采集 c。走过 b 后，预算恰好用完。根据路径决定是否采集 c，验证容量就从 3.5 提升到 4。']:
      (path>fixed?['The auditor can condition the rate for c on the earlier branch. Capacity increases by '+(path-fixed).toFixed(2)+'.','审计者可以根据已经走过的分支调整 c 的采集率，验证容量增加 '+(path-fixed).toFixed(2)+'。']:
      ['The two capacities coincide here. In this example, knowing the path helps only for budgets strictly between 1.5 and 2.5.','两种审计的容量相同。在这个例子里，只有预算严格介于 1.5 和 2.5 之间时，知道路径才有帮助。'])):
      ['At c, the agent has yet to choose a branch. The auditor sees the same history on both routes, so the two capacities coincide.','执行 c 时，智能体还没有选择分支。此时审计者看到的历史相同，两种策略的容量也相同。'];
    $('#explain').textContent=msg[+zh()];
  }
  slider.oninput=compare;
  $$('.order button').forEach(button=>button.onclick=()=>{
    $$('.order button').forEach(other=>other.setAttribute('aria-pressed',button===other));
    compare();
  });
  $$('.open-demo').forEach(button=>{
    button.hidden=false;
    button.onclick=()=>{compare();example.showModal()};
  });
  $('#exit-demo').onclick=()=>example.close();
  example.addEventListener('click',e=>{
    const r=example.getBoundingClientRect();
    if(e.target===example&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))example.close();
  });

  // A still of the actual geometry is left in place if WebGL is unavailable.
  const canvas=$('.field canvas'), poster=$('.still'), motion=$('#motion');
  const scenes=[
    {name:['Trefoil knot','三叶结'],file:'trefoil',pose:[.47,.05,.48,.835]},
    {name:['Lorenz attractor','洛伦兹吸引子'],file:'lorenz',pose:[-.15,-.22,.23,.81]},
    {name:['Möbius strip','莫比乌斯带'],file:'mobius',pose:[.75,.32,.45,.952]},
    {name:['Harmonic rose','谐波花面'],file:'bloom',pose:[-.72,.09,.07,.735]},
    {name:['Interference','干涉波面'],file:'wave',pose:[-.88,.32,.055,.88]},
    {name:['Double helix','双螺旋'],file:'helix',pose:[.22,.17,.405,.873]}
  ];
  const order=[3,4,5,0,1,2];
  let scene=order[0],figure=null,active=true,time=0,last=0,rx=0,ry=0,raf=0,pointer=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let playing=!reduced.matches;
  let entrance=playing?0:1;
  // Lens coordinates are relative to the field. The hit area and refractive
  // pass share a radius measured in fractions of the field width.
  const field=$('.field'), lens=$('#lens'), glass=$('#glass');
  const lensOrigins=[{x:.759,y:.654},{x:.668,y:.617},{x:.736,y:.626},{x:.69,y:.564},{x:.703,y:.593},{x:.693,y:.397}];
  const opt={...lensOrigins[scene],r:.144,vx:0,vy:0};
  let enabled=true,grab=null,spring=0;
  let flight=null,parts=scenes.map((_,i)=>+(i===scene)),aperture=1,drop=null;
  const visibleLens=()=>aperture>.02?{...opt,r:opt.r*aperture}:null;
  function travel(now){
    if(drop){
      const t=reduced.matches?1:Math.min(1,(now-drop.start)/390);
      const u=1-Math.pow(1-t,3)*(1-2.7*t);
      aperture=Math.max(0,drop.from+(+enabled-drop.from)*u);
      if(t>=1)drop=null;
    }
    if(!flight)return;
    const t=reduced.matches?1:Math.min(1,Math.max(0,(now-flight.start)/960));
    const smooth=t*t*(3-2*t);
    parts=flight.from.map((v,i)=>v*(1-smooth)+(i===scene?smooth:0));
    if(flight.move){
      const dest=lensOrigins[scene],a=flight.lens;
      opt.x=a.x+(dest.x-a.x)*smooth;
      opt.y=a.y+(dest.y-a.y)*smooth-.048*Math.sin(Math.PI*smooth);
      setOptics(false);
    }
    if(t>=1)flight=null;
  }
  function setOptics(redraw=true){
    const width=field.clientWidth,height=field.clientHeight;
    if(!width||!height)return;
    const r=opt.r;
    const cap=(v,m)=>Math.min(1-m,Math.max(m,v));
    opt.x=cap(opt.x,r+.047);opt.y=cap(opt.y,(r+.05)*width/height);
    lens.hidden=!enabled;
    lens.style.left=opt.x*100+'%';
    lens.style.top=opt.y*100+'%';
    lens.style.width=r*200+'%';
    if(!figure){
      lens.style.backgroundSize=(width*1.57)+'px '+(height*1.57)+'px';
      lens.style.backgroundPosition=(width*(r-1.57*opt.x))+'px '+(width*r-height*1.57*opt.y)+'px';
    }
    if(figure&&redraw)figure.refract(dark(),visibleLens());
  }
  function homeLens(){if(flight)flight.move=false;Object.assign(opt,lensOrigins[scene],{vx:0,vy:0});setOptics()}
  function settle(){
    cancelAnimationFrame(spring);
    opt.vx*=.78;opt.vy*=.78;
    if(Math.abs(opt.vx)+Math.abs(opt.vy)>.006){
      spring=requestAnimationFrame(settle);
    }else{ opt.vx=opt.vy=0; }
    setOptics();
  }
  lens.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const bounds=field.getBoundingClientRect();
    if(flight)flight.move=false;
    grab={id:e.pointerId,dx:e.clientX-bounds.left-opt.x*bounds.width,dy:e.clientY-bounds.top-opt.y*bounds.height};
    lens.setPointerCapture(e.pointerId);run();
  };
  lens.onpointermove=e=>{
    if(!grab||grab.id!==e.pointerId)return;
    const bounds=field.getBoundingClientRect();
    const x=(e.clientX-bounds.left-grab.dx)/bounds.width,y=(e.clientY-bounds.top-grab.dy)/bounds.height;
    const dx=(x-opt.x)*23,dy=(y-opt.y)*19;
    const k=reduced.matches?0:1/Math.max(1,Math.hypot(dx,dy));
    opt.vx=dx*k;opt.vy=dy*k;opt.x=x;opt.y=y;
    settle();
  };
  lens.onlostpointercapture=lens.onpointercancel=()=>{grab=null;run()};
  lens.ondblclick=homeLens;
  lens.onkeydown=e=>{
    if(flight)flight.move=false;
    const inc=e.shiftKey?.08:.024;
    if(e.key==='ArrowLeft')opt.x-=inc;
    else if(e.key==='ArrowRight')opt.x+=inc;
    else if(e.key==='ArrowUp')opt.y-=inc;
    else if(e.key==='ArrowDown')opt.y+=inc;
    else if(e.key==='Home')homeLens();
    else if(e.key==='Escape'){glass.click();glass.focus();}
    else return;
    e.preventDefault();setOptics();
  };
  glass.onclick=()=>{
    enabled=!enabled;
    glass.setAttribute('aria-pressed',enabled);
    if(figure&&!reduced.matches){
      drop={from:aperture,start:performance.now()};
      updateFigure();run();
    } else {
      aperture=+enabled;drop=null;updateFigure();setOptics();
    }
  };
  const theatre=$('#theatre'),exhibit=$('.exhibit'),holder=$('#stage'),zoomIn=$('#expand');
  const original=exhibit.parentElement;
  const thumbs=order.map(i=>{
    const button=document.createElement('button'),img=new Image();
    button.type='button';img.alt='';img.decoding='async';
    button.append(img);
    button.addEventListener('click',()=>{if(scene!==i)jump(i)});
    $('.thumbnails').append(button);
    return button;
  });
  function loadThumbnails(){
    thumbs.forEach((button,k)=>{
      const image=button.firstElementChild;
      if(!image.hasAttribute('src'))image.src='assets/art/'+scenes[order[k]].file+'.webp';
    });
  }
  zoomIn.addEventListener('pointerenter',loadThumbnails,{once:true});
  zoomIn.addEventListener('focus',loadThumbnails,{once:true});
  function expand(){
    loadThumbnails();
    original.style.minHeight=original.offsetHeight+'px';
    theatre.showModal();
    holder.append(exhibit);
    zoomIn.hidden=true;
    updateFigure();reframe();run();
  }
  function reframe(){
    setOptics(false);
    if(figure){figure.resize();draw()}
  }
  function shrink(){
    if(!holder.contains(exhibit))return;
    original.append(exhibit);original.style.removeProperty('min-height');
    zoomIn.hidden=false;
    reframe();run();
    zoomIn.focus({preventScroll:true});
  }
  zoomIn.onclick=expand;
  $('#leave-stage').onclick=()=>theatre.close();
  theatre.addEventListener('close',shrink);
  theatre.addEventListener('keydown',e=>{
    if(e.target===canvas||e.target===lens)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      switchFigure(e.key==='ArrowRight'?1:-1);
      if(e.target.closest('.thumbnails'))thumbs[order.indexOf(scene)].focus({preventScroll:true});
    }
  });
  // Slight camera response and an exponentially damped inertial turn on release.
  const breeze={x:0,y:0,gx:0,gy:0,vx:0,vy:0};
  function still(){breeze.x=breeze.y=breeze.gx=breeze.gy=breeze.vx=breeze.vy=0}
  function coast(dt){
    const a=1-Math.exp(-dt*6.5);
    breeze.x+=(breeze.gx-breeze.x)*a;breeze.y+=(breeze.gy-breeze.y)*a;
    if(!pointer){
      rx+=breeze.vx*dt;ry+=breeze.vy*dt;
      const f=Math.exp(-dt*4.5);
      breeze.vx*=f;breeze.vy*=f;
    }
  }
  canvas.addEventListener('pointermove',e=>{
    if(pointer||!playing||reduced.matches||e.pointerType!=='mouse')return;
    const r=canvas.getBoundingClientRect();
    breeze.gx=.16*((e.clientY-r.top)/r.height-.5);
    breeze.gy=-.25*((e.clientX-r.left)/r.width-.5);
  });
  canvas.addEventListener('pointerleave',()=>{breeze.gx=breeze.gy=0});
  const note=$('#math-note');
  $('#formula').onclick=()=>{
    $('#figure-title').textContent=scenes[scene].name[+zh()];
    $$('#math-note section').forEach((s,i)=>s.hidden=i!==scene);
    note.showModal();run();
  };
  $('#close-note').onclick=()=>note.close();
  note.onclose=()=>run();
  note.addEventListener('click',e=>{
    const r=note.getBoundingClientRect();
    if(e.target===note&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))note.close();
  });
  function init(){
    parts=parts.map((v,i)=>+(i===scene));flight=drop=null;aperture=+enabled;
    try {figure=createSculpture(canvas)}catch{figure=null}
    canvas.hidden=!figure;
    motion.hidden=!figure;
    $('.playback').hidden=false;
    if(figure){
      try{figure.resize();draw()}catch{figure=null;motion.hidden=true;canvas.hidden=true}
    }
    poster.hidden=!!figure;
    updateFigure();
    run();
  }
  updateFigure=()=>{
    const s=scenes[scene];
    $('#number').textContent=(zh()?'图 ':'Fig. ')+(order.indexOf(scene)+1);
    thumbs.forEach((b,k)=>{label(b,...scenes[order[k]].name);b.setAttribute('aria-pressed',String(scene===order[k]))});
    label(glass,enabled?'Hide lens':'Show lens',enabled?'隐藏放大镜':'显示放大镜');
    lens.classList.toggle('fallback',!figure);
    $('#shape-name').textContent=s.name[+zh()];
    if(!figure){
      poster.src='assets/art/'+s.file+'.webp';
      poster.alt=s.name[+zh()];
      lens.style.backgroundImage='url("assets/art/'+s.file+'.webp")';
    }
    setOptics(false);
    motion.classList.toggle('paused',!playing);
    label(motion,playing?'Pause animation':'Play animation',playing?'暂停动画':'播放动画');
    label(canvas,s.name[0]+' · Drag or use arrow keys to rotate. Double-click to reset.',s.name[1]+' · 拖动或按方向键旋转，双击复位。');
  };
  draw=()=>{
    if(!figure)return;
    travel(performance.now());
    const [x,y,z,size]=scenes[scene].pose;
    const wobble=[.14,.075,.14,.095,.084,.062][scene];
    const zoom=size-(size-.716)*Math.min(1,Math.hypot(rx,ry)*1.8);
    const depth=scene===5?.035:scene===4?.07:.115;
    figure.render(scene,x+rx+breeze.x+wobble*Math.sin(time*.46),y+ry+breeze.y+wobble*Math.sin(time*.36),
      z+depth*Math.sin(time*.285),zoom,dark(),visibleLens(),parts,time,entrance);
  };
  function tick(now){
    if(!last)last=now;
    if(now-last>=1000/((flight||drop||entrance<1||theatre.open||Math.abs(breeze.vx)+Math.abs(breeze.vy)>.06)?60:36)-1){
      if(playing&&!pointer&&!grab){
        const dt=Math.min(now-last,85)/1000;
        time+=dt;coast(dt);entrance=Math.min(1,entrance+dt/1.52);
      }
      last=now;
      draw();
    }
    if(flight||drop||playing&&!pointer&&!grab)raf=requestAnimationFrame(tick);
  }
  function run(){
    cancelAnimationFrame(raf);
    last=0;
    if(figure&&(active||theatre.open)&&!document.hidden&&(flight||drop||playing&&!pointer&&!grab)&&!document.querySelector("dialog[open]:not(#theatre)"))raf=requestAnimationFrame(tick);
  }
  function reset(){still();rx=ry=time=0;entrance=1;draw();}
  function switchFigure(direction){
    jump(order[(order.indexOf(scene)+direction+order.length)%order.length]);
  }
  function jump(target){
    scene=target;
    if(figure&&!reduced.matches){
      figure.prepare(scene);
      flight={from:parts.slice(),lens:{...opt},move:!grab,start:performance.now()};
    }else{
      flight=null;parts=parts.map((v,i)=>+(i===scene));
      Object.assign(opt,lensOrigins[scene],{vx:0,vy:0});
      if(!figure&&!reduced.matches)poster.animate?.([{opacity:.1,scale:.94},{opacity:1,scale:1}],{duration:500,easing:'ease-out'});
    }
    updateFigure();reset();run();
  }
  $('#next').onclick=()=>switchFigure(1);
  $('#previous').onclick=()=>switchFigure(-1);
  motion.onclick=()=>{
    playing=!playing;
    if(!playing){entrance=1;breeze.vx=breeze.vy=0;draw()}
    document.dispatchEvent(new CustomEvent('kinetics',{detail:playing}));
    updateFigure();run();
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    entrance=1;breeze.vx=breeze.vy=0;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),
      pending:e.pointerType==='touch'&&!theatre.open};
    canvas.setPointerCapture(e.pointerId);run();
  };
  canvas.onpointermove=e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!dx&&!dy)return;
    // On the page, reserve vertical swipes for reading. The expanded view is free orbit.
    if(pointer.pending){
      if(Math.abs(dx)<7||Math.abs(dy)>Math.abs(dx))return;
      pointer.pending=false;
    }
    const sensitivity=5.4/canvas.clientWidth;
    const now=performance.now(),elapsed=Math.max(8,now-pointer.at)/1000;
    if(playing&&!reduced.matches){
      const clamp=v=>Math.max(-2.65,Math.min(2.65,v));
      breeze.vx=.48*breeze.vx+.52*clamp(dy*sensitivity/elapsed);
      breeze.vy=.48*breeze.vy-.52*clamp(dx*sensitivity/elapsed);
    }
    pointer.at=now;
    ry-=dx*sensitivity;rx+=dy*sensitivity;
    pointer.x=e.clientX;pointer.y=e.clientY;
    draw();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(e.type==='pointercancel'||!pointer||performance.now()-pointer.at>95)breeze.vx=breeze.vy=0;
    pointer=null;run()
  };
  canvas.ondblclick=()=>{reset();homeLens()};
  canvas.onkeydown=e=>{
    const keys={ArrowLeft:[0,.17],ArrowRight:[0,-.17],ArrowDown:[.17,0],ArrowUp:[-.17,0]};
    if(e.key==='Home')reset();
    else if(e.key===' ')motion.click();
    else if(keys[e.key]){const [x,y]=keys[e.key];rx+=x;ry+=y;draw();}
    else return;
    e.preventDefault();
  };
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{active=entry.isIntersecting;run()}).observe($('.field'));
  if('ResizeObserver' in window)new ResizeObserver(()=>{setOptics(false);if(figure){figure.resize();draw()}}).observe($('.field'));
  const movie=$('#audit-film'), media=movie.querySelector('video'), link=$('#film-link');
  link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!movie.showModal)return;
    e.preventDefault();
    movie.showModal();
    if(!media.hasAttribute('src'))media.src=link.href;
    if(media.ended)media.currentTime=0;
    media.play().catch(()=>{ /* Native controls remain available if playback needs a second tap. */ });
  });
  $('#film-close').onclick=()=>movie.close();
  movie.addEventListener('close',()=>{media.pause();run()});
  movie.addEventListener('click',e=>{
    if(e.target!==movie)return;
    const b=movie.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)movie.close();
  });
  new MutationObserver(run).observe(movie,{attributes:true,attributeFilter:['open']});
  new MutationObserver(run).observe(example,{attributes:true,attributeFilter:['open']});
  new MutationObserver(run).observe(dialog,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',()=>{playing=!reduced.matches;entrance=1;still();draw();updateFigure();run()});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();figure=null;canvas.hidden=true;motion.hidden=true;poster.hidden=false;updateFigure();run()});
  canvas.addEventListener('webglcontextrestored',init);
  init();
  // Prepare one additional point set per idle task, never in the drawing loop.
  if(figure&&window.requestIdleCallback&&!navigator.connection?.saveData){
    const warm=i=>requestIdleCallback(()=>{
      if(figure&&!document.hidden&&active)figure.prepare(order[i]);
      if(i===1)warm(2);
    });
    setTimeout(()=>warm(1),3200);
  }
})();
