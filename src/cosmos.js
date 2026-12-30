(() => {
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = get('#flight');
  const ctx = canvas.getContext('2d');
  const root = document.documentElement;
  const travel = get('.launch');
  const journal = get('.awards');
  const system = get('.system');
  const work = all('.projects article');
  const snapshots = all('[data-photo]');
  let paused = media.matches, layoutDirty=true;
  let burst = 0, transition = null, lastScroll = scrollY, scrollEnergy = 0;
  const pick = (value,min,max) => Math.max(min,Math.min(value,max));
  const random = Math.random;
  const tau = Math.PI*2;
  const progress=(n)=>Math.max(0,Math.min(1,n));
  const smooth=n=>n*n*(3-2*n);
  function journey(){
    layoutDirty=false;
    // Read geometry together, before any transforms invalidate styles.
    heroEnd=get('.intro').offsetHeight-h*.58;
    canopy=get('.space-stage').offsetHeight;
    const skillsTop=system.getBoundingClientRect().top;
    const tops=work.map(el=>el.getBoundingClientRect().top);
    const photoTop=journal.getBoundingClientRect().top;
    const pictures=snapshots.map(el=>photoTop+el.offsetTop);
    const atlas=progress((innerHeight-skillsTop)/Math.max(innerHeight*.50,1));
    system.style.setProperty('--orbit',paused?1:smooth(atlas));
    work.forEach((el,i)=>{
      const step=progress((innerHeight-tops[i]-i*20)/Math.max(160,innerHeight*.42));
      el.style.setProperty('--lift',paused?0:1-smooth(step));
    });
    snapshots.forEach((el,i)=>{
      const step=progress((innerHeight-pictures[i]-i*18)/Math.max(190,innerHeight*.55));
      el.style.setProperty('--turn',paused?0:1-smooth(step));
    });
  }
  get('.stage').addEventListener('scatter',()=>{if(!paused)burst=.58});
  get('.stage').addEventListener('enter-orbit',()=>{
    const r=get('.stage').getBoundingClientRect();
    launch('#skills',r.left+r.width/2,r.top+r.height/2);
  });
  addEventListener('scroll',()=>{layoutDirty=true;if(!ctx&&!paused)journey()},{passive:true});
  // A pinhole camera projects stars at independent depths. Each trail joins
  // the current projection to an earlier point along the same flight path.
  const stars = Array.from({length:1400},()=>({
    x:random()*2-1,y:random()*2-1,z:random()+.025,
    size:random()**4,phase:random()*tau,warm:random()<.42
  }));
  let w,h,density,raf=0,elapsed=0,last=0,px=0,py=0,tx=0,ty=0;
  let meteors=[], nextMeteor=.9, thrust=0;
  function resize(){
    layoutDirty=true;
    w=innerWidth; h=innerHeight;
    portrait=getComputedStyle(get('.intro')).getPropertyValue('--stacked').trim()==='1';
    const compact=Math.min(w,h)<540;
    const ratio=Math.min(compact?1.25:1.6,devicePixelRatio||1);
    density=pick(Math.round(w*h/2400),145,630);
    if(canvas.width!==Math.floor(w*ratio))canvas.width=w*ratio;
    if(canvas.height!==Math.floor(h*ratio))canvas.height=h*ratio;
    ctx?.setTransform(ratio,0,0,ratio,0,0);
    all('.satellite').forEach(el=>el.style.setProperty('--radius',el.clientWidth/2+'px'));
    if(paused||!ctx) paint(performance.now());
  }
  // The two small star charts trace the initials N and S. A new point
  // ignites as the light reaches it and the connecting line fades behind.
  const charts=[
    [[0,.95],[.05,.46],[.18,.02],[.55,.49],[.85,.92],[.91,.35],[1,0]],
    [[1,.1],[.61,0],[.22,.12],[.12,.36],[.48,.49],[.83,.62],[.82,.89],[.38,1],[0,.84]]
  ];
  let canopy=0,heroEnd=0,portrait=false;
  function traceSky(power){
    if(scrollY>heroEnd || power>.96 || !heroEnd)return;
    const fade=progress((heroEnd-scrollY)/(h*.4))*(1-power);
    if(fade<=0)return;
    const step=progress(scrollY/heroEnd);
    const side=portrait?Math.min(w*.15,canopy*.18):Math.min(w*.102,h*.17);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const [index,chart] of charts.entries()){
      const t=(elapsed/12+.25+index*.47)%1;
      const head=t*(chart.length+4);
      const x0=portrait?(index?w-side-14:14):(index?w-side-w*.035:w*.47);
      const y0=portrait?(index?.50:.26)*canopy:(index?.24:.64)*h;
      ctx.save();
      ctx.translate(x0+px*9+Math.sin(elapsed*.25+index)*5,y0+py*10+Math.sin(step*tau)*side*.27);
      ctx.rotate((index?.18:-.18)+.12*Math.sin(elapsed*.16)+step*.37);
      const color=index?'#e6afff':'#94eaff';
      ctx.strokeStyle=color;
      ctx.lineWidth=.8;
      for(let i=0;i<chart.length;i++){
        const x=chart[i][0]*side,y=chart[i][1]*side;
        const age=head-i;
        const light=Math.exp(-age*age*4);
        const opacity=progress(age+.3)*progress((chart.length+4-head)*.35);
        if(i<chart.length-1 && age>0){
          const next=chart[i+1],u=smooth(progress(age));
          ctx.globalAlpha=fade*opacity*.5;
          ctx.beginPath();ctx.moveTo(x,y);
          ctx.lineTo(x+(next[0]*side-x)*u,y+(next[1]*side-y)*u);
          ctx.stroke();
        }
        const r=1+1.6*light+.28*Math.cos(i+elapsed*2);
        ctx.globalAlpha=fade*(.26+opacity*.68);
        ctx.fillStyle=i%2===0?color:'#f2fdff';
        ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
        if(light>.05){
          const span=11*light;
          ctx.globalAlpha=fade*light*.85;
          ctx.fillRect(x-span,y-.38,span*2,.76);
          ctx.fillRect(x-.38,y-span,.76,span*2);
          const flare=ctx.createRadialGradient(x,y,0,x,y,18);
          flare.addColorStop(0,color+'94');flare.addColorStop(1,color+'00');
          ctx.fillStyle=flare;ctx.fillRect(x-18,y-18,36,36);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function shootingStar(){
    const x=w*(.36+random()*.68), y=h*(.03+random()*.38);
    const distance=Math.min(w*.65,630);
    meteors.push({x,y,dx:-distance,dy:distance*(.28+.35*random()),age:0,duration:1+random()*.65});
    nextMeteor=elapsed+2.6+random()*4;
  }
  function drawMeteors(dt){
    if(elapsed>nextMeteor) shootingStar();
    meteors=meteors.filter(m=>m.age<m.duration);
    for(const m of meteors){
      m.age+=dt;
      const u=Math.min(1,m.age/m.duration);
      const x=m.x+m.dx*u,y=m.y+m.dy*u;
      const tail=Math.min(u,.32);
      const a=x-tail*m.dx,b=y-tail*m.dy;
      const g=ctx.createLinearGradient(a,b,x,y);
      g.addColorStop(0,'#ffbc6300');g.addColorStop(.78,'#ffbf7e77');g.addColorStop(1,'#fff7e3');
      ctx.globalAlpha=Math.sin(Math.PI*u)*.88;
      ctx.strokeStyle=g;ctx.lineWidth=1.45;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.stroke();
      const glow=ctx.createRadialGradient(x,y,0,x,y,11);
      glow.addColorStop(0,'#fff8df');glow.addColorStop(.19,'#ffd496aa');glow.addColorStop(1,'#ffa24e00');
      ctx.fillStyle=glow;ctx.fillRect(x-11,y-11,22,22);
    }
  }
  // Concentric segments accelerate out of the vanishing point during a jump.
  function tunnel(power){
    ctx.save();
    const travel=transition.landed?0:1-power;
    ctx.translate(w/2+(transition.x-w/2)*travel,h/2+(transition.y-h/2)*travel);
    ctx.globalCompositeOperation='lighter';
    const diagonal=Math.hypot(w,h)*.53;
    // Tilted shock fronts expand toward the camera at different depths.
    for(let ring=0;ring<9;ring++){
      const u=(elapsed*.84+ring/9)%1;
      const radius=diagonal*(.014+u*u);
      ctx.globalAlpha=power*Math.sin(Math.PI*u)*.38;
      ctx.strokeStyle=ring%3?'#a6f8ff':'#fface9';
      ctx.lineWidth=.6+u*2;
      const a=ring*.67+elapsed*1.15;
      ctx.beginPath();
      ctx.ellipse(0,0,radius,radius*(.67+.16*Math.sin(a)),a,a,a+tau*.78);
      ctx.stroke();
    }
    const count=Math.min(w,h)<540?310:580;
    for(let i=0;i<count;i++){
      const seed=stars[i];
      const u=(seed.phase/tau+elapsed*.9)%1;
      const r=diagonal*(.025+u**2.9);
      const angle=seed.x*8+u*.72;
      const length=.004+seed.size*.24;
      ctx.globalAlpha=power*(.35+seed.size*.62)*Math.sin(u*Math.PI);
      ctx.strokeStyle=seed.warm?'#ff9cdb':'#8feeff';
      ctx.lineWidth=.35+seed.size*1.6*u;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle)*r,Math.sin(angle)*r);
      ctx.quadraticCurveTo(Math.cos(angle+.04)*r*(1+length*.5),Math.sin(angle+.04)*r*(1+length*.5),
        Math.cos(angle+.06)*r*(1+length),Math.sin(angle+.06)*r*(1+length));
      ctx.stroke();
    }
    ctx.restore();
  }
  function paint(now){
    raf=0;
    const dt=paused?0:pick((now-last)*.001,0,.065);
    last=now; elapsed+=dt;
    if(layoutDirty)journey();
    const noise=Math.abs(scrollY-lastScroll);
    scrollEnergy=Math.min(1,scrollEnergy*Math.exp(-dt*6)+noise*.003);
    lastScroll=scrollY;
    px+=(tx-px)*(1-Math.exp(-dt*3));py+=(ty-py)*(1-Math.exp(-dt*3));
    const speed=Math.max(burst,scrollEnergy*.48);
    thrust=paused?0:thrust+(speed-thrust)*(1-Math.exp(-dt*(speed>thrust?17:8)));
    let intensity=thrust;
    burst*=Math.exp(-dt*3.2);
    let jump=0;
    if(transition){
      const t=pick((now-transition.start)/transition.duration,0,1);
      jump=Math.sin(Math.PI*t)**2;
      intensity=Math.max(intensity,jump);
      if(t>=.5&&!transition.landed)land();
      if(t>=1)cancelJump();
    }
    if(!ctx)return;
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,w,h);
    if(jump>0){
      ctx.fillStyle='rgba(3,5,10,'+Math.min(1,jump*1.3)+')';
      ctx.fillRect(0,0,w,h);
      const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.64);
      g.addColorStop(0,'#f1edff');g.addColorStop(.03,'#b789ffcc');g.addColorStop(.14,'#502ac555');g.addColorStop(.48,'#0c183966');g.addColorStop(1,'#02030900');
      ctx.globalAlpha=jump;ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
    if(jump>.01)tunnel(jump);
    ctx.globalAlpha=1;
    const amount=Math.ceil(density+(stars.length-density)*intensity);
    const lens=Math.max(w,h)*.6;
    for(let i=0;i<amount;i++){
      const star=stars[i];
      star.z-=dt*(.008+intensity*1.6);
      if(star.z<.025)star.z+=1;
      const depth=star.z, distance=lens/depth;
      const x=(star.x+px*.012)*distance,y=(star.y+py*.012)*distance;
      const sx=x+w*.5,sy=y+h*.5;
      if(sx<0||sy<0||sx>w||sy>h)continue;
      const fade=i<density?1:progress((amount-i)/60);
      const alpha=fade*(.21+.13*Math.sin(star.phase+elapsed*1.4)+star.size*.38)*Math.min(1,(1.03-depth)*5);
      const size=(.38+star.size*1.05)*Math.min(1.7,.65/depth);
      ctx.globalAlpha=Math.min(1,alpha*(.82+intensity));
      const color=star.warm?'#ffd09b':'#dceaff';
      if(intensity>.035){
        const trail=depth/(depth+.27*(intensity-.035));
        ctx.beginPath();ctx.moveTo(w/2+x*trail,h/2+y*trail);ctx.lineTo(sx,sy);
        ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
      }else{
        ctx.fillStyle=color;ctx.fillRect(sx,sy,size,size);
      }
    }
    traceSky(Math.max(jump,thrust));
    if(!paused&&!transition)drawMeteors(dt);
    ctx.globalAlpha=1;
    if(!paused&&!document.hidden&&!document.querySelector("dialog[open]"))raf=requestAnimationFrame(paint);
  }
  function land(){
    if(transition)transition.landed=true;
    const destination=get(transition.destination);
    destination.scrollIntoView({behavior:'instant',block:'start'});
    layoutDirty=true;
    destination.focus({preventScroll:true});
    lastScroll=scrollY;
  }
  function cancelJump(){
    get('.stage').dispatchEvent(new Event('flight-end'));
    transition=null;
    canvas.classList.remove('jumping');
    ctx?.clearRect(0,0,w,h);
  }
  function launch(destination='#experience',x=w/2,y=h/2){
    if(transition)return;
    const entering=destination==='#skills';
    transition={destination,x,y,duration:entering?1450:1550,start:performance.now(),landed:false};
    if(paused||!ctx){land();cancelJump();return}
    if(entering)get('.stage').dispatchEvent(new Event('flight-start'));
    canvas.classList.add('jumping');
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function setMotion(value){
    paused=value;
    root.classList.toggle('still',paused);
    layoutDirty=true;
    if(paused){cancelJump();burst=0;scrollEnergy=0}
    cancelAnimationFrame(raf);
    paint(performance.now());
  }
  all('dialog').forEach(dialog=>dialog.addEventListener('close',()=>{
    if(!raf&&!paused&&!document.hidden){layoutDirty=true;paint(performance.now())}
  }));
  travel.onclick=()=>launch();
  addEventListener('keydown',e=>{
    if(e.key==='Escape')cancelJump();
    if(e.code==='Space' && transition){ e.preventDefault(); return }
    if(e.code==='Space'&&!e.repeat&&scrollY<innerHeight*.4&&e.target===document.body&&!document.querySelector('dialog[open]')){
      e.preventDefault();launch();
    }
  });
  addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||paused)return;
    tx=1-e.clientX/w*2;ty=1-e.clientY/h*2;
  },{passive:true});
  media.addEventListener('change',()=>setMotion(media.matches));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(raf);raf=0;cancelJump()}
    else if(!paused)paint(performance.now());
  });
  addEventListener('resize',resize);
  new ResizeObserver(()=>{layoutDirty=true}).observe(document.body);
  resize();
  setMotion(paused);
  addEventListener("load",resize,{once:true});
})();
