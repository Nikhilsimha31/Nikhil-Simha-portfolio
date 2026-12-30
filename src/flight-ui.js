const FlightUI=(()=>{
  function create(model,view,quiet,clear,animate){
    const $=id=>document.getElementById(id);
    const s=model.state,skills=window.FlightSkills,worlds=skills.worlds;
    const map=$('map'),chart=$('chart'),canvas=chart.querySelector('canvas');
    const names=['AI & ML','Backend','Data','Testing','Code'];
    const format=n=>n>=1000?(n/1000).toFixed(2)+' km':Math.round(Math.max(0,n))+' m';
    const chartScale=392/Sector.chartRadius;
    const actions=[],hangar=$('hangar');
    const silhouettes=[
      'M40 2 49 20 75 48 47 43 40 50 33 43 5 48 31 20Z',
      'M40 1 48 23 59 14 54 33 67 51 43 42 40 48 37 42 13 51 26 33 21 14 32 23Z',
      'M40 4 51 14 68 16 76 28 76 45 49 43 40 50 31 43 4 45 4 28 12 16 29 14Z',
      'M40 4 50 24 76 6 68 35 52 44 40 49 28 44 12 35 4 6 30 24Z',
      'M40 3 79 45 56 37 47 48 40 40 33 48 24 37 1 45Z'
    ];
    const choices=Sector.fleet.map((ship,i)=>{
      const b=document.createElement('button');
      b.style.setProperty('--paint','#'+ship.trim.toString(16).padStart(6,'0'));
      b.innerHTML='<svg aria-hidden="true" viewBox="0 0 80 52"><path d="'+silhouettes[i]+'"/><path d="M40 10v32" stroke="white" stroke-width="2"/></svg>';
      b.append(ship.name);
      b.onclick=()=>preview(i);
      $('ships').append(b);return b;
    });
    function preview(index){
      const i=(index+choices.length)%choices.length;
      s.preview=i;
      const spec=Sector.fleet[i];
      choices.forEach((button,j)=>button.setAttribute('aria-pressed',j===i));
      if(hangar.open&&!quiet.matches){
        hangar.querySelector('.specs').animate?.([{opacity:.3,translate:'-12px 0'},{opacity:1,translate:'0 0'}],
          {duration:330,easing:'cubic-bezier(.18,.75,.25,1)'});
      }
      $('frame-no').textContent='0'+(i+1)+' of 05';
      $('class').textContent=spec.role+' · '+spec.speed+' m/s boost';
      $('hangar-title').textContent=spec.name;
      $('loadout').textContent=spec.weapon;
      $('tactics').textContent=spec.description;
      $('equip').textContent='Fly '+spec.name+' ↗';
    }
    function openHangar(){
      if(s.phase!=='flight'||hangar.open)return;
      clear();preview(s.ship);
      $('space').dataset.hangar='open';hangar.showModal();
    }
    $('fleet-open').onclick=openHangar;
    $('equip').onclick=()=>{
      model.equip(s.preview);
      try{localStorage.setItem('nikhil.ship',String(s.ship))}catch{}
      hangar.close();
    };
    hangar.addEventListener('close',()=>{delete $('space').dataset.hangar;clear();animate()});
    let prev='',origin=-1;
    function travel(id){
      if(map.open)map.close();
      clear();model.travel(id);animate();
    }
    function openMap(){
      if(s.phase!=='flight'||map.open)return;
      clear();
      const radius=Math.hypot(s.pos[0],s.pos[2]);
      const edge=radius*chartScale>374;
      $('location-readout').textContent=Sector.region(s.pos)+' · '+format(Math.hypot(...s.pos))+' from origin'+(edge?' · Off chart':'');
      const ctx=canvas.getContext('2d');
      if(ctx){
        ctx.clearRect(0,0,800,800);ctx.strokeStyle='#b3dfff40';ctx.lineWidth=1.6;
        for(let r=85;r<=385;r+=75){
          ctx.beginPath();ctx.arc(400,400,r,0,2*Math.PI);ctx.stroke();
        }
        for(const cloud of Sector.clouds){
          const x=400+cloud.center[0]*chartScale,y=400+cloud.center[2]*chartScale,r=cloud.radius*chartScale;
          const g=ctx.createRadialGradient(x,y,0,x,y,r);
          g.addColorStop(0,'hsla('+cloud.hue+',100%,75%,.84)');
          g.addColorStop(1,'transparent');
          ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
        }
        // Clamp an off-chart craft radially so its bearing remains correct.
        const scale=edge?374/radius:chartScale;
        const x=400+s.pos[0]*scale,y=400+s.pos[2]*scale;
        ctx.setLineDash([5,9]);
        for(const p of Sector.planets){
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(400+p.center[0]*chartScale,400+p.center[2]*chartScale);ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.save();ctx.translate(x,y);ctx.rotate(s.yaw);ctx.fillStyle='white';
        ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(15,18);ctx.lineTo(0,10);ctx.lineTo(-15,18);ctx.closePath();ctx.fill();ctx.restore();
      }
      actions.forEach((el,i)=>{
        el.querySelector('small').textContent=(s.visited.has(i)?'✓ ':'')+format(s.worlds[i].range)+' ↗';
      });
      map.showModal();
    }
    worlds.forEach((world,i)=>{
      const pos=Sector.planets[i].center;
      const moon=document.createElement('button');
      moon.style.cssText='--tint:'+world.color+';left:'+(50+pos[0]*chartScale/8)+'%;top:'+(50+pos[2]*chartScale/8)+'%';
      moon.setAttribute('aria-label','Enter orbit around '+world.name);
      moon.textContent='0'+(i+1);
      const row=document.createElement('button');
      row.style.setProperty('--tint',world.color);
      const label=document.createElement('span');
      label.textContent='0'+(i+1)+'  '+names[i];
      row.append(label,document.createElement('small'));
      row.onclick=moon.onclick=()=>travel(i);
      actions.push(row);chart.append(moon);$('destinations').append(row);
    });
    function land(){
      const id=s.destination,world=worlds[id];
      $('landing').style.setProperty('--ice',world.color);
      $('land-label').textContent='Landed · Skill planet 0'+(id+1);
      $('world-title').textContent=world.name;
      $('topics').replaceChildren();
      function select(index){
        const [,key,text]=world.notes[Math.max(0,index)];
        $('note').textContent=index<0?world.intro:text;
        if(index>=0&&!quiet.matches)$('note').animate?.([{opacity:.4,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:300});
        const [label,link]=skills.projects[index<0?['triage','aarogya','climate','job','degree'][id]:key];
        $('example').textContent=label+' ↗';$('example').href=link;
        [...$('topics').children].forEach((b,i)=>b.setAttribute('aria-pressed',index===i-1));
        $('landing').scrollTop=0;
      }
      ['Overview',...world.notes.map(note=>note[0])].forEach((name,i)=>{
        const button=document.createElement('button');
        button.textContent=name;
        button.onclick=()=>select(i-1);
        $('topics').append(button);
      });
      select(-1);
    }
    $('map-open').onclick=openMap;
    $('help').addEventListener('click',()=>{
      $('quality').hidden=$('universe').dataset.graphics!=='3d';
    });
    $('cancel').onclick=model.cancel;
    $('launch').onclick=()=>{clear();model.launch()};
    $('nearby').onclick=()=>travel(s.nearest.id);
    $('ultra').onchange=e=>{
      $('universe').dataset.quality=e.target.checked?'ultra':'auto';view.resize();
    };
    map.addEventListener('close',animate);
    const phases={approach:'Approaching',descent:'Automatic landing',launch:'Manual launch'};
    function render(){
      const phase=s.phase;
      if(phase!==prev){
        prev=phase;
        $('space').dataset.phase=phase;
        $('transit').hidden=!phases[phase];$('landing').hidden=phase!=='landed';
        if(phase!=='flight')clear();
        $('pad-hud').hidden=!['launch','descent'].includes(phase);
        $('pad-buttons').hidden=phase!=='launch';
        $('drift').hidden=true;
        $('weapon').hidden=true;$('overdrive').hidden=true;
        if(phase==='landed')land();
        if(phases[phase]){
          $('phase').textContent=phases[phase];
          $('planet-name').textContent=worlds[s.destination].name;
          $('cancel').hidden=phase!=='approach';
        }
      }
      if(phase==='approach')$('range').textContent=format(s.worlds[s.destination].range)+' to surface';
      if(phase==='launch'||phase==='descent'){
        const aligned=Math.abs(s.offset)<=1;
        const direction=s.vertical<0?' ↓':s.vertical>0?' ↑':'';
        $('range').textContent=s.altitude.toFixed(1)+' m altitude · '+Math.abs(s.vertical).toFixed(1)+' m/s'+direction;
        $('cross-track').firstElementChild.style.left=(50+s.offset*9.5)+'%';
        $('cross-track').dataset.ready=String(aligned);
        $('guidance').textContent=phase==='launch'?'Hold W or ↑ to climb to 24 m':
          !aligned?'Aligning with the landing pad':s.altitude>3?'Descending · gear deployed':'Thrusters braking for touchdown';
      }
      const screen=$('impact');
      const reentry=phase==='approach'?(s.phaseTime-5.14)/.66:phase==='descent'?1-s.phaseTime/.8:
        phase==='launch'?Math.max(0,(s.altitude-22)/2):0;
      screen.style.background=phase==='flight'?'radial-gradient(transparent 32%,#ff5137)':'#acdfff';
      screen.style.opacity=quiet.matches?0:RideModel.clamp(phase==='flight'?(s.damage-2)*1.2:reentry,0,1);
      if(phase!=='flight')return;
      const region=Sector.region(s.pos);
      if($('sector-name').textContent!==region){
        $('sector-name').textContent=region;
        if(!quiet.matches)$('sector-name').animate?.([{opacity:.2,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:450});
      }
      $('shield').textContent=s.damage>1.75?'Impact · '+Math.round(s.shield)+'%':'Shield '+Math.round(s.shield)+'%';
      $('shield').style.color=s.shield<36?'#ff836b':'';
      $('hits').textContent=s.kills+' cleared';
      $('nearby').hidden=!s.nearest||s.nearest.range>560;
      if(!$('nearby').hidden&&origin!==s.nearest.id){
        origin=s.nearest.id;$('nearby').textContent='Land on '+names[origin]+' ↘';
      }
      $('overdrive').hidden=!s.boost;
      $('overdrive').textContent=s.speed>343?'Supersonic · '+Math.round(s.speed)+' m/s':'Boost';
      const target=$('reticle'),rock=s.lock;
      const meter=$('weapon');
      meter.hidden=!(rock&&(rock.hp<rock.maxHP||s.charge>0)||s.pulse||s.charge>0);
      if(!meter.hidden){
        const pct=rock?Math.round(100*(1-rock.hp/rock.maxHP)):0;
        meter.firstElementChild.textContent=s.charge>0?'Charging '+Math.round(s.charge*100)+'%':s.spec.weapon+(rock?' · '+pct+'%':'');
        meter.lastElementChild.style.width=(s.charge>0?s.charge*100:pct)+'%';
      }
      const axes=RideModel.basis(s,quiet.matches?0:s.bank*.14);
      const fov=quiet.matches||$('universe').dataset.graphics!=='3d'?62:62+13*s.drive;
      const focal=.5*innerHeight/Math.tan(fov*Math.PI/360);
      const motion=RideModel.project(s.velocity,{pos:[0,0,0]},axes,focal);
      const drift=$('drift');
      drift.hidden=!motion||motion.z<12||Math.hypot(motion.x,motion.y)<19||
        Math.abs(motion.x)>innerWidth*.44||Math.abs(motion.y)>innerHeight*.37;
      if(!drift.hidden){
        drift.style.left=innerWidth/2+motion.x+'px';
        drift.style.top=innerHeight/2+motion.y+'px';
      }
      const p=rock&&RideModel.project([rock.dx,rock.dy,rock.dz],{pos:[0,0,0]},axes,focal);
      target.hidden=!p;
      if(p){
        const diameter=RideModel.clamp(rock.r*focal*2.28/p.z+16,31,142);
        target.style.width=target.style.height=diameter+'px';
        target.style.left=innerWidth/2+p.x+'px';target.style.top=innerHeight/2+p.y+'px';
      }
    }
    return {openMap,render,map,hangar,preview,openHangar};
  }
  return {create};
})();
