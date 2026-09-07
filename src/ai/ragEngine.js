// Client-Side Grounded Neural RAG Engine
// Powered by Nikhil Simha's Exhaustive Unified Knowledge Base Profile

import { PROFILE, CHUNKS } from './knowledgeBase.js';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'about', 'against', 'between', 'into',
  'through', 'during', 'before', 'after', 'above', 'below', 'from', 'up', 'down', 'in', 'out',
  'tell', 'me', 'what', 'who', 'how', 'when', 'where', 'which', 'can', 'you', 'give', 'does',
  'do', 'did', 'have', 'has', 'had', 'having', 'would', 'should', 'could', 'please', 'know',
  'show', 'find', 'explain', 'detail', 'details', 'info', 'information', 'more'
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1 && !STOP_WORDS.has(t));
}

// Retrieve top relevant chunks for a user query
export function retrieveRelevantChunks(query, topK = 3) {
  const queryTokens = tokenize(query);
  const qLower = query.toLowerCase().trim();

  if (queryTokens.length === 0 && qLower.length === 0) {
    return [CHUNKS[0]];
  }

  const scored = CHUNKS.map((chunk) => {
    let score = 0;
    const titleTokens = tokenize(chunk.title);
    const contentLower = chunk.content.toLowerCase();

    // 1. Keyword direct matching (high weight)
    for (const kw of chunk.keywords) {
      if (qLower.includes(kw)) {
        score += 8;
      }
      for (const qt of queryTokens) {
        if (kw === qt) score += 6;
        else if (kw.includes(qt) || qt.includes(kw)) score += 3;
      }
    }

    // 2. Title token matching
    for (const qt of queryTokens) {
      if (titleTokens.includes(qt)) score += 5;
    }

    // 3. Category matching
    if (queryTokens.some(qt => chunk.category.includes(qt))) {
      score += 4;
    }

    // 4. Content occurrence matching
    for (const qt of queryTokens) {
      if (contentLower.includes(qt)) {
        // frequency bonus
        const occurrences = (contentLower.match(new RegExp(qt, 'g')) || []).length;
        score += Math.min(occurrences * 1.5, 6);
      }
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const bestChunks = scored.filter(s => s.score > 0).slice(0, topK).map(s => s.chunk);
  if (bestChunks.length === 0) {
    return [CHUNKS[0]]; // fallback to candidate overview
  }
  return bestChunks;
}

// Generate an intelligent, grounded RAG response
export function generateRAGResponse(userQuery) {
  const q = userQuery.trim().toLowerCase();

  // 1. Special case: Greetings
  if (/^(hi|hello|hey|yo|namaste|greetings|hola|sup|good morning|good evening|who are you)\b/i.test(q)) {
    return {
      text: `**SYSTEM ONLINE: Nikhil's AI Drone Copilot initialized.** 🤖⚡\n\nI am grounded in **Obulasetty Nikhil Simha's** verified technical profile, enterprise experience at **Deloitte**, hackathon-winning architectures, and data engineering projects.\n\nHere are some things you can ask me:\n- *"Tell me about Nikhil's experience at Deloitte"* 🏢\n- *"How does Smart Ticket Triage work?"* 🎫\n- *"What are his core technical skills and tech stack?"* 💻\n- *"What roles is he targeting?"* 🎯\n- *"How can I get in touch with him?"* 📬`,
      sources: ['bio_identity', 'target_roles'],
      chips: ['Deloitte Experience', 'Smart Ticket Triage', 'Technical Skills', 'Contact Info']
    };
  }

  // 2. Special case: Resume / CV Download
  if (/resume|cv|curriculum|don.*wn.*resume|download.*resume/i.test(q)) {
    return {
      text: `**📄 Nikhil Simha's Official Resume (PDF):**\n\nNikhil's verified technical resume is ready for download. It covers his **Deloitte** internship, **Smart Ticket Triage** (Deloitte Hacksplosion Top 10), **Aarogya AI**, **CGPA 8.61**, and full skills taxonomy.\n\n👉 [⬇️ **Download Nikhil_Simha_Resume.pdf**](Nikhil_Simha_Resume.pdf)\n\n*Download has been initiated for you.*`,
      sources: ['education', 'experience_deloitte', 'target_roles'],
      chips: ['Deloitte Experience', 'Smart Ticket Triage', 'Technical Skills', 'Contact Info'],
      triggerDownload: true
    };
  }

  // 3. Special case: Contact query
  if (/contact|email|reach|hire|touch|location|where\s+is\s+he/i.test(q)) {
    return {
      text: `**📬 Contact & Connect with Nikhil Simha:**\n\n- **Email**: [nikhilsimha30@gmail.com](mailto:nikhilsimha30@gmail.com) | [nikhilsimha31@gmail.com](mailto:nikhilsimha31@gmail.com)\n- **Location**: Bengaluru, India (Silicon Valley of India, UTC+05:30)\n- **LinkedIn**: [linkedin.com/in/nikhil-simha-obulasetty-b5119a2a3](https://www.linkedin.com/in/nikhil-simha-obulasetty-b5119a2a3/)\n- **GitHub**: [github.com/Nikhilsimha31](https://github.com/Nikhilsimha31)\n\n*Note: Phone number is kept private for security, but Nikhil is actively responsive via email and LinkedIn.*`,
      sources: ['contact_info'],
      chips: ['Target Roles', 'Deloitte Experience', 'Projects']
    };
  }

  // 3. Special case: Education / CGPA
  if (/cgpa|gpa|college|university|education|degree|b\.?tech|graduat|grades|backlog/i.test(q)) {
    const edu = PROFILE.education;
    return {
      text: `**🎓 Academic Credentials & Standing:**\n\n- **Degree**: ${edu.degree}\n- **Institution**: ${edu.institution}\n- **Timeline**: ${edu.timeline}\n- **Academic Record**: **CGPA ${edu.cgpa}** (Zero Backlogs, ${edu.batch})\n- **Core Coursework**: ${edu.coursework.join(', ')}.\n\nNikhil has maintained a top academic record while simultaneously winning national hackathons and interning at Deloitte.`,
      sources: ['education'],
      chips: ['Hackathon Wins', 'Deloitte Work', 'Projects']
    };
  }

  // 4. Retrieve Grounded Chunks
  const retrievedChunks = retrieveRelevantChunks(userQuery, 2);
  const primary = retrievedChunks[0];
  const secondary = retrievedChunks[1];

  let responseBody = `### ${primary.title}\n\n${primary.content}`;

  if (secondary && secondary.id !== primary.id) {
    responseBody += `\n\n---\n### Related Context: ${secondary.title}\n\n${secondary.content}`;
  }

  // Dynamic suggestion chips based on category
  let chips = ['Projects', 'Deloitte Internship', 'Tech Stack', 'Contact'];
  if (primary.category === 'experience') {
    chips = ['Smart Ticket Triage', 'Aarogya AI', 'Target Roles', 'Contact Info'];
  } else if (primary.category === 'project') {
    chips = ['Deloitte Experience', 'Live Demos', 'Technical Skills', 'Contact'];
  } else if (primary.category === 'skills') {
    chips = ['GenAI Projects', 'Deloitte Internship', 'Education', 'Hire Nikhil'];
  }

  return {
    text: responseBody,
    sources: retrievedChunks.map(c => c.id),
    chips
  };
}
