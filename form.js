/* Parametric drawing in WebGL. Points are sampled once in object space,
   so the same view can be revisited without re-seeding the drawing. */
function createSculpture(canvas) {
  const gl = canvas.getContext("webgl2", {alpha:true, premultipliedAlpha:true, antialias:false,depth:false});
  if (!gl) return null;
  const {sin,cos,PI,sqrt,pow}=Math, tau=PI*2;
  function shader(kind,source) {
    const s=gl.createShader(kind);
    gl.shaderSource(s,source); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 p0;
    layout(location=1) in vec3 a0;
    layout(location=2) in vec3 p1;
    layout(location=3) in vec3 a1;
    layout(location=4) in vec3 p2;
    layout(location=5) in vec3 a2;
    uniform mat3 T0,T1,T2;
    uniform vec3 screen,weights,clocks;
    uniform ivec3 kind;
    uniform float sizeScale, debut;
    out float alpha,tint,gilt;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

    // Each surface has its own material coordinates. The particle stays
    // attached to the same strand as the surface moves through space.
    vec3 unfold(vec3 p,int id,float t,inout vec3 style,out float gold){
      gold=0.;
      if(id==3){
        float a=p.x,r=p.y,s=p.z;
        float w=5.*a;
        float phase=t*1.04;
        float breath=sin(phase-2.6*r+.32*sin(w));
        float theta=a+2.06*(1.-r)+.22*breath-.105*t;
        float radius=.18+r*(2.90+.325*cos(w)+.087*cos(2.*w+1.8*r)+.102*breath)+s;
        float z=.52+.37*cos(r*6.8)-.86*r+1.08*r*sin(w-.25)+.15*r*sin(2.*w+.7)
                +.32*r*sin(phase+.6*w-2.1*r)+s;
        style.z+=.21*cos(w+.84)+.32-.48*r;
        float rim=smoothstep(.979,.997,r);
        gold=rim*(.55+.45*cos(3.*a+t))+.72*(1.-smoothstep(.01,.22,r));
        return vec3(1.15*radius*cos(theta),radius*sin(theta),z);
      }
      if(id==4){
        float a=length(p.xy-vec2(1.34,0.)),b=length(p.xy+vec2(1.34,0.));
        vec2 wave=cos(4.15*vec2(a,b)-vec2(1.62*t))/sqrt(1.+vec2(a,b)*.68);
        float z=.94*(wave.x+wave.y);
        style.z+=.52*z;
        gold=smoothstep(.89,1.4,z)*.97;
        return vec3(p.xy,z+p.z);
      }
      if(id==5){
        float h=p.x, a=h*2.4+.84*t;
        vec2 ring=turn(a)*p.yz;
        float b=.5+.5*cos(2.*h-t*2.);
        ring*=1.+.11*b;
        style.z+=ring.x*.26;
        gold=smoothstep(.83,.998,b)*.76;
        return vec3(h,ring.x,ring.y);
      }
      if(id==0){
        float u=atan(p.y,p.x)*3.-t*.68;
        gold=.6*pow(.5+.5*cos(u+1.1*p.z),12.);
      }
      if(id==1){
        float head=fract(float(gl_VertexID)/247600.-t*.072);
        float on=1.-smoothstep(.001,.021,head);
        gold=on;style.y+=on*1.5;
      }
      if(id==2){
        float a=atan(p.y,p.x);
        gold=.8*pow(.5+.5*cos(a-1.07*t),18.);
      }
      return p;
    }
    void main(){
      vec3 w=weights;
      float swirl=max(0.,1.-dot(w,w));
      if(swirl>.0001){
        float phase=float(gl_VertexID)*.0031;
        vec3 adv=sin(vec3(phase)+vec3(0.,2.094,4.189));
        w*=vec3(1.)+adv*swirl*.62;
        w/=dot(w,vec3(1.));
      }
      vec3 m=a0;float g;
      vec3 v=(T0*unfold(p0,kind.x,clocks.x,m,g))*w.x;
      vec3 style=m*w.x;gilt=g*w.x;
      if(w.y>0.){
        m=a1;v+=(T1*unfold(p1,kind.y,clocks.y,m,g))*w.y;
        style+=m*w.y;gilt+=g*w.y;
      }
      if(w.z>0.){
        m=a2;v+=(T2*unfold(p2,kind.z,clocks.z,m,g))*w.z;
        style+=m*w.z;gilt+=g*w.z;
      }
      if(swirl>.0001){
        v.xy=turn(swirl*(.36+.32*v.z))*v.xy;
        v*=1.+swirl*.24;
      }
      float fade=1.;
      if(debut<1.){
        float rank=fract(float(gl_VertexID)*.00051);
        float f=1.-smoothstep(.24*rank,.58+.42*rank,debut);
        v.xy=turn(f*(2.4+.19*v.z))*v.xy*(1.+.6*f);
        v.z+=f*sin(19.*rank)*2.;
        fade=1.-.95*f;gilt+=.28*f;
      }
      float p=1./(1.-v.z*.026);
      gl_Position=vec4(v.xy*p*sizeScale*screen.xy,0.,1.);
      float size=style.y*screen.z*p;
      gl_PointSize=max(1.25,size);
      alpha=style.x*min(1.,size*size/1.56)*(.94+.09*v.z)*(1.-swirl*.64)*fade;
      tint=clamp(.40+.14*v.z+style.z,0.,1.);
    }
`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in float alpha,tint,gilt;
    uniform vec3 shadow,highlight,foil;
    out vec4 color;
    void main(){
      vec2 xy=(gl_PointCoord-.5)*2.;
      float a=alpha*(1.-smoothstep(.24,1.,dot(xy,xy)));
      color=vec4(mix(mix(shadow,highlight,tint),foil,clamp(gilt,0.,1.))*a,a);
    }`));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc=k=>gl.getUniformLocation(program,k);
  const screen=loc('screen'),sizeScale=loc('sizeScale'),weights=loc('weights');
  const kind=loc('kind'),clock=loc('clocks'),debut=loc('debut'),foil=loc('foil');
  const matrices=[0,1,2].map(i=>loc('T'+i)), colors=['shadow','highlight'].map(loc);
  const palette=[
    [[.085,.510,.450,.010,.113,.158],[.21,.64,.59,.77,.945,.878]],
    [[.763,.248,.307,.256,.036,.126],[.77,.31,.41,1.,.78,.75]],
    [[.31,.452,.628,.074,.084,.239],[.48,.62,.90,.85,.89,.99]],
    [[.035,.574,.482,.005,.118,.146],[.10,.57,.53,.84,1.,.925]],
    [[.058,.638,.753,.035,.128,.344],[.2,.54,.86,.82,.97,1.]],
    [[.878,.394,.23,.204,.067,.168],[.875,.33,.221,1.,.87,.63]]
  ];
  function rotation(x,y,z){
    const c=cos(x),s=sin(x),u=cos(y),v=sin(y),h=cos(z),k=sin(z);
    return [u*h,u*k,v, -s*v*h-c*k,c*h-s*v*k,s*u, -c*v*h+s*k,-c*v*k-s*h,c*u];
  }
  // Only requested geometries are uploaded. The unused vertices of each
  // buffer carry zero opacity, so no points pop during a transition.
  const shapes=[], limit=326700;
  function prepare(id){
    if(shapes[id]||gl.isContextLost())return;
    const sample=points(id),count=sample.length/6;
    const data=new Float32Array(limit*6);
    data.set(sample);
    for(let i=count;i<limit;i++){
      const j=(i-count)*6;
      data.set(sample.subarray(j,j+6),i*6);data[i*6+3]=0;
    }
    const buf=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    shapes[id]={buf,count};
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const normalize=v=>{let n=Math.hypot(...v);return v.map(k=>k/n)};
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  function points(id){
    let seed=187, data=new Float32Array(360000*6), n=0;
    const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296};
    const g=()=>r()+r()+r()-1.5;
    const dot=(x,y,z,a,w,h=0)=>{
      data[n++]=x;data[n++]=y;data[n++]=z;data[n++]=a;data[n++]=w;data[n++]=h;
    };
    function center(t) {
      return [sin(t)+2*sin(2*t), cos(t)-2*cos(2*t), -sin(3*t)*1.11];
    }
    if(id===0){
      const sections=2300,frames=[];
      for(let i=0;i<sections;i++) {
        const t=i/sections*tau, p=center(t), q=center(t+.001);
        let tangent=normalize(q.map((k,j)=>k-p[j]));
        const a=normalize(cross(tangent,[0,0,1])),b=cross(a,tangent);
        frames.push([p,a,b,t]);
      }
      function tube(i,theta,radius,a,w,h) {
        const [p,x,y,t]=frames[i];
        const u=theta+t*2.0+.2*sin(t*3);
        let rad=radius*(.68+.175*cos(t*3)+.061*sin(4*u-3*t)+.035*sin(7*u+4*t));
        const k=rad*cos(u),l=rad*sin(u);
        dot(p[0]+k*x[0]+l*y[0],p[1]+k*x[1]+l*y[1],p[2]+k*x[2]+l*y[2],a,w,h+.36*cos(u+t*3));
      }
      for(let i=0;i<92000;i++){
        const a=r(),spread=pow(a,4);
        tube(~~(r()*sections),tau*r(),1+g()*(.085+spread*1.34),.22+r()*.74,(1.13+pow(r(),3)*1.46),g()*.45);
      }
      for(let j=0;j<94;j++){
        let theta=(j+.25*r())/94*tau, rad=.995+g()*.028, a=.24+.42*r(), w=1.23+r()*.82;
        for(let i=0;i<sections;i++){
          if (r()<.07)continue;
          tube(i,theta,rad+.011*g(),a,w,0);
        }
      }
    }
    if(id===1) {
      // A fourth-order Runge–Kutta integration of the Lorenz system.
      const f=([x,y,z])=>[10*(y-x),x*(28-z)-y,x*y-(8/3)*z];
      let p=[.1,0,0];
      const step=.003;
      const predict=(d,h)=>p.map((v,j)=>v+h*d[j]);
      for(let k=0;k<127000;k++){
        let a=f(p),b=f(predict(a,step/2)),c=f(predict(b,step/2)),d=f(predict(c,step));
        p=p.map((v,j)=>v+step*(a[j]+2*b[j]+2*c[j]+d[j])/6);
        if(k<3200)continue;
        const [x,y,z]=p, u=x*.168,v=(z-24)*.131,w=(y-x)*.172;
        dot(u,v,w,.72,1.39,.29*sin(k*.006));
        let spread=(.04+pow(r(),5)*.64);
        dot(u+g()*spread,v+g()*spread,w+g()*spread,.16+r()*.59,.84+r()*1.3,g()*.24);
      }
    }
    if(id===2) {
      // The opposite edges meet after a half turn.
      for(let j=0;j<165;j++){
        let t0=(j/164-.5)*2.56, a=.29+.43*r(), w=1.08+r()*.82;
        for(let i=0;i<1980;i++){
          const t=(i+r()*.56)/1980*tau, cloud=r()<.38;
          const b=cloud?.1+pow(r(),4)*.94:.004;
          const u=t0+g()*b, v=t*.5+1.04, rad=2.28+u*cos(v);
          dot(rad*cos(t)+g()*b,rad*sin(t)+g()*b,u*sin(v)+g()*b,cloud?a*r():a,cloud?1+r()*1.2:w,.44*sin(2*v)+.13*g());
        }
      }
    }
    if(id===3){
      // A family of fine contour lines and a second family of radial filaments.
      for(let j=0;j<124;j++){
        const depth=.030+.970*((j+r()*.8)/124),a=.22+.43*r();
        const width=1.05+r()*.83;
        for(let i=0;i<1450;i++){
          let s=g()*.014;
          dot(tau*(i+.9*r())/1450,depth+g()*.0009,s,a*(.64+.36*depth),width,g()*.075);
        }
      }
      for(let j=0;j<274;j++){
        const t=tau*(j+.55*r())/274;
        for(let i=0;i<223;i++){
          dot(t,(i+r())/223,g()*.01,.28+r()*.40,1.43,.26);
        }
      }
      for(let i=0;i<69000;i++){
        const rad=r(), jitter=Math.pow(r(),6);
        dot(tau*r(),Math.sqrt(rad)+jitter*g()*.21,jitter*g()*.67,.15+r()*.73,1.17+pow(r(),4)*1.95,g()*.39);
      }
    }
    if(id===4){
      // Wave fronts sampled in a rectangle. Keep the parametric grid visible.
      for(let row=0;row<181;row++){
        let y=(row/180-.5)*4.32;
        const a=.34+r()*.42, w=1.14+r()*.74;
        for(let i=0;i<984;i++){
          const x=(i/983-.5)*6.1;
          dot(x,y,g()*.004,a,w,.05*sin(x*2.3));
        }
      }
      for(let j=0;j<104;j++){
        const x=(j/103-.5)*6.1;
        for(let i=0;i<536;i++)dot(x,(i/535-.5)*4.32,0,.27,1.36,.2);
      }
      for(let i=0;i<57500;i++){
        const s=pow(r(),5)*.63;
        dot((r()-.5)*6.1+g()*s,(r()-.5)*4.32+g()*s,s*g(),.18+.65*r(),1.24+pow(r(),4)*1.7,g()*.22);
      }
    }
    if(id===5){
      // Two strands coiled around x. Sparse crossbars link opposite points.
      for(let side of [-1,1]){
        for(let j=0;j<70;j++){
          const o=tau*(j+r()*.4)/70, w=1.27+.85*r(), a=.3+.41*r();
          for(let i=0;i<1340;i++){
            const h=6.8*((i+r()*.48)/1340-.5);
            const b=o+3.4*h,rad=.213+.039*cos(4*b+h*2)+g()*.01;
            dot(h,side*(1+rad*cos(b)),rad*sin(b),a,w,.14*sin(b)+side*.2);
          }
        }
        for(let i=0;i<35500;i++){
          const h=6.8*(r()-.5), b=tau*r(),rad=.22+g()*pow(r(),4)*.74;
          dot(h+g()*.02,side+rad*cos(b),rad*sin(b),.21+r()*.74,1.26+pow(r(),3)*1.62,side*.2);
        }
      }
      for(let j=0;j<31;j++){
        const x=.217*(j-15);
        for(let i=0;i<1230;i++){
          const b=r()*tau,s=.038+.018*g(),v=2*r()-1;
          dot(x+cos(b)*s,v,sin(b)*s,.43,1.53,-.14);
        }
      }
    }
    return data.subarray(0,n);
  }
  // Keep the undistorted image in an RGBA framebuffer. The optical pass
  // can then resample the very same frame, even with the animation paused.
  const target=gl.createFramebuffer(), tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const optics=gl.createProgram();
  gl.attachShader(optics,shader(gl.VERTEX_SHADER,`#version 300 es
    void main(){
      vec2 v=vec2((gl_VertexID << 1) & 2,gl_VertexID & 2);
      gl_Position=vec4(v*2.-1.,0.,1.);
    }`));
  gl.attachShader(optics,shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    uniform vec3 lens;
    uniform vec2 tilt;
    uniform sampler2D source;
    uniform float nocturne;
    out vec4 color;
    vec3 paper;
    vec3 sampleInk(vec2 uv) {
      vec4 p=texture(source,uv);
      return p.rgb+paper*(1.-p.a);
    }
    float bell(float d,float s){return exp(-d*d/(s*s));}
    void main(){
      vec2 resolution=vec2(textureSize(source,0));
      vec2 uv=gl_FragCoord.xy/resolution;
      vec4 base=texture(source,uv);
      if(lens.z<=0.){color=base;return;}
      float radius=lens.z*resolution.x;
      vec2 q=(uv-lens.xy)*resolution/radius;
      if(dot(q,q)>2.85){color=base;return;}
      float velocity=length(tilt);
      vec2 axis=tilt/max(.0001,velocity);
      vec2 dir=q*(1.+.06*velocity)-axis*dot(q,axis)*(.16*velocity);
      float r=length(dir), pixel=1./radius;
      float e=1.-r;
      vec2 n=dir/max(r,.0001);
      vec2 light=normalize(vec2(-.52,.85)+tilt*.25);
      float h=dot(n,light);
      // Soft cast shadow and narrow contact shadow.
      float s=length(dir+light*.117);
      float shade=bell(max(s-.94,0.),.188)*.137+bell(max(s-.967,0.),.055)*.084;
      color=vec4(base.rgb*(1.-shade)+vec3(.05,.12,.11)*shade,base.a+shade*(1.-base.a));
      if(r>1.+pixel)return;
      paper=mix(vec3(250.,249.,245.),vec3(19.,25.,23.),nocturne)/255.;
      
      // Ray displacement is shallow across the face and steep at the rolled rim.
      float bevel=smoothstep(.72,1.01,r);
      float mag=.635+.060*r*r-.295*bevel*bevel;
      float fold=smoothstep(.943,1.,r);
      vec2 ray=lens.xy+(q*mag+.015*tilt)*radius/resolution;
      vec2 fringe=n*(.001+.018*bevel*bevel)*radius/resolution;
      vec3 glass=vec3(sampleInk(ray-fringe).r,sampleInk(ray).g,sampleInk(ray+fringe).b);
      vec2 reflected=lens.xy+(q*(.91-1.68*fold))*radius/resolution;
      glass=mix(glass,sampleInk(reflected),.55*fold);
      glass*=mix(vec3(1.),vec3(.69,.84,.86),.38*bevel+bell(e-.028,.025)*.45);
      glass=mix(glass,vec3(.75,.91,.92),.027+.10*bevel);
      // Curved specular reflections from a diffuse window and its two strip lights.
      float sheen=bell(dot(dir,light)-.83,.27)*(.22+.08*h);
      float edge=bell(e-.012,.012)*(.39+.57*abs(h));
      float gleam=bell(e-.046,.022)*(.18+.79*pow(max(h,0.),4.));
      gleam+=bell(e-.092,.032)*bell(h-.945,.10)*.70;
      gleam+=bell(e-.105,.055)*pow(max(-h,0.),5.)*.74;
      gleam+=bell(e-.022,.009)*(.2+.8*abs(h));
      gleam+=bell(e-.17,.022)*pow(max(-h,0.),15.)*.30;
      glass=mix(glass,vec3(1.),min(1.,sheen+gleam+edge));
      glass=mix(glass,vec3(.065,.17,.17),bell(e-.001,.006)*(.38-.15*h));
      color=mix(color,vec4(glass,1.),smoothstep(-pixel,pixel,e));
    }`));
  gl.linkProgram(optics);
  if(!gl.getProgramParameter(optics,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(optics));
  const lensLoc=gl.getUniformLocation(optics,'lens');
  const tiltLoc=gl.getUniformLocation(optics,'tilt');
  const nightLoc=gl.getUniformLocation(optics,'nocturne');
  const views=palette.map(()=>rotation(0,0,0)),scale=palette.map(()=>1);
  function refract(dark=false,glass=null) {
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.disable(gl.BLEND);gl.useProgram(optics);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    const {x,y,r,vx=0,vy=0}=glass||{x:0,y:0,r:0};
    gl.uniform3f(lensLoc,x,1-y,r);gl.uniform2f(tiltLoc,vx,-vy);
    gl.uniform1f(nightLoc,dark?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  // At rest only one geometry is bound. Transitions can be steered mid-flight.
  const times=new Array(6).fill(0);
  let previousMapping='';
  function render(id,x,y,z,zoom=1,dark=false,glass=null,part=null,time=0,opening=1) {
    prepare(id);
    const blend=part||palette.map((_,i)=>+(id===i));
    views[id]=rotation(x,y,z);scale[id]=zoom;times[id]=time;
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.useProgram(program);gl.enable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT);
    const ids=blend.map((_,i)=>i).filter(i=>blend[i]>0).sort((i,j)=>blend[j]-blend[i]).slice(0,3);
    const sum=ids.reduce((a,i)=>a+blend[i],0);
    const mix=[0,0,0], clocks=[0,0,0], keys=[0,0,0];
    const mapping=ids.join(',');
    let count=0,k=0;
    const tint=[0,0,0,0,0,0];
    for(let slot=0;slot<3;slot++){
      const i=ids[slot];
      if(i===undefined){
        if(previousMapping!==mapping){
          gl.disableVertexAttribArray(2*slot);gl.disableVertexAttribArray(2*slot+1);
        }
        continue;
      }
      if(mapping!==previousMapping){
        gl.bindBuffer(gl.ARRAY_BUFFER,shapes[i].buf);
        for(let j=0;j<2;j++){
          const index=slot*2+j;
          gl.enableVertexAttribArray(index);
          gl.vertexAttribPointer(index,3,gl.FLOAT,false,24,12*j);
        }
      }
      const w=blend[i]/sum;
      mix[slot]=w;clocks[slot]=times[i];keys[slot]=i;
      gl.uniformMatrix3fv(matrices[slot],false,views[i]);
      k+=scale[i]*w;count=Math.max(count,shapes[i].count);
      for(let j=0;j<6;j++)tint[j]+=palette[i][+dark][j]*w;
    }
    previousMapping=mapping;
    gl.uniform3fv(colors[0],tint.slice(0,3));
    gl.uniform3fv(colors[1],tint.slice(3));
    gl.uniform1f(debut,opening);gl.uniform3iv(kind,keys);gl.uniform3fv(clock,clocks);
    gl.uniform3fv(weights,mix);gl.uniform1f(sizeScale,k);
    gl.uniform3f(screen,.26,.26*canvas.width/canvas.height,canvas.width/620);
    gl.uniform3f(foil,...(dark?[1.,.813,.465]:[.87,.55,.16]));
    gl.drawArrays(gl.POINTS,0,count);
    refract(dark,glass);
  }
  function resize(){
    const dpr=Math.min(1840/Math.max(1,canvas.clientWidth),Math.max(1.5,Math.min(2.45,window.devicePixelRatio*1.83)));
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*dpr));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*dpr));
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(!ok)throw Error('The offscreen color attachment is unavailable.');
  }
  return {render,resize,refract,prepare};
}
