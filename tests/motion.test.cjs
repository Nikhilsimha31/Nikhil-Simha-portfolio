// Deterministic scroll and input checks. This harness exercises the page
// scripts, not CSS layout or shader compilation in an actual browser.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = ()=>{};

function page({width=1440,height=900,reduced=false,webgl=true,gfx=true,delayed=false,stacked=false,project}={}){
  let id=0, now=0;
  const nodes=new Map(), frames=new Map(), hooks={}, stats={}, uniforms={}, uploads=[];
  const gl=new Proxy({
    getShaderParameter:()=>true, getProgramParameter:()=>true, getUniformLocation:(_,name)=>name,
    uniform3fv:(name,v)=>uniforms[name]=[...v], uniform1f:(name,v)=>uniforms[name]=v,
    drawArrays(_,first,count){stats.lastCount=count;stats.draws=(stats.draws||0)+1},
    bufferData(_,values){assert(values.every(Number.isFinite));uploads.push(values.length/4)}
  },{get:(target,key)=>target[key]??noop});
  function gradient(...coordinates){
    assert(coordinates.every(Number.isFinite));
    return {addColorStop:noop};
  }
  const draw=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{
    get(target,key){
      return target[key]??((...args)=>{
        if(!args.every(Number.isFinite))assert.fail(key+' received non-finite coordinates');
        stats[key]=(stats[key]||0)+1;
      });
    }
  });
  let target;
  function node(key){
    if(nodes.has(key))return nodes.get(key);
    const classes=new Set(), listeners={};
    const el={
      dataset:{},children:[],firstChild:{},lastChild:{},style:{setProperty(k,v){this[k]=v}},
      offsetHeight:height,offsetTop:0,offsetWidth:width,clientWidth:Math.min(width,655),clientHeight:height,offsetLeft:width*.24,
      setPointerCapture:noop,prepend:noop,remove(){this.removed=true},
      classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k),
        add:k=>classes.add(k),remove:k=>classes.delete(k)},
      addEventListener(k,f){(listeners[k]??=[]).push(f)},
      dispatchEvent(e){listeners[e.type]?.forEach(f=>f(e))},
      querySelector(s){return s.includes(':hover')||s.includes(':focus-visible')?null:node(key+' '+s)},
      querySelectorAll(s){return s==='button'?this.children.map(c=>c.children[0]):all(s)},
      toggleAttribute(k,v){this[k]=v},showModal(){this.open=true},close(){this.open=false},
      contains(){return false},
      setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
      append(el){this.children.push(el)},replaceChildren(...els){this.children=els},
      getBoundingClientRect(){return {top:this.offsetTop-env.scrollY,height:this.offsetHeight,left:0,width:this.offsetWidth}},
      getContext(type){return type==='webgl'?(webgl?gl:null):(gfx?draw:null)},
      animate:frames=>{el.animation=frames},scrollIntoView:()=>scroll((key==='#skills'?4:5)*height),focus(){this.focused=true}
    };
    nodes.set(key,el);
    return el;
  }
  function all(query){
    const count={'.events article':6,'.rail button':6,'[data-skill]':5,'dialog':2,
      '.options button':project==='triage'?0:project==='aarogya'?3:2}[query]??3;
    return Array.from({length:count},(_,i)=>node(query+i));
  }
  const body=node('body');
  body.dataset.case=project;
  node('.intro').offsetHeight=height*3;
  node('.stage').parentElement=node('.space-stage');
  for(const selector of ['section','.opening,.story-frame']){
    all(selector).forEach((el,i)=>el.offsetTop=i*height);
  }
  if(stacked)node('.space-stage').offsetHeight=height*.46;
  node('.history .atlas').offsetHeight=240;
  all('.events article').forEach((article,i)=>{
    article.offsetTop=height*(5+i*.8);
    article.offsetHeight=height*.8;
  });
  node('root').scrollHeight=height*10;
  node('#threshold').value=80;
  node('#month').value=6;
  const observer=class{constructor(cb){this.cb=cb}observe(el){if(el===node('.orrery'))this.cb([{isIntersecting:true}])}};
  const env=vm.createContext({
    document:{body,documentElement:node('root'),querySelector:s=>s==='dialog[open]'||s==='#astra[open]'?null:node(s),
      querySelectorAll:all,createElement:s=>node(s+(++id)),addEventListener:noop},
    getComputedStyle:()=>({position:height<630?'relative':'sticky',top:'70px',getPropertyValue:k=>k==='--stacked'&&stacked?'1':'#95e4ff'}),innerWidth:width,innerHeight:height,
    performance:{now:()=>now,getEntriesByType:()=>[]},location:{hash:""},AbortController,setTimeout,clearTimeout,devicePixelRatio:2,navigator:{hardwareConcurrency:8},
    scrollY:0,scrollTo:({top})=>{target=top;if(!delayed)scroll(top)},Event,
    addEventListener:(event,fn)=>(hooks[event]??=[]).push(fn),
    matchMedia:q=>({matches:q.includes('reduced')?reduced:width<=800,addEventListener:noop}),
    requestAnimationFrame(fn){frames.set(++id,fn);return id},cancelAnimationFrame:key=>frames.delete(key),
    IntersectionObserver:observer,ResizeObserver:observer
  });
  env.window=env;
  function scroll(pos){
    env.scrollY=pos;
    hooks.scroll?.forEach(fn=>fn());
  }
  async function tick(n=1,step=17){
    for(let i=0;i<n;i++){
      now+=step;
      const tasks=[...frames.values()];
      frames.clear();
      tasks.forEach(fn=>fn(now));
      await new Promise(setImmediate);
    }
  }
  function load(name){vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),env)}
  return {node,all,load,scroll,tick,uniforms,uploads,stats,height,frames,env,event:k=>hooks[k].forEach(fn=>fn()),finish:()=>scroll(target)};
}

