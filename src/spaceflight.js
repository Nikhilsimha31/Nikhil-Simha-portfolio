// The launch scene and the simulator share geometry, projection and sky.
// The 2D renderer stays live while the local 3D engine loads, and on
// devices that cannot allocate a WebGL context.
const Spaceflight=(()=>{
  const {sin,cos,PI}=Math,tau=PI*2;
  function randomSource(seed){return ()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
  function surface(width,height){
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    return canvas;
  }
  function texture(T,canvas){
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  function glowMap(T){
    const image=surface(128,128),ctx=image.getContext('2d');
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [t,a] of [[0,1],[.06,.96],[.18,.54],[.4,.14],[.72,.03],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    return texture(T,image);
  }
  function gasMap(T,hue){
    const image=surface(512,256),c=image.getContext('2d'),rand=randomSource(94+hue);
    c.scale(.5,.5);
    c.fillStyle='hsl('+hue+',48%,48%)';c.fillRect(0,0,1024,512);
    for(let i=0;i<2800;i++){
      const y=rand()*512,f=sin(y*.081)+.62*sin(y*.33)+.39*sin(y*.015);
      c.beginPath();
      for(let x=0;x<=1024;x+=8){
        const u=x/1024*tau;
        c.lineTo(x,y+sin(u*4+y*.042)*3+sin(8*u+y*.085)*1.7+sin(23*u+y*.22)*.55+rand()*.66);
      }
      c.lineWidth=.3+rand()**3*5;
      c.strokeStyle='hsla('+(hue+f*9)+',58%,'+(51+f*14+rand()*22)+'%,.39)';
      c.stroke();
    }
    return texture(T,image);
  }
  function planet(T,radius,hue,ringed){
    const world=new T.Group();
    const body=new T.Mesh(new T.SphereGeometry(radius,64,40),new T.MeshStandardMaterial({
      map:gasMap(T,hue),roughness:.93,metalness:0,envMapIntensity:.08
    }));
    // The sun lights the atmosphere; the local blue ship fill must not
    // flatten the night hemisphere of a planet.
    body.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 daylight=normalize(mat3(viewMatrix)*vec3(-1.,.47,-.36));
        float sunward=dot(normal,daylight);
        float lit=smoothstep(-.38,.46,sunward);
        float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        outgoingLight=outgoingLight*(.027+lit*1.04)+vec3(.09,.3,.73)*edge*(.15+lit);
        #include <opaque_fragment>
      `);
    };
    world.add(body);
    const atmosphere=new T.Mesh(new T.SphereGeometry(radius*1.024,64,40),new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color().setHSL(hue/360,.9,.69)}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,
      vertexShader:'varying float edge;void main(){vec3 p=(modelViewMatrix*vec4(position,1.)).xyz;edge=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(p))),5.);gl_Position=projectionMatrix*vec4(p,1.);}',
      fragmentShader:'uniform vec3 tint;varying float edge;void main(){gl_FragColor=vec4(tint,edge*.88);}'
    }));
    world.add(atmosphere);
    if(ringed){
      const geom=new T.RingGeometry(radius*1.18,radius*2.04,180,1);
      const pos=geom.attributes.position,uv=geom.attributes.uv;
      for(let i=0;i<pos.count;i++)uv.setXY(i,Math.hypot(pos.getX(i),pos.getY(i))<radius*1.5?0:1,.5);
      const map=surface(768,4),c=map.getContext('2d'),rand=randomSource(14);
      for(let x=0;x<768;x++){
        c.fillStyle='rgba(197,211,255,'+((x>385&&x<423)?.015:rand()*(.5+.48*sin(x*.023))*sin(x/768*PI)**.3)+')';
        c.fillRect(x,0,1,4);
      }
      const ring=new T.Mesh(geom,new T.MeshBasicMaterial({map:texture(T,map),transparent:true,depthWrite:false,side:T.DoubleSide}));
      ring.rotation.x=PI/2;
      world.add(ring);
    }
    return world;
  }
  function ship(T,flare){
    const hull=new T.Group(),jets=[];
    const frames=Sector.fleet.map(()=>new T.Group());
    hull.add(...frames);
    const material=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
    const ceramic=material(0xdbe9ff,.42,.28),alloy=material(0x687998,.83,.39);
    const graphite=material(0x19253d,.76,.34),gold=material(0xf69750,.54,.27);
    const glass=material(0x164d67,.62,.12);
    const cyan=new T.MeshBasicMaterial({color:0x71eeff}),core=new T.MeshBasicMaterial({color:0xf3ffff});
    function add(geometry,mat,x=0,y=0,z=0,parent=hull){
      const mesh=new T.Mesh(geometry,mat);
      mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=!!mat.isMeshStandardMaterial;
      parent.add(mesh);return mesh;
    }
    // Hard-edged tapered panels with bevels along both leading edges.
    function panel(points,thickness,mat,parent=hull){
      const top=points.map(([x,y,z])=>[x,y+thickness,z]),faces=[];
      for(let i=1;i<points.length-1;i++)faces.push(...top[0],...top[i],...top[i+1],...points[0],...points[i+1],...points[i]);
      points.forEach((p,i)=>{
        const j=(i+1)%points.length;
        faces.push(...p,...points[j],...top[j],...p,...top[j],...top[i]);
      });
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(faces,3));geom.computeVertexNormals();
      return add(geom,mat,0,0,0,parent);
    }
    function box(parent,mat,w,h,d,x,y,z){return add(new T.BoxGeometry(w,h,d),mat,x,y,z,parent)}
    function pod(parent,mat,a,b,length,x,y,z,segments=12){
      const piece=add(new T.CylinderGeometry(a,b,length,segments),mat,x,y,z,parent);
      piece.rotation.x=PI/2;return piece;
    }
    const keel=pod(hull,graphite,.49,.04,4.55,0,.04,-.62,8);
    keel.scale.z=.86;
    pod(hull,alloy,.36,.41,.19,0,.036,1.704,8);
    pod(hull,graphite,.295,.295,.03,0,.036,1.81,8);
    for(let i=-2;i<=2;i++)box(hull,i===0?cyan:alloy,.41-Math.abs(i)*.06,.036,.04,0,.04+i*.072,1.84);
    const canopy=add(new T.SphereGeometry(1,24,12),glass,0,.34,-.53);
    canopy.scale.set(.35,.35,1.12);
    const spine=pod(hull,alloy,.28,.32,1.45,0,.27,.85,8);
    spine.scale.z=.84;
    box(hull,graphite,.45,.19,.87,0,.51,.93);
    for(let i=0;i<6;i++)box(hull,alloy,.41,.026,.063,0,.616,.59+i*.13);
    box(hull,cyan,.24,.044,.03,0,.46,1.55);
    for(const side of [-1,1]){
      const p=new T.Group();hull.add(p);p.scale.x=side;
      panel([[0,.05,-2.96],[.41,.09,-1.6],[.53,.23,.9],[.22,.41,1.68],[.18,.42,.35],[.15,.22,-1.65]],.07,ceramic,p);
      const wings=frames.map(group=>{
        const wing=new T.Group();wing.scale.x=side;group.add(wing);return wing;
      });
      const plate=(pts,t,m)=>panel(pts,t,m,wings[0]);
      plate([[.31,.04,-1.7],[2.64,-.19,1.48],[2.53,-.16,1.86],[.28,.02,1.37]],.14,graphite);
      plate([[.43,.17,-1.39],[2.6,-.046,1.51],[1.89,.05,1.37],[.55,.23,.32]],.063,ceramic);
      plate([[1.09,.13,.16],[1.88,.046,1.41],[1.16,.1,1.57]],.066,alloy);
      plate([[1.37,.14,.57],[1.78,.095,1.19],[1.34,.127,1.04]],.046,ceramic);
      plate([[1.93,.034,1.41],[2.57,-.024,1.56],[2.53,-.005,1.74],[2.07,.025,1.64]],.04,ceramic);
      plate([[2.08,.036,.93],[2.27,.015,1.16],[2.09,.053,1.41],[1.95,.063,1.37]],.04,gold);
      // Canted twin stabilizers, intake armour and turbine rings.
      plate([[.79,.33,.025],[1.28,1.08,1.37],[1.21,1.01,1.75],[.85,.32,1.42]],.066,ceramic);
      plate([[1.21,.958,1.11],[1.29,1.09,1.38],[1.22,1.02,1.75],[1.16,.911,1.71]],.068,graphite);
      box(wings[0],cyan,.07,.05,.2,1.26,1.116,1.48);
      pod(p,graphite,.385,.17,2.94,.79,.073,.04);
      pod(p,ceramic,.396,.26,1.78,.79,.078,-.2);
      pod(p,alloy,.375,.4,.69,.79,.075,1.047);
      pod(p,graphite,.38,.4,.22,.79,.075,1.45);
      pod(p,gold,.384,.384,.055,.79,.075,1.405);
      pod(p,alloy,.31,.36,.17,.79,.075,1.63);
      pod(p,graphite,.278,.278,.08,.79,.075,1.73);
      pod(p,cyan,.235,.235,.025,.79,.075,1.782,24);
      pod(p,core,.177,.177,.025,.79,.075,1.799,24);
      box(wings[0],cyan,.48,.04,.045,1.75,.006,1.61);
      box(wings[0],side===1?cyan:new T.MeshBasicMaterial({color:0xff5e48}),.1,.07,.18,2.53,.035,1.7);
      // Kestrel's swept foil and forward canard.
      const [,racer,heavy,scout,delta]=wings;
      panel([[.3,.05,-3.77],[.45,.12,-.24],[0,.13,-1.98]],.075,ceramic,racer);
      panel([[.24,.12,-1.44],[1.42,.26,-2.04],[.85,.16,-.75]],.09,alloy,racer);
      panel([[.42,.08,-1.35],[2.27,-.27,2.38],[.5,.05,1.07]],.14,ceramic,racer);
      panel([[1.5,-.01,.51],[2.32,-.1,2.44],[1.91,.01,2.04]],.046,cyan,racer);
      panel([[.72,.32,.27],[.99,1.11,2.15],[.81,.32,1.33]],.08,graphite,racer);
      // Bastion's layered armour and outboard nacelles.
      panel([[.32,-.13,-1.81],[2.01,-.17,-1.26],[2.69,-.14,-.21],[2.7,-.14,1.5],[.37,-.12,1.45]],.29,graphite,heavy);
      panel([[.44,.19,-1.7],[2.05,.18,-1.22],[2.47,.21,-.36],[2.13,.2,1.34],[.51,.19,1.15]],.11,ceramic,heavy);
      pod(heavy,alloy,.34,.26,2.12,2.41,.16,.52,8);
      pod(heavy,cyan,.23,.23,.09,2.41,.16,1.59,8);
      box(heavy,gold,.24,.04,2.13,1.83,.325,.06);
      for(let i=0;i<5;i++)box(heavy,graphite,.36,.09,.1,1.41,.32,.31+i*.19);
      panel([[1.01,.28,-.17],[1.13,.88,.79],[1.13,.88,1.37],[1.01,.27,1.35]],.08,ceramic,heavy);
      // Vesper's forward-swept tips and twin rudders.
      panel([[.55,.04,.16],[2.94,.45,-1.87],[2.49,.31,.52],[.57,.04,1.48]],.135,ceramic,scout);
      panel([[1.4,.32,-.33],[2.94,.6,-1.9],[2.42,.52,-.83]],.05,cyan,scout);
      panel([[1.2,.24,.77],[2.45,.46,.045],[2.51,.46,.54],[1.2,.24,1.19]],.059,graphite,scout);
      panel([[.89,.3,.17],[1.69,.93,1.7],[.96,.3,1.31]],.08,alloy,scout);
      // Eclipse's notched, low-profile flying wing.
      panel([[0,.08,-2.9],[3.3,-.14,1.84],[.34,.08,1.03]],.128,ceramic,delta);
      panel([[.66,.09,-.91],[2.04,.04,1.24],[1.32,.12,2.02],[.43,.09,1.13]],.105,graphite,delta);
      panel([[1.53,.1,.81],[3.28,-.01,1.84],[1.89,.09,1.42]],.049,alloy,delta);
      panel([[1.32,.235,1.87],[2.02,.16,1.18],[1.32,.235,2.04]],.031,cyan,delta);
      const jet=new T.Group();jet.position.set(.79,.075,1.81);p.add(jet);
      for(const [r,color,length] of [[.225,0x2f8aff,1.8],[.16,0x58f6ff,1.24],[.095,0xffffff,.89]]){
        const plume=pod(jet,new T.MeshBasicMaterial({color,transparent:true,opacity:.57,blending:T.AdditiveBlending,depthWrite:false}),.001,r,length,0,0,length/2,16);
        plume.renderOrder=2;
      }
      const light=new T.Sprite(new T.SpriteMaterial({map:flare,color:0x31dbff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
      light.scale.set(1.88,1.88,1);light.position.z=.14;jet.add(light);
      // Advect bright compression cells down the plume as boost spools up.
      const cells=new T.Group();jet.userData.cells=cells;jet.add(cells);
      const plasma=new T.MeshBasicMaterial({color:0xffdd88,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
      for(let k=0;k<4;k++){
        const cell=add(new T.OctahedronGeometry(.12),plasma,0,0,0,cells);
        cell.rotation.z=PI/4;
      }
      jets.push(jet);
    }
    let active;
    function select(i){
      if(active===i)return;
      active=i;
      const spec=Sector.fleet[i];
      frames.forEach((f,j)=>f.visible=i===j);
      ceramic.color.setHex(spec.paint);cyan.color.setHex(spec.trim);
      gold.color.setHex(i?spec.trim:0xf69750);
    }
    select(0);
    return {hull,jets,select};
  }
  function render3D(T,host,preview,onLoss,request){
    const canvas=surface(2,2);
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setClearColor(0x04081a);
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.2,440000);
    scene.add(camera);
    const rand=randomSource(931),flare=glowMap(T);
    const sky=new T.Mesh(new T.SphereGeometry(5400,64,40,PI/2),new T.MeshBasicMaterial({side:T.BackSide,color:0x081028}));
    new T.TextureLoader().load('public/orion.webp',img=>{
      if(host.clientWidth<740){
        const smaller=surface(2048,1024);
        smaller.getContext('2d').drawImage(img.image,0,0,2048,1024);
        img.image=smaller;
      }
      // Low-resolution reflection environment for the ship's alloys.
      const env=surface(512,256),ctx=env.getContext('2d');
      ctx.drawImage(img.image,0,0,512,256);
      ctx.fillStyle='#f4debe';ctx.fillRect(286,60,48,14);
      ctx.fillStyle='#83c4ff';ctx.fillRect(110,73,82,18);
      scene.environment=texture(T,env);
      scene.environment.mapping=T.EquirectangularReflectionMapping;
      img.colorSpace=T.SRGBColorSpace;sky.material.color.set(0xffffff);sky.material.map=img;sky.material.needsUpdate=true;request();
    });
    // A far shell keeps the sky behind the expanded solar system.
    const heavens=new T.Group();
    heavens.scale.setScalar(64);scene.add(heavens);
    heavens.add(sky);
    const stars=[],colors=[];
    for(let i=0;i<11000;i++){
      const a=rand()*tau,y=rand()*2-1,r=Math.sqrt(1-y*y),l=rand()**4*.86+.12;
      stars.push(sin(a)*r*4600,y*4600,cos(a)*r*4600);
      colors.push(l*(.57+rand()*.43),l*(.68+rand()*.32),l);
    }
    const starGeometry=new T.BufferGeometry();
    starGeometry.setAttribute('position',new T.Float32BufferAttribute(stars,3));
    starGeometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    heavens.add(new T.Points(starGeometry,new T.PointsMaterial({size:1.6,vertexColors:true,transparent:true,opacity:.87,sizeAttenuation:false})));
    function sprite(color,x,y,z,w,h,opacity){
      const obj=new T.Sprite(new T.SpriteMaterial({map:flare,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));
      obj.position.set(x,y,z);obj.scale.set(w,h,1);heavens.add(obj);
      return obj;
    }
    const sun=new T.Group();
    heavens.add(sun);
    for(const [col,w,h,opacity] of [[0xff7133,3300,3100,.46],[0xff8c4d,1390,970,.79],[0xffd8a1,600,580,1],[0xffffff,274,274,1],[0xfffff5,100,100,1],[0xff994b,8900,22,.85],[0xffb45a,3300,65,.58]]){
      sun.add(sprite(col,0,0,0,w,h,opacity));
    }
    for(let i=0;i<90;i++){
      const a=rand()*tau,t=rand()-.5,x=sin(a)*3900,y=t*3150,z=cos(a)*3900;
      const r=rand()*74+36;
      sprite(i%5?0x8facff:0xff836c,x,y,z,r,r,.84);
      if(i%3===0){sprite(0xb4daff,x,y,z,r*1.8,8,.65);sprite(0xb4daff,x,y,z,8,r*1.8,.65)}
    }
    // Thousands of small stars share one draw call per cloud. The stars
    // and the softer shells separate in depth when flown through.
    const clusters=preview?[]:Sector.clouds.map((cloud,index)=>{
      const group=new T.Group(),geometry=new T.BufferGeometry();
      const points=[],tints=[],tone=new T.Color();
      const random=randomSource(983+index*53);
      for(let j=0;j<3000;j++){
        const r=random()**.65,arm=j%3*2*PI/3;
        const angle=arm+r*(4.9+index*.62)+(random()-.5)*(.6+r);
        const thickness=(random()-.5)*(.1+.34*r);
        points.push(cos(angle)*r,thickness+.07*sin(angle*2),sin(angle)*r);
        tone.setHSL((cloud.hue+random()*36)/360,.86,.58+.39*random());
        const luminance=(1.1-.86*r)*(.24+.76*random());
        tints.push(tone.r*luminance,tone.g*luminance,tone.b*luminance);
      }
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
      const stars=new T.Points(geometry,new T.PointsMaterial({vertexColors:true,transparent:true,
        opacity:.76,blending:T.AdditiveBlending,depthWrite:false,size:1.5,sizeAttenuation:false}));
      group.add(stars);
      for(let i=0;i<15;i++){
        const r=i/15,a=i*2*PI/3+r*(4.9+index*.62);
        const mist=new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,depthWrite:false,
          blending:T.AdditiveBlending,opacity:.38-.21*r,color:new T.Color().setHSL((cloud.hue+i*2)/360,.84,.6)}));
        mist.position.set(r*cos(a),.07*sin(2*a),r*sin(a));
        mist.scale.setScalar(1.05-.38*r);group.add(mist);
      }
      group.scale.setScalar(cloud.radius);
      group.rotation.set(.61+index*.19,0,-.45+index*.42,'ZXY');
      scene.add(group);
      return {group,cloud,stars};
    });
    const worlds=[];
    if(preview){
      const giant=planet(T,350,218,true);
      giant.rotation.set(.18,.09,.38);scene.add(giant);worlds.push(giant);
    }else{
      for(const info of Sector.planets){
        const world=planet(T,info.radius,info.hue,info.ring);
        world.rotation.set(.18,.09,.38);worlds.push(world);scene.add(world);
        // Small orbital bodies add a second parallax scale between
        // the nearby debris field and the planet's surface.
        const moon=new T.Mesh(new T.IcosahedronGeometry(info.radius*.14,4),
          new T.MeshStandardMaterial({color:0x9895ac,roughness:1,flatShading:true}));
        const crust=moon.geometry.attributes.position;
        for(let i=0;i<crust.count;i++){
          const x=crust.getX(i),y=crust.getY(i),z=crust.getZ(i);
          const height=1+.048*sin(x*.16+z*.31)*cos(y*.57);
          crust.setXYZ(i,x*height,y*height,z*height);
        }
        moon.geometry.computeVertexNormals();
        world.add(moon);
        world.userData.moon=moon;
      }
    }
    const centers=worlds.map(obj=>obj.position.clone());
    const {hull,jets,select}=ship(T,flare);
    camera.add(hull);
    const effects=preview?null:FlightEffects.create(T,scene,camera,hull,flare);
    // Warm key, cool sky and a blue rim. Keep the shadow frustum local
    // to the hull for high detail, even after thousands of km of flight.
    scene.add(new T.HemisphereLight(0xd9ecff,0x6053ab,1.16));
    const key=new T.DirectionalLight(0xffe6c9,3.5);
    key.castShadow=true;
    key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:52});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias=.009;key.shadow.bias=-.00015;
    scene.add(key,key.target);
    const rim=new T.DirectionalLight(0x74b3ff,2.35);
    rim.position.set(6,3,4);camera.add(rim);
    const fill=new T.DirectionalLight(0x957aff,1.4);
    fill.position.set(1,-4,8);scene.add(fill);
    const rockGeom=new T.IcosahedronGeometry(1,4);
    const vertices=rockGeom.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
      const n=1+.046*sin(79*x+29*y)*cos(33*z)+.14*sin(5*x+2*z)*cos(6*y)+.13*sin(x*3+y*9+z*12)+.08*cos(y*19-x*8);
      vertices.setXYZ(i,x*n,y*n,z*n);
    }
    rockGeom.computeVertexNormals();
    const minerals=new Float32Array(vertices.count*3);
    const mineral=new T.Color();
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
      const v=Math.max(.35,1+2*(Math.hypot(x,y,z)-1)+.23*cos(26*x-10*y+5*z));
      mineral.setRGB(v*1.11,v,v*(.95+.17*sin(7*y+9*z))).toArray(minerals,3*i);
    }
    rockGeom.setAttribute('color',new T.BufferAttribute(minerals,3));
    const rockCount=preview?165:Sector.maxRocks;
    const rocks=new T.InstancedMesh(rockGeom,new T.MeshStandardMaterial({color:0x635974,vertexColors:true,roughness:.87,flatShading:true}),rockCount);
    const dummy=new T.Object3D();
    rocks.frustumCulled=false;scene.add(rocks);
    const belt=Array.from({length:rockCount},(_,i)=>{
      const x=rand()*2000-1000,z=rand()*2000-1000;
      const y=i%3?(rand()-.5)*175+x*.13-53:rand()*2000-1000;
      return [x,y,z,1+rand()**4*21,rand()*3];
    });
    // Repeating camera-relative volumes keep all coordinates small.
    const wrap=(value,size)=>value-Math.floor(value/size+.5)*size;
    const streaks=new T.BufferGeometry(),streakPos=new Float32Array(360*6);
    const dust=Array.from({length:360},()=>[rand()*240,rand()*240,rand()*240]);
    streaks.setAttribute('position',new T.BufferAttribute(streakPos,3));
    const lines=new T.LineSegments(streaks,new T.LineBasicMaterial({color:0x8aceff,transparent:true,opacity:.58}));
    lines.frustumCulled=false;scene.add(lines);
    // Two arcs of light indicate the fork without confining the ship.
    // Each is a single draw call, with the current route pulsing brighter.
    const paths=preview?[]:[-1,1].map(side=>{
      const geom=new T.BufferGeometry(),points=new Float32Array(290*3);
      geom.setAttribute('position',new T.BufferAttribute(points,3));
      const cloud=new T.Points(geom,new T.PointsMaterial({size:2,transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,color:side<0?0xd8a4ff:0x86e8ff,sizeAttenuation:false}));
      cloud.frustumCulled=false;camera.add(cloud);
      const offsets=Array.from({length:290},()=>[rand(),rand()-.5,rand()-.5]);
      return {cloud,points,offsets,side};
    });
    let w,h,ratio,quality=1,slow=0;
    function resize(){
      w=host.clientWidth||1;h=host.clientHeight||1;
      ratio=Math.min(devicePixelRatio||1,2,Math.sqrt((preview?1800000:4200000)/(w*h)))*quality;
      if(host.dataset.quality==='ultra')ratio=Math.min(3840/Math.max(w,h),2160/Math.min(w,h),renderer.capabilities.maxTextureSize/Math.max(w,h));
      renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      camera.aspect=w/h;
      const wide=preview&&w>719;
      const focus=wide?.75:.5;
      camera.setViewOffset(w,h,(.5-focus)*w,preview&&!wide?-.23*h:0,w,h);
      camera.updateProjectionMatrix();
      const horizontal=w/h*.6;
      centers[0].set(1950*horizontal*(wide?.22:.74),wide?390:480,-1950);

      sun.position.set(-1900*horizontal*(wide?.35:.68),-22,-1900);
    }
    const heat=new T.Color(),cold=[0x2f8aff,0x58f6ff,0xffffff,0x31dbff].map(n=>new T.Color(n));
    const hot=[0xff3106,0xff9d16,0xfff9bb,0xff7929].map(n=>new T.Color(n));
    const sunlight=new T.Vector3(-14,12,-11),front=new T.Vector3();
    function draw(s,time,quiet){
      const wRatio=w/h,wide=preview&&w>719;
      select(s.ship||0);
      const drive=s.drive||0,fov=62+(quiet?0:13*drive);
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
      const surfaceView=['descent','landed','launch'].includes(s.phase);
      if(surfaceView||s.display)camera.quaternion.identity();
      else{
        if(s.orientation)camera.quaternion.fromArray(s.orientation);
        else camera.rotation.set(s.pitch,-s.yaw,s.roll,'YXZ');
        if(!quiet)camera.rotateZ(s.bank*.14);
      }
      camera.updateMatrixWorld();
      camera.getWorldDirection(front);
      const velocity=Math.min(1,Math.abs(s.speed)/178);
      for(const {cloud,points,offsets,side} of paths){
        cloud.visible=s.phase==='flight';
        const chosen=(side<0?'projects':'about')===s.route;
        cloud.material.opacity=(s.route?(chosen?.72:.16):.52)*(1-Math.abs(s.bank));
        for(let i=0;i<offsets.length;i++){
          const [seed,lift,offset]=offsets[i],u=(seed+time*.18)%1;
          const d=24+u*112;
          const width=.006+.048*(1-u)**2;
          points[3*i]=(side*(.05+.42*u*u)+offset*width)*d*wRatio;
          points[3*i+1]=(-.18+.08*u+.083*sin(u*3.6)+lift*width)*d;
          points[3*i+2]=-d;
        }
        cloud.geometry.attributes.position.needsUpdate=true;
      }
      const size=Math.min(1,wRatio*1.34)*(preview?.94*s.approach:1);
      hull.scale.setScalar(size);
      hull.position.set(s.bank*-.87,preview?(wide?-2.44:-1.28)*s.approach:-2.78,-11.7-velocity*.69-drive*1.25);
      hull.rotation.set(.285+s.tilt,-s.bank*.32,s.bank+(quiet?0:.018*sin(time*1.2)),'YXZ');
      if(s.flip&&!quiet){
        // Roll around the fuselage, leaving the horizon and aim assist stable.
        hull.rotation.z+=s.flip.angle;
        hull.position.x+=s.flip.side*.51*s.flip.lift*size;
        hull.position.y+=1.22*s.flip.lift;
        hull.position.z-=.78*s.flip.lift;
      }
      if(s.display){
        const narrow=wRatio<=1||w<=720&&wRatio<=1.15;
        hull.position.set(narrow?0:2*wRatio,narrow?-.37:.9,-10);
        hull.scale.setScalar(narrow?Math.min(.78,wRatio*1.31):Math.min(1.14,wRatio*.89));
        hull.rotation.set(.64,.57+time*.34,.06*sin(time*.7),'XYZ');
      }
      effects?.draw(s,time,quiet);
      hull.getWorldPosition(key.target.position);
      key.position.copy(key.target.position).add(sunlight);
      jets.forEach((jet,i)=>{
        jet.visible=s.speed>0&&!surfaceView;
        const shimmer=quiet?1:1+.068*sin(time*36+i);
        jet.scale.set(1+drive*.56,1+drive*.56,(.78+velocity*.75+drive*1.75)*shimmer);
        for(let j=0;j<4;j++)jet.children[j].material.color.copy(cold[j]).lerp(hot[j],Math.min(1,drive*1.45));
        const cells=jet.userData.cells;
        cells.visible=drive>.1;
        if(cells.visible)cells.children.forEach((cell,j)=>{
          const u=(j+(quiet?0:time*4)%1)/4;
          cell.position.z=.15+1.65*u;
          cell.scale.set(1-u,1-u,1.75-u);
          cell.material.opacity=drive*.85;
        });
      });
      for(const {group,cloud,stars} of clusters){
        group.position.set(cloud.center[0]-s.pos[0],cloud.center[1]-s.pos[1],cloud.center[2]-s.pos[2]);
        const distance=group.position.length();
        group.visible=!surfaceView&&!s.display&&distance<185000;
        if(!group.visible)continue;
        group.rotation.y=time*.019;
        // Reduce point density on distant clouds, preserving bright cores.
        stars.material.opacity=.76*Math.min(1,32000/Math.max(distance,1));
        stars.material.size=1.3+Math.min(1.6,cloud.radius/Math.max(1,distance));
      }
      worlds.forEach((p,i)=>{
        if(!preview){
          const body=s.worlds[i],dist=body.range+body.radius;
          const angle=1.94+i*2.13+time*(.044+i*.007);
          const orbit=body.radius*2.53;
          p.userData.moon.position.set(orbit*cos(angle),orbit*.29*sin(angle),orbit*.95*sin(angle));
          p.position.fromArray(body.relative);
          p.visible=!s.display&&(!surfaceView||s.destination!==i);
          // Preserve angular size beyond the far plane on very long trips.
          const scale=Math.min(1,175000/Math.max(dist,1));
          p.position.multiplyScalar(scale);p.scale.setScalar(scale);
          p.children[0].rotation.y=time*.025*(i%2?1:-1);
          return;
        }
        const home=centers[i],location=p.position;
        for(let axis=0;axis<3;axis++)location.setComponent(axis,wrap(home.getComponent(axis)-s.pos[axis]*.6,6800));
        const dist=location.length();
        const radius=p.children[0].geometry.parameters.radius;
        // Ramp in at sector boundaries. Near a flyby the orbital layer
        // stays just outside the cockpit so the pilot is never trapped.
        const limit=i===0?Math.min(1.35,wRatio*.85+.15):1;
        p.visible=dist<3400;
        if(p.visible)p.scale.setScalar(Math.min(limit,dist/(radius*1.7))*Math.min(1,(3400-dist)/620));
        p.children[0].rotation.y=time*.019*(i%2?1:-1);
      });
      let visible=0;
      if(!preview&&s.phase==='flight'){
        for(const b of s.rocks){
          if(b.dead)continue;
          const distance=Math.hypot(b.dx,b.dy,b.dz);
          const k=b.r*Math.min(1,(980-distance)/200);
          if(k<=0)continue;
          dummy.position.set(b.dx,b.dy,b.dz);dummy.rotation.set(b.spin+time*.04,b.spin*3,time*.05);
          const heatLevel=1-b.hp/b.maxHP;
          rocks.setColorAt(visible,heat.setRGB(1+heatLevel*12,1-heatLevel*.74,1-heatLevel*.92));
          dummy.scale.set(k,k*.91,k);dummy.updateMatrix();rocks.setMatrixAt(visible++,dummy.matrix);
        }
      }
      if(preview)for(let i=0;i<rockCount;i++){
        const b=belt[i];
        const x=wrap(b[0]-s.pos[0],2000),y=wrap(b[1]-s.pos[1],2000),z=wrap(b[2]-s.pos[2],2000);
        const d=Math.hypot(x,y,z);
        // Fade the field at the volume edge and keep the cockpit clear.
        const k=b[3]*Math.min(1,(d-48)/135,(980-d)/235);
        if(k<=0)continue;
        dummy.position.set(x,y,z);dummy.rotation.set(i+time*.014,b[4]+time*.035,i*.47);
        dummy.scale.set(k,k*.82,k*1.16);dummy.updateMatrix();
        rocks.setMatrixAt(visible++,dummy.matrix);
      }
      if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true;
      rocks.count=visible;rocks.instanceMatrix.needsUpdate=true;
      // The drift of debris shows actual velocity during banks and braking.
      if(!preview&&s.phase==='flight'&&Math.abs(s.speed)>.1){
        front.fromArray(s.velocity).normalize();
      }
      const length=(quiet?.035:.38+velocity*velocity*13+drive*50);
      for(let i=0;i<dust.length;i++){
        for(let j=0;j<3;j++){
          const v=wrap(dust[i][j]-s.pos[j],240);
          streakPos[i*6+j]=v;
          streakPos[i*6+j+3]=v+front.getComponent(j)*length;
        }
      }
      streaks.attributes.position.needsUpdate=true;
      lines.material.opacity=quiet||surfaceView||s.display?0:.24+velocity*.5;
      renderer.render(scene,camera);
    }
    resize();
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLoss()});
    return {canvas,resize,draw,adapt(dt){
      if(dt>.042)slow++;else slow=Math.max(0,slow-1);
      if(slow>28&&quality>.57&&host.dataset.quality!=='ultra'){quality*=.78;slow=0;resize()}
    }};
  }
  function lightweight(host,preview){
    const canvas=surface(1,1),c=canvas.getContext('2d');
    const rand=randomSource(7),stars=Array.from({length:520},()=>[rand()*340,rand()*340,rand()*340]);
    let w,h;
    function resize(){
      w=host.clientWidth||1;h=host.clientHeight||1;
      canvas.width=w;canvas.height=h;
    }
    function draw(s,t,quiet){
      const axes=RideModel.basis(s,quiet?0:s.bank*.14);
      // The forward vector stays continuous across both poles.
      host.style.backgroundPosition=(50+axes.front[0]*18)+'% '+(50-axes.front[1]*30)+'%';
      if(!c)return;
      const wide=preview&&w>719;
      c.clearRect(0,0,w,h);
      c.save();c.translate(w*(wide?.75:.5),h*(preview&&!wide?.72:.5));

      c.fillStyle='#cbecff';
      for(const star of stars){
        const pt=star.map((n,i)=>n-340*Math.round((n-s.pos[i])/340));
        const point=RideModel.project(pt,s,axes,.83*h);
        if(!point)continue;
        const q=Math.min(2.5,65/point.z);
        c.fillRect(point.x,point.y,q,q);
      }
      const onPad=['landed','descent','launch'].includes(s.phase);
      const maneuver=!quiet&&s.flip;
      const roll=-s.bank-(maneuver?maneuver.angle:0);
      const lift=maneuver?maneuver.lift:0;
      const dx=maneuver?maneuver.side*lift*Math.min(w,h)*.05:0,dy=-h*.105*lift;
      const project=pos=>RideModel.project(pos,{pos:[0,0,0]},axes,.832*h);
      if(!onPad&&!s.display&&!preview)for(const cloud of Sector.clouds){
        const point=RideModel.project(cloud.center,s,axes,.832*h);
        if(!point)continue;
        const r=Math.min(h*1.5,cloud.radius*.832*h/point.z);
        const glow=c.createRadialGradient(point.x,point.y,0,point.x,point.y,r);
        glow.addColorStop(0,'hsla('+cloud.hue+',96%,73%,.48)');
        glow.addColorStop(.36,'hsla('+cloud.hue+',95%,59%,.17)');glow.addColorStop(1,'transparent');
        c.fillStyle=glow;c.fillRect(point.x-r,point.y-r,2*r,2*r);
      }
      if(!onPad&&!s.display)for(const body of (preview?[{relative:[.2,.32,-1],radius:.19,hue:218,ring:true}]:s.worlds)){
        const p=project(body.relative);
        if(!p)continue;
        const r=Math.min(2*h,.832*h*body.radius/p.z);
        c.save();c.translate(p.x,p.y);c.rotate(-.33);
        const grad=c.createRadialGradient(-r*.75,-r*.65,0,0,0,1.1*r);
        grad.addColorStop(0,'#dbedff');grad.addColorStop(.28,'hsl('+body.hue+',60%,60%)');grad.addColorStop(.9,'#060a20');
        c.fillStyle=grad;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
        c.strokeStyle='#d4e6ff55';
        if(body.ring)for(let j=0;j<16;j++){
          c.beginPath();c.ellipse(0,0,r*(1.5+j*.035),r*(.23+j*.006),0,0,PI);c.stroke();
        }
        c.restore();
      }
      if(!preview&&s.phase==='flight'){
        for(const rock of s.rocks){
          if(rock.dead)continue;
          const p=project([rock.dx,rock.dy,rock.dz]);
          if(!p||p.z>980||p.z<1||Math.abs(p.x)>w*.9||Math.abs(p.y)>h*.9)continue;
          const r=.83*h*rock.r/p.z;
          c.fillStyle=rock.hp<rock.maxHP?'rgb('+Math.round(110+145*(1-rock.hp/rock.maxHP))+',49,42)':'#47405e';c.strokeStyle='#a19dc2';c.beginPath();
          for(let j=0;j<9;j++){
            const a=t*.16+rock.spin+j*tau/9,d=r*(1+.14*sin(j*5));
            c.lineTo(p.x+d*cos(a),p.y+d*sin(a));
          }
          c.closePath();c.fill();c.stroke();
        }
        if(s.pulse){
          const p=RideModel.project(s.pulse.pos,s,axes,.832*h);
          if(p){
            c.strokeStyle='#ff203b';c.shadowColor='#ff0821';c.shadowBlur=9;c.lineWidth=2*s.pulse.width;
            if(s.pulse.hit){
              c.fillStyle='#ffb484';c.beginPath();c.arc(p.x,p.y,4*s.pulse.width,0,tau);c.fill();
            }
            for(const sign of [-1,1,0]){
              if(!(s.pulse.mask&(sign===0?4:sign<0?1:2)))continue;
              const x=sign*Math.min(w,h)*.126,y=sign?-h*.01:-h*.073;
              c.beginPath();c.moveTo(dx+x*cos(roll)-y*sin(roll),h*.218+dy+x*sin(roll)+y*cos(roll));
              c.lineTo(p.x,p.y);c.stroke();
            }
          }
        }
        c.shadowBlur=0;
        for(const blast of s.burst){
          const p=RideModel.project(blast.pos,s,axes,.832*h);
          if(!p)continue;
          c.fillStyle='#ffc480';c.globalAlpha=1-blast.age/1.12;
          for(let k=0;k<22;k++){
            const d=(.2+blast.age*3)*h*blast.r/p.z;
            c.fillRect(p.x+cos(k*2.4)*d,p.y+sin(k*2.4)*d,4,4);
          }
          c.globalAlpha=1;
        }
      }
      if(!quiet&&s.phase==='approach'){
        c.strokeStyle='hsl('+s.worlds[s.destination].hue+',90%,77%)';
        for(let i=0;i<4;i++){
          const remaining=2.2+.88*i-s.phaseTime;
          if(remaining<=.075||remaining>=1.9)continue;
          const r=h*.18/remaining;
          c.lineWidth=Math.max(1,r*.012);c.globalAlpha=Math.min(.8,1.9-remaining);
          for(let j=0;j<4;j++){
            const start=t*.33+i+j*PI/2;
            c.beginPath();c.arc(0,0,r,start,start+PI*.38);c.stroke();
          }
        }
        c.globalAlpha=1;
      }
      if(onPad){
        const hue=s.worlds[s.destination].hue,y=(1-s.ground)*h*.32;
        const light=c.createLinearGradient(0,-h*.39,0,h*.14);
        light.addColorStop(0,'transparent');
        light.addColorStop(1,'hsla('+hue+',90%,63%,.5)');
        c.fillStyle=light;c.fillRect(-w/2,-h*.39,w,h*.53);
        c.fillStyle='hsl('+hue+',30%,18%)';
        c.beginPath();c.moveTo(-w/2,h/2);
        for(let x=-w/2;x<=w/2+12;x+=12)c.lineTo(x,y+(.08+.04*sin(x*.03)+.016*cos(x))*h);
        c.lineTo(w/2,h/2);c.fill();
        c.fillStyle='#19213a';c.strokeStyle='hsl('+hue+',94%,78%)';c.lineWidth=3;
        const x=-(s.offset||0)*Math.min(w*.06,h*.05),padY=h*.29-y*.23,r=Math.min(w*.45,h*.36)*(.5+.5*s.ground);
        c.beginPath();c.ellipse(x,padY,r,h*.09,0,0,tau);c.fill();c.stroke();
        c.lineWidth=2;
        for(let i=0;i<4;i++){
          const a=i*PI/2+t*.7;
          c.beginPath();c.ellipse(x,padY,r*.8,h*.071,0,a,a+1.15);c.stroke();
        }
      }
      c.restore();
      c.save();
      if(s.display){
        c.translate(w*(w<=h||w<=720&&w/h<=1.15?.5:.65),h*(w<=h||w<=720&&w/h<=1.15?.53:.42));
        c.rotate(.25+.15*sin(t));c.scale(1.55,1.55);
      }else c.translate(w*(wide?.75:.5),h*(preview&&!wide?.83:.718));
      c.translate(dx,dy);c.rotate(roll);const size=Math.min(w*.0021,h*.0016);
      c.scale(size,size);
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);
        for(const [color,coords] of [['#849ec8',[0,-62,104,34,20,29,0,41]],['#d8e5ff',[0,-62,38,24,9,30]],['#233758',[0,-41,14,-5,0,12]],['#42547a',[16,23,36,-13,41,28,22,35]],['#71f5ff',[21,29,39,29,28,49+Math.min(145,Math.max(s.speed,0))*.29+(s.drive||0)*55+3*sin(t*22)]]]){
          if((s.phase==='landed'||s.display)&&color==='#71f5ff')continue;
          if(color==='#849ec8'&&s.ship){
            const foils=[null,[0,-82,54,-38,35,-5,83,58,0,28],[0,-61,89,-24,102,36,0,34],[0,0,101,-63,84,24,0,43],[0,-75,117,48,70,31,48,52,0,26]];
            coords.splice(0,coords.length,...foils[s.ship]);
          }
          c.fillStyle=color==='#849ec8'&&s.spec?'#'+s.spec.paint.toString(16).padStart(6,'0'):
            color==='#71f5ff'&&s.drive>.5?'#ff9730':color;c.beginPath();
          for(let k=0;k<coords.length;k+=2)c.lineTo(coords[k],coords[k+1]);
          c.fill();
        }
        c.restore();
      }
      c.restore();
    }
    resize();
    return {canvas,draw,resize};
  }
  function create(host,preview=false,request=()=>{}){
    let view=lightweight(host,preview),upgrade=null;
    host.dataset.graphics='2d';
    host.replaceChildren(view.canvas);
    function fallback(){
      upgrade=null;host.dataset.graphics='2d';
      view=lightweight(host,preview);
      host.replaceChildren(view.canvas);
    }
    function load(){
      try{upgrade=render3D(window.THREE,host,preview,fallback,request);request()}catch{fallback()}
    }
    if(window.THREE)load();
    else if(!navigator.connection?.saveData){
      const script=document.createElement('script');
      script.src='src/vendor/three.min.js';
      script.onload=load;
      document.head.appendChild(script);
    }
    return {
      draw(s,t,quiet,dt){
        if(upgrade){
          try{
            upgrade.draw(s,t,quiet);view=upgrade;upgrade=null;
            host.dataset.graphics='3d';host.replaceChildren(view.canvas);host.style.backgroundPosition='';
          }catch{fallback()}
        }else{
          try{view.adapt?.(dt);view.draw(s,t,quiet)}
          catch(e){if(!view.adapt)throw e;fallback()}
        }
      },
      resize(){view.resize();upgrade?.resize()}
    };
  }
  return {create};
})();
