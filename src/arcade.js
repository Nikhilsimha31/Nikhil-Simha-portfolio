// Scroll sets the camera and the path. Engine lights and the moving
// starfield keep running at rest, without capturing wheel or touch input.
(() => {
  const scene=document.querySelector('#arcade');
  if(!scene || typeof Spaceflight==='undefined')return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let view,frame=0,last=0,clock=0,target=.5,progress=.5,inView=false;
  function render(now){
    frame=0;
    if(!inView||document.hidden||document.querySelector('dialog[open]'))return;
    const dt=last?Math.min(.07,(now-last)/1000):0;
    last=now;
    const quiet=reduced.matches;
    if(!quiet)clock+=dt;
    const previous=progress;
    progress=quiet ? .5 : progress+(target-progress)*(1-Math.exp(-dt*12));
    const thrust=dt ? Math.min(1,Math.abs(progress-previous)*1.8/dt) : 0;
    const turn=(progress-.46)*5;
    const approach=.31+.76*Math.sin(Math.PI*.5*Math.min(1,progress*1.65));
    // Scrub a single full roll through the first half of the flyby.
    // At the reading position the wings are level again.
    const u=RideModel.clamp((progress-.1)/.35,0,1);
    const flip=quiet||!u||u===1?null:{side:1,lift:Math.sin(Math.PI*u)**2,angle:-2*Math.PI*Sector.smooth(u)};
    view.draw({flip,drive:thrust*.64,yaw:.22*Math.sin(turn),pitch:0,roll:0,bank:.53*Math.sin(turn-.6),
      tilt:0,speed:34+135*thrust,pos:[100*Math.sin(turn),12,-clock*16-progress*490],approach},clock,quiet,dt);
    scene.style.setProperty('--lift',((.5-progress)*62).toFixed(1)+'px');
    if(!quiet)request();
  }
  function request(){
    if(inView&&!frame&&!document.hidden)frame=requestAnimationFrame(render);
  }
  function measure(){
    if(!inView)return;
    const rect=scene.getBoundingClientRect();
    target=Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height)));
  }
  function activate(active){
    inView=active;
    last=0;
    if(!inView)return;
    if(!view)view=Spaceflight.create(scene.querySelector('.launch-sky'),true,request);
    if(!view){inView=false;return}
    measure();
    progress=target;
    request();
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>activate(entry.isIntersecting)).observe(scene);
  }else activate(true);
  addEventListener('scroll',measure,{passive:true});
  addEventListener('resize',()=>{view?.resize();measure();request()});
  document.addEventListener('visibilitychange',()=>{last=0;request()});
  document.addEventListener('close',request,true);
  reduced.addEventListener?.('change',request);
})();
