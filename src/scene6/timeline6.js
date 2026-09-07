// The closing shot's beats, in seconds from the footer's first sight.
//
//   black -> the red furnace breathes in -> smoke -> the title card rises,
//   dissolves sharp -> the man appears in front, smoking -> the editorial
//   captions settle -> the functional footer row -> stillness, with a pulse.

const T = {
  glow: [0.1, 0.8],
  fog: [0.2, 1.0],
  word: [0.3, 1.1],
  man: [0.3, 1.1],
  caps: [0.2, 0.7],
  bar: [0.3, 0.8],
  live: 0.8,
};

export const T6 = T;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const span = ([a, b], t) => clamp01((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);

export function sample6(t) {
  return {
    glow: ease(span(T.glow, t)),
    fog: ease(span(T.fog, t)),
    word: span(T.word, t),
    man: ease(span(T.man, t)),
    caps: span(T.caps, t),
    bar: span(T.bar, t),
    live: t >= T.live,
  };
}
