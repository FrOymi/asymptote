// Лаунчер внутри сайта: настоящий интерфейс с поддельной программой (mock.ts лаунчера).
// Нажимать его нельзя: экраны и темы переключает страница.

import { PRESETS } from "@launcher/design/themes";
import { api } from "@launcher/lib/api";
import { app } from "@launcher/lib/app.svelte";
import type { Library, PackVersion } from "@launcher/lib/types";
import found from "./found.json";

const tell = (message: object) => parent.postMessage({ from: "asymptote", ...message }, "*");
/** Язык страницы: launcher.html#en */
const language = location.hash === "#en" ? "en" : "ru";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Страницу листает человек, поэтому лаунчер внутри неё не берёт фокус.
HTMLElement.prototype.focus = () => {};

// Настоящая выдача Modrinth, сохранённая заранее (fetch-found.mjs): сама страница никуда не обращается.
api.searchPacks = async () => ({ found: found.packs, total: found.packs.length });
api.searchContent = async () => ({ found: found.mods, total: found.mods.length });
api.packVersions = async () => found.versions as PackVersion[];
api.installedProjects = async () => [];

// Моды бывают только у сборки с загрузчиком.
const FRIENDS = "b:s-druzyami";
const BUILDS: Record<string, string> = { "s-druzyami": "With friends", tehno: "Tech and trains" };
const forShow = (library: Library): Library => ({
  ...library,
  builds: library.builds.map((b) => ({
    ...b,
    name: language === "en" ? (BUILDS[b.id] ?? b.name) : b.name,
    loader: `b:${b.id}` === FRIENDS ? { kind: "fabric", version: "0.19.2" } : b.loader,
  })),
});
const { bootstrap, library } = api;
api.bootstrap = async () => {
  const data = await bootstrap();
  return { ...data, library: forShow(data.library) };
};
api.library = async () => forShow(await library());

const start = app.start.bind(app);
app.start = async () => {
  await start();
  app.settings.introAnimation = false;
  app.settings.nick = "Player";
  app.setLanguage(language);
  tell({ ready: true });
};

const GAME = "v:26.1";
/** Сколько мс идёт загрузка и сколько потом линии остаются сошедшимися. */
const [FILL, FULL] = [9000, 900];
let visit = 0;
const stops: Record<string, (still: () => boolean) => Promise<void>> = {
  /** Загрузка по кругу: линии сходятся, расходятся и сходятся снова, свет по ним течёт без остановки. */
  async play(still) {
    app.select(GAME);
    await sleep(600);
    if (!still()) return;
    app.jobs[GAME] = { kind: "play", stage: "coreFiles", doneBytes: 0, totalBytes: 1, progress: 0, files: 0, speed: 0, started: true, pack: false, cancelling: false };
    const job = app.jobs[GAME];
    let from = performance.now();
    while (still()) {
      const now = performance.now();
      const t = Math.min(1, (now - from) / FILL);
      const files = t < 0.2;
      const total = files ? 74e6 : 412e6;
      Object.assign(job, {
        progress: t, stage: files ? "coreFiles" : "assets", totalBytes: total,
        doneBytes: total * (files ? t / 0.2 : (t - 0.2) / 0.8), speed: 46e6 + 5e6 * Math.sin(Math.floor(now / 700) * 2.4),
      });
      if (now - from > FILL + FULL) from = now;
      await sleep(60);
    }
    delete app.jobs[GAME];
  },
  async mods(still) {
    app.select(FRIENDS);
    await sleep(0); // выбранная сборка должна успеть смениться
    if (!still() || !app.current) return;
    app.content.open(app.current, "mods");
    app.content.show("mods", true);
  },
  async packs(still) {
    app.addTab = "packs";
    app.screen = "add";
    for (let i = 0; i < 20 && still() && !app.packs.site.found.length; i++) await sleep(100);
    if (still() && !app.packs.chosen && app.packs.site.found[1]) void app.packs.choose(app.packs.site.found[1]);
  },
  /** Главный экран целиком: на нём видно, как меняется всё сразу. */
  async colors() {
    app.select(FRIENDS);
  },
};

addEventListener("message", ({ source, data }) => {
  if (source !== parent) return;
  if (data.stop in stops) {
    const mine = ++visit;
    void stops[data.stop](() => mine === visit);
  }
  if (typeof data.dawn === "boolean") {
    // Свет и сам переключатель внизу, без окна входа.
    app.account = data.dawn ? { uuid: "0", name: "Player" } : null;
    app.settings.mode = data.dawn ? "online" : "offline";
    app.previewLight(app.settings.mode);
  }
  const preset = PRESETS.find((p) => p.id === data.preset);
  if (preset) app.setTheme({ preset: preset.id, offline: preset.offline, online: preset.online });
});

