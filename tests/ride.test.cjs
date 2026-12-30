const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {create,basis,project,routes}=require('../src/ride-model.js');
const near=(a,b,delta=.001)=>assert.ok(Math.abs(a-b)<delta,a+' ≠ '+b);
function fly(model,seconds,input={},fps=60){
  for(let i=0;i<Math.round(seconds*fps);i++)model.step(1/fps,input);
}
test('Launch introduces Nikhil, with projected depth that falls as you approach',()=>{
  const m=create(),s=m.state;
  assert.match(s.marker.content[1],/Nikhil Simha/);
  const first=s.marker.pos;
  const view=()=>project(first,s,basis(s),600);
  const a=view();fly(m,6);const b=view();
  assert.ok(b.z<a.z&&b.y<a.y);
  fly(m,8);assert.equal(view(),null);
  assert.notEqual(s.marker.pos,first);
});
for(const fps of [15,30,60,120]){
  test('Manual steering, both branches, and holding a turn at '+fps+' fps',()=>{
    const m=create(),s=m.state;
    fly(m,.4,{yaw:-1},fps);
    assert.equal(s.route,'projects');
    assert.match(s.marker.content[1],/Ticket Triage/);
    // Torque ramps into a turn instead of instantly reaching peak yaw.
    near(s.yaw,-.42,.006);
    assert.ok(s.omega[0]<-.98);
    fly(m,2,{yaw:1},fps);
    assert.equal(s.route,'about');
    fly(m,.3,{},fps);
    assert.equal(s.marker.content,routes.about[0]);
    const p=project(s.marker.pos,s,basis(s),800);
    near(p.x,0);assert.ok(p.z>330);
    fly(m,2,{},fps);
    near(s.bank,0);
    assert.equal(s.route,'about');
    const y=s.yaw;
    fly(m,3,{},fps);
    near(s.yaw,y);
  });
}
test('One-touch guided turns can be interrupted and reset without residual controls',()=>{
  const m=create(),s=m.state;
  m.turnTo(-1);fly(m,2);near(s.yaw,-.69,.002);assert.equal(s.route,'projects');
  m.turnTo(1);fly(m,.1);fly(m,.6,{yaw:-1});assert.equal(s.route,'projects');
  m.home();fly(m,1);near(s.yaw,0);near(s.distance,30);
  assert.equal(s.route,'');assert.equal(s.roll,0);
});
test('Throttle, boost, reversing and braking change travel independently from heading',()=>{
  const m=create(),s=m.state;
  s.rocks=[]; // isolate acceleration from collision impulses
  fly(m,3,{thrust:1});assert.ok(s.speed>99);
  fly(m,2,{boost:true});assert.ok(s.speed>700);
  fly(m,1.7,{brake:true});assert.equal(s.speed,0);
  const z=s.pos[2];
  fly(m,1);near(s.pos[2],z);
  fly(m,2,{thrust:-1});assert.ok(s.speed<0&&s.pos[2]>z);
  m.turnTo(1);fly(m,1);assert.ok(s.speed>0);
});
test('Pitch, roll, vertical lift, strafing and leveling work in three dimensions',()=>{
  const m=create(),s=m.state;
  fly(m,1,{strafe:1,lift:1});near(s.pos[0],29.08,.1);near(s.pos[1],29.73,.1);
  // A constant pitch + roll command follows a single tilted axis. Its
  // vertical component is smaller than in a world-axis pitch maneuver.
  fly(m,1,{pitch:1,roll:-1});
  assert.ok(s.pos[1]>46&&s.roll<-1);
  const a=Math.hypot(1.05,1.65),angle=a*(1-(1-Math.exp(-13))/(120*Math.expm1(13/120)));
  near(s.axes.front[0],1.05*1.65*(1-Math.cos(angle))/(a*a),.001);
  near(s.axes.front[1],1.05*Math.sin(angle)/a,.001);
  near(s.axes.front[2],-(1.65**2+1.05**2*Math.cos(angle))/(a*a),.001);
  const vectors=Object.values(basis(s));
  for(const a of vectors){
    near(Math.hypot(...a),1);
    for(const b of vectors)if(a!==b)near(a.reduce((sum,n,i)=>sum+n*b[i],0),0);
  }
  fly(m,2,{level:true});near(s.roll,0);near(s.pitch,0);
});
test('Long flights continue through every signal without a finish or scene reset',()=>{
  for(const side of [-1,1]){
    const m=create(),s=m.state;
    m.turnTo(side);
    const entries=routes[s.route],seen=new Set();
    for(let i=0;i<30000;i++){
      m.step(.06);seen.add(s.marker.content);
      assert.ok(s.pos.every(Number.isFinite));
    }
    assert.equal(seen.size,entries.length);
    assert.ok(s.distance>53000);
  }
});
test('Sky facts include the corrected NOVATHON date and all project pages',()=>{
  assert.ok(routes.about.some(([source])=>source==='NOVATHON · 2025'));
  const links=new Set(routes.projects.map(item=>item[3]));
  assert.equal(links.size,3);
  for(const link of links)assert.ok(fs.existsSync(path.join(__dirname,'..',link)));
});
const {fleet}=require('../src/sector.js');
for(const [id,spec] of fleet.entries()){
  test(spec.name+' needs sustained fire and reaches its own boost speed',()=>{
    for(const fps of [15,60,120]){
      const m=create(),s=m.state;
      m.equip(id);m.home();assert.equal(s.spec,spec);
      s.rocks.length=1;
      fly(m,.2,{fire:true},fps);
      const target=s.rocks[0];
      assert.equal(s.lock,target);
      assert.equal(s.kills,0);
      if(id===2){assert.ok(s.charge>0);assert.equal(s.pulse,null)}
      else assert.ok(target.hp<target.maxHP);
      fly(m,.4,{},fps);
      const health=target.hp;
      assert.equal(s.charge,0);assert.equal(s.pulse,null);
      fly(m,.5,{},fps);assert.equal(target.hp,health);
      const modes=new Set();
      for(let i=0;i<fps*2.5&&!s.kills;i++){
        m.step(1/fps,{fire:true});
        if(s.pulse)modes.add(s.pulse.mask);
      }
      assert.deepEqual(modes,new Set(id===4?[4]:id===1?[1,2]:[3]));
      assert.ok(target.dead&&s.burst.length&&s.kills===1);
      fly(m,1.3,{},fps);assert.equal(s.burst.length,0);
      s.rocks=[];fly(m,3.2,{boost:true},fps);
      near(s.speed,spec.speed,.1);assert.ok(s.drive>.99);
      fly(m,3,{brake:true},fps);near(s.speed,0);
    }
  });
}
test('Autopilot aligns and flares despite held controls and frame rate changes',()=>{
  for(const fps of [15,30,60,120]){
    const m=create(),s=m.state;
    m.travel(1);fly(m,6);
    const jam={yaw:1,boost:true,thrust:1,fire:true};
    let height=s.altitude,offset=s.offset;
    for(let i=0;i<5*fps;i++){
      m.step(1/fps,jam);
      assert.ok(s.altitude<=height&&s.altitude>=0&&s.offset<=offset);
      height=s.altitude;offset=s.offset;
    }
    assert.equal(s.phase,'landed');near(height,0);near(offset,0);near(s.vertical,0);
    assert.equal(s.visited.size,1);
  }
});
test('Only three fast taps on the same side start a barrel roll, on every airframe',()=>{
  for(const side of [-1,1])for(let id=0;id<fleet.length;id++){
    const m=create(),s=m.state;m.equip(id);
    m.steerTap(side,0);assert.equal(s.flip,null);
    m.steerTap(side,270);assert.equal(s.flip,null);
    m.steerTap(side,540);
    const dt=s.flip.duration/4;
    m.step(dt);assert.ok(side*s.flip.angle<0);
    m.step(dt);near(s.flip.angle,-side*Math.PI);near(s.flip.lift,1);
    m.steerTap(-side,900);
    m.step(dt*2.1);assert.equal(s.flip,null);near(s.roll,0);near(s.yaw,0);
    m.steerTap(-side,1000);m.travel(0);m.steerTap(-side,1100);assert.equal(s.flip,null);
    m.home();assert.equal(s.flip,null);
  }
});
test('Slow, mixed, interrupted or alternating taps stay ordinary turns',()=>{
  const m=create();
  for(const taps of [
    [[1,0],[1,300],[1,550]],[[1,0],[1,315],[1,460]],[[1,0],[-1,110],[1,210]],
    [[1,0],[1,110],[1,220,'swipe']],[[1,0],[1,90],null,[1,220]]
  ]){
    m.home();
    for(const tap of taps)tap?m.steerTap(...tap):m.resetTaps();
    assert.equal(m.state.flip,null);
  }
});
test('Boost widens turns. Braking opposes all motion even with the strafe key held',()=>{
  const slow=create(),fast=create();
  for(const m of [slow,fast])m.state.rocks=[];
  fly(fast,3,{boost:true});
  fly(slow,.5,{yaw:1});fly(fast,.5,{yaw:1,boost:true});
  assert.ok(fast.state.yaw>0&&fast.state.yaw<slow.state.yaw*.5);
  fly(fast,3,{brake:true,strafe:1,lift:1});
  near(Math.hypot(...fast.state.velocity),0);
});
test('Velocity rather than the throttle determines reverse speed',()=>{
  const m=create(),s=m.state;
  s.throttle=-15;m.step(.01);
  assert.ok(s.speed>0&&s.velocity[2]<0);
  fly(m,1);assert.ok(s.speed<0&&s.velocity[2]>0);
});
test('Glancing collision is detected even when both endpoints clear a small asteroid',()=>{
  const sector=require('../src/sector.js'),s=create().state;
  const rock=s.rocks[0];s.rocks=[rock];
  Object.assign(rock,{x:5,y:0,z:-2.5,r:2});
  s.pos=[0,0,-5];s.previous=[0,0,0];s.velocity=[0,0,-900];s.speed=900;
  sector.combat(s,.005,basis(s),false);
  assert.ok(rock.dead&&s.shield<100&&s.velocity[0]<0&&s.velocity[2]<-800);
});
test('Impact at boost reduces speed and shield, and the shield regenerates',()=>{
  const m=create(),s=m.state;
  s.rocks.length=1;
  fly(m,1.4,{boost:true},15);
  assert.equal(s.shield,100);
  fly(m,.15,{boost:true},15);
  assert.ok(s.shield<100&&s.damage>0&&s.speed<150);
  fly(m,16);near(s.shield,100);
});
test('All five planets support approach, touchdown, takeoff and return to manual control',()=>{
  const m=create(),s=m.state;
  for(let id=0;id<5;id++){
    m.travel(id);
    assert.equal(s.phase,'approach');
    assert.equal(s.destination,id);
    fly(m,6);assert.equal(s.phase,'descent');near(s.worlds[id].range,9,.02);
    fly(m,3.5);assert.ok(s.altitude<3&&s.altitude>0);near(s.offset,0);
    fly(m,1.2);assert.equal(s.phase,'landed');near(s.ground,1);
    const pos=s.pos.slice();fly(m,1,{boost:true,fire:true});assert.deepEqual(s.pos,pos);
    m.launch();assert.equal(s.phase,'launch');
    fly(m,3.1);assert.equal(s.phase,'launch');near(s.altitude,0);
    fly(m,3.6,{thrust:1});assert.equal(s.phase,'flight');assert.ok(s.worlds[id].range>65);
    const yaw=s.yaw;fly(m,.5,{yaw:1});assert.ok(s.yaw>yaw);
  }
  assert.equal(s.visited.size,5);
  m.home();assert.equal(s.visited.size,0);
});
test('An approach can be cancelled and the pilot can navigate across sector boundaries',()=>{
  const m=create(),s=m.state;
  s.pos=[500000,-600000,1000000];m.step(.01);
  assert.ok(s.worlds.every(w=>w.range>1000000));
  for(const w of s.worlds)w.relative.forEach((n,i)=>near(n+s.pos[i],w.center[i]));
  m.travel(3);fly(m,1.8);m.cancel();
  assert.equal(s.phase,'flight');assert.equal(s.destination,null);
  m.travel(0);fly(m,10);assert.equal(s.phase,'descent');
});
test('Flight controls preserve momentum through a change of heading',()=>{
  const m=create(),s=m.state;
  s.rocks=[];fly(m,2,{boost:true});
  const old=s.velocity.slice();
  m.step(.05,{yaw:1,boost:true});
  const dv=Math.hypot(...s.velocity.map((v,i)=>v-old[i]));
  assert.ok(dv>0&&dv<=s.spec.accel*.05+.0001);
  assert.ok(Math.abs(s.velocity[0])<Math.sin(s.yaw)*s.speed);
});
test('Three.js effect geometry handles laser fire, descent, landing and launch',()=>{
  const T=require('../src/vendor/three.min.js');
  const Sector=require('../src/sector.js');
  const effects=require('../src/flight-effects.js');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),hull=new T.Group();
  scene.add(camera);camera.add(hull);
  const m=create(),s=m.state;
  const fx=effects.create(T,scene,camera,hull,new T.Texture());
  const inspect=()=>{
    fx.draw(s,s.elapsed,false);scene.updateMatrixWorld();
    scene.traverseVisible(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite)));
  };
  m.step(.05,{fire:true});inspect();
  fly(m,1.55,{fire:true});inspect();assert.ok(s.burst.length);
  m.travel(1);fly(m,7.6);inspect();
  assert.equal(s.phase,'descent');
  fly(m,3);inspect();
  assert.equal(s.phase,'landed');assert.ok(hull.position.y<-2);
  m.launch();fly(m,1);inspect();fly(m,4,{thrust:1});inspect();
  assert.equal(s.phase,'flight');
});

