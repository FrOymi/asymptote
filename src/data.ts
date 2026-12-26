// Страница о данных: те же небо и линии, что на главной, только без прогулки.

import "./language";
import { setTheme } from "./light";
import { branch, trace } from "./lines";
import { drawStars, follow } from "./sky";
import { DEFAULT_THEME } from "./themes";

setTheme(DEFAULT_THEME);

let size = "";
function draw() {
  const [w, h] = [document.documentElement.clientWidth, document.body.offsetHeight];
  if (size === `${w} ${h}`) return;
  size = `${w} ${h}`;
  // Линии идут по бокам от текста, на телефоне — у самых краёв.
  const last = Math.min(w / 2 - 10, 400);
  const first = w / 2 + 30 - last;
  trace(".lines", branch(last, first, Math.min(first / 2, 60)), w, h);
  document.querySelector<SVGElement>(".lines")!.style.height = `${h}px`;
  drawStars();
}
new ResizeObserver(draw).observe(document.body);
draw();

addEventListener("scroll", follow, { passive: true });
addEventListener("resize", follow);
follow();
