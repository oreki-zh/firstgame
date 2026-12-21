const $ = (selector) => document.querySelector(selector)
const panel = $('#panel'),
  world = $('#world'),
  party = $('#walkers'),
  pan = $('#pan')
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const atlasSheet = $('#atlas')
const steps = Chart.points
let mapOpen = true
$('#compass').innerHTML = Chart.compass
$('#hikers').innerHTML = [2, 1, 0].map(avatar).join('')
const hikers = Alpine.mount($('#vista'))
function mapMode(open, animate = true) {
  mapOpen = open
  $('#game').classList.toggle('charted', open)
  atlasSheet.inert = !open
  $('#mapToggle').innerHTML = icon('map') + (open ? '收起地图' : '展开地图')
  $('#mapToggle').setAttribute('aria-expanded', String(open))
  $('#mapToggle').setAttribute('aria-label', open ? '收起地图' : '展开地图')
  if (!open) Chart.foldAway(atlasSheet)
  if (open && (animate || !pan.scrollLeft)) locate(...steps[s.at], true)
  if (open && animate) {
    Chart.unfold(atlasSheet, pan, reduced)
    tone(280, 0.14)
    tone(375, 0.14, 0.085)
  }
}
document.addEventListener('keydown', (e) => {
  if (
    panel.open ||
    $('#battle').open ||
    moving ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return
  if (e.code === 'KeyM' || (e.key === 'Escape' && mapOpen)) mapMode(!mapOpen)
})
const key = 'snow-letter-1'
const places = Chart.places
const initial = () => ({
  at: 0,
  energy: 6,
  food: 2,
  coins: 1,
  job: false,
  gear: '',
  town: '',
  route: 0,
  trail: '',
  camp: [],
  log: ['桌上摆着六张照片。岑夏还差一张，就能换回三个人的归乡资格。'],
  event: '',
  visits: [0],
})
let s = initial(),
  storage = true
try {
  if (localStorage.getItem(key)) s = JSON.parse(localStorage.getItem(key))
} catch {
  storage = false
}
let audio,
  sound = false,
  timer,
  moving = false,
  must = false
const go = (title, desc, fn, off = false, cls = '', before = '') => ({
  title,
  desc,
  fn,
  off,
  cls,
  before,
})
const next = (title, fn, off = false) => go(title, '', fn, off, 'primary')
const climbed = () => s.trail === 'lead' || s.climber
const profile = (i) => (climbed() && i === 1 ? '登山家' : cast[i][1])
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s))
  } catch {
    storage = false
  }
}
function tone(freq, duration = 0.32, delay = 0) {
  if (!sound) return
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime + delay
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.045, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + duration)
}
function melody() {
  ;[293.66, 440, 493.88, 659.25].forEach((f, i) => tone(f, 1.6, 0.25 * i))
}
function notify(str) {
  clearTimeout(timer)
  $('#toast').textContent = str
  timer = setTimeout(() => ($('#toast').textContent = ''), 2700)
}
function resources() {
  return (
    '<div class="stats"><b>体力 ' +
    s.energy +
    ' / 8</b><b>口粮 ' +
    s.food +
    '</b><b>金币 ' +
    s.coins +
    '</b></div>'
  )
}
function person(i, words) {
  return (
    '<div class="person">' +
    avatar(i) +
    '<div><b>' +
    cast[i][0] +
    ' · ' +
    profile(i) +
    '</b><br>' +
    words +
    '</div></div>'
  )
}
function show(pic, tag, title, content, choices, locked = false) {
  must = locked
  const hero =
    pic < 0
      ? ''
      : '<div class="picture" style="background-position:' +
        (pic % 3) * 50 +
        '% ' +
        Math.floor(pic / 3) * 100 +
        '%"></div>'
  panel.innerHTML =
    hero +
    (must ? '' : '<button class="close" aria-label="关闭">×</button>') +
    '<div class="body"><div class="kicker">' +
    tag +
    '</div><h2 id="heading">' +
    title +
    '</h2>' +
    content +
    choices
      .map(
        ({ title, desc, off, cls, before }) =>
          '<button class="action ' +
          (cls || 'choice') +
          '" ' +
          (off ? 'disabled' : '') +
          '>' +
          before +
          '<span><b>' +
          title +
          '</b>' +
          (desc ? '<small>' + desc + '</small>' : '') +
          '</span>' +
          icon(cls.includes('chosen') ? 'check' : 'next') +
          '</button>',
      )
      .join('') +
    '</div>'
  if (!locked) panel.querySelector('.close').onclick = hide
  panel.querySelectorAll('.action').forEach(
    (b, i) =>
      (b.onclick = () => {
        tone(510)
        choices[i].fn()
      }),
  )
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
}
function hide() {
  panel.close()
  must = false
}
panel.oncancel = (e) => {
  if (must) e.preventDefault()
}
panel.onclick = (e) => {
  let rect = panel.getBoundingClientRect()
  if (
    !must &&
    e.target === panel &&
    (e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom)
  )
    hide()
}
function placeWalker(el, x, y) {
  el.style.left = x / 16 + '%'
  el.style.top = y / 9 + '%'
}
function locate(x, y, follow = false) {
  placeWalker(party.lastElementChild, x, y)
  if (follow && world.clientWidth > pan.clientWidth)
    pan.scrollLeft = (x / 1600) * world.clientWidth - pan.clientWidth * 0.45
}
const available = () => Chart.destinations(s.at)
function render() {
  const night = s.at >= 3
  $('#game').classList.toggle('night', night)
  const tile = s.at + 1
  $('.local-art').style.backgroundPosition =
    (tile % 3) * 50 + '% ' + Math.floor(tile / 3) * 100 + '%'
  $('#vista').dataset.place = s.at
  hikers?.visit(s.at)
  $('#paths').innerHTML = Chart.links(s)
  $('#places').innerHTML = Chart.pins(s)
  document.querySelectorAll('.spot').forEach((b, i) => {
    b.onclick = () => {
      if (i === s.at && i !== 0) mapMode(false)
      else select(i)
    }
    const highlight = (on) =>
      $('#r' + s.at + i)?.parentElement.classList.toggle('hovered', on)
    b.onpointerenter = b.onfocus = () => highlight(true)
    b.onpointerleave = b.onblur = () => highlight(false)
  })
  party.innerHTML = [2, 1, 0].map(avatar).join('')
  locate(...steps[s.at])
  const task = [
    '选择一条路，前往归乡门',
    '前往松火营地',
    '前往松火营地',
    '前往归乡门，拍下极光',
    '翻开最后一页',
  ][s.at]
  const button = (id, ic, label, cls = 'plate') =>
    '<button id="' +
    id +
    '" class="' +
    cls +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    icon(ic) +
    (cls === 'square' ? '' : '<span>' + label + '</span>') +
    '</button>'
  $('#hud').innerHTML =
    '<div id="title"><div class="meta">雪境来信<i></i>卷一</div><h1>霜落山脉</h1><div id="goal">' +
    icon('flag') +
    task +
    '</div></div>' +
    '<div class="tools"><div class="bar"><span>' +
    icon(night ? 'moon' : 'sun') +
    ['07:30', '11:00', '14:00', '19:00', '23:00'][s.at] +
    '</span><span title="体力">' +
    icon('heart') +
    s.energy +
    '<small>/8</small></span><span title="口粮">' +
    icon('bread') +
    s.food +
    '</span></div>' +
    button('practice', 'swords', '战斗演练') +
    button(
      'sound',
      sound ? 'sound' : 'mute',
      sound ? '关闭音效' : '开启音效',
      'square',
    ) +
    button('menu', 'menu', '菜单', 'square') +
    '</div>' +
    '<button id="mapToggle" aria-controls="atlas"></button>' +
    '<button id="local"><small>' +
    (s.at === 0 ? '进村' : s.at === 4 ? '看结局' : '回看旅记') +
    '</small>' +
    Chart.symbol(s.at) +
    places[s.at] +
    ' ' +
    icon('next') +
    '</button>' +
    '<div class="team plate">' +
    cast
      .map(
        ([n], i) =>
          '<button aria-label="' + n + '">' + portrait(i) + n + '</button>',
      )
      .join('') +
    '</div>' +
    '<div class="nav">' +
    button('journal', 'book', '旅记') +
    button('outer', 'door', '外世界') +
    button(
      'move',
      'next',
      s.at === 0 ? '选择路线' : s.at === 4 ? '看结局' : '继续前行',
      'primary',
    ) +
    '</div>'
  mapMode(mapOpen, false)
  $('#mapToggle').onclick = () => mapMode(!mapOpen)
  $('#local').onclick = () =>
    s.at === 0 ? town() : s.at === 4 ? ending() : journal()
  $('#menu').onclick = menu
  $('#practice').onclick = () => openBattle()
  $('#outer').onclick = outer
  $('#journal').onclick = journal
  $('#move').onclick = () =>
    s.at === 4 ? ending() : s.at === 0 ? routes() : select(available()[0])
  document
    .querySelectorAll('.team button')
    .forEach((b, i) => (b.onclick = () => partyInfo(i)))
  $('#sound').onclick = () => {
    if (!audio) audio = new AudioContext()
    sound = !sound
    if (sound) {
      audio.resume()
      melody()
    }
    render()
  }
}
function menu() {
  show(
    -1,
    '卷一　/　雪境来信',
    '桌边手记',
    '<p>你住在阁楼，能指挥桌上的三位旅人。他们想拍下第七处奇观，找到回家的路。</p><p>点村庄分派同伴，点外世界打工采购。按 M 展开或收起地图。沿虚线选路，到营地过夜。体力耗尽会撤回村庄。</p><div class="stats">' +
      (storage
        ? '进度自动保存在当前浏览器'
        : '浏览器未开放存储，本次进度仅在当前页面有效') +
      '</div>',
    [
      go('战斗演练', '反复试打雪角兽，不影响旅行进度', () => {
        hide()
        openBattle()
      }),
      go('重新开始', '清空这段旅程的进度', restart),
      next('继续旅程', hide),
    ],
  )
}
function restart() {
  show(-1, '雪境来信', '重写这次旅程？', '<p>当前行程和旅记会被清空。</p>', [
    go('保留进度', '', hide),
    next('确认重来', reset),
  ])
}
function reset() {
  s = initial()
  mapOpen = true
  save()
  render()
  hide()
  mapMode(true)
  pan.scrollLeft = 0
}
function journal() {
  show(
    -1,
    '随身物品　/　' + (s.gear || '暂无外界物品'),
    '旅记',
    resources() +
      s.log
        .map(
          (line, i) =>
            '<div class="entry"><b>' +
            String(i + 1).padStart(2, '0') +
            '</b>' +
            line +
            '</div>',
        )
        .join(''),
    [next('合上旅记', hide)],
  )
}
function partyInfo(i) {
  const detail = [
    '六张底片收在相机的暗袋里。露营时，她可以为大家煮热汤。',
    climbed()
      ? '他领着大家过了桥。曾经的恐高，成了看清每一步的耐心。最后一段路少消耗 1 体力。'
      : '他想当登山家，却不敢走在吊桥最前面。村里的向导知道一条旧口诀。',
    '她会辨认药草。湖边有她一直想见的花，扎营时她也能找到食物。',
  ]
  show(
    -1,
    '同行旅人　/　0' + (i + 1),
    cast[i][0],
    person(i, '「' + cast[i][2] + '」') + '<p>' + detail[i] + '</p>',
    [
      go('查看下一位', cast[(i + 1) % 3][0], () => partyInfo((i + 1) % 3)),
      next(mapOpen ? '回到地图' : '回到' + places[s.at], hide),
    ],
  )
}
function commit(line, event = '') {
  if (line) s.log.push(line)
  s.event = event
  save()
  render()
}
function outer() {
  if (s.at >= 3)
    return show(
      0,
      '外世界　/　你的阁楼',
      '山上的夜色',
      '<p>他们已经动身去拍最后一张照片。今夜，桌子不再收下新的东西。</p>',
      [next('回到桌前', hide)],
    )
  const items = [
    ['旧地图', '过桥时找到背风的落脚点，陆遥可以领路。'],
    ['保温毯', '扎营时免受夜寒，保留 2 体力。'],
    ['一本小说', '书中记着月灯花的传说，也能在营地读给大家听。'],
  ]
  const actions = []
  if (!s.job && !s.gear)
    actions.push(
      go('接一单修钟的活', '工钱 4 金币，留 2 金币买晚饭，净赚 2 金币', () => {
        s.coins += 2
        s.job = true
        commit('阁楼里，钟重新走了。你买了晚饭，还剩下三枚金币。')
        outer()
      }),
    )
  if (!s.gear)
    items.forEach(([item, desc]) =>
      actions.push(
        go(
          item + '　·　3 金币',
          desc,
          () => {
            s.coins -= 3
            s.gear = item
            commit(
              '你把' + item + '放到桌边。一眨眼，它就出现在了岑夏的背包里。',
            )
            outer()
          },
          s.coins < 3 || (item === '旧地图' && s.at > 0),
        ),
      ),
    )
  actions.push(next('回到桌前', hide))
  show(
    0,
    '外世界　/　你的阁楼',
    '桌边的灯还亮着',
    '<p>' +
      (s.gear
        ? '你送去了' +
          s.gear +
          '。桌底那道刻痕露了出来。<br>「每送走一队，记得擦去他们的名字。」'
        : '收音机报过了整点。桌上有三粒小小的脚印，停在雪里。今晚你可以送一样东西进去。') +
      '</p><div class="stats">钱包　<strong>' +
      s.coins +
      ' 金币</strong>' +
      (s.job ? '已吃过晚饭' : '') +
      '</div>',
    actions,
  )
}
function town() {
  const send = (job, line) => {
    s.town = job
    if (job === 'work') s.food += 2
    commit(line)
    town()
  }
  show(
    1,
    '里世界　/　行前准备',
    '松烟村',
    resources() +
      '<p>' +
      (s.town
        ? s.log.find((x) => x.startsWith('松烟村'))
        : '雾还没散。赶在出发前，派一位同伴进村。') +
      '</p>',
    [
      ...(s.town
        ? []
        : [
            go('陆遥 · 拜访老向导', '学会在风里过桥的诀窍', () =>
              send(
                'guide',
                '松烟村的老人教陆遥盯着前一块木板走。「别急着看对岸。」',
              ),
            ),
            go('白芷 · 向药婆打听', '了解白鹿湖的禁忌与药草', () =>
              send(
                'herb',
                '松烟村的药婆说，白鹿听不得钟声。等它饮完水，才能摘落花。',
              ),
            ),
            go('岑夏 · 帮旅店拍照', '换取 2 份口粮', () =>
              send('work', '松烟村的店主用两块面包换了一张全家福。'),
            ),
          ]),
      next('查看路线', routes),
    ],
  )
}
const cost = (i) => [0, 1, 2, 2, climbed() ? 2 : 3][i]
function routes() {
  show(
    -1,
    '松烟村　/　两条山路',
    '今天走哪边？',
    resources() + '<p>翻过吊桥，或是绕行冰湖。两条路都通往松火营地。</p>',
    [
      go(
        '风鸣桥　' + Chart.distance(0, 1) + ' km　−1 体力',
        '近路。陆遥有些恐高，想试着领路。',
        () => select(1),
      ),
      go(
        '白鹿湖　' + Chart.distance(0, 2) + ' km　−2 体力',
        '绕远下到湖边，寻找白芷记忆里的花。',
        () => select(2),
      ),
      ...(!s.town ? [go('先在村里准备', '可以派一位同伴进村', town)] : []),
    ],
  )
}
function select(i) {
  if (moving) return
  if (i === 0 && s.at === 0) return town()
  if (s.visits.includes(i)) return journal()
  if (!available().includes(i)) {
    hide()
    notify(
      i === 3
        ? '先过桥或绕湖，再到营地。'
        : i === 4
          ? '先在松火营地过夜。'
          : '这次旅程已走过岔路。',
    )
    return
  }
  const lines = [
    '',
    '陆遥停在桥头，把围巾又绕紧了一圈。「要是今天我能走在前面就好了。」',
    '白芷在雪中发现了一行蹄印。「跟着它走，应该能找到月灯花。」',
    '山口的风越来越冷。营火就在前面，入夜后要再消耗 2 体力。',
    '风停了。石拱门对面，天空正亮起一道青绿色的光。',
  ]
  const risk = s.energy <= cost(i)
  const snack = go('路上吃点东西', '消耗 1 份口粮，恢复 1 体力', () => {
    s.energy++
    s.food--
    commit('大家分了一份口粮，恢复 1 体力。')
    select(i)
  })
  show(
    i + 1,
    '下一站　/　' +
      (i === 1
        ? '山脊近路'
        : i === 2
          ? '沿湖小径'
          : i === 3
            ? '入夜前'
            : '最后一段'),
    places[i] + '　' + Chart.distance(s.at, i) + ' km',
    '<p>' +
      lines[i] +
      '</p>' +
      resources() +
      (risk ? '<p>体力不足。补充口粮或撤回松烟村。</p>' : ''),
    [
      ...(!s.at && !s.town
        ? [go('出发前进村', '可选 · 打听线索或换取口粮', town)]
        : []),
      ...(s.food && s.energy < 8 ? [snack] : []),
      ...(risk
        ? [go('主动撤退', '保留情报和成长，最多损失 1 份口粮', retreat)]
        : []),
      ...(i === 3 && !risk
        ? [
            go(
              '迎战雪角兽',
              '赶路消耗 2 体力。胜利多得 1 口粮，战败撤回村庄。',
              () =>
                openBattle({
                  win() {
                    s.food++
                    s.log.push('在松火山口赶走了雪角兽。运粮人留下一块面包。')
                    travel(3)
                  },
                  lose: () =>
                    retreat('雪角兽守住了山口。大家放下背包，沿原路撤退。'),
                }),
            ),
          ]
        : []),
      next(
        (i === 3 ? '绕行至营地' : '前往' + places[i]) +
          '　−' +
          cost(i) +
          ' 体力',
        () => travel(i),
        risk,
      ),
    ],
  )
}
function travel(i) {
  hide()
  const wasClosed = !mapOpen
  if (wasClosed) mapMode(true)
  moving = true
  $('#places').children[i].classList.add('destination')
  $('#game').classList.add('walking')
  $('#hud').inert = atlasSheet.inert = true
  const length = Chart.distance(s.at, i)
  const path = $('#r' + s.at + i),
    len = path.getTotalLength(),
    start = performance.now() + (wasClosed ? Chart.duration : 0)
  const spacing = Math.min(len / 8, (40 * 1600) / world.clientWidth)
  let foot = -1
  clearTimeout(timer)
  $('#toast').textContent = ''
  function walk(now) {
    if (now < start && !reduced) return requestAnimationFrame(walk)
    const progress = reduced
      ? 1
      : Math.min(1, (now - start) / (1350 + length * 112))
    const distance = (length * progress).toFixed(1)
    const message =
      '前往' + places[i] + '　' + distance + ' / ' + length + ' km'
    if ($('#toast').textContent !== message) $('#toast').textContent = message
    // Let the party file along the trail and regroup at each waypoint.
    const marched = progress * len
    const gap = Math.min(spacing, (len - marched) / 2, marched / 2)
    for (let j = 0; j < 3; j++) {
      const p = path.getPointAtLength(marched - j * gap)
      if (!j) locate(p.x, p.y, true)
      else placeWalker(party.children[2 - j], p.x, p.y)
    }
    if (Math.floor(progress * 8) > foot) {
      foot++
      tone(175 + (foot % 2) * 40, 0.1)
    }
    if (progress < 1) return requestAnimationFrame(walk)
    moving = false
    $('#hud').inert = false
    $('#game').classList.remove('walking')
    $('#toast').textContent = ''
    mapOpen = false
    s.energy -= cost(i)
    s.visits.push(i)
    s.at = i
    if (i < 3) s.route = i
    commit(
      '抵达' +
        places[i] +
        '，行走 ' +
        length +
        ' km，消耗 ' +
        cost(i) +
        ' 体力。',
      ['', 'bridge', 'lake', 'camp', 'peak'][i],
    )
    resume()
  }
  requestAnimationFrame(walk)
}
function retreat(reason = '风雪逼退了队伍。回村休息后，记得的路仍然在。') {
  mapOpen = true
  s.food = Math.max(0, s.food - 1)
  s.energy = 6
  s.at = 0
  s.visits = [0]
  s.camp = []
  s.route = 0
  if (s.trail === 'lead') s.climber = true
  s.trail = ''
  commit(reason)
  hide()
  pan.scrollLeft = 0
  notify('撤回村庄，恢复到 6 体力。')
}
function resolve(trail, line, energy, food) {
  s.trail = trail
  s.energy += energy
  s.food += food
  commit(line, 'result')
  melody()
  resume()
}
function bridge() {
  const ready = s.town === 'guide' || s.gear === '旧地图' || s.climber
  show(
    2,
    '同行　/　陆遥',
    '风里的第一步',
    person(
      1,
      ready
        ? '「我知道怎么走了。你们跟在我后面，好吗？」'
        : '「我不敢往下看。能不能陪我慢慢走？」',
    ) + resources(),
    [
      go(
        '让陆遥带路',
        ready ? '他找到了落脚点 · 克服恐高' : '需要老向导的诀窍或旧地图',
        () =>
          resolve(
            'lead',
            '陆遥数着木板走过了桥。最后几步，他回过头，伸手来接你们。恐高转为「登山家」，最后一段少消耗 1 体力。',
            0,
            0,
          ),
        !ready,
      ),
      go(
        '停下来，三个人一起走',
        '分一块面包，口粮 −1',
        () =>
          resolve(
            'together',
            '半块面包递到陆遥手心。风小了，三个人并肩过了桥。',
            0,
            -1,
          ),
        !s.food,
      ),
      go('催他跟上，赶在风雪前过桥', '不消耗补给，陆遥会记住这次催促', () =>
        resolve('rush', '走到对岸很久之后，陆遥还没有松开拳头。', 0, 0),
      ),
    ],
    true,
  )
}
function lake() {
  const knows = s.town === 'herb' || s.gear === '一本小说' || s.knows
  show(
    3,
    '发现　/　白鹿湖',
    '花开在蹄印里',
    person(
      2,
      knows
        ? '「记得吗？别摇铃。等它走了，我们可以捡些落花。」'
        : '「地球上早就见不到这种花了。可这里连风铃都被人缠上了布条。」',
    ) + resources(),
    [
      go(
        '静静等白鹿饮完水',
        knows ? '白芷采集落花 · 恢复 2 体力' : '让白芷观察花朵，分食 1 份口粮',
        () =>
          resolve(
            'flower',
            knows
              ? '白芷用落花泡茶，大家暖和起来。她在图鉴的「灭绝」两个字上轻轻划了一道。'
              : '白鹿回到林间。白芷花了一顿饭的时间，画完了地球上消失的花。',
            knows ? 2 : 0,
            knows ? 0 : -1,
          ),
        !knows && !s.food,
      ),
      go('摘下整株月灯花', '冒犯 · 换 3 份口粮，湖畔人不再向你招手', () =>
        resolve(
          'pluck',
          '花换来了三份口粮。采花人收起晾晒的药草，关上了门。',
          0,
          3,
        ),
      ),
      go(
        '摇响湖边的铜铃',
        knows
          ? '禁忌 · 白鹿受惊，体力 −2'
          : '试着唤来渡船，铃上刻着一只逃跑的鹿',
        () => {
          s.knows = true
          resolve(
            'bell',
            '铃声惊走了白鹿。月灯花一朵接一朵合拢，薄冰裂开，绕行又消耗了 2 体力。',
            -2,
            0,
          )
        },
      ),
    ],
    true,
  )
}
function result() {
  show(
    s.at + 1,
    '旅记已更新',
    s.trail === 'lead'
      ? '陆遥成为了登山家'
      : s.trail === 'bell'
        ? '触发禁忌 · 静湖'
        : '留在雪地里的事',
    '<p>' + s.log.at(-1) + '</p>' + resources(),
    [
      next('回到地图', () => {
        commit()
        mapMode(true)
        hide()
      }),
    ],
    true,
  )
}
function camp() {
  const actions = [
    ['煮一锅汤', '消耗 1 口粮，恢复 3 体力', 3],
    ['加固帐篷', '挡住夜风，免去 2 体力损耗', 0],
    ['寻找松果', '明天多带 2 份口粮', 0],
    ['围炉读书', '一起听完故事，恢复 2 体力', 2],
  ]
  const tasks = s.gear === '一本小说' ? [0, 1, 2, 3] : [0, 1, 2]
  const cold = s.gear === '保温毯' || s.camp.includes(1) ? 0 : 2
  const energy = Math.max(
    0,
    Math.min(
      8,
      s.energy + s.camp.reduce((sum, i) => sum + actions[i][2], 0) - cold,
    ),
  )
  const eat = s.camp.includes(0)
  const enough = energy > cost(4)
  show(
    4,
    '松火营地　/　' + s.camp.length + ' 份分工，共 2 份',
    '风雪将至',
    '<p>选两位同伴，每人做一件事。' +
      (s.gear === '保温毯'
        ? '你送来的保温毯挡住了夜寒。'
        : '入夜会损失 2 体力。') +
      '</p>' +
      '<div class="stats">体力 ' +
      s.energy +
      ' → ' +
      energy +
      '　口粮 ' +
      s.food +
      ' → ' +
      (s.food + (s.camp.includes(2) ? 2 : 0) - Number(eat)) +
      '<strong>登顶需 ' +
      (cost(4) + 1) +
      ' 体力</strong></div>',
    [
      ...tasks.map((i) => {
        const on = s.camp.includes(i)
        return go(
          cast[i % 3][0] + ' · ' + actions[i][0],
          actions[i][1],
          () => {
            s.camp = on ? s.camp.filter((v) => v !== i) : [...s.camp, i]
            save()
            camp()
          },
          !on &&
            (s.camp.length === 2 ||
              (!i && !s.food) ||
              s.camp.some((v) => i % 3 === v % 3)),
          on ? 'choice chosen' : 'choice',
          avatar(i % 3),
        )
      }),
      next(
        '度过这一夜',
        () => {
          s.energy = energy
          s.food += Number(s.camp.includes(2)) * 2 - Number(eat)
          commit(
            '营地里，大家一起' +
              s.camp.map((i) => actions[i][0]).join('、') +
              '。' +
              (enough
                ? '黎明前出发，去等一场极光。'
                : '风雪比预计来得猛，队伍必须休整。'),
          )
          hide()
          notify(
            enough
              ? '大风过去了。沿山脊去归乡门吧。'
              : '体力不足，点击归乡门安排撤退。',
          )
        },
        s.camp.length !== 2 || !energy,
      ),
      go('撤回村庄', '最多损失 1 份口粮，保留经历', retreat),
    ],
    true,
  )
}
function peak() {
  show(
    5,
    '奇观摄影　/　6 张底片',
    '等一道光',
    person(
      0,
      '「最后一张了。桌子那头的人，你想过我们走了以后，你要做什么吗？」',
    ) +
      '<p>等取景线与极光重合时按下快门。拍偏了可以再试。</p><div id="exposure"><i></i><b></b></div>',
    [
      next('按下快门', () => {
        const pos = $('#exposure b').getBoundingClientRect(),
          zone = $('#exposure i').getBoundingClientRect()
        if (pos.left < zone.left || pos.left > zone.right) {
          $('#panel p').textContent =
            '光还在移动。等白线进入绿色区域，再拍一张。'
          tone(187)
          return
        }
        commit('第七张照片。极光下面，石门的另一侧是你那间阁楼。', 'return')
        melody()
        resume()
      }),
    ],
    true,
  )
}
function home() {
  show(
    0,
    '奇观摄影　/　7 张底片',
    '从桌上落下来',
    '<p>岑夏收起相机。陆遥跨过石门，朝身后伸出了手。白芷最后回头看了一眼雪山。</p><p>阁楼里传来三声轻响。你的指尖还悬在桌面上。他们已经站在地板上，和你一样高。</p>',
    [
      next('听他们说', () => {
        commit('他们从桌边落下。从这里起，你再也无法替他们做决定。', 'end')
        ending()
      }),
    ],
    true,
  )
  const room = panel.querySelector('.picture')
  room.classList.add('room')
  room.innerHTML = [0, 1, 2].map(avatar).join('')
  if (!reduced)
    [330, 294, 247].forEach((f, i) => tone(f, 0.35, 0.82 + i * 0.31))
}
function ending() {
  const votes = [
    [
      s.camp.includes(3) || (s.camp.includes(0) && s.trail !== 'pluck'),
      s.trail === 'pluck' && !s.camp.includes(3)
        ? '那株花被卖掉的时候，我没拦着。我得去道个歉。'
        : s.camp.includes(3)
          ? '你送来的小说，我想听你再读一遍。'
          : s.camp.includes(0)
            ? '晚饭还有汤。我想请桌边的人喝一碗。'
            : '我看见窗外的路了。天亮前，我想先去找家人。',
    ],
    [
      s.trail !== 'rush' &&
        (s.trail === 'lead' || s.trail === 'together' || s.camp.includes(1)),
      s.trail === 'lead'
        ? '那天你让我走在最前面。这次我想留下，听听你的故事。'
        : s.trail === 'together'
          ? '你们在风里等过我。我也想等等这个人。'
          : s.trail === 'rush'
            ? '过桥的时候，你连我说等等都没听见。我想走了。'
            : s.camp.includes(1)
              ? '那晚我替你们搭了帐篷。今晚借你的屋顶，好吗？'
              : '我在窗外看见山了。我们走吧。',
    ],
    [
      s.trail === 'flower' ||
        (!['bell', 'pluck'].includes(s.trail) && s.town === 'herb'),
      s.trail === 'flower'
        ? '你肯等一朵花开。我想把那张画送给你。'
        : s.trail === 'bell'
          ? '我还记得那声铃。我们回去看看湖吧。'
          : s.trail === 'pluck'
            ? '他们关门的声音，我还记得。咱们走吧。'
            : s.town === 'herb'
              ? '村里的药婆托我捎了句话。请让我说完。'
              : '我要去标本馆，告诉他们雪里还有花。',
    ],
  ]
  const stay = votes.filter(([yes]) => yes).length >= 2
  show(
    0,
    '外世界　/　他们的决定',
    stay ? '多摆一副碗筷' : '门外的第一场雪',
    votes.map(([yes, line], i) => person(i, '「' + line + '」')).join('') +
      '<p>' +
      (stay
        ? '他们决定留下吃顿晚饭。岑夏把相机放到你手里。第一次，她请你也站进画面。'
        : '他们决定一起离开。你在桌上找到第七张照片。背面用三种笔迹写着同一句话。<br>「下一段路，我们自己走。」') +
      '</p>',
    [
      go('回顾这趟旅程', '沿途的选择和发现', () =>
        show(
          -1,
          '旅程结束',
          '雪境来信',
          s.log.map((l) => '<div class="entry">' + l + '</div>').join(''),
          [next('返回结局', ending)],
          true,
        ),
      ),
      next('重走这段旅程', reset),
    ],
    true,
  )
}
function resume() {
  const scenes = { bridge, lake, camp, peak, result, return: home, end: ending }
  if (s.event) scenes[s.event]()
}
mapOpen = !s.event
render()
if (mapOpen) mapMode(true, location.hash !== '#battle')
resume()
if (location.hash === '#battle') openBattle()
window.addEventListener('hashchange', () => {
  if (location.hash === '#battle' && !moving) openBattle()
})
if (!reduced) {
  const canvas = $('#snow'),
    ctx = canvas.getContext('2d')
  const flakes = Array.from({ length: 48 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ])
  function frame(t) {
    if (
      $('#battle').open ||
      (mapOpen && !atlasSheet.classList.contains('opening'))
    ) {
      requestAnimationFrame(frame)
      return
    }
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
      canvas.width = innerWidth
      canvas.height = innerHeight
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#fff9e3af'
    for (const [x, y, speed] of flakes) {
      const a =
        (x * innerWidth + t * 0.005 + Math.sin(t * 0.0007 + x * 60) * 12) %
        innerWidth
      const b = (y * innerHeight + t * (0.009 + speed * 0.016)) % innerHeight
      ctx.fillRect(
        Math.floor(a),
        Math.floor(b),
        speed > 0.7 ? 3 : 2,
        speed > 0.7 ? 3 : 2,
      )
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
