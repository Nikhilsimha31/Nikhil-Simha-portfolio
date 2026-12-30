const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const header = $('header');
const menu = $('.menu');
function toggleMenu(open) {
  header.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close menu':'Open menu');
}
menu.onclick=()=>{
  const open=!header.classList.contains('open');
  toggleMenu(open);
  if(open){
    $('nav').scrollTop=0;
    $('nav a').focus({preventScroll:true});
  }
};
document.addEventListener('click',e=>{if (!menu.contains(e.target)) toggleMenu(false)});
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && header.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin',e=>{if(!header.contains(e.target)) toggleMenu(false)});
matchMedia('(min-width:801px) and (min-height:561px), (min-width:961px)').addEventListener('change',()=>toggleMenu(false));
const links=$$('nav a');
let scrollFrame=0, lastLink;
function scrollState(){
  scrollFrame=0;
  const height=document.documentElement.scrollHeight;
  const end=scrollY+innerHeight>=height-4;
  const current=end?links.at(-1):links.filter(link=>$(link.hash).getBoundingClientRect().top<innerHeight*.38).pop();
  header.classList.toggle('solid',scrollY>25);
  header.style.setProperty('--read',scrollY/Math.max(1,height-innerHeight));
  if(current===lastLink)return;
  lastLink?.removeAttribute('aria-current');
  current?.setAttribute('aria-current','location');
  lastLink=current;
}
function requestScroll(){
  if(!scrollFrame)scrollFrame=requestAnimationFrame(scrollState);
}
addEventListener('scroll',requestScroll,{passive:true});
addEventListener('resize',requestScroll);
scrollState();
const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting) {
    entry.target.classList.add('enter');
    reveal.unobserve(entry.target);
  }
},{threshold:.08});
$$('.chapter h2,.history h2,footer h2').forEach(el=>reveal.observe(el));
const format=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
function tick(){ $('#clock').textContent=format.format(new Date()) }
tick();
setInterval(tick,15000);

// Small illustrations generated from paths, one for each project's subject.
function illustrate(selector,content){
  $(selector).innerHTML='<svg viewBox="0 0 400 300" aria-hidden="true">'+content+'</svg>';
}
let paths='';
for(let i=0;i<7;i++){
  let y=48+34*i;
  paths+='<path d="M-10 '+y+' C124 '+y+' 102 150 200 150 S278 '+y+' 410 '+y+'" opacity=".55"/>';
  paths+='<circle cx="'+(47+5*(i%3))+'" cy="'+(y+(3-i)*2)+'" r="3.6" fill="currentColor"/>';
}
illustrate('.routing',paths+'<path d="M0 116Q78 116 124 137T255 137T400 82" opacity=".4"/><path d="M0 218 C124 218 102 150 200 150 S278 82 410 82" stroke-width="3"/><g transform="translate(200 150) rotate(45)"><rect x="-35" y="-35" width="70" height="70" rx="14" fill="#0a2141"/><rect x="-20" y="-20" width="40" height="40" rx="8" fill="#387dce"/><rect x="-10" y="-10" width="20" height="20" rx="4" fill="white"/></g>');
paths='';
for(let i=-20;i<=20;i++){
  const y=155+i*2.5;
  paths+='<path opacity="'+(1-Math.abs(i)/25)+'" d="M-10 '+y+' Q90 '+(y+30)+' 126 '+(150-i*2)+' T176 '+(79+i*2)+' T210 '+(166-i*3)+' T243 '+(160+i*2)+' T281 '+(154-i*2)+' T420 '+y+'"/>';
}
illustrate('.pulse',paths);
paths='';
for(let i=0;i<48;i++) {
  let d='';
  for(let j=0;j<=120;j++){
    const a=j*Math.PI/60;
    const r=(19+i*4.8)*(1+.14*Math.cos(4*a+i*.07)+.08*Math.sin(a*3)+.05*Math.cos(7*a-i*.04));
    d+=(j?'L':'M')+(203+Math.cos(a)*r*1.21).toFixed(1)+' '+(144+Math.sin(a)*r).toFixed(1);
  }
  paths+='<path d="'+d+'Z" opacity="'+(.86-i*.015)+'"/>';
}
illustrate('.climate',paths);

