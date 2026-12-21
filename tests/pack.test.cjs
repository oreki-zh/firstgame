const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { createHash } = require('node:crypto')
const read = (path) => readFileSync(resolve(__dirname, '..', path))

test('browser asset URLs change with their contents, including the map CSS', () => {
  const entry = read('index.html').toString()
  const assets = [
    ...entry.matchAll(/(?:href|src)="(web\/[^"?]+)(?:\?v=([^"]+))?"/g),
  ]
  assert.ok(assets.some(([, path]) => path === 'web/game.css'))
  for (const [, path, version] of assets) {
    const expected = createHash('sha256')
      .update(read(path))
      .digest('hex')
      .slice(0, 12)
    assert.equal(version, expected, 'Run node web/pack.mjs to refresh ' + path)
  }
})

test('offline map has its own styles, artwork and SVG safeguards', () => {
  const bundle = read('snow-letter.html').toString()
  assert.doesNotMatch(bundle, /(?:href|src)="web\/|url\((?:art|vendor)\//)
  assert.match(bundle, /<svg id="paths"[^>]*fill="none"/)
  assert.match(bundle, /width="100" height="110" viewBox="0 0 100 110"/)
  assert.ok(bundle.includes(read('web/art/chart.png').toString('base64')))
})
