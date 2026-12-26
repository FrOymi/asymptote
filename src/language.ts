// Выбор языка: закрывается щелчком мимо, по Escape и по уже выбранному языку.

const language = document.querySelector<HTMLDetailsElement>(".language")!;
addEventListener("pointerdown", (e) => {
  if (!language.contains(e.target as Node)) language.open = false;
});
language.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !language.open) return;
  language.open = false;
  language.querySelector("summary")!.focus();
});
language.querySelector("[aria-current]")!.addEventListener("click", (e) => {
  e.preventDefault();
  language.open = false;
});
