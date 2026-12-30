// The small examples run entirely in this page. None sends data to a server.
(() => {
  const $ = selector => document.querySelector(selector);
  const project = document.body.dataset.case;
  const options = [...document.querySelectorAll('.options button')];
  let choice = 0;
  function choose(index) {
    choice = index;
    options.forEach((button,i) => button.setAttribute('aria-pressed',i === choice));
    update();
  }
  const series = [[12,13,16,19,22,26,29,28,24,20,16,13],[48,32,25,17,34,95,151,128,103,71,53,34]];
  const months = 'January February March April May June July August September October November December'.split(' ');
  const payloads = [{features:[0,1,0]}, {}, {features:'unknown'}];
  function signal(valid){
    const box=$('.experiment');
    const result=valid?'pass':'review';
    if(box.dataset.result!==result)box.dataset.result=result;
  }
  function update(){
    if(project === 'triage'){
      const threshold = Number($('#threshold').value);
      signal(threshold<=86);
      $('#minimum').textContent = threshold + '%';
      $('.response').textContent = threshold <= 86
        ? 'Route to account support. The score meets the threshold.'
        : 'Send for human review. The score falls below the threshold.';
    }else if(project === 'aarogya'){
      const request = payloads[choice];
      signal(Array.isArray(request.features));
      $('#request').textContent = JSON.stringify(request);
      $('.response').textContent = !('features' in request)
        ? '400 · Missing the features field.'
        : !Array.isArray(request.features)
          ? '400 · Expected an array of numbers.'
          : '200 · The request passed the format check.';
    }else{
      const i = Number($('#month').value)-1;
      const samples = series[choice];
      $('#chart').style.setProperty('--month',i);
      $('#chart').dataset.mode=choice?'rain':'heat';
      $('#reading').textContent = months[i]+' · '+samples[i]+(choice?' mm':' °C');
      [...$('#chart').children].forEach((bar,j) => {
        bar.style.height = 100*samples[j]/Math.max(...samples)+'%';
        bar.classList.toggle('current',i===j);
      });
    }
  }
  if(project==='climatescope'){
    months.forEach(()=>$('#chart').append(document.createElement('i')));
  }
  options.forEach((button,i) => button.addEventListener('click',()=>choose(i)));
  $('.experiment input')?.addEventListener('input',update);
  update();

  // All three instruments use the same 600-unit drawing plane. Motion follows
  // the scroll position with a short, frame-rate-independent ease.
  const track = $('.case-track');
  const sections = [...track.querySelectorAll('section')];
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {PI,cos,sin,exp} = Math;
  const tau = 2*PI;
  const light=Math.min(innerWidth,innerHeight)<560 || (navigator.hardwareConcurrency||8)<=4;
  const clamp = n => Math.min(1,Math.max(0,n));
  let phase=0, target=0, time=0, last=0, frame=0, dirty=true, visible=true;
  function point(x,y,size,opacity){
    ctx.globalAlpha=clamp(opacity);
    ctx.fillRect(x-size*.5,y-size*.5,size,size);
  }
  function node(x,y,r){
    const glow = ctx.createRadialGradient(x,y,0,x,y,r*6);
    glow.addColorStop(0,'white');
    glow.addColorStop(.13,accent);
    glow.addColorStop(1,accent+'00');
    ctx.globalAlpha=.9;
    ctx.fillStyle=glow;
    ctx.fillRect(x-r*6,y-r*6,r*12,r*12);
    ctx.fillStyle=accent;
  }
  function orbit(rx,ry,angle,alpha){
    ctx.globalAlpha=alpha;
    ctx.beginPath();
    ctx.ellipse(0,0,rx,ry,angle,0,tau);
    ctx.stroke();
  }
  function routing() {
    ctx.rotate(-.32+.62*phase);
    orbit(184,184,0,.16);
    orbit(191,191,0,.09);
    orbit(76,76,0,.18);
    // Six filaments converge, then peel apart at the confidence gate.
    for(let k=0;k<6;k++){
      const lane=(k-2.5)*64;
      const route = u => {
        const x=(u-.5)*444;
        const spread = 1-exp(-x*x/7800);
        const y = lane*spread*(x<0?.4+.6*(1-phase):.5+.55*phase) +
          52*sin(u*tau+phase*tau)*sin(u*PI);
        return [x,y];
      };
      for(let j=0;j<10;j+=light?2:1){
        ctx.beginPath();
        for(let m=0;m<=74;m++){
          const u=m/74, [x,y]=route(u);
          ctx.lineTo(x,y+sin(10*u+j*.45+time)*14*sin(PI*u));
        }
        ctx.globalAlpha=.07+j*.012;
        ctx.stroke();
      }
      for(let j=0;j<260;j+=light?2:1){
        const u=(j/260+.065*time+phase*.61+k*.13)%1;
        const [x,y]=route(u);
        point(x,y+sin(j*93.4+time)*sin(j*4.4)*24,1.1+j%4*.5,.34+.3*cos(j*4.8));
      }
      node(...route(0),3);
      node(...route(1),3);
      node(...route((.13*time+k/6+phase)%1),4);
    }
    node(0,-52*sin(phase*tau),9);
  }
  const curve=new Float32Array(189);
  function pulse(){
    ctx.rotate(-.17-.34*phase);
    orbit(196,196,0,.15);
    orbit(236,236,0,.07);
    const beat = x=>-120*exp(-((x/12)**2))+66*exp(-(((x-21)/13)**2))-
      35*exp(-(((x-61)/25)**2))+23*exp(-(((x+18)/8)**2));
    const peak = 180*(phase-.5);
    for(let m=0;m<curve.length;m++)curve[m]=beat((m/188-.5)*500-peak);
    for(let k=0;k<44;k+=light?2:1){
      ctx.beginPath();
      const a=tau*k/44;
      for(let m=0;m<=188;m++){
        const u=m/188, x=(u-.5)*500;
        const angle=a+x*(.021+phase*.018)+time*.94;
        const width=(33+43*sin(u*tau+time*.41)**2)*(1-.58*phase);
        const y=sin(PI*u)*(curve[m]+width*sin(angle));
        ctx.lineTo(x,y);
        if(m%4===0)point(x,y,1.3+cos(angle),.32);
      }
      ctx.globalAlpha=.13+.09*cos(a);
      ctx.stroke();
    }
    node(peak,beat(0)*cos(peak/500*PI),7);
    node(-250,0,4); node(250,0,4);
  }
  function planet(){
    ctx.rotate(.32-.8*phase);
    orbit(187,187,0,.32);
    orbit(205,205,0,.1);
    for(let row=0;row<=45;row+=light?2:1){
      const lat=(row/45-.5)*PI, radius=184*cos(lat);
      for(let j=0;j<112;j++){
        const a=tau*j/112, lon=a+time*.15+phase*4;
        const z=cos(lon)*cos(lat);
        const ridge = sin(a*3+lat*9+time*.36)*cos(4*lat-a*5+phase*tau);
        const x=radius*sin(lon);
        const y=184*sin(lat)+10*ridge*cos(lat);
        point(x,y,1.36+1.3*(z+1)*.5+ridge,.46+.3*z+.28*ridge);
      }
    }
    for(let i=0;i<3;i++){
      const ry=47+14*i+phase*28, angle=-.42+i*.06;
      orbit(256,ry,angle,.42-i*.1);
      const a=i*2.08+time*.33+phase*tau;
      node(256*cos(a)*cos(angle)-ry*sin(a)*sin(angle),256*cos(a)*sin(angle)+ry*sin(a)*cos(angle),4);
    }
  }
  const paint={triage:routing,aarogya:pulse,climatescope:planet}[project];
  function render(now){
    frame=0;
    if(dirty){
      const top=track.getBoundingClientRect().top;
      const pinned=getComputedStyle(track).getPropertyValue('--compact').trim()==='1';
      const inset=pinned?document.querySelector('.instrument').offsetHeight:0;
      const distance=sections[2].offsetTop-sections[0].offsetTop-inset;
      target=reduced.matches ? .5 : clamp(-top/Math.max(1,distance));
      const root=document.documentElement;
      root.style.setProperty('--read',clamp(scrollY/Math.max(1,root.scrollHeight-innerHeight)));
      dirty=false;
    }
    if(!ctx||!visible)return;
    const dt=reduced.matches?0:Math.max(0,Math.min(.065,(now-last)*.001));
    phase=!last||reduced.matches||now-last>210?target:phase+(target-phase)*(1-exp(-dt*14));
    time+=dt;
    last=now;
    ctx.setTransform(canvas.width/600,0,0,canvas.height/600,canvas.width/2,canvas.height/2);
    ctx.clearRect(-300,-300,600,600);
    ctx.save();
    ctx.fillStyle=ctx.strokeStyle=accent;
    ctx.globalCompositeOperation='lighter';
    paint();
    ctx.restore();
    if(!reduced.matches)schedule();
  }
  function schedule(){
    if(!frame&&!document.hidden&&!document.querySelector('dialog[open]'))frame=requestAnimationFrame(render);
  }
  function change(){
    dirty=true;
    schedule();
  }
  function measure(){
    const size=Math.min(1500,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)));
    if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
    change();
  }
  new ResizeObserver(measure).observe(track);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;change()}).observe(track);
  addEventListener('resize',measure);
  addEventListener('scroll',change,{passive:true});
  addEventListener('pageshow',measure);
  reduced.addEventListener('change',change);
  $('#astra').addEventListener('close',change);
  document.addEventListener('visibilitychange',change);
  measure();
})();
