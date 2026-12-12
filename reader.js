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
