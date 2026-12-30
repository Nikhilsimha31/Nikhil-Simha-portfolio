// A family of closed curves. Sample the same strand coordinates on each
// surface so every particle has a continuous path when the shape changes.
function* sculpture(count, variant) {
  const {cos, sin, sqrt, PI, pow} = Math;
  const tau = 2 * PI;
  const points = new Float32Array(count * 4);
  let seed = 8039;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const paths = [
    t => [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.28*sin(3*t)],
    t => [2.4*cos(t),2.4*sin(t),1.1*sin(4*t)],
    t => [2.6*sin(t),1.7*sin(2*t),1.1*cos(t)]
  ];
  const path = paths[variant];
  for (let i=0; i<count; i++) {
    // Spread setup across frames to keep input and scroll responsive.
    if (i && i%8000===0) yield;
    const t = rand()*tau;
    const strand = Math.floor(rand()*94);
    const grain = rand(), stray = pow(rand(),14);
    const spread = (rand()-.5)*(.005 + stray*1.94);
    const a = (strand+grain*.1)*tau/94 + t*[2,3,2][variant]+.65*sin(t*3);
    let r = (.71 + .14*sin(a*3-2*t) + .06*cos(a*5+3*t) + spread);
    if (variant===1) r *= 1+.48*cos(4*t);
    if (variant===2) r *= 1+.32*sin(3*t);
    let [x,y,z] = path(t);
    let [dx,dy,dz] = path(t+.001);
    dx-=x; dy-=y; dz-=z;
    const len=sqrt(dx*dx+dy*dy+dz*dz);
    dx/=len; dy/=len; dz/=len;
    const l=sqrt(dx*dx+dy*dy);
    x+=r*(-dy*cos(a)-dx*dz*sin(a))/l;
    y+=r*(dx*cos(a)-dy*dz*sin(a))/l;
    z+=r*l*sin(a);
    const angle = [0.46,-.3,.65][variant];
    const scale = [.232,.23,.235][variant];
    const h = y*cos(.31)-z*sin(.31);
    const depth = y*sin(.31)+z*cos(.31);
    const light = .58+.23*sin(strand*1.73)+.19*cos(a*5-t*3)+.26*cos(a*2+t);
    points[i*4] = (x*cos(angle)-h*sin(angle))*scale;
    points[i*4+1] = (x*sin(angle)+h*cos(angle))*scale;
    points[i*4+2] = depth*scale;
    points[i*4+3] = (.22+light*light+(strand%13===0?1.15:0))*(.85+rand()*.3)*(1-stray*.75);
  }
  return points;
}

