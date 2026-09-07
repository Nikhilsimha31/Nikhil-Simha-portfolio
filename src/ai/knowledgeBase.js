// Exhaustive Unified Knowledge Base Profile: Obulasetty Nikhil Simha
// Grounded resume data for the client-side Neural RAG Copilot

export const PROFILE = {
  name: 'Obulasetty Nikhil Simha',
  shortName: 'Nikhil Simha',
  title: 'GenAI Developer · Software Quality Engineer · Data Analyst',
  emails: ['nikhilsimha30@gmail.com', 'nikhilsimha31@gmail.com'],
  location: 'Bengaluru, India (Silicon Valley of India, UTC+05:30)',
  links: {
    github: 'https://github.com/Nikhilsimha31',
    linkedin: 'https://www.linkedin.com/in/nikhil-simha-obulasetty-b5119a2a3/',
    mindBalance: 'https://mind-balance-ai.netlify.app/',
    aarogyaAi: 'https://aarogya-ai-09ha.onrender.com/',
  },
  education: {
    degree: 'B.Tech in Computer Science Engineering (Data Science)',
    institution: 'Jain (Deemed-to-be University), Bengaluru',
    timeline: 'August 2023 – May 2027 (Expected)',
    cgpa: '8.61 / 10.00',
    backlogs: 'Zero Backlogs',
    batch: '2027 Batch',
    coursework: [
      'Data Structures & Algorithms (DSA)',
      'Database Management Systems (DBMS)',
      'Statistics for Machine Learning',
      'Software Engineering & SDLC',
      'Machine Learning',
      'Web Development'
    ]
  }
};

