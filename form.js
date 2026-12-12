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
    // style.z stores a scene-specific path parameter until projection.
    float pulse(float x,float width){
      float u=fract(x+.5)-.5;
      return exp(-u*u/(width*width));
    }
    vec3 unfold(vec3 p,int id,float t,inout vec3 style,out float gold){
      float v=style.z;
      gold=0.;
      if(id==0){
        // Curved links travel from sampled keys to queries on the same ring.
        p.x*=1.12;
        float a=atan(p.y,p.x);
        float f=sin(t*.85+.96*p.z-.54*p.x);
        float breathe=.5+.5*sin(t*.72+2.*a);
        p.xy=turn(-t*.093+.12*f)*p.xy*(.975+.06*breathe);
        p.z+=.19*sin(3.*a+.74*t)*smoothstep(.05,1.8,length(p.xy))+.18*f;
        float wave=pulse(v-t*.161,.029);
        style.z=.29*sin(2.*a+.5*p.z)+.24*f;
        gold=v<0.?.97:wave*.65+.33*smoothstep(2.64,3.47,length(p.xy));
        if(v<0.)style.y*=1.+.19*breathe;
        return p;
      }
      if(id==1){
        // Ribbons of downhill iterates on a fixed potential.
        float ridge=pulse(p.z*.96-t*.11,.087);
        style.z=.22*p.z+.22*sin(1.4*p.y+p.x);
        if(v>=0.){
          float spark=pulse(v-t*.23,.042);
          style.y*=1.+1.45*spark;
          style.x*=.77+.36*spark;
          gold=1.;
        }else{
          gold=.26*ridge;
          style.x*=.86+.31*ridge;
        }
        p.xy=turn(.082*sin(t*.46))*p.xy;
        return p;
      }
      if(id==2){
        // Sample of a recovery path between noisy points and a clean rosette.
        float u=p.x,b=p.y,w=p.z;
        float x=sin(3.*u+.6*sin(2.*u));
        float r=2.12+.66*cos(3.*u)+b*(.72+.24*x);
        float a=u+.58*b+.25*sin(3.*u+.8*b)+t*.115;
        float z=1.04*sin(3.*u+.9*b)+.24*cos(6.*u+.6*b)+.70*b*cos(3.*u);
        vec3 q=vec3(r*cos(a),r*sin(a),z);
        float haze=pow(.5+.5*sin(.74*t+u*2.+b*.46-2.3),3.);
        vec3 noise=vec3(sin(w*167.1+u),sin(w*382.7+b),sin(w*629.4+u));
        q+=noise*(.005+.005*abs(w)+haze*(.019+.24*abs(w)));
        q.z-=.15;
        q.z+=.21*cos(4.*u+t*.92);
        style.z=.34*b+.21*sin(u*3.+b*2.);
        style.x*=1.-.28*haze;
        gold=.26*haze+.83*smoothstep(.95,1.,abs(b));
        return q;
      }
      if(id==3){
        // Six positions in the public check sequence.
        float k=p.x*.165+.5;
        p.yz=turn(.23*sin(.73*t+k*5.)+t*.117)*p.yz;
        p.y+=.32*sin(t*.56+k*6.);
        float light=pulse(.87*k-.16*t,.021);
        gold=v<0.?1.:light;
        style.z=.4*cos(2.2*p.y)+.18*sin(2.3*p.x+p.y);
        style.y*=1.+.45*light;
        return p;
      }
      if(id==4){
        // Each sine/cosine pair advances at its own angular frequency.
        float s=p.x,b=p.y;
        float phase=(14.*s+.8*t)*exp2(-3.*b);
        float r=.63+1.36*b+.13*sin(3.14*s);
        vec2 yz=turn(phase+2.4*b)*vec2(r+p.z,0.);
        style.z=.29*sin(phase+2.*b)+.12*b;
        gold=.53*smoothstep(.975,1.,b)+.78*pulse(.5*s-.125*t,.018);
        return vec3(s*3.18,yz);
      }
      // A family of candidate routes with a reserved central region.
      if(v<0.){
        gold=.9+.1*sin(4.*p.y+t);
        p.xz=turn(t*.23)*p.xz;
        style.z=.25*p.y;
      }else{
        float s=sin(1.28*p.x-t*.64);
        p.yz=turn(.34*s+.14*t)*p.yz;
        float head=pulse(.148*p.x-.19*t+.23*v,.048);
        gold=head*.6;
        style.z=.27*s+.28*sin(8.*v);
        style.y*=1.+.44*head;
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
  const pigment=[
    [[.085,.510,.450,.010,.113,.158],[.21,.64,.59,.77,.945,.878]],
    [[.763,.248,.307,.256,.036,.126],[.77,.31,.41,1.,.78,.75]],
    [[.31,.452,.628,.074,.084,.239],[.48,.62,.90,.85,.89,.99]],
    [[.035,.574,.482,.005,.118,.146],[.10,.57,.53,.84,1.,.925]],
    [[.058,.638,.753,.035,.128,.344],[.2,.54,.86,.82,.97,1.]],
    [[.878,.394,.23,.204,.067,.168],[.875,.33,.221,1.,.87,.63]]
  ];
  const palette=[3,4,5,0,2,1].map(i=>pigment[i]);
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
  function points(id){
    let seed=187, data=new Float32Array(360000*6), n=0;
    const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296};
    const g=()=>r()+r()+r()-1.5;
    const dot=(x,y,z,a,w,h=0)=>{
      data[n++]=x;data[n++]=y;data[n++]=z;data[n++]=a;data[n++]=w;data[n++]=h;
    };
    const blend=(a,b,u)=>a+(b-a)*u;
    const exp=Math.exp;
    // Persistent geometry, with tapered ink and a sparse edge of free grains.
    function sphere(x,y,z,R,N,key,pale=1){
      for(let i=0;i<N;i++){
        const a=tau*r(),h=r()*2-1,m=R*(1+.055*g()),b=m*sqrt(1-h*h);
        dot(x+b*cos(a),y+b*sin(a),z+m*h,pale*(.37+.44*r()),1.15+1.08*r(),key);
      }
    }
    if(id===0){
      // The five queries look at a shared ring of keys. The weight controls
      // opacity on each of the fine, arched links in a fan.
      const H=5,N=160;
      for(let h=0;h<H;h++){
        const a=h*tau/H,phi=a+1.25;
        const scores=Array.from({length:N},(_,i)=>exp(7.4*cos(i*tau/N-a)));
        const total=scores.reduce((x,y)=>x+y,0);
        for(let j=-38;j<=38;j++){
          const v=j/38,k=(h*32+j+N)%N,w=scores[k]/total;
          const opacity=.12+.62*pow(w/.042,.43);
          const bend=v*1.49;
          const width=1.18+r()*.78;
          for(let i=0;i<703;i++){
            const t=(i+r())/703,s=sin(t*PI),u=.5-.5*cos(t*PI);
            const a1=a+bend*(1-u)+1.25*u+1.67*s-.32*v*s;
            const R=.54+pow(s,1.44)*(2.50+.50*v-.61*v*v)+.17*sin(2*PI*t)+.05*sin(6*a1)*s;
            const height=1.13*sin(2*PI*t)*s+.18*sin(a1*5)+.72*v*s;
            const b=r(),dust=b<.29?pow(r(),4):0;
            const jitter=.005+.43*dust;
            dot(R*cos(a1)+g()*jitter,R*sin(a1)+g()*jitter,
                height+g()*jitter,opacity*(1-.41*dust),width+dust*1.44,t+.056*h+.13*(v+1));
          }
        }
        for(let j=0;j<4;j++){
          const a1=phi+j*.062;
          sphere(.58*cos(a1),.58*sin(a1),.18*sin(5*a1),.045,220,-1);
        }
      }
      for(let j=0;j<28000;j++){
        const a=tau*r(),d=.27+r()*.39;
        dot(cos(a)*d,sin(a)*d,.19*sin(5*a)+.10*g(),.33,.92+r(),r()<.57?-1:r());
      }
    }
    if(id===1){
      const loss=(x,y)=>.091*x*x+.072*y*y-.68*cos(x*1.84+.61)*cos(1.52*y)+.25*sin(.84*x+2.65*y)-.61;
      const point=(x,y,a,w,dust)=>{
        const z=loss(x,y),s=.009+dust*.48;
        dot(x+s*g(),y+s*g(),z+s*g(),a,w,-1);
      };
      for(let j=0;j<=137;j++)for(let i=0;i<1024;i++){
        const y=4.48*(j/137-.5),x=6.15*((i+r())/1024-.5);
        point(x,y,j%5===0?.77:.40,j%5===0?1.9:1.34,0);
      }
      for(let j=0;j<=84;j++)for(let i=0;i<650;i++)point(6.15*(j/84-.5),4.48*((i+r())/650-.5),.36,1.44,0);
      for(let i=0;i<49000;i++)point(6.15*(r()-.5),4.48*(r()-.5),.21+.56*r(),1.24+pow(r(),3)*1.55,pow(r(),5));
      for(let [x,y] of [[-2.58,-1.7],[2.9,-1.76],[1.01,2.10],[-1.5,1.92],[2.96,.89]]){
        let start=r();
        for(let k=0;k<21;k++){
          const h=.001;
          const dx=(loss(x+h,y)-loss(x-h,y))/(2*h),dy=(loss(x,y+h)-loss(x,y-h))/(2*h);
          const u=x-.128*dx,v=y-.128*dy;
          const d=Math.hypot(x-u,y-v);
          if(d<.005)break;
          for(let z=0;z<d*405;z++){
            const f=r(),a=blend(x,u,f),b=blend(y,v,f);
            dot(a+.013*g(),b+.013*g(),loss(a,b)+.028,.92,2.55,start+(k+f)/16);
          }
          if(k%2===0)sphere(x,y,loss(x,y)+.035,.042,102,start+k/16);
          x=u;y=v;
        }
        sphere(x,y,loss(x,y)+.035,.064,228,start);
      }
    }
    if(id===2){
      for(let j=0;j<158;j++){
        const b=(j/157-.5)*2,alpha=.25+.45*r(),width=1.14+.86*r();
        for(let i=0;i<1510;i++){
          dot((i+r())*tau/1510,b+g()*.002,g()*.62,alpha,width);
        }
      }
      for(let i=0;i<67500;i++)dot(tau*r(),(r()-.5)*2+.055*g(),g()*2.58,.18+.6*r(),1.38+1.92*pow(r(),3));
    }
    if(id===3){
      // The merged six-step automaton from AuditFlow, Figure 3(f).
      const edges=[[0,1,1592],[1,8,189],[8,9,149],[9,13,1043],[13,20,19],[20,24,12],[24,25,40],[1,6,498],[6,10,233],[10,13,262],[13,18,246],[18,22,408],[22,25,631],[6,9,360],[13,17,1172],[17,21,1234],[21,25,1495],[9,14,239],[14,17,244],[18,21,239],[6,12,102],[12,14,107],[1,5,894],[5,12,134],[12,13,131],[0,2,536],[2,5,274],[5,10,255],[10,14,296],[14,18,387],[5,9,803],[0,4,45],[4,5,29],[17,22,210],[2,6,189],[4,6,8],[10,16,30],[16,17,46],[9,16,36],[20,21,19],[16,20,14],[20,22,13],[17,24,16],[2,8,73],[8,10,98],[8,12,22],[12,16,21],[5,11,5],[11,15,2],[15,19,3],[19,23,5],[23,25,8],[4,7,1],[7,10,2],[14,19,1],[16,18,26],[18,24,12],[17,23,3],[11,13,3],[4,8,7],[14,20,11],[16,19,2],[19,21,3],[11,16,1],[9,15,2],[15,17,1],[1,7,11],[7,12,1],[7,9,8],[13,19,2],[7,11,1],[0,3,1],[3,6,1],[6,11,1],[11,14,1]];
      const nodes=Array.from({length:26},(_,i)=>{
        if(i===0||i===25)return [i===0?-3.26:3.26,0,0];
        const layer=1+Math.floor((i-1)/4);
        const a=(i-1)%4*PI*.5+layer*.82+.26;
        const rad=1.16+.62*sin(PI*layer/6);
        return [(layer-3)*(2.11/2),rad*cos(a),rad*sin(a)];
      });
      for(const [a,b,count] of edges){
        const from=nodes[a],to=nodes[b],q=Math.log1p(count)/7.38;
        for(let strand=0;strand<4+q*21;strand++){
          const c=tau*r(),s=.031+.19*q*r(),f=g()*.15,w=1.17+.95*r();
          for(let j=0;j<174;j++){
            const u=(j+r())/174,t=u*u*(3-2*u),k=sin(PI*u),m=c+t*PI;
            const dust=.013+(r()<.13?.36*pow(r(),3):0);
            dot(blend(from[0],to[0],u)+dust*g()+f*k,
                blend(from[1],to[1],t)+k*s*cos(m)+dust*g(),
                blend(from[2],to[2],t)+k*s*sin(m)+dust*g(),.092+.53*q,w,q);
          }
        }
      }
      nodes.forEach(([x,y,z],i)=>{
        const R=i===0||i===25?.115:.076;
        sphere(x,y,z,R,600,-1);
        for(let k=0;k<420;k++){
          const a=k*tau/420;
          dot(x,y+2.0*R*sin(a),z+2.0*R*cos(a),.26,1.16,.7);
        }
      });
    }
    if(id===4){
      for(let j=0;j<128;j++){
        const b=j/128,alpha=.27+.53*r(),w=1.16+.92*r();
        for(let i=0;i<1560;i++){
          const dust=.011+.58*(r()<.15?pow(r(),4):0);
          dot(((i+r())/1560-.5)*2,b+dust*g()*.022,dust*g(),alpha,w);
        }
      }
      for(let j=0;j<=57;j++){
        const s=2*j/57-1;
        for(let i=0;i<780;i++)dot(s,i/780,g()*.006,.37,1.27);
      }
      for(let i=0;i<48500;i++){
        const b=pow(r(),5);
        dot(2*r()-1,r(),.65*g()*b,.16+.52*r(),1.26+1.2*b);
      }
    }
    if(id===5){
      sphere(0,0,0,.835,27300,-1,.58);
      for(let j=0;j<43;j++){
        const a=j/42*PI,z=.84*cos(a);
        for(let i=0;i<538;i++){
          const q=tau*i/538;
          dot(.84*sin(a)*cos(q),.84*sin(a)*sin(q),z,.59,1.48,-1);
        }
      }
      for(let i=0;i<430;i++){
        const s=(i+.2*r())/430,a=tau*s;
        const radius=.86+.39*sin(3*a)+.16*sin(5*a)+.09*g();
        const width=1.21+.79*r(),alpha=.31+.42*r();
        for(let j=0;j<603;j++){
          const x=6.78*((j+r())/603-.5);
          const spread=1.29*exp(-.77*x*x)+.16*cos(1.2*x+3*a);
          const rad=Math.max(radius+spread,Math.sqrt(Math.max(0,1.35**2-x*x)));
          const w=a+x*.53+.49*sin(x*.75+2*a);
          const jitter=.01+.57*(r()<.16?pow(r(),4):0);
          dot(x+jitter*g(),rad*cos(w)+jitter*g(),rad*sin(w)+jitter*g(),alpha,width,s);
        }
      }
    }
    if(n>limit*6)throw Error('Geometry exceeds point buffer');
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