for(const width of [1440,390]){
  test('Particle morph, reverse and scatter at '+width,async()=>{
    const {load,scroll,tick,uniforms,uploads,node,height}=page({width});
    load('forms');
    await tick(72);
    assert.deepEqual(uploads,Array(3).fill(width===1440?165000:76000));
    for(const [pos,weights] of [[0,[1,0,0]],[.5,[.5,.5,0]],[1,[0,1,0]],[2,[0,0,1]],[1.5,[0,.5,.5]],[0,[1,0,0]]]){
      const old=uniforms.phase;
      scroll(height*pos);
      await tick();
      if(pos!==old){
        assert(Math.abs(uniforms.phase-pos)<Math.abs(old-pos));
        assert.notEqual(uniforms.phase,pos,'scroll should ease in');
        await tick(36);
      }
      assert.deepEqual(uniforms.weights,weights);
    }
    scroll(2*height);await tick(3);
    const turning=uniforms.phase;
    scroll(0);await tick();
    assert(uniforms.phase>0&&uniforms.phase<turning);
    await tick(36);
    assert.equal(uniforms.phase,0);
    const tap=node('.stage .scatter');
    tap.dispatchEvent({type:'pointerenter',clientX:155,clientY:305,pointerType:'mouse'});
    await tick(30);
    assert(uniforms.scatter>.95);
    tap.dispatchEvent({type:'pointerleave'});
    await tick(65);
    assert(uniforms.scatter<.01);
    const before=uniforms.t;
    await tick(5);
    assert(uniforms.t>before);
    load('cosmos');
    tap.dispatchEvent({type:'click'});
    await tick(30);
    assert(uniforms.dive>.65);
    await tick(65);
    assert(node('#skills').focused);
    assert(!node('#flight').classList.contains('jumping'));
  });
}
test('The particle count adapts to sustained slow frames and recovers',async()=>{
  const {load,tick,stats,uploads}=page();
  load('forms');
  await tick(72);
  const full=stats.lastCount;
  assert.equal(full,165000);
  await tick(70,38);
  const low=stats.lastCount;
  assert(low<full && low>=full*.44);
  await tick(300,16);
  assert(stats.lastCount>low && stats.lastCount<=full);
  assert.equal(uploads.length,3,'changing density should reuse the existing geometry');
});
for(const reduced of [false,true]){
  test('Poster fallback with reduced motion '+reduced,async()=>{
    const {load,scroll,tick,node,frames,height}=page({webgl:false,reduced});
    load('forms');
    for(const i of [1,2,0]){
      scroll(height*i);
      await tick();
      assert.equal(node('.stage img').src,'public/form'+i+'.webp');
      assert.equal(frames.size,0);
    }
  });
}
for(const config of [{width:1440},{width:375},{width:320,height:530},{gfx:false},{reduced:true}]){
  test('All six galaxies, reverse and direct navigation '+JSON.stringify(config),async()=>{
    const {node,all,load,scroll,tick,stats,height}=page(config);
    load('galaxies');load('cosmos');
    const atlas=node('.history .atlas');
    node('.launch').onclick();
    await tick(96);
    assert(node('#experience').focused);
    assert(!node('#flight').classList.contains('jumping'));
    if(!config.reduced && config.gfx!==false)assert(stats.quadraticCurveTo>1000);
    const check=i=>{
      assert.equal(all('.rail button')[i]['aria-current'],'step');
      assert.equal(all('.rail button').filter(el=>el['aria-current']).length,1);
      assert.equal(all('.events article').filter(el=>el.classList.contains('active')).length,1);
      assert(all('.events article')[i].classList.contains('active'));
      assert.equal(node('.history .timeline-index').textContent,'0'+(i+1)+' / 06');
    };
    for(const i of [0,1,2,3,4,5,3,2,1,0]){
      scroll((5+i*.8)*height);
      await tick();check(i);
    }
    for(const i of [3,1,4,5,0]){
      all('.rail button')[i].onclick();
      await tick();check(i);
    }
    node('.history .prev').onclick();
    await tick();check(5);
    node('.history .next').onclick();
    await tick();check(0);
    atlas.dispatchEvent({type:'keydown',key:'End',preventDefault:noop});
    await tick();check(5);
  });
}
test('Repeated arrow clicks before smooth scroll settles and manual takeover',async()=>{
  const {node,load,tick,finish,event,scroll,height}=page({delayed:true});
  load('galaxies');
  const next=node('.history .next');
  next.onclick();next.onclick();next.onclick();
  finish();await tick();
  assert.equal(node('.history .timeline-index').textContent,'04 / 06');
  next.onclick();
  event('wheel');
  scroll(height*5);await tick();
  next.onclick();finish();await tick();
  assert.equal(node('.history .timeline-index').textContent,'02 / 06');
});

