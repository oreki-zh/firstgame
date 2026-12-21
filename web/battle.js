const battleModes = ['悬停暂停', '悬停慢放', '就绪暂停']
const trialKey = 'snow-pass-trials-focus'
const battleTips = [
  '指向旅人或卡牌时暂停，移开或确认后继续',
  '指向旅人或卡牌时降到 ¼ 速，移开或确认后继续',
  '行动就绪自动暂停，提前下令可跳过特写',
]
let preferredMode = 2
let historyRows = []
try {
  const saved = JSON.parse(localStorage.getItem(trialKey) || '[]')
  if (Array.isArray(saved))
    historyRows = saved
      .filter(
        (r) =>
          Array.isArray(r) &&
          r.length === 7 &&
          r.every(Number.isFinite) &&
          (r[0] === -1 || battleModes[r[0]]),
      )
      .slice(0, 4)
} catch {}

// All pixel motifs are drawn on a 24-unit grid.
function token(kind) {
  const icons = {
    star: '<path fill="#a35337" d="M1 19h5v-4h4v-4h5v4h-3v4H8v2H1z"/><path fill="#d78c41" d="M4 12h3V9h3V6h2v5H9v3H4zm6 9h3v-3h3v-3h2v4h-3v3h-5z"/><path fill="#733828" d="M14 2h6v2h2v6h-2v2h-6v-2h-2V4h2z"/><path fill="#d86941" d="M14 4h6v6h-6z"/><path fill="#ffe3a4" d="M14 4h4v2h-2v2h-2z"/>',
    fire: '<path fill="#754b37" d="M3 17h5v2h8v-2h5v3h-5v2H8v-2H3z"/><path fill="#a95131" d="M9 17v-2H6V8h3v2h2V6h2V1h2v4h2v4h2v6h-3v2z"/><path fill="#efae53" d="M10 16v-4h2V9h2v3h2v4z"/>',
    wind: '<path fill="#386060" d="M3 8h13V5h-3v2h-3V4h2V2h5v2h2v5h-2v2H3zm3 5h15v3H6zm-4 4h10v2h2v3h-3v-2H2z"/><path fill="#b57c3b" d="M1 4h5v2H1zm16 14h5v2h-5z"/>',
    pair: '<path fill="#396458" d="M1 19h2v-4h2v-4h2V7h3v4h2v4h3v5H1z"/><path fill="#b47a40" d="M9 20v-3h2v-4h2V9h2V5h2v4h2v4h2v4h2v3z"/><path fill="#fff6d7" d="M6 12h4v2H6zm8-2h4v2h-4z"/><path fill="#b75b39" d="M2 2h4v4H2z"/>',
    pause: '<path fill="currentColor" d="M5 3h5v18H5zm9 0h5v18h-5z"/>',
    play: '<path fill="currentColor" d="M6 3v18l14-9z"/>',
    close:
      '<path stroke="currentColor" stroke-width="2.5" d="m5 5 14 14M19 5 5 19"/>',
  }
  return (
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    icons[kind] +
    '</svg>'
  )
}

