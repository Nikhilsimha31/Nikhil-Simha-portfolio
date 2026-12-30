// Each chronological entry stays in normal document flow. The map reads the
// actual centers of the entries, even if text wraps or the toolbar resizes.
(() => {
  const root=document.querySelector('.history');
  const atlas=root.querySelector('.atlas');
  const entries=[...root.querySelectorAll('.events article')];
  const stops=[...root.querySelectorAll('.rail button')];
  const count=entries.length;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(max-width: 800px)');
  const counter=root.querySelector('.timeline-index');
  const hues=['#9a91ff','#ff83c9','#49eadd','#ffba66','#a7ee63','#74c6ff'];
  let active=-1, requested=null, frame=0;
  const clamp=x=>Math.max(0,Math.min(1,x));

  // Calibrate distance along the curved path once. Its middle bend is
  // longer than the other legs, so equal fractions miss the galaxies.
  const course=root.querySelector('.route-map path'), marker=root.querySelector('.traveller');
  const arc=course.getTotalLength?.();
  const stopsAt=[0,1,2,3,4,5].map(i=>i/5);
  let trail=0,lastTime=0,trailFrame=0,goal=0;
  if(arc){
    const centers=[[50,40],[150,40],[250,40],[250,140],[150,140],[50,140]];
    const distances=centers.map(()=>Infinity);
    for(let n=0;n<=360;n++){
      const p=course.getPointAtLength(arc*n/360);
      centers.forEach(([x,y],j)=>{
        const d=(p.x-x)**2+(p.y-y)**2;
        if(d<distances[j]){distances[j]=d;stopsAt[j]=n/360}
      });
    }
  }
  function trace(now){
    trailFrame=0;
    const dt=Math.max(0,Math.min(64,now-lastTime));
    trail=(!lastTime||reduced.matches||Math.abs(goal-trail)<.00025)
      ?goal:trail+(goal-trail)*(1-Math.exp(-dt/55));
    lastTime=now;
    root.style.setProperty('--progress',trail);
    if(arc){
      const p=course.getPointAtLength(arc*trail);
      marker.setAttribute('transform',`translate(${p.x} ${p.y})`);
    }
    if(trail!==goal)trailFrame=requestAnimationFrame(trace);
  }

  // Bake the star clusters once. Rotating these small textures in their own
  // tilted planes keeps the spiral arms moving without redrawing 48k stars.
  function spiral(canvas,color,index){
    const c=canvas.getContext('2d');
    if(!c)return;
    let seed=759+index*978;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const fuzz=()=>random()+random()+random()-1.5;
    c.translate(128,128);
    c.globalCompositeOperation='lighter';
    const arms=[3,2,4,3,2,4][index];
    for(let i=0;i<8200;i++){
      const r=116*random()**1.28;
      const a=i%arms*Math.PI*2/arms+Math.log(1+r*.056)*(2.2+.3*(index%3))+fuzz()*.43;
      const d=r+fuzz()*(4+r*.08);
      const size=i%19===0?1.85:.98;
      c.fillStyle=i%6===0?'#ecfaff':i%8===0?'#ffd2a6':color;
      c.globalAlpha=(.28+.62*random())*(1-r/128);
      c.fillRect(d*Math.cos(a),d*Math.sin(a),size,size);
    }
    const glow=c.createRadialGradient(0,0,1,0,0,125);
    glow.addColorStop(0,'#ffffff');
    glow.addColorStop(.09,'#fff1becc');
    glow.addColorStop(.25,color+'90');
    glow.addColorStop(.64,color+'2b');
    glow.addColorStop(1,color+'00');
    c.globalAlpha=1;c.fillStyle=glow;c.fillRect(-128,-128,256,256);
  }
  stops.forEach((el,i)=>{
    el.style.setProperty('--tint',hues[i]);
    entries[i].style.setProperty('--tint',hues[i]);
    spiral(el.querySelector('canvas'),hues[i],i);
    el.onclick=()=>go(i);
  });
  function select(i){
    if(active===i)return;
    active=i;
    entries.forEach((entry,j)=>{
      entry.classList.toggle('active',j===i);
      if(i===j)stops[j].setAttribute('aria-current','step');
      else stops[j].removeAttribute('aria-current');
    });
    root.style.setProperty('--current',hues[i]);
    counter.textContent=String(i+1).padStart(2,'0')+' / '+String(count).padStart(2,'0');
  }
  function positions(){
    const bar=parseFloat(getComputedStyle(root).getPropertyValue('--bar'))||74;
    const stacked=compact.matches && !(innerWidth>=550 && innerHeight<=560 && innerWidth>innerHeight);
    const top=stacked && getComputedStyle(atlas).position==='sticky'
      ? parseFloat(getComputedStyle(atlas).top)+atlas.offsetHeight : bar;
    const eye=(innerHeight+top)/2;
    return entries.map(entry=>{
      const rect=entry.getBoundingClientRect();
      // Long text still starts below the sticky map when navigating by tap.
      return rect.top+Math.min(rect.height/2,Math.max(0,eye-top))-eye;
    });
  }
  function update(){
    frame=0;
    const distances=positions();
    const next=distances.findIndex(d=>d>0);
    const i=next<0?count-1:Math.max(0,next-1);
    const t=i===count-1?0:clamp(-distances[i]/Math.max(1,distances[i+1]-distances[i]));
    const step=i+t;
    select(Math.round(step));
    goal=stopsAt[i]+t*((stopsAt[i+1]??1)-stopsAt[i]);
    if(!trailFrame && (lastTime===0 || trail!==goal))trailFrame=requestAnimationFrame(trace);
    if(requested!==null && Math.abs(distances[requested])<1.5)requested=null;
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}
  function go(i){
    requested=(i+count)%count;
    const delta=positions()[requested];
    window.scrollTo({top:scrollY+delta,behavior:reduced.matches?'instant':'smooth'});
    schedule();
  }
  const move=delta=>go((requested??active)+delta);
  root.querySelector('.prev').onclick=()=>move(-1);
  root.querySelector('.next').onclick=()=>move(1);
  atlas.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='Home')go(0);
    else if(event.key==='End')go(count-1);
    else move(event.key==='ArrowRight'?1:-1);
    stops[requested??active].focus({preventScroll:true});
  });
  // Arrow bursts accumulate while native smooth scrolling is still underway.
  // A new manual gesture immediately gives control back to the reader.
  for(const key of ['wheel','touchmove','scrollend'])addEventListener(key,()=>{requested=null},{passive:true});
  addEventListener('keydown',e=>{if(['PageDown','PageUp',' ','ArrowUp','ArrowDown'].includes(e.key))requested=null});
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('pageshow',schedule);
  const observer=new ResizeObserver(schedule);
  [atlas,root,...entries].forEach(el=>observer.observe(el));
  document.fonts?.ready.then(schedule);
  update();
})();
