// Small explanatory drawings. Heights and routes illustrate the research
// questions and do not encode measured results. No second WebGL context.
(() => {
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const tau=2*Math.PI,{cos,sin,exp}=Math;
  const palette=()=>root.dataset.theme==='dark'?
    ['#c7f0df','#6bbda4','#498d81','#294942','#18332e','#e4ae5d','#131917']:
    ['#113d38','#0c7162','#62998d','#c2dcd2','#e1efe8','#be782e','#faf9f5'];
  const line=(count,point)=>Array.from({length:count},(_,i)=>point(i/(count-1),i));
  const drawings=[];
  let raf=0,last=0,globalRun=!reduced.matches;
  const svg='<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path class="bars" d="M7 4v12m6-12v12" stroke-width="2.4"/><path class="triangle" fill="currentColor" d="M5 4l11 6-11 6Z"/></svg>';
  function study(holder,number){
    const c=document.createElement('canvas');
    c.className='study-art';c.setAttribute('aria-hidden','true');c.width=680;c.height=440;
    const g=c.getContext('2d');if(!g)return;
    const button=number?document.createElement('button'):holder.querySelector('button');
    holder.insertBefore(c,holder.querySelector('button'));
    if(number){
      button.type='button';button.className='toggle-figure';button.innerHTML=svg;holder.append(button);
    }
    const f={t:[1.69,3.1,1.9,.46][number],hover:0,aim:0,mx:0,my:0,wantX:0,wantY:0,visible:false,playing:globalRun,holder};
    let p=palette(),ctxScale=2;
    const path=(points,stroke,width=1,alpha=1,fill=null)=>{
      g.beginPath();
      for(let i=0;i<points.length;i++){
        const [x,y]=points[i];if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
      }
      g.globalAlpha=alpha;
      if(fill){g.closePath();g.fillStyle=fill;g.fill()}
      if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
    };
    function bead([x,y],r,color,rim=null,w=1,alpha=1){
      g.beginPath();g.arc(x,y,r,0,tau);g.globalAlpha=alpha;g.fillStyle=color;g.fill();
      if(rim){g.strokeStyle=rim;g.lineWidth=w;g.stroke()}
    }
    const sat=x=>Math.min(1,Math.max(0,x));
    const ease=x=>sat(x)**2*(3-2*sat(x));
    const mix=(a,b,u)=>a+(b-a)*u;
    const blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
    const grad=(x,y,x2,y2,...stops)=>{
      const c=g.createLinearGradient(x,y,x2,y2);
      stops.forEach((v,i)=>c.addColorStop(i/(stops.length-1),v));
      return c;
    };
    function oval([x,y],w,h,color,opacity=1,stroke=null,width=1){
      g.beginPath();g.ellipse(x,y,w,h,0,0,tau);
      g.globalAlpha=opacity;g.fillStyle=color;g.fill();
      if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
    }
    function ring([x,y],r,color,width=1,opacity=1,start=0,end=tau){
      g.beginPath();g.arc(x,y,r,start,end);
      g.lineWidth=width;g.globalAlpha=opacity;g.strokeStyle=color;g.stroke();
    }
    function pearl(pt,r,amber=false,opacity=1){
      const [x,y]=pt;
      const mat=g.createRadialGradient(x-r*.31,y-r*.43,.02*r,x,y,r);
      mat.addColorStop(0,amber?'#fff3c8':'#dcfff6');
      mat.addColorStop(.35,amber?'#f0b05c':'#4ab69d');
      mat.addColorStop(.83,amber?'#ad5820':'#075148');
      mat.addColorStop(1,amber?'#ffcd8a':'#5da999');
      bead(pt,r,mat,p[6],1.4,opacity);
      bead([x-r*.31,y-r*.43],.16*r,'#fff',null,0,opacity*.88);
    }
    function shadow([x,y],w,h,alpha=.23){
      g.save();g.translate(x,y);g.scale(w,h);
      const fade=g.createRadialGradient(0,0,0,0,0,1);
      fade.addColorStop(0,p[0]);fade.addColorStop(1,p[0]+'00');
      bead([0,0],1,fade,null,1,alpha);g.restore();
    }
    function flow(t){
      // Each pulse follows a complete route. Both branches join before the last step.
      const time=t/4.8, turn=.17*sin(.72*t)+f.mx*.24;
      const depth=cos(.51*t)*4+f.my*9;
      const start=[29,111+depth],merge=[226,110-depth],end=[309,110-1.27*depth];
      const node=(sign,u)=>{
        const wave=sign*sin(Math.PI*u);
        return [mix(start[0],merge[0],u)+wave*turn*54,
          mix(start[1],merge[1],u)+wave*(62+sign*depth)*(.72+.28*sin(Math.PI*u))];
      };
      const stem=v=>blend(merge,end,v);
      const hint=(point,n=1)=>{
        const [x,y]=point;
        path([[x-5,y],[x+5,y]],p[2],1,.5*n);
        path([[x,y-5],[x,y+5]],p[2],1,.5*n);
      };
      const cycle=time%1,sign=Math.floor(time)%2?1:-1;
      
      const q=ease((cycle-.025)/.89);
      const ink=1-ease((cycle-.78)/.18);
      const dot=u=>u<.74?node(sign,u/.74):stem((u-.74)/.26);
      const focus=dot(q);
      g.setLineDash([2,5]);
      path([[14,110],[322,110]],p[2],1,.6);
      for(const dir of [-1,1]){
        const v=node(dir,.5);
        path([[v[0],v[1]],[v[0],110]],p[2],1,.38);
      }
      g.setLineDash([]);
      [start,merge,end].forEach(([x,y])=>{
        path([[x,y-46],[x,y+46]],p[2],.9,.36);
        hint([x,y-46]);hint([x,y+46]);shadow([x+1,y+12],17,5,.15);
      });
      for(const dir of [-1,1]){
        const emphasis=dir===sign?ink:1-ink;
        const curve=line(69,u=>node(dir,u));
        path(curve,p[3],5,1);
        path(curve,p[1],1.7+1.9*emphasis,.42+.52*emphasis);
        for(let n=0;n<7;n++){
          const v=(n+1)/8, [x,y]=node(dir,v);
          if(n===3)continue;
          bead([x,y],2.6,p[6],p[2],1.1);
        }
        const at=node(dir,.5);
        ring(at,13,p[2],1.15,.52);pearl(at,7.7,false,.55+.45*emphasis);
      }
      path([merge,end],p[1],3.2,.87);
      for(let j=0;j<4;j++){
        const [x,y]=stem(.23+.14*j);
        path([[x,y-4],[x,y+4]],p[2],1.25,.56);
      }
      const ghost=ease((cycle-.014)/.12)*(1-ease((cycle-.825)/.14));
      for(let i=1;i<=16;i++){
        const a=Math.max(0,q-.012*i),b=Math.max(0,q-.012*(i-1));
        path([dot(a),dot(b)],p[5],6-i*.24,ghost*(1-i/17));
      }
      [start,merge,end].forEach((v,i)=>{
        const pulse=sat(1-Math.hypot(focus[0]-v[0],focus[1]-v[1])/38)*ghost;
        ring(v,13.5+pulse*9,p[5],1.7,pulse*.65);
        bead(v,10,p[6],p[0],1.9);pearl(v,7.5);
      });
      ring(focus,13,p[5],1.6,.52*ghost);
      pearl(focus,8.5,true,ghost);
    }
    function navigate(t){
      // A crossing pedestrian clears the route while the robot waits one body length back.
      const a=.69+.072*sin(t*.55)+.16*f.mx,b=.526+.035*cos(t*.43)+.065*f.my;
      const ca=cos(a),sa=sin(a),sb=sin(b),cb=cos(b);
      const scale=21.5;
      const xy=(x,y,z=0)=>[170+scale*(x*ca-y*sa),114+scale*((x*sa+y*ca)*sb-z*cb)];
      const plane=(x,y,w,h,z=0)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>xy(u,v,z));
      function box(x,y,w,h,z,floor=0,base=false){
        const bot=plane(x,y,w,h,floor),lid=plane(x,y,w,h,z);
        const face=(i,j,high,low)=>{
          path([bot[i],bot[j],lid[j],lid[i]],p[2],.94,1,grad(0,lid[i][1],0,bot[j][1],high,low));
        };
        face(1,2,p[2],p[1]);face(3,2,p[4],p[2]);
        path(lid,p[2],1.15,1,base?grad(96,39,240,183,p[6],p[4],p[6]):grad(0,lid[0][1],0,lid[2][1],p[6],p[4]));
        if(!base){
          path([lid[1],lid[2],lid[3]],'#ffffff',1.4,.65);
          path([lid[2],bot[2]],p[6],1.15,.75);
        }
      }
      shadow([174,149],145,60,.15);
      box(-5,-5,10,10,0,-.42,true);
      for(let i=-4;i<=4;i++){
        path([xy(i,-5),xy(i,5)],p[2],.85,.47);
        path([xy(-5,i),xy(5,i)],p[2],.85,.47);
      }
      const walls=[[-4.25,-4.15,4.7,.79,1.55],[-4.25,-3.36,.78,2.82,1.55],
        [1.74,-4.1,1.25,1.16,1.2],[3.46,1.28,.86,1.64,1.47],[-1.85,3.54,3.8,.7,1.03]];
      for(const [x,y,w,h] of walls)path(plane(x+.22,y+.31,w+.15,h+.22),null,0,.16,p[0]);
      walls.slice(0,3).forEach(v=>box(...v));
      const phase=(t/7.5)%2, dir=phase<1?1:-1,u=phase%1;
      const x=dir*(-4.22+3.06*ease(u/.36)+5.38*ease((u-.53)/.47));
      const road=x=>-.26*x-.44*sin(x*.94);
      const track=x=>xy(x,road(x));
      const heading=Math.atan(-.26-.4136*cos(.94*x))+(dir<0?Math.PI:0)+Math.PI*ease((u-.898)/.102);
      const origin=track(-dir*4.22),goal=track(dir*4.22);
      const arrival=1-ease((u-.91)/.09);
      const trace=line(61,v=>track(-4.22+8.44*v));
      path(trace,p[6],5);
      g.setLineDash([5,5]);path(trace,p[1],2.6,.74);g.setLineDash([]);
      path(line(49,v=>track(mix(-dir*4.22,x,v))),p[1],3.1,arrival);
      for(const [spot,alpha] of [[goal,arrival],[origin,1-arrival]]){
        oval(spot,6,3,p[1]);oval(spot,10,5,p[6],alpha,p[1],1.6);oval(spot,5,2.5,p[5],alpha);
      }
      const foot=track(x);
      const scan=(r,v)=>xy(x+r*cos(heading+v),road(x)+r*sin(heading+v),.075);
      const arc=line(24,v=>scan(1.4-.82*ease((Math.abs(x)-3.15)/1.07),.92*v-.46));
      const waiting=ease((u-.29)/.07)*(1-ease((u-.52)/.08));
      path([foot,...arc],null,0,.11+waiting*.1,waiting>.5?p[5]:p[1]);
      path(arc,waiting>.5?p[5]:p[1],1.35,.8);
      const robot=()=>{
        const [xx,yy]=xy(x,road(x),.59);
        shadow([xx,foot[1]+1],19,9,.45);
        oval([xx,yy+8],10,5,p[0]);
        path([[xx-10,yy],[xx+10,yy],[xx+10,yy+7],[xx-10,yy+7]],null,0,1,grad(xx-10,yy,xx+10,yy,p[2],p[1],p[0]));
        oval([xx,yy],10.5,5.7,p[6],1,p[1],1.5);
        oval([xx,yy-2],6,3.6,p[1]);oval([xx,yy-4],5.7,2.7,waiting>.5?p[5]:p[2]);
        oval([xx-1,yy-4.7],2.3,1.1,'#fff',.82);
      };
      function person(x,y,d,phase,coat){
        const stride=.3*sin(phase),lift=.065*Math.abs(cos(phase)),head=xy(x,y,1.55+lift);
        const hip=xy(x,y,.67+lift),body=xy(x,y,1.17+lift);
        shadow(xy(x+.08,y+.09),13,6,.42);
        for(const i of [-1,1]){
          const boot=xy(x+i*.134,y+i*stride,.04+.12*Math.max(0,i*d*cos(phase)));
          const knee=xy(x+i*.12,y+i*stride*.5+.095*d,.36+lift);
          path([hip,knee,boot],p[0],3.3);
          path([boot,xy(x+i*.095,y+i*stride+d*.09,.03)],p[0],3.3);
        }
        path([hip,body],coat,9.3);
        path([xy(x+.13,y,1.17+lift),xy(x+.16,y-.05*d,.98+lift),xy(x+.15,y-stride,.83+lift)],p[0],2.2,.76);
        pearl(head,5.7,coat===p[5]);
      }
      const people=[[0,-3.05*cos(Math.PI*(phase+.07)),Math.sign(sin(Math.PI*(phase+.07))),p[5]],
        [-2.34,2.84+.64*sin(.98*t),Math.sign(cos(.98*t)),p[2]]];
      const actors=people.map(([xx,y,d,c],i)=>({
        z:sa*xx+ca*y,draw:()=>person(xx,y,d,4.2*y+i,c)
      }));
      actors.push({z:sa*x+ca*road(x),draw:robot});
      actors.sort((a,b)=>a.z-b.z).forEach(a=>a.draw());
      walls.slice(3).forEach(v=>box(...v));
    }
    function recur(t){
      // Successive frames are sections of one tapered, twisted extrusion.
      // A periodic offset lets each new frame emerge without a jump at the seam.
      const count=21,shift=(t*.58)%1;
      const yaw=.64+.10*sin(.44*t)+.18*f.mx, tilt=.44+.085*cos(.57*t)+.105*f.my;
      const cv=cos(tilt),sv=sin(tilt),cw=cos(yaw),sw=sin(yaw);
      const angle=.06+.15*sin(.47*t)+f.mx*.18;
      function frame(a){
        const r=65.5*exp(-2.05*a),ang=angle+2.95*a+.08*sin(.6*t-5*a);
        const c=cos(ang)*r,s=sin(ang)*r;
        const corner=(x,y)=>{
          const u=c*x-s*y,v=s*x+c*y,z=182*a;
          return [165+u*cw+(z-56)*sw,115+v*cv+sv*(u*sw-.77*z*cw)];
        };
        return [corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)];
      }
      const pulse=(t/6.8)%1;
      const guide=line(76,v=>frame(v)[1]);
      shadow([140,202],104,10,.13);
      for(let j=0;j<4;j++){
        path(line(63,v=>frame(v)[j]),p[2],1,.46);
      }
      for(let i=count-1;i>=0;i--){
        const a=(i+shift)/count, b=Math.min(1,a+1/count);
        const near=frame(a),far=frame(b);
        const alpha=ease(a*count+.05)*ease((1-a)*count);
        const light=exp(-260*(a-pulse)**2)*ease(pulse*10)*ease((1-pulse)*10);
        for(let j=0;j<4;j++){
          const k=(j+1)%4;
          path([near[j],near[k],far[k],far[j]],null,0,(j%2?.09:.19)*alpha,j%2?p[2]:p[3]);
        }
        path([...near,near[0]],p[6],4,alpha*.84);
        path([...near,near[0]],p[1],2.3-a*.83,alpha*(.92-.36*a));
        if(light>.01)path([...near,near[0]],p[5],2.8,light*alpha);
      }
      const front=frame(0);
      path([...front,front[0]],p[0],2.7,.96);
      front.forEach((v,i)=>bead(v,i===1?4.1:3,p[6],p[0],1.4));
      const glow=ease(pulse*12)*ease((1-pulse)*12);
      path(guide,p[5],1.4,.4);
      path(line(26,v=>frame(Math.max(0,pulse-.14*(1-v)))[1]),p[5],2.6,.88*glow);
      const v=frame(pulse)[1];
      ring(v,10,p[5],1.25,.6*glow);pearl(v,6.3,true,glow);
    }
    function surface(t){
      // Draw strips from back to front so the highlighted section disappears
      // on the far side of each ridge. A fine projection marks its footprint.
      const a=.65+.095*sin(.42*t)+.13*f.mx,ca=cos(a),sa=sin(a);
      const tilt=1+f.my*.105;
      const zAt=(x,y)=>.84*exp(-3.68*((x-.31)**2+(y+.39)**2))
        -.46*exp(-5.7*((x+.36)**2+(y-.24)**2))+.12*sin(4.6*x+3*y-.64*t);
      const project=(x,y,z)=>[170+121*x*ca-83*y*sa,108+tilt*(52*x*sa+53*y*ca)-92*z];
      const point=(x,y)=>project(x,y,zAt(x,y));
      const mark=.92*sin(.74*t+.39);
      const N=26,cols=54;
      const rows=Array.from({length:N+1},(_,i)=>2*i/N-1);
      rows.push(mark);rows.sort((a,b)=>a-b);
      const prev=rows.indexOf(mark);
      const slices=rows.map(y=>line(cols+1,u=>point(2*u-1,y)));
      shadow([171,161],132,43,.105);
      const projected=line(40,u=>project(2*u-1,mark,-.245));
      g.setLineDash([3,4]);path(projected,p[5],1.45,.75);
      for(const i of [0,cols])path([slices[prev][i],projected[i===0?0:39]],p[5],1.2,.8);
      g.setLineDash([]);
      const wash=grad(130,25,185,176,p[4],p[6],p[3]);
      for(let i=0;i<rows.length;i++){
        const curve=slices[i];
        if(i){
          const last=slices[i-1];
          path([...last,...curve.slice().reverse()],null,0,.97,wash);
          for(let j=0;j<=cols;j+=3){
            path([last[j],curve[j]],j===0||j===cols?p[0]:p[2],j%9===0?1.4:1.03,.84);
          }
        }
        if(i===prev){
          path(curve,p[6],6.3,.97);path(curve,p[5],3.8);
          for(let j=0;j<=cols;j+=9)bead(curve[j],3.4,p[5],p[6],1.1);
          pearl(curve[36],5.8,true);
        }else{
          const strong=(i-(i>prev))%5===0;
          path(curve,strong?p[0]:p[1],strong?1.98:1.17,strong?.94:.79);
        }
      }
      path(slices[prev],p[5],2.4,.47);
      pearl(slices[prev][0],5.5,true);
    }
    function label(){
      if(!number)return;
      const zh=root.lang==='zh-CN';
      const names=zh?['','导航路径','递归结构','曲面示意图']:['','navigation','recursion','surface'];
      const verb=zh?(f.playing?'暂停':'播放'):(f.playing?'Pause ':'Play ');
      button.title=verb+names[number];button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-pressed',f.playing);
    }
    f.draw=()=>{
      g.setTransform(ctxScale,0,0,ctxScale,0,0);
      g.clearRect(0,0,340,220);
      g.lineJoin=g.lineCap='round';
      [flow,navigate,recur,surface][number](f.t);
    };
    f.refresh=()=>{label();p=palette();f.draw()};
    if(number)button.onclick=()=>{f.playing=!f.playing;label();run()};
    holder.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||reduced.matches)return;
      const r=holder.getBoundingClientRect();
      f.wantX=2*(e.clientX-r.left)/r.width-1;f.wantY=2*(e.clientY-r.top)/r.height-1;
    });
    holder.addEventListener('pointerleave',()=>{f.wantX=0;f.wantY=0});
    holder.parentElement.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!reduced.matches)f.aim=1});
    holder.parentElement.addEventListener('pointerleave',()=>f.aim=0);
    f.refresh();drawings.push(f);holder.classList.add('ready');
  }
  function enabled(){return !document.hidden&&!document.querySelector('dialog[open]')&&drawings.some(d=>d.visible&&d.playing)}
  function tick(now){
    if(!last)last=now;
    const focused=drawings.some(f=>f.visible&&f.playing&&f.aim);
    if(now-last>=(focused?15.8:31.5)){
      const dt=Math.min(.12,(now-last)*.001);last=now;
      for(const f of drawings)if(f.visible&&f.playing){
        const damp=1-exp(-dt*6.3);
        f.hover+=(f.aim-f.hover)*damp;
        f.mx+=(f.wantX-f.mx)*damp;f.my+=(f.wantY-f.my)*damp;
        f.t+=dt*(.9+.19*f.hover);
        f.draw();
      }
    }
    raf=requestAnimationFrame(tick);
  }
  function run(){
    cancelAnimationFrame(raf);last=0;
    if(enabled())raf=requestAnimationFrame(tick);
  }
  document.querySelectorAll('.study .thumb').forEach(study);
  if('IntersectionObserver'in window){
    const watch=new IntersectionObserver(entries=>{
      for(const e of entries)drawings.find(f=>f.holder===e.target).visible=e.isIntersecting;
      run();
    });
    drawings.forEach(f=>watch.observe(f.holder));
  }else{drawings.forEach(f=>f.visible=true);run()}
  function setAll(play){globalRun=play;drawings.forEach(f=>{f.playing=play;f.refresh()});run()}
  document.addEventListener('kinetics',e=>setAll(e.detail));
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',()=>setAll(!reduced.matches));
  new MutationObserver(()=>drawings.forEach(f=>f.refresh())).observe(root,{attributes:true,attributeFilter:['lang','data-theme']});
  const watcher=new MutationObserver(run);
  document.querySelectorAll('dialog').forEach(d=>watcher.observe(d,{attributes:true,attributeFilter:['open']}));
})();
