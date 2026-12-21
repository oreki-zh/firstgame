// Keep the web entry point and the portable HTML on the same build.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(new URL(path, import.meta.url))
// Strip existing query strings before reading local files. An updated script
// or stylesheet must never reuse its previous URL in the browser cache.
const entry = read('../index.html').toString()
const asset = /((?:href|src)="web\/)([^"?]+)(?:\?v=[a-f0-9]+)?"/g
const source = entry.replace(asset, '$1$2"')
const versioned = source.replace(asset, (_, prefix, file) => {
  const version = createHash('sha256')
    .update(read(file))
    .digest('hex')
    .slice(0, 12)
  return prefix + file + '?v=' + version + '"'
})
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
const html = source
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
if (entry !== versioned)
  writeFileSync(new URL('../index.html', import.meta.url), versioned)
writeFileSync(new URL('../snow-letter.html', import.meta.url), html)
