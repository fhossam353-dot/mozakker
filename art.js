// رسومات مذكر: كلها مرسومة خصيصًا للتطبيق
const GOLD = '#E3B04B';
const svg = (box, body, extra = '') => `<svg viewBox="${box}" aria-hidden="true" ${extra}>${body}</svg>`;

// أيقونات الواجهة (24×24)
const UI = {
  home: '<path d="M12 2.500c2.500 3 8 4.500 8 10V20a1.500 1.500 0 0 1-1.500 1.500H15V16a3 3 0 0 0-6 0v5.500H5.500A1.500 1.500 0 0 1 4 20v-7.500c0-5.500 5.500-7 8-10z"/>',
  book: '<path d="M11 6.200C8.800 4.700 5.800 4.300 3 5v13.500c2.800-.6 5.800-.2 8 1.300zM13 6.200c2.200-1.500 5.200-1.900 8-1.200v13.500c-2.800-.6-5.800-.2-8 1.300z"/>',
  moon: '<path d="M14.500 2.800a9.500 9.500 0 1 0 6.700 13.400A8 8 0 0 1 14.500 2.800z"/>',
  beads: '<g><circle cx="12" cy="4" r="2.200"/><circle cx="17" cy="6.200" r="2.200"/><circle cx="19" cy="11.200" r="2.200"/><circle cx="16.200" cy="15.800" r="2.200"/><circle cx="7.800" cy="15.800" r="2.200"/><circle cx="5" cy="11.200" r="2.200"/><circle cx="7" cy="6.200" r="2.200"/><path d="M10.800 16h2.400l1.300 6h-5z"/></g>',
  sliders: '<path d="M3 6h9.200a3 3 0 0 1 5.600 0H21v2h-3.200a3 3 0 0 1-5.600 0H3zM3 16h3.200a3 3 0 0 1 5.600 0H21v2h-9.200a3 3 0 0 1-5.600 0H3z"/>',
  back: '<path d="M8.500 4.500l7.500 7.500-7.500 7.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
  next: '<path d="M15.500 4.500L8 12l7.500 7.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
  play: '<path d="M7 4.200v15.600a1 1 0 0 0 1.500.9l12.600-7.800a1 1 0 0 0 0-1.800L8.500 3.300A1 1 0 0 0 7 4.200z"/>',
  pause: '<rect x="5.500" y="4" width="4.500" height="16" rx="1.500"/><rect x="14" y="4" width="4.500" height="16" rx="1.500"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  check: '<path d="M5 12.500l4.700 4.700L19.500 7" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
  search: '<path d="M15.500 15.500L21 21M17.500 10.500a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  eye: '<path d="M12 5C6.500 5 3 9.500 1.800 12 3 14.500 6.500 19 12 19s9-4.500 10.200-7C21 9.500 17.500 5 12 5zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z"/><circle cx="12" cy="12" r="2"/>',
  mic: '<rect x="8.500" y="2" width="7" height="12.500" rx="3.500"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  pin: '<path d="M12 2a7.500 7.500 0 0 0-7.500 7.500C4.500 15 12 22 12 22s7.500-7 7.500-12.500A7.500 7.500 0 0 0 12 2zm0 10.200a2.800 2.800 0 1 1 0-5.600 2.800 2.800 0 0 1 0 5.600z"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  minus: '<path d="M5 12h14" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  bell: '<path d="M12 2.500a6.500 6.500 0 0 0-6.500 6.500v4.500L3.500 17h17l-2-3.500V9A6.500 6.500 0 0 0 12 2.500zM9 18.500a3 3 0 0 0 6 0z"/>',
  globe: '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.200 2.600 4.500 5.500 4.500 9s-1.300 6.400-4.500 9c-3.200-2.600-4.500-5.500-4.500-9s1.300-6.400 4.500-9z"/></g>',
  star: '<path d="M12 2.800l2.800 5.900 6.400.800-4.700 4.500 1.200 6.400-5.700-3.100-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.800z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  up: '<path d="M5 15l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  down: '<path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2.500"/>',
  mark: '<path d="M6.500 3.500h11v17L12 16.500l-5.500 4z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/>',
  marked: '<path d="M6.500 2.500h11a1 1 0 0 1 1 1v18L12 17l-6.500 4.500v-18a1 1 0 0 1 1-1z"/>',
  copy: '<path d="M9 8.500h10.500v12H9zM15 8.500v-5H4.500v12H9" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/>',
  repeat: '<path d="M4 11V9.500a3 3 0 0 1 3-3h12.500M16.500 3.500l3 3-3 3M20 13v1.500a3 3 0 0 1-3 3H4.500M7.500 20.500l-3-3 3-3" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
  download: '<path d="M12 3.500v11M7 10l5 5 5-5M4.500 19.500h15" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
  trash: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10.300 11v5.500M13.700 11v5.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  clock: '<path d="M12 6.500V12l3.500 2.500M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
  moon: '<path d="M19 14.500A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500z"/>',
  image: '<path d="M4 5h16v14H4z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><circle cx="9" cy="10" r="1.800"/><path d="M5 18l5-5 3 3 3-4 4 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path d="M15.500 9.500l5 5M20.500 9.500l-5 5" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.300-5.200M7.500 2.500v4.600h4.600" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'
};
const ui = (name, size = 24) => svg('0 0 24 24', UI[name], `${name === 'back' || name === 'next' ? 'class="flip" ' : ''}width="${size}" height="${size}" fill="currentColor"`);