const photos=$('#photos');
const photoFrames=$$('[data-photo] img');
const captions=['Deloitte HackSplosion · Presentation','Deloitte HackSplosion · Auditorium','NOVATHON · Award ceremony'];
let active=0;
function viewPhoto(idx){
  active=(idx+photoFrames.length)%photoFrames.length;
  const img=$('#photos img');
  if(photos.open && !quiet.matches){
    img.animate([{opacity:.3,scale:.965,translate:(idx<0||idx<Number(img.dataset.index)?'-':'')+'24px 0'},
      {opacity:1,scale:1,translate:'0 0'}],{duration:420,easing:'cubic-bezier(.22,.75,.25,1)'});
  }
  img.dataset.index=active;
  img.src=photoFrames[active].src;
  img.alt=photoFrames[active].alt;
  $('.caption span').textContent=captions[active]+' / '+(active===2?'2025':'2026');
}
photoFrames.forEach((img,i)=>img.parentElement.onclick=()=>{viewPhoto(i);photos.showModal()});
$('#photos .prev').onclick=()=>viewPhoto(active-1);
$('#photos .next').onclick=()=>viewPhoto(active+1);
photos.addEventListener('keydown',event=>{
  if (event.key==='ArrowLeft') viewPhoto(active-1);
  if (event.key==='ArrowRight') viewPhoto(active+1);
});
// Horizontal swipes navigate only within these three surfaces. A vertical
// pan, a pinch or a cancelled touch never turns into a navigation action.
function swipe(area,move){
  let start;
  area.addEventListener('touchstart',e=>{
    const t=e.touches[0];
    start=e.touches.length===1 && !e.target.closest('a, input, .skill-tags, .world-nav, .caption, .close')
      ? [t.clientX,t.clientY] : null;
  },{passive:true});
  area.addEventListener('touchcancel',()=>{start=null},{passive:true});
  area.addEventListener('touchend',e=>{
    if(!start)return;
    const t=e.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];
    start=null;
    if(!e.touches.length && Math.abs(dx)>Math.max(48,Math.abs(dy)*1.7)){
      if(e.cancelable)e.preventDefault();
      move(-Math.sign(dx));
    }
  },{passive:false});
}
swipe(photos,dir=>viewPhoto(active+dir));
swipe($('.world-story'),dir=>$('#world '+(dir>0?'.next':'.prev')).click());
swipe($('.history'),dir=>$('.history '+(dir>0?'.next':'.prev')).click());
photos.querySelector('.close').onclick=()=>photos.close();
photos.addEventListener('click',event=>{
  if(event.target!==photos)return;
  const rect=photos.getBoundingClientRect();
  if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) photos.close();
});
let copyTimer;
$('.copy').onclick=async()=>{
  const status=$('.email span');
  try{
    await navigator.clipboard.writeText($('.email a').textContent.trim());
    status.textContent='Email copied';
  }catch{
    const range=document.createRange();
    range.selectNodeContents($('.email a'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    status.textContent='Email selected. Use Copy to save it.';
  }
  clearTimeout(copyTimer);
  copyTimer=setTimeout(()=>status.textContent='',3500);
};


// Move light along each project's own illustration. Offscreen SVG timelines
// sleep, and keyboard users get the same emphasis as pointer users.
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const covers=$$('.project-link .cover');
const inView=new Set();
function playCover(cover){
  const svg=cover.querySelector('svg');
  if(quiet.matches||!inView.has(cover)||document.hidden)svg.pauseAnimations?.();
  else svg.unpauseAnimations?.();
}
const watchCovers=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting)inView.add(entry.target);
    else inView.delete(entry.target);
    playCover(entry.target);
  }
});
covers.forEach((cover,index)=>{
  const svg=cover.querySelector('svg');
  const tracks=svg.querySelectorAll('path');
  const ns='http://www.w3.org/2000/svg';
  for(const n of [[0,3,6],[11,20,29],[13,26,40]][index]){
    const dot=document.createElementNS(ns,'circle');
    dot.setAttribute('r',index===1?'2.8':'3.2');
    dot.setAttribute('class','tracer');
    dot.setAttribute('fill','#fff');
    const motion=document.createElementNS(ns,'animateMotion');
    motion.setAttribute('path',tracks[n].getAttribute('d'));
    motion.setAttribute('dur',(index===2?7+n*.12:3+n*.034)+'s');
    motion.setAttribute('repeatCount','indefinite');
    motion.setAttribute('begin','-'+(n*.17+.35)+'s');
    dot.append(motion);
    svg.append(dot);
  }
  watchCovers.observe(cover);
  function level(){
    cover.style.removeProperty('--tilt');
    cover.classList.remove('tracking');
  }
  cover.addEventListener('pointermove',e=>{
    if(quiet.matches||e.pointerType==='touch')return;
    const box=cover.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
    cover.classList.add('tracking');
    cover.style.setProperty('--axis',[(.5-y),x-.5,0].join(' '));
    cover.style.setProperty('--tilt',Math.hypot(x-.5,y-.5)*12+'deg');
    cover.style.setProperty('--mx',x*100+'%');
    cover.style.setProperty('--my',y*100+'%');
  });
  cover.addEventListener('pointerleave',level);
  cover.addEventListener('pointercancel',level);
  quiet.addEventListener('change',level);
});
quiet.addEventListener('change',()=>covers.forEach(playCover));
document.addEventListener('visibilitychange',()=>covers.forEach(playCover));

// Draw three long ribbons just once. The compositor moves them at different
// speeds behind the contact links. Keep the paths out of the reading order.
const aurora=$('.aurora');
const ns='http://www.w3.org/2000/svg';
for(let band=0;band<3;band++){
  const group=document.createElementNS(ns,'g');
  for(let i=0;i<24;i++){
    const path=document.createElementNS(ns,'path');
    const p=i/23, drift=p*1.8+band*.67;
    let d='';
    for(let j=0;j<=128;j++){
      const u=j/128;
      const y=238+32*band-103*u+42*Math.sin(u*8+drift)+
        90*Math.cos(8*u-3.5+p*2.5+band*.64)+24*Math.sin(17*u-drift)+p*58;
      d+=(j?'L':'M')+(u*1000).toFixed(1)+' '+y.toFixed(1);
    }
    path.setAttribute('d',d);
    path.setAttribute('opacity',String(.12+.56*Math.sin(p*Math.PI)**2));
    group.append(path);
  }
  aurora.append(group);
}
const watchMotion=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)target.classList.toggle('in-frame',isIntersecting);
});
$$('.aurora,.history,.system,.projects').forEach(el=>watchMotion.observe(el));
