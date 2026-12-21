// Combat runs in 50 ms steps. All gauges and effects share one clock.
class PassFight {
  static step = 50
  static cards = [
    ['落星', '造成 65 伤害'],
    ['围炉', '全队回复 24'],
    ['逆风', '下次来袭减伤 70%'],
    ['合拍', '行动条全满'],
  ]
  static skills = [
    [
      ['破冰斩', '造成 42 伤害'],
      ['护住同伴', '全队获得 22 护盾'],
    ],
    [
      ['荆棘箭', '造成 26 伤害，推迟敌袭 2 秒'],
      ['回春', '为伤势最重的同伴回复 38'],
    ],
  ]
  static items = ['急救包', '为自己回复 55，每人限用一次']
  static cycle = [
    ['顶撞', 0, 31, 120],
    ['飞石', 1, 27, 100],
    ['踏雪', 2, 28, 110],
    ['冲锋', 0, 44, 120],
    ['雪崩', 2, 35, 120],
  ]
  constructor(emit = () => {}) {
    this.emit = emit
    this.tick = 0
    this.hp = this.max = 790
    this.turn = 0
    this.arrival = this.intent[3]
    this.weak = false
    this.cardMax = 170
    this.card = 65
    this.played = 0
    this.orders = 0
    this.executed = 0
    this.autoHits = 0
    this.procs = 0
    this.status = 'live'
    // Each character has independent intervals for normal, weapon and command.
    this.heroes = [
      {
        name: '陆遥',
        weapon: '冰镐',
        hp: 140,
        period: [40, 120, 145],
        bar: [12, 12, 54],
      },
      {
        name: '白芷',
        weapon: '藤弓',
        hp: 116,
        period: [32, 112, 164],
        bar: [4, 20, 33],
      },
    ].map((h) => ({
      ...h,
      max: h.hp,
      auto: true,
      shield: 0,
      kit: true,
      order: null,
      wind: 0,
    }))
  }
  get intent() {
    return PassFight.cycle[this.turn % PassFight.cycle.length]
  }
  ready(i) {
    const h = this.heroes[i]
    return (
      this.status === 'live' &&
      !!h?.hp &&
      h.bar[2] === h.period[2] &&
      h.order === null
    )
  }
  get target() {
    const i = this.intent[1]
    return i === 2 || this.heroes[i].hp ? i : 1 - i
  }
  get damage() {
    const raw = this.intent[2] + Math.min(3, Math.floor(this.turn / 5)) * 5
    return this.weak ? Math.ceil(raw * 0.3) : raw
  }
  send(actor, label, targets, kind = 'hit') {
    this.emit({ actor, label, targets, kind })
  }
  strike(i, label, n, kind) {
    this.hp = Math.max(0, this.hp - n)
    this.send(i, label, [[2, -n]], kind)
    if (!this.hp) this.status = 'won'
  }
  restore(i, label, amount, targets, shield = false) {
    const changed = []
    for (const j of targets) {
      const h = this.heroes[j]
      if (!h.hp) continue
      const field = shield ? 'shield' : 'hp'
      const add = Math.min(amount, (shield ? 44 : h.max) - h[field])
      h[field] += add
      changed.push([j, add])
    }
    this.send(i, label, changed, shield ? 'shield' : 'heal')
  }
  issue(i, index) {
    const h = this.heroes[i]
    if (this.status !== 'live' || !h.hp || (index === 2 && !h.kit)) return
    h.order = index
    if (index === null) return
    this.orders++
    if (h.bar[2] >= h.period[2]) this.act(i)
  }
  act(i) {
    const h = this.heroes[i],
      index = h.order
    const label =
      index === 2 ? PassFight.items[0] : PassFight.skills[i][index][0]
    h.order = null
    h.bar[2] = 0
    this.executed++
    if (index === 2) {
      h.kit = false
      this.restore(i, label, 55, [i])
    } else if (!i) {
      if (index === 0) this.strike(i, label, 42, 'skill')
      else this.restore(i, label, 22, [0, 1], true)
    } else if (index === 0) {
      this.arrival += 40
      this.strike(i, label, 26, 'skill')
    } else {
      const [a, b] = this.heroes
      const most = a.hp && a.max - a.hp > b.max - b.hp ? 0 : 1
      this.restore(i, label, 38, [most])
    }
  }
  play(i) {
    if (
      this.status !== 'live' ||
      this.card < this.cardMax ||
      (i === 2 && this.weak)
    )
      return false
    this.card = 0
    this.played++
    const label = PassFight.cards[i][0]
    if (i === 0) this.strike(3, label, 65, 'card')
    if (i === 1) this.restore(3, label, 24, [0, 1])
    if (i === 2) {
      this.weak = true
      this.send(3, label, [[2, '减伤']], 'card')
    }
    if (i === 3) {
      this.send(3, label, [], 'card')
      this.heroes.forEach((h, j) => {
        if (!h.hp || this.status !== 'live') return
        h.bar[2] = h.period[2]
        if (h.order !== null) this.act(j)
      })
    }
    return true
  }
  enemy() {
    const hits = []
    const damage = this.damage,
      target = this.target
    this.heroes.forEach((h, i) => {
      if ((target !== 2 && i !== target) || !h.hp) return
      const blocked = Math.min(h.shield, damage)
      h.shield -= blocked
      const loss = Math.min(h.hp, damage - blocked)
      h.hp -= loss
      if (!h.hp) h.order = null
      hits.push([i, -loss])
    })
    this.send(2, this.intent[0], hits, 'incoming')
    this.weak = false
    this.turn++
    this.arrival = this.intent[3]
    if (!this.heroes.some((h) => h.hp)) this.status = 'lost'
  }
  advance() {
    if (this.status !== 'live') return
    this.tick++
    this.card = Math.min(this.cardMax, this.card + 1)
    this.arrival--
    for (const h of this.heroes) {
      if (!h.hp) continue
      for (let j = 0; j < 3; j++) {
        if (j === 0 && !h.auto) continue
        h.bar[j] = Math.min(h.period[j], h.bar[j] + 1)
      }
    }
    // Orders take priority. A busy axe keeps its wind-up, and a full
    // normal hit waits until the swing lands. Instant hits can coincide.
    const busy = this.heroes.map(
      (h) => h.order !== null && h.bar[2] === h.period[2],
    )
    for (let i = 0; i < 2; i++) {
      if (busy[i]) this.act(i)
      if (this.status !== 'live') return
    }
    for (let i = 0; i < 2; i++) {
      const h = this.heroes[i]
      if (!h.hp || busy[i]) continue
      if (h.bar[1] >= h.period[1]) {
        if (!i) {
          if (!h.wind) h.wind = 24
          if (--h.wind) continue
          this.strike(i, '蓄力劈', 22, 'weapon')
        } else {
          this.strike(i, '药藤箭', 12, 'weapon')
          this.restore(i, '药藤', 5, [0, 1])
        }
        this.procs++
        h.bar[1] = 0
        if (this.status !== 'live') return
      }
      if (h.auto && h.bar[0] >= h.period[0]) {
        h.bar[0] = 0
        this.autoHits++
        this.strike(i, '普攻', i ? 5 : 8)
        if (this.status !== 'live') return
      }
    }
    if (this.arrival <= 0) this.enemy()
  }
}

if (typeof module !== 'undefined') module.exports = PassFight
