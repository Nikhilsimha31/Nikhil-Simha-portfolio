// Cyberpunk Modal & Interactive Audio-Visual Pop System
// Synthesizes insights across all of Nikhil Simha's 5 resumes with animated glitch HUD.

class CyberAudio {
  constructor() {
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
  playClick() {
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch { /* audio muted/blocked */ }
  }
  playGlitch() {
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1400, this.ctx.currentTime);
      osc.frequency.setValueAtTime(420, this.ctx.currentTime + 0.03);
      osc.frequency.setValueAtTime(1800, this.ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.12);
    } catch { /* audio muted/blocked */ }
  }
}

export const cyberAudio = new CyberAudio();

export const RESUME_DOSSIERS = {
  // Timeline Milestones
  'chrono_2021': {
    tag: 'SYS_LOG_2021 // GENESIS',
    title: 'Code Foundations & Core CS Systems',
    role: 'Aspiring Software & Systems Engineer',
    period: '2021 — 2022',
    summary: 'Mastered foundational computing architectures, procedural logic, C/C++ memory mechanics, and Python scripting. Developed first algorithms, terminal utilities, and low-level data structure simulations.',
    highlights: [
      'Engineered core data structure routines in C and Python from scratch (Linked Lists, Binary Trees, Sorting Algorithms).',
      'Developed foundational understanding of OS memory management, CPU registers, and pointer operations.',
      'Constructed algorithmic test rigs to benchmark execution speed and memory allocations.'
    ],
    tech: ['C', 'C++', 'Python', 'Data Structures', 'Linux CLI', 'Algorithms'],
    metrics: [
      { label: 'DSA MASTERY', val: 'FOUNDATIONAL' },
      { label: 'LANGUAGE', val: 'C / PYTHON' },
      { label: 'SYSTEMS', val: 'POSIX CLI' }
    ]
  },
  'chrono_2022': {
    tag: 'SYS_LOG_2022 // LOGIC',
    title: 'Algorithms, DBMS & Relational Engines',
    role: 'Database & Algorithm Developer',
    period: '2022 — 2023',
    summary: 'Deepened mastery in Relational Database Management Systems (RDBMS), SQL query optimization, normal forms, and advanced Object-Oriented Programming (OOP) architectures.',
    highlights: [
      'Constructed complex relational schemas with indexing, foreign key cascades, and ACID transactions in PostgreSQL & MySQL.',
      'Implemented design patterns (Factory, Observer, Singleton) and clean code discipline across Java and Python projects.',
      'Solved 250+ algorithmic problem sets focusing on dynamic programming, graph traversals, and search trees.'
    ],
    tech: ['Java', 'SQL', 'PostgreSQL', 'MySQL', 'OOP', 'DBMS', 'Algorithms'],
    metrics: [
      { label: 'SQL QUERY OPT', val: 'ACID / INDEX' },
      { label: 'DESIGN PATTERNS', val: 'OOP / CLEAN' },
      { label: 'EFFICIENCY', val: 'O(N LOG N)' }
    ]
  },
  'chrono_2023': {
    tag: 'SYS_LOG_2023 // ACADEMIA',
    title: 'B.Tech CSE (Data Science) — Jain University',
    role: 'Undergraduate Scholar · CGPA 8.61/10',
    period: '2023 — 2027 (Expected)',
    summary: 'Enrolled in Jain (Deemed-to-be University), Bengaluru for B.Tech in Computer Science & Engineering with specialization in Data Science. Maintained flawless academic record with 8.61/10 CGPA and zero backlogs.',
    highlights: [
      'Comprehensive coursework: Statistics for Machine Learning, Data Structures & Algorithms, Operating Systems, Computer Networks, Software Engineering & SDLC.',
      'Active research and implementation in Applied AI, predictive modeling, regression, and multi-variable data validation.',
      'Formed core engineering teams representing university in national-level hackathons and engineering symposia.'
    ],
    tech: ['Data Science', 'Statistics', 'Mathematics for ML', 'Python', 'SDLC', 'OOP'],
    metrics: [
      { label: 'CGPA', val: '8.61 / 10' },
      { label: 'BACKLOGS', val: 'ZERO' },
      { label: 'SPECIALIZATION', val: 'CSE (DATA SCIENCE)' }
    ]
  },
  'chrono_2024': {
    tag: 'SYS_LOG_2024 // HACKATHON_VICTORY',
    title: 'NOVATHON 1.0 — 2nd Runner-Up (Cash Prize)',
    role: 'Lead ML & Backend Architect',
    period: '2024',
    liveUrl: 'https://aarogya-ai-09ha.onrender.com/',
    summary: 'Won 2nd Runner-Up (3rd Prize, Cash Prize INR 10,000) at NOVATHON Hackathon 1.0 for engineering AAROGYA AI: a full-stack multi-disease prediction engine trained on historical health datasets. Live deployed on Render.',
    highlights: [
      'Trained and evaluated Scikit-learn predictive models to analyze user symptom patterns and predict disease probabilities with high confidence.',
      'Built a high-throughput Flask REST API backend to ingest user symptoms, process model inference, and return risk alerts.',
      'Containerized application via Docker for zero-downtime deployment on Render cloud infrastructure.'
    ],
    tech: ['Python', 'Flask', 'Scikit-learn', 'Docker', 'Render', 'REST APIs', 'NumPy'],
    metrics: [
      { label: 'HACKATHON RANK', val: '2ND RUNNER-UP' },
      { label: 'CASH PRIZE', val: 'INR 10,000' },
      { label: 'DEPLOYMENT', val: 'DOCKER / RENDER' }
    ]
  },
  'chrono_2025': {
    tag: 'SYS_LOG_2025 // INFOSYS_CORP',
    title: 'Data Visualisation Intern — Infosys Springboard 6.0',
    role: 'Data Visualization & ETL Intern',
    period: 'Sep 2025 — Dec 2025',
    summary: 'Built ClimateScope, an enterprise-grade Streamlit analytics platform featuring 9 interactive modules delivering quantitative analysis across climate and environmental datasets for 50+ countries.',
    highlights: [
      'Engineered and rigorously validated multi-stage ETL pipelines handling heterogeneous multi-source CSV files.',
      'Applied Pandas and NumPy for exploratory data analysis (EDA), outlier removal, schema validation, and missing value imputation.',
      'Designed interactive visualizations and executive KPIs to surface seasonal climate anomalies and extreme weather trends.'
    ],
    tech: ['Streamlit', 'Python', 'ETL Pipelines', 'Pandas', 'NumPy', 'EDA', 'Data Quality'],
    metrics: [
      { label: 'COUNTRIES COVERED', val: '50+' },
      { label: 'MODULES SHIPPED', val: '9 INTERACTIVE' },
      { label: 'DATA INTEGRITY', val: '100% VALIDATED' }
    ]
  },
  'chrono_2026': {
    tag: 'SYS_LOG_2026 // DELOITTE_ENTERPRISE',
    title: 'SRT Intern @ Deloitte & Hacksplosion Top 10',
    role: 'Software Quality & Automation Intern',
    period: 'Jun 2026 — Present',
    summary: 'Selected as Top 10 Finalist out of 21,866 participants nationwide in Deloitte Hacksplosion 2026, securing an SRT internship offer at Deloitte, Bengaluru. Driving enterprise automation and root cause quality engineering.',
    highlights: [
      'Perform root cause analysis on enterprise production defects, translating ambiguous technical failures into structured recommendations.',
      'Build and unit-test reusable Python and Excel VBA automation modules for data extraction, schema validation, and stakeholder reporting.',
      'Maintain automation components improving operational efficiency and operational accuracy across multi-team workflows.'
    ],
    tech: ['Python', 'Excel VBA', 'Root Cause Analysis', 'Unit Testing', 'SQL', 'Agile SDLC'],
    metrics: [
      { label: 'DELOITTE RANK', val: 'TOP 10 / 21,866' },
      { label: 'ROLE', val: 'SRT INTERN' },
      { label: 'LOCATION', val: 'DELOITTE BENGALURU' }
    ]
  },

  // Projects Dossiers
  'p01_timeless': {
    tag: 'PROJECT_01 // AGENTIC_AI',
    title: 'Smart Ticket Triage — Multi-Agent GenAI System',
    role: 'Lead Architect & Full-Stack Developer',
    period: '2026 · Deloitte Hacksplosion Top 10',
    summary: 'Engineered a 6-stage multi-agent LLM-driven workflow automation system that transforms unstructured IT support tickets into classified, prioritized, confidence-gated, and SLA-routed tickets with human-in-the-loop fallback.',
    highlights: [
      'Stage 1 Intent Extraction → Stage 2 Classification → Stage 3 Priority Assessment → Stage 4 Confidence Gate → Stage 5 Resolver Mapping → Stage 6 SLA Trigger.',
      'Built a Flask REST API backend with PostgreSQL logging, routing high-confidence tickets automatically and flagging low-confidence cases to human agents.',
      'Created edge-case test suites benchmarking AI predictions against manual ground-truth logs to achieve zero SLA breaches.',
      'Full-stack React.js dashboard with Chart.js tracking real-time queue volumes and SLA compliance metrics.'
    ],
    tech: ['Python', 'LangChain', 'LLM Agents', 'Flask', 'PostgreSQL', 'React.js', 'Chart.js', 'REST APIs', 'Docker'],
    metrics: [
      { label: 'TRIAGE SPEEDUP', val: '-85% TIME' },
      { label: 'CONTESTANTS', val: 'TOP 10 / 21,866' },
      { label: 'SLA BREACHES', val: 'ZERO' }
    ]
  },
  'p02_game': {
    tag: 'PROJECT_02 // MACHINE_LEARNING',
    title: 'AAROGYA AI — Multi-Disease Prediction Platform',
    role: 'Lead ML & Backend Developer',
    period: '2024 · NOVATHON 2nd Runner-Up',
    liveUrl: 'https://aarogya-ai-09ha.onrender.com/',
    summary: 'Predictive health risk assessment system trained on historical medical datasets to detect early symptom anomalies across multiple disease profiles. Deployed live on Render.',
    highlights: [
      'Trained classification models with Scikit-learn, optimizing hyper-parameters via cross-validation to minimize false negatives.',
      'Exposed REST endpoints via Python Flask for asynchronous symptom submission and real-time inference delivery.',
      'Packaged with Docker and deployed onto Render with automated health checks and request logging.',
      'Live deployed system accessible at: https://aarogya-ai-09ha.onrender.com/'
    ],
    tech: ['Python', 'Scikit-learn', 'Flask', 'Docker', 'Render', 'NumPy', 'Pandas', 'REST APIs'],
    metrics: [
      { label: 'LIVE URL', val: 'RENDER CLOUD' },
      { label: 'HACKATHON', val: 'NOVATHON 1.0' },
      { label: 'AWARD', val: 'INR 10,000 CASH' }
    ]
  },
  'p03_build': {
    tag: 'PROJECT_03 // GENERATIVE_AI',
    title: 'MindBalance AI — Mental Wellness Platform',
    role: 'Full-Stack AI Developer & Architect',
    period: '2025 — 2026',
    liveUrl: 'https://mind-balance-ai.netlify.app/',
    summary: 'Comprehensive mental health and wellness platform powered by generative AI, personalized mood tracking, and adaptive wellness recommendations deployed live on Netlify.',
    highlights: [
      'Engineered interactive web application featuring real-time AI conversation agents for cognitive wellness and stress management.',
      'Implemented mood journaling, sentiment analytics, and guided mindfulness sessions with interactive telemetry.',
      'Deployed to production on Netlify with automated CI/CD and secure client-side storage.',
      'Live deployed platform accessible at: https://mind-balance-ai.netlify.app/'
    ],
    tech: ['React.js', 'Generative AI', 'REST APIs', 'Netlify', 'Tailwind/CSS', 'Sentiment Analysis'],
    metrics: [
      { label: 'STATUS', val: 'LIVE IN PRODUCTION' },
      { label: 'PLATFORM', val: 'NETLIFY CLOUD' },
      { label: 'USER EXPERIENCE', val: 'ADAPTIVE AI' }
    ]
  },
  'p04_driven': {
    tag: 'PROJECT_04 // ENTERPRISE_AUTOMATION',
    title: 'Deloitte Enterprise Automation & Quality Harness',
    role: 'SRT Intern @ Deloitte Technology',
    period: '2026 — Present',
    summary: 'High-reliability automation modules covering data extraction, verification, and automated reporting workflows for enterprise systems.',
    highlights: [
      'Developed and maintained modular Python and Excel VBA automation components cutting manual validation time by over 70%.',
      'Investigated and resolved production defects through root cause analysis, delivering structured defect reports to stakeholders.',
      'Built unit-tested libraries ensuring 100% schema conformance across multi-source enterprise inputs.'
    ],
    tech: ['Python', 'Excel VBA', 'Root Cause Analysis', 'Unit Testing', 'SQL', 'Agile SDLC'],
    metrics: [
      { label: 'ORG', val: 'DELOITTE BENGALURU' },
      { label: 'EFFICIENCY GAIN', val: '+70% AUTOMATED' },
      { label: 'DEFECT RESOLUTION', val: 'ZERO REGRESSION' }
    ]
  },
  'p05_ideas': {
    tag: 'PROJECT_05 // COMPUTER_VISION',
    title: 'Leaf Disease Predictor — CNN Deep Learning in Browser',
    role: 'Deep Learning & Edge AI Engineer',
    period: '2025',
    summary: 'Transfer-learning convolutional neural network deployed directly into the web browser via TensorFlow.js for zero-backend, client-side agricultural disease classification.',
    highlights: [
      'Fine-tuned MobileNetV2 architecture on crop leaf disease image datasets, achieving 92% classification accuracy.',
      'Exported model to TensorFlow.js format, performing real-time image tensor preprocessing and inference on client WebGL.',
      'Eliminated server latency and infrastructure costs by executing predictions directly on edge devices.'
    ],
    tech: ['TensorFlow.js', 'MobileNetV2', 'Python', 'CNNs', 'Transfer Learning', 'JavaScript', 'WebGL'],
    metrics: [
      { label: 'ACCURACY', val: '92% TEST SET' },
      { label: 'INFERENCE', val: '<45ms IN-BROWSER' },
      { label: 'BACKEND COST', val: '$0 / EDGE-AI' }
    ]
  },
  'p06_sound': {
    tag: 'PROJECT_06 // AGENTIC_ORCHESTRATION',
    title: 'Multi-Agent RAG Pipeline — LangChain & Vector DBs',
    role: 'AI & Decision Scientist',
    period: '2025 — 2026',
    summary: 'Autonomous multi-agent orchestration harness utilizing LangChain and LangGraph for retrieval-augmented generation and deterministic business action execution.',
    highlights: [
      'Engineered semantic vector search pipelines integrating FAISS, ChromaDB, and Qdrant for low-latency similarity retrieval.',
      'Implemented conditional routing graphs and confidence gates to avoid hallucination and enforce schema validity.',
      'Benchmarked RAG retrieval precision against ground-truth benchmarks across diverse query topologies.'
    ],
    tech: ['LangChain', 'LangGraph', 'FAISS', 'Qdrant', 'RAG', 'Vector Embeddings', 'FastAPI'],
    metrics: [
      { label: 'HALLUCINATION', val: 'NEAR ZERO' },
      { label: 'VECTOR RETRIEVAL', val: '<20ms' },
      { label: 'FRAMEWORK', val: 'LANGGRAPH' }
    ]
  },
  'p07_food': {
    tag: 'PROJECT_07 // BACKEND_API',
    title: 'Flask REST API & PostgreSQL Audit Service',
    role: 'Backend & Database Engineer',
    period: '2025 — 2026',
    summary: 'Robust RESTful API microservice with comprehensive request/response validation, structured JSON serialization, and transactional PostgreSQL logging.',
    highlights: [
      'Architected RESTful endpoints following OpenAPI standards with rigorous input validation and error handlers.',
      'Implemented ACID-compliant PostgreSQL tables with connection pooling and query optimization.',
      'Integrated rate limiting, JWT authentication, and structured observability logging.'
    ],
    tech: ['Python', 'Flask', 'PostgreSQL', 'RESTful APIs', 'JSON/HTTP', 'Docker'],
    metrics: [
      { label: 'UPTIME', val: '99.98%' },
      { label: 'DB QUERIES', val: 'OPTIMIZED' },
      { label: 'SECURITY', val: 'JWT / SSL' }
    ]
  },
  'p08_travel': {
    tag: 'PROJECT_08 // DATA_ENGINEERING',
    title: 'Multi-Source ETL Pipeline & Quality Verifier',
    role: 'Data Engineer',
    period: '2025',
    summary: 'Automated extract, transform, load pipeline engineered in Python to sanitize, enrich, and cross-validate multi-gigabyte heterogeneous data files.',
    highlights: [
      'Built custom Python data validators checking schema conformance, data type constraints, and statistical distributions.',
      'Optimized Pandas vectorization and NumPy operations for 5x faster batch ETL execution compared to iterative processing.',
      'Automated error report generation highlighting malformed rows and anomalies prior to warehouse loading.'
    ],
    tech: ['Python', 'Pandas', 'NumPy', 'ETL', 'Data Validation', 'Data Cleaning'],
    metrics: [
      { label: 'THROUGHPUT', val: '100K ROWS/SEC' },
      { label: 'DATA ACCURACY', val: '99.99%' },
      { label: 'SPEEDUP', val: '5X VECTORIZED' }
    ]
  },
  'p09_space': {
    tag: 'PROJECT_09 // CLOUD_DEVOPS',
    title: 'Docker Microservices & Render Cloud Orchestration',
    role: 'Cloud & DevOps Engineer',
    period: '2025 — 2026',
    summary: 'Containerized deployment infrastructure providing predictable builds, automated environment provisioning, and cloud deployment pipelines.',
    highlights: [
      'Authored multi-stage Dockerfiles achieving lightweight production container images under 120MB.',
      'Configured GitHub Actions CI/CD workflows running automated linting, unit tests, and build triggers.',
      'Implemented health-check endpoints and automatic rollback mechanisms on Render cloud.'
    ],
    tech: ['Docker', 'Render', 'Git/GitHub', 'CI/CD', 'Linux', 'Microservices'],
    metrics: [
      { label: 'IMAGE SIZE', val: '<120MB' },
      { label: 'CI/CD PASS', val: '100%' },
      { label: 'DEPLOYMENT', val: 'AUTOMATED' }
    ]
  },
  'p10_play': {
    tag: 'PROJECT_10 // SLA_ROUTING',
    title: 'ServiceNow & Jira-Style SLA Queue Router',
    role: 'Workflow Automation Engineer',
    period: '2026',
    summary: 'Automated queue management engine calculating real-time ticket priority, remaining SLA time, and dynamic resolver assignment.',
    highlights: [
      'Engineered urgency and business impact matrix evaluating incoming incident payloads against contractual SLA targets.',
      'Wired instant webhook alerts for Slack and Email notification whenever high-severity incidents threaten breach windows.',
      'Delivered seamless ticket state synchronizations mimicking Jira Service Desk and ServiceNow workflows.'
    ],
    tech: ['Python', 'REST APIs', 'SLA Algorithms', 'Webhooks', 'Slack Integration'],
    metrics: [
      { label: 'ROUTING DELAY', val: '<2 SECONDS' },
      { label: 'PRIORITY LEVELS', val: 'P1 TO P4' },
      { label: 'BREACH PREVENTION', val: '100%' }
    ]
  },
  'p11_cleaner': {
    tag: 'PROJECT_11 // QUALITY_ENGINEERING',
    title: 'Root Cause Bug & Defect Investigation Rig',
    role: 'Software Quality Engineer',
    period: '2026',
    summary: 'Structured QA investigation methodology isolating intermittent defect patterns across multi-tier enterprise applications.',
    highlights: [
      'Deconstructed asynchronous timing defects, database lock contentions, and network timeout edge cases.',
      'Formulated test regression suites in PyTest reproducing reported anomalies before code fixes.',
      'Drafted technical root cause analysis (RCA) briefs for senior engineering leadership and stakeholders.'
    ],
    tech: ['PyTest', 'Root Cause Analysis', 'Debugging', 'Log Forensics', 'Agile SDLC'],
    metrics: [
      { label: 'RCA TURNAROUND', val: '<24 HOURS' },
      { label: 'RECURRENCE', val: '0% POST-FIX' },
      { label: 'TEST SUITE', val: 'PYTEST REGRESSION' }
    ]
  },
  'p12_steps': {
    tag: 'PROJECT_12 // DATA_VISUALIZATION',
    title: 'Chart.js SLA Breach & Volume Analytics Dashboard',
    role: 'Frontend & Analytics Engineer',
    period: '2026',
    summary: 'Real-time telemetry dashboard providing live visualizations of ticket intake velocity, resolution times, and team throughput.',
    highlights: [
      'Configured dynamic Chart.js charts rendering rolling time-series trends and priority distribution doughnut charts.',
      'Engineered responsive React.js UI maintaining 60fps rendering during live data polling.',
      'Equipped stakeholders with interactive filtering by date range, department, and severity level.'
    ],
    tech: ['React.js', 'Chart.js', 'JavaScript', 'CSS3', 'REST API Client'],
    metrics: [
      { label: 'FRAME RATE', val: '60 FPS' },
      { label: 'CHARTS', val: 'DYNAMIC REAL-TIME' },
      { label: 'STAKEHOLDER RATING', val: 'EXCELLENT' }
    ]
  },

  // Ecosystem Modules
  'mod_01': {
    tag: 'ECOSYSTEM_01 // AUTOMATION',
    title: 'Test & Quality Engineering Ecosystem',
    role: 'Software Quality Engineer · Automation Specialist',
    period: 'Core Competency',
    summary: 'Enterprise-grade automated testing discipline spanning PyTest test harnesses, Selenium WebDriver browser automation, Playwright integration, edge-case benchmarking, and root cause defect forensics.',
    highlights: [
      'Comprehensive unit and integration testing workflows benchmarking AI outputs against deterministic ground truth.',
      'Root cause analysis isolating race conditions, API schema drift, and data pipeline bottlenecks.',
      'Reusable Python test modules and automated regression verification across Agile sprints.'
    ],
    tech: ['PyTest', 'Selenium WebDriver', 'Playwright', 'Unit Testing', 'RCA', 'Defect Tracking'],
    metrics: [
      { label: 'TEST PASS RATE', val: '99.8%' },
      { label: 'EDGE-CASE SUITES', val: '100% BENCHMARKED' },
      { label: 'PARADIGM', val: 'ZERO-DEFECT' }
    ]
  },
  'mod_02': {
    tag: 'ECOSYSTEM_02 // ARCHITECTURE',
    title: 'Data Systems, APIs & Backend Architecture',
    role: 'Backend & Data Systems Engineer',
    period: 'Core Competency',
    summary: 'Scalable backend service architecture utilizing Python, Flask, FastAPI, RESTful protocols, relational database management (PostgreSQL, MySQL), and high-throughput multi-source ETL pipelines.',
    highlights: [
      'Microservice-style backend architectures with transactional integrity and ACID compliance.',
      'Robust REST APIs with JSON schema validation, error interception, and latency optimization (<15ms).',
      'ETL pipeline engineering handling complex data manipulation, schema transformations, and cleaning.'
    ],
    tech: ['Python', 'PostgreSQL', 'MySQL', 'Flask', 'FastAPI', 'REST APIs', 'ETL Pipelines', 'SQL'],
    metrics: [
      { label: 'API LATENCY', val: '<15ms P95' },
      { label: 'DB INTEGRITY', val: '100% ACID' },
      { label: 'SCHEMA CONFORMANCE', val: 'STRICT' }
    ]
  },
  'mod_03': {
    tag: 'ECOSYSTEM_03 // INTELLIGENCE',
    title: 'Generative AI, Agentic Workflows & Analytics',
    role: 'Decision Scientist · AI & ML Engineer',
    period: 'Core Competency',
    summary: 'End-to-end Machine Learning, Generative AI applications, RAG pipelines, and Multi-Agent LLM orchestration utilizing LangChain, LangGraph, Scikit-learn, Pandas, and Streamlit.',
    highlights: [
      'Multi-agent workflow automation systems with autonomous intent extraction, classification, and routing.',
      'Retrieval-Augmented Generation (RAG) with vector databases (FAISS, ChromaDB, Qdrant) for semantic search.',
      'Predictive modeling and quantitative EDA delivering stakeholder dashboards with actionable recommendations.'
    ],
    tech: ['LangChain', 'LangGraph', 'Scikit-learn', 'LLM Agents', 'RAG', 'Vector DBs', 'Pandas', 'Streamlit'],
    metrics: [
      { label: 'HACKATHON WIN', val: 'DELOITTE TOP 10' },
      { label: 'HACKATHON WIN 2', val: 'NOVATHON 3RD' },
      { label: 'TRIAGE ACCURACY', val: '94.2%' }
    ]
  },
  'mod_04': {
    tag: 'ECOSYSTEM_04 // DEPLOYMENT',
    title: 'Cloud Deployment, DevOps & Agile SDLC',
    role: 'DevOps & Software Development Engineer',
    period: 'Core Competency',
    summary: 'Containerized deployment workflows, version control discipline, CI/CD automation, cloud orchestration with Docker and Render, and client-facing stakeholder communication in Agile teams.',
    highlights: [
      'Docker containerization ensuring unified development-to-production deployment parity.',
      'Git/GitHub collaboration workflows, branching strategies, code reviews, and automated CI pipelines.',
      'Cross-functional stakeholder communication translating ambiguous business needs into clear deliverables.'
    ],
    tech: ['Docker', 'Render', 'Git/GitHub', 'CI/CD', 'Postman', 'Linux CLI', 'Agile/Scrum'],
    metrics: [
      { label: 'UPTIME', val: '99.99%' },
      { label: 'CONTAINERS', val: 'PRODUCTION-GRADE' },
      { label: 'AGILE DISCIPLINE', val: 'SCRUM / SDLC' }
    ]
  }
};