export const CHUNKS = [
  {
    id: 'bio_identity',
    category: 'identity',
    keywords: ['who', 'nikhil', 'about', 'introduction', 'profile', 'summary', 'candidate', 'background', 'overview', 'him'],
    title: 'Candidate Profile & Overview',
    content: `**Obulasetty Nikhil Simha** is a final-year B.Tech CSE (Data Science) student at Jain University, Bengaluru (CGPA 8.61/10, Zero Backlogs). He is a Software Quality Engineer, GenAI Developer, and Data Analyst who turns ambiguous business problems into reliable, data-backed, automated solutions.
- **Current Role**: SRT Intern (Technology) at Deloitte, Bengaluru (June 2026 – Present).
- **Core Focus**: Multi-Agent LLM workflows, RAG architectures, ETL data validation pipelines, and enterprise automation.
- **Top Achievements**: Top-10 Finalist nationally out of 21,866 participants at Deloitte Hacksplosion 2026; 2nd Runner-Up at NOVATHON 1.0 (INR 10,000).
- **Location**: Bengaluru, India | **Email**: nikhilsimha30@gmail.com`
  },
  {
    id: 'target_roles',
    category: 'career',
    keywords: ['role', 'roles', 'hire', 'job', 'position', 'career', 'objective', 'looking', 'target', 'swiggy', 'deloitte', 'cred', 'cargill', 'bnp'],
    title: 'Target Roles & Career Objectives',
    content: `Nikhil is targeting high-impact roles across 4 primary technical specializations:
1. **GenAI / Decision Scientist** (e.g., Swiggy, Ahoum): Aims to build and evaluate real-world GenAI use cases end-to-end, translating ambiguous business problems into shippable AI solutions using RAG, LangChain, and LLM APIs.
2. **Software Development Engineer (SWE) / Backend Engineer** (e.g., BNP Paribas, Cargill): Applies strong CS fundamentals (C/C++, Java, DSA, OOP) to build reliable, scalable microservices and REST APIs in enterprise environments.
3. **Data Analyst / Consulting Analyst** (e.g., FischerJordan): Focuses on turning ambiguous business problems into data-backed, actionable recommendations using EDA, quantitative analysis, and stakeholder dashboards.
4. **Software Development Engineer in Test (SDET)** (e.g., CRED): Emphasizes a bug-hunting mindset, applying hands-on scripting, edge-case analysis, and test automation frameworks across the SDLC.`
  },
  {
    id: 'experience_deloitte',
    category: 'experience',
    keywords: ['deloitte', 'experience', 'intern', 'internship', 'srt', 'work', 'job', 'company', 'vba', 'root cause', 'enterprise'],
    title: 'Experience: SRT Intern (Technology) at Deloitte',
    content: `**Deloitte, Bengaluru — SRT Intern (Technology)**
*Timeline: June 2026 – Present*
- **Enterprise Automation**: Developed, coded, debugged, and unit-tested Python and Excel VBA automation components for internal enterprise tools.
- **ETL & Data Workflows**: Managed end-to-end data extraction, validation, and reporting workflows, resulting in improved operational efficiency, reduced manual effort, and increased data accuracy.
- **GenAI Prototyping**: Prototyped LLM-driven automation using Deloitte's internal enterprise GenAI platform, gaining hands-on exposure to prompt engineering and LLM API calls in a production-adjacent setting.
- **Defect Investigation**: Investigated and resolved production issues by reproducing bugs, conducting root-cause analysis, identifying defect patterns, and isolating bugs before verifying fixes.
- **Collaboration**: Collaborated with cross-functional teams and stakeholders, delivering clear client-facing communication and applying Agile SDLC best practices.`
  },
  {
    id: 'experience_infosys',
    category: 'experience',
    keywords: ['infosys', 'springboard', 'climatescope', 'visualization', 'internship', 'remote', 'eda', 'pandas', 'numpy', 'dashboard'],
    title: 'Experience: Data Visualisation Intern at Infosys Springboard 6.0',
    content: `**Infosys Springboard 6.0 (Remote) — Data Visualisation Intern**
*Timeline: September 2025 – December 2025*
- **ClimateScope Dashboard**: Built "ClimateScope," an interactive Streamlit dashboard containing 9 modules that deliver climate analytics for over 50 countries.
- **ETL & Schema Validation**: Engineered and tested ETL pipelines to handle heterogeneous, multi-source CSV datasets, applying query optimization and schema validation.
- **EDA & Data Quality**: Utilized Pandas and NumPy to conduct exploratory data analysis (EDA), data validation, and data quality checks to ensure accuracy prior to stakeholder use.
- **Actionable Insights**: Developed interactive visualizations, KPIs, and maps to analyze climate patterns, seasonal trends, and extreme weather events for non-technical audiences.`
  },
  {
    id: 'project_smart_ticket_triage',
    category: 'project',
    keywords: ['smart ticket triage', 'ticket', 'triage', 'agentic', 'deloitte hacksplosion', 'hackathon', 'hacksplosion', 'multi-agent', 'langchain', 'langgraph', 'sla', '21866'],
    title: 'Project: Smart Ticket Triage (Agentic GenAI Workflow)',
    content: `**Smart Ticket Triage – Agentic GenAI Workflow Automation**
*Tech Stack*: Python, Flask, React.js, PostgreSQL, REST APIs, LLM APIs, Prompt Engineering, Agent Orchestration.
- **6-Stage Multi-Agent Architecture**: Designed a 6-stage multi-agent LLM pipeline:
  1. *Intent Extraction* → 2. *Classification* → 3. *Priority Assessment* → 4. *Confidence Gate* → 5. *Resolver Mapping* → 6. *SLA Trigger*.
- **Backend & Logic**: Built a Flask REST API backend with PostgreSQL logging; applied Data Structures and OOP principles to implement confidence-score routing logic (deciding automated resolution vs human-in-the-loop review).
- **Full-Stack Dashboard**: Developed a real-time React.js dashboard with Chart.js tracking ticket status, AI routing decisions, triage volume trends, and SLA breach metrics.
- **Testing & Benchmarking**: Tested with edge-case suites and benchmarked agent predictions against ground-truth tickets; added Slack/Email alerting and ServiceNow/Jira-style integration.
- **Key Outcome**: **Top 10 Finalist nationally out of 21,866 participants** at Deloitte Hacksplosion 2026, which secured his Deloitte internship offer!`
  },
  {
    id: 'project_aarogya_ai',
    category: 'project',
    keywords: ['aarogya', 'aarogya ai', 'novathon', 'disease', 'prediction', 'healthcare', 'medical', 'docker', 'render', '10000'],
    title: 'Project: AAROGYA AI (Multi-Disease Prediction Platform)',
    content: `**AAROGYA AI – Multi-Disease Prediction Platform**
*Live URL*: [https://aarogya-ai-09ha.onrender.com/](https://aarogya-ai-09ha.onrender.com/)
*Tech Stack*: Python, Flask, Scikit-learn, Docker, RAG, REST APIs.
- **System Architecture**: Designed, coded, and containerized a Machine Learning disease-prediction system with Docker, deployed on Render as a modular backend service.
- **RAG & ML Logic**: Built predictive ML models that analyze patient symptoms, incorporating a Retrieval-Augmented Generation (RAG) component to ground predictions against historical medical data for early risk identification.
- **Reliability & QA**: Developed Flask REST endpoints, rigorously validating request/response behaviors for edge cases before integration.
- **Key Outcome**: **2nd Runner-Up (3rd Prize)** at NOVATHON Hackathon 1.0 (Cash prize: INR 10,000).`
  },
  {
    id: 'project_mindbalance_ai',
    category: 'project',
    keywords: ['mindbalance', 'mind balance', 'mental', 'wellness', 'health', 'netlify', 'chat', 'therapy', 'mood'],
    title: 'Project: MindBalance AI (Mental Wellness Platform)',
    content: `**MindBalance AI – Mental Wellness Hub**
*Live URL*: [https://mind-balance-ai.netlify.app/](https://mind-balance-ai.netlify.app/)
*Tech Stack*: React.js, LLM reasoning, Vector Embeddings, Netlify deployment.
- **Platform Features**: A mental wellness AI hub providing real-time mood journaling, empathetic cognitive behavioral tracking, and personalized mental health insights.
- **Live Production**: Deployed and fully accessible live on Netlify with secure client-side sessions and zero-latency inference.`
  },
  {
    id: 'project_leaf_disease',
    category: 'project',
    keywords: ['leaf', 'leaf disease', 'crop', 'cnn', 'mobilenet', 'mobilenetv2', 'tensorflow', 'tensorflow.js', '92%'],
    title: 'Project: Leaf Disease Predictor (CNN Image Classification)',
    content: `**Leaf Disease Predictor – CNN Image Classification**
*Tech Stack*: TensorFlow.js, MobileNetV2, Transfer Learning.
- **Model Training**: Trained and tested a Convolutional Neural Network (CNN) image classifier utilizing transfer learning on MobileNetV2 to detect crop leaf diseases, achieving **92% prediction accuracy**.
- **In-Browser Inference**: Deployed the trained model entirely in-browser using TensorFlow.js for zero-backend, client-side real-time inference, handling image preprocessing and prediction directly on device.`
  },
  {
    id: 'skills_languages_cs',
    category: 'skills',
    keywords: ['skills', 'python', 'java', 'c++', 'c', 'sql', 'javascript', 'html', 'css', 'vba', 'dsa', 'oop', 'os', 'dbms', 'languages'],
    title: 'Technical Skills: Programming & Core Computer Science',
    content: `**Programming Languages & Core CS**:
- **Languages**: Python, Java, C++, C, SQL, JavaScript, HTML5, CSS3, Excel VBA.
- **CS Fundamentals**: Data Structures & Algorithms (DSA), Object-Oriented Programming (OOP), Operating Systems, Computer Networks, Database Management Systems (DBMS), Problem Solving.
- **Databases**: PostgreSQL, MySQL, NoSQL, Vector DBs (FAISS, ChromaDB), Graph DBs (Neo4j basics).`
  },
  {
    id: 'skills_genai_ml',
    category: 'skills',
    keywords: ['genai', 'ai', 'ml', 'machine learning', 'llm', 'llms', 'rag', 'langchain', 'langgraph', 'scikit-learn', 'tensorflow', 'prompt'],
    title: 'Technical Skills: Generative AI & Machine Learning',
    content: `**AI, LLMs & Machine Learning**:
- **Generative AI**: Large Language Models (LLMs), Prompt Engineering, Retrieval-Augmented Generation (RAG), Vector Embeddings, Multi-Agent LLM Pipelines.
- **Frameworks & Orchestration**: LangChain, LangGraph, AI Agent Orchestration, OpenAI/Claude API architectures.
- **Machine Learning**: Scikit-learn, TensorFlow, Deep Learning, Predictive Modelling, Classification, Regression, Transfer Learning, Model Evaluation & Benchmarking.
- **AI Tooling**: Cursor, Windsurf, GitHub Copilot, ChatGPT, Claude, Gemini.`
  },
  {
    id: 'skills_backend_qa_devops',
    category: 'skills',
    keywords: ['backend', 'flask', 'fastapi', 'rest', 'api', 'testing', 'qa', 'automation', 'docker', 'render', 'git', 'postman', 'sdet'],
    title: 'Technical Skills: Backend, Testing, QA & DevOps',
    content: `**Software Engineering, Testing & DevOps**:
- **Backend & Web**: REST APIs, Flask, FastAPI, Microservices, React.js, Streamlit, Chart.js, JSON, HTTP/HTTPS.
- **Testing & QA**: Test Case Design, Edge-Case Analysis, Automation Frameworks, Manual/API/Functional/Regression/Integration/Unit Testing, Bug Investigation & Root Cause Analysis.
- **DevOps & Cloud**: Git, GitHub, Docker, Render, AWS (Basics), Postman, Google Colab, CI/CD Fundamentals.`
  },
  {
    id: 'education_academics',
    category: 'education',
    keywords: ['education', 'college', 'university', 'degree', 'cgpa', 'gpa', 'jain', 'btech', 'batch', 'backlogs', 'grades'],
    title: 'Education & Academic Standing',
    content: `**Education Details**:
- **Degree**: B.Tech in Computer Science & Engineering (Data Science)
- **Institution**: Jain (Deemed-to-be University), Bengaluru
- **Timeline**: August 2023 – May 2027 (Expected)
- **Academic Record**: **CGPA 8.61 / 10.00** | 2027 Batch | **Zero Backlogs**
- **Coursework**: Data Structures, DBMS, Statistics for ML, Software Engineering & SDLC, Machine Learning, Web Development.`
  },
  {
    id: 'hackathons_awards',
    category: 'awards',
    keywords: ['awards', 'hackathon', 'achievements', 'hacksplosion', 'novathon', 'certificate', 'certification', 'winner', 'finalist', 'prize'],
    title: 'Hackathon Achievements & Certifications',
    content: `**Top Hackathon Achievements & Honors**:
1. **Deloitte HackSplosion 2026**: Top-10 Finalist nationally out of **21,866 participants** for "Smart Ticket Triage" (secured Deloitte internship offer).
2. **NOVATHON 2026 Hackathon 1.0**: 3rd Prize / 2nd Runner-Up Winner for "AAROGYA AI" (Cash Prize: INR 10,000).
3. **Infosys Springboard 6.0 Certifications**:
   - Python for Data Science & Machine Learning
   - Data Visualization using Python.`
  },
  {
    id: 'contact_reach',
    category: 'contact',
    keywords: ['contact', 'email', 'reach', 'message', 'mail', 'connect', 'linkedin', 'github', 'bengaluru', 'location'],
    title: 'Contact Information & Verified Links',
    content: `**How to Contact Nikhil Simha**:
- **Primary Email**: [nikhilsimha30@gmail.com](mailto:nikhilsimha30@gmail.com)
- **Alternate Email**: [nikhilsimha31@gmail.com](mailto:nikhilsimha31@gmail.com)
- **Location**: Bengaluru, India (UTC+05:30)
- **LinkedIn**: [https://www.linkedin.com/in/nikhil-simha-obulasetty-b5119a2a3/](https://www.linkedin.com/in/nikhil-simha-obulasetty-b5119a2a3/)
- **GitHub**: [https://github.com/Nikhilsimha31](https://github.com/Nikhilsimha31)
- *Note*: Phone number is protected for privacy, but Nikhil responds promptly via email and LinkedIn!`
  }
];
