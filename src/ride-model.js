// Right-handed flight coordinates. At heading zero, forward is -Z.
const RideModel=(()=>{
  const system=typeof module!=='undefined'&&module.exports ? require('./sector.js') : Sector;
  const attitude=typeof module!=='undefined'&&module.exports ? require('./attitude.js') : Attitude;
  const {sin,PI}=Math;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const mix=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
  const plus=(p,d,n)=>p.map((x,i)=>x+d[i]*n);
  const dot=(p,d)=>p.reduce((v,x,i)=>v+x*d[i],0);
  const welcome=['First contact','Hi, I’m Nikhil Simha.','Turn left for my projects or right to get to know me.'];
  const routes={
    about:[
      ['Bengaluru · India','I build and test AI.','I’m a software engineer interested in what happens when a model gets a difficult question.'],
      ['Jain University · 2023–2027','Why data science?','I chose Data Science within Computer Science and Engineering. I want to know when a prediction deserves our trust.'],
      ['NOVATHON · 2025','Aarogya AI on stage.','My team built Aarogya AI and placed second runner-up at NOVATHON 1.0, winning ₹10,000.'],
      ['Infosys Springboard · 2025','I made climate data visible.','As a data visualization intern, I turned CSV files into nine interactive views of more than 50 countries.'],
      ['Deloitte HackSplosion · 2026','National top ten.','We presented Smart Ticket Triage at the national final, in a competition with 21,866 participants. That led to my internship.'],
      ['Deloitte · Jun – Nov 2026','I automated data checks.','In Strategy, Risk & Transactions, I used Python and Excel VBA to automate compliance reports and test the results.'],
      ['Looking ahead · 2027','What’s next?','I expect to graduate in 2027. I want to build AI that knows when to ask a person for a second opinion.']
    ],
    projects:[
      ['Project 01 · Applied AI','Smart Ticket Triage','I built a six-stage pipeline to sort support tickets. Uncertain decisions go to a person for review.','triage.html'],
      ['Project 01 · Testing','One ticket, two issues.','I compared the AI’s choices with human decisions. A ticket that mentions two problems is a good test of where routing breaks down.','triage.html'],
      ['Project 02 · Machine learning','Aarogya AI','Our early disease risk prototype connected symptom inputs to trained models through Flask APIs.','aarogya.html'],
      ['Project 02 · Deployment','Beyond the notebook.','I wrote the Flask endpoints and checked their responses again after deployment. The project won second runner-up at NOVATHON 2025.','aarogya.html'],
      ['Project 03 · Data visualization','ClimateScope','I built a Streamlit dashboard with nine views of climate data from more than 50 countries.','climatescope.html'],
      ['Project 03 · Data quality','Before the charts.','I checked the columns in each source file and tested the data pipeline before combining the climate records.','climatescope.html']
    ]
  };
  function basis(s,bank=0){
    if(!bank&&s.axes)return s.axes;
    const q=s.orientation||attitude.heading(s.yaw,s.pitch,s.roll);
    return attitude.axes(bank?attitude.rotate(q,0,0,bank):q);
  }
  function project(position,state,axes,focal){
    const d=position.map((n,i)=>n-state.pos[i]),z=dot(d,axes.front);
    if(z<=0)return null;
    return {x:dot(d,axes.right)*focal/z,y:-dot(d,axes.up)*focal/z,z};
  }
  function create(){
    const state={};
    let counts,turn,auto,drift,alternating,lastSide,anchoring,levelTarget;
    function spawn(content,route,dist=370){
      const {front,up}=basis(state);
      const pos=plus(plus(state.pos,front,dist),up,40);
      state.marker={content,route,pos,age:0};
      drift=0;anchoring=false;
    }
    function next(route=state.route){
      if(!route){route=alternating?'projects':'about';alternating=!alternating}
      const entries=routes[route];
      spawn(entries[counts[route]++%entries.length],route);
    }
    function home(){
      Object.assign(state,{pos:[0,0,0],yaw:0,pitch:0,roll:0,bank:0,tilt:0,speed:30,throttle:30,
        route:'',flip:null,distance:0,boost:false,elapsed:0,rotating:false});
      levelTarget=null;resetTaps();turn=auto=lastSide=0;alternating=false;
      counts={projects:0,about:0};
      system.init(state);
      spawn(welcome,'',396);
    }
    function choose(side){
      const route=side>0?'about':'projects';
      state.route=route;lastSide=side;
      next(route);anchoring=true;
    }
    function turnTo(side){
      if(state.phase!=='flight')return;
      state.omega[0]=0;
      auto=side*.69;turn=0;choose(side);
      if(state.throttle<=0)state.throttle=30;
    }
    // Count physical presses in wall-clock time, independent of frame rate.
    // A held key, reversed turn, modality change or menu breaks the sequence.
    let taps=null;
    function resetTaps(){taps=null}
    function steerTap(side,ms,source='key'){
      if(state.phase!=='flight'||Math.abs(side)!==1||!Number.isFinite(ms))return 0;
      if(!taps||taps.side!==side||taps.source!==source||ms<taps.last||
        ms-taps.last>300||ms-taps.first>540){
        taps={side,source,first:ms,last:ms,count:1};
        return 1;
      }
      taps.last=ms;
      if(++taps.count<3)return taps.count;
      resetTaps();
      if(!state.flip){
        state.flip={side,duration:.85/Math.sqrt(state.spec.turn),progress:0,angle:0,lift:0};
      }
      return 3;
    }
    function step(dt,input={}){
      const n=Math.max(1,Math.ceil(dt*(input.boost||Math.abs(state.speed)>400?180:90)));
      for(let i=0;i<n;i++)integrate(dt/n,input);
    }
    function integrate(dt,input){
      const s=state;
      s.elapsed+=dt;
      if(s.phase!=='flight'){
        levelTarget=null;resetTaps();system.guided(s,dt,input);
        if(s.phase==='flight'){auto=turn=0;next()}
        return;
      }
      if(s.flip){
        const f=s.flip;
        f.progress=Math.min(1,f.progress+dt/f.duration);
        // Quintic easing gives zero angular velocity and acceleration at
        // both ends of the maneuver. Leave Q/E horizon control independent.
        const u=f.progress;
        f.angle=-f.side*2*PI*u*u*u*(10+u*(6*u-15));
        f.lift=sin(PI*f.progress)**2;
        if(f.progress===1)s.flip=null;
      }
      const commands=[input.yaw||0,input.pitch||0,input.roll||0];
      for(let i=0;i<3;i++)s.omega[i]=mix(s.omega[i],commands[i],13,dt);
      let [dx,dy]=s.omega;
      if(Math.abs(dx)<.001)dx=0;
      if(Math.abs(dy)<.001)dy=0;
      // Turn radius grows with speed. Limit the rate of change of the
      // forward axis so that v * angularRate fits the lateral thrust budget.
      const rate=1.28*s.spec.turn;
      const available=s.spec.accel*.84/Math.max(1,Math.abs(s.speed));
      const capacity=Math.min(rate,available);
      if(dx||dy||input.level)auto=0;
      if(input.level){
        // Lock the recovery heading once, even if the ship starts inverted.
        if(!levelTarget)levelTarget=attitude.heading(s.yaw);
        s.omega.fill(0);dx=dy=0;
        attitude.set(s,attitude.interpolate(s.orientation,levelTarget,1-Math.exp(-7*dt)));
      }else{
        levelTarget=null;
        let yaw,pitch;
        const guidedTurn=!!auto;
        if(guidedTurn){
          yaw=clamp(auto*(1-Math.exp(-5.4*dt)),-capacity*dt,capacity*dt);
          auto-=yaw;
          dx=yaw/((dt||1)*capacity);
          pitch=0;
          if(Math.abs(auto)<.001)auto=0;
        }else{
          const yawRate=dx*rate,pitchRate=dy*1.05*s.spec.turn;
          const gain=Math.min(1,available/(Math.hypot(yawRate,pitchRate)||1));
          yaw=yawRate*gain*dt;
          pitch=pitchRate*gain*dt;
        }
        const roll=Math.abs(s.omega[2])<.00001?0:s.omega[2]*dt*1.65;
        if(yaw||pitch||roll)attitude.set(s,attitude.rotate(s.orientation,pitch,yaw,roll));
        if(!guidedTurn){
          // Intent is local yaw. A vertical loop crosses two compass poles
          // without selecting either portfolio branch.
          if(!dx)turn*=Math.exp(-dt*3);
          else if(Math.sign(yaw)!==Math.sign(turn))turn=0;
          turn+=yaw;
          const side=Math.sign(turn);
          if(side!==lastSide&&Math.abs(turn)>(lastSide ? .28 : .12)){
            choose(side);turn=0;
          }
        }
      }
      s.bank=mix(s.bank,-dx*.73,5,dt);
      s.tilt=mix(s.tilt,dy*.26,6,dt);
      s.throttle=input.brake?0:clamp(s.throttle+(input.thrust||0)*dt*47,-38,100);
      s.boost=!!input.boost&&!input.brake;
      const axes=basis(s);
      system.move(s,input,axes,dt);
      if(s.phase!=='flight')return;
      system.combat(s,dt,axes,input.fire);
      const m=s.marker;
      m.age+=dt;
      // A beacon is placed on the new bearing as the turn settles. Once
      // released, it stays in world space as you fly past or reverse.
      const turning=!!(dx||dy||input.roll||input.level);
      if(!turning)anchoring=false;
      if(turning&&anchoring){
        m.pos=plus(plus(s.pos,axes.front,365),axes.up,40);
      }
      s.rotating=turning;
      const view=project(m.pos,s,axes,1);
      if(!view||Math.abs(view.x)>.135||view.y>.25||view.y<-.62)drift+=dt;
      else drift=0;
      if((view&&view.z<63)||(!turning&&drift>.62)||(view&&view.z>510&&s.speed>=0)){
        if(!turning){
          if(drift>.62&&m.age<4)spawn(m.content,m.route);
          else next();
        }
      }
    }
    home();
    function cancel(){
      if(state.phase!=='approach')return;
      system.resumeFlight(state);auto=turn=0;next();
    }
    return {state,step,steerTap,resetTaps,turnTo,home,cancel,
      equip(id){resetTaps();system.equip(state,id)},
      travel(id){resetTaps();system.travel(state,id)},
      launch:()=>system.depart(state)};
  }
  return {routes,create,project,basis,clamp};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=RideModel;
