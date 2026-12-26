// Звёзды плывут навстречу движению, но медленнее страницы: они далеко.

import { isStill } from "./motion";

/** Какую часть пути страницы проходит небо. */
const DEPTH = 0.35;

const stars = document.querySelector<HTMLElement>(".stars")!;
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