// أيقونات الأقسام داخل محراب (64×72): [لون المحراب، الرسم]
const beadRing = (cx, cy, r, n, br, c) => Array.from({ length: n }, (_, i) => {
  const a = Math.PI * 2 * i / n - Math.PI / 2;
  return `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${br}" fill="${i % 3 ? c : '#fff'}"/>`;
}).join('');
const sunRays = (cx, cy, r) => Array.from({ length: 8 }, (_, i) => {
  const a = Math.PI * i / 4, c = Math.cos(a), s = Math.sin(a);
  return `M${cx + c * (r + 3.5)} ${cy + s * (r + 3.5)}L${cx + c * (r + 7)} ${cy + s * (r + 7)}`;
}).join('');
const CRESCENT = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M4-13A13.500 13.500 0 1 0 13 6 11.500 11.500 0 0 1 4-13z" fill="${c}"/>`;
const STAR = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-5L1.400-1.400 5 0 1.400 1.400 0 5-1.400 1.400-5 0-1.400-1.400z" fill="${c}"/>`;
const ARCH = {
  quran: ['#1F7A5C', `<path d="M32 34c-5-4-11-4.500-17-3v20c6-1.500 12-1 17 3z" fill="#fff"/><path d="M32 34c5-4 11-4.500 17-3v20c-6-1.500-12-1-17 3z" fill="#D8EFE5"/><path d="M19 36c3-.4 6 0 9 1.500M19 41c3-.4 6 0 9 1.500M36 37.500c3-1.500 6-1.900 9-1.500M36 42.500c3-1.500 6-1.900 9-1.500" stroke="#1F7A5C" stroke-width="1.600" fill="none"/><path d="M20 62l24-7M44 62l-24-7" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  adhkar: ['#2B4C9B', CRESCENT(31, 43, 1.1, '#fff') + STAR(42, 34, 1.3, GOLD) + STAR(38, 45, .7, GOLD)],
  tasbih: ['#7A3E86', beadRing(32, 39, 12.5, 12, 3, GOLD) + `<path d="M30.500 53h3l2.500 10h-8z" fill="#fff"/>`],
  khatma: ['#B4552D', `<path d="M20 28h23a2 2 0 0 1 2 2v29H22a4 4 0 0 1-4-4V30a2 2 0 0 1 2-2z" fill="#fff"/><path d="M22 53h23v6H22a3 3 0 0 1 0-6z" fill="#F3D3C4"/><path d="M32 32l3 4.500 4.500 4-4.500 4-3 4.500-3-4.500-4.500-4 4.500-4z" fill="${GOLD}"/>`],
  reciters: ['#8A6A1F', `<rect x="26" y="27" width="12" height="21" rx="6" fill="#fff"/><path d="M26 34h12M26 39h12" stroke="#8A6A1F" stroke-width="1.500"/><path d="M21 41a11 11 0 0 0 22 0M32 52v7M26 60h12" fill="none" stroke="#FFE3A3" stroke-width="3" stroke-linecap="round"/>`],
  tahfeez: ['#0E7C86', `<path d="M18 40a14 14 0 0 1 24-8M46 46a14 14 0 0 1-24 8" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><path d="M43 25v9h-9zM21 61v-9h9z" fill="#fff"/>` + STAR(32, 43, 1.5, GOLD)],
  qibla: ['#46536B', `<path d="M17 36l15-6 15 6v20l-15 6-15-6z" fill="#14181F"/><path d="M32 30l15 6-15 6-15-6z" fill="#3A4252"/><path d="M17 41l15 6 15-6v4l-15 6-15-6z" fill="${GOLD}"/>`],
  zakat: ['#2E7D4F', `<circle cx="32" cy="46" r="13" fill="${GOLD}"/><circle cx="32" cy="46" r="9.500" fill="none" stroke="#8A5E12" stroke-width="1.600"/><path d="M32 39.500l1.900 4.600 4.600 1.900-4.600 1.900-1.900 4.600-1.900-4.600-4.600-1.900 4.600-1.900z" fill="#fff"/><path d="M22 30a12 5 0 0 1 20 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`],
  bell: ['#B4552D', `<path d="M32 29a11 11 0 0 1 11 11v8l4 6H17l4-6v-8a11 11 0 0 1 11-11z" fill="#fff"/><path d="M27 57a5 5 0 0 0 10 0z" fill="${GOLD}"/>`],
  prayers: ['#1C6E8C', `<path d="M16 60c2-9 8-13 16-13h8l8 13z" fill="#fff"/><circle cx="22" cy="42" r="5.500" fill="${GOLD}"/><path d="M14 62h36" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/><path d="M34 33l5 5 9-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`],
  ramadan: ['#4A2F7A', `<path d="M32 22v6" stroke="${GOLD}" stroke-width="2.500" stroke-linecap="round"/><path d="M24 35l8-8 8 8z" fill="${GOLD}"/><path d="M23 37h18l3 9-3 13H23l-3-13z" fill="#FFE7A8"/><path d="M28 37v22M36 37v22" stroke="#4A2F7A" stroke-width="1.800"/><path d="M22 61h20v4H22z" fill="${GOLD}"/>`],
  hadith: ['#2F6B4F', `<path d="M17 30h22a4 4 0 0 1 4 4v26H21a4 4 0 0 1-4-4z" fill="#fff"/><path d="M23 38h14M23 44h14M23 50h9" stroke="#2F6B4F" stroke-width="2.200" stroke-linecap="round"/><path d="M36 60l12-16 3 2.500L40 62l-5 2z" fill="${GOLD}"/>`],
  names: ['#8A5A12', `<path d="M32 24l5.500 6.500L46 30l-.5 8.500L52 44l-6.500 5.500L46 58l-8.500-.5L32 64l-5.500-6.500L18 58l.5-8.500L12 44l6.500-5.500L18 30l8.500.5z" fill="#FFE7A8"/><text x="32" y="51" text-anchor="middle" font-family="Amiri,serif" font-weight="700" font-size="19" fill="#8A5A12">٩٩</text>`],
  search: ['#2B4C9B', `<circle cx="30" cy="42" r="11" fill="#fff" stroke="${GOLD}" stroke-width="3"/><path d="M38.500 50.500l8 8.500" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/><path d="M24.500 40h11M24.500 45h7" stroke="#2B4C9B" stroke-width="2" stroke-linecap="round"/>`],
  backup: ['#0E7C86', `<path d="M17 36h30v22a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" fill="#fff"/><path d="M15 30h34v7H15z" fill="${GOLD}"/><path d="M32 41v12M27 48.500l5 5 5-5" fill="none" stroke="#0E7C86" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`],
  more: ['#5C6470', `<rect x="17" y="30" width="13" height="13" rx="4" fill="#fff"/><rect x="34" y="30" width="13" height="13" rx="4" fill="${GOLD}"/><rect x="17" y="47" width="13" height="13" rx="4" fill="${GOLD}"/><rect x="34" y="47" width="13" height="13" rx="4" fill="#fff"/>`],
  teach: ['#1F7A6B', `<path d="M14 62h36" stroke="${GOLD}" stroke-width="3.500" stroke-linecap="round"/><path d="M18 56h12l2-14 13 11" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="47" cy="53" r="5" fill="#FFE7A8"/>`],
  wudu: ['#0B6E99', `<path d="M32 27c8 11 12 16 12 22a12 12 0 0 1-24 0c0-6 4-11 12-22z" fill="#fff"/><path d="M26 50a6 6 0 0 0 6 6" fill="none" stroke="#0B6E99" stroke-width="2.500" stroke-linecap="round"/><path d="M47 30c2.500 3.500 4 5 4 7.500a4 4 0 0 1-8 0c0-2.500 1.500-4 4-7.500z" fill="${GOLD}"/>`],
  special: ['#56407F', `<path d="M17 62V46c0-9 11-10 15-18 4 8 15 9 15 18v16z" fill="#fff"/><path d="M27 62V52a5 5 0 0 1 10 0v10z" fill="#56407F"/><path d="M32 28v-5" stroke="${GOLD}" stroke-width="2.500" stroke-linecap="round"/><path d="M13 63h38" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  fasts: ['#2F5E9E', `<path d="M40 30a14 14 0 1 0 6 21 12 12 0 0 1-6-21z" fill="#fff"/><circle cx="45" cy="40" r="3" fill="${GOLD}"/><path d="M16 64h32" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  qada: ['#7A4B1E', `<path d="M45 45a13 13 0 1 1-4-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M43 28v9h-9" fill="none" stroke="${GOLD}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 38v8l5 3" fill="none" stroke="${GOLD}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`],
  quiz: ['#8E2B5B', `<circle cx="32" cy="45" r="16" fill="#fff"/><path d="M27 41c0-7 10-7 10-1 0 4-5 4-5 8M32 53v.1" fill="none" stroke="#8E2B5B" stroke-width="3.500" stroke-linecap="round"/>`],
  radio: ['#374B63', `<rect x="15" y="37" width="34" height="23" rx="4" fill="#fff"/><path d="M20 37l22-11" stroke="${GOLD}" stroke-width="2.500" stroke-linecap="round"/><circle cx="25" cy="48.500" r="6" fill="#374B63"/><path d="M36 45h9M36 52h9" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  ruqyah: ['#1E6A5A', `<path d="M32 27l14 5v11c0 9-6 15-14 19-8-4-14-10-14-19V32z" fill="#fff"/><path d="M32 36v16M24 44h16" stroke="#1E6A5A" stroke-width="4.500" stroke-linecap="round"/><path d="M32 27l14 5v11c0 9-6 15-14 19" fill="none" stroke="${GOLD}" stroke-width="2.200"/>`],
  kids: ['#C2571A', `<path d="M32 26l5.500 11.500 12.500 1.700-9.200 8.700 2.300 12.500L32 54.300l-11.100 6.100 2.300-12.500-9.200-8.700 12.500-1.700z" fill="#FFE08A"/>`],
  stats: ['#1F5F8B', `<path d="M18 60V46M28 60V34M38 60V42M48 60V30" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M13 65h38" stroke="${GOLD}" stroke-width="2.500" stroke-linecap="round"/>`],
  occasions: ['#8C2F6B', `<path d="M18 40h28v21H18z" fill="#fff"/><path d="M15 33h34v8H15z" fill="${GOLD}"/><path d="M32 33v28M32 33c-10-1-9-11-3-9 3 1 3 6 3 9zM32 33c10-1 9-11 3-9-3 1-3 6-3 9z" fill="none" stroke="#8C2F6B" stroke-width="2.500"/>`],
  goals: ['#25614B', `<circle cx="32" cy="45" r="16" fill="#fff"/><circle cx="32" cy="45" r="10" fill="none" stroke="#25614B" stroke-width="3"/><circle cx="32" cy="45" r="4" fill="${GOLD}"/>`],
  sujud: ['#3C4F8A', `<path d="M14 62h36" stroke="${GOLD}" stroke-width="3.500" stroke-linecap="round"/><path d="M18 56h12l2-14 13 11" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="47" cy="53" r="5" fill="#FFE7A8"/><path d="M20 30h9M24.500 25.500v9" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  group: ['#A8492A', `<circle cx="23" cy="38" r="6" fill="#fff"/><circle cx="41" cy="38" r="6" fill="#fff"/><circle cx="32" cy="33" r="6.500" fill="${GOLD}"/><path d="M13 60c0-9 4-13 10-13s9 4 9 13zM32 60c0-9 4-13 9-13s10 4 10 13z" fill="#fff"/>`],
  settings: ['#5C6470', `<path d="M18 34h28M18 45h28M18 56h28" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="38" cy="34" r="4.500" fill="${GOLD}"/><circle cx="26" cy="45" r="4.500" fill="${GOLD}"/><circle cx="41" cy="56" r="4.500" fill="${GOLD}"/>`],
  sun: ['#D07A1E', `<circle cx="32" cy="43" r="8.500" fill="#FFE08A"/><path d="${sunRays(32, 43, 8.5)}" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/>`],
  dusk: ['#8C3F6B', `<path d="M21 50a11 11 0 0 1 22 0z" fill="#FFC36B"/><path d="M15 50h34M20 56h24M26 62h12" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/>`],
  asbab: ['#7A5A1E', `<path d="M20 28h22a4 4 0 0 1 4 4v28H24a4 4 0 0 1-4-4z" fill="#fff"/><path d="M29 39c0-6 9-6 9-.500 0 3.500-4.500 3.500-4.500 7M33.500 52v.1" fill="none" stroke="#7A5A1E" stroke-width="3.400" stroke-linecap="round"/><path d="M20 28v28" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  anbiya: ['#3B4A8C', `<path d="M14 52h36l-6 10c-8 2-16 2-24 0z" fill="#fff"/><path d="M25 52V42h14v10z" fill="#D8DDF2"/><path d="M22 42l10-7 10 7z" fill="${GOLD}"/><path d="M12 66q5-3 10 0t10 0 10 0 10 0" stroke="#A9B6EC" stroke-width="2.500" fill="none" stroke-linecap="round"/>` + STAR(44, 31, 1.2, GOLD) + STAR(20, 33, .8, GOLD)],
  journey: ['#8A5A2B', `<path d="M14 34l12-4 12 4 12-4v28l-12 4-12-4-12 4z" fill="#FFF6E3"/><path d="M26 30v28M38 34v28" stroke="#D9C39C" stroke-width="1.800"/><path d="M19 54c6 0 5-9 11-9s5-7 13-8" stroke="#8A5A2B" stroke-width="2.200" stroke-dasharray="1 4.500" stroke-linecap="round" fill="none"/><circle cx="44" cy="37" r="4" fill="${GOLD}"/>`],
  umrah: ['#1F6E63', `<path d="M32 30l12 4v14l-12 5-12-5V34z" fill="#1B202B"/><path d="M20 39l12 4.500L44 39v3.500L32 47l-12-4.500z" fill="${GOLD}"/><path d="M14 52c3 7 11 10 18 10s15-3 18-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5.500"/><path d="M50 52l1 7-6-3z" fill="#fff"/>`],
  khalwa: ['#1C2A5A', CRESCENT(33, 40, 1.05, '#FFF1C4') + STAR(20, 33, .9, '#fff') + STAR(46, 47, 1, GOLD) + `<path d="M13 58c8-6 14-6 20-2s12 3 18-3v11H13z" fill="#0E1838"/>`],
  waraq: ['#7A4A1E', `<path d="M17 28h30v34H17z" fill="#FFFDF3"/><path d="M19.500 30.500h25v29h-25z" fill="none" stroke="${GOLD}" stroke-width="2"/><path d="M24 37h16M24 42h16M24 47h16M24 52h10" stroke="#7A4A1E" stroke-width="1.800" stroke-linecap="round"/><path d="M47 62l-9 0 9-9z" fill="#E9D9B8"/>`],
  sahaba: ['#2F5D50', `<path d="M13 62c8-10 12-4 19-13s11-6 19-11v24z" fill="#fff"/><path d="M13 62h38" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/><path d="M22 47V29M22 29l11 4-11 5z" stroke="${GOLD}" stroke-width="2.200" stroke-linejoin="round" fill="${GOLD}"/>` + STAR(43, 28, 1.100, GOLD)],
  mirath: ['#5A4632', `<path d="M32 27v31M23 62h18" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/><path d="M17 34h30" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/><path d="M17 34l-5 13h10zM47 34l-5 13h10z" fill="#fff"/><path d="M11 47a6 6 0 0 0 12 0zM41 47a6 6 0 0 0 12 0z" fill="${GOLD}"/>`],
  nawafil: ['#3B3A7A', `<path d="M18 62V45c0-8 10-9 14-17 4 8 14 9 14 17v17z" fill="#fff"/>` + CRESCENT(31, 49, .62, '#3B3A7A') + STAR(43, 29, 1, GOLD) + STAR(20, 33, .8, GOLD) + `<path d="M14 63h36" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  travel: ['#2B6CA3', `<path d="M24 63l5-24h6l5 24z" fill="#fff"/><path d="M32 43v3M32 50v4M32 58v4" stroke="#2B6CA3" stroke-width="2" stroke-linecap="round"/><path d="M13 40h38" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><path d="M32 21a6.500 6.500 0 0 1 6.500 6.500c0 4.500-6.500 10-6.500 10s-6.500-5.500-6.500-10A6.500 6.500 0 0 1 32 21z" fill="${GOLD}"/><circle cx="32" cy="27.500" r="2.400" fill="#2B6CA3"/>`],
  sleep: ['#25305E', CRESCENT(32, 38, .8, '#FFE08A') + `<path d="M15 45v15M15 56h34v4M49 56v-3a5 5 0 0 0-5-5H15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`],
  wake: ['#2F86B8', `<path d="M22 47a10 10 0 0 1 20 0z" fill="#FFE08A"/><path d="M14 51h36M32 27v5M19 33l3 3M45 33l-3 3" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/>`],
  mosque: ['#1F7A5C', `<path d="M20 60V46c0-7 8-8 12-15 4 7 12 8 12 15v14z" fill="#fff"/><path d="M28 60v-7a4 4 0 0 1 8 0v7z" fill="#1F7A5C"/><path d="M15 60V38M49 60V38" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`],
  gem: ['#0E7C86', `<path d="M23 32h18l7 9-16 19-16-19z" fill="#D7F4F6"/><path d="M23 32l9 9 9-9M16 41h32M32 41v19" stroke="#0E7C86" stroke-width="1.800" fill="none"/>`],
  misc: ['#5B4AA0', STAR(32, 43, 3, '#fff') + STAR(44, 32, 1, GOLD) + STAR(20, 54, 1, GOLD)],
  dua: ['#A33B4A', `<path d="M30 60c-7-2-11-7-11-14V34a2.500 2.500 0 0 1 5 0v8l1-13a2.500 2.500 0 0 1 5 0z" fill="#fff"/><path d="M34 60c7-2 11-7 11-14V34a2.500 2.500 0 0 0-5 0v8l-1-13a2.500 2.500 0 0 0-5 0z" fill="#F6D5DA"/>`]
};
const arch = name => svg('0 0 64 72', `<path d="M32 1c7 9 28 13 28 35v26a9 9 0 0 1-9 9H13a9 9 0 0 1-9-9V36C4 14 25 10 32 1z" fill="${ARCH[name][0]}"/><path d="M32 6.500C38 14 56 18 56 36.500V61a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V36.500C8 18 26 14 32 6.500z" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.300"/>${ARCH[name][1]}`, 'class="arch"');

// المسجد: يأخذ ألوانه من متغيرات CSS حسب وقت اليوم
const minaret = x => `<g transform="translate(${x} 0)"><path d="M-9 170V92H9v78z" fill="var(--wall)"/><path d="M2 170V92h7v78z" fill="var(--shade)"/><path d="M-12 92v-5h24v5z" fill="var(--trim)"/><path d="M-7 87V56H7v31z" fill="var(--wall)"/><path d="M2 87V56h5v31z" fill="var(--shade)"/><path d="M-10 56v-5h20v5z" fill="var(--trim)"/><path d="M-4 51V37h8v14z" fill="var(--wall)"/><path d="M-6 37c0-8 6-9 6-17 0 8 6 9 6 17z" fill="var(--dome)"/><path d="M0 21v-9" stroke="${GOLD}" stroke-width="1.800"/><circle cy="10" r="2.400" fill="${GOLD}"/><path d="M-3 74a3 3 0 0 1 6 0v8h-6zM-3 112a3 3 0 0 1 6 0v10h-6z" fill="var(--glow)"/></g>`;
const win = (x, y, w, t) => `<path d="M${x - w} ${y + t}v-${t - w}c0-${w} ${w * .7}-${w} ${w}-${w * 1.8} ${w * .3} ${w * .8} ${w} ${w * .8} ${w} ${w * 1.8}v${t - w}z" fill="var(--glow)"/>`;
const crenel = (a, b, y) => { let d = ''; for (let x = a; x < b - 5; x += 10) d += `M${x} ${y}v-5l3-3 3 3v5z`; return `<path d="${d}" fill="var(--wall)"/>`; };
const MOSQUE = svg('0 0 400 190', `
  <path d="M-1600 190V150Q-700 96 60 146Q210 156 330 138Q900 92 2000 150V190z" fill="var(--hill)"/>
  ${minaret(62)}${minaret(338)}
  <path d="M84 170v-48h232v48z" fill="var(--wall)"/>${crenel(86, 316, 122)}
  <path d="M146 116V98h108v18z" fill="var(--shade)"/>
  <path d="M150 98C146 62 184 58 200 28c16 30 54 34 50 70z" fill="var(--dome)"/>
  <path d="M200 28c-9 22-22 34-22 70h-28C146 62 184 58 200 28z" fill="#fff" opacity=".14"/>
  <path d="M200 30V16" stroke="${GOLD}" stroke-width="2.400"/><path d="M205 5a7 7 0 1 0 2.500 9A6 6 0 0 1 205 5z" fill="${GOLD}"/>
  ${[162, 181, 200, 219, 238].map(x => win(x, 105, 3.2, 9)).join('')}
  <path d="M170 170v-62h60v62z" fill="var(--wall)"/><path d="M170 108v-4h60v4z" fill="var(--trim)"/>
  <path d="M180 170v-28c0-14 13-15 20-25 7 10 20 11 20 25v28z" fill="var(--trim)"/>${win(200, 140, 13, 30)}
  ${[102, 126, 150, 250, 274, 298].map(x => win(x, 142, 6, 20)).join('')}
  <path d="M-1600 190v-20h3600v20z" fill="var(--ground)"/>`, 'class="mosque" preserveAspectRatio="xMidYMax meet"');

// زخرفة إطار المصحف وعلامة الآية بلون التطبيق
const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const star8 = (c, r, f) => `<path transform="translate(${c} ${c})" d="M${-r} ${-r}H${r}V${r}H${-r}z" fill="${f}"/><path transform="translate(${c} ${c}) rotate(45)" d="M${-r} ${-r}H${r}V${r}H${-r}z" fill="${f}"/>`;
const tileArt = (main, deep) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="${deep}" d="M0 0h24v24H0z"/><path d="M0 0l24 24M24 0L0 24" stroke="${GOLD}" stroke-width="1"/>${star8(12, 5.6, GOLD)}${star8(12, 4.4, main)}<circle cx="12" cy="12" r="2.200" fill="#fff"/><path d="M0-4l4 4-4 4-4-4zM24-4l4 4-4 4-4-4zM0 20l4 4-4 4-4-4zM24 20l4 4-4 4-4-4z" fill="#C6533F"/></svg>`);
const ayahArt = ink => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><g fill="none" stroke="${ink}">${`<path d="M9 9h22v22H9z" stroke-width="1.600"/><path transform="rotate(45 20 20)" d="M9 9h22v22H9z" stroke-width="1.600"/>`}<circle cx="20" cy="20" r="10.500" stroke-width="1"/></g><circle cx="20" cy="3" r="1.800" fill="${GOLD}"/><circle cx="20" cy="37" r="1.800" fill="${GOLD}"/></svg>`);
const CORNER = svg('0 0 48 48', `<circle cx="24" cy="24" r="23" fill="${GOLD}"/><circle cx="24" cy="24" r="21" fill="var(--deep)"/>${star8(24, 11, GOLD)}${star8(24, 9, 'var(--main)')}<circle cx="24" cy="24" r="5" fill="#fff"/><circle cx="24" cy="24" r="2.500" fill="#C6533F"/>`);
const CARTOUCHE = svg('0 0 340 60', `<path d="M2 30c10-2 12-8 14-14 8 2 12-2 14-12h280c2 10 6 14 14 12 2 6 4 12 14 14-10 2-12 8-14 14-8-2-12 2-14 12H30c-2-10-6-14-14-12-2-6-4-12-14-14z" fill="var(--deep)" stroke="${GOLD}" stroke-width="2"/><path d="M62 10h216c4 10 10 16 20 20-10 4-16 10-20 20H62c-4-10-10-16-20-20 10-4 16-10 20-20z" fill="var(--main)" stroke="${GOLD}" stroke-width="1.200"/>${[24, 316].map(x => `<g transform="translate(${x - 24} 6)">${star8(24, 5.5, GOLD)}<circle cx="24" cy="24" r="3" fill="#fff"/></g>`).join('')}`);
