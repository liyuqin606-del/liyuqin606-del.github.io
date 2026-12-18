// Fine-line figures for the journal. All geometry is produced at build time.
const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i,i/count)).join('');
const fix=n=>+n.toFixed(2);
const spark=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r})" fill="var(--foil)" d="M0 -1Q.08 -.09 .84 0Q.08 .09 0 1Q-.08 .09 -.84 0Q-.08 -.09 0 -1Z"/>`;
// Combine two angular frequencies. Varying their relative phase traces the ribbons.
const designs={
  'memories-that-never-happened':[3,16,3,8,-1,-26],
  'in-the-superlative':[4,10,3,13,1,24],
  'holding-on-is-everything':[2,10,1,13,-1,-15],
  'life-in-four-seasons':[1,8,3,13,-1,-37],
  'the-feast-is-ending':[5,13,2,11,-1,15],
  'towards-ithaca':[3,13,4,7,-1,-34]
};
const tau=2*Math.PI;
function ribbon([m,a,n,b,sign],phase,steps){
  const point=t=>{
    const r=49+a*Math.cos(m*t+phase)+b*Math.sin(n*t+sign*phase);
    return [r*Math.cos(t),r*Math.sin(t)];
  };
  const xy=p=>p.map(x=>+x.toFixed(1)).join(' ');
  let start=point(0);
  // Fit a quadratic through both endpoints and the sampled midpoint of each arc.
  return 'M'+xy(start)+'Q'+repeat(steps,(i,t)=>{
    const mid=point((t+.5/steps)*tau),end=point((t+1/steps)*tau);
    const control=mid.map((v,j)=>2*v-(start[j]+end[j])/2);
    start=end;
    return xy(control)+' '+xy(end)+' ';
  })+'Z';
}
export function medallion(slug,large=false){
  const design=designs[slug]||[5,12,2,9,1,-32];
  const tilt=design[5];
  const coils=repeat(large?27:15,(_,t)=>`<path d="${ribbon(design,t*tau,large?46:32)}"/>`);
  const dial=large?`<g class="calendar" stroke="currentColor" fill="none" stroke-width=".55">
    <circle r="102" opacity=".38"/><circle r="111" stroke-dasharray=".55 5.262" opacity=".68"/>
    <path opacity=".62" d="${repeat(60,(i,t)=>{
      const x=Math.sin(Math.PI*2*t),y=Math.cos(Math.PI*2*t),r=i%5?105:109;
      return `M${fix(102*x)} ${fix(102*y)}L${fix(r*x)} ${fix(r*y)}`;
    })}"/>
    <circle cx="-102" r="2.2" fill="var(--paper)"/><circle cy="-102" r="2.2" fill="var(--paper)"/>
  </g>
  <g class="satellite"><circle cx="0" cy="-111" r="3.8" fill="var(--foil)"/>
    <circle cx="0" cy="-111" r="6.3" stroke="var(--foil)" fill="none" stroke-width=".5"/>
  </g>
  ${spark(111,-51,7)}${spark(121,-46,2.6)}${spark(-106,62,5)}`:'';
  return `<svg class="medallion" viewBox="${large?'-148 -130 296 260':'-110 -86 220 172'}" aria-hidden="true" focusable="false" fill="none">
    <defs><linearGradient id="filament" gradientUnits="userSpaceOnUse" x1="-64" y1="-48" x2="64" y2="60"><stop stop-color="currentColor"/><stop offset=".55" stop-color="currentColor"/><stop offset="1" stop-color="var(--foil)"/></linearGradient></defs>
    ${dial}
    <g transform="rotate(${tilt})"><ellipse rx="108" ry="33" stroke="var(--foil)" stroke-width=".85"/>
      <circle cx="-108" r="2.8" fill="var(--foil)"/><circle cx="108" r="2" fill="var(--foil)"/>
      <g class="filaments" stroke="url(#filament)" stroke-width="${large ? .59 : 1.25}">${coils}</g>
    </g>
    <circle r="74" stroke="currentColor" stroke-width=".9" stroke-dasharray=".95 5.51" opacity=".7"/>
    ${spark(0,0,8)}${spark(58,-47,6)}${spark(66,-42,2.2)}${spark(-55,51,3.7)}
  </svg>`;
}

export const flourish=`<svg class="flourish" viewBox="-104 -18 208 36" fill="none" aria-hidden="true" focusable="false">
  <g stroke="currentColor" stroke-width=".85">${repeat(5,(i)=>{
    const h=4+i*4.5;
    return `<path d="M-102 0C-62 0 -50 ${-h} -12 0M12 0C50 ${h} 62 0 102 0M-102 0C-61 0 -45 ${h/2} -12 0M12 0C45 ${-h/2} 61 0 102 0"/>`;
  })}</g>${spark(0,0,10)}</svg>`;
