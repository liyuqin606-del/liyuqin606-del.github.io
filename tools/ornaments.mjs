// A logarithmic spiral is self-similar. Draw one chamber, then repeat it
// at decreasing scales. The same construction works at both page sizes.
const times=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('');
const round=x=>+x.toFixed(3);

export function nautilus(large=false){
  const ribs=large?29:23,ratio=.34,step=2*Math.PI/ribs;
  const point=(x,y,t)=>{
    const a=step*t,c=Math.cos(a),s=Math.sin(a),k=ratio**(t/ribs);
    return [(x*c-y*s)*k,(x*s+y*c)*k];
  };
  const pair=p=>p.map(round).join(' ');
  const arc=(t,inward=true)=>{
    const nodes=[[100,0],[91,-30],[43,-39],[100*ratio,0]];
    if(!inward)nodes.reverse();
    const coords=nodes.map(([x,y])=>pair(point(x,y,t)));
    const first=coords.shift();
    return (inward?first:'')+'C'+coords.join(' ');
  };
  function rim(r,reverse=false){
    const a=point(r,0,0),b=point(r,0,1),mid=point(r,0,.5);
    const ctrl=mid.map((v,i)=>2*v-(a[i]+b[i])/2);
    return 'Q'+pair(ctrl)+' '+pair(reverse?a:b);
  }
  const boundary='M'+arc(0)+rim(100*ratio)+arc(1,false)+rim(100,true)+'Z';
  const lines=large?11:4;
  const hatch=times(lines,i=>{
    const t=(i+1)/(lines+1);
    return `<path d="M${arc(t)}" stroke="#113e3d" opacity="${round(.10+.42*t**3)}" stroke-width="${round(.17+.24*t)}"/>`;
  });
  const turn=times(ribs,i=>{
    const n=ribs-1-i;
    return `<use href="#chamber" transform="rotate(${round(360*n/ribs)}) scale(${(ratio**(n/ribs)).toFixed(6)})"/>`;
  });
  return `<svg class="nautilus" viewBox="-98 -86 196 172" aria-hidden="true" focusable="false" fill="none">
    <defs>
      <linearGradient id="nacre" gradientUnits="userSpaceOnUse" x1="100" y1="0" x2="34" y2="-5">
        <stop stop-color="#133a38"/><stop offset=".17" stop-color="#2e6a66"/>
        <stop offset=".44" stop-color="#8eaea2"/><stop offset=".69" stop-color="#d6dac1"/>
        <stop offset=".9" stop-color="#e7cb98"/><stop offset="1" stop-color="#946940"/>
      </linearGradient>
      <linearGradient id="relief" x1="0" x2=".22" y1="0" y2="1">
        <stop stop-color="#092d29" stop-opacity=".38"/><stop offset=".36" stop-color="#fff7df" stop-opacity=".05"/>
        <stop offset=".75" stop-color="#fff7df" stop-opacity=".25"/><stop offset="1" stop-color="#092d29" stop-opacity=".44"/>
      </linearGradient>
      <g id="chamber">
        <path d="${boundary}" fill="url(#nacre)" stroke="#365956" stroke-width=".52"/>
        <path d="${boundary}" fill="url(#relief)"/>${hatch}
        <path d="M${arc(.026)}" stroke="#fff1d4" stroke-width=".94"/>
        <path d="M${arc(.99)}" stroke="#183a31" stroke-width=".53" opacity=".76"/>
      </g>
      <g id="whorl">${turn}</g>
    </defs>
    <g transform="translate(-14 -13) rotate(25)">
      <circle r="3" fill="#bc915a"/>
      ${times(4,i=>`<use href="#whorl" transform="scale(${(ratio**(3-i)).toFixed(6)})"/>`)}
    </g>
  </svg>`;
}

// The closing line changes with the essay, without moving the text above it.
export function tide(slug=''){
  const phase=Array.from(slug).reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0)/997;
  const peak=round(80+46*phase),height=16+8*phase;
  const swell=times(7,i=>{
    const a=i/6;
    const crest=round(peak+24*a),y=round(-height+19*a);
    return `<path d="M0 23C43 23 ${crest-37} ${y+14} ${crest} ${y+17}S${crest+17} ${round(43-17*a)} 220 23"/>`;
  });
  return `<svg class="tide" viewBox="0 0 220 46" fill="none" aria-hidden="true" focusable="false">
    <g stroke="currentColor" stroke-width=".92">${swell}</g>
    <path d="M0 23C70 23 86 41 134 26S177 23 220 23" stroke="var(--copper)" stroke-width="1.25"/>
  </svg>`;
}
