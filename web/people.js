// Twelve-pixel hikers. Hair, clothes, scarf and hat differ by traveller.
const cast = [
  [
    '岑夏',
    '摄影师',
    '寻找最后一处奇观，把七张照片带回地球。',
    'b36a50',
    'db8967',
    '704635',
    'b55038',
    [
      '     kk     ',
      '    kddk    ',
      '   kbbbbk   ',
      '  kbbbaabk  ',
      '  kaaaaabbk ',
      ' khhhhhhhhk ',
      ' khhffhffhk ',
      ' khfekfekhk ',
      ' khffffefhk ',
      ' khheeeehhk ',
      '  krrrrrrk  ',
      ' kbdrrrbdak ',
      ' kfbdbbbbfk ',
      '  kabaaabk  ',
      '   kkk kk   ',
      '   kk  kkk  ',
    ],
  ],
  [
    '陆遥',
    '向导',
    '我会怕高。可我还是想有一天，自己走在最前面。',
    '495e66',
    '6f8990',
    '344048',
    'd2994d',
    [
      '      k     ',
      '  k kkhkkk  ',
      '  khhhhhhk  ',
      ' khhhhhhhhk ',
      ' khhhhhhhhk ',
      'khhhhhfhhhk ',
      ' khhfffhfhk ',
      ' khfekfekhk ',
      '  kffffefk  ',
      '  kheeeehk  ',
      '  krrrrrrk  ',
      ' kbdrrrbdak ',
      ' kfbdbbbbfk ',
      '  kabaaabk  ',
      '   kkk kk   ',
      '   kk  kkk  ',
    ],
  ],
  [
    '白芷',
    '植物学家',
    '听说地球上最后一株月灯花，死在我出生的那一年。',
    '456158',
    '789383',
    'd0bf9d',
    'f4dfac',
    [
      '     kk     ',
      '   kkddkk   ',
      '  kddddddk  ',
      '  kdbbbbdk  ',
      ' kdbhhhhbdk ',
      ' kbhhhhhhbk ',
      ' kbhffhffbk ',
      ' kahfkffkhk ',
      ' kahfffeffk ',
      ' kahheeehhk ',
      ' kbhrrrrhbk ',
      ' kbdbrbbdak ',
      ' kfbdbbbbfk ',
      '  kabaaabk  ',
      '   kkk kk   ',
      '   kk  kkk  ',
    ],
  ],
]
const sprites = cast.map(([, , , a, d, h, r, rows]) => {
  const colors = { a, d, h, r, b: a, f: 'f7d5ad', e: 'd49a76', k: '243036' }
  let canvas = document.createElement('canvas')
  canvas.width = 12
  canvas.height = 16
  let ctx = canvas.getContext('2d')
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (colors[c]) {
        ctx.fillStyle = '#' + colors[c]
        ctx.fillRect(x, y, 1, 1)
      }
    }),
  )
  return canvas.toDataURL()
})
function avatar(i) {
  return '<img class="sprite" alt="" src="' + sprites[i] + '">'
}
