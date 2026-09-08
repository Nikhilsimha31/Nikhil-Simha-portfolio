// Scene two: The Cybernetic Engineering Universe (Procedural Cyberpunk Matrix)
// Zero videos, zero external photos: pure procedural cyber canvas + interactive telemetry.

import { openCyberModal } from '../lib/cyberModal.js';

export async function initUniverse() {
  const section = document.getElementById('universe');
  const canvas = document.getElementById('uniCanvas');
  if (!section || !canvas) return null;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let running = false;
  let rafId = 0;

  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  // Particles and telemetry data streams
  const particles = [];
  const isCoarse = matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const PARTICLE_COUNT = isCoarse ? 18 : 45;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, isCoarse ? 1.25 : 2);
    width = section.clientWidth;
    height = section.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.scale(dpr, dpr);
  }

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.3 - Math.random() * 0.8,
        size: Math.random() * 2 + 1,
        color: Math.random() > 0.4 ? 'rgba(0, 240, 255,' : 'rgba(255, 0, 85,',
        alpha: Math.random() * 0.7 + 0.3,
        pulse: Math.random() * Math.PI * 2,
      });
    }
  }

  resize();
  initParticles();

  window.addEventListener('resize', () => {
    resize();
    initParticles();
  });

  section.addEventListener('pointermove', (e) => {
    const rect = section.getBoundingClientRect();
    pointer.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.targetY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  });
  section.addEventListener('pointerleave', () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });

  let t = 0;
  function frame() {
    if (!running) return;
    t += 0.016;

    // Smooth pointer damping
    pointer.x += (pointer.targetX - pointer.x) * 0.05;
    pointer.y += (pointer.targetY - pointer.y) * 0.05;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw atmospheric cyberpunk horizon glow
    const horizonY = height * 0.55 + pointer.y * 30;
    const gradient = ctx.createRadialGradient(
      width * 0.5 + pointer.x * 50, horizonY, 10,
      width * 0.5, horizonY, width * 0.6
    );
    gradient.addColorStop(0, 'rgba(0, 240, 255, 0.12)');
    gradient.addColorStop(0.35, 'rgba(255, 0, 85, 0.06)');
    gradient.addColorStop(1, 'rgba(4, 6, 8, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // 2. Draw 3D Perspective Cyber Grid
    ctx.save();
    ctx.lineWidth = 1;

    // Perspective lines fanning out from vanishing point
    const vpX = width * 0.5 + pointer.x * 80;
    const vpY = horizonY;
    const lineCount = 28;

    for (let i = -lineCount / 2; i <= lineCount / 2; i++) {
      const bottomX = (width * 0.5) + (i * (width / (lineCount * 0.35))) + (pointer.x * 120);
      ctx.beginPath();
      ctx.moveTo(vpX, vpY);
      ctx.lineTo(bottomX, height);
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(0, 240, 255, 0.22)' : 'rgba(0, 240, 255, 0.07)';
      ctx.stroke();
    }

    // Horizontal grid lines flowing forward
    const gridOffset = (t * 40) % 50;
    for (let y = 0; y < 15; y++) {
      const p = (y * 35 + gridOffset) / 500;
      if (p <= 0 || p > 1) continue;
      // Nonlinear perspective projection
      const py = vpY + (p * p) * (height - vpY);
      const alpha = Math.min(1, p * 1.5) * 0.25;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.strokeStyle = `rgba(0, 240, 255, ${alpha})`;
      ctx.stroke();
    }
    ctx.restore();

    // 3. Floating Cyber Particles & Telemetry Sparks
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.vy;
      p.x += p.vx + pointer.x * 0.3;
      p.pulse += 0.04;

      if (p.y < 0) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;

      const currentAlpha = p.alpha * (0.6 + 0.4 * Math.sin(p.pulse));
      ctx.fillStyle = `${p.color}${currentAlpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      // Occasional connection line between nearby particles (desktop only)
      if (!isCoarse) {
        for (let j = i + 1; j < Math.min(i + 5, particles.length); j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 90) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(0, 240, 255, ${(1 - dist / 90) * 0.12})`;
            ctx.stroke();
          }
        }
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        section.classList.add('is-on');
        if (!running) {
          running = true;
          rafId = requestAnimationFrame(frame);
        }
      } else {
        running = false;
        cancelAnimationFrame(rafId);
      }
    }
  }, { threshold: 0.15 });

  observer.observe(section);

  const uniCards = section.querySelectorAll('.uni-card');
  const modKeys = ['mod_01', 'mod_02', 'mod_03', 'mod_04'];
  uniCards.forEach((card, idx) => {
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.addEventListener('click', () => {
      openCyberModal(modKeys[idx] || 'mod_01');
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCyberModal(modKeys[idx] || 'mod_01');
      }
    });
  });

  // Tech Stack Matrix interactive filtering
  const filterBtns = section.querySelectorAll('.tech-filter');
  const techChips = section.querySelectorAll('.tech-chip');
  if (filterBtns.length && techChips.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });

        techChips.forEach((chip) => {
          const match = filter === 'all' || chip.dataset.cat === filter;
          if (match) {
            chip.classList.remove('is-hidden');
            chip.style.animation = 'none';
            void chip.offsetHeight; // trigger reflow
            chip.style.animation = 'cyberFadeIn 0.3s ease';
          } else {
            chip.classList.add('is-hidden');
          }
        });
      });
    });
  }

  return { section, canvas };
}
