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
  if(open) $('nav a').focus({preventScroll:true});
};
document.addEventListener('click',e=>{if (!menu.contains(e.target)) toggleMenu(false)});
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && header.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin',e=>{if(!header.contains(e.target)) toggleMenu(false)});
matchMedia('(min-width:801px)').addEventListener('change',()=>toggleMenu(false));
const links=$$('nav a');
function scrollState(){
  header.classList.toggle('solid',scrollY>25);
  document.documentElement.style.setProperty('--read',scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight));
  const current=links.filter(link=>$(link.hash).getBoundingClientRect().top<innerHeight*.38).pop();
  const end=scrollY+innerHeight>=document.documentElement.scrollHeight-4;
  for (const link of links) {
    if (link===(end?links.at(-1):current)) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',scrollState,{passive:true});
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
let touchStart;
photos.addEventListener('touchstart',e=>touchStart=e.touches[0].clientX,{passive:true});
photos.addEventListener('touchend',e=>{
  const delta=e.changedTouches[0].clientX-touchStart;
  if(Math.abs(delta)>60) viewPhoto(active-Math.sign(delta));
},{passive:true});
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

