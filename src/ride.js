(() => {
  const $=id=>document.getElementById(id);
  const model=RideModel.create(),s=model.state,quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const helm=$('helm'),stick=document.querySelector('.stick'),keys=new Set(),pointers=new Map();
  const controls=$('manual'),beacon=$('beacon'),routes=document.querySelectorAll('[data-side]');
  const clamp=RideModel.clamp,view=Spaceflight.create($('universe'));
  let last=0,frame=0,clock=0,current=null,level=0,flick=0;
  const pad=n=>String(n).padStart(3,'0');
  const held=new Map();
  const turnKeys={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};
  const inputTime=e=>Number.isFinite(e?.timeStamp)?e.timeStamp:s.elapsed*1000;
  // Even a very quick tap should produce enough movement to start a turn.
  function toggle(key,down){
    if(down){
      if(!keys.has(key))held.set(key,s.elapsed);
      keys.add(key);
    }else keys.delete(key);
  }
  const active=(...codes)=>codes.some(key=>{
    const duration=turnKeys[key] ? .155 : .1;
    return keys.has(key)||s.elapsed-held.get(key)<duration;
  });
  const axis=(pos,neg)=>Number(active(...pos))-Number(active(...neg));
  function clear(){
    model.resetTaps();flick=0;held.clear();keys.clear();pointers.clear();stick.style.display='none';
  }
  function home(){clear();model.home();level=0}
  function help(){clear();controls.showModal()}
  const system=FlightUI.create(model,view,quiet,clear,()=>{last=0;animate()});
  try{model.equip(Number(localStorage.getItem('nikhil.ship')||0))}catch{}
  const direct=['ai','backend','data','testing','code'].indexOf(new URLSearchParams(location.search).get('planet'));
  if(direct>=0)model.travel(direct);
  $('home').onclick=home;
  $('help').onclick=help;
  function levelShip(){clear();level=1}
  $('level').onclick=()=>{levelShip();controls.close()};
  $('attitude').onclick=levelShip;
  controls.addEventListener('close',()=>{last=0;animate()});
  routes.forEach(b=>b.onclick=e=>{
    const side=Number(b.dataset.side);
    flick=0;
    // Repeated taps on one route should not skip three portfolio entries.
    if(model.steerTap(side,inputTime(e),'route')===1)model.turnTo(side);
  });
  const shortcuts=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyW','KeyS','KeyQ','KeyE','KeyR','KeyF','KeyL','KeyZ','KeyX','Space','ShiftLeft','ShiftRight','KeyG'];
  addEventListener('keydown',e=>{
    if(controls.open||system.map.open||e.ctrlKey||e.metaKey||e.altKey)return;
    if(system.hangar.open){
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();system.preview(s.preview+(e.key==='ArrowRight'?1:-1))}
      if(/^[1-5]$/.test(e.key))system.preview(Number(e.key)-1);
      return;
    }
    if(e.code==='KeyV'&&!e.repeat){system.openHangar();return}
    if(e.code==='KeyH'){home();return}
    if(e.code==='KeyM'&&!e.repeat){system.openMap();return}
    if(s.phase==='launch'){
      if(shortcuts.includes(e.code)){
        e.preventDefault();toggle(e.code,true);
      }
      return;
    }
    if(s.phase!=='flight'){
      if(e.key==='Escape')model.cancel();
      return;
    }
    if(e.key==='?'){help();return}
    if(!shortcuts.includes(e.code))return;
    if(e.code==='Space'&&e.target.closest('button,:any-link')&&e.target.matches(':focus-visible'))return;
    e.preventDefault();
    if(e.code!=='Space'&&e.target.closest('button'))e.target.blur();
    const side=turnKeys[e.code];
    if(side&&!e.repeat&&!keys.has(e.code)){
      if([...keys].some(key=>turnKeys[key]))model.resetTaps();
      else model.steerTap(side,inputTime(e),'key');
      // Never let a minimum tap duration fight a reversal.
      for(const key of held.keys())if(turnKeys[key]===-side)held.delete(key);
    }
    toggle(e.code,true);
  });
  addEventListener('keyup',e=>toggle(e.code,false));
  addEventListener('blur',clear);
  // A floating stick starts wherever the pointer touches the sky.
  helm.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    flick=0;helm.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,dx:0,dy:0,start:inputTime(e),dual:false});
    if(pointers.size>1)for(const touch of pointers.values())touch.dual=true;
    if(pointers.size===1){
      stick.style.display='block';
      stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';
    }
  });
  helm.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const x=e.clientX-p.x,y=e.clientY-p.y;
    const k=Math.max(52,Math.hypot(x,y));
    p.dx=x/k;p.dy=y/k;
    stick.firstElementChild.style.transform='translate('+p.dx*40+'px,'+p.dy*40+'px)';
  });
  helm.addEventListener('pointerup',e=>{
    const p=pointers.get(e.pointerId);
    // A swipe may begin and end between frames on a slow phone.
    if(p&&!p.dual&&inputTime(e)-p.start<320&&Math.abs(e.clientX-p.x)>40&&
      Math.abs(e.clientX-p.x)>Math.abs(e.clientY-p.y)){
      model.steerTap(Math.sign(e.clientX-p.x),inputTime(e),'swipe');
      flick=Math.sign(e.clientX-p.x)*.24;
    }
  });
  helm.addEventListener('lostpointercapture',e=>{
    pointers.delete(e.pointerId);
    if(!pointers.size){stick.style.display='none';stick.firstElementChild.style.transform='none'}
  });
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{
      b.setPointerCapture(e.pointerId);
      toggle(b.dataset.key,true);
    });
    b.addEventListener('lostpointercapture',()=>toggle(b.dataset.key,false));
    b.onclick=e=>{if(e.detail===0){toggle(b.dataset.key,true);setTimeout(()=>toggle(b.dataset.key,false),220)}};
  });
  function input(dt){
    const touches=[...pointers.values()],dual=touches.length>1;
    const drag=axis=>touches.reduce((v,p)=>v+p[axis],0)/(touches.length||1);
    if(active('KeyA','KeyD','ArrowLeft','ArrowRight'))flick=0;
    const dx=drag('dx')+Math.sign(flick),dy=-drag('dy');
    flick=Math.sign(flick)*Math.max(0,Math.abs(flick)-dt);
    level=Math.max(0,level-dt);
    return {
      yaw:clamp(axis(['ArrowRight','KeyD'],['ArrowLeft','KeyA'])+(dual?0:dx),-1,1),
      pitch:clamp(axis(['ArrowUp'],['ArrowDown'])+(dual?0:dy),-1,1),
      roll:axis(['KeyQ'],['KeyE'])-(dual?dx:0),
      strafe:axis(['KeyX'],['KeyZ']),lift:axis(['KeyR'],['KeyF'])+(dual?dy:0),
      level:level>0||active('KeyL'),thrust:axis(['KeyW'],['KeyS']),
      fire:active('KeyG'),boost:active('ShiftLeft','ShiftRight'),brake:active('Space')
    };
  }
  function showSignal(){
    const m=s.marker;
    if(current!==m){
      current=m;
      const [source,name,detail,url]=m.content;
      $('source').textContent=source;$('name').textContent=name;$('detail').textContent=detail;
      $('case').hidden=!url;
      if(url)$('case').href=url;
      beacon.dataset.route=m.route;
      for(const b of routes)b.setAttribute('aria-pressed',s.route===(b.dataset.side==='1'?'about':'projects'));
    }
    const axes=RideModel.basis(s,quiet.matches?0:s.bank*.14);
    const point=RideModel.project(m.pos,s,axes,innerHeight*.832);
    const depth=point?.z||0;
    const arrival=clamp(m.age/.85,0,1);
    const opacity=point?Math.min(arrival,clamp((depth-65)/65,0,1),clamp((510-depth)/110,0,1)):0;
    beacon.style.opacity=opacity;
    beacon.style.visibility=opacity<.05?'hidden':'visible';
    if(!point)return;
    // Preserve a readable middle distance, then fly overhead at close range.
    const ratio=clamp((365-depth)/265,0,1);
    const scale=quiet.matches?1: (.9+ratio*.16+.27*ratio**9)*(.19+.81*(1-(1-arrival)**2));
    // Damp small course corrections on narrow screens to keep text readable.
    const x=quiet.matches?0:point.x*Math.min(1,innerWidth/innerHeight*.53);
    const y=quiet.matches?0:(point.y+innerHeight*.096)*(innerHeight<540?.51:.76);
    beacon.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+scale+')';
  }
  const gauge=document.querySelector('.scale i');
  function paint(now){
    frame=0;
    if(document.hidden||controls.open||system.map.open)return;
    const dt=last?Math.max(0,Math.min(.09,(now-last)/1000)):0;
    last=now;
    if(!quiet.matches)clock+=dt;
    if(system.hangar.open){
      view.draw({...s,display:true,ship:s.preview,spec:Sector.fleet[s.preview],bank:0,drive:0,
        orientation:null,axes:null,pitch:0,roll:0,yaw:0,tilt:0,speed:0,phase:'hangar',flip:null,pulse:null,charge:0,burst:[]},clock,quiet.matches,dt);
      animate();return;
    }
    model.step(dt,input(dt));
    view.draw(s,clock,quiet.matches,dt);
    system.render();
    if(s.phase==='flight')showSignal();
    const deg=s.yaw*180/Math.PI;
    const elevation=s.axes.front[1],vertical=Math.abs(elevation)>.997;
    $('heading').textContent=vertical?(elevation>0?'UP':'DOWN'):pad((Math.round(deg)%360+360)%360)+'°';
    $('ticks').style.opacity=vertical?'0':'1';
    $('horizon').style.transform='rotate('+s.roll+'rad) translateY('+(elevation*28)+'%)';
    $('ticks').style.transform='translateX('+(-deg*2.4%60)+'px)';
    $('distance').textContent=(s.distance/1000).toFixed(2)+' km';
    $('speed').textContent=(s.speed<0?'−':'')+pad(Math.round(Math.abs(s.speed)));
    gauge.style.width=Math.min(100,Math.abs(s.speed)*100/s.spec.speed)+'%';
    animate();
  }
  function animate(){if(!frame&&!document.hidden&&!controls.open&&!system.map.open)frame=requestAnimationFrame(paint)}
  document.addEventListener('visibilitychange',()=>{clear();last=0;animate()});
  addEventListener('pageshow',()=>{last=0;animate()});
  addEventListener('resize',view.resize);
  animate();
})();
