// Small icons on a 24-unit grid
const art = {
  map: '<path fill="#e9dcb8" d="M1 6l7-3 8 3 7-3v15l-7 3-8-3-7 3z"/><path fill="#987553" d="M7 4h2v14H7zm8 2h2v14h-2z"/><path fill="#88472f" d="M9 8h3v3H9zm4 4h2v2h-2zM4 12h2v2H4z"/>',
  swords:
    '<path fill="currentColor" d="M2 2l5 1 10 11-3 3L3 7zm20 0-1 5-6 6-3-3 5-6zM4 13l7 7-2 2-2-2-3 3-3-3 3-3-2-2zm16 0 2 2-2 2 3 3-3 3-3-3-2 2-2-2zM6 14l3-3 3 3-3 3z"/>',
  peaks:
    '<path fill="#749ecd" d="M0 20 9 5l3 6 4-8 8 17z"/><path fill="#ecffff" d="m5 12 4-7 3 6-3-1-1 2zm7-1 4-8 5 10-4-3-2 2-1-2Z"/><path fill="#497593" d="M0 20 8 12l4 3 3-3 9 8z"/><circle cx="4" cy="5" r="2.6" fill="#ffce65"/>',
  sun: '<circle cx="12" cy="12" r="5" fill="#ffcf56"/><path stroke="#ffe282" stroke-width="2.5" d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>',
  moon: '<path fill="#ffe493" d="M13 1a11 11 0 1 0 10 13A9 9 0 0 1 13 1"/>',
  heart:
    '<path fill="#bc3c54" d="M2 5h2V3h6v2h4V3h6v2h2v9h-2v2h-2v2h-3v2h-2v2h-2v-2H9v-2H6v-2H4v-2H2z"/><path fill="#ff7169" d="M2 5h2V3h6v2h4V3h6v2h2v6h-2v2h-2v2h-3v2h-2v2h-2v-2H9v-2H6v-2H4v-2H2z"/><path fill="#ffdcc2" d="M5 6h4v2H7v2H5z"/>',
  bread:
    '<path fill="#af602c" d="M2 13 13 2h6l4 4v6L12 23H6l-4-4z"/><path fill="#f6ad44" d="M2 12 13 1h5l4 4v5L11 21H6l-4-4z"/><path stroke="#ffea94" stroke-width="3" d="m6 10 4 4m0-8 4 4m0-8 4 4"/>',
  coin: '<path fill="#da872c" d="M7 2h10v2h3v3h2v11h-3v3h-3v2H7v-2H4v-3H2V7h2V4h3z"/><circle fill="#ffda55" cx="12" cy="11" r="10"/><circle fill="#dc8c2a" cx="12" cy="11" r="7"/><path fill="#ffed7f" d="M10 6h4v10h-4z"/>',
  flag: '<path fill="#f0c595" d="M4 2h2v21H4z"/><path fill="#ffba44" d="M6 3h8v2h8l-3 5 3 5h-9v-2H6z"/>',
  book: '<path fill="#f0be73" d="M2 3h8v2h4V3h8v17h-8v2h-4v-2H2z"/><path fill="#fff1bc" d="M3 2h7v2h1v14H9v-1H3zm18 0h-7v2h-1v14h2v-1h6z"/><path stroke="#b96341" stroke-width="2" d="M16 2v9"/>',
  bag: '<path fill="#efb464" d="M8 1h8v4h3v3h2v13h-2v2H5v-2H3V8h2V5h3zm2 4h4V3h-4z"/><path fill="#bb633c" d="M5 11h14v9H5zM7 6h10v2H7z"/><path fill="#ffcf74" d="M6 14h12v3H6z"/><path fill="#fffbd1" d="M11 13h2v5h-2z"/>',
  door: '<path fill="#94cfed" d="M4 22V5h3V2h10v3h3v17z"/><path fill="#46517d" d="M7 22V7h2V5h6v2h2v15z"/><path fill="#ffe6a1" d="m12 8 1 4 3 1-3 1-1 4-1-4-3-1 3-1z"/>',
  sound:
    '<path fill="currentColor" d="M2 9h5l6-6v18l-6-6H2z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M16 7q5 5 0 10m3-13q8 8 0 16"/>',
  mute: '<path fill="currentColor" d="M2 9h5l6-6v18l-6-6H2z"/><path stroke="currentColor" stroke-width="2" d="m16 9 6 6m-6 0 6-6"/>',
  menu: '<path fill="currentColor" d="M3 4h18v3H3zm0 7h18v3H3zm0 7h18v3H3z"/>',
  next: '<path fill="currentColor" d="M6 2h5v3h3v3h3v3h3v2h-3v3h-3v3h-3v3H6v-4h3v-3h3V9H9V6H6z"/>',
  lock: '<path fill="currentColor" d="M5 10V5h2V2h10v3h2v5h2v12H3V10zm3 0h8V5H8zm3 4v5h2v-5z"/>',
  check:
    '<path fill="none" stroke="currentColor" stroke-width="3" d="m3 12 6 6L21 5"/>',
}
function icon(type) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    art[type] +
    '</svg>'
  )
}
