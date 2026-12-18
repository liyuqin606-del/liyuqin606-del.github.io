// The rose unravels locally under the pointer. Sample the actual petal colours
// once, then only paint while the field is moving or returning to rest.
(() => {
  const rose=document.querySelector('.quantum-rose');
  if(!rose)return;
  const image=rose.querySelector('img');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');
  const width=400,height=356;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  canvas.hidden=true;
  rose.append(canvas);
  let dust,frame=0,previous=0,field=0,x=0,y=0,tx=0,ty=0,active=false;
  function sample(){
    const source=document.createElement('canvas');
    source.width=width;
    source.height=height;
    const read=source.getContext('2d');
    read.drawImage(image,0,0,width,height);
    let pixels;
    try{pixels=read.getImageData(0,0,width,height).data}
    catch{return []} // Local file policies may prevent pixel access.
    const points=[],count=rose.clientWidth>240?18500:5600;
    for(let i=0;i<count;i++){
      const u=Math.random()*width,v=Math.random()*height;
      const j=4*(Math.floor(v)*width+Math.floor(u));
      if(pixels[j+3]<Math.random()*255)continue;
      const size=Math.random();
      points.push({u,v,color:`rgb(${pixels[j]} ${pixels[j+1]} ${pixels[j+2]})`,
        size:(.4+1.45*size)*(count>5600?1:1.7),drift:Math.random()-.5,lift:Math.random()});
    }
    return points;
  }
  function paint(time){
    frame=0;
    const dt=Math.max(1,Math.min(48,time-previous));
    previous=time;
    const follow=1-Math.exp(-dt/90);
    x+=(tx-x)*follow;
    y+=(ty-y)*follow;
    field+=((active?1:0)-field)*(1-Math.exp(-dt/(active?175:250)));
    if(field<.005&&!active){reset();return}
    const radius=133*Math.sqrt(field);
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(image,0,0,width,height);
    const mask=ctx.createRadialGradient(x,y,0,x,y,radius);
    mask.addColorStop(0,`rgba(0,0,0,${.93*field})`);
    mask.addColorStop(.48,`rgba(0,0,0,${.71*field})`);
    mask.addColorStop(1,'transparent');
    ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle=mask;
    ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation='source-over';
    for(const p of dust){
      const dx=p.u-x,dy=p.v-y,d=Math.sqrt(dx*dx+dy*dy);
      if(d>=radius)continue;
      const f=(1-d/radius)*field;
      const push=f*(12+65*p.lift)/(d+8);
      const u=p.u+push*dx+f*(22+p.drift*126);
      const v=p.v+push*dy-f*(14+54*p.lift+24*p.drift);
      const fade=Math.min(u,v,width-u,height-v)/30;
      if(fade<=0)continue;
      ctx.globalAlpha=Math.min(.93,f*2.1,fade);
      ctx.fillStyle=p.color;
      ctx.fillRect(u,v,p.size,p.size);
    }
    ctx.globalAlpha=1;
    canvas.hidden=false;
    if(!active||field<.999||Math.abs(tx-x)+Math.abs(ty-y)>.15)frame=requestAnimationFrame(paint);
  }
  let tap;
  function reset(){
    clearTimeout(tap);
    cancelAnimationFrame(frame);
    canvas.hidden=true;
    frame=field=0;
    active=false;
  }
  function observe(event){
    if(reduced.matches||!image.naturalWidth)return;
    if(event.pointerType==='touch'&&rose.closest('a'))return;
    clearTimeout(tap);
    const r=rose.getBoundingClientRect();
    tx=(event.clientX-r.left)*width/r.width;
    ty=(event.clientY-r.top)*height/r.height;
    if(!dust)dust=sample();
    if(!dust.length)return;
    if(canvas.hidden){
      x=tx;y=ty;
      const ratio=Math.min(2.25,r.width*devicePixelRatio/width);
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    }
    active=true;
    if(!frame){previous=performance.now();frame=requestAnimationFrame(paint)}
  }
  function release(event){
    if(event?.pointerType==='touch'&&active){
      clearTimeout(tap);
      tap=setTimeout(release,420);
      return;
    }
    active=false;
    if(!frame&&field){previous=performance.now();frame=requestAnimationFrame(paint)}
  }
  rose.addEventListener('pointerenter',observe);
  rose.addEventListener('pointermove',observe);
  rose.addEventListener('pointerleave',release);
  rose.addEventListener('pointercancel',release);
  reduced.addEventListener('change',reset);
  addEventListener('pagehide',reset);
})();
