// The finale's canvas: background plate (red/cyan cybernetic horizon + fog), staged and breathing.
// Zero photo cutouts of human figures.

import { program, unitQuad, texture, upload, bind, loadImage } from '../gl/renderer.js';
import { V6, F6_PLATE } from '../gl/shaders6.js';

const FRAME = [1600, 900];

export class Finale {
  constructor(back, glB) {
    this.back = { canvas: back, gl: glB };
    this.pB = { plate: program(glB, V6, F6_PLATE, 'plate6') };
    this.quadB = unitQuad(glB);
    this.texB = { plate: texture(glB), grain: texture(glB, { wrap: 'repeat' }) };
    this.par = { x: 0, y: 0 };
  }

  async load() {
    const [plate, grain] = await Promise.all([
      loadImage('public/fin/plate.jpg'),
      loadImage('public/tex/grain.png'),
    ]);
    upload(this.back.gl, this.texB.plate, plate);
    upload(this.back.gl, this.texB.grain, grain);
  }

  resize(w, h, dpr) {
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (this.back.canvas.width !== W || this.back.canvas.height !== H) {
      this.back.canvas.width = W;
      this.back.canvas.height = H;
    }
    this.back.gl.viewport(0, 0, W, H);
    this.cssW = w;
    this.cssH = h;
    const s = Math.max(w / FRAME[0], h / FRAME[1]);
    this.fit = { s, ox: (w - FRAME[0] * s) / 2, oy: (h - FRAME[1] * s) / 2 };
  }

  render(t, s) {
    const aspect = this.cssW / this.cssH;
    const f = this.fit;
    const sx = this.cssW / (FRAME[0] * f.s);
    const sy = this.cssH / (FRAME[1] * f.s);
    const ox = -f.ox / (FRAME[0] * f.s);
    const oy = -f.oy / (FRAME[1] * f.s);

    const gl = this.back.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.quadB);
    const pr = this.pB.plate;
    gl.useProgram(pr.p);
    gl.uniform1i(pr.u.uPlate, bind(gl, this.texB.plate, 0));
    gl.uniform1i(pr.u.uGrain, bind(gl, this.texB.grain, 1));
    gl.uniform4f(pr.u.uCover, sx, sy, ox, oy);
    gl.uniform1f(pr.u.uTime, t);
    gl.uniform1f(pr.u.uAspect, aspect);
    gl.uniform1f(pr.u.uGlow, s.glow);
    gl.uniform1f(pr.u.uWord, s.word);
    gl.uniform2f(pr.u.uPar, this.par.x, this.par.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }
}
