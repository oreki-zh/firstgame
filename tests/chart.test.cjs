const test = require('node:test')
const assert = require('node:assert/strict')
const chart = require('../web/chart.js')

test('each trail joins two marked places and has a positive length', () => {
  assert.equal(chart.places.length, chart.points.length)
  for (const [key, [km, path]] of Object.entries(chart.routes)) {
    const [from, to] = key.split('').map(Number)
    assert.ok(path.startsWith('M' + chart.points[from].join(' ') + ' '))
    assert.ok(path.endsWith(' ' + chart.points[to].join(' ')))
    assert.ok(km > 0)
    assert.ok(chart.destinations(from).includes(to))
    assert.equal(chart.distance(from, to), km)
  }
})

test('both choices lead to camp and the gate, with no direct shortcut', () => {
  assert.deepEqual(
    chart.points.map((_, i) => chart.destinations(i)),
    [[1, 2], [3], [3], [4], []],
  )
  const via = (i) => chart.distance(0, i) + chart.distance(i, 3)
  assert.ok(via(2) > via(1))
})

test('the selected route becomes solid and only reachable stops show distances', () => {
  for (const branch of [1, 2]) {
    const visits = []
    for (const at of [0, branch, 3, 4]) {
      visits.push(at)
      const pins = chart.pins({ at, visits })
      const links = chart.links({ at, visits })
      assert.equal(pins.match(/class="spot current"/g)?.length, 1)
      assert.ok(pins.includes(chart.places[at] + ' · 所在位置'))
      assert.equal(
        links.match(/class="passed"/g)?.length ?? 0,
        visits.length - 1,
      )
      const next = chart.destinations(at)
      assert.equal(links.match(/class="active"/g)?.length ?? 0, next.length)
      assert.equal(pins.match(/ km<\/small>/g)?.length ?? 0, next.length)
      for (const to of next)
        assert.ok(
          pins.includes(
            chart.places[to] + ' · ' + chart.distance(at, to) + ' km',
          ),
        )
    }
  }
})