for(const reduced of [false,true])test('Every planet and all 26 skill notes, reduced motion '+reduced,async()=>{
  const {node,all,load,tick}=page({reduced,width:390});
  load('planets');
  const planets=all('[data-skill]');
  const initial=planets[0].style['--x'];
  await tick(10);
  assert.equal(planets[0].style['--x']===initial,reduced);
  const notes=new Set();
  for(const [i,planet] of planets.entries()){
    planet.onclick();
    assert(node('#world').open);
    assert.equal(node('#world').dataset.world,i);
    assert(node('#world .world-ask').dataset.ask);
    assert.equal(Boolean(node('#world .world-disc').animation),!reduced);
    const buttons=node('#world .skill-tags').querySelectorAll('button');
    assert.equal(buttons.length,[4,5,5,4,8][i]);
    for(const button of buttons){
      button.onclick();
      assert.equal(node('#world .field-note h3').textContent,button.textContent);
      assert(button['aria-pressed']);
      assert.equal(buttons.filter(b=>b['aria-pressed']).length,1);
      notes.add(node('#world .field-note p').textContent);
    }
    node('#world .close').onclick();
    assert(!node('#world').open);
    const chips=node('.skill-detail .skill-tags').querySelectorAll('button');
    for(const chip of chips){
      chip.onclick();
      assert(node('#world').open);
      assert.equal(node('#world .field-note h3').textContent,chip.textContent);
      node('#world .close').onclick();
    }
  }
  assert.equal(notes.size,26);
  node('#world .next').onclick();assert.equal(node('#world').dataset.world,0);
  node('#world .prev').onclick();assert.equal(node('#world').dataset.world,4);
});
for(const project of ['triage','aarogya','climatescope']){
  test(project+' project scroll and examples',async()=>{
    const {node,all,tick,load,scroll,stats,height}=page({project,width:375});
    load('case');
    for(const p of [0,1,2,.5]){
      scroll(height*p);
      await tick();
      assert(stats.fillRect>100);
    }
    const select=i=>all('.options button')[i].dispatchEvent({type:'click'});
    const input=()=>node('.experiment input').dispatchEvent({type:'input'});
    if(project==='triage'){
      node('#threshold').value=86;input();
      assert.match(node('.response').textContent,/Route to account/);
      assert.equal(node('.experiment').dataset.result,'pass');
      node('#threshold').value=87;input();
      assert.match(node('.response').textContent,/human review/);
      assert.equal(node('.experiment').dataset.result,'review');
    }else if(project==='aarogya'){
      for(const [i,re] of [[1,/Missing/],[2,/Expected/],[0,/200/]]){
        select(i);
        assert.match(node('.response').textContent,re);
      }
    }else{
      assert.equal(node('#reading').textContent,'June · 26 °C');
      select(1);
      node('#month').value=12;input();
      assert.equal(node('#reading').textContent,'December · 34 mm');
      assert(node('#chart').children[11].classList.contains('current'));
      assert.equal(node('#chart').style['--month'],11);
      assert.equal(node('#chart').dataset.mode,'rain');
    }
  });
}

