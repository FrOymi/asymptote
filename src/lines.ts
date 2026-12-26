// Две ветви гиперболы: сближаются вдоль страницы и не касаются.

/** Расстояние от середины до линии: `last` в пределе, на `first` больше в начале, через один экран остаётся `soon`. */
export function branch(last: number, first: number, soon: number) {
  const shift = (soon * innerHeight) / (first - soon);
  return (y: number) => last + (first * shift) / (y + shift);
}

/** Рисует обе линии внутри `selector` на странице шириной `w` и высотой `h`, чуть дальше её края: шаг редкий, и иначе они не дошли бы до низа. */
export function trace(selector: string, spread: (y: number) => number, w: number, h: number) {
  for (const side of [-1, 1]) {
    let d = "";
    for (let y = 0; y < h + 80; y += y < innerHeight * 2 ? 8 : 80) d += `${d ? "L" : "M"}${(w / 2 + side * spread(y)).toFixed(1)} ${y}`;
    for (const path of document.querySelectorAll(`${selector} .${side < 0 ? "left" : "right"}`)) path.setAttribute("d", d);
  }
}
