// Ultra-Smooth Sliding Drone Flight & Blue Rays / Silver Stars Particle System
// Delivers silky-smooth "smoothie sliding" physics, ion blue ray streaks, and shimmering silver stars.

export function initDroneFx(wrapEl, btnEl) {
  if (!wrapEl || !btnEl) return;

  // 1. Create or retrieve Particle Canvas
  let canvas = document.getElementById('droneFxCanvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'droneFxCanvas';
    canvas.style.cssText = `
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 9998;
    `;
    document.body.appendChild(canvas);
  }

  const ctx = canvas.getContext('2d');
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
  }
  resize();
  window.addEventListener('resize', resize);

  // 2. Particle Pools
  const particles = [];
  const MAX_PARTICLES = 90;

  class SilverStar {
    constructor(x, y, vx, vy, size, alpha) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.size = size || (6 + Math.random() * 12);
      this.maxSize = this.size;
      this.alpha = alpha || 1.0;
      this.decay = 0.012 + Math.random() * 0.018;
      this.rot = Math.random() * Math.PI;
      this.rotSpeed = (Math.random() - 0.5) * 3.5;
      this.twinklePhase = Math.random() * Math.PI * 2;
      this.twinkleSpeed = 6 + Math.random() * 8;
      this.colorCore = '#ffffff';
      this.colorMid = Math.random() > 0.4 ? '#e8f4fc' : '#d2e8fa';
      this.colorOuter = 'rgba(180, 220, 255, 0)';
    }

    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      // Gentle buoyant drift
      this.vy -= 12 * dt;
      this.vx *= 0.96;
      this.vy *= 0.96;
      this.rot += this.rotSpeed * dt;
      this.twinklePhase += this.twinkleSpeed * dt;
      this.alpha -= this.decay * (dt * 60);
      return this.alpha > 0.02;
    }

    draw(ctx) {
      const scale = Math.max(0.2, 1 + 0.35 * Math.sin(this.twinklePhase));
      const currentSize = this.size * scale;

      ctx.save();
      ctx.translate(this.x * dpr, this.y * dpr);
      ctx.rotate(this.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, this.alpha));

      // Specular Silver Glow
      ctx.shadowColor = 'rgba(235, 248, 255, 0.95)';
      ctx.shadowBlur = 10 * dpr;

      // 4-pointed radiant star shape
      const rOut = currentSize * dpr;
      const rIn = currentSize * 0.22 * dpr;

      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? rOut : rIn;
        const angle = (i * Math.PI) / 4;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rOut);
      grad.addColorStop(0, this.colorCore);
      grad.addColorStop(0.35, this.colorMid);
      grad.addColorStop(1, this.colorOuter);
      ctx.fillStyle = grad;
      ctx.fill();

      // Diamond center specular glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, currentSize * 0.18 * dpr, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  class BlueRay {
    constructor(x, y, vx, vy, len, width) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.len = len || (20 + Math.random() * 35);
      this.width = width || (2 + Math.random() * 3.5);
      this.alpha = 0.85 + Math.random() * 0.15;
      this.decay = 0.024 + Math.random() * 0.026;
      this.angle = Math.atan2(vy, vx);
    }

    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= 0.94;
      this.vy *= 0.94;
      this.alpha -= this.decay * (dt * 60);
      return this.alpha > 0.02;
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x * dpr, this.y * dpr);
      ctx.rotate(this.angle);
      ctx.globalAlpha = Math.max(0, Math.min(1, this.alpha));

      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 14 * dpr;

      const currentLen = this.len * dpr;
      const grad = ctx.createLinearGradient(0, 0, currentLen, 0);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.2, 'rgba(0, 240, 255, 0.9)');
      grad.addColorStop(0.65, 'rgba(0, 140, 255, 0.4)');
      grad.addColorStop(1, 'rgba(0, 80, 255, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = this.width * dpr;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(currentLen, 0);
      ctx.stroke();

      ctx.restore();
    }
  }

  // 3. Smooth Smoothie Sliding Motion Controller
  let startTime = performance.now();
  let lastTime = startTime;
  const flightDuration = 2800; // 2.8s entrance glide
  let isFlying = true;
  let settled = false;

  // Previous coordinate for velocity calculation
  let prevX = 0;
  let prevY = 0;
  let currentTilt = 0;

  // Cubic Bezier helper for smooth curvilinear S-curve
  function cubicBezier(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return (
      mt2 * mt * p0 +
      3 * mt2 * t * p1 +
      3 * mt * t2 * p2 +
      t2 * t * p3
    );
  }

  // Quintic smoothstep easing for silky "smoothie" start & stop
  function smoothEase(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  // Interactive mouse offset
  let mouseOffset = { x: 0, y: 0, targetX: 0, targetY: 0 };
  window.addEventListener('mousemove', (e) => {
    const rx = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
    const ry = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
    mouseOffset.targetX = rx * 14;
    mouseOffset.targetY = ry * 10;
  });

  // Scroll reaction
  let scrollImpulse = 0;
  let lastScrollY = window.scrollY;
  window.addEventListener('scroll', () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    scrollImpulse = Math.max(-25, Math.min(25, dy * 0.4));
  }, { passive: true });

  // Burst helper on interaction
  function burstEffects(cx, cy, count = 15) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 60 + Math.random() * 140;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      if (i % 2 === 0) {
        particles.push(new SilverStar(cx, cy, vx * 0.7, vy * 0.7, 8 + Math.random() * 10, 1.0));
      } else {
        particles.push(new BlueRay(cx, cy, vx, vy, 25 + Math.random() * 30, 2.5));
      }
    }
  }

  btnEl.addEventListener('mouseenter', () => {
    const rect = btnEl.getBoundingClientRect();
    burstEffects(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
  });

  btnEl.addEventListener('click', () => {
    const rect = btnEl.getBoundingClientRect();
    burstEffects(rect.left + rect.width / 2, rect.top + rect.height / 2, 22);
  });

  // Coordinate caching to avoid layout thrashing in 60fps frame loop
  let cachedBtnX = 0;
  let cachedBtnY = 0;
  let canvasNeedsClear = true;
  function updateBtnCoords() {
    const rect = btnEl.getBoundingClientRect();
    cachedBtnX = rect.left + rect.width / 2;
    cachedBtnY = rect.top + rect.height * 0.8;
  }
  updateBtnCoords();
  window.addEventListener('resize', updateBtnCoords, { passive: true });
  window.addEventListener('scroll', updateBtnCoords, { passive: true });

  // Remove default CSS keyframe so JS takes full, silky smooth 60fps control
  wrapEl.style.animation = 'none';

  // 4. Main Animation Frame Loop
  function tick(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    const elapsed = now - startTime;

    // Viewport dimensions
    const W = window.innerWidth;
    const H = window.innerHeight;

    let targetX = 0;
    let targetY = 0;
    let speed = 0;

    if (isFlying && elapsed < flightDuration) {
      // ---- SMOOTHIE SLIDING ENTRANCE S-CURVE ----
      const rawProgress = Math.min(1, elapsed / flightDuration);
      const t = smoothEase(rawProgress);

      // 4 Spline Control points relative to screen
      // Starts offscreen top-left -> swoops top-right -> curves across middle-left -> glides down to bottom-right
      const p0x = -W * 0.75, p0y = -H * 0.85;
      const p1x = -W * 0.18, p1y = -H * 0.55;
      const p2x = -W * 0.52, p2y = -H * 0.25;
      const p3x = 0,         p3y = 0;

      targetX = cubicBezier(p0x, p1x, p2x, p3x, t);
      targetY = cubicBezier(p0y, p1y, p2y, p3y, t);

      // Compute instant velocity for banking tilt & particle emissions
      const vx = (targetX - prevX) / (dt || 0.016);
      const vy = (targetY - prevY) / (dt || 0.016);
      speed = Math.hypot(vx, vy);

      // Aerodynamic banking tilt (smooth rotation as it curves)
      const targetTilt = Math.max(-24, Math.min(24, vx * 0.024));
      currentTilt += (targetTilt - currentTilt) * 0.18;

      // Spawn Blue Rays & Silver Stars along the trajectory
      if (speed > 40 && particles.length < MAX_PARTICLES) {
        const btnRect = btnEl.getBoundingClientRect();
        const emitX = btnRect.left + btnRect.width / 2;
        const emitY = btnRect.top + btnRect.height / 2;

        // 1. Blue Ion Rays shooting backwards opposite to flight
        const rayAngle = Math.atan2(vy, vx) + Math.PI + (Math.random() - 0.5) * 0.4;
        const raySpeed = 120 + Math.random() * 180;
        particles.push(new BlueRay(
          emitX + (Math.random() - 0.5) * 16,
          emitY + (Math.random() - 0.5) * 16,
          Math.cos(rayAngle) * raySpeed,
          Math.sin(rayAngle) * raySpeed,
          25 + Math.min(45, speed * 0.05),
          2.5 + Math.random() * 2.5
        ));

        // 2. Sparkling Silver Stars drifting and twinkling in wake
        if (Math.random() < 0.85) {
          const starAngle = Math.atan2(vy, vx) + Math.PI + (Math.random() - 0.5) * 1.2;
          const starSpeed = 40 + Math.random() * 80;
          particles.push(new SilverStar(
            emitX + (Math.random() - 0.5) * 24,
            emitY + (Math.random() - 0.5) * 24,
            Math.cos(starAngle) * starSpeed,
            Math.sin(starAngle) * starSpeed,
            7 + Math.random() * 11,
            1.0
          ));
        }
      }

      wrapEl.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0) rotate(${currentTilt.toFixed(2)}deg)`;
      prevX = targetX;
      prevY = targetY;

    } else {
      // ---- DOCKED BUTTER-SMOOTH HOVER & GLIDE ----
      if (!settled) {
        settled = true;
        isFlying = false;
        // Celebration burst upon smooth landing
        const rect = btnEl.getBoundingClientRect();
        burstEffects(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);
        updateBtnCoords();
      }

      // Smooth damped mouse response
      mouseOffset.x += (mouseOffset.targetX - mouseOffset.x) * 0.08;
      mouseOffset.y += (mouseOffset.targetY - mouseOffset.y) * 0.08;

      // Smooth damped scroll bob
      scrollImpulse *= 0.92;

      // Harmonious levitation wave
      const tSec = now / 1000;
      const hoverX = Math.cos(tSec * 1.4) * 4 + mouseOffset.x;
      const hoverY = Math.sin(tSec * 1.8) * 7 + scrollImpulse + mouseOffset.y;
      const hoverTilt = Math.sin(tSec * 1.2) * 2.2 + mouseOffset.x * 0.3;

      wrapEl.style.transform = `translate3d(${hoverX.toFixed(2)}px, ${hoverY.toFixed(2)}px, 0) rotate(${hoverTilt.toFixed(2)}deg)`;

      // Idle emission of gentle silver star sparkles & soft blue ray glimmers (using cached coordinates to prevent layout thrashing)
      if (Math.random() < 0.28 && particles.length < MAX_PARTICLES) {
        const emitX = cachedBtnX + hoverX;
        const emitY = cachedBtnY + hoverY;

        // Occasional silver sparkle
        particles.push(new SilverStar(
          emitX + (Math.random() - 0.5) * 36,
          emitY + (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 30,
          10 + Math.random() * 25,
          5 + Math.random() * 8,
          0.85
        ));

        // Soft ion blue thruster ray
        if (Math.random() < 0.5) {
          particles.push(new BlueRay(
            emitX + (Math.random() - 0.5) * 14,
            emitY,
            (Math.random() - 0.5) * 20,
            40 + Math.random() * 50,
            16 + Math.random() * 20,
            2
          ));
        }
      }
    }

    // ---- RENDER PARTICLES ON CANVAS (Optimized: clear only when particles active) ----
    if (particles.length > 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const alive = p.update(dt);
        if (!alive) {
          particles.splice(i, 1);
        } else {
          p.draw(ctx);
        }
      }
      canvasNeedsClear = true;
    } else if (canvasNeedsClear) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvasNeedsClear = false;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
