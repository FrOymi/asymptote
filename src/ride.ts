// Подъём с последнего экрана на первый вдоль линий.
//
// Прогулка между ними вырезана: холмы уходят вниз, дальше только небо и линии, потом они расходятся и сверху приезжает
// первый экран. На деле страница сразу стоит в начале, а последний экран сдвинут на своё прежнее место.

import { along, beam, smooth } from "./beam";
import { isStill } from "./motion";
import { back } from "./sky";

/** Длина пути в экранах и время, мс. */
const [LENGTH, TIME] = [2.6, 2400];

const NS = "http://www.w3.org/2000/svg";

/** `spread(y)` — расстояние от середины страницы до линии на высоте `y`. */
export async function ride(spread: (y: number) => number) {
  const root = document.documentElement;
  if (root.classList.contains("riding")) return;
  if (isStill()) return scrollTo(0, 0);

  const hero = document.querySelector<HTMLElement>(".hero")!;
  const finale = document.querySelector<HTMLElement>(".finale")!;
  const [w, h] = [root.clientWidth, innerHeight];
  const from = scrollY;
  const length = h * LENGTH;

  const sky = back(from);

  const lines = document.createElementNS(NS, "svg");
  lines.setAttribute("class", "lines ride");
  const paths = [-1, 1].flatMap((side) => ["glow", ""].map((kind) => {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("class", `${side < 0 ? "left" : "right"} ${kind}`);
    lines.append(path);
    return { path, side };
  }));
  const light = beam(lines, "ride");
  document.body.append(lines);

  /** Точка короткого пути → высота на настоящей странице: первый экран как есть, остальное сжато. */
  const real = (y: number) => y + (from - length) * smooth((y - h) / (length - h));

  function place(t: number) {
    const passed = length * smooth(t);
    const left = length - passed;
    finale.style.transform = `translateY(${passed - from}px)`;
    hero.style.transform = `translateY(${-left}px)`;
    sky(smooth(t));

    const x = (side: number, y: number) => w / 2 + side * spread(real(y + left));
    for (const { path, side } of paths) path.setAttribute("d", along((y) => x(side, y), 0, h));
    light(t, -1, x);
  }

  /** Пока едем, страницу не крутить. */
  const hold = (e: Event) => {
    if (e instanceof KeyboardEvent && (e.key === "Tab" || e.ctrlKey || e.metaKey || e.altKey)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const kinds = ["wheel", "touchmove", "keydown"];
  kinds.forEach((kind) => addEventListener(kind, hold, { capture: true, passive: false }));

  root.classList.add("riding");
  scrollTo(0, 0);
  place(0);
  await new Promise<void>((done) => {
    let start = 0;
    requestAnimationFrame(function tick(now) {
      start ||= now;
      const t = Math.min(1, (now - start) / TIME);
      place(t);
      if (t < 1) requestAnimationFrame(tick);
      else done();
    });
  });
  for (const element of [hero, finale]) element.style.transform = "";
  lines.remove();
  root.classList.remove("riding");
  kinds.forEach((kind) => removeEventListener(kind, hold, { capture: true }));
}
