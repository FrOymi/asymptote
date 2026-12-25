// Доводка прокрутки: человек крутнул колесо — страница сама мягко доезжает до следующей остановки.
//
// Один жест — одна остановка. Пока страница едет и пока человек ещё докручивает после неё, лишние щелчки колеса
// и инерция тачпада не считаются. Повернуть назад можно в любой момент. Полосу прокрутки и касания не трогаем.

import { isStill } from "./motion";

/** Быстрота пружины: больше — резче. */
const STIFFNESS = 8;
/** Ближе этого (точек) считаем, что приехали. */
const NEAR = 4;
/** Перерыв в прокрутке, после которого начинается новый жест, и отдых на остановке, мс. */
const [PAUSE, REST] = [200, 250];
/** Кто крутит без перерыва, едет дальше через столько мс. Затухающая инерция тачпада до этого шага не дотягивает. */
const [HOLD, FIRM] = [900, 60];
/** Случайное касание тачпада меньше этого страницу не сдвигает. */
const START = 24;

export function glide(places: () => number[]) {
  let target: number | null = null;
  let at = 0;
  let velocity = 0;
  let last = 0;
  let frame = 0;
  let arrived = -Infinity;
  let wheelAt = -Infinity;
  /** Жест уже сдвинул страницу. */
  let spent = false;
  let sum = 0;

  function stop() {
    cancelAnimationFrame(frame);
    target = null;
    velocity = 0;
    arrived = Math.min(arrived, performance.now()); // остановили на полпути
  }

  function tick(now: number) {
    if (target === null) return;
    if (Math.abs(scrollY - at) > 3) return stop(); // страницу двинули иначе, например полосой прокрутки
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const rest = at - target;
    const pull = (velocity + STIFFNESS * rest) * dt;
    const decay = Math.exp(-STIFFNESS * dt);
    at = target + (rest + pull) * decay;
    velocity = (velocity - STIFFNESS * pull) * decay;
    if (Math.abs(rest) > NEAR && Math.abs(at - target) <= NEAR) arrived = now;
    if (Math.abs(at - target) < 1 && Math.abs(velocity) < 8) {
      scrollTo(0, target);
      return stop();
    }
    scrollTo(0, at);
    at = Math.abs(scrollY - at) < 2 ? at : scrollY; // у края страницы
    frame = requestAnimationFrame(tick);
  }

  function go(place: number) {
    if (isStill()) return scrollTo(0, place);
    if (target === null) {
      at = scrollY;
      velocity = 0;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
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
    if (e.ctrlKey || e.altKey || e.metaKey || isStill() || (e.target as Element).closest?.("button, a, input, summary")) return;
    const way = { PageDown: 1, ArrowDown: 1, " ": e.shiftKey ? -1 : 1, PageUp: -1, ArrowUp: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    if (!e.repeat) push(way);
  });
  addEventListener("touchstart", stop, { passive: true });

  return go;
}
