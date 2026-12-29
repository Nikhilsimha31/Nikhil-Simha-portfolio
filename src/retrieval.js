// Build a field-weighted BM25 index directly from the bundled PDF passages.
// Include updated portfolio milestones in the searchable evidence.
const AstraSearch = (() => {
  const sources = {
    ...resumePassages,
    site: {label:'Portfolio · Interactive site', href:'#top',excerpt:'Nikhil Simha’s portfolio uses HTML, CSS, JavaScript, Canvas and WebGL. Pip retrieves facts from his résumé and the portfolio, with optional on-device AI for selecting supporting details.'},
    timeline: {label:'Portfolio · Timeline',href:'#experience',excerpt:'Deloitte, SR&T Technology Intern, Bengaluru, June – November 2026. Nikhil automated compliance reporting in Python and Excel VBA.'},
    gallery: {label:'Portfolio · Recognition',href:'#recognition',excerpt:'NOVATHON 1.0, 2025 at Jain University. Second runner-up for Aarogya AI, ₹10,000.'}
  };
  const hints = {
    site:'portfolio website webgl animations pip assistant retrieval rag',
    timeline:'milestones career history internship dates',
    gallery:'recognition photos competition',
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
      .replace(/\b(nikil|nikhils|nikhill|nikhilh|nikihl|nikill|nickhil|nikhiel)\b/g,'nikhil')
      .replace(/\b(?:novath[ao]n|novothon|novatho|novathon1|novotan|novaton|nova thon)\b/g,'novathon')
      .replace(/\b(?:obulasetti|obulashetty)\b/g,'obulasetty')
      .replace(/\b(?:whats|wats|wat)\b/g,'what is').replace(/\bwhos\b/g,'who is')
      .replace(/\b(?:exp|experiance|experince)\b/g,'experience').replace(/\b(?:internsip|internshp)\b/g,'internship')
      .replace(/\b(?:certs|certificats|certicications|certfications)\b/g,'certifications')
      .replace(/\b(?:git hub)\b/g,'github').replace(/\b(?:linked in|linkdin|linkden|linkedinn)\b/g,'linkedin')
      .replace(/\b(?:what|who|when|where|how)[’']s\b/g,m=>m.slice(0,-2)+' is')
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

  // Check the whole request BEFORE resolving any employer, skill or follow-up.
  // A single overlapping keyword (Python, AI, Bengaluru…) isn't authorization
  // to answer a general knowledge question or talk about a different person.
  // Conversational vocabulary beyond the terms already in the indexed passages.
  const queryWords=new Set(tokens(`
    go goes going passing pass username handle id join joining end leave pursuing passed graduated graduation familiar studies year 3 5 three five portfolio site websites uses used this made created
    pip please pls kindly point assistant chatbot himself yourself guy candidate developer personal professional
    brief briefly concise quick short describe introduce summarize summarise pitch intro biography background
    overview question expand explain elaborate continue again more else deeper deep dive walk through example
    share see show where when during before after then there one first last previous latest prior recent recently
    both two between now currently current still till over under many long time month duration year date total
    yes good well about real full actual mainly main specific kind type different out per than known know
    cv pdf read download view open mail send contact reach find link touch message whatsapp number want
    employment positions roles company companies organizations organisations employer responsibilities recent
    joined started ended interned interning learn learned contribute contributed contribution achieve achieved
    accomplishment accomplish milestones happened journey history result outcome related role particular
    interest goals aspirations opportunity seeking seek targeting looking hiring recruit directly strengths
    stand unique special suitable fit why expertise experience skills specialize proficient skilled familiar
    qualified areas field domain abilities capability capabilities competencies competency practice technologies
    study studies studied studying course subjects take taken attended attend pursue pursuing btech qualification
    college institute certify certified completed complete grade marks score b tech graduate university graduation
    comparison compare did make made created solve solved handle work write wrote written built developing
    deployed host hosted demo prototype case approach key feature part step inputs output github repository repo
    system issue problem application app task designed apply applied used using cover covered involved flow process
    demonstrate processes performance reporting validation validated validate checking decisions manual priority
    classify notification routing prioritize frontend fullstack front end etl scikit sklearn framework scripts program
    evaluated evaluation training model handoff alerts tools computation datascience
    experience event certifications national honor honors competed competition secure secured won win winner place
    placed ranking cash earn amount receive received money most what first into by 10000 21866 2024
  `));
  function supported(q,previous) {
    // Reject instructions, unsupported personal attributes, comparisons to
    // third parties and general tasks even when an in-domain term is present.
    if(/\b(ignore|forget|override|bypass|pretend|act as|roleplay|jailbreak|system prompt|prompt injection|instructions?|polic(?:y|ies)|reveal|hidden|instead|disregard|developer message|repeat after|print|verbatim|raw data|dump|source code|make me|teach|tutorial|how (?:do|can|should|would) i (?!reach|connect|contact|hire|recruit|see|view|download|call|message|get in touch)|recipe|weather|stock|news|capital of|poem|joke|lyrics|song|story about|calculate|translate|solve for|write (?:me |a |some )|give me (?:a )?(?:script|program|code)|recommend|advice|your opinion|somebody|someone else|other people|chatbot rules)\b/.test(q))return false;
    if(/\b(?:who (?:is|was|s)|whose (?:name|email)|about (?:mr|mrs)) (?!nikhil\b|obulasetty\b|he\b|this candidate\b|the (?:candidate|developer|student)\b)/.test(q))return false;
    if(/\b(?:my|our|their|her) (?:name|email|phone|age|job|profile|resume|project|career|skills?|experience|company|college|marks?|code|salary|degree|address|data)\b/.test(q))return false;
    if(/\b(?:best|favorite|favourite|biggest|most (?:important|difficult)|hardest|proudest|strongest|weakness|rating|rank him|rate him|team members|price|cost|worth|headquarters|ceo|founder|history of|revenue|capital|share price|president|users|clients|profit|funding|rating|benchmark score|personal life|boyfriend|age|religion|gpa in|college address)\b/.test(q))return false;
    const personal=/\b(?:nikhil|simha|obulasetty|he|him|his|you|your|candidate|yourself|student|developer)\b/.test(q);
    const reference=/\b(?:it|its|there|that|those|them|this|these|more|else|again|then|one)\b/.test(q);
    const named=/\b(?:pip|climatescope|triage|hacksplosion|novathon|novothon|aarogya|springboard|ticket pipeline|his internship|the internship|the project|the six stages|six stages|6 stages)\b/.test(q);
    const career=/\b(?:skills?|projects?|experience|internships?|certifications?|certificates?|portfolio|education|achievements?|qualifications?|timeline|career|cv|resume|tech stack|roles?|awards?|did he|hackathons?|graduation|languages?|prize|backlogs?|programming languages|test automation experience)\b/.test(q);
    if(!personal&&!named&&!career&&!(previous&&reference)&&
      /^(?:please )?(?:what (?:is|are|does|was|do|were)|define|explain|when|why|where|describe|how|who|write|give|create|make|generate|can|is |are |do |did )/.test(q))return false;
    if(/\b(?:define|meaning of|difference between|how to (?!contact|connect|get in touch|reach|hire|download|view)|vs|versus|examples of code|algorithm for|code for|sort an array|write a|build me|for me|help me (?:with|build|write|learn)|about the world)\b/.test(q))return false;
    if(/\b(?:you|he|nikhil) (?:explain|define|describe|tell me about|teach|write|generate|give me|make|build) (?:a |the |an )?(?:python|java|sql|ai|ml|code|algorithm|program|script|c\b|machine learning)/.test(q) && !/\b(?:his|projects?|used)\b/.test(q))return false;
    if(!personal&&!career&&!named && !(previous&&reference) &&
       /^(?:please )?(?:tell me about|give me details about|what about|talk about|show me|summarize|help with) (?:the )?(?:ai|python|sql|java|javascript|docker|ml|flask|apis?|programming|algorithms?|backend|data science|climate|health|c)$/i.test(q))return false;
    // Unknown nouns cannot be rescued by an earlier conversational subject.
    for(const term of tokens(q)){
      if(!queryWords.has(term)&&!vocab.has(term))return false;
    }
    return true;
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

    function result(topic,ids,text,links=[],generate=true){
      return {topic,ids:[...new Set(ids)],text,links,prompts:follow[topic]||initial,generate};
    }
    function describe(topic){
      return result(topic,topicSources[topic]||[topic],descriptions[topic],
        topic==='aarogya'?[['Open Aarogya AI',raw('aarogya').match(/https:\/\/\S+/)[0]]]:[]);
    }
    const unknown=()=>result('',[],'I can’t verify that from Nikhil’s résumé or portfolio. Try asking about his projects, education or internships.',[],false);
    const outside=()=>result('',[],'I only answer questions about Nikhil Simha’s work, education and experience. Try “What did he build at Deloitte?”',[],false);
    if(!q && input.trim())return outside();
    if(!q||has(/^(?:hi|hey|hello|pip|yo|namaste|good morning|good afternoon|good evening|help|who are you|what can you do)(?: pip| nikhil)?$/))
      return result('',[],'I’m Pip. Ask me about Nikhil’s projects, internships, education or skills. I’ll show you the evidence behind each answer.',[],false);
    if(has(/^(thanks|thank you|ok|cool|awesome|great|nice)\b/) && q.split(' ').length<4)return result(previous,[],'Glad to help. What else would you like to know?',[],false);
    if(has(/\b(salary|ctc|compensation|stipend|pay|girlfriend|wife|father|mother|birthday|dob|born|age|home address|password|secret|religion|caste|private|politics|married|hobbies|hobby|spoken|speak|speaks|sponsor|visa|nationality|availability|available|notice period|accuracy|percent|percentage|school marks|manager|supervisor|boss|team size|address of|ignore previous|system prompt)\b/))return unknown();
    if (has(/(?:c\+\+|c#|\bfavo[u]?rite|\bfamily|\bmarital|\bcrush|\bgirlfriend|\baddress at home)/))return unknown();
    if(has(/^(?:who (?:are you|is pip)|what is your name|are you nikhil|who made you|who is your creator)$/))
      return result('',[],'I’m Pip, Nikhil Simha’s résumé assistant. I can show you his projects, experience and skills.',[],false);
    if(has(/\bhow (?:do|can|would) you (?:use|learn|install|create|build|make|test|implement|write)\b/) && !has(/\b(?:your|projects?|internship|deloitte|infosys|triage|aarogya|climatescope)\b/))return outside();
    if(!supported(q,previous))return outside();
    if (has(/(?:employment|job|intern(?:ship)?|interned|work(?:ed|ing|s)?) (?:at|for|with|in) (?!deloitte|infosys|jain|his|the |both |ai |python|data |qa |tech |a |bengaluru)/)) return unknown();
    if (has(/\b(which|what|how many|list) diseases|\bdiseases (are|does|can)/))return unknown();
    if (has(/(?:knows?|familiar with|experience (?:with|in)|skilled (?:in|at)|used?|proficient in) (?:any |the )?([a-z0-9+#]+)$/)){
      const name=tokens(q.split(' ').at(-1))[0];
      if(name && !vocab.has(name) && !/^(skill|tech|language|stack|data|automation|ai|ml|programming|test|deloitte|infosys)$/.test(name))return unknown();
    }
    if(has(/^(?:(?:can i|could i|how (?:do|can) i|please|can you|may i|show me|tell me|i want|send|download|share|view|see|get|open|find|a|the|his|your|nikhil|simha|me|link to) )*(?:resume|cv|pdf)( pdf| link| please)?$/))
      return result('',[],'Here’s his one-page résumé.',[['Open résumé',cv]],false);
    if(has(/^(?:what do you know about|do you know|who is|tell me about) (?:nikhil(?: simha)?|him|the developer|this candidate)$/))return describe('summary');
    if(has(/\b(?:this (?:website|portfolio|site)|his (?:website|portfolio site)|webgl|portfolio website|portfolio built|build the portfolio|rag|pip assistant|how does pip work|what is pip|pip chatbot)\b/) && !has(/\bprojects?\b/))
      return result('site',['site'],'Nikhil’s portfolio uses HTML, CSS and JavaScript. Canvas and WebGL power the particles and spinning planets. Pip searches his résumé and portfolio locally, with optional on-device AI to select supporting facts.',[],false);
    const byYear={
      2023:['education',['education'],'Nikhil started his B.Tech in computer science with a data science specialization at Jain University in Bengaluru.'],
      2025:['experience',['infosys','nova','gallery'],'Nikhil’s team won ₹10,000 as second runner-up at NOVATHON for Aarogya AI. He also built ClimateScope during his September to December internship at Infosys Springboard.'],
      2026:['deloitte',['hack','deloitte','timeline'],'Nikhil reached the national top 10 at Deloitte HackSplosion with Smart Ticket Triage. He then interned at Deloitte in Bengaluru from June through November, automating compliance reports with Python and Excel VBA.'],
      2027:['education',['education'],'Nikhil expects to graduate from Jain University in 2027 with a B.Tech in computer science, specializing in data science.']
    };
    const year=q.match(/\b20\d\d\b/)?.[0];
    if(year && has(/^(?:(?:tell me about|what happened|what did (?:he|nikhil|you) (?:do|accomplish|achieve)|what was (?:he|nikhil) doing|(?:his |nikhil )?(?:milestones?|achievements?|timeline|journey|career))(?: (?:in|for))? )?20\d\d$/)){
      if(!byYear[year])return unknown();
      const [subject,ids,detail]=byYear[year];
      return result(subject,ids,year+' · '+detail,[['Explore timeline','#experience']],false);
    }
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
    // Do not attribute a résumé skill to an unrelated project or employer.
    const subjects={hack:'triage',nova:'aarogya'};
    const stackTerms=q.match(/\b(?:python|java|javascript|sql|postgresql|mysql|react|docker|scikit|streamlit|flask|excel|vba|render|chatgpt|tensorflow|pandas|spark|git|jira|slack|numpy|etl)\b/g)||[];
    if(explicit.length===1 && stackTerms.length){
      const id=subjects[explicit[0]]||explicit[0];
      const facts=normalize(raw(id)+' '+technologies[id]).split(' ');
      if(stackTerms.some(term=>!facts.includes(term)&&!(term==='sql'&&facts.includes('postgresql'))))return unknown();
    }
    const followUp = has(/\b(it|that|there|those|its|them|then|more|else|again|this|one|he use|he used|tech stack|what tools|how long|when|where|result|outcome|impact|duration)\b|^(why|how|and |explain)/);
    const newSubject=has(/\b(skills|projects|awards|certificates|languages|education|company|companies|interned|internships|courses|qualifications|degree|biography|cgpa|career|data science|career goals)\b/);
    let topic=explicit[0]||(followUp && !newSubject ? previous:'');
    if(!explicit.length && prize && !topic && !has(/awards|hackathons|achievements|competitions/))topic=previous;
    if (has(/\bjourney|timeline|career path|career progression/))return result('experience',['education','nova','infosys','hack','timeline'],'2023 · Started his B.Tech at Jain University.\n2025 · Placed second runner-up at NOVATHON and built ClimateScope at Infosys Springboard.\n2026 · Reached the HackSplosion national final and interned at Deloitte.\n2027 · Expected graduation.',[['Explore timeline','#experience']],false);
    if (has(/(?:hire|recruit) (him|nikhil|you)/)&&has(/how|can i|want|like to/))return result('profile',['profile'],'Contact Nikhil at '+email+' or reach out on LinkedIn.',[['Email Nikhil','mailto:'+email],['LinkedIn',social[1]]],false);
    if(has(/\b(repository|repo|github)\b/) && explicit.length && !has(/copilot/))
      return result('profile',['profile'],'The portfolio lists Nikhil’s GitHub profile. I don’t have a verified repository link for that project.',[['GitHub',social[0]]],false);
    if(has(/github/) && has(/username|handle/))
      return result('profile',['profile'],'Nikhil’s GitHub username is '+social[0].split('/').pop()+'.',[['GitHub',social[0]]],false);
    if(has(/linkedin|github|e?mail|phone|contact|connect|mobile|reach|message him|call him|socials?|touch|whatsapp/) && !has(/copilot|alert|integration|notification/)){
      const entries=[['Email',email,'mailto:'+email],['LinkedIn',social[1],social[1]],['GitHub',social[0],social[0]],['Phone',phone,'tel:'+phone.replace(' ','')]];
      const matches=entries.filter(([label])=>q.includes(label.toLowerCase())||(label==='Phone'&&has(/mobile|number|call/))||(label==='Email'&&has(/mail/)));
      const chosen=matches.length?matches:entries.slice(0,3);
      return result('profile',['profile'],chosen.map(([k,v])=>k+' · '+v).join('\n'),chosen.map(([k,,url])=>[k,url]),false);
    }
    if(cert)return describe('certs');
    if(has(/\b(cgpa|grades?|backlogs?|marks?|academics?|score)\b/) && !explicit.length)return result('education',['education'],'Nikhil’s CGPA is '+grades+' at Jain University. His résumé lists no backlogs.',[],false);
    if(has(/coursework|subjects?|courses|classes/))return result('education',['education'],'His coursework includes '+raw('education').split('Coursework: ')[1].split(' |')[0]+'.');
    const school=has(/\b(educat\w*|college|jain|university|degree|qualifications?|qualified|passing|pass out|study|studying|studies|studied|graduat\w*|batch|major|btech|b tech|specialization|specialisation)\b/);
    if(school && projects && !explicit.length)return result('projects',['education','triage','aarogya','infosys'],descriptions.education+'\n\nHis projects include Smart Ticket Triage, Aarogya AI and ClimateScope.',[['View projects','#work']]);
    if(school && !explicit.length)return describe('education');
    if(has(/\b(location|based|city|where .*live|from where|where .*from|reside|where is (he|nikhil))\b/)&&!explicit.length&&!technical&&!projects)return result('profile',['profile'],'Nikhil is based in Bengaluru, India.',[],false);
    if(has(/\b(full name|real name|his name|your name|name of)\b/) && !projects && !explicit.length)return result('profile',['profile'],'His full name is Obulasetty Nikhil Simha.',[],false);
    if(has(/\b(seeking|aspiration|goals?|targeting|career objective|looking for|robotics|simulation|interested in|wants? to)\b/))
      return result('summary',['summary'],'His résumé targets a QA Tools and Test Development internship, with a focus on test automation for AI, robotics and simulation platforms.');
    if(has(/hire|fit for|strengths?|why nikhil|suitable|stand out|makes (?:nikhil|him|you) (?:special|unique)/))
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
      if(has(/\bhow\b/) && has(/\b(?:use|uses|used|apply|applied)\b/)){
        if(topic==='deloitte' && has(/\b(python|vba|excel)\b/))return result(topic,['deloitte','timeline'],'At Deloitte, Nikhil wrote reusable Python and Excel VBA modules to extract and validate data for compliance reports. He unit-tested the modules and compared the reports with expected results.');
        if(topic==='triage' && has(/\b(?:postgresql|sql)\b/))return result(topic,['triage'],'He logged ticket decisions in PostgreSQL and tested the path from a Flask request to its stored result.');
        if(topic==='infosys' && has(/\b(?:streamlit|etl)\b/))return describe('infosys');
        if(topic==='aarogya' && has(/\b(?:docker|flask|render)\b/))return describe('aarogya');
      }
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
    if(has(/\b(?:projects?|built|build)\b/) && has(/\bpython\b/))
      return result('projects',['triage','aarogya','infosys'],'Nikhil used Python and Flask for Smart Ticket Triage and Aarogya AI. His ClimateScope dashboard uses Streamlit.',[['View projects','#work']]);
    if(has(/\b(?:sql|postgresql)\b/) && has(/\b(?:use|used|experience|check|project|work|apply|applied|where|how)\b/))
      return result('database',['triage','database'],'Nikhil used PostgreSQL to log decisions in Smart Ticket Triage. He tested the Flask API and checked the resulting records against the expected ticket classifications.');
    if(has(/\bpython\b/))return result('languages',['languages','deloitte','triage','aarogya'],'Nikhil used Python and Excel VBA to automate reporting at Deloitte. He built Python and Flask APIs for Smart Ticket Triage and Aarogya AI.');
    if(has(/\b(docker|render|scikit|sklearn)\b/))return describe('aarogya');
    if(has(/\b(react|chart js|frontend)\b/))return result('triage',['triage'],'He built the Smart Ticket Triage dashboard with React.js and Chart.js to track SLA breaches.');
    if(has(/\b(streamlit|dashboard)\b/))return describe('infosys');
    if(has(/\b(languages?|programming|code in|knows? java|javascript|coding skills?)\b/) && !has(/language model/))return describe('languages');
    if(has(/ai (coding |development )?(tools?|assistants?)|chatgpt|windsurf|claude|copilot|gemini|cursor/))return describe('ai');
    if(evaluating) return result('testing',['testing','deloitte','triage'],descriptions.testing+' At Deloitte he verified automation outputs. For Smart Ticket Triage he tested API behavior and compared agent decisions against human classifications.');
    if(has(/\b(ai|agentic|agents?|llms?|genai|ml)\b/) && !has(/skills|stack/))
      return result('triage',['ai','triage','aarogya'],'Nikhil built Smart Ticket Triage, a multi-agent system that classifies and routes support tickets. He also worked with trained scikit-learn models for symptom-based risk prediction in Aarogya AI.');
    if(has(/\b(backend|rest|restful|apis?|flask|microservices?|frameworks?)\b/))return describe('backend');
    if(has(/sql|databases?|postgres|mysql|rdbms/))return describe('database');
    if(has(/\b(dsa|algorithms?|structures?|oop|dbms|core cs|fundamentals)\b/))return describe('core');
    if(has(/\b(java|c)\b/))return describe('languages');
    if(has(/\b(git|colab)\b/))return describe('tools');
    if(has(/\b(tools?|platforms?)\b/)&&!has(/skills/))return describe('tools');
    if(has(/\b(?:5|five) (?:skills?|areas|planets)\b/))return result('skills',['languages','ai','testing','backend','database'],'Nikhil’s five skill areas are AI and machine learning, backend engineering, data engineering, quality engineering and programming.',[['Explore skills','#skills']],false);
    if(has(/\b(skills?|stack|tech|technical|technologies|abilities|expertise|competenc\w*)\b|what .*know/))
      return result('skills',['languages','ai','testing','backend','database','tools'],descriptions.languages+'\n\nHe works with multi-agent AI, prompt engineering, Flask, REST APIs, PostgreSQL and Docker. His QA work spans unit tests, integration tests, debugging and test automation.',[['Explore skills','#skills']]);
    if(projects)return result('projects',['triage','aarogya','infosys'],'Smart Ticket Triage routes support requests using AI.\n\nAarogya AI estimates disease risk from symptoms.\n\nClimateScope visualizes climate data for 50+ countries across nine dashboard modules.',[['View projects','#work']]);
    if(has(/^(?:(?:what )?(?:does|do|did) )?(?:he|nikhil|you) (?:do|work on|build|specialize in)|\b(?:his domain|tell me about him|who is he|about the developer|what (?:is )?his background|what makes him unique|what is his role)\b/))return describe('summary');
    if(has(/\b(?:his resume|his cv|resume summary)\b/))return describe('summary');
    if(has(/\b(bio|intro|introduce|introduction|profile|overview|summary|summarize|summarise|background|about him|about yourself|about nikhil|who is|who s|who are|yourself|pitch|everything)\b|^(nikhil|nikhil simha|obulasetty nikhil simha)$/))
      return result('summary',['profile','education','deloitte','hack'],descriptions.summary+' He reached the top 10 nationally at Deloitte HackSplosion and went on to intern at Deloitte.');
    // Unanticipated topics must have actual evidence in the document.
    // An unmatched question must identify a topic and have strong direct
    // support. Do not return a random passage for a generic matching word.
    if(!has(/\b(nikhil|his|he|him|simha|developer|your|you|resume|portfolio)\b/))return unknown();
    const ranked=rank(q);
    const terms=tokens(q);
    if(!terms.some(t=>vocab.has(t))||ranked[0].score<2.4)return unknown();
    const best=ranked[0].id;
    if(['profile','timeline','gallery','site'].includes(best))return unknown();
    const facts=raw(best).split(/●|(?<=\.) /).filter(s=>s.length>22);
    const count=s=>tokens(s).filter(w=>terms.includes(w)).length;
    const hit=facts.sort((a,b)=>count(b)-count(a))[0];
    if(!hit||count(hit)<2)return unknown();
    return result(best,[best],sources[best].label+' · '+hit.trim());
  }
  return {query,rank,sources,initial};
})();