// Scrolling changes the underlying geometry. Hover applies a local impulse
// to the projected points and a click hands off to the star tunnel.
(() => {
  const stage = document.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const poster = stage.querySelector('img');
  const tap = stage.querySelector('.scatter');
  const intro = document.querySelector('.intro');
  const ground = document.querySelector('.horizon');
  const slides = [...intro.querySelectorAll('.opening,.story-frame')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width:740px), (max-aspect-ratio:4/5)');
  const colors = [[.38,.71,1.6],[.42,1.22,1.18],[1.12,.48,1.65]];
  let offsets=[], stacked=false, end=0, phase=0, weight=[1,0,0], flight=0;
  let frame=0, last=0, clock=0, impulse=0, dive=0, diveStart=null, currentPoster=0;
  let targetX=0, targetY=0, x=0, y=0, visible=true, dirty=true;
  let hovering=false, aimX=0, aimY=0, cursorX=0, cursorY=0;
  let goal=0, first=true, finger=null, dragged=false;
  let waveAt=-10, waveX=0, waveY=0;
  // Smooth the sculpture only. Native scrolling, linked sections and the
  // copy stay exactly under the user's finger.
  function follow(dt,snap){
    const delta=goal-phase;
    phase=snap||Math.abs(delta)<.0004 ? goal : phase+delta*(1-Math.exp(-dt*16));
    weight=[Math.max(0,1-phase),1-Math.abs(1-phase),Math.max(0,phase-1)];
    flight=motion.matches?0:Math.sin(Math.PI*phase)**2;
    const shift=motion.matches?Number(Math.round(phase)===1):weight[1];
    stage.style.setProperty('--slide',(-47*shift)+'vw');
  }
  let render, preparing=false, lost=false;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const ease=v=>v*v*(3-2*v);
  function measure(){
    first=true;
    // Match the CSS sticky illustration. On phones a heading reaches its
    // destination at the bottom of the artwork instead of the window top.
    stacked=getComputedStyle(intro).getPropertyValue('--stacked').trim()==='1';
    if(stacked)for(const slide of slides){
      slide.style.opacity=1;
      slide.style.setProperty('--shift','0px');
      slide.classList.remove('faded');
    }
    const inset=stacked?stage.parentElement.offsetHeight:0;
    offsets=slides.map((el,i)=>el.offsetTop-(i?inset:0));
    end=intro.offsetHeight-inset;
    dirty=true;
    schedule();
  }
  function scrub(){
    dirty=false;
    const pos=-intro.getBoundingClientRect().top;
    const i=pos<offsets[1]?0:1;
    const fraction=clamp((pos-offsets[i])/Math.max(1,offsets[i+1]-offsets[i]));
    goal=i+ease(clamp((fraction-.1)/.8));
    const reduced=motion.matches;
    const active=Math.round(goal);
    const mobile=stacked;
    const exit=clamp((pos-offsets[2])/Math.max(1,end-offsets[2]));
    if(first || !render || reduced)follow(0,true);
    first=false;
    const passing=reduced?0:Math.sin(Math.PI*goal)**2;
    stage.style.setProperty('--swell',reduced?1:(1+(mobile?-.18:.19)*passing+.28*exit));
    stage.style.opacity=reduced?1:1-.23*passing-.6*exit;
    stage.style.setProperty('--plasma',['#17489b','#077f80','#683abc'][active]);
    tap.classList.toggle('reading',stacked && pos>36);
    if(!render||reduced){
      if(active!==currentPoster)poster.src='public/form'+active+'.webp';
      currentPoster=active;
      stage.classList.remove('live');
    }
    if(stacked)return;
    ground.style.transform=reduced?'none':`translate3d(0,${goal*3}%,0) scale(${1+goal*.065})`;
    slides.forEach((slide,j)=>{
      const d=Math.abs(pos-offsets[j])/Math.max(1,slide.offsetHeight);
      const alpha=reduced?1:clamp((.62-d)/.41);
      slide.style.opacity=alpha;
      slide.style.setProperty('--shift',reduced?'0px':(Math.sign(pos-offsets[j])*-32*(1-alpha))+'px');
      slide.classList.toggle('faded',alpha<.15);
    });

  }

  let gl;

  async function prepare() {
    const program = gl.createProgram();
    function shader(type, code) {
      const unit = gl.createShader(type);
      gl.shaderSource(unit,code);
      gl.compileShader(unit);
      if (!gl.getShaderParameter(unit,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(unit));
      gl.attachShader(program,unit);
      gl.deleteShader(unit);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec4 knot, ring, loopForm;
      uniform vec3 weights;
      uniform float t, size, energy, scatter, flight, phase;
      uniform vec2 pointer, cursor;
      uniform vec3 ripple;
      uniform float dive;
      varying mediump float brightness, spark;
      mat2 turn(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        vec4 p = weights.x*knot + weights.y*ring + weights.z*loopForm;
        // Stable random seed per point, so reverse scrolling retraces the path.
        vec3 dust = fract(sin(knot.xyz*316.91+loopForm.zxy*114.23)*4141.71)-0.5;
        p.xy *= turn(phase*3.14159265);
        p.xz *= turn(flight*1.1);
        float breath = sin(t*.5+p.x*4.+p.z*2.);
        p.xyz *= 1.0 + .022*breath;
        p.xy *= turn(.095*t);
        p.yz *= turn(.22*sin(t*.33)+pointer.y);
        p.xz *= turn(t*.26+pointer.x);
        // A few particles peel off the knot to form two inclined comet
        // trails. The same 3D projection and pointer field affect both.
        spark=0.;
        if(dust.z>.486){
          float strand=step(0.,dust.y);
          float lag=pow(dust.x+.5,2.6);
          float angle=t*(.71+.24*strand)+phase*2.4+strand*3.14-lag*1.44;
          vec3 orbit=vec3(cos(angle),sin(angle),0.)*(.84-.075*strand);
          orbit.yz*=turn(1.22-.32*strand+.1*sin(t*.45));
          orbit.xy*=turn(-.54+strand*1.38+.18*sin(.28*t)+phase*.45);
          orbit.xy+=vec2(abs(dust.y)-.25,(dust.z-.493)*37.)*(.018+lag*.085);
          p.xyz=orbit;
          p.w=(.05+.42*pow(1.-lag,3.))*(.72+.23*orbit.z);
          spark=(1.-lag)*(strand+.5);
        }
        // A pressure wave travels out from the contact point, lifting a
        // narrow crest of stars as it passes through each filament.
        if(ripple.z<1.18){
          vec2 ray=p.xy-ripple.xy;
          float d=length(ray);
          float front=d-ripple.z*1.65;
          float lift=(1.-smoothstep(.0,.19,abs(front)))*(1.-ripple.z*.84);
          p.xy+=ray/max(d,.001)*lift*(.12+.06*p.z);
          p.w*=1.+lift*3.;
          spark+=lift*1.5;
        }
        vec2 delta = p.xy-cursor;
        float local = 1.-smoothstep(.02,.52,length(delta));
        float expansion = scatter*(.16+local)+.46*flight;
        p.xyz += dust*expansion*(.48+abs(dust.z)*1.7);
        p.xy += delta*local*scatter*1.85;
        p.xy *= turn(dust.y*expansion*.6+dive*1.6);
        p.xy *= 1.+dive*(3.2+2.7*p.z);
        p.xy += .22*dive*dust.xy;
        float shimmer = 1.0+.27*sin(t*1.5+p.y*7.+p.z*5.);
        brightness = p.w*pow(max(.16,.93+p.z),2.)*energy*shimmer*(1.-.32*expansion);
        gl_Position = vec4(p.xy,0.,1.);
        gl_PointSize = max(1.0,(1.54+max(p.z,0.)*.56+spark*.6)*size);
      }
    `);
    shader(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying mediump float brightness, spark;
      uniform vec3 tint;
      void main(){
        vec2 q = gl_PointCoord*2.-1.;
        vec3 glow=mix(tint,vec3(1.5,.65,1.16),smoothstep(.5,1.4,spark));
        gl_FragColor=vec4(glow*brightness*max(0.,1.-dot(q,q)),1.);
      }
    `);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    const small = compact.matches || Math.min(innerHeight,innerWidth)<540 || (navigator.hardwareConcurrency||8) <= 4;
    const limited=(navigator.deviceMemory||8)<=3 || (navigator.hardwareConcurrency||8)<=4;
    const count=limited?42000:small?76000:165000;
    const names = ['knot','ring','loopForm'];
    for (let i=0;i<names.length;i++) {
      const loc = gl.getAttribLocation(program,names[i]);
      const builder = sculpture(count,i);
      let part;
      do {
        await new Promise(requestAnimationFrame);
        if (lost) return;
        part=builder.next();
      } while(!part.done);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,part.value,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
    }
    const uniform = name => gl.getUniformLocation(program,name);
    const time=uniform('t'),mix=uniform('weights'),pointer=uniform('pointer'),tint=uniform('tint');
    const cursor=uniform('cursor'),travel=uniform('dive');
    const ripple=uniform('ripple');
    const spread=uniform('scatter'),passing=uniform('flight'),sequence=uniform('phase');
    let energy=1, density=1, targetDensity=1, budget=0, samples=0;
    const power=uniform('energy');
    function fit(){
      const mobile=small||Math.min(innerHeight,innerWidth)<540;
      const side = Math.max(1,Math.min(Math.round(stage.clientWidth*Math.min(devicePixelRatio,mobile?1.65:2)),mobile?760:1450));
      if(canvas.width!==side||canvas.height!==side)canvas.width = canvas.height = side;
      gl.viewport(0,0,side,side);
      gl.uniform1f(uniform('size'),side/760);
      energy=.86*195000/count*Math.min(1,(side/480)**2);
    }
    const observer=new ResizeObserver(()=>{if(!lost){fit();schedule()}});
    observer.observe(stage);
    canvas.addEventListener('webglcontextlost',()=>observer.disconnect(),{once:true});
    fit();
    return dt => {
      // Samples are uniformly distributed. Reduce draw cost after sustained
      // slow frames, then bring detail back gradually when there is headroom.
      if(dt>0 && dt<.16 && !diveStart){
        budget+=dt;
        samples++;
        if(budget>.85){
          const fps=samples/budget;
          if(fps<46)targetDensity=Math.max(.44,targetDensity*.8);
          else if(fps>56)targetDensity=Math.min(1,targetDensity+.06);
          samples=budget=0;
        }
      }
      density+=(targetDensity-density)*(1-Math.exp(-dt*3));
      gl.uniform1f(power,energy/density);
      gl.uniform1f(spread,impulse);
      gl.uniform3fv(ripple,[waveX,waveY,clock-waveAt]);
      gl.uniform1f(travel,dive);
      gl.uniform2f(cursor,cursorX,cursorY);
      gl.uniform1f(passing,flight);
      gl.uniform1f(sequence,phase);
      gl.uniform1f(time,clock);
      gl.uniform3fv(mix,weight);
      gl.uniform2f(pointer,x,y);
      gl.uniform3fv(tint,colors[0].map((_,i)=>weight.reduce((sum,w,j)=>sum+colors[j][i]*w,0)));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS,0,Math.round(count*density));
      stage.classList.add('live');
    };
  }
  function draw(now){
    frame=0;
    if(dirty)scrub();
    if(!render || motion.matches || lost || !visible)return;
    const elapsed=(now-last)/1000;
    const dt=Math.min(.065,Math.max(0,elapsed));last=now;
    if(phase!==goal) follow(dt,elapsed>.21);
    const glide=1-Math.exp(-dt*25);
    cursorX+=(aimX-cursorX)*glide;
    cursorY+=(aimY-cursorY)*glide;
    clock+=dt;
    x+=(targetX-x)*(1-Math.exp(-dt*4));
    y+=(targetY-y)*(1-Math.exp(-dt*4));
    impulse+=((hovering?1:0)-impulse)*(1-Math.exp(-dt*(hovering?9:5)));
    dive=diveStart===null?0:ease(clamp((now-diveStart)/720));
    try{render(Math.max(0,elapsed))}
    catch{
      render=null;
      stage.classList.remove('live');
      dirty=true;
    }
    schedule();
  }
  function schedule(){
    if(!frame && visible && !document.hidden && !document.querySelector('dialog[open]') &&
       (dirty || (render&&!motion.matches)))frame=requestAnimationFrame(draw);
  }
  async function setup(){
    dirty=true;
    schedule();
    if(render||motion.matches||preparing||lost||navigator.connection?.saveData)return;
    preparing=true;
    try{
      gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
      if(gl)render=await prepare();
    }catch(error){console.warn('Using particle stills',error)}
    preparing=false;
    schedule();
  }
  function repel(event){
    if(motion.matches||diveStart!==null||event.pointerType==='touch'&&!finger)return;
    const box=stage.getBoundingClientRect();
    aimX=2*(event.clientX-box.left)/box.width-1;
    aimY=1-2*(event.clientY-box.top)/box.height;
    if(finger && Math.hypot(event.clientX-finger.x,event.clientY-finger.y)>10)dragged=true;
    if(!hovering){
      waveX=aimX;waveY=aimY;waveAt=clock;
      if(impulse<.01){cursorX=aimX;cursorY=aimY}
      hovering=true;
      stage.classList.add('repelling');
      stage.dispatchEvent(new Event('scatter'));
    }
  }
  function release(){hovering=false;stage.classList.remove('repelling')}
  // Keep vertical touch scrolling native. A horizontal brush scatters
  // the cloud and never accidentally opens the skill system on release.
  tap.addEventListener('pointerdown',event=>{
    dragged=false;
    if(event.pointerType!=='touch'||!event.isPrimary)return;
    finger={x:event.clientX,y:event.clientY};
    repel(event);
  });
  function lift(){finger=null;release()}
  tap.addEventListener('pointerup',event=>{if(event.pointerType==='touch')lift()});
  tap.addEventListener('pointerenter',repel);
  tap.addEventListener('pointermove',repel,{passive:true});
  tap.addEventListener('pointerleave',release);
  tap.addEventListener('pointercancel',lift);
  tap.addEventListener('click',event=>{
    if(dragged && event.detail){dragged=false;return}
    release();
    stage.dispatchEvent(new Event('enter-orbit'));
  });
  stage.addEventListener('flight-start',()=>{
    diveStart=performance.now();
    stage.classList.add('diving');
  });
  stage.addEventListener('flight-end',()=>{
    diveStart=null;
    stage.classList.remove('diving');
  });
  addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||!visible)return;
    targetX=.52*(event.clientX/innerWidth-.5);
    targetY=.44*(event.clientY/innerHeight-.5);
  },{passive:true});
  addEventListener('scroll',()=>{dirty=true;schedule()},{passive:true});
  addEventListener('resize',measure);
  addEventListener('pageshow',measure);
  document.addEventListener('visibilitychange',measure);
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',measure));
  motion.addEventListener('change',()=>{release();setup()});
  new ResizeObserver(measure).observe(intro);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)measure();
  }).observe(intro);
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;setup()});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    render=null;
    stage.classList.remove('live');
    measure();
  });
  measure();
  setup();
})();
