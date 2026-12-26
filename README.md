# Сайт Asymptote

Страница лаунчера [Asymptote](https://github.com/FrOymi/asymptote-launcher): **https://froymi.github.io/asymptote/**

Ошибки сайта и лаунчера — [сюда](https://github.com/FrOymi/asymptote-launcher/issues).

Не является продуктом Mojang или Microsoft.

## Как изменить

GitHub Pages показывает готовые файлы из ветки `main`. Тексты лежат в `texts.mjs`, разметка в `page.html` и `page-data.html`,
оформление в `style.css`, движение и небо в `src/`. Файлы `index.html`, `data.html`, `en/`, `main.js`, `data.js`, `launcher.html` и `sitemap.xml`
создаёт сборка, вручную их не менять.

Для сборки нужен Node.js 22 или новее и репозиторий лаунчера рядом, в папке `asymptote-launcher`: оттуда берутся инструменты и сам
лаунчер, который показан на странице. В его папке `app` один раз выполните `npm install`, затем здесь:

```
node build.mjs
```

## Лицензия

[Apache 2.0](LICENSE). Файл [NOTICE](NOTICE) с именем автора исходного кода нужно сохранить, а изменённые файлы отметить.

Шрифты [Golos Text](fonts/LICENSE-golos-text.txt) и [Sofia Sans](fonts/LICENSE-sofia-sans.txt) распространяются по лицензии SIL Open Font License.
