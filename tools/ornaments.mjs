// The image is also the complete still illustration for readers without JS.
// Only the large, standalone rose needs the full resolution texture.
export function quantumRose(large=false){
  const name=large?'quantum-rose':'quantum-rose-small';
  return `<span class="quantum-rose" aria-hidden="true">
    <img src="/assets/blog/${name}.webp" width="400" height="356" alt="" draggable="false">
  </span>`;
}

// Engraved rose seen from above. Each essay keeps its own constellation.
export function roseMark(slug=''){
  let seed=73;
  for(const c of slug)seed=(31*seed+c.charCodeAt(0))>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const side=sign=>{
    const dust=Array.from({length:18},(_,i)=>{
      const x=20+i*4+random()*3,y=(random()-.5)*19*(1-i/19);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.54+random()*.98).toFixed(1)}"/>`;
    }).join('');
    return `<g transform="scale(${sign} 1)">
      <g opacity=".65">${dust}</g>
      <path d="M42 0Q53 -1 54 -7Q55 -1 66 0Q55 1 54 7Q53 1 42 0"/>
      <path d="M72 0L100 -.6V.6Z"/>
    </g>`;
  };
  return `<svg class="rose-mark" aria-hidden="true" focusable="false" viewBox="-108 -24 216 48" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    ${side(1)}${side(-1)}
    <g transform="rotate(-19)" fill-rule="evenodd">
      <path d="M-15 -2Q-16 -10 -10 -11Q-5 -17 1 -14Q10 -15 11 -10Q18 -6 14 2Q14 9 7 12Q1 17 -6 13Q-15 12 -15 4Z
        M-6 -10Q-1 -11 5 -6Q-1 -5 -5 -7Q-9 -8 -11 -6Q-10 -10 -6 -10
        M0 -12Q9 -14 11 -4Q9 -6 6 -6Q5 -9 0 -12
        M-12 -4Q-7 -8 -3 -4Q-9 -2 -7 6Q-12 2 -12 -4
        M-6 2Q-5 -5 3 -4Q-3 -2 -2 2Q0 5 5 3Q-1 9 -6 2
        M0 1Q2 -4 9 -3Q12 0 9 4Q11 -2 5 -1Q3 3 0 1
        M-11 4Q-6 9 2 8Q-1 12 -6 10Q-10 9 -11 4
        M1 12Q5 8 7 6Q10 6 12 1Q11 10 1 12"/>
    </g>
  </svg>`;
}
