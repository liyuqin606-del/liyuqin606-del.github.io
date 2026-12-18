// Keep ordinary links and history. Only matching, visible covers travel between pages.
(() => {
  const root=document.documentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const path=url=>new URL(url,location.href).pathname.replace(/index\.html$/,'');
  const index=path(document.querySelector('.readerbar .brand').href);
  let clearPrevious;
  function turn(event){
    clearPrevious?.();
    const transition=event.viewTransition;
    if(!transition)return;
    if(reduce.matches){transition.skipTransition();return}
    const entering=event.type==='pagereveal';
    const other=entering?window.navigation?.activation?.from?.url||document.referrer:event.activation?.entry?.url;
    const here=path(location.href),there=other?path(other):'';
    const from=entering?there:here,to=entering?here:there;
    root.dataset.turn=to===index||from===index+'about/'?'back':'forward';
    if(entering){
      root.dataset.arrived='';
      // The masthead stays in place. Do not redraw the signature on each turn.
      document.querySelector('.readerbar .logo path')?.getAnimations().forEach(a=>a.finish());
    }
    let plate;
    if(here===index){
      const link=[...document.querySelectorAll('.front,.shelf-link')].find(a=>path(a.href)===there);
      plate=link?.querySelector('.plate');
    }else if(there===index)plate=document.querySelector('.folio .plate');
    if(plate){
      const rect=plate.getBoundingClientRect();
      if(rect.width&&rect.height&&rect.top<innerHeight&&rect.bottom>0)plate.dataset.flight='';
    }
    // An outgoing document can resume from the back-forward cache mid-transition.
    function clear(){
      if(clearPrevious!==clear)return;
      clearPrevious=null;
      delete root.dataset.turn;
      if(plate)delete plate.dataset.flight;
    }
    clearPrevious=clear;
    transition.finished.then(clear,clear);
  }
  addEventListener('pageswap',turn);
  addEventListener('pagereveal',turn);
})();

// The original photograph is always reachable through the link, even without JS.
(() => {
  const cover=document.querySelector('.cover');
  const viewer=document.getElementById('lightbox');
  if(cover && viewer && typeof viewer.showModal==='function'){
    const photo=viewer.querySelector('img');
    cover.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||event.button!==0)return;
      event.preventDefault();
      if(!photo.hasAttribute('src'))photo.src=cover.href;
      viewer.showModal();
    });
    viewer.addEventListener('click',event=>{
      if(event.target===viewer||event.target===photo)viewer.close();
    });
  }
  const article=document.querySelector('.spread');
  if(!article)return;
  const line=document.createElement('div');
  line.setAttribute('aria-hidden','true');
  line.className='reading-progress';
  document.body.append(line);
  let queued=false;
  function update(){
    queued=false;
    const end=article.querySelector('.leaf').getBoundingClientRect().bottom+scrollY;
    const range=end-innerHeight+32;
    line.hidden=range<80;
    if(!line.hidden)line.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/range))+')';
  }
  function schedule(){
    if(!queued){queued=true;requestAnimationFrame(update)}
  }
  if(window.ResizeObserver)new ResizeObserver(schedule).observe(article);
  addEventListener('resize',schedule);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('pageshow',schedule);
  update();
})();
