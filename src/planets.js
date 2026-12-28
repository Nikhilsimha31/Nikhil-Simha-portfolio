// Each tag has a first-person field note. Keep coursework separate from
// deployed tools and link to the relevant project wherever one is available.
(() => {
  const projects={
    triage:['Smart Ticket Triage','triage.html'],aarogya:['Aarogya AI','aarogya.html'],
    climate:['ClimateScope','climatescope.html'],degree:['Coursework','index.html#milestone-0'],
    job:['Deloitte internship','index.html#milestone-4']
  };
  const worlds=[
    {
      name:'AI & machine learning',short:'AI & ML',color:'#b49bff',
      intro:'For Smart Ticket Triage, I compared AI predictions with human decisions to find where the system needed a second opinion.',
      question:'How did Nikhil test the ticket pipeline?',
      notes:[
        ['Multi-agent AI','triage','I split ticket triage into six decisions. One stage identifies the request, another assigns priority, and a confidence check determines when a person should take over.'],
        ['Scikit-learn','aarogya','I connected trained models to a Flask API. My part was getting symptom inputs into the format the models expected and testing what came back after deployment.'],
        ['Prompt engineering','triage','I worked on getting the agents to identify the main request in a ticket. A useful test was a message that described two problems at once. Which one should determine the route?'],
        ['Model evaluation','triage','I compared predicted ticket categories with manual classifications. The disagreements helped me see which edge cases needed a closer look.']
      ]
    },{
      name:'Backend engineering',short:'Backend',color:'#70d8ff',
      intro:'I built the Flask endpoints behind Aarogya AI, then checked the same requests after packaging and deploying the service.',
      question:'What backend systems has he built?',
      notes:[
        ['Flask','aarogya','I built the Python service that accepts symptom data and returns a model’s risk estimate. Testing that handoff was just as important as getting the model to run.'],
        ['REST APIs','triage','I tested how the six stages passed JSON to one another. I checked both the HTTP response and the data the next stage would receive.'],
        ['PostgreSQL','triage','I used PostgreSQL for logging in the ticket pipeline. The records gave me a way to compare the routing decision with the result I expected in an integration test.'],
        ['Docker','aarogya','I packaged the Flask backend and its dependencies in a container so I could run the same service locally and after deployment.'],
        ['Render','aarogya','I deployed the container on Render, then repeated the API checks against the hosted service. I wanted to see the full request and response work outside my development environment.']
      ]
    },{
      name:'Data engineering',short:'Data',color:'#4df5cc',
      intro:'At Infosys Springboard I brought climate data from several CSV formats into one dashboard, with nine views covering more than 50 countries.',
      question:'What did Nikhil build at Infosys?',
      notes:[
        ['SQL','triage','I used SQL to check records in PostgreSQL. For ticket triage, that meant looking at the logged outcome and comparing it with what the API returned.'],
        ['ETL','climate','I built and tested a pipeline that read CSV files from different sources, aligned their fields and loaded the combined dataset for the dashboard.'],
        ['Streamlit','climate','I made nine interactive views in Streamlit. Each one let someone explore a different question about climate data across more than 50 countries.'],
        ['Data validation','climate','I checked the incoming columns before combining the files. A chart can look convincing even when two sources have been matched incorrectly.'],
        ['MySQL','degree','I studied relational databases and practiced SQL in MySQL. I use joins to connect related records and grouped queries to check totals. My ticket pipeline used PostgreSQL.']
      ]
    },{
      name:'Quality engineering',short:'Testing',color:'#ff9472',
      intro:'At Deloitte I traced reporting errors back to their source and tested Python and Excel VBA modules against expected outputs.',
      question:'What is his QA experience?',
      notes:[
        ['Test automation','job','I wrote repeatable checks for reusable Python and Excel VBA modules. That gave me a way to check data extraction, validation and reporting after a change.'],
        ['Unit testing','job','I isolated individual parts of the automation and checked the output of each one. That narrowed down where to look when a report differed from the expected result.'],
        ['Integration tests','triage','I tested the path from a Flask request to its logged result in PostgreSQL, checking how the stages worked together and what crossed each API boundary.'],
        ['Debugging','job','I investigated production issues, traced them back to their root causes and documented the patterns for teammates who might encounter the same problem.']
      ]
    },{
      name:'Programming',short:'Code',color:'#ffda6b',
      intro:'I use Python for automation and APIs, JavaScript for dashboards, and Java and C to work through algorithms and data structures.',
      question:'Which programming languages does he know?',
      notes:[
        ['Python','job','I automated data extraction, validation and reporting in Python at Deloitte. I split the work into reusable modules so I could test the steps independently.'],
        ['Java','degree','I practiced object-oriented programming in Java. Working with classes helped me separate what a component does from how the rest of an application uses it.'],
        ['C','degree','C taught me to follow an algorithm one operation at a time. I practiced working with arrays, loops and the memory behind data structures.'],
        ['JavaScript','triage','I built the React dashboard for ticket management. I used Chart.js to make it easier to spot tickets that had missed their service deadlines.'],
        ['SQL','triage','I used SQL to inspect stored records and check that the result logged in PostgreSQL matched the outcome of a ticket request.'],
        ['Excel VBA','job','I built and unit-tested Excel VBA modules for compliance reporting. I checked their outputs against expected results before using the reports.'],
        ['DSA','triage','I applied data structures and algorithms to the routing logic. I broke a decision into smaller steps so each path could be checked against a known outcome.'],
        ['OOP','triage','I used object-oriented design to organize routing and confidence checks. Keeping these responsibilities separate made it easier to test one decision at a time.']
      ]
    }
  ];
  const select=s=>document.querySelector(s);
  const orbit=select('.orrery'), planets=[...orbit.querySelectorAll('[data-skill]')];
  const panel=select('#world'), disc=panel.querySelector('.world-disc');
  const detail=select('.skill-detail'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const introTags=detail.querySelector('.skill-tags'), insideTags=panel.querySelector('.skill-tags');
  const note=panel.querySelector('.field-note');
  let current=0, focus=0, spin=0, frame=0, last=0, visible=false;
  const num=i=>String(i+1).padStart(2,'0');
  // On a shared clock the planets keep their angular separation. The
  // projected path matches the SVG ellipses, including the -21° tilt.
  function orbitAt(angle){
    const tilt=-21*Math.PI/180;
    planets.forEach((el,i)=>{
      const t=angle+(-54+i*72)*Math.PI/180;
      const r=[235,235,177,235,177][i];
      const x=r*Math.cos(t),y=(r===177?103:138)*Math.sin(t);
      const left=50+100*(x*Math.cos(tilt)-y*Math.sin(tilt))/560;
      const top=50+100*(y*Math.cos(tilt)+x*Math.sin(tilt))/440;
      el.style.setProperty('--x',left+'%');el.style.setProperty('--y',top+'%');
    });
  }
  function loop(now){
    frame=0;
    if(!visible||reduced.matches||document.hidden||document.querySelector('dialog[open]'))return;
    const aiming=matchMedia('(hover: hover)').matches && orbit.querySelector('button:hover');
    if(!aiming&&!orbit.querySelector('button:focus-visible')){
      spin+=Math.min(50,now-last)*.000143;
      orbitAt(spin);
    }
    last=now;
    start();
  }
  function start(){
    if(!frame && visible && !reduced.matches)frame=requestAnimationFrame(loop);
  }
  orbitAt(0);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()}).observe(orbit);
  reduced.addEventListener('change',start);
  document.addEventListener('visibilitychange',start);
  document.querySelectorAll('dialog').forEach(el=>el.addEventListener('close',start));

  function tags(target,planet,inside){
    target.replaceChildren(...planet.notes.map(([skill],i)=>{
      const li=document.createElement('li');
      const button=document.createElement('button');
      button.textContent=skill;
      if(!inside)button.setAttribute('aria-haspopup','dialog');
      button.onclick=()=>inside?read(i):visit(current,i);
      li.append(button);
      return li;
    }));
  }
  function preview(i){
    const planet=worlds[i];
    planets.forEach((el,j)=>el.toggleAttribute('data-selected',j===i));
    detail.style.setProperty('--accent',planet.color);
    detail.querySelector('small').textContent=num(i)+' / '+num(worlds.length-1);
    detail.querySelector('h3').textContent=planet.name;
    detail.querySelector('p').textContent=planet.intro;
    detail.querySelector('.enter-planet').firstChild.textContent='Explore '+planet.short+' ';
    tags(introTags,planet,false);
  }
  function read(i){
    focus=i;
    const [title,project,description]=worlds[current].notes[i];
    const [label,link]=projects[project];
    insideTags.querySelectorAll('button').forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));
    note.querySelector('h3').textContent=title;
    note.querySelector('p').textContent=description;
    const a=note.querySelector('a');
    a.textContent=label+' ↗';
    a.href=link.replace('index.html#','#');
    a.onclick=()=>{if(link.startsWith('index.html#'))panel.close()};
    if(!reduced.matches)note.animate([{opacity:.25,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:300});
  }
  function visit(i,tag=0){
    const wasOpen=panel.open;
    const planet=worlds[i];
    disc.getAnimations?.().forEach(animation=>animation.cancel());
    const origin=planets[i].querySelector('i').getBoundingClientRect();
    if(current!==i)preview(i);
    current=i;
    panel.style.setProperty('--hue',planet.color);
    panel.dataset.world=i;
    panel.querySelector('.eyebrow').textContent='Skill orbit  /  '+num(i);
    panel.querySelector('h2').textContent=planet.name;
    panel.querySelector('.world-ask').dataset.ask=planet.question;
    tags(insideTags,planet,true);
    if(!wasOpen)panel.showModal();
    panel.scrollTop=0;
    read(tag);
    if(reduced.matches)return;
    // Fly from the planet's actual screen coordinates into its atmosphere.
    const end=disc.getBoundingClientRect();
    const dx=origin.left+origin.width/2-end.left-end.width/2;
    const dy=origin.top+origin.height/2-end.top-end.height/2;
    const scale=origin.width/Math.max(1,end.width);
    const outside=origin.bottom<0||origin.top>innerHeight;
    const from=wasOpen||outside?'translateX(-25%) scale(1.7)':`translate(${dx}px,${dy}px) scale(${scale})`;
    const duration=wasOpen?600:1050;
    disc.animate([{transform:from},{transform:'translate(15%,8%) scale(2.5)',offset:.53},{transform:'none'}],
      {duration,easing:'cubic-bezier(.45,0,.16,1)'});
    panel.querySelector('.world-story').animate([{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],
      {duration:450,delay:duration*.46,fill:'backwards',easing:'ease-out'});
  }
  planets.forEach((el,i)=>el.onclick=()=>visit(i));
  detail.querySelector('.enter-planet').onclick=()=>visit(current);
  panel.querySelector('.close').onclick=()=>panel.close();
  panel.querySelector('.next').onclick=()=>visit((current+1)%worlds.length);
  panel.querySelector('.prev').onclick=()=>visit((current+worlds.length-1)%worlds.length);
  panel.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    const dir=event.key==='ArrowLeft'?-1:1;
    if(insideTags.contains(event.target)){
      const buttons=[...insideTags.querySelectorAll('button')];
      read((focus+dir+buttons.length)%buttons.length);
      buttons[focus].focus();
    }else visit((current+dir+worlds.length)%worlds.length);
  });
  preview(0);
})();
