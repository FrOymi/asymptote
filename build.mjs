// Собирает index.html, en/index.html, launcher.html (живой лаунчер) и main.js. Инструменты и исходники берутся из соседней папки лаунчера, в неё ничего не пишется.
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import texts from "./texts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const launcher = path.resolve(here, "../asymptote-launcher/app");
const tool = (file) => import(pathToFileURL(path.join(launcher, "node_modules", file)));
const { build } = await tool("vite/dist/node/index.js");
const { svelte, vitePreprocess } = await tool("@sveltejs/vite-plugin-svelte/src/index.js");
const { viteSingleFile } = await tool("vite-plugin-singlefile/dist/esm/index.js");

const out = path.join(here, ".build");
await build({
  root: path.join(here, "demo"), configFile: false, mode: "preview", logLevel: "warn",
  cacheDir: path.join(out, "cache"),
  plugins: [svelte({ configFile: false, preprocess: vitePreprocess() }), viteSingleFile()],
  resolve: { alias: { "@launcher": path.join(launcher, "src") } },
  build: { target: "es2022", outDir: path.join(out, "demo"), emptyOutDir: true },
});
fs.copyFileSync(path.join(out, "demo/index.html"), path.join(here, "launcher.html"));
await build({
  root: here, configFile: false, logLevel: "warn", publicDir: false, cacheDir: path.join(out, "cache"),
  build: { target: "es2022", outDir: path.join(out, "page"), emptyOutDir: true, lib: { entry: "src/main.ts", formats: ["iife"], name: "page", fileName: () => "main.js" } },
});
fs.copyFileSync(path.join(out, "page/main.js"), path.join(here, "main.js"));
fs.rmSync(out, { recursive: true });

// Всегда последний релиз лаунчера. Чтобы ссылка не менялась, файл в каждом релизе называется одинаково, без номера версии.
const installer = "https://github.com/FrOymi/asymptote-launcher/releases/latest/download/Asymptote-setup.exe";

// Русская страница лежит в корне, английская в en/. Как и в лаунчере, решает язык системы: если он не русский, человек сразу попадает на английскую;
// выбор ссылкой важнее (?ru), и запоминать его в браузере не нужно.
const template = fs.readFileSync(path.join(here, "page.html"), "utf8");
const places = {
  ru: { lang: "ru", root: "", name: "Русский", file: "index.html?ru",
    redirect: '<script>if (!/^ru/.test(navigator.language) && location.search !== "?ru") location.replace("en/index.html" + location.hash);</script>' },
  en: { lang: "en", root: "../", name: "English", file: "en/index.html", redirect: "" },
};
/** Список языков: названия на них самих, нынешний отмечен. */
const languages = (here) => Object.values(places).map(({ lang, name, file }) =>
  `<a href="${here.root}${file}" lang="${lang}" hreflang="${lang}"${lang === here.lang ? ' aria-current="true"' : ""}>${name}</a>`).join("");
for (const [lang, place] of Object.entries(places)) {
  const values = { ...place, ...texts[lang], installer, languages: languages(place) };
  const page = template.replace(/ *\{\{redirect\}\}\r?\n/, place.redirect && `  ${place.redirect}\n`).replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!values[key] && key !== "root") throw new Error(`Нет текста «${key}» (${lang})`);
    return values[key];
  });
  const folder = path.join(here, place.root ? lang : "");
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "index.html"), page);
}
