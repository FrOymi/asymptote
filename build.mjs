// Собирает index.html и data.html на обоих языках, launcher.html (живой лаунчер), main.js и data.js. Инструменты и исходники берутся из соседней папки лаунчера, в неё ничего не пишется.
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
for (const name of ["main", "data"]) {
  await build({
    root: here, configFile: false, logLevel: "warn", publicDir: false, cacheDir: path.join(out, "cache"),
    build: { target: "es2022", outDir: path.join(out, name), emptyOutDir: true, lib: { entry: `src/${name}.ts`, formats: ["iife"], name: "page", fileName: () => `${name}.js` } },
  });
  fs.copyFileSync(path.join(out, name, `${name}.js`), path.join(here, `${name}.js`));
}
fs.rmSync(out, { recursive: true });

// Всегда последний релиз лаунчера. Чтобы ссылка не менялась, файл в каждом релизе называется одинаково, без номера версии.
const installer = "https://github.com/FrOymi/asymptote-launcher/releases/latest/download/Asymptote-setup.exe";
const issues = "https://github.com/FrOymi/asymptote-launcher/issues";
// Адрес самого сайта: нужен поисковикам, чтобы связать страницы на двух языках. Переедет сайт — поменять здесь.
const site = "https://froymi.github.io/asymptote/";

// Русская страница лежит в корне, английская в en/. Как и в лаунчере, решает язык системы: если он не русский, человек сразу попадает на английскую;
// выбор ссылкой важнее (?ru), и запоминать его в браузере не нужно.
const places = {
  ru: { lang: "ru", root: "", name: "Русский", folder: "", query: "?ru" },
  en: { lang: "en", root: "../", name: "English", folder: "en/", query: "" },
};
const pages = { "page.html": "index.html", "page-data.html": "data.html" };

/** Список языков: названия на них самих, нынешний отмечен. */
const languages = (here, file) => Object.values(places).map(({ lang, name, folder, query }) =>
  `<a href="${here.root}${folder}${file}${query}" lang="${lang}" hreflang="${lang}"${lang === here.lang ? ' aria-current="true"' : ""}>${name}</a>`).join("");
/** Адреса страницы для поисковиков. У русской с ?ru: без него человека с другим языком системы (и робота Google) переносит на английскую. */
const address = ({ folder, query }, file) => `${site}${folder}${file}${query}`;
const addresses = (here, file) => [
  `<link rel="canonical" href="${address(here, file)}">`,
  ...Object.values(places).map((place) => `<link rel="alternate" hreflang="${place.lang}" href="${address(place, file)}">`),
].join("\n  ");
const rows = (list) => list.map(([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join("");

for (const [source, file] of Object.entries(pages)) {
  const template = fs.readFileSync(path.join(here, source), "utf8");
  for (const [lang, place] of Object.entries(places)) {
    const text = texts[lang];
    const redirect = lang === "ru" ? `  <script>if (!/^ru/.test(navigator.language) && location.search !== "?ru") location.replace("en/${file}" + location.hash);</script>\n` : "";
    const values = { ...place, ...text, installer, issues, addresses: addresses(place, file), languages: languages(place, file), home: `index.html${place.query}`, data: `data.html${place.query}`, dataNetList: rows(text.dataNetList) };
    const page = template.replace(/ *\{\{redirect\}\}\r?\n/, redirect).replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!values[key] && key !== "root") throw new Error(`Нет текста «${key}» (${lang})`);
      return values[key];
    });
    fs.mkdirSync(path.join(here, place.folder), { recursive: true });
    fs.writeFileSync(path.join(here, place.folder, file), page);
  }
}

// Карта сайта: по ней поисковики находят все страницы.
const all = Object.values(pages).flatMap((file) => Object.values(places).map((place) => `  <url><loc>${address(place, file)}</loc></url>\n`));
fs.writeFileSync(path.join(here, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.join("")}</urlset>\n`);
