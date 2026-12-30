// Local landing site and ship effects. All mounts and terrain share the
// chase camera's floating origin; no depth buffer is shared with the HUD.
const FlightEffects=(()=>{
  function create(T,scene,camera,hull,glow){
    const pi=Math.PI;
    const mount=new T.Group(),pad=new T.Group();
    mount.add(pad);camera.add(mount);mount.visible=false;
    const winds=new T.BufferGeometry(),dust=new Float32Array(210*3);
    winds.setAttribute('position',new T.BufferAttribute(dust,3));
    const cloud=new T.Points(winds,new T.PointsMaterial({size:.075,transparent:true,opacity:.7,depthWrite:false,color:0xefd4bb}));
    cloud.frustumCulled=false;pad.add(cloud);
    const steel=new T.MeshStandardMaterial({color:0x52647b,roughness:.52,metalness:.67});
    const carbon=new T.MeshStandardMaterial({color:0x17233b,roughness:.74,metalness:.29});
    const runway=new T.MeshBasicMaterial({color:0x90deff});
    const lamp=new T.MeshBasicMaterial({color:0xffce89});
    const ground=new T.MeshStandardMaterial({color:0x674371,roughness:.96,flatShading:true});
    function mesh(parent,geometry,mat,x=0,y=0,z=0){
      const obj=new T.Mesh(geometry,mat);
      obj.position.set(x,y,z);
      obj.castShadow=obj.receiveShadow=!!mat.isMeshStandardMaterial;
      parent.add(obj);
      return obj;
    }
    function cylinder(parent,r,height,segments,mat,x,y,z){
      return mesh(parent,new T.CylinderGeometry(r,r,height,segments),mat,x,y,z);
    }
    cylinder(pad,6.1,.46,16,carbon,0,-.26,0);
    cylinder(pad,5.8,.12,16,steel,0,-.061,0);
    for(const [r,w,material] of [[5.5,.09,runway],[4.95,.035,lamp],[3.68,.07,runway],[3.12,.04,carbon]]){
      const ring=mesh(pad,new T.RingGeometry(r-w,r,96),material,0,.01,0);
      ring.rotation.x=-pi/2;
    }
    for(let i=0;i<28;i++){
      const a=i*pi/14;
      const tile=mesh(pad,new T.BoxGeometry(.082,.017,.47),i%4===0?lamp:carbon,4.56*Math.sin(a),.016,4.56*Math.cos(a));
      tile.rotation.y=a;
    }
    const approachLights=new T.Group();pad.add(approachLights);
    for(let i=0;i<4;i++){
      const arc=mesh(approachLights,new T.RingGeometry(4.11,4.24,36,1,i*pi/2,1.09),runway,0,.03,0);
      arc.rotation.x=-pi/2;
    }
    const terrain=new T.PlaneGeometry(370,370,128,128);
    const v=terrain.attributes.position;
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),z=v.getY(i),r=Math.hypot(x,z);
      const n=Math.sin(.21*x+.15*z)*.35+.31*Math.sin(.25*z)+.16*Math.cos(x*.67-z*.15)+.1*Math.sin(x*5-z*7);
      v.setZ(i,-.46+Math.max(0,Math.min(1,(r-8)/62))*(8+n*13));
    }
    terrain.computeVertexNormals();
    const groundPlane=mesh(pad,terrain,ground);
    groundPlane.rotation.x=-pi/2;groundPlane.castShadow=false;
    for(let i=0;i<16;i++){
      const x=(i%2?1:-1)*(5+(i*23%17)),z=-11-i*1.3,h=2+(i*7%11)*.75;
      cylinder(pad,.62,h,6,carbon,x,h/2-.25,z);
      cylinder(pad,.68,.13,6,runway,x,h-.49,z);
      cylinder(pad,.035,2.2,6,steel,x,h+.63,z);
      cylinder(pad,.068,.16,6,lamp,x,h+1.72,z);
    }
    // Low-cost curtain of light above the ridgeline, tinted for each world.
    const haze=mesh(pad,new T.PlaneGeometry(780,310),new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color()},clock:{value:0}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 loc;void main(){loc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
        uniform float clock;
        uniform vec3 tint;
        varying vec2 loc;
        void main(){
          float x=loc.x*36.0, y=loc.y-0.5;
          float bend=0.035*sin(x*1.12+clock)+0.019*cos(x*2.36-clock*0.8);
          float h=y-0.105-bend;
          float rays=0.69+0.17*sin(x*24.0+clock*3.0)+0.14*cos(x*83.0+clock);
          float curtain=exp(-abs(h)*12.0)*smoothstep(-0.035,0.01,h)*rays;
          float glow=exp(-abs(y)*11.0);
          vec3 aurora=mix(tint,vec3(0.25,1.,.86),smoothstep(.0,.19,h));
          gl_FragColor=vec4(tint*glow*.65+aurora*curtain*.61,1.0);
        }`
    }),0,12,-200);
    const gear=new T.Group();hull.add(gear);
    for(const [x,z] of [[-1,.91],[1,.91],[0,-1.4]]){
      cylinder(gear,.057,.67,8,steel,x,-.265,z);
      mesh(gear,new T.BoxGeometry(.35,.095,.56),carbon,x,-.57,z);
    }
    const beams=[],muzzles=[];
    const emitter=new T.MeshBasicMaterial({color:0xff364d});
    const impact=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff2838,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(impact);
    for(const sign of [-1,1,0]){
      const barrel=cylinder(hull,.072,1.32,10,steel,sign*1.62,.095,sign?.78:-2.28);
      barrel.rotation.x=pi/2;
      const muzzle=cylinder(hull,.084,.13,10,emitter,sign*1.62,.095,sign?.11:-2.94);
      muzzle.rotation.x=pi/2;muzzles.push(muzzle);
      const charge=impact.clone();muzzle.add(charge);
      const beam=new T.Group();
      beam.userData={barrel,charge};
      for(const [width,color,opacity] of [[.024,0xffab9d,1],[.072,0xff0719,.93],[.145,0xff001b,.36],[.27,0xff0024,.13]]){
        mesh(beam,new T.CylinderGeometry(width*3,width,1,8),new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      }
      beams.push(beam);scene.add(beam);
    }
    const exhaust=[];
    for(const sign of [-1,1]){
      const jet=mesh(hull,new T.ConeGeometry(.165,1,16),new T.MeshBasicMaterial({
        color:0x82eaff,opacity:.64,transparent:true,depthWrite:false,blending:T.AdditiveBlending
      }),sign*.79,-.65,.49);
      jet.rotation.z=pi;exhaust.push(jet);
    }
    const padLight=new T.PointLight(0x75eaff,0,9);hull.add(padLight);
    padLight.position.set(0,-.45,.58);
    const laserLight=new T.PointLight(0xff0a1a,0,10);
    hull.add(laserLight);laserLight.position.set(0,1,.6);
    const axis=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
    const sparks=Array.from({length:6},()=>{
      const group=new T.Group();
      const blast=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff8d42,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
      const shards=new T.InstancedMesh(new T.TetrahedronGeometry(1),new T.MeshBasicMaterial({color:0xffc38d}),36);
      shards.frustumCulled=false;
      const wave=new T.Mesh(new T.RingGeometry(.955,1,64),new T.MeshBasicMaterial({
        transparent:true,color:0xff7c52,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
      }));
      group.add(blast,shards,wave);scene.add(group);
      return {group,blast,shards,wave};
    });
    // Keep a short, time-based history in chase-camera space. Extruding
    // along Z traces the two helical exhaust paths without moving the HUD.
    const plumeColor=new T.Color(0xff8534);
    const trails=[-1,1].map(side=>{
      const n=40,g=new T.BufferGeometry();
      const pos=new T.BufferAttribute(new Float32Array(n*6),3);
      const colors=new T.BufferAttribute(new Float32Array(n*6),3);
      const index=[];
      for(let i=0;i<n-1;i++){
        const j=i*2;
        index.push(j,j+1,j+2,j+1,j+3,j+2);
      }
      g.setIndex(index);g.setAttribute('position',pos);g.setAttribute('color',colors);
      const ribbon=mesh(camera,g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.6,
        side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
      ribbon.frustumCulled=false;
      const history=Array.from({length:n},()=>({pt:new T.Vector3(),at:-1,energy:0}));
      return {side,ribbon,pos,colors,history,color:new T.Color(),last:-1};
    });
    function wakes(s,time,quiet){
      const active=!quiet&&s.phase==='flight';
      if(active)hull.updateMatrix();
      for(const track of trails){
        const {ribbon,side,pos,colors,history,color}=track;
        ribbon.visible=false;
        if(!active||time<track.last||time-track.last>.15){
          history.forEach(p=>p.at=-1);
          track.last=-1;
          if(!active)continue;
        }
        if(time-track.last>=1/90){
          const p=history.pop();
          p.pt.set(.79*side,.075,1.83).applyMatrix4(hull.matrix);
          p.at=track.last=time;
          p.energy=Math.max(s.flip?Math.sqrt(s.flip.lift):0,s.drive*.75);
          history.unshift(p);
        }
        color.setHex(s.spec.trim).lerp(plumeColor,s.drive);
        let count=0;
        for(const sample of history){
          const u=(time-sample.at)/.42;
          if(sample.at<0||u>=1)break;
          const {x,y,z}=sample.pt;
          const light=sample.energy*(1-u)**2;
          const w=.14*hull.scale.x*(1+u)*sample.energy;
          const depth=z+u*6;
          pos.setXYZ(count*2,x-w,y-w*.22,depth);
          pos.setXYZ(count*2+1,x+w,y+w*.22,depth);
          for(let j=0;j<2;j++)colors.setXYZ(count*2+j,color.r*light,color.g*light,color.b*light);
          if(light>.002)ribbon.visible=true;
          count++;
        }
        ribbon.geometry.setDrawRange(0,6*Math.max(0,count-1));
        if(ribbon.visible)pos.needsUpdate=colors.needsUpdate=true;
      }
    }
    // Travel through a sequence of navigation gates. The rings grow by
    // perspective as their planes pass the ship, then the camera.
    const gates=Array.from({length:4},(_,i)=>{
      const gate=new T.Group();camera.add(gate);
      const light=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,
        side:T.DoubleSide,depthWrite:false});
      const arcs=new T.RingGeometry(8.92,9.02,40,1,0,pi*.38);
      const marks=new T.RingGeometry(9.12,9.42,10,1,0,pi*.047);
      for(let j=0;j<4;j++){
        mesh(gate,arcs,light).rotation.z=j*pi/2;
        mesh(gate,marks,light).rotation.z=(j+.34)*pi/2;
      }
      return {gate,light,arrival:2.2+i*.88};
    });
    const tmp=new T.Object3D();
    function draw(s,time,quiet){
      wakes(s,time,quiet);
      for(const {gate,light,arrival} of gates){
        const remaining=arrival-s.phaseTime;
        gate.visible=!quiet&&s.phase==='approach'&&remaining>0&&remaining<1.9;
        if(!gate.visible)continue;
        gate.position.z=-42*remaining;
        gate.rotation.z=arrival+time*.33;
        light.color.setHSL(s.worlds[s.destination].hue/360,.87,.76);
        light.opacity=.76*Math.min(1,remaining*4,(1.9-remaining)*2,s.phaseTime/1.4);
      }
      const landed=s.phase==='landed'||s.phase==='descent'||s.phase==='launch';
      mount.visible=landed;gear.visible=landed;
      for(const jet of exhaust){
        jet.visible=landed&&s.phase!=='landed';
        jet.scale.y=.6+(1-s.ground)*1.8+(quiet?0:.045*Math.sin(time*31));
        jet.position.y=-.22-jet.scale.y*.5;
      }
      padLight.intensity=landed&&s.phase!=='landed'?8:0;
      if(landed){
        const g=s.ground,hue=s.worlds[s.destination].hue/360;
        ground.color.setHSL(hue,.38,.26);
        runway.color.setHSL(hue,.81,.73);
        haze.material.uniforms.tint.value.setHSL(hue,.68,.59);
        haze.material.uniforms.clock.value=time*.39;
        approachLights.rotation.y=time*(s.phase==='landed'?.16:.72);
        const lift=1-g;
        const settle=s.phase==='landed'?Math.max(0,1-s.phaseTime/1.2):1;
        cloud.visible=!quiet&&g>.35&&settle>0;
        if(cloud.visible){
          cloud.material.opacity=.6*g*settle;
          for(let i=0;i<210;i++){
            const angle=i*2.4,u=(i*.147+time*.83)%1,radius=.7+u*6;
            dust[3*i]=Math.sin(angle)*radius;
            dust[3*i+1]=.04+Math.sin(u*pi)*(.21+.16*Math.cos(angle*7));
            dust[3*i+2]=Math.cos(angle)*radius;
          }
          winds.attributes.position.needsUpdate=true;
        }
        mount.position.set(-s.offset,-3.54-6*lift,-11.7-22*lift);
        mount.rotation.x=.14;
        const compression=s.phase==='landed'&&!quiet?.105*Math.sin(Math.min(pi,s.phaseTime*6)):0;
        gear.scale.y=.02+.98*g-compression;
        hull.rotation.set(.14+lift*.13,-.48*g,-.034*s.slide,'YXZ');
        hull.position.set(0,-3.54+(.625-.57*compression)*hull.scale.x+lift*1.3,-11.7);
      }else runway.color.setHex(0x90deff);
      laserLight.intensity=quiet?0:s.pulse?7*s.pulse.width:s.charge*5;
      impact.visible=!!s.pulse?.hit;
      if(impact.visible){
        impact.position.fromArray(s.pulse.pos).sub(d.fromArray(s.pos));
        const distance=impact.position.length();
        impact.position.setLength(Math.max(1,distance-s.pulse.radius*1.23));
        impact.scale.setScalar((quiet?1:1+.14*Math.sin(time*38))*s.pulse.width*(5+distance*.061));
      }
      beams.forEach((beam,i)=>{
        const {barrel,charge}=beam.userData;
        barrel.visible=muzzles[i].visible=(i===2)===(s.ship===4);
        charge.visible=s.charge>0;
        charge.scale.setScalar(1.9*s.charge);
        beam.visible=!!s.pulse&&!!(s.pulse.mask&(1<<i));
        if(!beam.visible)return;
        muzzles[i].getWorldPosition(a);
        b.fromArray(s.pulse.pos).sub(d.fromArray(s.pos));
        beam.position.lerpVectors(a,b,.5);
        d.subVectors(b,a);
        beam.scale.set(s.pulse.width,d.length(),s.pulse.width);beam.quaternion.setFromUnitVectors(axis,d.normalize());
      });
      sparks.forEach(({group,blast,shards,wave},i)=>{
        const fx=s.burst[i];group.visible=!!fx;
        if(!fx)return;
        group.position.fromArray(fx.pos).sub(a.fromArray(s.pos));
        const life=1-fx.age/1.12;
        blast.material.opacity=Math.min(1,life**4*1.8)*(quiet?.25:1);
        blast.scale.setScalar(fx.r*(6+fx.age*9));
        wave.visible=!quiet;
        wave.quaternion.copy(camera.quaternion);
        wave.scale.setScalar(fx.r*(.7+4*(1-life**3)));
        wave.material.opacity=life**5*.63;
        shards.visible=!quiet;
        for(let j=0;j<36;j++){
          const v=j*2.4,rad=(.3+fx.age*3)*fx.r,y=j/18-1,r=Math.sqrt(1-y*y);
          tmp.position.set(r*Math.cos(v)*rad,y*rad-1.8*fx.age**2,r*Math.sin(v)*rad);
          tmp.rotation.set(v,time*4,v+time);tmp.scale.setScalar(.118*fx.r*life);
          tmp.updateMatrix();shards.setMatrixAt(j,tmp.matrix);
        }
        shards.instanceMatrix.needsUpdate=true;
      });
    }
    return {draw};
  }
  return {create};
})();

if(typeof module!=='undefined'&&module.exports)module.exports=FlightEffects;
