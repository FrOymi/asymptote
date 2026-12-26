// Прогулка по лаунчеру: прокрутка водит по его экранам, а в конце пути светает.

import { beam } from "./beam";
import { glide } from "./glide";
import { setLight, setTheme } from "./light";
import "./language";
import { branch, trace } from "./lines";
import { ride } from "./ride";
import { drawStars, follow, random } from "./sky";
import { DEFAULT_THEME, PRESETS } from "./themes";

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const frame = find<HTMLIFrameElement>("iframe");
const finale = find<HTMLElement>(".finale");
const hero = find<HTMLElement>(".hero");
const view = find<HTMLElement>(".view");
const steps = [...document.querySelectorAll<HTMLElement>("[data-stop]")];
const dawn = find<HTMLInputElement>("#dawn");
const swatches = find<HTMLElement>(".swatches");
/** Телефон: та же граница, что в style.css. */
const narrow = () => innerWidth < 900;

setTheme(DEFAULT_THEME);

// ---- лаунчер: живой, но управляет им страница ----

let stop = "";
let ready = false;
const say = (message: object) => frame.contentWindow?.postMessage(message, "*");

addEventListener("message", ({ source, data }) => {
  if (source !== frame.contentWindow || !data?.ready) return;
  ready = true;
  if (stop) say({ stop });
  say({ preset: chosen, dawn: dawn.checked });
});

let chosen = "star";
function choose(id: string) {
  chosen = id;
  const { offline, online } = PRESETS.find((p) => p.id === id)!;
  setTheme({ preset: id, offline, online });
  say({ preset: id });
  for (const button of swatches.children) button.setAttribute("aria-pressed", String((button as HTMLElement).dataset.preset === id));
}
const names = swatches.dataset.names!.split("|");
for (const [i, { id, offline, online }] of PRESETS.entries()) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.preset = id;
  button.textContent = names[i];
  button.style.setProperty("--night", offline.accent);
  button.style.setProperty("--dawn", online.accent);
  button.onclick = () => choose(id);
  swatches.append(button);
}
choose(chosen);

// Свет меняет переключатель у цветов, а в конце пути рассвет наступает сам.
let arrived = false;
let light = 0;
function shine() {
  const next = dawn.checked || arrived ? 1 : 0;
  if (next === light) return;
  setLight((light = next));
  // На телефоне окно лаунчера во всю ширину: ночное посреди рассвета, оно смотрелось бы чужим.
  if (narrow()) say({ dawn: next === 1 });
}
dawn.addEventListener("change", () => {
  shine();
  say({ dawn: dawn.checked });
});

/** Какую часть лаунчера показать: левый верхний угол и ширина в его точках. На телефоне — крупнее. */
const CLOSE: Record<string, { wide: number[]; narrow: number[] }> = {
  play: { wide: [0, 0, 1120], narrow: [276, 90, 640] },
  mods: { wide: [280, 36, 840], narrow: [290, 40, 600] },
  packs: { wide: [280, 36, 840], narrow: [290, 40, 545] },
  colors: { wide: [0, 0, 1120], narrow: [276, 90, 640] },
};
function aim() {
  // Строки модов тянутся до края окна: на телефоне само окно уже, иначе они обрезались бы.
  frame.style.width = stop === "mods" && narrow() ? "890px" : "";
  const [x, y, w] = CLOSE[stop || "play"][narrow() ? "narrow" : "wide"];
  frame.style.transform = `scale(${view.clientWidth / w}) translate(${-x}px, ${-y}px)`;
}

// ---- остановки ----

function show(next: string) {
  if (next === stop) return;
  stop = next;
  aim();
  if (ready) say({ stop });
}

const watch = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) show((target as HTMLElement).dataset.stop!);
  }
}, { rootMargin: "-55% 0px -45%" });
steps.forEach((step) => watch.observe(step));

new IntersectionObserver(([{ isIntersecting }]) => {
  arrived = isIntersecting;
  shine();
}, { rootMargin: "0px 0px -50%" }).observe(finale);

// ---- рисунок пути ----

/** Две ветви гиперболы во всю страницу: от краёв экрана к кнопке в самом конце. */
let spread = (_y: number) => 0;
function drawLines() {
  const w = document.documentElement.clientWidth;
  const h = document.body.offsetHeight;
  const last = w < 900 ? 150 : 190;           // половина расстояния в конце: чуть шире кнопки
  const first = w / 2 + 30 - last;            // насколько шире в начале
  const soon = w < 900 ? 25 : 90;             // сколько остаётся через один экран
  spread = branch(last, first, soon);
  trace(":is(.lines:not(.ride), .flow)", spread, w, h);
  const y = hero.offsetHeight * 0.5;
  hero.style.setProperty("--ask-x", `${w / 2 - spread(y)}px`);
  hero.style.setProperty("--ask-y", `${y}px`);
  find<SVGElement>(".lines").style.height = `${h}px`;
}