for(const mode of ['full','skip','anchor','reduced'])test('Opening sequence · '+mode,async()=>{
  const {load,node,env,tick,event,stats}=page({reduced:mode==='reduced',width:375,height:650});
  if(mode==='anchor')env.location.hash='#work';
  load('opening');
  const body=node('body');
  if(['anchor','reduced'].includes(mode)){
    assert.equal(body.classList.contains('arriving'),false);
    return;
  }
  assert.ok(body.classList.contains('arriving'));
  assert.ok(body.classList.contains('local-arrival'));
  assert.equal(node('.space-stage').children[0].id,'ignition');
  await tick(3);
  assert.ok(stats.arc>=3);
  if(mode==='skip')event('pointerdown');
  else {
    await tick(94);
    assert.ok(stats.stroke>500);
    await tick(55);
  }
  assert.ok(!body.classList.contains('arriving'));
  assert.ok(body.classList.contains('arrived'));
});

for(const reduced of [false,true])test('Turning back during the light sweep, reduced motion '+reduced,async()=>{
  const {load,node,tick,uniforms}=page({width:390,height:740,reduced});
  load('worlds');
  const panel=node('#world');
  panel.showModal();
  function choose(world,direction){
    panel.dataset.world=world;
    panel.dataset.direction=direction;
    panel.dispatchEvent({type:'world-change'});
  }
  choose(0,'');
  await tick(18);
  const before=uniforms.longitude;
  choose(1,'1');
  assert.equal(uniforms.sweep,reduced?1:0);
  assert.equal(uniforms.longitude,before);
  await tick(12);
  const partial=uniforms.sweep,angle=uniforms.longitude;
  if(!reduced)assert(partial>0 && partial<1);
  choose(0,'-1');
  assert.equal(uniforms.direction,-1);
  assert.equal(uniforms.lastWorld,reduced?0:1);
  assert.equal(uniforms.longitude,angle);
  assert(Math.abs(uniforms.sweep-(reduced?1:1-partial))<1e-6);
  await tick(42);
  assert.equal(uniforms.sweep,1);
  assert.equal(uniforms.longitude>before,!reduced);
});

