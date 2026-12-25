// Подъём с последнего экрана на первый вдоль линий.
//
// Прогулка между ними вырезана: холмы уходят вниз, дальше только небо и линии, потом они расходятся и сверху приезжает
// первый экран. На деле страница сразу стоит в начале, а последний экран сдвинут на своё прежнее место.

import { isStill } from "./motion";

/** Длина пути в экранах и время, мс. */
const [LENGTH, TIME] = [2.6, 2400];

const smooth = (t: number) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * t * (t * (6 * t - 15) + 10);
};
const NS = "http://www.w3.org/2000/svg";

/** `spread(y)` — расстояние от середины страницы до линии на высоте `y`. */
export async function ride(spread: (y: number) => number) {
  const root = document.documentElement;
  if (root.classList.contains("riding")) return;
  if (isStill()) return scrollTo(0, 0);

  const hero = document.querySelector<HTMLElement>(".hero")!;
  const finale = document.querySelector<HTMLElement>(".finale")!;
  const stars = document.querySelector<HTMLCanvasElement>(".stars")!;
  const [w, h] = [root.clientWidth, innerHeight];
  const from = scrollY;
  const length = h * LENGTH;

  // Небо повторяется через экран: копия приезжает сверху ровно на место настоящего.
  const sky = stars.cloneNode() as HTMLCanvasElement;
  sky.getContext("2d")!.drawImage(stars, 0, 0);
  stars.after(sky);

  const lines = document.createElementNS(NS, "svg");
  lines.setAttribute("class", "lines ride");
  // Свет ярок впереди и тает к хвосту.
  const fades = ["left", "right"].map((name) => {
    const fade = document.createElementNS(NS, "linearGradient");
    fade.id = `ride-${name}`;
    fade.setAttribute("gradientUnits", "userSpaceOnUse");
    fade.setAttribute("x2", "0");
    fade.innerHTML = '<stop offset="0" stop-opacity="0" /><stop offset="0.06" /><stop offset="0.3" stop-opacity="0.55" /><stop offset="1" stop-opacity="0" />';
    lines.append(fade);
    return fade;
  });
  const paths = [-1, 1].flatMap((side) => ["glow", "", "light halo", "light"].map((kind) => {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("class", `${side < 0 ? "left" : "right"} ${kind}`);
    lines.append(path);
    return { path, side, light: kind.startsWith("light") };
  }));
  document.body.append(lines);

  /** Точка короткого пути → высота на настоящей странице: первый экран как есть, остальное сжато. */
  const real = (y: number) => y + (from - length) * smooth((y - h) / (length - h));

  function place(t: number) {
    const passed = length * smooth(t);
    const left = length - passed;
    finale.style.transform = `translateY(${passed - from}px)`;
    hero.style.transform = `translateY(${-left}px)`;
    stars.style.transform = `translateY(${h * smooth(t)}px)`;
    sky.style.transform = `translateY(${h * (smooth(t) - 1)}px)`;

    const line = (side: number, a: number, b: number) => {
      let d = "";
      for (let y = a; y < b + 10; y += 10) d += `${d ? "L" : "M"}${(w / 2 + side * spread(real(Math.min(y, b) + left))).toFixed(1)} ${Math.min(y, b).toFixed(1)}`;
      return d;
    };
    // Свет срывается снизу первым, ведёт за собой и уходит по расходящимся линиям за край.
    const head = h * (1.05 - 0.8 * smooth(t / 0.45) - 0.9 * smooth((t - 0.55) / 0.45));
    const tail = head + h * (0.2 + 0.7 * Math.sin(Math.PI * t));
    for (const fade of fades) {
      fade.setAttribute("y1", head.toFixed(1));
      fade.setAttribute("y2", tail.toFixed(1));
    }
    for (const { path, side, light } of paths) {
      path.setAttribute("d", !light ? line(side, 0, h) : tail > 0 && head < h ? line(side, Math.max(0, head), Math.min(h, tail)) : "");
    }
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
  for (const element of [hero, finale, stars]) element.style.transform = "";
  sky.remove();
  lines.remove();
  root.classList.remove("riding");
  kinds.forEach((kind) => removeEventListener(kind, hold, { capture: true }));
}
