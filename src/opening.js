// A short, skippable arrival on a fresh visit. Anchors and history restores
// go straight to their destination. The page never waits for a network asset.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || location.hash || scrollY || document.hidden ||
      performance.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward') return;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.id = 'ignition';
  canvas.setAttribute('aria-hidden','true');
  const body = document.body;
  // On phones the seed blooms inside the artwork. Links, the name and
  // navigation are readable straight away, even during a slow first load.
  const local=Math.min(innerWidth,innerHeight)<560;
  const host=document.querySelector('.space-stage');
  if(local){
    canvas.classList.add('local');
    body.classList.add('local-arrival');
    host.append(canvas);
  }else body.prepend(canvas);
  body.classList.add('arriving');
  let frame, start, width, height, reach, unit, finished = false;
  const controls = new AbortController();
  const signal = controls.signal;
  function finish() {
    if (finished) return;
    finished = true;
    controls.abort();
    cancelAnimationFrame(frame);
    clearTimeout(limit);
    canvas.remove();
    body.classList.remove('arriving');
    body.classList.remove('local-arrival');
    body.classList.add('arrived');
  }
  const limit = setTimeout(finish, 3300);
  for (const type of ['pointerdown','keydown','wheel','scroll','touchstart','pagehide']) {
    addEventListener(type, finish, {passive:true, once:true, signal});
  }
  reduced.addEventListener('change',finish,{signal});
  document.addEventListener('visibilitychange',finish,{signal});
  const tau = 2 * Math.PI;
  const clamp = x => Math.max(0, Math.min(1,x));
  const smooth = x => clamp(x)**2 * (3 - 2*clamp(x));
  function size() {
    width = local ? canvas.clientWidth : innerWidth;
    height = local ? canvas.clientHeight : innerHeight;
    const dpr = Math.min(devicePixelRatio || 1,local?1.25:1.6,2200/Math.max(width,height));
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,canvas.width/2,canvas.height/2);
    reach = Math.hypot(width,height)/2;
    unit = Math.min(width,height);
  }
  size();
  addEventListener('resize',size,{signal});
  const random = Math.random;
  const tones = ['#eafaff','#75deff','#99a8ff','#ff9fdc','#a9fff5','#dcb8ff'];
  const motes = Array.from({length:width < 680 ? 510 : 970}, (_,i)=>{
    const lane = i%5;
    const tilt = (lane/5)*Math.PI + .14;
    return {
      lane, roll:Math.cos(tilt), rise:Math.sin(tilt),
      phase:random()*tau, distance:.46+random()*.76, delay:random()*.29,
      colour:tones[i%tones.length], weight:.42+random()**4*1.68,
      speed:.13+random()**2*1.56, angle:random()*tau,
      depth:random()*.45+.18
    };
  });
  function flare(radius,colour,x=0,y=0) {
    const g = ctx.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0,colour+'ff');
    g.addColorStop(.12,colour+'88');
    g.addColorStop(.43,colour+'26');
    g.addColorStop(1,colour+'00');
    ctx.fillStyle=g;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  function stroke(x,y,bx,by,colour,line,alpha) {
    ctx.globalAlpha=clamp(alpha);
    ctx.strokeStyle=colour;
    ctx.lineWidth=line;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(bx,by);ctx.stroke();
  }
  // A pair of bright nuclei wind into the seed. Sample earlier positions
  // for the tails, so their apparent length is independent of display Hz.
  function spiral(t) {
    const u=clamp((t-.16)/1.23);
    if(!u)return;
    for(let k=0;k<2;k++){
      const tint=k?'#ff91da':'#6eecff';
      let lastX,lastY;
      for(let j=0;j<=22;j++){
        const q=clamp(u-j*.006);
        const radius=unit*.51*(1-smooth(q));
        const a=k*Math.PI+q*(3.9+q*4.6);
        const x=radius*Math.cos(a);
        const y=radius*.58*Math.sin(a)-x*.29;
        const fade=smooth(q*4)*(1-j/23)**2*(1-smooth((u-.9)*10));
        if(j)stroke(x,y,lastX,lastY,tint,2.4-j*.08,fade);
        else{
          ctx.globalAlpha=fade;
          flare(13+unit*.013,tint,x,y);
          ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,2.35,0,tau);ctx.fill();
        }
        lastX=x;lastY=y;
      }
    }
  }
  function gather(t) {
    const pull = smooth((t-.42)/.96);
    const scale = .07+pull*.31;
    ctx.globalAlpha = .42+pull*.36;
    flare(unit*scale,'#664beb');
    ctx.lineCap='round';
    for (const p of motes) {
      const f = clamp((t-.21-p.delay)/(1.18-p.delay));
      if (!f) continue;
      const a = p.phase + f*(2.2+f*3.1) + p.lane*.25;
      const r = (reach*p.distance*(1-f)**3+unit*.21*Math.sin(f*Math.PI)*p.distance);
      const u = Math.cos(a)*r, v = Math.sin(a)*r*p.depth;
      const x=u*p.roll-v*p.rise, y=u*p.rise+v*p.roll;
      const l = .003+p.weight*.008*f;
      const dx = u*.027+Math.sin(a)*r*l, dy=v*.027-Math.cos(a)*r*p.depth*l;
      stroke(x,y,x+dx*p.roll-dy*p.rise,y+dx*p.rise+dy*p.roll,p.colour,p.weight,
        smooth(f*4)*(.32+p.weight*.31));
    }
    spiral(t);
    const pressure = smooth((t-1.03)/.35);
    const seed = 2+3*smooth(t/.24)+pull*7-9*pressure;
    ctx.globalAlpha = 1;
    flare(seed*6,'#61aeff');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();ctx.arc(0,0,seed,0,tau);ctx.fill();
    ctx.save();ctx.scale(1,.025);
    ctx.globalAlpha=.56*pull;
    flare(unit*(.08+.46*pressure),'#acdcff');
    ctx.restore();
  }
  function burst(t) {
    // A transparent shock front reveals the live page in its wake.
    const f = clamp(t/1.08);
    const launch = f*(.44+.56*smooth(f*5));
    const cover = reach * 1.15 * (1-(1-launch)**2);
    ctx.globalCompositeOperation='destination-out';
    const mask=ctx.createRadialGradient(0,0,0,0,0,Math.max(1,cover));
    mask.addColorStop(0,'#000');mask.addColorStop(.73,'#000');mask.addColorStop(1,'transparent');
    ctx.fillStyle=mask;
    ctx.fillRect(-reach,-reach,reach*2,reach*2);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=(1-f)**4;
    flare(unit*(.26+f*1.15),'#85b4ff');
    ctx.globalAlpha=(1-f)**7;
    flare(unit*(.06+.26*smooth(f*3)),'#ffffff');
    ctx.save();ctx.scale(1,.045);
    flare(width*.76,'#a8e6ff');
    ctx.restore();
    for(let k=0;k<3;k++){
      ctx.beginPath();
      ctx.arc(0,0,cover*(.87-k*.038),0,tau);
      ctx.lineWidth=1.2+k;
      ctx.strokeStyle=tones[k+1];
      ctx.globalAlpha=(1-f)**3*.65/(k+1);
      ctx.stroke();
    }
    for (const p of motes) {
      const d = clamp((f-p.delay*.28)*1.16);
      const r = reach*(1-(1-d)**2)*p.speed;
      const tail = r*(1-(1-d)*p.weight*.12);
      const a = Math.cos(p.angle), b = Math.sin(p.angle);
      stroke(a*r,b*r,a*tail,b*tail,p.colour,p.weight*(1.2-f*.5),(.44+p.weight*.3)*(1-smooth(f)));
    }
    canvas.style.opacity = 1-smooth((f-.48)/.52);
  }
  function render(now) {
    start ??= now;
    const t = (now-start)/(local?700:1000);
    if (t>=2.47 || scrollY || location.hash) return finish();
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    ctx.clearRect(-width,-height,width*2,height*2);
    ctx.fillStyle='#02040c';ctx.fillRect(-width,-height,width*2,height*2);
    ctx.globalCompositeOperation='lighter';
    if (t<1.39) gather(t);
    else burst(t-1.39);
    frame=requestAnimationFrame(draw);
  }
  function draw(now){
    if(finished)return;
    try{render(now)}catch{finish()}
  }
  frame=requestAnimationFrame(draw);
})();
