// The finale's lifecycle: pure cyberpunk terminal monolith and identity showcase.
// Zero photo cutouts, zero video frames.

import { createGL } from '../gl/renderer.js';
import { Finale } from './finale.js';
import { sample6, T6 } from './timeline6.js';

const damp = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));

export async function initFinale() {
  const section = document.getElementById('fin');
  const back = document.getElementById('finBack');
  if (!section || !back) return null;

  const glB = createGL(back);
  if (!glB) {
    section.classList.add('is-fallback', 'is-set');
    return null;
  }

  const fin = new Finale(back, glB);
  await fin.load();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const caps = [...section.querySelectorAll('.f-cap')];
  caps.forEach((el, i) => el.style.setProperty('--li', String(i)));

  let resizeId;
  function place() {
    const isCoarse = matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
    fin.resize(window.innerWidth, window.innerHeight,
      Math.min(window.devicePixelRatio || 1, isCoarse ? 1.25 : 2));
    section.classList.toggle('is-portrait',
      window.innerWidth / window.innerHeight < 0.75);
  }
  place();
  window.addEventListener('resize', () => {
    clearTimeout(resizeId);
    resizeId = setTimeout(place, 140);
  });

  const ptr = { tx: 0, ty: 0, x: 0, y: 0, inside: false };
  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    ptr.inside = true;
  }, { passive: true });
  section.addEventListener('pointerleave', () => { ptr.inside = false; });

  const state = { running: false, t0: 0, raf: 0, set: false };
  let last = 0;

  const frame = (now) => {
    if (!state.running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;

    const t = (now - state.t0) / 1000;
    const s = sample6(t);

    const live = s.word > 0 ? 1 : 0;
    ptr.x = damp(ptr.x, ptr.inside ? ptr.tx : 0, 3.2, dt);
    ptr.y = damp(ptr.y, ptr.inside ? ptr.ty : 0, 3.2, dt);

    fin.par.x = ptr.x * live;
    fin.par.y = ptr.y * live;

    fin.render(t, s);

    if (s.caps > 0 && !state.set) {
      state.set = true;
      section.classList.add('is-caps');
    }
    if (s.bar > 0.1) section.classList.add('is-bar');
    if (s.word > 0.5) section.classList.add('is-live');

    state.raf = requestAnimationFrame(frame);
  };

  const contactVid = document.getElementById('contactVideo');
  if (contactVid) {
    contactVid.muted = true;
    contactVid.defaultMuted = true;
    contactVid.loop = true;
    contactVid.playsInline = true;
  }

  const start = () => {
    if (state.running) return;
    state.running = true;
    state.t0 = performance.now();
    last = state.t0;
    if (contactVid && contactVid.paused) {
      contactVid.play().catch(() => {});
    }
    if (reduced) {
      section.classList.add('is-caps', 'is-live', 'is-bar');
      fin.render(1.5, sample6(1.5));
      return;
    }
    state.raf = requestAnimationFrame(frame);
  };

  const stop = () => {
    if (!state.running) return;
    state.running = false;
    cancelAnimationFrame(state.raf);
    if (contactVid && !contactVid.paused) {
      contactVid.pause();
    }
  };

  new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) start();
      else stop();
    }
  }, { threshold: 0.15 }).observe(section);

  return { section, fin };
}