for(const mode of ['motion','no WebGL','reduced'])test('Open world · '+mode,async()=>{
  const {load,node,tick,uniforms,stats}=page({width:390,height:740,webgl:mode!=='no WebGL',reduced:mode==='reduced'});
  load('worlds');
  const world=node('#world'),planet=node('#world .world-disc');
  world.showModal();
  for(let id=0;id<5;id++){
    world.dataset.world=id;
    world.dispatchEvent({type:'world-change'});
    const orbits=stats.ellipse;
    assert.ok(orbits>=4);
    await tick(6);
    if(mode==='no WebGL'){
      assert.match(planet.style['--rotation'],/^0\.0\d+rad$/);
    }else{
      assert.equal(uniforms.world,id);
      assert.equal(uniforms.longitude>0,mode==='motion');
    }
    assert.equal(stats.ellipse>orbits,mode!=='reduced');
  }
  if(mode==='motion'){
    const old=uniforms.longitude;
    planet.dispatchEvent({type:'pointerdown',isPrimary:true,pointerId:1,clientX:14,timeStamp:1,button:0});
    planet.dispatchEvent({type:'pointermove',isPrimary:true,pointerId:1,clientX:170,timeStamp:47});
    await tick(2);
    assert.ok(uniforms.longitude>old+.5);
    planet.dispatchEvent({type:'lostpointercapture'});
    assert.ok(!planet.classList.contains('dragging'));
  }
  const last=stats.ellipse;
  world.close();
  await tick(3);
  assert.equal(stats.ellipse,last);
});

test('Phone entry remains usable if 2D graphics are unavailable',async()=>{
  const {load,node,tick}=page({width:320,height:568,gfx:false});
  load('opening');
  await tick();
  assert(!node('body').classList.contains('arriving'));
  assert.equal(node('.space-stage').children.length,0);
});
for(const mode of ['no WebGL','reduced','save data']){
  test('Mobile story and poster survive '+mode,async()=>{
    const {node,all,load,scroll,tick,height,env,uploads}=page({
      stacked:true,width:360,height:640,webgl:mode!=='no WebGL',reduced:mode==='reduced'
    });
    if(mode==='save data')env.navigator.connection={saveData:true};
    load('forms');
    for(const [position,poster] of [[.54,1],[1.54,2],[.54,1],[0,0]]){
      scroll(position*height);await tick(3);
      for(const section of all('.opening,.story-frame')){
        assert.equal(section.style.opacity,1);
        assert(!section.classList.contains('faded'));
      }
      assert.equal(node('.stage img').src,'public/form'+poster+'.webp');
    }
    assert.equal(uploads.length,0);
  });
}
test('A finger can scatter the hero without triggering a flight on release',async()=>{
  const {node,load,tick,uniforms}=page({stacked:true,width:375,height:667});
  let launches=0;
  load('forms');
  node('.stage').addEventListener('enter-orbit',()=>launches++);
  await tick(45);
  const area=node('.stage .scatter');
  const finger=(type,x)=>area.dispatchEvent({type,pointerType:'touch',isPrimary:true,clientX:x,clientY:128,detail:1});
  finger('pointerdown',125);
  await tick(2);
  assert(uniforms.ripple[2]>=0 && uniforms.ripple[2]<.1);
  finger('pointermove',198);
  await tick(15);
  assert(uniforms.scatter>.8);
  finger('pointerup',198);
  finger('click',198);
  assert.equal(launches,0);
  await tick(65);
  assert(uniforms.scatter<.01);
  finger('pointerdown',150);finger('pointerup',150);finger('click',150);
  assert.equal(launches,1);
});
test('Touch holds the selected orbit still and native pan releases it',async()=>{
  const {node,all,load,tick}=page({width:360,height:720});
  load('planets');
  await tick(8);
  const orbit=node('.orrery'),planet=all('[data-skill]')[1];
  const from=planet.style['--x'];
  orbit.dispatchEvent({type:'pointerdown',pointerType:'touch'});
  await tick(15);
  assert.equal(planet.style['--x'],from);
  orbit.dispatchEvent({type:'pointercancel'});
  await tick(15);
  assert.notEqual(planet.style['--x'],from);
});
test('A phone with fewer cores starts with lighter particle geometry',async()=>{
  const {load,env,tick,uploads}=page({width:390,height:844});
  env.navigator.hardwareConcurrency=4;
  load('forms');
  await tick(42);
  assert.deepEqual(uploads,[42000,42000,42000]);
});
