// Keep ordinary links and history. Only matching, visible covers travel between pages.
(() => {
  const root=document.documentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const path=url=>new URL(url,location.href).pathname.replace(/index\.html$/,'');
  let clearPrevious;
  function turn(event){
    clearPrevious?.();
    const transition=event.viewTransition;
    if(!transition)return;
    if(reduce.matches){transition.skipTransition();return}
    const home=document.querySelector('.readerbar .brand');
    if(!home){transition.skipTransition();return}
    const index=path(home.href);
    const entering=event.type==='pagereveal';
    const other=entering?window.navigation?.activation?.from?.url||document.referrer:event.activation?.entry?.url;
    const here=path(location.href),there=other?path(other):'';
    const from=entering?there:here,to=entering?here:there;
    root.dataset.turn=to===index||from===index+'about/'?'back':'forward';
    if(entering){
      root.dataset.arrived='';
      // The masthead stays in place. Do not redraw the signature on each turn.
      const keepMark=()=>home.querySelector('.logo path')?.getAnimations().forEach(a=>a.finish());
      keepMark();
      if(document.readyState!=='complete')addEventListener('DOMContentLoaded',keepMark,{once:true});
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
