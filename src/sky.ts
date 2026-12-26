// Звёзды плывут навстречу движению, но медленнее страницы: они далеко.

import { isStill } from "./motion";

/** Какую часть пути страницы проходит небо. */
const DEPTH = 0.35;

const stars = document.querySelector<HTMLCanvasElement>(".stars")!;
/** Высота неба: дальше оно повторяется. */
const height = () => stars.offsetHeight / 2;

/** Сколько небо прошло на этой высоте страницы. */
export const passed = (scroll: number) => (isStill() ? 0 : scroll * DEPTH);

export function move(way: number) {
  const h = height();
  stars.style.transform = `translate3d(0, ${-(((way % h) + h) % h).toFixed(2)}px, 0)`;
}

/** Небо следует за прокруткой. На подъёме наверх его ведёт ride.ts. */
export function follow() {
  if (!document.documentElement.classList.contains("riding")) move(passed(scrollY));
}

/** Путь неба на подъёме: не короче 0,7 экрана и ровно до места, где оно стоит в начале страницы. */
export function back(from: number) {
  const [h, start] = [height(), passed(from)];
  const rest = start % h;
  const length = rest < h * 0.7 ? rest + h : rest;
  return (part: number) => move(start - length * part);
}

/** Повторяемая «случайность»: небо у всех одинаковое. */
export function random(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

export function drawStars() {
  const ratio = Math.min(2, devicePixelRatio);
  const [w, h] = [stars.clientWidth, stars.clientHeight / 2];
  [stars.width, stars.height] = [w * ratio, h * 2 * ratio];
  const ctx = stars.getContext("2d")!;
  ctx.scale(ratio, ratio);
  ctx.fillStyle = "#fff";
  const next = random(26);
  // Небо нарисовано дважды, одно под другим: так его можно двигать без конца.
  const dot = (x: number, y: number, r: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    for (const top of [y - h, y, y + h, y + 2 * h]) {
      ctx.beginPath();
      ctx.arc(x, top, r, 0, 7);
      ctx.fill();
    }
  };
  for (let i = 0; i < (w * h) / 7000; i++) {
    const near = next() ** 3;
    const [x, y] = [next() * w, next() * h];
    const size = 0.7 + 1.3 * near;
    // Ближние светятся: несколько бледных кругов вместо размытия.
    if (near > 0.45) for (const [wide, alpha] of [[5, 0.03], [3.4, 0.05], [2.1, 0.1]]) dot(x, y, size * wide, alpha * near);
    dot(x, y, size, 0.28 + 0.72 * near);
  }
}
