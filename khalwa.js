// خلوة الليل: سماء هادئة، والآية بخط كبير مع صوت القارئ، والنور يخفت حتى تنام ثم تقف وحدها
const NIGHT_SURAS = [[67, 'الملك'], [32, 'السجدة'], [36, 'يس'], [55, 'الرحمن'], [56, 'الواقعة'], [18, 'الكهف'], [19, 'مريم'], [12, 'يوسف']];
function nightSky(card = false) {
  // نجوم بأماكن ثابتة، وبعضها يلمع
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, stars = Array.from({ length: 110 }, (_, i) => `<circle cx="${(r() * 400).toFixed(1)}" cy="${(r() * (card ? 700 : 560)).toFixed(1)}" r="${(.5 + r() * 1.2).toFixed(2)}" fill="#FFF6DA" opacity="${(.35 + r() * .55).toFixed(2)}"${i % 4 ? '' : ` class="twinkle" style="animation-delay:-${(r() * 6).toFixed(1)}s"`}/>`).join('');
  const my = card ? 575 : 120;
  return `<svg viewBox="${card ? '0 490 400 310' : '0 0 400 800'}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#050B1E"/><stop offset=".6" stop-color="#12224A"/><stop offset="1" stop-color="#2C3F73"/></linearGradient><radialGradient id="nmoon"><stop stop-color="#FFF3C9" stop-opacity=".5"/><stop offset="1" stop-color="#FFF3C9" stop-opacity="0"/></radialGradient></defs><rect width="400" height="800" fill="url(#nsky)"/>${stars}<circle cx="312" cy="${my}" r="78" fill="url(#nmoon)"/>${CRESCENT(312, my, 2.2, '#FFF1C4')}<path d="M0 690c60-34 110-40 170-18s120 26 230-26v154H0z" fill="#0F1B3C"/><path d="M0 730c90-30 170-20 250-4s100 10 150-10v84H0z" fill="#0A132C"/><g fill="#0A132C"><path d="M58 716v-34h46v34z"/><path d="M62 682c-1-18 12-24 19-34 8 10 20 16 19 34z"/><path d="M116 720v-70l5-7 5 7v70z"/></g><g fill="#FFD98A"><path d="M76 716v-12a5 5 0 0 1 10 0v12z"/><circle cx="121" cy="660" r="1.800"/></g></svg>`;
}
function khalwaPage() {
  const pref = { sura: 67, minutes: 30, ...store.get('khalwa', {}) }, save = () => store.set('khalwa', pref), box = h('div', { class: 'narrow stack', style: 'gap:16px' });
  const suras = h('div', { class: 'times-pick' }); const drawSuras = () => suras.replaceChildren(...NIGHT_SURAS.map(([n, name]) => h('button', { class: 'btn' + (n === pref.sura ? ' solid' : ''), 'aria-pressed': String(n === pref.sura), onclick: () => { pref.sura = n; save(); drawSuras(); } }, ARABIC ? name : surahName(n)))); drawSuras();
  box.append(h('div', { class: 'panel cover' }, h('div', { class: 'nightcard', html: nightSky(true) }), h('div', { class: 'pad' }, h('h2', {}, 'خلوة الليل'), h('p', { class: 'muted' }, 'سماء هادئة والآية أمامك بصوت القارئ. يخفت النور شيئًا فشيئًا، ثم تقف التلاوة وحدها.'))),
    h('div', { class: 'panel pad stack', style: 'gap:12px' }, h('h2', {}, 'السورة'), suras, h('h2', {}, 'تقف بعد'), segment([15, 30, 45, 60].map(m => [m, `${ar(m)} د`]), pref.minutes, m => { pref.minutes = m; save(); }), h('a', { class: 'line', href: '#reciters' }, h('span', {}, 'القارئ', h('small', { style: 'display:block' }, reciter().name)), art(ui('next', 20)))),
    h('button', { class: 'btn solid wide', onclick: () => khalwaStart(pref) }, 'ابدأ الخلوة'), h('p', { class: 'muted' }, 'اضغط على الشاشة لإظهار الأزرار. ومن السنة قراءة سورة الملك قبل النوم (الترمذي).'));
  return box;
}
let stayOn = false;
function khalwaStart(pref) {
  const text = h('div', { class: 'nverse' }), mean = h('p', { class: 'nmean', dir: 'auto' }), name = h('small', {}), dim = h('div', { class: 'ndim' }), pauseBtn = round('pause', 'تشغيل أو إيقاف مؤقت', () => audio.paused ? audio.play().catch(() => {}) : audio.pause());
  const box = h('div', { class: 'khalwa', role: 'dialog', 'aria-label': 'خلوة الليل' }, h('div', { class: 'nsky', html: nightSky() }), h('div', { class: 'nbody' }, text, mean, name), dim, h('div', { class: 'nkeys' }, round('back', 'الآية السابقة', () => skip(-1)), pauseBtn, round('next', 'الآية التالية', () => skip(1)), round('close', 'إنهاء', () => end(false))));
  const until = Date.now() + pref.minutes * 60000, began = Date.now(); let key = null, over = false, hide = 0, heard = false;
  const keys = () => { box.classList.add('keys'); clearTimeout(hide); hide = setTimeout(() => box.classList.remove('keys'), 5000); };
  const tick = setInterval(() => {
    if (over) return; const left = until - Date.now(), k = setNow.key; pauseBtn.innerHTML = ui(audio.paused ? 'play' : 'pause');
    // يبدأ النور كاملًا ثم يخفت حتى ٨٠٪
    dim.style.opacity = Math.min(.8, Math.max(0, (Date.now() - began - 60000) / Math.max(1, pref.minutes * 60000 - 60000)) * .8).toFixed(3);
    if (k && k !== key) { key = k; heard = true; show(k); }
    if (left <= 0 || (heard && $('#player').hidden)) sleepNow();
  }, 400);
  async function show(k) {
    const [n, a] = k.split(':').map(Number), d = await get(`surah/${n}/quran-uthmani`); let t = d.ayahs[a - 1].text.replace(/[\uFEFF\u06DE]/g, '').trim(); if (a === 1 && n !== 1 && n !== 9) t = t.split(/\s+/).slice(4).join(' ');
    box.classList.add('fade'); setTimeout(() => { text.textContent = t; text.style.fontSize = (t.length < 60 ? 38 : t.length < 130 ? 32 : t.length < 260 ? 26 : t.length < 520 ? 21 : 17) + 'px'; name.textContent = `${bareName(d.name)}، آية ${ar(a)}`; mean.textContent = ''; if (!ARABIC && t.length < 260) quranMeaning(n).then(l => { if (key === k) mean.textContent = l[a - 1]; }).catch(() => {}); box.classList.remove('fade'); }, 380);
  }
  // انتهى الوقت: شاشة سوداء، ونترك الهاتف يغلق شاشته
  function sleepNow() { over = true; clearInterval(tick); sleep.at = 0; stopAudio(); stayOn = false; keepAwake(); box.classList.add('done'); text.textContent = ''; mean.textContent = ''; name.textContent = 'تصبح على خير'; dim.style.opacity = .86; }
  function end() { clearInterval(tick); clearTimeout(hide); sleep.at = 0; stayOn = false; keepAwake(); if (!over) stopAudio(); over = true; box.remove(); document.body.classList.remove('in-khalwa'); }
  box.addEventListener('click', e => { if (box.classList.contains('done')) return end(); if (!e.target.closest('button')) keys(); });
  document.body.append(box); document.body.classList.add('in-khalwa'); cleanup.push(end); stayOn = true; keepAwake(); keys();
  text.textContent = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
  sleep.at = until; get('surah').then(l => play(pref.sura, 1, l[pref.sura - 1].numberOfAyahs)).then(() => {}, () => {}); setTimeout(() => { if (!heard && $('#player').hidden) end(); }, 9000);
}
