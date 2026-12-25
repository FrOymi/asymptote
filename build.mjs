// Собирает launcher.html (живой лаунчер) и main.js. Инструменты и исходники берутся из соседней папки лаунчера, в неё ничего не пишется.
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";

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
