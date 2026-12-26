// Доводка прокрутки: человек крутнул колесо — страница сама мягко доезжает до следующей остановки.
//
// Один жест — одна остановка. Пока страница едет и пока человек ещё докручивает после неё, лишние щелчки колеса
// и инерция тачпада не считаются. Повернуть назад можно в любой момент. Полосу прокрутки не трогаем.
// Пальцем то же самое делает сам браузер (scroll-snap в style.css); пока едем мы, он не вмешивается.

import { isStill } from "./motion";

/** Дорога на один экран, мс: плавный разгон и плавное торможение, как на подъёме наверх. */
const TIME = 1300;
/** Ближе этого (точек) считаем, что приехали. */
const NEAR = 4;
/** Перерыв в прокрутке, после которого начинается новый жест, и отдых на остановке, мс. */
const [PAUSE, REST] = [200, 250];
/** Кто крутит без перерыва, едет дальше через столько мс. Затухающая инерция тачпада до этого шага не дотягивает. */
const [HOLD, FIRM] = [900, 60];
/** Случайное касание тачпада меньше этого страницу не сдвигает. */
const START = 24;

/** `onMove(t, way)` — доля пройденной дороги и её направление; 1 — приехали или остановились. */
export function glide(places: () => number[], onMove: (t: number, way: number) => void) {
  let target: number | null = null;
  let at = 0;
  let velocity = 0;
  let last = 0;
  /** Нынешняя дорога: откуда, с какой скоростью (точек за дорогу), когда началась и сколько длится. */
  let road = { from: 0, speed: 0, start: 0, time: TIME };
  let frame = 0;
  let arrived = -Infinity;
  let wheelAt = -Infinity;
  /** Жест уже сдвинул страницу. */
  let spent = false;
  let sum = 0;

  const root = document.documentElement;

  function stop() {
    root.classList.remove("gliding");
    cancelAnimationFrame(frame);
    target = null;
    velocity = 0;
    arrived = Math.min(arrived, performance.now()); // остановили на полпути
    onMove(1, 1);
  }

  function tick(now: number) {
    if (target === null) return;
    if (Math.abs(scrollY - at) > 3) return stop(); // страницу двинули иначе, например полосой прокрутки
    last = now;
    const { from, speed, start, time } = road;
    const t = Math.min(1, Math.max(0, (now - start) / time));
    const way = target - from;
    const [c3, c4, c5] = [10 * way - 6 * speed, -15 * way + 8 * speed, 6 * way - 3 * speed];
    const before = Math.abs(at - target);
    const place = from + t * (speed + t * t * (c3 + t * (c4 + t * c5)));
    velocity = (speed + t * t * (3 * c3 + t * (4 * c4 + t * 5 * c5))) / time;
    if (before > NEAR && Math.abs(place - target) <= NEAR) arrived = now;
    if (t === 1) {
      scrollTo(0, target);
      return stop();
    }
    scrollTo(0, place);
    at = Math.abs(scrollY - place) < 2 ? place : scrollY; // у края страницы
    onMove(t, Math.sign(way));
    frame = requestAnimationFrame(tick);
  }

  function go(place: number) {
    if (isStill()) return scrollTo(0, place);
    if (target === null) {
      root.classList.add("gliding");
      at = scrollY;
      velocity = 0;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    // Свернули на ходу — новая дорога начинается с нынешней скорости, без рывка.
    const time = TIME * Math.min(1.15, Math.max(0.6, Math.sqrt(Math.abs(place - at) / innerHeight)));
    road = { from: at, speed: velocity * time, start: last, time };
    target = place;
    arrived = Infinity;
  }

  const next = (way: number) => {
    const from = target !== null && Math.abs(scrollY - target) <= NEAR ? target : scrollY;
    const list = places();
    return way > 0 ? list.find((p) => p > from + NEAR) : list.findLast((p) => p < from - NEAR);
  };
  /** Едем, и ещё не приехали. */
  const moving = () => target !== null && Math.abs(scrollY - target) > NEAR;

  function push(way: number): boolean {
    const back = moving() && Math.sign(target! - scrollY) !== way;
    if (moving() && !back) return false;
    if (!back && performance.now() - arrived < REST) return false;
    const place = next(way);
    if (place !== undefined) go(place);
    return true;
  }

  addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || isStill()) return;
    e.preventDefault();
    const now = performance.now();
    const delta = e.deltaY * [1, 33, innerHeight][e.deltaMode];
    const way = Math.sign(delta);
    if (now - wheelAt > PAUSE || way !== Math.sign(sum || way)) {
      spent = false;
      sum = 0;
    }
    wheelAt = now;
    sum += delta;
    if (spent && !moving() && now - arrived > HOLD && Math.abs(delta) >= FIRM) spent = false;
    if (spent || Math.abs(sum) < START) return;
    push(way);
    spent = true; // и отклонённый жест истрачен: человек всё ещё докручивает
  }, { passive: false });

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || isStill() || (e.target as Element).closest?.("button, input, summary")) return;
    const way = { PageDown: 1, ArrowDown: 1, " ": e.shiftKey ? -1 : 1, PageUp: -1, ArrowUp: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    if (!e.repeat) push(way);
  });
  addEventListener("touchstart", stop, { passive: true });

  return go;
}
