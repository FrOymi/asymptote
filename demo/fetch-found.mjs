// Обновляет found.json: настоящая выдача поиска Modrinth для показа на сайте. Запуск: node demo/fetch-found.mjs
import fs from "node:fs";

const search = async (type) => {
  const facets = JSON.stringify([[`project_type:${type}`], ["categories:fabric"], ["versions:1.21.11"]]);
  const answer = await fetch(`https://api.modrinth.com/v2/search?limit=8&index=downloads&facets=${encodeURIComponent(facets)}`);
  if (!answer.ok) throw new Error(`Modrinth: ${answer.status}`);
  return (await answer.json()).hits.map((p) => ({
    id: p.project_id, title: p.title, author: p.author, downloads: p.downloads, description: p.description, icon: null, elsewhere: null,
  }));
};
const found = { mods: await search("mod"), packs: await search("modpack") };
// Версии нужны только у второй сборки: на сайте выбрана она (название в одну строку, и «Скачать» видно целиком).
const answer = await fetch(`https://api.modrinth.com/v2/project/${found.packs[1].id}/version`);
if (!answer.ok) throw new Error(`Modrinth: ${answer.status}`);
found.versions = (await answer.json()).filter((v) => v.version_type === "release").slice(0, 1).map((v) => ({
  id: v.id, name: v.version_number, gameVersion: v.game_versions.at(-1), loaders: v.loaders, stable: true,
}));
fs.writeFileSync(new URL("found.json", import.meta.url), JSON.stringify(found, null, 1) + "\n");
