const test = require('node:test')
const assert = require('node:assert/strict')
const Fight = require('../web/combat.js')

function advance(game, n) {
  for (let tick = 0; tick < n; tick++) game.advance()
}

test('commands preempt a charged swing but the weapon and normal hit can land together', () => {
  const events = []
  const game = new Fight((e) => events.push(e.label))
  const h = game.heroes[0]
  h.bar = [h.period[0] - 1, h.period[1], h.period[2] - 1]
  h.wind = 1
  game.issue(0, 0)
  game.advance()
  assert.deepEqual(events, ['破冰斩'])
  game.advance()
  assert.deepEqual(events, ['破冰斩', '蓄力劈', '普攻'])
})

test('changing and cancelling advance orders and holding a full gauge', () => {
  const game = new Fight()
  const h = game.heroes[0]
  game.issue(0, 0)
  game.issue(0, 2)
  game.issue(0, null)
  h.auto = false
  const saved = h.bar[0]
  advance(game, 100)
  assert.equal(game.executed, 0)
  assert.equal(h.bar[0], saved)
  assert.equal(h.bar[2], h.period[2])
  game.issue(0, 1)
  assert.equal(h.shield, 22)
  assert.equal(h.bar[2], 0)
  game.issue(0, 0)
  game.issue(0, 2)
  advance(game, h.period[2])
  assert.equal(game.executed, 2)
  assert.equal(h.kit, false)
  game.issue(0, 2)
  assert.equal(h.order, null)
})

test('cards require full charge and share it, 合拍 releases both queued skills', () => {
  const game = new Fight()
  assert.equal(game.play(3), false)
  game.card = game.cardMax
  game.issue(0, 1)
  game.issue(1, 0)
  const arrival = game.arrival
  assert.equal(game.play(3), true)
  assert.equal(game.executed, 2)
  assert.equal(game.arrival, arrival + 40)
  assert.equal(game.heroes[1].shield, 22)
  assert.equal(game.play(0), false)
  assert.equal(game.card, 0)
})

test('逆风 only weakens the next blow and a fallen hero is not targeted again', () => {
  const game = new Fight()
  game.card = game.cardMax
  game.play(2)
  const h = game.heroes[0]
  const hp = h.hp,
    n = game.damage
  game.enemy()
  assert.equal(h.hp, hp - n)
  assert.equal(game.weak, false)
  h.hp = 1
  game.enemy()
  game.enemy()
  assert.equal(h.hp, 0)
  assert.equal(game.target, 1)
  const hp2 = game.heroes[1].hp
  game.enemy()
  assert.ok(game.heroes[1].hp < hp2)
})

test('idle party eventually retreats, active party can win and results are terminal', () => {
  for (const active of [false, true]) {
    const game = new Fight()
    for (let i = 0; i < 2400 && game.status === 'live'; i++) {
      if (active) {
        game.heroes.forEach((h, j) => {
          if (h.order === null) game.issue(j, 0)
        })
        if (game.status === 'live') game.play(0)
      }
      game.advance()
    }
    assert.equal(game.status, active ? 'won' : 'lost')
    const before = JSON.stringify(game)
    advance(game, 300)
    game.issue(1, 0)
    game.play(2)
    assert.equal(JSON.stringify(game), before)
  }
})

test('only a living traveler with a full, uncommitted action needs a choice', () => {
  const game = new Fight()
  advance(game, 90)
  assert.equal(game.ready(0), false)
  assert.equal(game.ready(1), false)
  game.advance()
  assert.equal(game.ready(0), true)
  game.issue(0, 0)
  assert.equal(game.ready(0), false)
  game.issue(1, 0)
  advance(game, 40)
  assert.equal(game.executed, 2)
  assert.equal(game.ready(1), false)
  assert.equal(game.ready(null), false)
})
test('合拍 exposes both choices, then skips fallen, queued and finished actors', () => {
  const game = new Fight()
  game.card = game.cardMax
  game.play(3)
  assert.equal(game.ready(0), true)
  assert.equal(game.ready(1), true)
  game.issue(0, 1)
  assert.equal(game.ready(0), false)
  assert.equal(game.ready(1), true)
  game.heroes[1].hp = 0
  assert.equal(game.ready(1), false)
  game.card = game.cardMax
  game.play(3)
  assert.equal(game.ready(0), true)
  assert.equal(game.ready(1), false)
  game.status = 'won'
  assert.equal(game.ready(0), false)
})
