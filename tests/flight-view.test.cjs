const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const Three=require('../src/vendor/three.min.js');
const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

// Exercise actual scene construction and transforms without needing a GPU.
// Only texture I/O, rasterization and the page controls are stubbed.
for(const [width,height,graphics,reduced=false] of [[320,568,'2d'],[844,390,'3d'],[1440,900,'3d'],[390,844,'3d',true]]){
  test('Hangar, rolls, weapons, automatic landing and manual launch at '+width+' × '+height+' ('+graphics+', reduced motion '+reduced+')',()=>{
    const noop=()=>{},elements={},events={},html=source('ride.html');
    let next,time=0,rendered=0,saved,peakRoll=0;
    const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
    function element(){
      const handlers={};
      return {handlers,setPointerCapture:noop,style:{setProperty:noop},dataset:{},children:[],clientWidth:width,clientHeight:height,
        firstElementChild:{style:{}},lastElementChild:{style:{}},getContext:()=>ctx,
        setAttribute(k,v){this[k]=v},replaceChildren(...args){this.children=args},
        append(...args){this.children.push(...args)},querySelector:element,
        addEventListener(k,v){handlers[k]=v},showModal(){this.open=true},
        close(){this.open=false;handlers.close?.()},closest:()=>null};
    }
    for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))elements[id]=element();
    const routes=[-1,1].map(side=>{const node=element();node.dataset.side=String(side);return node});
    const keys=Array.from(html.matchAll(/data-key="(\w+)"/g),([,key])=>{
      const node=element();node.dataset.key=key;return node;
    });
    const document={getElementById:id=>elements[id],createElement:element,querySelector:element,
      querySelectorAll:q=>q==='[data-side]'?routes:q==='[data-key]'?keys:[],addEventListener:noop};
    const runtime={document,navigator:{connection:{saveData:true}},location:{search:''},
      URLSearchParams,devicePixelRatio:2,innerWidth:width,innerHeight:height,
      requestAnimationFrame(fn){next=fn;return 1},matchMedia:()=>({matches:reduced}),
      addEventListener(k,f){events[k]=f},localStorage:{getItem:()=>saved,setItem:(_,n)=>saved=n}};
    runtime.window=runtime;
    if(graphics==='3d')runtime.THREE={...Three,TextureLoader:class{load(){}},WebGLRenderer:class{
      shadowMap={};setClearColor(){}setPixelRatio(){}setSize(){}
      render(scene,camera){
        rendered++;scene.updateMatrixWorld();
        const state=runtime.flight.state;
        if(state.phase==='flight'&&!elements.hangar.open){
          const direction=camera.getWorldDirection(new Three.Vector3());
          assert.ok(direction.distanceTo(new Three.Vector3(...state.axes.front))<1e-8);
        }
        if(state.flip){
          const hull=camera.children.find(o=>o.isGroup&&o.children.length>15);
          peakRoll=Math.max(peakRoll,Math.abs(hull.rotation.z));
        }
        if(rendered%10===1){
          assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
          scene.traverseVisible(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite)));
        }
      }
    }};
    // Capture the public model used by the page so the real key bindings
    // and OS key repeat are covered, including the 2D fallback.
    vm.createContext(runtime);
    for(const [,file] of html.matchAll(/<script defer src="([^"?]+)/g)){
      vm.runInContext(source(file),runtime,{filename:file});
      if(file==='src/ride-model.js')vm.runInContext('const start=RideModel.create;RideModel.create=()=>window.flight=start()',runtime);
    }
    function frames(n){
      while(n--){
        const cb=next;next=null;cb(time+=80);
        assert.equal(elements.universe.dataset.graphics,graphics);
      }
    }
    const down=code=>events.keydown({code,key:code,timeStamp:time,target:element(),preventDefault:noop});
    const up=code=>events.keyup({code});
    frames(2);
    assert.equal(elements.ships.children.length,5);
    for(let i=0;i<5;i++){
      elements['fleet-open'].onclick();
      elements.ships.children[i].onclick();
      frames(2);
      assert.match(elements.equip.textContent,new RegExp(elements['hangar-title'].textContent));
      elements.equip.onclick();assert.equal(saved,String(i));
      down('KeyG');frames(4);assert.equal(elements.weapon.hidden,false);
      up('KeyG');down('ShiftLeft');frames(2);assert.equal(elements.overdrive.hidden,false);
      up('ShiftLeft');elements.home.onclick();frames(2);
    }
    for(const [key,side] of [['KeyD',1],['ArrowRight',1],['KeyA',-1],['ArrowLeft',-1]]){
      down(key);frames(3);assert.equal(runtime.flight.state.flip,null);
      events.keydown({code:key,key,repeat:true,timeStamp:time,target:element(),preventDefault:noop});
      frames(12);up(key);
      assert.equal(runtime.flight.state.flip,null);
      assert.ok(side*runtime.flight.state.yaw>0);
      elements.home.onclick();frames(2);
      for(let i=0;i<3;i++){
        down(key);up(key);frames(2);
        if(i<2)assert.equal(runtime.flight.state.flip,null);
      }
      assert.equal(runtime.flight.state.flip.side,side);
      frames(12);assert.equal(runtime.flight.state.flip,null);
      elements.home.onclick();frames(2);
    }
    for(const side of [-1,1]){
      const helm=elements.helm.handlers;
      const touch={button:0,pointerId:1,clientX:120,clientY:220};
      for(let i=0;i<3;i++){
        helm.pointerdown(touch);
        helm.pointerup({...touch,clientX:120+side*80});
        helm.lostpointercapture(touch);
        frames(2);
        if(i<2)assert.equal(runtime.flight.state.flip,null);
      }
      assert.equal(runtime.flight.state.flip.side,side);
      assert.ok(runtime.flight.state.yaw*side>0);
      elements.home.onclick();frames(2);
      const button=routes[side===1?1:0];
      button.onclick({timeStamp:time});frames(2);
      const first=runtime.flight.state.marker;
      button.onclick({timeStamp:time});frames(2);
      assert.equal(runtime.flight.state.flip,null);
      button.onclick({timeStamp:time});frames(2);
      assert.equal(runtime.flight.state.flip.side,side);
      assert.equal(runtime.flight.state.marker,first);
      elements.home.onclick();frames(2);
    }
    for(const [key,side] of [['KeyZ',-1],['KeyX',1]]){
      const button=keys.find(node=>node.dataset.key===key);
      button.handlers.pointerdown({pointerId:5});frames(10);
      button.handlers.lostpointercapture({pointerId:5});
      assert.ok(side*runtime.flight.state.pos[0]>10);
      assert.equal(runtime.flight.state.yaw,0);
      elements.home.onclick();frames(2);
    }
    // Hold a touch drag through a full loop, then pitch down with the
    // keyboard and use the on-screen horizon control to recover.
    const helm=elements.helm.handlers;
    const halfLoop=Math.round(Math.PI/(1.05*runtime.flight.state.spec.turn*.08));
    const drag={button:0,pointerId:3,clientX:110,clientY:230};
    helm.pointerdown(drag);helm.pointermove({...drag,clientY:138});
    frames(halfLoop);assert.ok(runtime.flight.state.axes.up[1]<-.95);
    frames(halfLoop);assert.ok(runtime.flight.state.axes.up[1]>.90);
    helm.pointerup({...drag,clientY:138});helm.lostpointercapture(drag);
    elements.home.onclick();frames(2);
    down('ArrowDown');frames(halfLoop);up('ArrowDown');
    assert.ok(runtime.flight.state.axes.up[1]<-.95);
    elements.attitude.onclick();frames(18);
    assert.ok(runtime.flight.state.axes.up[1]>.999);
    elements['map-open'].onclick();elements.destinations.children[0].onclick();frames(85);
    assert.equal(elements.space.dataset.phase,'descent');
    assert.equal(elements['pad-hud'].hidden,false);
    assert.equal(elements['pad-buttons'].hidden,true);frames(24);
    assert.equal(elements['cross-track'].dataset.ready,'true');
    frames(30);
    assert.equal(elements.space.dataset.phase,'landed');
    elements.launch.onclick();frames(20);assert.equal(elements.space.dataset.phase,'launch');
    assert.equal(elements['pad-buttons'].hidden,false);
    down('KeyW');frames(50);up('KeyW');
    assert.equal(elements.space.dataset.phase,'flight');
    if(graphics==='3d'){
      assert.ok(rendered>300);
      assert.ok(reduced?peakRoll<1:peakRoll>5);
    }
  });
}
