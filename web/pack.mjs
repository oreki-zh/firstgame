// Bundle the local browser game into a single portable HTML document.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(new URL(path, import.meta.url))
// Large data URLs in CSS custom properties can become invalid when inlined.
// Catch that at pack time rather than shipping an atlas with a blank backdrop.
const css = (file) => {
  const source = read(file).toString()
  if (/--[\w-]+\s*:[^;]*url\(art\//.test(source))
    throw new Error(
      file + ' must put embedded artwork on a native CSS property',
    )
  return source
    .replace(
      /url\((vendor\/pixel\.woff)\)/g,
      (_, file) =>
        'url(data:font/woff;base64,' + read(file).toString('base64') + ')',
    )
    .replace(
      /url\((art\/[^)]+)\)/g,
      (_, file) =>
        'url(data:image/png;base64,' + read(file).toString('base64') + ')',
    )
}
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
    () =>
      '<head>\n<!--\n' +
      read('vendor/three.LICENSE') +
      '\n' +
      read('vendor/pixel.LICENSE') +
      '\n-->',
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