function openBattle(trip = null) {
  const root = $('#battle')
  if (root.open) return
  const find = (selector) => root.querySelector(selector)
  const all = (selector) => root.querySelectorAll(selector)
  const byId = (id) => find('#' + id)
  const ends = trip || {}
  const handlers = new AbortController()
  const listen = (el, name, fn) =>
    el.addEventListener(name, fn, { signal: handlers.signal })
  let game,
    phase,
    mode = preferredMode,
    manual,
    hovered,
    selected,
    overlay,
    previous,
    lag,
    raf
  let idle, slow, pauses, slows, lastSpeed, modeChanges, log, lastTick
  let stage
  // A deferred order stays available without repeatedly stealing the camera.
  const shown = new Set()
  const focus = () =>
    phase === 'live' && game.ready(selected) ? selected : null
  const nextReady = () =>
    game.heroes.findIndex((_, i) => game.ready(i) && !shown.has(i))
  const secs = (n) => (Math.ceil(n / 2) / 10).toFixed(1) + 's'
  const clock = (seconds) =>
    Math.floor(seconds / 60) +
    ':' +
    String(Math.floor(seconds) % 60).padStart(2, '0')
  const name = (i) => (i === 2 ? '雪角兽' : i === 3 ? '岑夏' : cast[i + 1][0])
  const gauge = (id) => '<span class="meter"><i id="' + id + '"></i></span>'
  const box = (
    i,
  ) => `<button type="button" data-hero="${i}" class="unit" aria-label="给${name(i)}下令">
    <span class="unit-head">${portrait(i + 1)}<b>${name(i)}</b><small id="weapon${i}">${game.heroes[i].weapon}</small><strong id="life${i}"></strong></span>
    ${['普攻', '武器', '行动'].map((label, j) => `<span class="meterline line${j}"><span>${label}</span>${gauge('u' + i + 'g' + j)}<small id="t${i}${j}"></small></span>`).join('')}
    <span class="order" id="order${i}"></span></button>`
  const actor = (
    i,
  ) => `<button class="actor" id="actor${i}" data-hero="${i}" aria-label="${name(i)}的行动">
   <span class="actor-label"><b>${name(i)}</b><small id="defense${i}"></small>${gauge('health' + i)}</span>
   <span class="body-sprite">${avatar(i + 1)}</span></button>`
  function start(newMode) {
    stage?.dispose()
    shown.clear()
    game = new PassFight(effect)
    phase = 'ready'
    mode = newMode
    preferredMode = mode
    manual = false
    hovered = null
    selected = null
    overlay = ''
    lag = 0
    idle = slow = pauses = slows = modeChanges = 0
    lastSpeed = 1
    lastTick = -1
    log = []
    root.innerHTML = `
      <header class="battle-head">
        <div>${icon('swords')}<b>松火山口</b><span>${trip ? '途中遭遇' : '战斗演练'}</span></div>
        <div class="pace"><span id="rate"></span><time id="elapsed">0:00</time></div>
        <nav><button id="playpause"></button><button id="help">说明</button><button id="exit" aria-label="${trip ? '撤退' : '退出演练'}">${trip ? '撤退' : token('close')}</button></nav>
      </header>
      <div id="field">
        <div id="boss"><div><b>雪角兽</b><strong id="bossLife"></strong></div>${gauge('bossMeter')}
          <div id="warning"></div>
        </div>
        ${actor(1)}${actor(0)}
        <div class="actor" id="actor2"><div class="body-sprite"></div></div>
        <div id="banner"></div>
        <div id="feed" role="status"></div>
      </div>
      <section class="console">
        <div class="battle-strip"><div id="modes">${battleModes.map((m, i) => `<button data-mode="${i}">${m}</button>`).join('')}</div>
          <span id="instruction"></span>
          <button id="records">战报</button>
        </div>
        <div class="deck">
          ${box(0)}${box(1)}
          <section class="hand">
            <div class="unit-head">${portrait(0)}<b>岑夏</b><span>领队卡牌</span>${gauge('deckMeter')}<strong id="cardTime"></strong></div>
            <div class="cards">${PassFight.cards
              .map(
                (
                  [label, desc],
                  i,
                ) => `<button data-card="${i}" class="battle-card">
              ${token(['star', 'fire', 'wind', 'pair'][i])}<b>${label}</b><small>${desc}</small></button>`,
              )
              .join('')}</div>
          </section>
        </div>
      </section>
      <div id="sheet" hidden></div>`
    all('[data-hero]').forEach(
      (b) => (b.onclick = () => orders(+b.dataset.hero)),
    )
    all('[data-card]').forEach((b) => (b.onclick = () => play(+b.dataset.card)))
    all('[data-mode]').forEach(
      (b) => (b.onclick = () => switchMode(+b.dataset.mode)),
    )
    byId('exit').onclick = exitFight
    byId('playpause').onclick = pause
    byId('help').onclick = help
    byId('records').onclick = records
    byId('banner').innerHTML =
      '<button class="primary" id="begin">' +
      token('play') +
      '开始战斗</button>'
    byId('begin').onclick = pause
    previous = performance.now()
    paint()
    if (!root.open) root.showModal()
    stage = Alpine.mount(byId('field'), true)
    stage?.step(0, null, game, 0)
    root.scrollTop = 0
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(loop)
  }
  function speed() {
    if (phase !== 'live' || overlay || manual || focus() !== null) return 0
    if (hovered || selected !== null) return [0, 0.25, 1][mode]
    return 1
  }
  function pause() {
    if (overlay || phase === 'done') return
    if (phase === 'ready') {
      dismiss()
      phase = 'live'
      byId('banner').replaceChildren()
      tone(392)
      previous = performance.now()
    } else if (speed() === 0) {
      manual = false
      dismiss()
    } else manual = true
    hovered = null
    paint()
  }
  function switchMode(i) {
    if (mode === i) return
    if (phase === 'live') modeChanges++
    mode = preferredMode = i
    hovered = null
    paint()
  }
  function dismiss() {
    hovered = null
    selected = null
    overlay = ''
    byId('sheet').hidden = true
    byId('sheet').replaceChildren()
    for (const section of all('header,#field,.console')) section.inert = false
  }
  function close() {
    stage?.dispose()
    cancelAnimationFrame(raf)
    handlers.abort()
    root.close()
    root.replaceChildren()
    if (location.hash === '#battle') {
      try {
        history.replaceState(null, '', location.pathname + location.search)
      } catch {}
    }
    if (panel.open) panel.focus()
  }
  function modal(title, body, buttons, type = 'info') {
    if (focus() !== null) shown.delete(selected)
    selected = null
    hovered = null
    overlay = type
    const sheet = byId('sheet')
    sheet.hidden = false
    for (const section of all('header,#field,.console')) section.inert = true
    sheet.innerHTML = `<section class="notice" role="dialog" aria-label="${title}"><h2>${title}</h2>${body}
      <div class="modal-actions">${buttons.map(([label]) => '<button>' + label + '</button>').join('')}</div></section>`
    sheet.querySelectorAll('button').forEach(
      (b, i) =>
        (b.onclick = () => {
          buttons[i][1]()
          if (root.open && phase !== 'done') paint()
        }),
    )
    sheet.querySelector('.notice').scrollTop = 0
    sheet.querySelector('button:last-child').focus({ preventScroll: true })
    paint()
  }
  function exitFight() {
    if (!trip && phase === 'ready') return close()
    modal(
      trip ? '撤回松烟村？' : '结束本次演练？',
      trip
        ? '<p>撤退会损失最多 1 份口粮，旅人的成长仍然保留。</p>'
        : '<p>旅程进度会保留。本场未完成，成绩不会计入对比。</p>',
      [
        [
          trip ? '撤回松烟村' : '退出演练',
          () => {
            close()
            ends.lose?.()
          },
        ],
        ['返回战斗', dismiss],
      ],
    )
  }
  function help() {
    modal(
      '山口交战',
      `<p>赶走雪角兽。看它头顶预告的目标和伤害，抢在下一击前防护或治疗。两人都倒下时战斗结束。</p>
      <dl>
        <dt>普攻</dt><dd>自动攻击。点旅人可停用，保留进度。</dd>
        <dt>武器</dt><dd>自动发动。陆遥蓄力 1.2 秒再劈砍，造成 22 伤害。白芷的药藤箭造成 12 伤害，全队回复 5。</dd>
        <dt>行动</dt><dd>三种模式下，行动条满都会暂停并推近镜头。点技能或道具立即行动，点稍后可保留满条。也可以提前点旅人预排一招，条满直接执行。下令优先，蓄力期间普攻会等到落斧。</dd>
        <dt>卡牌</dt><dd>岑夏在场外指挥。金条满后任选一张，四张牌共享下一次充能。</dd>
      </dl><p>${battleTips[mode]}。空格可随时切换暂停，手动暂停时能连下多条指令。按 Esc 取消选择。</p>`,
      [['知道了', dismiss]],
    )
  }
  function records() {
    modal(
      '交战记录',
      log.length
        ? '<div class="events">' +
            log
              .slice(-50)
              .reverse()
              .map(
                ([t, line]) =>
                  '<div><time>' + clock(t / 20) + '</time>' + line + '</div>',
              )
              .join('') +
            '</div>'
        : '<p>开战后会记录最近 50 次行动。</p>',
      [['返回', dismiss]],
    )
  }
  function orders(i) {
    if (overlay || phase === 'done') return
    if (selected === i) {
      dismiss()
      return paint()
    }
    const h = game.heroes[i]
    if (!h.hp) return
    selected = i
    const sheet = byId('sheet')
    sheet.hidden = false
    const skills = [...PassFight.skills[i], PassFight.items]
    sheet.innerHTML = `<section class="command" aria-label="${name(i)}的指令"><div>${portrait(i + 1)}<b>${name(i)}</b><span id="queueTime" aria-live="polite"></span><button id="cancel" aria-label="关闭指令">${token('close')}</button></div>
      ${skills
        .map(
          (
            [title, desc],
            n,
          ) => `<button data-skill="${n}" ${n === 2 && !h.kit ? 'disabled' : ''}><b>${title}</b>
        <small>${n === 2 && !h.kit ? '已用完' : desc}</small>${h.order === n ? icon('check') : icon('next')}</button>`,
        )
        .join('')}
      <footer><button id="toggleHit">${h.auto ? '停用' : '开启'}普攻</button><button id="clearOrder" ${h.order === null ? 'disabled' : ''}>撤销预排</button><button id="later">稍后行动</button></footer></section>`
    const confirm = () => {
      dismiss()
      tone(330)
      paint()
    }
    byId('cancel').onclick = confirm
    byId('later').onclick = confirm
    byId('toggleHit').onclick = () => {
      h.auto = !h.auto
      confirm()
    }
    byId('clearOrder').onclick = () => {
      game.issue(i, null)
      confirm()
    }
    all('[data-skill]').forEach(
      (b) =>
        (b.onclick = () => {
          game.issue(i, +b.dataset.skill)
          confirm()
        }),
    )
    paint()
  }
  function play(i) {
    if (overlay || phase !== 'live') return
    if (game.play(i)) {
      if (focus() === null) dismiss()
      else hovered = null
      paint()
    }
  }
  function effect({ actor, label, targets, kind }) {
    stage?.effect(actor, targets)
    const pos = actor === 3 ? '#field' : '#actor' + actor
    const node = find(pos + ' .body-sprite')
    const format = (n) =>
      typeof n === 'string'
        ? n
        : n > 0
          ? '+' + n
          : n === 0
            ? kind === 'incoming'
              ? '抵挡'
              : '已满'
            : String(n)
    const message =
      name(actor) +
      ' · ' +
      label +
      '　' +
      targets.map(([j, n]) => name(j) + ' ' + format(n)).join('　')
    log.push([game.tick, message])
    if (log.length > 50) log.shift()
    if (label !== '普攻' && label !== '药藤') {
      byId('feed').textContent = message
    }
    if (!reduced && actor !== 3 && label !== '药藤') {
      const lunge = actor === 2 ? -48 : 26
      node.animate(
        [
          { translate: '0' },
          { translate: lunge + 'px -5px', offset: 0.45 },
          { translate: '0' },
        ],
        { duration: 340, easing: 'ease-out' },
      )
    }
    for (const [id, n] of targets) {
      if (!n && label === '药藤') continue
      const body = byId('actor' + id)
      if (!reduced && n < 0) {
        body
          .querySelector('.body-sprite')
          .animate(
            [{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }],
            260,
          )
        // Moving the effect only keeps the clickable character still.
        const fx = document.createElement('i')
        fx.className =
          'impact ' + (actor === 1 ? 'arrow' : actor === 3 ? 'meteor' : 'cut')
        const from =
          actor === 1
            ? byId('actor1').offsetLeft -
              body.offsetLeft -
              body.clientWidth * 0.36
            : 0
        const start =
          actor === 1
            ? from + 'px -4vh'
            : actor === 3
              ? '15vw -30vh'
              : '-10px 10px'
        body.append(fx)
        fx.animate(
          [
            { translate: start, opacity: 0 },
            { opacity: 1, offset: 0.25 },
            { translate: '0', opacity: 1, offset: 0.7 },
            { opacity: 0 },
          ],
          { duration: 330, easing: 'ease-out' },
        )
        fx.dataset.until = game.tick + 7
      }
      const float = document.createElement('span')
      float.className = 'hit ' + kind
      float.textContent =
        (kind === 'shield' ? '盾 ' : kind === 'card' ? label + ' ' : '') +
        format(n)
      float.style.left =
        30 + (body.querySelectorAll('.hit').length % 3) * 21 + '%'
      body.append(float)
      float.onanimationend = () => float.remove()
      float.dataset.until = game.tick + 19
    }
    tone(
      {
        incoming: 123,
        weapon: 277,
        skill: 390,
        heal: 520,
        card: 660,
        shield: 440,
      }[kind] || 196,
      kind === 'hit' ? 0.08 : 0.22,
    )
  }
  function summary(row) {
    const [i, won, time, stops, wait, decisions, drags] = row
    return (
      '<tr><td>' +
      (battleModes[i] || '混合') +
      ' · ' +
      (won ? '胜' : '败') +
      '</td><td>' +
      time +
      ' 秒</td><td>' +
      stops +
      ' / ' +
      drags +
      '</td><td>' +
      wait +
      ' 秒</td><td>' +
      decisions +
      '</td></tr>'
    )
  }
  function finish() {
    phase = 'done'
    const won = game.status === 'won'
    const row = [
      modeChanges ? -1 : mode,
      Number(won),
      Math.round(game.tick / 2) / 10,
      pauses,
      Math.round((idle + slow) / 100) / 10,
      game.orders + game.played,
      slows,
    ]
    if (!trip) {
      historyRows = [row, ...historyRows].slice(0, 4)
      try {
        localStorage.setItem(trialKey, JSON.stringify(historyRows))
      } catch {}
    }
    if (won) melody()
    const body = `<p>${won ? '雪角兽退回了松林。' : '两人都已倒下。下次可以试试在踏雪前用护盾或逆风。'}${trip ? (won ? '运粮人送来 1 份口粮。' : '撤退将损失最多 1 份口粮。') : ''}</p>
      <div class="score">普攻 ${game.autoHits}　·　武器 ${game.procs}　·　执行指令 ${game.executed}　·　出牌 ${game.played}</div>
      <table><thead><tr><th>模式</th><th>战斗</th><th>停 / 慢</th><th>思考</th><th>操作</th></tr></thead>
      <tbody>${(trip ? [row] : historyRows).map(summary).join('')}</tbody></table>
      <small>首行为本场。战斗按游戏时间计，停 / 慢分别是暂停和慢放次数，思考为两者合计用时。操作统计下令和出牌，含改令。</small>`
    const retry = (mode + 1) % 3
    modal(
      won ? '山路通了' : '暂时撤退',
      body,
      trip
        ? [
            [
              won ? '前往松火营地' : '撤回松烟村',
              () => {
                close()
                ;(won ? trip.win : trip.lose)()
              },
            ],
          ]
        : [
            ['回到旅程', close],
            ['再试一次', () => start(mode)],
            ['试试' + battleModes[retry], () => start(retry)],
          ],
      'result',
    )
  }
  function textAt(id, str) {
    const el = byId(id)
    if (el.textContent !== str) el.textContent = str
  }
  function fill(id, value) {
    byId(id).style.transform = 'scaleX(' + Math.max(0, Math.min(1, value)) + ')'
  }
  function paint() {
    if (phase !== 'done' && game.status !== 'live') return finish()
    for (const i of shown) if (!game.ready(i)) shown.delete(i)
    if (phase === 'live' && !overlay) {
      if (selected !== null && !game.heroes[selected].hp) dismiss()
      const next = nextReady()
      if (next !== -1 && focus() === null) return orders(next)
    }
    const choice = focus()
    if (choice !== null) shown.add(choice)
    root.classList.toggle('choosing', choice !== null)
    const pace = speed()
    const live = phase === 'live'
    root.dataset.rate = pace
    root.dataset.phase = phase
    for (const anim of byId('field').getAnimations({ subtree: true })) {
      anim.playbackRate = phase === 'ready' ? 1 : pace
    }
    const action = phase === 'ready' ? '开始' : pace ? '暂停' : '继续'
    if (byId('playpause').textContent !== action)
      byId('playpause').innerHTML = token(pace ? 'pause' : 'play') + action
    textAt(
      'rate',
      phase === 'ready'
        ? '战前准备'
        : overlay
          ? '已暂停'
          : choice !== null
            ? '选择行动'
            : manual
              ? '手动暂停'
              : pace === 0
                ? '悬停暂停'
                : pace < 1
                  ? '慢放 ×¼'
                  : '实时',
    )
    textAt('elapsed', clock(game.tick / 20))
    textAt(
      'instruction',
      phase === 'ready'
        ? '行动条满时自动暂停，也可以提前点旅人下令'
        : choice !== null
          ? name(choice) + ' 已就绪，选择技能或道具。稍后行动可保留满条。'
          : manual
            ? '可以连续下令，按空格继续'
            : hovered?.hasAttribute('data-card') &&
                game.card < game.cardMax &&
                !mode
              ? '卡牌尚未就绪，移开鼠标继续充能'
              : battleTips[mode],
    )
    all('[data-mode]').forEach((b, i) =>
      b.setAttribute('aria-pressed', String(i === mode)),
    )
    textAt('bossLife', game.hp + ' / ' + game.max)
    fill('bossMeter', game.hp / game.max)
    const foe = game.target === 2 ? '全队' : name(game.target)
    textAt(
      'warning',
      game.intent[0] +
        ' → ' +
        foe +
        '  −' +
        game.damage +
        '　' +
        secs(game.arrival),
    )
    byId('warning').classList.toggle('urgent', game.arrival <= 45)
    textAt(
      'cardTime',
      game.card === game.cardMax ? '可出牌' : secs(game.cardMax - game.card),
    )
    fill('deckMeter', game.card / game.cardMax)
    all('[data-card]').forEach((b, i) => {
      b.setAttribute(
        'aria-disabled',
        String(!live || game.card < game.cardMax || (i === 2 && game.weak)),
      )
    })
    for (const [i, h] of game.heroes.entries()) {
      const ready = h.bar[2] === h.period[2]
      textAt('life' + i, h.hp + ' / ' + h.max)
      textAt('weapon' + i, h.shield ? '护盾 +' + h.shield : h.weapon)
      textAt('defense' + i, h.shield ? '盾 ' + h.shield : '')
      byId('actor' + i).classList.toggle('charging', !!h.wind && !!h.hp)
      fill('health' + i, h.hp / h.max)
      all('[data-hero="' + i + '"]').forEach((el) => {
        el.disabled = !h.hp
        el.classList.toggle('primed', ready && !!h.hp)
        el.classList.toggle('chosen', selected === i)
      })
      for (let j = 0; j < 3; j++) {
        const left = h.period[j] - h.bar[j]
        const charging = j === 1 && h.wind
        fill(
          'u' + i + 'g' + j,
          charging ? 1 - h.wind / 24 : h.bar[j] / h.period[j],
        )
        textAt(
          't' + i + j,
          !h.hp
            ? '—'
            : !j && !h.auto
              ? '停用'
              : charging
                ? '蓄力'
                : left
                  ? secs(left)
                  : j === 2
                    ? '就绪'
                    : '等待',
        )
      }
      const skill = h.order === 2 ? '急救包' : PassFight.skills[i][h.order]?.[0]
      textAt(
        'order' + i,
        !h.hp
          ? '已倒下'
          : skill
            ? '已预排 · ' + skill
            : ready
              ? '下达指令 ›'
              : '预排指令 ›',
      )
      if (selected === i) {
        if (!h.hp) dismiss()
        else {
          textAt(
            'queueTime',
            ready ? '选择行动' : secs(h.period[2] - h.bar[2]) + ' 后行动',
          )
          byId('clearOrder').hidden = ready
          byId('later').hidden = !ready
          byId('clearOrder').disabled = h.order === null
          find('[data-skill="2"]').disabled = !h.kit
          all('[data-skill]').forEach((b, j) => {
            const mark = b.querySelector('svg')
            if (mark.dataset.checked !== String(h.order === j)) {
              mark.outerHTML = icon(h.order === j ? 'check' : 'next')
              b.querySelector('svg').dataset.checked = String(h.order === j)
            }
          })
        }
      }
    }
  }
  function loop(now) {
    if (!root.open) return
    const ms = Math.max(0, Math.min(200, now - previous))
    previous = now
    if (phase === 'live' && !overlay && !document.hidden) {
      const factor = speed()
      if (factor !== lastSpeed) {
        if (factor === 0) pauses++
        else if (factor < 1) slows++
      }
      lastSpeed = factor
      if (factor === 0) idle += ms
      else if (factor < 1) slow += ms
      lag += ms * factor
      while (lag >= PassFight.step && game.status === 'live') {
        game.advance()
        lag -= PassFight.step
        if (nextReady() !== -1) {
          lag = 0
          break
        }
      }
      if (lastTick !== game.tick) {
        lastTick = game.tick
        all('[data-until]').forEach((el) => {
          if (game.tick >= +el.dataset.until) el.remove()
        })
        paint()
      }
    }
    stage?.step(ms, focus(), game, speed())
    if (phase !== 'done') raf = requestAnimationFrame(loop)
  }
  const zone = '[data-hero],[data-card]'
  let cursor = null
  listen(root, 'pointermove', (e) => {
    if (e.pointerType === 'touch' || overlay || phase !== 'live') return
    const active = e.target.closest(zone)
    if (active === cursor) return
    cursor = active
    hovered = active && !active.disabled ? active : null
    paint()
  })
  listen(root, 'pointerleave', () => {
    cursor = null
    if (hovered) {
      hovered = null
      paint()
    }
  })
  listen(root, 'click', (e) => {
    if (selected !== null && !e.target.closest('button,.command')) {
      dismiss()
      paint()
    }
  })
  listen(root, 'cancel', (e) => {
    e.preventDefault()
    if (phase === 'done') return
    if (overlay || selected !== null) {
      dismiss()
      paint()
    } else exitFight()
  })
  listen(document, 'keydown', (e) => {
    if (e.code === 'Space') {
      if (overlay) return
      e.preventDefault()
      if (!e.repeat) pause()
    }
  })
  listen(document, 'visibilitychange', () => {
    previous = performance.now()
    if (document.hidden && phase === 'live') {
      manual = true
      paint()
    }
  })
  start(preferredMode)
}
