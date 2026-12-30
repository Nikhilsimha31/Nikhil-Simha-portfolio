// Simulation positions are in metres. Only rendering uses a floating origin.
const Sector=(()=>{
  const attitude=typeof module!=='undefined'&&module.exports ? require('./attitude.js') : Attitude;
  const {hypot,cos,sin,PI}=Math;
  // A ship's frame, assisted turn rate, thrust and emitter pattern are
  // selected together. Red emitters have distinct timing, not just skins.
  const fleet=[
    {name:'Solstice',role:'Interceptor',weapon:'Twin ray',description:'Keep both beams on the target for steady damage.',speed:720,accel:440,turn:1,paint:0xdceaff,trim:0x27dfff},
    {name:'Kestrel',role:'Sprint racer',weapon:'Scarlet repeater',description:'Alternating fire from two cannons. Fastest in a straight line.',speed:980,accel:575,turn:.88,paint:0xff6a35,trim:0xffdc76},
    {name:'Bastion',role:'Heavy fighter',weapon:'Ruby lance',description:'Hold to charge a heavy shot. Each hit breaks a large chunk of rock.',speed:550,accel:325,turn:.79,paint:0x435673,trim:0xffb643},
    {name:'Vesper',role:'Agile scout',weapon:'Crimson burst',description:'Three paired pulses per burst. Tightest turns in the fleet.',speed:665,accel:410,turn:1.36,paint:0x955cff,trim:0xe4b7ff},
    {name:'Eclipse',role:'Strike wing',weapon:'Solar cutter',description:'A focused beam grows stronger the longer you hold the trigger.',speed:810,accel:495,turn:1.09,paint:0x202839,trim:0xff3c58}
  ];
  function equip(s,id){
    if(!Number.isInteger(id)||!fleet[id])return;
    s.ship=id;s.spec=fleet[id];s.pulse=null;s.cooldown=0;s.trigger=0;s.volley=0;s.charge=0;
  }
  const systemScale=16;
  const chartRadius=4800*systemScale;
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  const sub=(a,b)=>a.map((n,i)=>n-b[i]);
  const unit=a=>a.map(v=>v/(hypot(...a)||1));
  const planets=[
    {center:[1630,510,-2600],radius:498,hue:261,ring:true},
    {center:[-2500,320,-1760],radius:365,hue:198,ring:true},
    {center:[-3240,-670,1520],radius:436,hue:164},
    {center:[2230,-430,2850],radius:360,hue:18,ring:true},
    {center:[3400,860,180],radius:315,hue:43}
  ].map(p=>({...p,center:p.center.map(x=>x*systemScale),radius:p.radius*systemScale}));
  // Fly-through landmarks between the skill planets. Positions are shared
  // by both graphics modes and the navigation chart.
  const clouds=[
    {name:'Iris Veil',center:[-8200,5800,-19500],radius:6700,hue:282},
    {name:'Tidal Arc',center:[13000,-4900,-23000],radius:7800,hue:187},
    {name:'Ember Drift',center:[-27000,2000,7800],radius:11300,hue:20},
    {name:'Orchid Reach',center:[18500,7100,27500],radius:10700,hue:320},
    {name:'Polar Bloom',center:[-3000,-22400,4600],radius:8500,hue:225}
  ];
  function region(pos){
    const [x,y,z]=pos;
    for(const cloud of clouds){
      const [a,b,c]=cloud.center;
      if((x-a)**2+(y-b)**2+(z-c)**2<=cloud.radius**2)return cloud.name;
    }
    return hypot(x,y,z)>chartRadius?'Deep space':'Skill orbit';
  }
  function worlds(pos){
    return planets.map((body,id)=>{
      const relative=sub(body.center,pos);
      return {...body,id,relative,range:hypot(...relative)-body.radius};
    });
  }
  // Stream a 3 × 3 × 3 neighborhood. The 980 m visibility radius is
  // smaller than a cell so every incoming rock is initially out of view.
  const cellSize=1024,rocksPerCell=32,maxRocks=27*rocksPerCell;
  function rock(x,y,z,r,spin){
    const maxHP=64+r*3.6;
    return {x,y,z,r,spin,maxHP,hp:maxHP,dx:0,dy:0,dz:0,dead:false};
  }
  function makeCell(x,y,z){
    let seed=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^14723;
    const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
    const count=9+Math.floor(rand()*(rocksPerCell-8)),cell=[];
    if(x===0&&y===0&&z===-1)cell.push(rock(0,0,-535,18,.6),rock(-28,14,-330,12,1.2));
    const tilt=rand()-.5;
    while(cell.length<count){
      const a=rand(),b=rand(),c=rand();
      const level=cell.length%3?.5+tilt*(a-.5)+.26*(b-.5):b;
      const px=(x+a)*cellSize,py=(y+level)*cellSize,pz=(z+c)*cellSize;
      // Keep the departure lane open up to the first two training targets.
      if(Math.abs(px)<90&&Math.abs(py)<90&&Math.abs(pz)<610)continue;
      cell.push(rock(px,py,pz,2+rand()**4*21,rand()*PI));
    }
    return cell;
  }
  function loadField(s){
    const x=Math.floor(s.pos[0]/cellSize),y=Math.floor(s.pos[1]/cellSize),z=Math.floor(s.pos[2]/cellSize);
    if(s.cellX===x&&s.cellY===y&&s.cellZ===z)return;
    s.cellX=x;s.cellY=y;s.cellZ=z;
    const rocks=[];
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
      const key=i+','+j+','+k;
      const cell=s.cells.get(key)||makeCell(i,j,k);
      s.cells.delete(key);s.cells.set(key,cell);
      if(key==='0,0,-1')rocks.unshift(...cell);
      else rocks.push(...cell);
    }
    // Preserve damage on nearby return trips without growing memory forever.
    while(s.cells.size>108)s.cells.delete(s.cells.keys().next().value);
    s.rocks=rocks;
  }
  function init(s){
    attitude.set(s,attitude.heading(0));
    s.cells=new Map();s.cellX=null;
    loadField(s);
    equip(s,s.ship??0);
    Object.assign(s,{drive:0,altitude:0,vertical:0,offset:0,slide:0,shots:0,kills:0,shield:100,damage:0,lock:null,pulse:null,burst:[],
      impact:0,cooldown:0,phase:'flight',destination:null,phaseTime:0,ground:0,
      velocity:[0,0,-30],omega:[0,0,0],previous:[...s.pos],visited:new Set()});
    nearby(s);
  }
  function nearby(s){
    s.worlds=worlds(s.pos);
    s.nearest=s.worlds.reduce((a,b)=>a.range<b.range?a:b);
  }
  function travel(s,id){
    if(s.phase!=='flight'||!planets[id])return;
    const p=s.worlds[id],dir=unit(p.relative);
    const horizontal=hypot(dir[0],dir[2]);
    const yaw=horizontal>1e-7?Math.atan2(dir[0],-dir[2]):s.yaw;
    const pitch=Math.atan2(dir[1],horizontal);
    const rotation=Math.atan2(sin(yaw-s.yaw),cos(yaw-s.yaw));
    s.course={from:[...s.pos],dir,range:Math.max(0,p.range-9),start:s.orientation,
      target:attitude.heading(yaw,pitch),outbound:attitude.heading(yaw+PI,-pitch),
      delta:rotation,startSpeed:s.speed};
    equip(s,s.ship);
    Object.assign(s,{drive:0,flip:null,phase:'approach',destination:id,phaseTime:0,boost:false,lock:null,pulse:null,burst:[],damage:0});
  }
  function depart(s){
    if(s.phase!=='landed')return;
    s.phase='launch';s.phaseTime=0;s.vertical=0;s.slide=0;
  }
  function resumeFlight(s){
    s.phase='flight';s.destination=null;s.phaseTime=0;s.ground=0;s.throttle=30;s.speed=30;
    s.omega=[0,0,0];s.velocity=s.axes.front.map(v=>30*v);
    s.bank=0;s.tilt=0;
    nearby(s);
  }
  // The horizontal correction finishes before the flare. Evaluate both
  // curves in seconds so dropped frames cannot change the landing point.
  function land(s){
    const u=clamp(s.phaseTime/4.6,0,1);
    const align=clamp(s.phaseTime/2.35,0,1);
    const drift=s.destination%2?2.8:-2.8;
    s.offset=drift*(1-smooth(align));
    s.slide=-drift*6*align*(1-align)/2.35;
    s.altitude=18*(1-smooth(u));
    s.vertical=-108*u*(1-u)/4.6;
    s.speed=hypot(s.vertical,s.slide);
    s.ground=1-s.altitude/24;
    if(u===1){
      s.phase='landed';s.phaseTime=0;
      s.visited.add(s.destination);
    }
  }
  // Launch stays manual. Releasing the controls commands a hover.
  function liftOff(s,dt,input){
    const climb=clamp((input.thrust||0)+(input.pitch||0)+(input.lift||0),-1,1);
    const side=clamp((input.yaw||0)+(input.strafe||0),-1,1);
    const demand=input.brake?0:climb*(climb>0||input.boost?8:2.25);
    s.vertical+=clamp((demand-s.vertical)*6,-15,15)*dt;
    s.slide+=clamp(((input.brake?0:side*3.2)-s.slide)*8,-12,12)*dt;
    if(Math.abs(s.vertical)<.005)s.vertical=0;
    if(Math.abs(s.slide)<.005)s.slide=0;
    s.offset=clamp(s.offset+s.slide*dt,-5,5);
    s.altitude=Math.max(0,s.altitude+s.vertical*dt);
    if(!s.altitude)s.vertical=Math.max(0,s.vertical);
    s.speed=hypot(s.vertical,s.slide);
    s.ground=1-clamp(s.altitude/24,0,1);
    if(s.altitude>=24){
      const c=s.course;
      s.pos=c.from.map((v,i)=>v+c.dir[i]*(c.range-60));
      attitude.set(s,c.outbound);
      resumeFlight(s);
    }
  }
  function guided(s,dt,input){
    s.phaseTime+=dt;
    const t=s.phaseTime,c=s.course;
    if(s.phase==='approach'){
      const turn=smooth(t/1.35),p=smooth((t-1)/4.8),last=smooth((t-dt-1)/4.8);
      attitude.set(s,attitude.interpolate(c.start,c.target,turn));
      s.bank=-.48*sin(turn*PI)*Math.sign(c.delta);s.tilt=0;
      s.pos=c.from.map((v,i)=>v+c.dir[i]*p*c.range);
      s.distance+=c.range*(p-last);
      s.speed=c.startSpeed*(1-turn)+c.range*(p-last)/(dt||1);
      if(t>=5.8){
        s.phase='descent';s.phaseTime=0;s.speed=0;s.altitude=18;s.vertical=0;
        s.offset=(s.destination%2?1:-1)*2.8;s.slide=0;s.ground=.25;
      }
    }else if(s.phase==='descent')land(s);
    else if(s.phase==='launch')liftOff(s,dt,input);
    nearby(s);
  }
  // Closed-loop thrusters limit acceleration rather than rotating velocity
  // instantaneously. Braking and lateral corrections cost thrust as well.
  function move(s,input,axes,dt){
    s.drive+=((s.boost?1:0)-s.drive)*(1-Math.exp(-dt*(s.boost?5:3)));
    const v=s.velocity;
    const target=input.brake?[0,0,0]:axes.front.map((f,i)=>f*(s.boost?s.spec.speed:s.throttle)+
      axes.right[i]*(input.strafe||0)*45+axes.up[i]*(input.lift||0)*46);
    const diff=sub(target,v);
    const limit=input.brake?960:s.boost?s.spec.accel:Math.abs(s.speed)>110?415:96;
    const factor=Math.min(1-Math.exp(-dt*(input.brake?15:6)),limit*dt/(hypot(...diff)||1));
    let dist=0;
    for(let i=0;i<3;i++){
      const vel=v[i]+diff[i]*factor;
      const advance=(v[i]+vel)*.5*dt;
      s.previous[i]=s.pos[i];
      s.pos[i]+=advance;dist+=advance*advance;v[i]=Math.abs(vel)<.005?0:vel;
    }
    s.distance+=Math.sqrt(dist);
    measureSpeed(s,axes.front);
    nearby(s);
    if(s.nearest.range<12)travel(s,s.nearest.id);
  }
  function measureSpeed(s,front){
    const [x,y,z]=s.velocity;
    const along=x*front[0]+y*front[1]+z*front[2];
    s.speed=hypot(x,y,z)*(along<-.001?-1:1);
  }
  function combat(s,dt,axes,fire){
    s.cooldown=Math.max(0,s.cooldown-dt);s.damage=Math.max(0,s.damage-dt);
    if(!s.damage)s.shield=Math.min(100,s.shield+dt*4);
    if(s.pulse&&(s.pulse.life-=dt)<=0)s.pulse=null;
    s.burst=s.burst.filter(b=>(b.age+=dt)<1.12);
    let selected=null,best=Infinity;
    const [fx,fy,fz]=axes.front;
    const [px,py,pz]=s.pos;
    const sx=px-s.previous[0],sy=py-s.previous[1],sz=pz-s.previous[2];
    const step2=sx*sx+sy*sy+sz*sz;
    if(s.rocks.length)loadField(s);
    for(const b of s.rocks){
      const dx=b.dx=b.x-px,dy=b.dy=b.y-py,dz=b.dz=b.z-pz;
      if(b.dead)continue;
      const d2=dx*dx+dy*dy+dz*dz;
      if(d2>980*980)continue;
      const depth=dx*fx+dy*fy+dz*fz;
      // Test the entire segment, including glancing impacts between frames.
      const back=step2?clamp(-(dx*sx+dy*sy+dz*sz)/step2,0,1):0;
      const cx=dx+sx*back,cy=dy+sy*back,cz=dz+sz*back;
      const radius=b.r+3.1;
      const closest2=cx*cx+cy*cy+cz*cz;
      if(closest2<radius*radius){
        b.dead=true;
        if(s.damage<1.8){
          const loss=Math.min(48,Math.round(12+Math.abs(s.speed)*.21));
          s.shield=Math.max(0,s.shield-loss);s.damage=2.5;
          // Resolve only the incoming relative normal velocity. Impacts
          // preserve tangential momentum, so grazing a rock deflects the ship.
          const entry=step2?Math.min(1,back+Math.sqrt((radius*radius-closest2)/step2)):0;
          const normal=unit([dx+sx*entry,dy+sy*entry,dz+sz*entry]);
          const closing=s.velocity.reduce((v,x,i)=>v+x*normal[i],0);
          s.velocity=s.velocity.map((v,i)=>v-.92*Math.max(0,closing)*normal[i]);
          if(!s.shield){s.throttle=0;s.velocity=[0,0,0]}
          measureSpeed(s,axes.front);
          s.burst.push({pos:[dx+px,dy+py,dz+pz],age:0,r:b.r});
        }
      }else if(depth>0&&depth<850){
        // Angular aim assist with a small capture cone around the nose.
        const miss=Math.max(0,Math.sqrt(Math.max(0,d2-depth*depth))-b.r);
        const score=miss/depth+depth*.000035;
        if(miss<depth*.12&&(score<best||b===s.lock&&fire)){best=b===s.lock&&fire?-1:score;selected=b}
      }
    }
    s.lock=selected;
    if(!fire){
      s.trigger=0;s.charge=0;s.volley=0;
      return;
    }
    s.trigger+=dt;
    if(s.cooldown>0)return;
    const id=s.ship;
    let damage,life,mask=3,width=1;
    if(id===1){
      mask=s.shots%2?1:2;damage=9;life=.068;s.cooldown=.095;
    }else if(id===2){
      s.charge=Math.min(1,s.charge+dt/.63);
      if(s.charge<1)return;
      s.charge=0;damage=82;life=.24;width=2.6;s.cooldown=.22;
    }else if(id===3){
      s.volley=(s.volley+1)%3;damage=16;life=.071;width=1.3;s.cooldown=s.volley?.105:.32;
    }else{
      const gain=id===4?clamp(s.trigger/1.4,0,1):0;
      damage=dt*(id===4?38+gain*111:86);life=.046;width=id===4?.7+gain*1.7:1;
      if(id===4)mask=4;
    }
    if(!s.pulse||id===1||id===2||id===3)s.shots++;
    const offset=selected?[selected.dx,selected.dy,selected.dz]:axes.front.map(v=>v*850);
    const pos=offset.map((v,i)=>v+s.pos[i]);
    s.pulse={pos,life,mask,width,hit:!!selected,radius:selected?.r||0};
    if(!selected)return;
    selected.hp=Math.max(0,selected.hp-damage);
    if(selected.hp===0){
      selected.dead=true;s.kills++;s.lock=null;
      s.burst.push({pos,age:0,r:selected.r});
    }
  }
  return {fleet,chartRadius,clouds,region,maxRocks,equip,init,move,combat,travel,depart,guided,resumeFlight,worlds,planets,smooth};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Sector;
