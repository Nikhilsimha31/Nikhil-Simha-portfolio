// Bake the panoramic dust clouds once, so mobile devices only sample one
// texture per pixel. Run "node tools/flight-sky.cjs" with cwebp installed.
const {spawnSync}=require('node:child_process');
const W=4096,H=W/2,pixels=Buffer.alloc(W*H*3);
let seed=21979;
const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
const field=Float32Array.from({length:256*256},()=>random());
const mix=(a,b,u)=>a+(b-a)*u;
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y);
  let a=x-i,b=y-j;
  a*=a*(3-2*a);b*=b*(3-2*b);
  const u=256*(j&255),v=256*((j+1)&255),l=i&255,r=(i+1)&255;
  return mix(mix(field[u+l],field[u+r],a),mix(field[v+l],field[v+r],a),b);
}
function fractal(x,y,n){
  let f=0,a=1;
  for(let k=0;k<n;k++){
    f+=a*(noise(x,y)-.5);
    [x,y]=[1.62*x+1.28*y+13,-1.28*x+1.62*y+45];
    a*=.56;
  }
  return f;
}
function shade(x,y){
  const curve=.29*Math.sin(2*x-.3)+.22*Math.sin(x*4+.5);
  const a=x*3,b=y*3;
  const w=fractal(a,b,5),v=fractal(a+55,b,6);
  const f=fractal(a+w*.65,b+v*.5,9);
  const g=fractal(a*2+f*.7,b*2+w*.45,8);
  const d=y-curve+.09*w+.055*f;
  const haze=Math.exp(-4.7*Math.abs(d));
  const dust=Math.exp(-11*Math.abs(d+.04*g));
  const light=Math.pow(Math.max(0,.63+f*.48+g*.6),2.4)*haze;
  const edge=Math.pow(Math.max(0,1-2.8*Math.abs(f+v*.6)),3)*dust;
  const belt=dust*(.15+.55*edge+.6*light);
  const t=.5+.5*Math.sin(5*x+2*y+w);
  const blue=light*(.3+t),pink=light*(1.5-t);
  const dark=Math.max(.09,Math.min(1,.8+g+.25*f));
  const density=dark*(.82+.38*w);
  return [5+density*(pink*75+blue*6+belt*92),8+density*(blue*50+pink*14+belt*83),22+density*(blue*119+pink*74+belt*90)];
}
const pi=Math.PI;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=(x/W-.5)*2*pi,v=(.5-y/H)*pi;
  const rgb=shade(u,v);
  const seam=Math.max(0,1-x/135);
  const other=seam?shade(u+2*pi,v):rgb;
  const fade=Math.min(1,(H-y)/245,y/245);
  const grain=(random()-.5)*4;
  for(let i=0;i<3;i++){
    const val=mix(rgb[i],other[i],seam);
    pixels[(y*W+x)*3+i]=Math.max(0,Math.round(mix([5,8,18][i],255*(1-Math.exp(-val/255)),fade)+grain));
  }
}
for(let i=0;i<100000;i++){
  const x=Math.floor(random()*W),y=Math.floor(H*Math.acos(2*random()-1)/pi);
  const v=random()**5*140+9;
  for(let k=0;k<3;k++){
    const p=(y*W+x)*3+k;
    pixels[p]=Math.min(255,pixels[p]+v);
  }
}
const proc=spawnSync('cwebp',['-quiet','-q','91','-o','public/orion.webp','--','-'],{input:Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),pixels])});
if(proc.status)throw Error(proc.stderr.toString());
