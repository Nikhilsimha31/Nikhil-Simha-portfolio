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
  let offsets=[], height=0, end=0, phase=0, weight=[1,0,0], flight=0;
  let frame=0, last=0, clock=0, impulse=0, dive=0, diveStart=null, currentPoster=0;
  let targetX=0, targetY=0, x=0, y=0, visible=true, dirty=true;
  let hovering=false, aimX=0, aimY=0;
  let render, preparing=false, lost=false;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const ease=v=>v*v*(3-2*v);
  function measure(){
    offsets=slides.map(el=>el.offsetTop);
    end=intro.offsetHeight;
    height=stage.parentElement.offsetHeight;
    dirty=true;
    schedule();
  }
  function scrub(){
    dirty=false;
    const pos=-intro.getBoundingClientRect().top;
    const i=pos<offsets[1]?0:1;
    const fraction=clamp((pos-offsets[i])/Math.max(1,offsets[i+1]-offsets[i]));
    phase=i+ease(clamp((fraction-.1)/.8));
    weight=[Math.max(0,1-phase),1-Math.abs(1-phase),Math.max(0,phase-1)];
    const reduced=motion.matches;
    const active=Math.round(phase);
    const mobile=compact.matches;
    const exit=clamp((pos-offsets[2])/Math.max(1,end-offsets[2]));
    flight=reduced?0:Math.sin(Math.PI*phase)**2;
    const shift=reduced?Number(active===1):weight[1];
    stage.style.setProperty('--slide',(-47*shift)+'vw');
    stage.style.setProperty('--swell',reduced?1:(1+(mobile?-.18:.19)*flight+.28*exit));
    stage.style.opacity=reduced?1:1-.23*flight-.6*exit;
    stage.style.setProperty('--plasma',['#17489b','#077f80','#683abc'][active]);
    ground.style.transform=reduced?'none':`translate3d(0,${phase*3}%,0) scale(${1+phase*.065})`;
    slides.forEach((slide,j)=>{
      const d=Math.abs(pos-offsets[j])/Math.max(1,slide.offsetHeight);
      const alpha=reduced?1:clamp((.62-d)/.41);
      slide.style.opacity=alpha;
      slide.style.setProperty('--shift',reduced?'0px':(Math.sign(pos-offsets[j])*-32*(1-alpha))+'px');
      // On a portrait screen let outgoing lines disappear just below
      // the sculpture, even when a chapter is taller than the viewport.
      const stop=Math.min(pos,end-height)-offsets[j]+height*.455;
      slide.style.setProperty('--edge',stop+'px');
      slide.classList.toggle('faded',alpha<.15);
    });
    if(!render||reduced){
      if(active!==currentPoster)poster.src='public/form'+active+'.webp';
      currentPoster=active;
      stage.classList.remove('live');
    }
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
      uniform float dive;
      varying mediump float brightness;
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
        gl_PointSize = max(1.0,(1.54+max(p.z,0.)*.56)*size);
      }
    `);
    shader(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying mediump float brightness;
      uniform vec3 tint;
      void main(){
        vec2 q = gl_PointCoord*2.-1.;
        gl_FragColor=vec4(tint*brightness*max(0.,1.-dot(q,q)),1.);
      }
    `);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    const small = compact.matches || (navigator.hardwareConcurrency||8) <= 4;
    const count=small?76000:165000;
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
    const spread=uniform('scatter'),passing=uniform('flight'),sequence=uniform('phase');
    function fit(){
      const side = Math.min(Math.round(stage.clientWidth*Math.min(devicePixelRatio,small?1.65:2)),small?900:1450);
      canvas.width = canvas.height = side;
      gl.viewport(0,0,side,side);
      gl.uniform1f(uniform('size'),side/760);
      gl.uniform1f(uniform('energy'),.86*195000/count*Math.min(1,(side/480)**2));
    }
    new ResizeObserver(() => {fit(); schedule(true)}).observe(stage);
    fit();
    return () => {
      gl.uniform1f(spread,impulse);
      gl.uniform1f(travel,dive);
      gl.uniform2f(cursor,aimX,aimY);
      gl.uniform1f(passing,flight);
      gl.uniform1f(sequence,phase);
      gl.uniform1f(time,clock);
      gl.uniform3fv(mix,weight);
      gl.uniform2f(pointer,x,y);
      gl.uniform3fv(tint,colors[0].map((_,i)=>weight.reduce((sum,w,j)=>sum+colors[j][i]*w,0)));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS,0,count);
      stage.classList.add('live');
    };
  }
  function draw(now){
    frame=0;
    if(dirty)scrub();
    if(!render || motion.matches || lost || !visible)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    clock+=dt;
    x+=(targetX-x)*(1-Math.exp(-dt*4));
    y+=(targetY-y)*(1-Math.exp(-dt*4));
    impulse+=((hovering?1:0)-impulse)*(1-Math.exp(-dt*(hovering?9:5)));
    dive=diveStart===null?0:ease(clamp((now-diveStart)/720));
    render();
    schedule();
  }
  function schedule(){
    if(!frame && visible && !document.hidden && !document.querySelector('dialog[open]') &&
       (dirty || (render&&!motion.matches)))frame=requestAnimationFrame(draw);
  }
  async function setup(){
    dirty=true;
    schedule();
    if(render||motion.matches||preparing||lost)return;
    preparing=true;
    try{
      gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
      if(gl)render=await prepare();
    }catch(error){console.warn('Using particle stills',error)}
    preparing=false;
    schedule();
  }
  function repel(event){
    if(motion.matches||event.pointerType==='touch'||diveStart!==null)return;
    const box=stage.getBoundingClientRect();
    aimX=2*(event.clientX-box.left)/box.width-1;
    aimY=1-2*(event.clientY-box.top)/box.height;
    if(!hovering){
      hovering=true;
      stage.classList.add('repelling');
      stage.dispatchEvent(new Event('scatter'));
    }
  }
  function release(){hovering=false;stage.classList.remove('repelling')}
  tap.addEventListener('pointerenter',repel);
  tap.addEventListener('pointermove',repel,{passive:true});
  tap.addEventListener('pointerleave',release);
  tap.addEventListener('pointercancel',release);
  tap.addEventListener('click',()=>{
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
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true;
    render=null;
    stage.classList.remove('live');
    measure();
  });
  measure();
  setup();
})();
