// Scene four's lifecycle: rebuild the reference as living layers, then run
// the assembly. The environment is canvas (gallery.js); the twelve project
// cards are DOM buttons wearing sprites cut from the reference itself; the
// figure is the reference's own pixels, matted. Everything is placed through
// one fitCover() mapping, so the layers agree to the pixel.
//
// Interaction model:
//   pointer  -> a damped -1..1 pair; the deck yaws a couple of degrees, each
//               card drifts by its depth (near flanks move most, the far row
//               least), the figure counters gently, the plate slides opposite
//   hover    -> the card lifts toward the camera; its siblings ease back
//   scroll   -> past the intro, the whole universe dollies subtly toward you

import { createGL } from '../gl/renderer.js';
import { Gallery } from './gallery.js';
import { CARDS, PERSON, PORTRAIT, fitCover } from './layout4.js';
import { sample4, cardIn, popEase, T4 } from './timeline4.js';
import { openCyberModal } from '../lib/cyberModal.js';

const damp = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));



export async function initGallery() {
  const section = document.getElementById('gallery');
  const canvas = document.getElementById('galleryStage');
  const deck = document.getElementById('galleryDeck');
  if (!section || !canvas || !deck) return null;

  const gl = createGL(canvas);
  if (!gl) {
    section.classList.add('is-fallback', 'is-set');
    return null;
  }
  const gallery = new Gallery(canvas, gl);
  await gallery.load();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const labels = [...section.querySelectorAll('.g-label')];

  // ---- cards ---------------------------------------------------------------
  // far row surfaces first: entrance order is depth-sorted, back to front
  const order = CARDS.map((c, i) => i)
    .sort((a, b) => CARDS[b].depth - CARDS[a].depth);
  const rank = [];
  order.forEach((ci, k) => { rank[ci] = k; });

  const cards = CARDS.map((c, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'g-card';
    el.dataset.i = String(i);
    el.setAttribute('aria-label', `Project — ${c.title}`);
    el.style.setProperty('--tint',
      `rgba(${c.tint.map((v, k) => k < 3 ? Math.round(v * 255) : v)}, 0.5)`);
    el.style.zIndex = String(10 + Math.round((1 - c.depth) * 20));
    el.style.setProperty('--i', String(i));   // float dephasing
    const shortId = c.id.slice(0, 3).toUpperCase();
    el.innerHTML = `<span class="g-card__in g-cyber-card">`
      + `<span class="g-cyber-card__head">`
      + `<span class="g-cyber-card__tag">SYS_MOD // ${shortId}</span>`
      + `<span class="g-cyber-card__status">READY</span>`
      + `</span>`
      + `<span class="g-cyber-card__title">${c.title}</span>`
      + `<span class="g-cyber-card__foot">`
      + `<span>QUALITY_ENGINEERING</span>`
      + `<span class="g-cyber-card__arrow">&rarr;</span>`
      + `</span>`
      + `</span>`;
    el.addEventListener('click', () => {
      openCyberModal(c.id);
    });
    deck.appendChild(el);
    return el;
  });

  // ---- placement -----------------------------------------------------------
  let portrait = false;
  function place() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isCoarse = matchMedia('(pointer: coarse)').matches || w < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isCoarse ? 1.25 : 2);
    const f = gallery.resize(w, h, dpr);
    portrait = (w / h < 0.85) || (w < 768);
    section.classList.toggle('is-portrait', portrait);

    for (let i = 0; i < cards.length; i++) {
      const c = CARDS[i];
      const el = cards[i];
      if (portrait) {
        el.style.display = '';
        const cw = Math.min(w * 0.90, 360);
        el.style.width = `${cw}px`;
        el.style.left = `${(w - cw) / 2}px`;
      } else {
        el.style.display = '';
        el.style.width = `${c.box[2] * f.s}px`;
        el.style.left = `${c.box[0] * f.s + f.ox}px`;
        el.style.top = `${c.box[1] * f.s + f.oy}px`;
      }
    }
  }
  place();
  let resizeId;
  window.addEventListener('resize', () => {
    clearTimeout(resizeId);
    resizeId = setTimeout(place, 140);
  });

  // ---- pointer -------------------------------------------------------------
  const ptr = { tx: 0, ty: 0, x: 0, y: 0, inside: false };
  window.addEventListener('pointermove', (e) => {
    ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
    ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
    ptr.inside = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { ptr.inside = false; });

  // ---- the clock -----------------------------------------------------------
  const state = { started: 0, running: false, visible: false, raf: 0, last: 0, set: false };

  const frame = (now) => {
    if (!state.running) return;
    const dt = Math.min(0.05, (now - state.last) / 1000 || 0.016);
    state.last = now;
    const t = reduced ? T4.live + 2 : (now - state.started) / 1000;
    const s = sample4(t);

    // scroll dolly: progress of the pin through its extra scroll room
    const r = section.getBoundingClientRect();
    const room = section.offsetHeight - window.innerHeight;
    const sp = room > 4 ? Math.min(1, Math.max(0, -r.top / room)) : 0;

    ptr.x = damp(ptr.x, ptr.inside ? ptr.tx : 0, 2.8, dt);
    ptr.y = damp(ptr.y, ptr.inside ? ptr.ty : 0, 2.8, dt);
    gallery.par.x = ptr.x;
    gallery.par.y = ptr.y;
    gallery.dolly = sp;
    gallery.render(t, s);

    // the deck yaws with the pointer - subtle, stable room perspective
    const live = s.live ? 1 : 0;
    deck.style.transform =
      `rotateY(${(ptr.x * 1.0 * live).toFixed(3)}deg) `
      + `rotateX(${(-ptr.y * 0.65 * live).toFixed(3)}deg) `
      + `scale(${(1 + sp * 0.04).toFixed(4)})`;

    if (portrait) {
      // Mobile phone portrait reel: all 12 cards scroll smoothly in center as sp progresses
      const cardW = Math.min(window.innerWidth * 0.90, 360);
      const cardH = 94;
      const spacing = 114;
      const startY = 92;
      const totalSpan = (cards.length - 1) * spacing;
      const maxScroll = Math.max(0, totalSpan - (window.innerHeight - 220));
      const scrollY = sp * maxScroll;

      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        el.style.display = '';
        el.style.width = `${cardW}px`;
        el.style.left = `${(window.innerWidth - cardW) / 2}px`;

        const topPos = startY + i * spacing - scrollY;
        el.style.top = `${topPos.toFixed(1)}px`;

        const distFromCenter = Math.abs(topPos + cardH / 2 - window.innerHeight / 2);
        const inView = topPos > -cardH && topPos < window.innerHeight + 30;

        if (inView) {
          const focus = Math.max(0, 1 - distFromCenter / (window.innerHeight * 0.42));
          const op = Math.max(0.25, Math.min(1, focus * 1.4));
          el.style.opacity = op.toFixed(3);
          el.style.pointerEvents = 'auto';
          const scale = 0.96 + focus * 0.08;
          el.style.transform = `translate3d(0, 0, ${(focus * 35).toFixed(1)}px) scale(${scale.toFixed(3)})`;
        } else {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
      }
    } else {
      // Desktop landscape: smooth cinematic entrance; 100% static & rock-solid once settled
      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        el.style.display = '';
        const e = popEase(cardIn(s.deck, rank[i], cards.length));

        if (e < 0.999) {
          const rise = (1 - e) * (0.32 * window.innerHeight);
          const rx = (1 - e) * -16;
          const scale = 0.90 + e * 0.10;
          el.style.transform = `translate3d(0, ${rise.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
          el.style.opacity = Math.min(1, Math.max(0, e * 2.2)).toFixed(3);
        } else {
          // Settled: remove inline transform so cards sit stably in DOM with zero JS oscillation
          if (el.style.transform) el.style.transform = '';
          el.style.opacity = '1';
        }
      }
    }



    if (s.labels > 0 && !state.set) {
      state.set = true;
      section.classList.add('is-labels');
    }
    if (s.live) section.classList.add('is-live');

    state.raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (state.running) return;
    state.running = true;
    state.last = performance.now();
    if (!state.started) state.started = performance.now();
    state.raf = requestAnimationFrame(frame);
  };
  const stop = () => { state.running = false; cancelAnimationFrame(state.raf); };

  new IntersectionObserver((entries) => {
    for (const e of entries) {
      state.visible = e.isIntersecting;
      if (e.isIntersecting) start(); else stop();
    }
  }, { threshold: 0.02 }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else if (state.visible) start();
  });

  labels.forEach((el, i) => el.style.setProperty('--li', String(i)));

  // review hook: canvas only (the cards are DOM; screenshot the pane for those)
  window.__shot4 = async (name = 'gallery', at = null) => {
    const t = at !== null ? at : (performance.now() - state.started) / 1000;
    gallery.render(t, sample4(t));
    const url = canvas.toDataURL('image/png');
    await fetch(`/__shot?name=${encodeURIComponent(name)}`, { method: 'POST', body: url });
    return `${canvas.width}x${canvas.height} @ t=${t.toFixed(2)}`;
  };
  window.__gallery = { gallery, state, section };

  return { gallery, section };
}
