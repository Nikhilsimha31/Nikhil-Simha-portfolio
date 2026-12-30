// The zoomed planet has its own sky. The main solar system sleeps while
// this dialog is visible. The only artwork used here is generated locally.
(() => {
  const panel=document.querySelector('#world');
  const sky=panel.querySelector('.world-system'), ctx=sky.getContext('2d');
  const planet=panel.querySelector('.world-disc'), surface=panel.querySelector('.surface');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2;
  const colours=['#b49bff','#70d8ff','#4df5cc','#ff9472','#ffda6b'];
  const axes=[-.29,.39,-.56,.16,-.14];
  const random=Math.random;
  const stars=Array.from({length:360},()=>[random(),random(),random()**4,random()*tau]);
  let w,h,rx,ry,ox,oy,active=0,frame=0,then=0,elapsed=0,spin=0,velocity=0;
  let drawSurface, drag, attempted=false;
  let previous=0, direction=1, sweep=1, spinRate=.32;
  const smooth=x=>x*x*(3-2*x);
  const awake=()=>panel.open&&!document.hidden&&!document.querySelector('#astra[open]');

  // Use the visible hemisphere's normal to look up clouds on a rotating
  // sphere. All noise is sampled in object space so there is no UV seam.
  function globe() {
    const gl=surface.getContext('webgl',{antialias:false,alpha:false,depth:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function shader(type,source){
      const unit=gl.createShader(type);
      gl.shaderSource(unit,source);
      gl.compileShader(unit);
      if(!gl.getShaderParameter(unit,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(unit));
      gl.attachShader(program,unit);
      gl.deleteShader(unit);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec2 position;
      varying vec2 coord;
      void main(){
        coord=position;
        gl_Position=vec4(position,0.,1.);
      }
    `);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying vec2 coord;
      uniform sampler2D grains;
      uniform float longitude, tilt, world, seconds;
      uniform vec3 colorNow, colorBefore;
      uniform float lastTilt, lastWorld, sweep, direction;
      mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
      float noise(vec3 p){
        vec3 cell=floor(p);
        vec3 part=fract(p);
        part=part*part*(3.-2.*part);
        vec2 q=cell.xy+part.xy+vec2(31.,17.)*cell.z;
        vec2 n=texture2D(grains,(q+.5)/256.).rg;
        return mix(n.x,n.y,part.z);
      }
      float cloud(vec3 p){
        return .52*noise(p)+.27*noise(p*2.05)+.14*noise(p*4.29)+.07*noise(p*8.23);
      }
      void main(){
        float r=dot(coord,coord);
        vec3 n=vec3(coord,sqrt(max(0.,1.-r)));
        // A curved dawn travels over the sphere without resetting its
        // longitude. Only one set of cloud noise samples is needed.
        float line=sweep*2.84-1.42+direction*(coord.x-.16*n.z);
        float reveal=smoothstep(-.24,.24,line);
        vec3 tint=mix(colorBefore,colorNow,reveal);
        float family=mix(lastWorld,world,step(.5,reveal));
        vec3 p=n;
        p.xy=turn(mix(lastTilt,tilt,reveal))*p.xy;
        p.yz=turn(.18)*p.yz;
        p.xz=turn(longitude+.064*sin(p.y*12.))*p.xz;
        vec3 land=p;
        // Wind shear carries cloud bands faster at the equator. The
        // archipelagos and their lights stay fixed to the crust.
        float wind=.043*seconds*(.4+.6*cos(p.y*4.));
        if(family<1.5 || family>3.5) p.xz=turn(wind)*p.xz;
        p.xz+=family*vec2(3.1,9.3);
        float warp=cloud(p*3.2)-.5;
        float latitude=p.y+warp*.23;
        float detail=cloud(p*vec3(14.,45.,14.)+warp*4.);
        float wave=sin(latitude*(19.+family*4.)+detail*2.);
        float ripples=noise(vec3(p.x*5.,latitude*108.,p.z*8.)+detail*3.);
        float bands=wave*.23+detail*.55+ripples*.22+.1;
        float height=cloud(p*5.+warp*2.)+detail*.22;
        vec3 deep=tint*.18+vec3(.014,.008,.062);
        vec3 bright=mix(tint,vec3(1.,.97,1.),.43);
        vec3 base=mix(deep,tint,smoothstep(.06,.83,bands));
        base=mix(base,bright,smoothstep(.58,.99,bands));
        if(family<.5){
          // Violet storm systems and high ice clouds.
          base+=vec3(.18,.17,.35)*smoothstep(.55,.79,height);
        }else if(family>1.5 && family<2.5){
          // Teal oceans, archipelagos and a broken cloud deck.
          base=mix(vec3(.03,.20,.32)+tint*height*.40,tint,smoothstep(.57,.61,height));
          base=mix(base,vec3(.85,1.,1.),smoothstep(.65,.91,detail+warp*.2));
        }else if(family>2.5 && family<3.5){
          // Rust plains, basalt gullies and polar ice.
          base=mix(deep,tint*1.12,smoothstep(.35,.71,height));
          base+=.12*wave+.08*ripples+.22*smoothstep(.75,.94,abs(latitude));
        }else if(family>3.5){
          base=mix(base,vec3(1.,.53,.1),smoothstep(.49,.8,height)*.65);
          base+=.19*smoothstep(.62,.79,ripples);
        }
        float light=dot(n,normalize(vec3(-.86,.68,.55)));
        float rim=pow(1.-n.z,3.);
        vec3 color=base*(.075+1.06*smoothstep(-.42,.87,light));
        color+=bright*rim*(.30+.78*max(0.,light));
        color+=vec3(.86,.94,1.)*.17*pow(max(0.,dot(n,normalize(vec3(-.5,.46,.7)))),12.);
        float night=1.-smoothstep(-.42,.18,light);
        if(family>1.5 && family<2.5){
          float towns=smoothstep(.74,.93,noise(land*127.));
          float coast=1.-smoothstep(.015,.065,abs(height-.603));
          color+=vec3(1.,.63,.21)*towns*coast*night*1.55;
        }else if(family>2.5 && family<3.5){
          float cracks=1.-smoothstep(.001,.016,abs(height-.458));
          color+=vec3(1.,.23,.05)*cracks*(.4+.26*sin(2.*seconds+detail*6.))*night;
        }else{
          // Light curtains ripple along the magnetic poles.
          float ribbon=abs(abs(p.y)-.76+.052*sin(8.*p.x+seconds)+warp*.15);
          float rays=.35+.65*noise(vec3(land.xz*54.,seconds*.8));
          color+=(1.-smoothstep(.0,.12,ribbon))*night*rays*
            mix(tint,vec3(.28,1.,.8),.42)*.86;
        }
        if(sweep<1.){
          float dawn=1.-smoothstep(0.,.21,abs(line));
          color=mix(color,mix(tint,vec3(1.),.62),dawn*dawn);
        }
        gl_FragColor=vec4(color,1.);
      }
    `);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const values=new Uint8Array(256*256*4);
    let seed=731;
    for(let i=0;i<65536;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      values[i*4]=seed>>>24;
    }
    for(let i=0;i<65536;i++){
      const neighbour=((i+31)&255)+((i+17*256)&65280);
      values[i*4+1]=values[neighbour*4];
    }
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,values);
    const u=name=>gl.getUniformLocation(program,name);
    const seconds=u('seconds');
    const lon=u('longitude'),tilt=u('tilt'),kind=u('world'),tint=u('colorNow');
    const lastKind=u('lastWorld'),lastTint=u('colorBefore'),lastTilt=u('lastTilt');
    const progress=u('sweep'),way=u('direction');
    const rgb=colours.map(hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255));
    return ()=>{
      gl.viewport(0,0,surface.width,surface.height);
      gl.uniform1f(seconds,elapsed);
      gl.uniform1f(lon,spin);
      gl.uniform1f(tilt,axes[active]);
      gl.uniform1f(kind,active);
      gl.uniform3fv(tint,rgb[active]);
      gl.uniform3fv(lastTint,rgb[previous]);
      gl.uniform1f(lastKind,previous);
      gl.uniform1f(lastTilt,axes[previous]);
      gl.uniform1f(progress,smooth(sweep));
      gl.uniform1f(way,direction);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  // Each companion has a soft local glow, night side, and a tilted orbit.
  function companion(x,y,r,i){
    const tint=colours[i];
    const haze=ctx.createRadialGradient(x,y,r*.85,x,y,r*2.05);
    haze.addColorStop(0,tint+'48');haze.addColorStop(1,tint+'00');
    ctx.fillStyle=haze;ctx.fillRect(x-r*2.1,y-r*2.1,4.2*r,4.2*r);
    ctx.save();ctx.translate(x,y);
    const g=ctx.createRadialGradient(-r*.43,-r*.5,0,-r*.32,-r*.38,1.4*r);
    g.addColorStop(0,'#ffffff');g.addColorStop(.34,tint);g.addColorStop(.86,'#0c0920');g.addColorStop(1,'#030212');
    ctx.fillStyle=g;
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
    ctx.save();ctx.clip();ctx.rotate(axes[i]);
    ctx.strokeStyle='#e9ebff38';ctx.lineWidth=.8;
    for(let j=-3;j<=3;j++){
      ctx.beginPath();ctx.ellipse(0,r*j*.27-r*.2,r*1.22,r*.2,0,0,Math.PI);ctx.stroke();
    }
    ctx.restore();
    if(i===1){
      ctx.strokeStyle=tint;ctx.lineWidth=1.2;
      ctx.beginPath();ctx.ellipse(0,0,r*1.6,r*.28,-.43,-.92,Math.PI+.92);ctx.stroke();
    }
    ctx.restore();
  }
  // Two halves of the same inclined debris belt. The upper half is
  // behind the globe and the lower half crosses the visible hemisphere.
  const dust=planet.querySelector('.dust');
  const rings=dust.getContext('2d');
  const rocks=Array.from({length:860},(_,i)=>{
    const radius=(i%4===0?1.37:1.24)+(random()-.5)*(i%4===0?.06:.14);
    return {radius,phase:random()*tau,rate:.56/Math.pow(radius,1.5),
      size:.4+random()**4*1.75,offset:(random()-.5)*.028};
  });
  let globeRadius=0;
  function belt(){
    if(!rings||!ctx||!globeRadius)return;
    const end=smooth(sweep);
    const angle=-.32+(.14*axes[active])*end+(.14*axes[previous])*(1-end);
    const inclination=.20+Math.sin(elapsed*.25)*.043;
    const tint=colours[active];
    ctx.save();
    ctx.translate(ox,oy);
    rings.clearRect(-globeRadius*1.55,-globeRadius*1.55,globeRadius*3.1,globeRadius*3.1);
    rings.save();
    for(const [layer,front] of [[ctx,false],[rings,true]]){
      layer.rotate(angle);
      layer.strokeStyle=tint;
      for(let i=0;i<7;i++){
        const r=globeRadius*(1.17+i*.021);
        layer.lineWidth=i===2?2.5:.65;
        layer.globalAlpha=i===2?.09:.19;
        layer.beginPath();layer.ellipse(0,0,r,r*inclination,0,front?0:Math.PI,front?Math.PI:tau);
        layer.stroke();
      }
    }
    const stride=globeRadius<120?2:1;
    for(let i=0;i<rocks.length;i+=stride){
      const item=rocks[i],a=item.phase+elapsed*item.rate+.22*spin;
      const depth=Math.sin(a),x=globeRadius*item.radius*Math.cos(a);
      const y=globeRadius*(item.radius*depth*inclination+item.offset);
      const layer=depth>0?rings:ctx;
      const s=item.size*Math.min(1.2,globeRadius/124)*(.92+depth*.19);
      layer.globalAlpha=(.52+.2*Math.cos(3*a+i))*(x>0?.56:1);
      layer.fillStyle=i%3?tint:'#ffffff';
      layer.fillRect(x,y,s,s);
    }
    rings.restore();ctx.restore();
  }
  function background(){
    ctx.clearRect(0,0,w,h);
    for(const [x,y,d,f] of stars){
      ctx.fillStyle=d>.87?'#e7c3ff':'#b1d7ff';
      ctx.globalAlpha=.23+d*.43+.16*Math.sin(elapsed*1.7+f);
      const s=.54+d*1.14;
      ctx.fillRect(x*w,y*h,s,s);
    }
    ctx.globalAlpha=1;
    belt();
    const count=colours.length;
    const bodies=[];
    for(let k=0;k<4;k++){
      const i=(active+k+1)%count;
      // Bound the phase offset so a long visit never stacks all four
      // companions on top of each other.
      const a=elapsed*.27+k*tau/4+.79+.16*Math.sin(elapsed*.4+k*1.4);
      const xRadius=rx*(1-.04*k),yRadius=ry*(1-.06*k);
      const tilt=(k-1.5)*Math.min(.1,h/w*.12,w/h*.12);
      ctx.save();ctx.translate(ox,oy);ctx.rotate(tilt);
      ctx.lineWidth=.75;
      ctx.strokeStyle=colours[i]+'36';
      ctx.beginPath();ctx.ellipse(0,0,xRadius,yRadius,0,0,tau);ctx.stroke();
      for(let j=1;j<=8;j++){
        ctx.strokeStyle=colours[i];
        ctx.globalAlpha=.45*(1-j/9);
        ctx.beginPath();ctx.ellipse(0,0,xRadius,yRadius,0,a-j*.063,a-(j-1)*.063);ctx.stroke();
      }
      ctx.restore();
      const x=Math.cos(a)*xRadius, y=Math.sin(a)*yRadius;
      const r=Math.min(w,h)*(.032+.012*Math.cos(a)+.005*k);
      bodies.push([ox+x*Math.cos(tilt)-y*Math.sin(tilt),oy+x*Math.sin(tilt)+y*Math.cos(tilt),r,i]);
    }
    for(const [x,y,r,i] of bodies){
      if(sweep<1){
        ctx.globalAlpha=1-smooth(sweep);
        companion(x,y,r,(i-active+previous+count)%count);
      }
      ctx.globalAlpha=smooth(sweep);
      companion(x,y,r,i);
    }
    ctx.globalAlpha=1;
  }
  function size(){
    w=sky.clientWidth;h=sky.clientHeight;
    const density=Math.min(1.6,devicePixelRatio||1);
    if(sky.width!==Math.floor(w*density)||sky.height!==Math.floor(h*density)){
      sky.width=w*density;sky.height=h*density;
    }
    ctx?.setTransform(density,0,0,density,0,0);
    ox=planet.offsetLeft;oy=planet.offsetTop;
    rx=w*.429;ry=Math.min(h*.437,w*.82);
    const res=Math.max(1,Math.min(756,Math.ceil(planet.clientWidth*density)));
    if(surface.width!==res)surface.width=surface.height=res;
    globeRadius=planet.clientWidth*.5;
    const extent=Math.round(res*1.55);
    if(dust.width!==extent)dust.width=dust.height=extent;
    const scale=extent/Math.max(1,3.1*globeRadius);
    rings?.setTransform(scale,0,0,scale,extent/2,extent/2);
  }
  function paint(now){
    frame=0;
    if(!awake())return;
    const dt=then?Math.max(0,Math.min(.07,(now-then)/1000)):0;
    then=now;
    if(!reduce.matches){
      elapsed+=dt;
      sweep=Math.min(1,sweep+dt/.62);
      if(!drag){
        spinRate+=(.32-spinRate)*(1-Math.exp(-dt*5));
        spin+=dt*(spinRate+velocity);
        velocity*=Math.exp(-dt*3.4);
      }
    }
    if(reduce.matches)sweep=1;
    if(ctx)background();
    if(drawSurface)drawSurface();
    else planet.style.setProperty('--rotation',spin+'rad');
    if(!reduce.matches)frame=requestAnimationFrame(paint);
  }
  function start(){
    cancelAnimationFrame(frame);then=0;
    if(!awake())return;
    active=Number(panel.dataset.world);
    size();
    if(!attempted){
      attempted=true;
      try{drawSurface=globe()}catch{drawSurface=null}
      planet.classList.toggle('rendered',!!drawSurface);
    }
    paint(performance.now());
  }
  function release(){drag=null;planet.classList.remove('dragging')}
  planet.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||reduce.matches)return;
    planet.setPointerCapture(event.pointerId);
    drag={x:event.clientX,t:event.timeStamp};
    velocity=0;spinRate=0;
    planet.classList.add('dragging');
  });
  planet.addEventListener('pointermove',event=>{
    if(!drag||!event.isPrimary)return;
    const delta=(event.clientX-drag.x)*2.9/planet.clientWidth;
    spin+=delta;
    const dt=Math.max(5,event.timeStamp-drag.t);
    const rate=Math.max(-5,Math.min(5,delta*1000/dt));
    velocity+=(rate-velocity)*(1-Math.exp(-dt*.055));
    drag={x:event.clientX,t:event.timeStamp};
  });
  planet.addEventListener('lostpointercapture',release);
  surface.addEventListener('webglcontextlost',e=>{
    e.preventDefault();drawSurface=null;planet.classList.remove('rendered');
  });
  surface.addEventListener('webglcontextrestored',()=>{attempted=false;start()});
  panel.addEventListener('world-change',()=>{
    const next=Number(panel.dataset.world);
    const changing=panel.dataset.direction && next!==active && !reduce.matches;
    const way=Number(panel.dataset.direction)||1;
    // Reverse the same wave from its current position if the visitor
    // turns back midway. Both the lit surface and the moons stay in sync.
    const reverse=changing && previous===next && way===-direction;
    sweep=changing?(reverse?1-sweep:0):1;
    previous=changing?active:next;
    direction=way;
    release();velocity=0;
    if(!changing)spin=0;
    start();
  });
  panel.addEventListener('close',()=>{release();cancelAnimationFrame(frame)});
  document.querySelector('#astra').addEventListener('close',start);
  reduce.addEventListener('change',start);
  document.addEventListener('visibilitychange',start);
  new ResizeObserver(()=>{if(awake())start()}).observe(sky);
})();
