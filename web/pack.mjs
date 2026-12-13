// Bundle the local browser game into a single portable HTML document.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(new URL(path, import.meta.url))
const css = read('game.css')
  .toString()
  .replace(
    /url\((art\/[^)]+)\)/g,
    (_, file) =>
      'url(data:image/png;base64,' + read(file).toString('base64') + ')',
  )
const html = read('../index.html')
  .toString()
  .replace(
    '<link rel="stylesheet" href="web/game.css">',
    () => '<style>' + css + '</style>',
  )
  .replace(
    /<script src="web\/([^"]+)"><\/script>/g,
    (_, file) => '<script>' + read(file) + '</script>',
  )
writeFileSync(new URL('../snow-letter.html', import.meta.url), html)
