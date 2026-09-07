// Floating Cyberpunk Robot Drone & RAG Chatbot UI
import { generateRAGResponse } from './ragEngine.js';
import { initDroneFx } from './droneFx.js';

let isOpen = false;
let hasWelcomed = false;

// Simple Markdown to HTML parser for chat bubbles
function formatMarkdown(text) {
  let html = text
    // Escaping raw brackets for HTML safety
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Headers (### Heading)
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h3>$1</h3>');

  // Bold (**bold**)
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // Italic (*italic*)
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Links [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Unordered list items (- item)
  html = html.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gms, '<ul>$1</ul>');

  // Numbered list items (1. item)
  html = html.replace(/^\s*\d+\.\s+(.*$)/gim, '<li>$1</li>');

  // Clean up nested uls
  html = html.replace(/<\/ul>\s*<ul>/g, '');

  // Line breaks into paragraphs
  const paragraphs = html.split(/\n\n+/);
  html = paragraphs.map(p => {
    if (p.startsWith('<h3>') || p.startsWith('<ul>') || p.startsWith('<hr')) return p;
    return `<p>${p.replace(/\n/g, '<br>')}</p>`;
  }).join('');

  return html;
}

export function initChatbot() {
  if (document.getElementById('cyberDroneWrap')) return;

  // 1. Inject Drone & Chatbot HTML
  const wrap = document.createElement('div');
  wrap.id = 'cyberDroneWrap';
  wrap.className = 'cyber-drone-wrap';
  wrap.innerHTML = `
    <!-- Floating Callout Badge -->
    <div class="drone-callout" id="droneCallout" title="Click to chat with Nikhil's AI Drone">
      <span>AI COPILOT // ASK ME</span>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    </div>

    <!-- Floating Robot Drone Trigger Button -->
    <button class="cyber-drone-btn" id="cyberDroneBtn" aria-label="Open AI Assistant" title="Nikhil's Neural RAG Copilot">
      <!-- Radiating Blue Light Rays Layer -->
      <div class="drone-blue-rays"></div>

      <!-- Twinkling Silver Stars -->
      <div class="drone-silver-star drone-star--1">✦</div>
      <div class="drone-silver-star drone-star--2">✦</div>
      <div class="drone-silver-star drone-star--3">✦</div>

      <div class="drone-ring"></div>
      
      <!-- High-Tech Cyber Robot Image -->
      <img src="public/robot_drone.png" alt="Nikhil's AI Drone Robot" class="drone-img">
      
      <!-- Blue Ion Thruster Flame Glow -->
      <div class="drone-thruster"></div>

      <!-- Online Beacon Indicator -->
      <div class="drone-status-pill">
        <span class="drone-status-dot"></span>
        <span>AI ROBOT</span>
      </div>
    </button>
  `;

  // 2. Chat Modal Window
  const chatWindow = document.createElement('div');
  chatWindow.id = 'cyberChatWindow';
  chatWindow.className = 'cyber-chat-window is-hidden';
  chatWindow.innerHTML = `
    <!-- Terminal Header -->
    <div class="chat-header">
      <div class="chat-header-info">
        <div class="chat-header-avatar">
          <img src="public/robot_drone.png" alt="Robot" class="chat-header-robot-img">
        </div>
        <div class="chat-title-wrap">
          <span class="chat-title">NIKHIL SIMHA // RAG COPILOT</span>
          <span class="chat-sub">
            <span class="chat-sub-dot"></span>
            NEURAL ENGINE GROUNDED ON RESUME
          </span>
        </div>
      </div>
      <button class="chat-close-btn" id="chatCloseBtn" aria-label="Close Chat">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <!-- Messages Container -->
    <div class="chat-messages" id="chatMessages"></div>

    <!-- Quick Suggestion Chips -->
    <div class="chat-chips" id="chatChips"></div>

    <!-- Input Box -->
    <form class="chat-input-bar" id="chatForm">
      <input 
        type="text" 
        class="chat-input" 
        id="chatInput" 
        placeholder="Ask about Deloitte, Ticket Triage, skills, contact..." 
        autocomplete="off"
      />
      <button type="submit" class="chat-send-btn" id="chatSendBtn" aria-label="Send Query">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </form>
  `;

  document.body.appendChild(wrap);
  document.body.appendChild(chatWindow);

  // Initialize Smooth Smoothie Sliding & Blue Rays / Silver Stars Particle System
  try {
    initDroneFx(wrap, document.getElementById('cyberDroneBtn'));
  } catch (err) {
    console.warn('[nikhil] droneFx init error:', err);
  }

  // 3. Elements & Event Listeners
  const droneBtn = document.getElementById('cyberDroneBtn');
  const callout = document.getElementById('droneCallout');
  const closeBtn = document.getElementById('chatCloseBtn');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const messagesEl = document.getElementById('chatMessages');
  const chipsEl = document.getElementById('chatChips');

  function toggleChat(forceOpen) {
    isOpen = forceOpen !== undefined ? forceOpen : !isOpen;
    if (isOpen) {
      chatWindow.classList.remove('is-hidden');
      if (callout) callout.style.display = 'none';
      if (!hasWelcomed) {
        sendBotGreeting();
        hasWelcomed = true;
      }
      setTimeout(() => input.focus(), 150);
    } else {
      chatWindow.classList.add('is-hidden');
      if (callout) callout.style.display = 'flex';
    }
  }

  droneBtn.addEventListener('click', () => toggleChat());
  callout.addEventListener('click', () => toggleChat(true));
  closeBtn.addEventListener('click', () => toggleChat(false));

  // Connect Contact Section "AI Copilot Terminal" card & button
  const finCardAi = document.getElementById('finCardAi');
  const openChatbotBtn = document.getElementById('openChatbotBtn');
  if (finCardAi) finCardAi.addEventListener('click', () => toggleChat(true));
  if (openChatbotBtn) openChatbotBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleChat(true);
  });

  // Render initial chips
  renderChips(['📥 Download Resume', 'Deloitte Experience', 'Smart Ticket Triage', 'Technical Skills', 'Target Roles', 'Contact Info']);

  function renderChips(chipList) {
    chipsEl.innerHTML = '';
    chipList.forEach(text => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chat-chip';
      chip.textContent = text;
      chip.addEventListener('click', () => {
        handleUserQuery(text);
      });
      chipsEl.appendChild(chip);
    });
  }

  function appendMessage(sender, htmlContent, sources = []) {
    const msg = document.createElement('div');
    msg.className = `chat-msg chat-msg--${sender}`;

    const meta = document.createElement('div');
    meta.className = 'chat-msg-meta';
    meta.textContent = sender === 'bot' ? 'NIKHIL_AI_DRONE // GROUNDED' : 'VISITOR';

    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble';
    bubble.innerHTML = htmlContent;

    // Grounded Citations
    if (sender === 'bot' && sources && sources.length > 0) {
      const citations = document.createElement('div');
      citations.className = 'chat-citations';
      sources.forEach(src => {
        const tag = document.createElement('span');
        tag.className = 'citation-tag';
        tag.textContent = `REF: [${src.toUpperCase()}]`;
        citations.appendChild(tag);
      });
      bubble.appendChild(citations);
    }

    msg.appendChild(meta);
    msg.appendChild(bubble);
    messagesEl.appendChild(msg);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // Delegate clicks on interactive question cards inside messages
  messagesEl.addEventListener('click', (e) => {
    const card = e.target.closest('.chat-prompt-card');
    if (card && card.dataset.query) {
      handleUserQuery(card.dataset.query);
    }
  });

  function sendBotGreeting() {
    const greetingHtml = `
      <p><strong>SYSTEM ONLINE: Nikhil's AI Drone Copilot initialized.</strong> 🤖⚡</p>
      <p>I am grounded in <strong>Obulasetty Nikhil Simha's</strong> unified knowledge base profile — including his <strong>Deloitte</strong> internship, <strong>Smart Ticket Triage</strong> agentic architecture, <strong>Aarogya AI</strong>, <strong>CGPA 8.61</strong> at Jain University, and verified contact channels.</p>
      <p style="margin-top:10px;font-size:11px;color:#00f0ff;font-family:'Share Tech Mono',monospace;letter-spacing:0.08em;">// CLICK ANY PROMPT BELOW FOR INSTANT ANSWER:</p>
      <div class="chat-prompt-grid">
        <button type="button" class="chat-prompt-card" data-query="Tell me about Nikhil's experience at Deloitte">
          <span class="prompt-icon">🏢</span>
          <span class="prompt-text">Tell me about Nikhil's experience at Deloitte</span>
        </button>
        <button type="button" class="chat-prompt-card" data-query="How does Smart Ticket Triage work?">
          <span class="prompt-icon">🎫</span>
          <span class="prompt-text">How does Smart Ticket Triage work?</span>
        </button>
        <button type="button" class="chat-prompt-card" data-query="What are his core technical skills and tech stack?">
          <span class="prompt-icon">💻</span>
          <span class="prompt-text">What are his core technical skills and tech stack?</span>
        </button>
        <button type="button" class="chat-prompt-card" data-query="What roles is he targeting?">
          <span class="prompt-icon">🎯</span>
          <span class="prompt-text">What roles is he targeting?</span>
        </button>
        <button type="button" class="chat-prompt-card" data-query="How can I get in touch with him?">
          <span class="prompt-icon">📬</span>
          <span class="prompt-text">How can I get in touch with him?</span>
        </button>
        <button type="button" class="chat-prompt-card chat-prompt-card--resume" data-query="Download Nikhil Simha's Resume">
          <span class="prompt-icon">📥</span>
          <span class="prompt-text"><strong>Download Nikhil Simha's Resume (PDF)</strong></span>
        </button>
      </div>
    `;
    appendMessage('bot', greetingHtml, ['profile_init']);
  }

  function handleUserQuery(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    // Append User Message
    appendMessage('user', formatMarkdown(trimmed));
    input.value = '';

    // Show Typing Indicator
    const typingEl = document.createElement('div');
    typingEl.className = 'chat-msg chat-msg--bot typing-msg';
    typingEl.innerHTML = `
      <div class="chat-bubble typing-bubble">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
      </div>
    `;
    messagesEl.appendChild(typingEl);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    // Simulate fast neural retrieval delay (180ms - 350ms)
    setTimeout(() => {
      typingEl.remove();
      const response = generateRAGResponse(trimmed);
      let contentHtml = formatMarkdown(response.text);

      if (response.triggerDownload) {
        // Direct auto-download of PDF
        const a = document.createElement('a');
        a.href = 'Nikhil_Simha_Resume.pdf';
        a.download = 'Nikhil_Simha_Resume.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();

        contentHtml += `
          <div class="chat-resume-card">
            <div>
              <div style="font-weight:700;font-size:12.5px;color:#ffffff;letter-spacing:0.04em">NIKHIL_SIMHA_RESUME.PDF</div>
              <div style="font-size:10px;color:#00f0ff;font-family:'Share Tech Mono',monospace">VERIFIED CREDENTIALS // PDF READY</div>
            </div>
            <a href="Nikhil_Simha_Resume.pdf" download="Nikhil_Simha_Resume.pdf" class="chat-resume-btn">
              <span>GET PDF</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            </a>
          </div>
        `;
      }

      appendMessage('bot', contentHtml, response.sources);
      if (response.chips && response.chips.length > 0) {
        renderChips(response.chips);
      }
    }, 240);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleUserQuery(input.value);
  });
}