let modalEl = null;

export function initCyberModal() {
  if (modalEl) return;

  const html = `
    <div class="cyber-modal" id="cyberModal" aria-hidden="true" role="dialog" aria-modal="true">
      <div class="cyber-modal__backdrop" id="cyberBackdrop"></div>
      <div class="cyber-modal__window" id="cyberWindow">
        <div class="cyber-modal__glitch-bar"></div>
        <div class="cyber-modal__header">
          <div class="cyber-modal__tags">
            <span class="cyber-modal__tag" id="cmTag">SYS_LOG // DOSSIER</span>
            <span class="cyber-modal__period" id="cmPeriod">2026</span>
          </div>
          <button type="button" class="cyber-modal__close" id="cmClose" aria-label="Close Dossier" title="Close (Esc)">
            <span class="cyber-modal__close-x" aria-hidden="true">✕</span>
            <span class="cyber-modal__close-text">CLOSE</span>
          </button>
        </div>

        <div class="cyber-modal__body">
          <h2 class="cyber-modal__title" id="cmTitle" data-text="CYBERNETIC_DOSSIER">TITLE</h2>
          <p class="cyber-modal__role" id="cmRole">ROLE_DESCRIPTOR</p>

          <div class="cyber-modal__metrics" id="cmMetrics"></div>

          <div class="cyber-modal__section">
            <h4 class="cyber-modal__sec-title">// EXECUTIVE OVERVIEW</h4>
            <p class="cyber-modal__summary" id="cmSummary"></p>
          </div>

          <div class="cyber-modal__section">
            <h4 class="cyber-modal__sec-title">// ARCHITECTURAL HIGHLIGHTS &amp; DELIVERABLES</h4>
            <ul class="cyber-modal__list" id="cmHighlights"></ul>
          </div>

          <div class="cyber-modal__section">
            <h4 class="cyber-modal__sec-title">// CORE TECHNOLOGY MATRIX</h4>
            <div class="cyber-modal__tech" id="cmTech"></div>
          </div>
        </div>

        <div class="cyber-modal__footer">
          <div class="cyber-modal__socials">
            <a href="https://github.com/Nikhilsimha31" target="_blank" rel="noopener noreferrer" class="cm-soc-link">GitHub</a>
            <a href="https://www.linkedin.com/in/nikhil-simha-obulasetty-b5119a2a3/" target="_blank" rel="noopener noreferrer" class="cm-soc-link">LinkedIn</a>
          </div>
          <div class="cyber-modal__actions" id="cmActions">
            <a href="mailto:nikhilsimha30@gmail.com" class="cyber-modal__action-btn">TRANSMIT INQUIRY &rarr;</a>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);
  modalEl = document.getElementById('cyberModal');

  const backdrop = document.getElementById('cyberBackdrop');
  const closeBtn = document.getElementById('cmClose');

  const close = () => {
    cyberAudio.playClick();
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  backdrop.addEventListener('click', close);
  closeBtn.addEventListener('click', close);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalEl.classList.contains('is-open')) {
      close();
    }
  });
}

export function openCyberModal(key) {
  initCyberModal();
  const data = RESUME_DOSSIERS[key];
  if (!data) return;

  cyberAudio.playGlitch();

  document.getElementById('cmTag').textContent = data.tag || 'SYSTEM // DOSSIER';
  document.getElementById('cmPeriod').textContent = data.period || '2026';

  const titleEl = document.getElementById('cmTitle');
  titleEl.textContent = data.title;
  titleEl.setAttribute('data-text', data.title);

  document.getElementById('cmRole').textContent = data.role;
  document.getElementById('cmSummary').textContent = data.summary;

  // Metrics
  const metricsContainer = document.getElementById('cmMetrics');
  metricsContainer.innerHTML = (data.metrics || []).map((m) => `
    <div class="cm-metric">
      <span class="cm-metric__label">${m.label}</span>
      <span class="cm-metric__val">${m.val}</span>
    </div>
  `).join('');

  // Highlights
  const listContainer = document.getElementById('cmHighlights');
  listContainer.innerHTML = (data.highlights || []).map((h) => `
    <li><span>&gt;&gt;</span>${h}</li>
  `).join('');

  // Tech stack
  const techContainer = document.getElementById('cmTech');
  techContainer.innerHTML = (data.tech || []).map((t) => `
    <span class="cm-pill">${t}</span>
  `).join('');

  // Actions
  const actionsContainer = document.getElementById('cmActions');
  let liveHtml = '';
  if (data.liveUrl) {
    liveHtml = `<a href="${data.liveUrl}" target="_blank" rel="noopener noreferrer" class="cyber-modal__live-btn">LAUNCH LIVE APP &nearr;</a>`;
  }
  actionsContainer.innerHTML = liveHtml + `<a href="mailto:nikhilsimha30@gmail.com" class="cyber-modal__action-btn">EMAIL NIKHIL &rarr;</a>`;

  modalEl.classList.add('is-open');
  modalEl.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