/** Холмы и лес: те же, что в лаунчере. */
function drawHills() {
  const svg = find<SVGElement>(".hills");
  const w = svg.clientWidth;
  const h = svg.clientHeight;
  const scale = Math.max(w, 900);
  const next = random(5);
  svg.querySelectorAll("path").forEach((path, i) => {
    const { base, swing, waves, seed } = [
      { base: 0.68, swing: 0.2, waves: 2.1, seed: 3 }, { base: 0.45, swing: 0.15, waves: 3.1, seed: 17 }, { base: 0.23, swing: 0.11, waves: 4.3, seed: 29 },
    ][i];
    const ridge = (x: number) => {
      const t = (x / scale) * waves * Math.PI + seed;
      return h * (1 - base - swing * (Math.sin(t) * 0.55 + Math.sin(t * 2.3 + seed) * 0.28 + Math.sin(t * 5.1 + seed * 2) * 0.1));
    };
    let d = `M0 ${h}`;
    for (let x = 0; x <= w + 6; x += 6) d += `L${x} ${ridge(x).toFixed(1)}`;
    d += `L${w} ${h}Z`;
    const tall = h * [0, 0.09, 0.16][i];
    for (let x = 0; tall && x < w; x += tall * 0.3) {
      const size = tall * (0.55 + 0.6 * next());
      if (Math.sin(x * 0.011 + i * 4) + Math.sin(x * 0.027 + i) + next() * 0.7 < 0.75) continue;
      const y = ridge(x) + 3;
      const half = size * 0.2;
      const right = [[0.45, 0.4], [0.25, 0.4], [0.75, 0.7], [0.45, 0.7], [1, 1]];
      d += `M${x.toFixed(1)} ${(y - size).toFixed(1)}`;
      for (const [a, b] of right) d += `L${(x + half * a).toFixed(1)} ${(y - size * (1 - b)).toFixed(1)}`;
      for (const [a, b] of right.reverse()) d += `L${(x - half * a).toFixed(1)} ${(y - size * (1 - b)).toFixed(1)}`;
      d += "Z";
    }
    path.setAttribute("d", d);
  });
}

let width = 0;
let height = 0;
function draw() {
  aim();
  const [w, h] = [document.documentElement.clientWidth, document.body.offsetHeight];
  if (w === width && h === height) return;
  [width, height] = [w, h];
  drawLines();
  drawStars();
  drawHills();
}
new ResizeObserver(draw).observe(document.body);
draw();

// ---- прокрутка ----

const top = (element: Element) => Math.round(element.getBoundingClientRect().top + scrollY);
/** Начало, каждая остановка и самый низ. */
const places = () => [0, ...steps.map(top), document.documentElement.scrollHeight - innerHeight];
const lights = document.createElementNS("http://www.w3.org/2000/svg", "svg");
lights.setAttribute("class", "lines ride");
lights.setAttribute("aria-hidden", "true");
document.body.append(lights);
const shineAlong = beam(lights, "glide");
const go = glide(places, (t, way) => shineAlong(t, way, (side, y) => lights.clientWidth / 2 + side * spread(scrollY + y)));
/** «Что внутри», по «Дальше» на каждом слайде и «Наверх»: все в одной точке экрана, у каждого слайда своя. */
const buttons = [...document.querySelectorAll<HTMLElement>("a.next, a.back")];
buttons.slice(0, -1).forEach((button, i) => button.addEventListener("click", (e) => {
  e.preventDefault();
  go(places()[i + 1]);
  if (!e.detail) buttons[i + 1].focus({ preventScroll: true }); // с клавиатуры можно идти дальше тем же Enter
}));
/** «Дальше» приезжает снизу со своим слайдом, а когда слайд уходит вверх, тает на месте, не заезжая под окно лаунчера. */
function settle() {
  const small = narrow();
  const screen = hero.offsetHeight;
  // На телефоне слайд тает целиком, пока его листают, а окно лаунчера проступает по пути с первого экрана.
  view.style.opacity = small ? part(1.1 - view.getBoundingClientRect().top / screen / 0.8) : "";
  for (const step of steps) {
    const y = step.getBoundingClientRect().top;
    const { classList } = step.querySelector(".onward")!;
    classList.toggle("here", !small && y < 1);
    classList.toggle("gone", !small && y < -12);
    step.style.opacity = small ? part(1.05 - Math.abs(y) / screen / 0.6) : "";
  }
}
const part = (x: number) => Math.min(1, Math.max(0, x)).toFixed(3);
addEventListener("scroll", settle, { passive: true });
addEventListener("resize", settle);
addEventListener("scroll", follow, { passive: true });
addEventListener("resize", follow);
follow();
settle();

find<HTMLElement>("a.back").addEventListener("click", async (e) => {
  e.preventDefault();
  show("play");
  // Солнце уходит вниз — темнеет; первый экран должен приехать уже ночным.
  setTimeout(() => {
    arrived = false;
    shine();
  }, 400);
  await ride(spread);
  if (!e.detail) buttons[0].focus({ preventScroll: true });
});

const ask = find<HTMLElement>(".ask");
ask.addEventListener("click", () => ask.setAttribute("aria-expanded", String(ask.ariaExpanded !== "true")));
