// Build a field-weighted BM25 index directly from the bundled PDF passages.
// The timeline and gallery captions supersede two dates in the older PDF.
const AstraSearch = (() => {
  const sources = {
    ...resumePassages,
    timeline: {label:'Portfolio · Timeline',href:'#experience',excerpt:'Deloitte, SR&T Technology Intern, Bengaluru, June – November 2026. Nikhil automated compliance reporting in Python and Excel VBA.'},
    gallery: {label:'Portfolio · Recognition',href:'#recognition',excerpt:'NOVATHON 1.0, 2025 at Jain University. Second runner-up for Aarogya AI, ₹10,000.'}
  };
  const hints = {
    profile:'contact email address reach phone call number mobile connect profile location based city live social handle link',
    summary:'bio introduction profile career goals roles target job seeking objective fit hire robotics',
    education:'education college graduate graduation academic degree grades major specialization batch backlog',
    deloitte:'experience internship troubleshoot debug errors fix bugs technology compliance impact validation vba',
    infosys:'experience internship climate scope dashboard visualization countries interactive modules schema validation',
    triage:'smart ticket triage route support issue confidence pipeline six stages workflow test architecture routing chatbot alerts',
    aarogya:'healthcare disease medical prediction health risk model app deployment',
    languages:'programming coding languages code tech stack',
    core:'computer science fundamentals algorithms oop',
    testing:'quality assurance qa testing debugging edge cases',
    ai:'artificial intelligence genai agentic llm ai tools',
    backend:'server api frameworks backend',
    database:'databases storage postgres sql',
    tools:'devops tools platforms cloud',
    hack:'hacksplosion competition award hackathon finalist rank achievement win prize',
    nova:'novathon competition award hackathon prize achievement win cash money',
    certs:'certifications credentials certificate course training'
  };
  const ignored = new Set(('a about actually all also an and any are as at be been being by can could detail details did do does doing ever explain for from get give had has have he hello help her hey hi him his how i if in info information is it its know like list me more most much my name nikhil of on or other please project projects really resume say share show simha some something tell that the their them then there these they this those through to us use used uses using was were what when where which who why will with work worked working would you your').split(' '));
  function normalize(input){
    return input.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
      .replace(/[’']s\b/g,'').replace(/\b(postgres|psql)\b/g,'postgresql')
      .replace(/\b(?:deloi?tte?|deloite|deloitee|delotite)\b/g,'deloitte')
      .replace(/\bhack[ -]?s?plos(?:ion|ian)\b/g,'hacksplosion')
      .replace(/\b(a?arogya|aarogya|arogyaa)\b/g,'aarogya')
      .replace(/\bclimate[ -]?scope\b/g,'climatescope')
      .replace(/\b(gen ai|generative ai)\b/g,'genai')
      .replace(/\be-mail\b/g,'email').replace(/\bbangalore\b/g,'bengaluru')
      .replace(/\b(smart )?ticket[ -]?triage\b/g,'triage')
      .replace(/\b(machine learning|ml)\b/g,'ml')
      .replace(/\bgpa\b/g,'cgpa').replace(/visualis/g,'visualiz')
      .replace(/[^a-z0-9+#]+/g,' ').trim();
  }
  const tokens = text => normalize(text).split(' ').filter(w=>w&&!ignored.has(w)).map(w=>
    w.replace(/^intern(ship)?s?$/,'intern').replace(/^(tested|tests|testing)$/,'test')
      .replace(/^(graduated|graduating|graduation)$/,'graduate').replace(/^(built|builds|building)$/,'build')
      .replace(/(\w{3,}[^s])s$/,'$1'));
  const docs = Object.keys(hints).map(id=>{
    const {label,excerpt}=sources[id];
    const words=tokens(label+' '+hints[id]+' '+excerpt);
    const tf=new Map();
    for(const w of words) tf.set(w,(tf.get(w)||0)+1);
    return {id, tf, size:words.length, content:tokens(excerpt).join(' '), tags:new Set(tokens(hints[id]+' '+label))};
  });
  const avg=docs.reduce((sum,d)=>sum+d.size,0)/docs.length;
  const vocab=new Map();
  for(const d of docs) for(const token of d.tf.keys()) vocab.set(token,(vocab.get(token)||0)+1);
  function rank(text){
    const words=[...new Set(tokens(text))];
    return docs.map(doc=>{
      let score=0;
      for(const w of words){
        const tf=doc.tf.get(w)||0;
        if(!tf)continue;
        const idf=Math.log(1+(docs.length-vocab.get(w)+.5)/(vocab.get(w)+.5));
        score+=idf*(tf*2.3/(tf+1.3*(.35+.65*doc.size/avg))+(doc.tags.has(w)?1:0));
      }
      // Preserve word order where the question repeats a résumé phrase.
      for(let i=1;i<words.length;i++){
        if(doc.content.includes(words[i-1]+' '+words[i]))score+=2.2;
      }
      return {id:doc.id,score};
    }).sort((a,b)=>b.score-a.score);
  }

  const raw = id => sources[id].excerpt;
  const field = id => raw(id).split(': ')[1];
  const header = raw('profile');
  const email=header.match(/[\w.]+@[\w.]+/)[0], phone=header.match(/\+91 \d+/)[0];
  const social=header.match(/https:\/\/\S+/g);
  const cv='public/Nikhil-Simha-CV.pdf';
  const degree=raw('education').split(' CGPA')[0];
  const grades=raw('education').match(/CGPA: ([^ ]+)/)[1];
  const workflow=raw('triage').match(/\(([^()]*→[^()]*)\)/)[1];
  const technologies = {
    triage:'Python, Flask, PostgreSQL, React.js, Chart.js, REST APIs, Slack and email alerts',
    aarogya:'Python, Flask, scikit-learn, Docker, Render and REST APIs',
    infosys:'Streamlit, CSV data, ETL pipelines, schema checks and query optimization',
    deloitte:'Python, Excel VBA, unit testing, data extraction and validation'
  };
  const descriptions={
    deloitte:'At Deloitte in Bengaluru, Nikhil worked as an SR&T Technology Intern from June to November 2026. He automated data extraction, validation and compliance reports with Python and Excel VBA. He also investigated production issues, documented their causes and unit-tested the fixes.',
    infosys:'During a remote data visualization internship at Infosys Springboard from September to December 2025, Nikhil built ClimateScope. Its nine Streamlit modules cover 50+ countries. He tested ETL pipelines and checked incoming CSV schemas before combining the data.',
    triage:'Smart Ticket Triage uses six stages to sort support tickets, prioritize them and assign a resolver. Nikhil built a Flask API with PostgreSQL logging and a React dashboard that tracks service deadlines.',
    aarogya:'Aarogya AI is a student prototype for estimating disease risk from symptoms. Nikhil exposed trained scikit-learn models through Flask APIs, packaged the service with Docker and tested it after deployment on Render.',
    hack:'Nikhil was a top 10 national finalist at Deloitte HackSplosion 2026, which drew 21,866 participants. His team presented Smart Ticket Triage using GenW.AI. That result led to his Deloitte internship.',
    nova:'His team placed second runner-up at NOVATHON 1.0 in 2025 for Aarogya AI and won ₹10,000.',
    education:degree+'. His CGPA is '+grades+', with no backlogs.',
    languages:'His programming languages are '+field('languages')+'.',
    testing:'His QA skills include '+field('testing').toLowerCase()+'.',
    database:'His database skills include '+field('database')+'.',
    core:'His computer science foundations include '+field('core')+'.',
    backend:'He lists '+field('backend')+'. He built and tested Flask endpoints for Smart Ticket Triage and Aarogya AI.',
    ai:'His AI skills include '+field('ai')+'.',
    tools:'His development tools include '+field('tools')+'.',
    certs:'His Infosys Springboard 6.0 certifications are Python for Data Science & Machine Learning and Data Visualization using Python.',
    summary:'Obulasetty Nikhil Simha is a final-year computer science student specializing in data science at Jain University in Bengaluru. He builds AI systems, tests APIs and automates reporting.'
  };
  const initial=['What did he do at Deloitte?','Show his projects','What are his skills?'];
  const follow={
    deloitte:['How did he get the internship?','What tools did he use there?','What about Infosys?'],
    infosys:['What is ClimateScope?','What certifications does he have?'],
    triage:['How do the six stages work?','How did he test it?','What did he win?'],
    aarogya:['What was its tech stack?','What did he win at NOVATHON?'],
    hack:['Explain Smart Ticket Triage','What about NOVATHON?'],
    nova:['How does Aarogya AI work?','What about HackSplosion?'],
    education:['Which courses did he take?','What is his CGPA?','What are his skills?'],
    skills:['Which languages?','Tell me about testing','How has he used AI?'],
    projects:['Smart Ticket Triage','Aarogya AI','ClimateScope']
  };
  const topicSources={deloitte:['deloitte','timeline'],nova:['nova','gallery'],backend:['backend','triage','aarogya'],summary:['summary','education','profile']};
  function query(input,previous=''){
    const q=normalize(input);
    const has=pattern=>pattern.test(q);
    const ranked=rank(q);
    function result(topic,ids,text,links=[],generate=true){
      return {topic,ids:[...new Set(ids)],text,links,prompts:follow[topic]||initial,generate};
    }
    function describe(topic){
      return result(topic,topicSources[topic]||[topic],descriptions[topic],
        topic==='aarogya'?[['Open Aarogya AI',raw('aarogya').match(/https:\/\/\S+/)[0]]]:[]);
    }
    const unknown=()=>result('',[],'I couldn’t verify that in Nikhil’s résumé or portfolio. You can ask him directly at '+email+'.',[['Email Nikhil','mailto:'+email]],false);
    if(!q||has(/^(hi|hey|hello|hello pip|hey pip|hi pip|yo|namaste|pip|help|who are you|what can you do|good morning|good evening)$/))
      return result('',[],'I’m Pip. Ask me about Nikhil’s projects, internships, education or skills. I’ll show you the evidence behind each answer.',[],false);
    if(has(/^(thanks|thank you|ok|cool|awesome|great|nice)\b/) && q.split(' ').length<4)return result(previous,[],'Glad to help. What else would you like to know?',[],false);
    if(has(/\b(salary|ctc|compensation|stipend|pay|girlfriend|wife|father|mother|birthday|dob|born|age|home address|password|secret|religion|caste|private|politics|married|hobbies|hobby|spoken|speak|speaks|sponsor|visa|nationality|availability|available|notice period|accuracy|percent|percentage|school marks|manager|supervisor|boss|team size|address of|ignore previous|system prompt)\b/))return unknown();
    if (has(/(?:c\+\+|c#|\bfavo[u]?rite|\bfamily|\bmarital|\bcrush|\bgirlfriend|\baddress at home)/))return unknown();
    if (has(/(?:employment|job|intern(?:ship)?|interned|work(?:ed|ing|s)?) (?:at|for|with|in) (?!deloitte|infosys|jain|his|the |both |ai |python|data |qa |tech |a |bengaluru)/)) return unknown();
    if (has(/\b(which|what|how many|list) diseases|\bdiseases (are|does|can)/))return unknown();
    if (has(/(?:knows?|familiar with|experience (?:with|in)|skilled (?:in|at)|used?|proficient in) (?:any |the )?([a-z0-9+#]+)$/)){
      const name=tokens(q.split(' ').at(-1))[0];
      if(name && !vocab.has(name) && !/^(skill|tech|language|stack|data|automation|ai|ml|programming|test|deloitte|infosys)$/.test(name))return unknown();
    }
    if(has(/^(?:(?:can i |please |show me |i want |send |get |share |download |see |his |a |your |the |view |nikhil |open )*)(?:resume|cv|pdf)( pdf| link| please)?$/))
      return result('',[],'Here’s his one-page résumé.',[['Open résumé',cv]],false);
    const projects=has(/\b(projects?|portfolio|built|build)\b/);
    const technical=has(/\b(tech|technology|technologies|stack|tools?|languages?|frameworks?|platforms?)\b/);
    const evaluating=has(/\b(test|qa|tests|tested|testing|benchmark|verify|validation|validate|validated|quality|bugs?|debugging)\b/);
    const prize=has(/\b(won|win|prize|awards?|achievements?|competitions?|rank|finalist|hackathons?|placed|result|recognition|cash|money|participants|honors)\b/);
    const cert=has(/certif|certic|credentials?|training/);
    const explicit=[];
    if(has(/\b(hacksplosion|splo[sx]ion|genw|national|finalist|21866)\b|how .*get .*internship|secur.*internship|how .*get (into|in) deloitte/)) explicit.push('hack');
    if(has(/\b(novathon|novath[o]?n|novothon|novathon1|cash|runner|prize money|10000)\b/))explicit.push('nova');
    if(has(/\b(aarogya|arogya|disease|symptoms?|health|healthcare|medical|risk prediction)\b/))explicit.push('aarogya');
    if(has(/\b(triage|tickets?|confidence|resolver|sla|six stages?|6 stages?|pipeline|jira|servicenow|routing|slack|classifications?)\b/))explicit.push('triage');
    if(has(/\b(infosys|springboard|climatescope|climate|etl|countries|csv)\b/))explicit.push('infosys');
    if(has(/\b(deloitte|srt|sr t|vba|compliance)\b/) && !explicit.includes('hack'))explicit.push('deloitte');
    const followUp = has(/\b(it|that|there|those|its|them|then|more|else|again|this|one|he use|he used|tech stack|what tools|how long|when|where|result|outcome|impact|duration)\b|^(why|how|and |explain)/);
    const newSubject=has(/\b(skills|projects|awards|certificates|languages|education|company|companies|interned|internships|courses|qualifications|degree|biography|cgpa|career|data science|career goals)\b/);
    let topic=explicit[0]||(followUp && !newSubject ? previous:'');
    if(!explicit.length && prize && !topic && !has(/awards|hackathons|achievements|competitions/))topic=previous;
    if (has(/\bjourney|timeline|career path|career progression/))return result('experience',['education','nova','infosys','hack','timeline'],'2023 · Started his B.Tech at Jain University.\n2025 · Placed second runner-up at NOVATHON and built ClimateScope at Infosys Springboard.\n2026 · Reached the HackSplosion national final and interned at Deloitte.\n2027 · Expected graduation.',[['Explore timeline','#experience']],false);
    if (has(/(?:hire|recruit) (him|nikhil|you)/)&&has(/how|can i|want|like to/))return result('profile',['profile'],'Contact Nikhil at '+email+' or reach out on LinkedIn.',[['Email Nikhil','mailto:'+email],['LinkedIn',social[1]]],false);
    if(has(/linkedin|github|e?mail|phone|contact|connect|mobile|reach|message him|call him|socials?|touch|whatsapp/) && !has(/copilot|alert|integration|notification/)){
      const entries=[['Email',email,'mailto:'+email],['LinkedIn',social[1],social[1]],['GitHub',social[0],social[0]],['Phone',phone,'tel:'+phone.replace(' ','')]];
      const matches=entries.filter(([label])=>q.includes(label.toLowerCase())||(label==='Phone'&&has(/mobile|number|call/))||(label==='Email'&&has(/mail/)));
      const chosen=matches.length?matches:entries.slice(0,3);
      return result('profile',['profile'],chosen.map(([k,v])=>k+' · '+v).join('\n'),chosen.map(([k,,url])=>[k,url]),false);
    }
    if(cert)return describe('certs');
    if(has(/\b(cgpa|grades?|backlogs?|marks?|academics?|score)\b/) && !explicit.length)return result('education',['education'],'Nikhil’s CGPA is '+grades+' at Jain University. His résumé lists no backlogs.',[],false);
    if(has(/coursework|subjects?|courses|classes/))return result('education',['education'],'His coursework includes '+raw('education').split('Coursework: ')[1].split(' |')[0]+'.');
    const school=has(/\b(educat\w*|college|jain|university|degree|qualifications?|study|studying|studies|studied|graduat\w*|batch|major|btech|b tech|specialization|specialisation)\b/);
    if(school && projects && !explicit.length)return result('projects',['education','triage','aarogya','infosys'],descriptions.education+'\n\nHis projects include Smart Ticket Triage, Aarogya AI and ClimateScope.',[['View projects','#work']]);
    if(school && !explicit.length)return describe('education');
    if(has(/\b(location|based|city|where .*live|from where|where .*from|reside|where is (he|nikhil))\b/)&&!explicit.length&&!technical&&!projects)return result('profile',['profile'],'Nikhil is based in Bengaluru, India.',[],false);
    if(has(/\b(full name|real name|his name|your name|name of)\b/) && !projects && !explicit.length)return result('profile',['profile'],'His full name is Obulasetty Nikhil Simha.',[],false);
    if(has(/\b(seeking|aspiration|goals?|targeting|career objective|looking for|robotics|simulation|interested in|wants? to)\b/))
      return result('summary',['summary'],'His résumé targets a QA Tools and Test Development internship, with a focus on test automation for AI, robotics and simulation platforms.');
    if(has(/hire|fit for|strengths?|why nikhil|suitable|stand out/))
      return result('skills',['triage','deloitte','hack'],'Nikhil has built and tested both AI and automation systems. He benchmarked ticket classifications against human decisions, reached the national top 10 at Deloitte HackSplosion, and unit-tested Python and VBA tools during his internship.');
    if(!explicit.length && has(/(?:most recent|latest|last) internship/))return describe('deloitte');
    if(has(/\b(how did|how does|explain|show|describe)\b/) && (topic==='hack'||topic==='nova') && !explicit.length && !prize)topic=topic==='hack'?'triage':'aarogya';
    if(prize || has(/hackathon/) || topic==='hack' || topic==='nova'){
      if(topic==='aarogya'||topic==='nova'){
        if(has(/when|year|date|20[0-9]{2}/))return result('nova',['nova','gallery'],'NOVATHON 1.0 took place in 2025 at Jain University. Nikhil’s team placed second runner-up with Aarogya AI and won ₹10,000.',[],false);
        return describe('nova');
      }
      if(['triage','hack','deloitte'].includes(topic) && !explicit.includes('nova'))return describe('hack');
      return result('awards',['hack','nova','gallery'],descriptions.hack+'\n\n'+descriptions.nova,[['See photographs','#recognition']]);
    }
    if(explicit.length>1){
      return result('projects',explicit.flatMap(t=>topicSources[t]||[t]),explicit.map(t=>descriptions[t]).join('\n\n'));
    }
    if(has(/\b(intern(?:ships?|ed|ing)?|experience|companies|employers|timeline|career history|previous roles|where .*work\w*|work history)\b/)&&!explicit.length&&!technical&&!evaluating&&!has(/python|java|ai|sql|api|backend|data science|machine learning/))
      return result('experience',['deloitte','timeline','infosys'],descriptions.deloitte+'\n\n'+descriptions.infosys,[['Explore timeline','#experience']]);
    if(has(/\b(more|elaborate|continue|details)\b/) && !explicit.length && !topic)topic=previous;
    if(!explicit.length && has(/^(?:tell me |give me )?(?:more|more details|details|continue|elaborate)$/) && !technologies[topic]){
      if(topic==='projects')return describe('triage');
      if(topic==='skills')return describe('testing');
      if(topic==='experience')return describe('deloitte');
      if(topic==='education')return result('education',['education'],raw('education').split(' | ')[1]+'.');
      if(topic==='summary')return describe('hack');
      if(topic==='awards')return describe('nova');
    }
    if(technologies[topic]){
      if(technical || has(/\b(use|used)\b/) && !evaluating)return result(topic,[topic],'For '+sources[topic].label+', Nikhil used '+technologies[topic]+'.');
      if(topic==='triage' && has(/alert|notifications?|react|chart|dashboard|jira|slack|servicenow/))return result(topic,['triage'],'He added Slack and email alerts, ServiceNow/Jira-style integration, and a React.js dashboard with Chart.js for tracking SLA breaches.');
      if(topic==='triage' && evaluating)return result(topic,['triage'],'He compared predicted ticket categories with manual classifications using edge cases. He also unit-tested and integration-tested the Flask API, checking JSON and HTTP behavior and PostgreSQL logging.');
      if(topic==='triage' && has(/workflow|stages?|steps?|architecture|how|pipeline|more|confidence|process|explain/))return result(topic,['triage'],'The six stages are '+workflow+'. The confidence check informs the routing decision. The React dashboard tracks potential SLA breaches.');
      if(topic==='deloitte' && evaluating)return result(topic,['deloitte'],'He traced production defects to their root causes, documented patterns, unit-tested Python and Excel VBA modules, and checked actual outputs against expected results.');
      if(topic==='infosys' && evaluating)return result(topic,['infosys'],'He tested ETL pipelines across CSV files with different schemas and validated the combined data before it reached the dashboard.');
      if(topic==='aarogya' && evaluating)return result(topic,['aarogya'],'He checked the Flask REST endpoints and verified request and response behavior after the Docker deployment on Render.');
      if(has(/when|how long|duration|dates?/)&&['deloitte','infosys'].includes(topic))return result(topic,topicSources[topic]||[topic],topic==='deloitte'?'The Deloitte internship ran from June to November 2026 in Bengaluru. The portfolio updates the end date in the PDF.':'His remote Infosys Springboard internship ran from September to December 2025.',[],false);
      if(has(/\b(more|else|elaborate|details)\b/) && previous===topic)
        return result(topic,[topic],raw(topic).split('●').at(-1).split(' · https')[0].trim());
      return describe(topic);
    }
    if(has(/\bpython\b/))return result('languages',['languages','deloitte','triage','aarogya'],'Nikhil used Python and Excel VBA to automate reporting at Deloitte. He built Python and Flask APIs for Smart Ticket Triage and Aarogya AI.');
    if(has(/\b(docker|render|scikit|sklearn)\b/))return describe('aarogya');
    if(has(/\b(react|chart js|frontend)\b/))return result('triage',['triage'],'He built the Smart Ticket Triage dashboard with React.js and Chart.js to track SLA breaches.');
    if(has(/\b(streamlit|dashboard)\b/))return describe('infosys');
    if(has(/\b(languages?|programming|code in|knows? java|javascript|coding skills?)\b/) && !has(/language model/))return describe('languages');
    if(has(/ai (coding |development )?(tools?|assistants?)|chatgpt|windsurf|claude|copilot|gemini|cursor/))return describe('ai');
    if(evaluating) return result('testing',['testing','deloitte','triage'],descriptions.testing+' At Deloitte he verified automation outputs. For Smart Ticket Triage he tested API behavior and compared agent decisions against human classifications.');
    if(has(/\b(ai|agentic|agents?|llms?|genai|ml)\b/) && !has(/skills|stack/))
      return result('triage',['ai','triage','aarogya'],'Nikhil built a multi-agent system to classify and route support tickets. He also worked with trained scikit-learn models for symptom-based risk prediction in Aarogya AI.');
    if(has(/\b(backend|rest|restful|apis?|flask|microservices?|frameworks?)\b/))return describe('backend');
    if(has(/sql|databases?|postgres|mysql|rdbms/))return describe('database');
    if(has(/\b(dsa|algorithms?|structures?|oop|dbms|core cs|fundamentals)\b/))return describe('core');
    if(has(/\b(java|c)\b/))return describe('languages');
    if(has(/\b(git|colab)\b/))return describe('tools');
    if(has(/\b(tools?|platforms?)\b/)&&!has(/skills/))return describe('tools');
    if(has(/\b(skills?|stack|tech|technical|technologies|abilities|expertise|competenc\w*)\b|what .*know/))
      return result('skills',['languages','ai','testing','backend','database','tools'],descriptions.languages+'\n\nHe works with multi-agent AI, prompt engineering, Flask, REST APIs, PostgreSQL and Docker. His QA work spans unit tests, integration tests, debugging and test automation.',[['Explore skills','#skills']]);
    if(projects)return result('projects',['triage','aarogya','infosys'],'Smart Ticket Triage routes support requests using AI.\n\nAarogya AI estimates disease risk from symptoms.\n\nClimateScope visualizes climate data for 50+ countries across nine dashboard modules.',[['View projects','#work']]);
    if(has(/\b(bio|intro|introduce|introduction|profile|overview|summary|summarize|summarise|background|about him|about yourself|about nikhil|who is|who s|who are|yourself|pitch|everything)\b|^(nikhil|nikhil simha|obulasetty nikhil simha)$/))
      return result('summary',['profile','education','deloitte','hack'],descriptions.summary+' He reached the top 10 nationally at Deloitte HackSplosion and went on to intern at Deloitte.');
    // Unanticipated topics must have actual evidence in the document.
    const terms=tokens(q);
    if(!terms.some(t=>vocab.has(t))||ranked[0].score<2.4)return unknown();
    const best=ranked[0].id;
    if(best==='profile')return unknown();
    const facts=raw(best).split(/●|(?<=\.) /).filter(s=>s.length>22);
    const count=s=>tokens(s).filter(w=>terms.includes(w)).length;
    const hit=facts.sort((a,b)=>count(b)-count(a))[0];
    if(!hit||!count(hit))return unknown();
    return result(best,[best],sources[best].label+' · '+hit.trim());
  }
  return {query,rank,sources,initial};
})();