test('Fixed planets and streamed debris persist across nearby cells with bounded memory',()=>{
  const sector=require('../src/sector.js'),m=create(),s=m.state;
  const first=s.rocks[0];first.hp=2;
  const span=Math.max(...s.worlds.map(p=>p.center[0]))-Math.min(...s.worlds.map(p=>p.center[0]));
  assert.ok(span>100000);
  s.pos=[3000,0,0];m.step(.01);assert.ok(!s.rocks.includes(first));
  s.pos=[0,0,0];m.step(.01);assert.equal(s.rocks[0],first);assert.equal(first.hp,2);
  for(let j=1;j<200;j++){
    s.pos=[j*14000,0,0];m.step(.01);
    assert.ok(s.rocks.length<=sector.maxRocks&&s.cells.size<=108);
  }
  assert.equal(sector.region(s.pos),'Deep space');
  for(const cloud of sector.clouds)assert.equal(sector.region(cloud.center),cloud.name);
  s.pos=[0,0,0];m.step(.01);
  assert.equal(s.rocks[0].z,first.z);
  assert.equal(s.rocks[0].r,first.r);
});

const attitude=require('../src/attitude.js');
const dot3=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
for(const fps of [15,30,60,120])for(const sign of [-1,1]){
  test('Three continuous pitch loops through both poles at '+fps+' fps, direction '+sign,()=>{
    const m=create(),s=m.state;
    s.rocks=[];
    let radians=0,previous=s.axes.front,up=false,down=false,inverted=false;
    for(let i=0;i<18*fps;i++){
      m.step(1/fps,{pitch:sign});
      const {front,right,up:roof}=basis(s);
      const advance=Math.atan2(front[2]*previous[1]-front[1]*previous[2],dot3(front,previous));
      assert.ok(advance*sign>0&&Math.abs(advance)<1.06/fps);
      radians+=advance;
      up||=front[1]>.999;down||=front[1]<-.999;inverted||=roof[1]<-.999;
      near(right[0],1,1e-10);near(Math.hypot(...s.orientation),1,1e-12);
      previous=front;
    }
    near(radians,sign*6*Math.PI,.1);
    assert.ok(up&&down&&inverted);
    assert.equal(s.route,'');
  });
}
test('Steering and translation remain ship-relative while inverted and vertical',()=>{
  for(const pitch of [Math.PI/2,Math.PI,-Math.PI/2]){
    const m=create(),s=m.state;s.rocks=[];
    attitude.set(s,attitude.heading(.4,pitch,.3));
    const initial=basis(s);
    s.throttle=0;s.velocity=[0,0,0];
    fly(m,1,{lift:1,strafe:1});
    near(dot3(s.pos,initial.up),29.73,.1);
    near(dot3(s.pos,initial.right),29.08,.1);
    near(dot3(s.pos,initial.front),0);
    fly(m,.45,{yaw:1});
    assert.ok(dot3(s.axes.front,initial.right)>.4);
    near(dot3(s.axes.front,initial.up),0);
    fly(m,2,{level:true});near(s.axes.up[1],1,1e-6);
  }
});
test('Six-axis flight remains orthonormal through long mixed turns',()=>{
  const m=create(),s=m.state;s.rocks=[];
  for(let i=0;i<6500;i++){
    m.step(.04,{pitch:Math.sin(.003*i),yaw:Math.cos(.01*i),roll:1,strafe:-.5,lift:.3});
    const {right,up,front}=basis(s);
    for(const axis of [right,up,front])near(Math.hypot(...axis),1,1e-10);
    near(dot3(right,up),0,1e-10);near(dot3(right,front),0,1e-10);near(dot3(up,front),0,1e-10);
    assert.ok(s.pos.every(Number.isFinite));
  }
});
test('Guidance starts smoothly from inverted flight and can be cancelled without snapping',()=>{
  const m=create(),s=m.state;
  attitude.set(s,attitude.heading(1.2,Math.PI,.7));
  const before=s.axes.up;
  m.travel(0);m.step(.001);
  near(dot3(s.axes.up,before),1,1e-8);
  fly(m,.6);const mid=s.axes;
  m.cancel();m.step(.01);
  near(dot3(s.axes.up,mid.up),1);near(dot3(s.axes.front,mid.front),1);
  m.travel(2);fly(m,11);assert.equal(s.phase,'landed');
  m.launch();fly(m,3.6,{thrust:1});assert.equal(s.phase,'flight');
  near(dot3(s.axes.front,s.course.dir),-1);
});
