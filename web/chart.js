// The five waypoints are anchored to the relief on the printed sheet.
const Chart = (() => {
  const places = ['松烟村', '风鸣桥', '白鹿湖', '松火营地', '归乡门']
  const points = [
    [233, 564],
    [585, 305],
    [640, 550],
    [1096, 414],
    [1339, 179],
  ]
  const routes = {
    '01': [
      7.6,
      'M233 564 C193 515 221 484 272 470 S301 412 351 408 S449 431 460 373 S517 297 585 305',
    ],
    '02': [
      11.4,
      'M233 564 C315 549 309 632 365 620 S415 586 452 591 S498 550 545 555 S576 518 640 550',
    ],
    13: [
      9.2,
      'M585 305 C640 347 671 297 740 319 S788 368 856 358 S910 413 978 396 Q1043 379 1096 414',
    ],
    23: [
      12.8,
      'M640 550 C701 580 695 527 763 553 S818 516 868 519 S926 482 968 505 S1065 458 1040 448 Q1024 417 1096 414',
    ],
    34: [
      6.5,
      'M1096 414 C1167 412 1130 356 1192 351 S1299 319 1261 294 S1221 258 1291 250 Q1368 248 1339 179',
    ],
  }
  const symbols = [
    '<path d="M1 12h2v-2h2V8h2V6h2V4h2V2h2v2h2v2h2V4h3v6h1v2h2v2h-4v7h-5v-6h-4v6H5v-7H1zm10-4v3h2V8z" fill-rule="evenodd"/>',
    '<path d="M2 3h3v3h2v2h3v1h4V8h3V6h2V3h3v15h-3v-3H5v3H2zm3 6v4h2v-3H6V9zm4 2v2h2v-2zm4 0v2h2v-2zm4-1v3h2V9h-1v1z" fill-rule="evenodd"/><path fill="#9cced5" d="M2 20h4v-1h3v1h6v-1h3v1h4v2h-5v-1h-1v1H8v-1H7v1H2z"/>',
    '<path d="M3 2h2v4h2V3h2v5h2v2H8V9H4V7H2V4h1zm18 0h-2v4h-2V3h-2v5h-2v2h3V9h4V7h2V4h-1zM1 10h4v1h3v1h8v-1h3v-1h4v3h-2v1h-4v3h-2v4h-2v1h-2v-1H9v-4H7v-3H3v-1H1z"/><path fill="#352c29" d="M9 14h2v2H9zm4 0h2v2h-2z"/>',
    '<path d="M8 3h3v2h2V3h3v2h-2v3h2v3h2v3h2v3h2v3h-8v-3h-1v-3h-2v3h-1v3H2v-3h2v-3h2v-3h2V8h2V5H8z"/>',
    '<path d="M2 20h2V9h1V6h3V4h3V2h2v2h3v2h3v3h1v11h2v2h-7V10h-1V8h-4v2H9v12H2zM3 9h6v2H3zm12 0h6v2h-6z"/><path fill="#f6b446" d="M11 13h2v2h1v1h-1v2h-2v-2h-1v-1h1z"/>',
  ]
  const symbol = (i) =>
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' +
    symbols[i] +
    '</svg>'
  const compass =
    '<svg aria-hidden="true" width="100" height="110" viewBox="0 0 100 110"><g transform="translate(50,60)" stroke="currentColor" fill="none"><circle r="33"/><circle r="29" stroke-dasharray="1 3"/><circle r="24"/>' +
    Array.from(
      { length: 8 },
      (_, i) =>
        '<g transform="rotate(' +
        45 * i +
        ') scale(' +
        (i % 2 ? 0.6 : 1) +
        ')"><path d="M0 0L-7 -7 0 -44 7 -7Z" fill="#efdcaa"/><path d="M0 0L7 -7 0 -44Z" fill="currentColor"/></g>',
    ).join('') +
    '<circle r="5" fill="#c8955a"/></g><text x="50" y="12" text-anchor="middle" fill="currentColor" font-size="14">N</text></svg>'
  const destinations = (at) =>
    points.flatMap((_, i) => (routes['' + at + i] ? [i] : []))
  const distance = (from, to) => routes['' + from + to][0]
  function links(s) {
    return Object.entries(routes)
      .map(([id, [, d]]) => {
        const state =
          s.visits.includes(+id[0]) && s.visits.includes(+id[1])
            ? 'passed'
            : s.at === +id[0]
              ? 'active'
              : 'future'
        return (
          '<g class="' +
          state +
          '"><path class="trail-halo" d="' +
          d +
          '"/><path id="r' +
          id +
          '" d="' +
          d +
          '"/></g>'
        )
      })
      .join('')
  }
  function pins(s) {
    const open = destinations(s.at)
    return points
      .map(([x, y], i) => {
        const here = i === s.at,
          active = open.includes(i),
          km = active ? distance(s.at, i) : null
        const info = active
          ? km + ' km'
          : here
            ? '所在位置'
            : s.visits.includes(i)
              ? '已到访'
              : '未抵达'
        return (
          '<button class="spot ' +
          (here ? 'current' : active ? 'open' : 'future') +
          '" style="left:' +
          x / 16 +
          '%;top:' +
          y / 9 +
          '%" aria-label="' +
          places[i] +
          ' · ' +
          info +
          '">' +
          '<span class="seal">' +
          symbol(i) +
          '</span><span class="name">' +
          places[i] +
          '</span>' +
          (active
            ? '<small>' + info + '</small>'
            : here
              ? '<span class="pennant"></span>'
              : '') +
          '</button>'
        )
      })
      .join('')
  }
  // Project a four-panel accordion onto the table. Every panel shows the same
  // coordinates as the final paper, including when the map is panned on mobile.
  function foldAway(sheet) {
    sheet.querySelector('.fold')?.remove()
    sheet.classList.remove('opening')
  }
  const duration = 760
  function unfold(sheet, pan, reduced) {
    foldAway(sheet)
    if (reduced) return
    const cover = document.createElement('div')
    cover.className = 'fold'
    sheet.append(cover)
    const width = pan.clientWidth / 4
    const full = pan.scrollWidth
    for (let i = 0; i < 4; i++) {
      const leaf = document.createElement('i')
      leaf.style.backgroundPosition = -(pan.scrollLeft + width * i) + 'px 0'
      leaf.style.backgroundSize = full + 'px 100%'
      cover.append(leaf)
      const frames = []
      for (let j = 0; j <= 32; j++) {
        const t = j / 32
        const a = 1.49 * (1 - t) ** 2
        const pos = (i - 2) * width * Math.cos(a)
        const depth = i % 2 ? width * Math.sin(a) : 0
        const turn = (i % 2 ? 1 : -1) * a
        frames.push({
          transform:
            'translate3d(' +
            pos +
            'px,0,' +
            depth +
            'px) rotateY(' +
            turn +
            'rad)',
          filter:
            'brightness(' + (1 + Math.sin(a) * (i % 2 ? -0.49 : 0.17)) + ')',
        })
      }
      leaf.animate(frames, { duration: duration - 20, fill: 'forwards' })
    }
    const anim = cover.animate(
      [
        { transform: 'translateY(14%) scale(.64) rotate(-5deg)' },
        { transform: 'none', offset: 0.85 },
        { transform: 'none' },
      ],
      { duration, easing: 'ease-out' },
    )
    sheet.classList.add('opening')
    const done = () => {
      if (cover.isConnected) foldAway(sheet)
    }
    anim.onfinish = done
    anim.oncancel = done
  }
  return {
    places,
    routes,
    destinations,
    distance,
    duration,
    points,
    compass,
    links,
    pins,
    unfold,
    foldAway,
    symbol,
  }
})()

if (typeof module !== 'undefined') module.exports = Chart
