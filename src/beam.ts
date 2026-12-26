// Свет, который бежит по обеим линиям впереди движения и тает к хвосту.

const NS = "http://www.w3.org/2000/svg";

export const smooth = (t: number) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * t * (t * (6 * t - 15) + 10);
};

/** Ломаная вдоль линии между двумя высотами экрана. */
export function along(x: (y: number) => number, from: number, to: number) {
  let d = "";
  for (let y = from; y < to + 10; y += 10) d += `${d ? "L" : "M"}${x(Math.min(y, to)).toFixed(1)} ${Math.min(y, to).toFixed(1)}`;
  return d;
}

/** Рисует свет в `svg`. `name` отличает его градиенты от чужих. */
export function beam(svg: SVGElement, name: string) {
  const sides = [-1, 1].map((side) => {
    const id = side < 0 ? "left" : "right";
    const fade = document.createElementNS(NS, "linearGradient");
    fade.id = `${name}-${id}`;
    fade.setAttribute("class", id);
    fade.setAttribute("gradientUnits", "userSpaceOnUse");
    fade.setAttribute("x2", "0");
    fade.innerHTML = '<stop offset="0" stop-opacity="0" /><stop offset="0.06" /><stop offset="0.3" stop-opacity="0.55" /><stop offset="1" stop-opacity="0" />';
    svg.append(fade);
    const paths = ["halo", ""].map((kind) => {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("class", `light ${kind}`);
      path.style.stroke = `url(#${fade.id})`;
      svg.append(path);
      return path;
    });
    return { side, fade, paths };
  });

  /** `t` — доля пути, `way` — вниз (1) или вверх (-1), `x(side, y)` — где линия на высоте экрана `y`. */
  return (t: number, way: number, x: (side: number, y: number) => number) => {
    const h = innerHeight;
    // Срывается с дальнего края первым, ведёт за собой и уходит за другой край.
    const run = 0.8 * smooth(t / 0.45) + 0.9 * smooth((t - 0.55) / 0.45) - 0.05;
    const head = way < 0 ? h * (1 - run) : h * run;
    const tail = head - way * h * (0.2 + 0.7 * Math.sin(Math.PI * t));
    const [from, to] = [Math.max(0, Math.min(head, tail)), Math.min(h, Math.max(head, tail))];
    for (const { side, fade, paths } of sides) {
      fade.setAttribute("y1", head.toFixed(1));
      fade.setAttribute("y2", tail.toFixed(1));
      const d = t > 0 && t < 1 && from < to ? along((y) => x(side, y), from, to) : "";
      for (const path of paths) path.setAttribute("d", d);
    }
  };
}
