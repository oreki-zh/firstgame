// Bundle the local browser game into a single portable HTML document.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(new URL(path, import.meta.url))
const css = (file) =>
  read(file)
    .toString()
    .replace(
      /url\((art\/[^)]+)\)/g,
      (_, file) =>
        'url(data:image/png;base64,' + read(file).toString('base64') + ')',
    )
const html = read('../index.html')
  .toString()
  .replace(/<script>if\(location.protocol[^\n]+<\/script>/, '')
  .replace(
    /src="web\/(art\/[^"]+\.png)"/g,
    (_, path) =>
      'src="data:image/png;base64,' + read(path).toString('base64') + '"',
  )
  .replace(
    '<head>',
    () => '<head>\n<!--\n' + read('vendor/three.LICENSE') + '\n-->',
  )
  .replace(
    /<link rel="stylesheet" href="web\/([^"]+)">/g,
    (_, file) => '<style>' + css(file) + '</style>',
  )
  .replace(
    /<script src="web\/([^"]+)"><\/script>/g,
    (_, file) => '<script>' + read(file) + '</script>',
  )
writeFileSync(new URL('../snow-letter.html', import.meta.url), html)
