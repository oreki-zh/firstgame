const cast = [
  ['岑夏', '摄影师', '寻找最后一处奇观，把七张照片带回地球。'],
  ['陆遥', '向导', '我会怕高。可我还是想有一天，自己走在最前面。'],
  ['白芷', '植物学家', '听说地球上最后一株月灯花，死在我出生的那一年。'],
]
// Pixel bounds in the original sheet, measured from its top left.
const frames = [
  [15, 10, 460, 852],
  [510, 16, 630, 846],
  [1160, 38, 614, 824],
]
function avatar(i) {
  const [x, y, w, h] = frames[i]
  return (
    '<span class="sprite figure p' +
    i +
    '" aria-hidden="true" style="--aspect:' +
    w / h +
    ';background-size:' +
    177400 / w +
    '% ' +
    88700 / h +
    '%;background-position:' +
    (100 * x) / (1774 - w) +
    '% ' +
    (100 * y) / (887 - h) +
    '%"></span>'
  )
}
function portrait(i) {
  return '<span class="portrait p' + i + '">' + avatar(i) + '</span>'
}
document.documentElement.style.setProperty(
  '--atlas',
  'url("' + document.getElementById('traveler-atlas').src + '")',
)
document.documentElement.style.setProperty(
  '--ram',
  'url("' + document.getElementById('beast-atlas').src + '")',
)
