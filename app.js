const $ = s => document.querySelector(s);
const ar = n => n.toLocaleString(LOCALE, { useGrouping: false });
// أرقام الآيات داخل المصحف تبقى كما في المصحف مهما كانت اللغة
const eastern = n => n.toLocaleString('ar-EG', { useGrouping: false });
const HOURS24 = ['fr', 'tr', 'ru', 'id', 'fa', 'zh', 'uz'].includes(LANG);
// h('div', {class:'x', onclick}, child, 'text') — القيمة html للرسومات الداخلية فقط
function h(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n[k] = v;
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return n;
}
const art = markup => h('div', { html: markup }).firstElementChild;
const round = (icon, label, onclick, cls = '') => h('button', { class: 'round ' + cls, 'aria-label': label, title: label, onclick, html: ui(icon) });
const meter = part => h('div', { class: 'meter' }, h('i', { style: `width:${Math.round(part * 100)}%` }));
const segment = (options, value, pick) => {
  const box = h('div', { class: 'seg' }, options.map(([v, label]) => h('button', {
    class: v === value ? 'on' : '', 'aria-pressed': String(v === value), onclick: e => {
      [...box.children].forEach(b => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-pressed', String(b === e.currentTarget)); });
      pick(v);
    } }, label)));
  return box;
};
function stepper(value, min, max, format, change) {
  const out = h('output', {}, format(value));
  const move = d => () => { value = Math.min(typeof max === 'function' ? max() : max, Math.max(min, value + d)); out.textContent = format(value); change?.(value); };
  const box = h('div', { class: 'stepper' }, round('plus', 'زيادة', move(1)), out, round('minus', 'إنقاص', move(-1)));
  box.get = () => value; box.set = v => { value = v; out.textContent = format(v); };
  return box;
}
let toastTimer;
function toast(text) { $('#toast').textContent = text; $('#toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').hidden = true, 3500); }

// ---------- الإعدادات والألوان ----------
const COLORS = [['أزرق', '#0877A8'], ['أخضر', '#2F6B4F'], ['تركواز', '#0B7A75'], ['كحلي', '#2A4379'], ['بنفسجي', '#5B3A91'], ['وردي', '#A8356B'],
  ['أحمر', '#8E2B2B'], ['برتقالي', '#A8500F'], ['ذهبي', '#80601A'], ['بني', '#7A5438'], ['زيتي', '#55661F'], ['رمادي', '#47545C']];
const settings = { dark: false, color: '#0877A8', hide: false, awake: false, size: 26, hijri: 0, big: false, autosave: true, ...store.get('settings', {}) };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function applySettings() {
  if (!COLORS.some(c => c[1] === settings.color)) settings.color = COLORS[0][1];
  document.body.classList.toggle('big', settings.big); document.body.classList.toggle('dark', settings.dark);
  const c = settings.color, d = settings.dark, W = '#FFFFFF', N = '#0C1320', surface = d ? mix(c, '#18202B', .9) : W;
  const ink = d ? mix(c, W, .58) : mix(c, N, .15), deep = mix(c, N, .5);
  const vars = {
    main: c, deep, ink, surface, bg: d ? mix(c, '#0E141D', .93) : mix(c, W, .94), soft: mix(c, surface, d ? .66 : .87), line: mix(c, surface, d ? .74 : .84),
    text: d ? '#EDF1F6' : '#172030', muted: d ? '#AAB6C4' : '#566273', off: d ? '#56616F' : '#A9B3BF', paper: d ? '#151B22' : '#FFFDF7',
    pearl: mix(c, W, .72), gold: GOLD, tile: tileArt(c, deep), ayah: ayahArt(ink), quran: settings.size + 'px'
  };
  for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty('--' + k, v);
  document.documentElement.style.colorScheme = d ? 'dark' : 'light';
  $('meta[name=theme-color]').content = c;
  keepAwake();
}
function change(patch, redraw = true) { Object.assign(settings, patch); store.set('settings', settings); applySettings(); if (redraw) render(); }
let lock = null;
async function keepAwake() {
  try {
    if ((settings.awake || downloads.cur || stayOn) && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; }
    else if (!settings.awake && !downloads.cur && !stayOn && lock) { await lock.release(); lock = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });

// ---------- المواقيت ----------
const NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
let place = store.get('place', null);
const coords = () => place || { lat: 30.0444, lng: 31.2357 };
function timesFor(d) {
  const t = prayerTimes(d, coords().lat, coords().lng, -d.getTimezoneOffset() / 60, METHODS[methodId()], { ramadan: hijri(d).month === 9, hanafi: asrHanafi(), makkah: settings.makkah });
  for (const k in settings.tune) t[k] += settings.tune[k] / 60;
  return t;
}
// لون السماء حسب الوقت، للرئيسية وللويدجت
const SKIES = [['fajr', t => t.fajr - .3], ['day', t => t.sunrise + .4], ['dusk', t => t.maghrib - .7], ['night', t => t.isha - .3]];
const skyAt = (now, t) => SKIES.filter(([, from]) => now >= from(t)).pop()?.[0] || 'night';
const hoursNow = (d = new Date()) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
const two = n => ar(Math.floor(n / 10)) + ar(n % 10);
function clock(x) { const m = ((Math.round(x * 60) % 1440) + 1440) % 1440; return `${HOURS24 ? ar(Math.floor(m / 60)) : ar(Math.floor(m / 60) % 12 || 12)}:${two(m % 60)}`; }

// ---------- الرئيسية ----------
let cleanup = [];
const every = (fn, ms) => { fn(); const t = setInterval(fn, ms); cleanup.push(() => clearInterval(t)); };
const at = t => [200 + (RTL ? 172 : -172) * Math.cos(Math.PI * t), 160 - 128 * Math.sin(Math.PI * t)]; // اليوم يبدأ من جهة بداية السطر
// قوس النهار (شروق ← مغرب) أو قوس الليل (مغرب ← شروق) وعليه الصلوات وموضع الشمس أو القمر
function dayArc(now, t) {
  const day = now >= t.sunrise && now < t.maghrib;
  const len = day ? t.maghrib - t.sunrise : 24 - t.maghrib + t.sunrise;
  const part = x => day ? (x - t.sunrise) / len : ((x - t.maghrib + 24) % 24) / len;
  const [x, y] = at(part(now));
  const dots = (day ? ['dhuhr', 'asr'] : ['isha', 'fajr']).map(k => { const [a, b] = at(part(t[k])); return `<circle cx="${a}" cy="${b}" r="5" fill="${part(t[k]) <= part(now) ? '#fff' : 'transparent'}" stroke="#fff" stroke-width="2"/>`; }).join('');
  const stars = day ? '' : [[60, 20], [120, -22], [170, 60], [250, -30], [300, 36], [345, -8], [30, 80], [372, 74]].map(([a, b], i) => STAR(a, b, i % 2 ? .8 : 1.2, '#fff')).join('');
  const body = day ? `<circle cx="${x}" cy="${y}" r="26" fill="#FFE9A8" opacity=".35"/><circle cx="${x}" cy="${y}" r="16" fill="#FFD766"/>` : `<circle cx="${x}" cy="${y}" r="24" fill="#fff" opacity=".12"/>${CRESCENT(x, y, 1.15, '#FFE9B0')}`;
  return svg('0 0 400 170', `${stars}<path d="M28 160A172 128 0 0 1 372 160" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>${dots}${body}`, 'class="arc"');
}
const section = (name, icon, href) => h('a', { href, target: href.startsWith('http') ? '_blank' : null }, art(arch(icon)), name);
function home() {
  const label = h('span'), left = h('strong'), arcBox = h('div'), times = h('div', { class: 'times' });
  const hero = h('div', { class: 'hero' },
    h('div', { class: 'hero-top' }, h('b', {}, 'مُذكِّر'), h('div', { class: 'row', style: 'gap:8px' }, h('button', { class: 'chip', onclick: () => location.hash = 'cities' }, art(ui('pin', 18)), placeName()), h('a', { class: 'chip', href: '#alerts', 'aria-label': 'تنبيهات الصلاة' }, art(ui('bell', 20))))),
    arcBox, h('div', { class: 'count' }, label, left), art(MOSQUE));
  let shown = '';
  every(() => {
    const d = new Date(), now = hoursNow(d), t = timesFor(d);
    let next = Object.keys(NAMES).find(k => k !== 'sunrise' && t[k] > now);
    const diff = next ? t[next] - now : 24 - now + timesFor(new Date(d.getTime() + 864e5)).fajr;
    next = next || 'fajr';
    // الإقامة الاختيارية: بعد الأذان يعدّ حتى الإقامة ثم يعود للأذان التالي
    const stand = iqama.now(d, t);
    label.textContent = stand ? `باقي على إقامة ${NAMES[stand.p]}` : `باقي على ${NAMES[next]}`;
    const s = Math.max(0, Math.round((stand ? stand.left : diff) * 3600));
    left.textContent = `${ar(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
    if (stand) next = stand.p;
    const key = next + d.getHours() + d.getMinutes();
    if (key === shown) return;
    shown = key;
    hero.className = 'hero ' + skyAt(now, t);
    arcBox.innerHTML = dayArc(now, t);
    times.replaceChildren(...Object.keys(NAMES).map(k => h('div', { class: k === next ? 'on' : '' }, NAMES[k], h('b', {}, clock(t[k])))));
  }, 1000);

  const t = timesFor(new Date()), now = hoursNow(), night = 24 - t.maghrib + t.fajr;
  const idx = now >= t.fajr && now < t.dhuhr ? 0 : now >= t.dhuhr && now < t.isha ? 1 : 2;
  const p = progress(idx), last = store.get('last', null), k = store.get('khatma', null);
  const r = ramadan(), friday = new Date().getDay() === 5, done = prayed.get(new Date()).length;
  const entry = (icon, href, title, sub, part) => h('a', { href }, art(arch(icon)), h('div', { class: 'grow' }, h('div', { style: 'font-weight:600' }, title), h('small', {}, sub), part != null && meter(part)), art(ui('next', 20)));
  return [hero, h('div', { class: 'sheet' },
    h('div', { class: 'date' }, `${dateText(new Date(), { weekday: 'long' })} ${hijriText(new Date())}`), times,
    h('div', { class: 'night-times' }, h('span', {}, 'منتصف الليل ', h('b', {}, clock(t.maghrib + night / 2))), h('span', {}, 'الثلث الأخير ', h('b', {}, clock(t.maghrib + night * 2 / 3)))),
    updateCard(),
    h('div', { class: 'home-grid' },
      h('div', { class: 'sections' }, homeTiles(), section('المزيد', 'more', '#more')),
      h('div', { class: 'panel today' },
        !place && entry('mosque', '#cities', 'حدد مكانك', 'المواقيت الآن للقاهرة. حددها لمدينتك في أي بلد'),
        !alerts.anyPrayer && entry('bell', '#alerts', 'فعّل تنبيهات الصلاة', 'يصلك تنبيه عند دخول كل وقت'),
        travelEntry(entry),
        r && r.today >= -60 && entry('ramadan', '#ramadan', r.inside ? `${ar(r.today + 1)} رمضان` : `رمضان بعد ${daysText(-r.today)}`, 'الإمساكية والسحور وختمة رمضان'),
        friday && entry('quran', '#surah/18', 'سورة الكهف', 'قراءتها مستحبة يوم الجمعة وليلتها'),
        entry('prayers', '#prayers', 'صلوات اليوم', done === 5 ? 'سجّلت الصلوات الخمس' : `سجّلت ${ar(done)} من ${ar(5)}`, done / 5),
        entry(ADHKAR[idx].icon, '#dhikr/' + idx, 'أذكار ' + ADHKAR[idx].name, p === 1 ? 'أتممتها اليوم' : p ? 'أكمل من حيث توقفت' : 'لم تبدأها اليوم', p),
        entry('quran', last ? '#surah/' + last.n : '#quran', last ? last.name : 'ابدأ القراءة', last ? 'آخر سورة قرأتها' : 'اختر سورة من الفهرس'),
        entry('khatma', '#khatma', k ? k.name : 'ابدأ ختمة', k ? `${ar(Math.min(604, k.read))} من ${ar(604)} صفحة` : 'حدد مدة الختمة واعرف وردك', k ? Math.min(1, k.read / 604) : null),
        duaEntry(entry), hifzEntry(entry),
        entry('hadith', '#hadith/' + (todayHadith() + 1), NAWAWI[todayHadith()], 'حديث اليوم'),
        nabiEntry(entry),
        entry('stats', '#stats', 'إحصائياتي', 'صلواتك ووردك وأذكارك هذا الشهر'), entry('quiz', '#quiz', 'سؤال اليوم', 'اختبر معلوماتك'), entry('teach', '#teach', 'تعليم الصلاة', 'خطوة بخطوة مع الحركة'))))];
}

// ---------- القرآن والصوت (api.alquran.cloud) ----------
const API = 'https://api.alquran.cloud/v1/';
const cache = {};
// نص المصحف وقائمة القراء مرفقة داخل التطبيق (data/)، وغيرها يُحفظ بعد أول تحميل لأنه لا يتغير
const BUNDLED = path => ['search', 'nawawi', 'hisn', 'cities', 'tajweed'].includes(path) ? `data/${path}.json` : /^(tafsir|timing|gharib)\//.test(path) ? `data/${path}.json` : path === 'surah' ? 'data/surahs.json' : path.startsWith('edition?') ? 'data/reciters.json'
  : /^surah\/\d+\/quran-uthmani$/.test(path) ? `data/${path.split('/')[1]}.json` : null;
async function get(path) {
  if (cache[path]) return cache[path];
  const other = /^surah\/(\d+)\/((?:ea|mq)\..+)$/.exec(path);
  if (other) return cache[path] = await otherReciter(Number(other[1]), other[2]);
  const local = BUNDLED(path);
  if (local) try { const r = await fetch(local); if (r.ok) return cache[path] = await r.json(); } catch {}
  let box = null;
  try { box = await caches.open('mozakker-data'); const hit = await box.match(API + path); if (hit) return cache[path] = (await hit.json()).data; } catch {}
  if (path.startsWith('tafsir/')) return cache[path] = (await get(`surah/${path.split('/')[1]}/ar.muyassar`)).ayahs.map(a => a.text);
  // الخادم قد يرفض طلبًا عابرًا عند الضغط، فنعيد المحاولة قبل إظهار خطأ
  let r = null;
  for (let i = 0; i < 5 && !r?.ok; i++) {
    if (i) await new Promise(ok => setTimeout(ok, 1500 * i));
    try { r = await fetch(API + path); } catch (e) { r = null; if (!navigator.onLine || i === 4) throw e; }
    if (r && !r.ok && r.status !== 429 && r.status < 500) break;
  }
  if (!r?.ok) throw new Error(r?.status);
  try { await box?.put(API + path, r.clone()); } catch {}
  return cache[path] = (await r.json()).data;
}
// قراء من خارج AlQuran Cloud: ملف لكل آية، أو ملف واحد للسورة مع توقيت الآيات إن وُجد
async function otherReciter(n, id) {
  const e = (await get(RECITERS)).find(x => x.identifier === id), s = await get(`surah/${n}/quran-uthmani`), pad = x => String(x).padStart(3, '0');
  if (e.kind === 'ayah') return { name: s.name, ayahs: s.ayahs.map(a => ({ numberInSurah: a.numberInSurah, audio: `${e.base}/${pad(n)}${pad(a.numberInSurah)}.mp3` })) };
  const audio = `${e.base}/${pad(n)}.mp3`;
  let t = null; try { const f = await fetch(`data/timing/${id}/${n}.json`); if (f.ok) t = await f.json(); } catch {}
  return { name: s.name, whole: true, timed: !!t, ayahs: t ? t.map(([start, end], i) => ({ numberInSurah: i + 1, audio, start, end })) : [{ numberInSurah: 1, audio, start: 0, end: Infinity }] };
}
function lazy(load) {
  const box = h('div');
  const run = () => {
    box.replaceChildren(h('div', { class: 'state muted' }, 'جاري التحميل…'));
    load().then(x => box.replaceChildren(...[x].flat().filter(Boolean)))
      .catch(() => box.replaceChildren(h('div', { class: 'state' }, h('h2', {}, 'لا يوجد اتصال بالإنترنت'), h('p', { class: 'muted' }, 'افتح الإنترنت مرة واحدة وسيُحفظ ما تفتحه على جهازك.'), h('button', { class: 'btn solid', onclick: run }, 'إعادة المحاولة'))));
  };
  run(); return box;
}
const reciter = () => reciter.once || store.get('reciter', { id: 'ar.alafasy', name: 'مشاري العفاسي' });
let session = 0;
const setNow = key => { setNow.key = key; document.querySelectorAll('[data-ayah]').forEach(x => x.classList.toggle('now', x.dataset.ayah === key)); };
function drawPlayer(sub) {
  const btn = round(audio.paused ? 'play' : 'pause', 'تشغيل أو إيقاف مؤقت', () => audio.paused ? audio.play().catch(() => {}) : audio.pause());
  audio.onplay = audio.onpause = () => btn.innerHTML = ui(audio.paused ? 'play' : 'pause');
  $('#player').replaceChildren(round('back', 'الآية السابقة', () => skip(-1)), btn, round('next', 'الآية التالية', () => skip(1)), h('div', { class: 'grow' }, h('b', {}, reciter().name), h('small', {}, sub)), round('moon', 'مؤقت النوم', sleepBox, sleep.at ? 'on' : ''), round('close', 'إغلاق', () => { sleep.at = 0; stopAudio(); }));
  $('#player').hidden = false; document.body.classList.add('playing-bar');
}
function stopAudio() { session++; audio.stop(); $('#player').hidden = true; document.body.classList.remove('playing-bar'); setNow(null); }
// يشغل الآيات بالترتيب مع تكرار الآية وتكرار المقطع
// skip ينقل للآية السابقة (-1) أو التالية (1) أثناء التشغيل
let skip = () => {};
// ترجع true إذا انتهت التلاوة من نفسها. queued: جزء من قائمة، فلا ينتقل بعدها للسورة التالية
async function play(surah, from, to, eachAyah = 1, range = 1, start = from, queued = false) {
  stopAudio(); const mine = session, { id, name } = reciter(), saved = downloads.saved(id, surah);
  drawPlayer('جاري التحميل…');
  const startsLater = start > 1;
  let url = null, opened = null;
  try {
    const data = saved && !/^(ea|mq)\./.test(id) ? { name: saved.name, ayahs: Array.from({ length: saved.count }, (_, i) => ({ numberInSurah: i + 1 })) } : await get(`surah/${surah}/${id}`);
    if (data.whole && !data.timed) { from = start = 1; eachAyah = 1; if (to - from >= 0 && startsLater) toast(`تلاوة ${name} لهذه السورة كاملة من أولها`); }
    const list = data.ayahs.slice(from - 1, to);
    let round = 0, x = Math.min(list.length - 1, Math.max(0, start - from)), repeat = 0;
    const title = a => tr(data.whole ? data.name : `آية ${ar(a.numberInSurah)}، ${data.name}`), folder = downloads.folder(id, surah);
    // ما بعد هذه الآية بنفس ترتيب التكرار، ليُحمّل قبل وقته. وفي المتصفح تُقرأ الآيات المحمّلة واحدة واحدة
    const after = max => {
      const out = []; if (data.whole || (saved && !files.native)) return out;
      for (let i = x, r = repeat, n = round; out.length < max;) { if (++r >= eachAyah) { r = 0; i++; } if (i >= list.length) { i = 0; n++; } if (n >= range) break; out.push({ url: saved ? url.replace(/[^/]*$/, `${list[i].numberInSurah}.mp3`) : list[i].audio, title: title(list[i]) }); }
      return out;
    };
    while (round < range) {
      if (mine !== session) return;
      const a = list[x], key = `${surah}:${a.numberInSurah}`;
      const file = data.whole ? 0 : a.numberInSurah;
      if (file !== opened || !data.whole) {
        if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
        url = saved ? await files.src(`${folder}/${file}.mp3`) : a.audio;
      }
      if (mine !== session) return;
      const one = data.whole && !data.timed;
      setNow(one ? null : key); if (!one) document.querySelector(`[data-ayah="${key}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      drawPlayer(one ? data.name : `آية ${ar(a.numberInSurah)}، ${data.name}`);
      const passed = () => { if (mine === session && !audio.seeking && opened === 0 && audio.currentTime * 1000 >= a.end) skip(0); };
      let watch;
      const finished = new Promise((ok, fail) => {
        skip = one ? () => {} : ok; audio.onended = () => ok(0); audio.onerror = () => fail(new Error('audio'));
        // المؤقت يبطئ والشاشة مقفولة، فيُراجع المكان أيضًا مع كل خبر من المشغل
        audio.ontime = () => { sleep.check(); if (data.whole) passed(); };
        if (data.whole) watch = setInterval(() => mine === session ? passed() : clearInterval(watch), 60);
      });
      finished.catch(() => {}).then(() => clearInterval(watch));
      let going = false;
      if (!data.whole) going = audio.open({ url, title: title(a) }, tr(name), after);
      else {
        if (opened !== 0) await new Promise((ok, no) => { audio.onloadedmetadata = ok; finished.catch(no); audio.open({ url, title: title(a) }, tr(name)); });
        // الآية التالية تكمل بدون قفزة، والقفز فقط عند التكرار أو التنقل
        going = opened === 0;
        if (Math.abs(audio.currentTime * 1000 - a.start) > 400) { audio.currentTime = a.start / 1000; going = false; }
        opened = 0;
      }
      if (mine !== session) return;
      if (!going) { const started = audio.play(); started.catch(() => {}); await Promise.race([started, finished]); }
      const step = await finished;
      if (step) { x = Math.max(0, x + step); repeat = 0; }
      else if (++repeat >= eachAyah) { repeat = 0; x++; }
      if (x >= list.length) { x = 0; round++; }
    }
    if (mine !== session) return;
    // مع مؤقت النوم تكمل التلاوة بالسورة التالية حتى ينتهي الوقت
    if (sleep.at && !queued && eachAyah === 1 && range === 1 && to >= data.ayahs.length && surah < 114) { const following = (await get('surah'))[surah]; if (mine === session) return play(surah + 1, 1, following.numberOfAyahs); return; }
    stopAudio(); return true;
  } catch (e) {
    if (mine !== session) return;
    console.warn('play', e?.message || e); stopAudio();
    toast(saved ? 'ملف التلاوة لا يعمل. احذف السورة وحمّلها مرة أخرى' : `هذه السورة غير محمّلة بصوت ${name}. افتح الإنترنت لتسمعها أو تحمّلها`);
  }
}
// يشغل عدة مواضع وراء بعضها: [السورة، من آية، إلى آية]
async function playAll(list, quiet = false) {
  const r = (await get(RECITERS)).find(x => x.identifier === reciter().id);
  for (const [s, from, to] of list) {
    if (r?.kind === 'surah') { const d = await get(`surah/${s}/${r.identifier}`); if (!d.timed) return toast(`تلاوة ${r.name} سور كاملة فقط. اختر قارئًا آخر من صفحة القراء`); }
    if (!(await play(s, from, to, 1, 1, from, true))) return;
  }
  if (!quiet) toast('اكتملت التلاوة');
  return true;
}
const plain = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا');
// أسماء السور بدون تشكيل، للأماكن التي بخط الواجهة
const bareName = s => tr((ARABIC ? s.normalize('NFC').replace(/ٱ/g, 'ا') : s).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, ''));
const ayahCount = n => n === 1 ? 'آية واحدة' : n === 2 ? 'آيتان' : n >= 3 && n <= 10 ? `${ar(n)} آيات` : `${ar(n)} آية`;
function quran() {
  const input = h('input', { type: 'search', placeholder: 'اسم السورة', 'aria-label': 'ابحث باسم السورة' }), last = store.get('last', null);
  return h('div', { class: 'stack' }, last && h('a', { class: 'resume', href: '#surah/' + last.n }, h('div', { class: 'grow' }, h('small', {}, 'أكمل القراءة'), h('b', {}, last.name)), art(ui('next'))),
    h('div', { class: 'duo' }, [['waraq', 'مصحف الورق', '#waraq'], ['khalwa', 'خلوة الليل', '#khalwa']].map(([icon, name, href]) => h('a', { class: 'panel', href }, art(arch(icon)), h('b', {}, name)))),
    h('a', { class: 'btn row', style: 'justify-content:center', href: '#search' }, art(ui('search', 22)), 'ابحث عن كلمة داخل الآيات'),
    h('label', { class: 'search' }, art(ui('search', 22)), input),
    marks.list.length > 0 && h('div', { class: 'marks' }, marks.list.map(m => h('a', { class: 'chip-mark', href: `#surah/${m.n}/${m.k}` }, art(ui('marked', 18)), `${m.name}، ${ar(m.k)}`))),
    lazy(async () => {
      const list = await get('surah'), box = h('div', { class: 'surahs' });
      const draw = () => { const q = plain(input.value.trim()); box.replaceChildren(...list.filter(s => plain(s.name).includes(q) || plain(SURAH_ARABIC[s.number - 1]).includes(q) || latinKey(SURAH_LATIN[s.number - 1]).includes(latinKey(q) || '-')).map(s => h('a', { href: '#surah/' + s.number },
        h('span', { class: 'badge' }, ar(s.number)), h('div', { class: 'grow' }, ARABIC ? h('b', {}, s.name) : h('div', { class: 'row two-names' }, h('b', { class: 'grow' }, surahName(s.number)), h('b', { lang: 'ar' }, s.name)), h('small', {}, `${s.revelationType === 'Medinan' ? 'مدنية' : 'مكية'}، ${ayahCount(s.numberOfAyahs)}`)), art(ui('next', 20))))); };
      input.oninput = draw; draw(); return box;
    }));
}
// تكبير خط المصحف وتصغيره مع البقاء عند نفس الآية
// الحد الأكبر يناسب عرض الشاشة حتى لا تنقسم كلمة على سطرين
const SIZE = [18, 64];
const maxSize = () => Math.min(SIZE[1], Math.floor(innerWidth * .125));
let sizeSaved;
function zoomTo(size) {
  size = Math.round(Math.min(maxSize(), Math.max(SIZE[0], size)) * 2) / 2;
  if (size === settings.size) return;
  const mid = innerHeight / 2, near = [...document.querySelectorAll('[data-ayah]')].find(x => x.getBoundingClientRect().bottom > mid), before = near?.getBoundingClientRect().top;
  settings.size = size; document.documentElement.style.setProperty('--quran', size + 'px');
  if (near) scrollBy(0, near.getBoundingClientRect().top - before);
  const slider = $('#zoom input'); if (slider) slider.value = size;
  clearTimeout(sizeSaved); sizeSaved = setTimeout(() => store.set('settings', settings), 300);
}
function pinch(box) {
  let from = 0, size = 0;
  const gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  box.addEventListener('touchstart', e => { if (e.touches.length === 2) { from = gap(e); size = settings.size; } }, { passive: true });
  box.addEventListener('touchmove', e => { if (e.touches.length === 2 && from) { e.preventDefault(); zoomTo(size * gap(e) / from); } }, { passive: false });
  box.addEventListener('touchend', () => { from = 0; }, { passive: true });
  return box;
}
function zoomBar() {
  return h('div', { id: 'zoom', hidden: '' }, round('minus', 'تصغير الخط', () => zoomTo(settings.size - 2)),
    h('button', { class: 'round tj-key' + (settings.tajweed ? ' on' : ''), 'aria-label': 'تلوين أحكام التجويد', title: 'تلوين أحكام التجويد', 'aria-pressed': String(!!settings.tajweed), onclick: () => change({ tajweed: !settings.tajweed }) }, h('i')),
    h('input', { type: 'range', min: SIZE[0], max: maxSize(), step: 1, value: settings.size, 'aria-label': 'حجم خط المصحف', oninput: e => zoomTo(Number(e.target.value)) }), round('plus', 'تكبير الخط', () => zoomTo(settings.size + 2)));
}
function surah(n, _, target) {
  const both = !ARABIC && settings.meaning !== false, zoom = zoomBar(), letter = h('button', { class: 'round letter', 'aria-label': 'حجم الخط', title: 'حجم الخط', onclick: () => { zoom.hidden = !zoom.hidden; letter.classList.toggle('on', !zoom.hidden); } }, 'أ');
  if (!ARABIC) $('#bar').append(round('globe', 'إظهار الترجمة', () => change({ meaning: !both }), both ? 'on' : ''));
  $('#bar').append(zoom, letter, round('eye', 'إخفاء الآيات للتسميع', () => change({ hide: !settings.hide }), settings.hide ? 'on' : ''));
  return lazy(async () => {
    const d = await get(`surah/${n}/quran-uthmani`);
    store.set('last', { n, name: d.name });
    if (location.hash.startsWith('#surah/' + n) || n === 1) { $('#bar h1').textContent = d.name; $('#bar h1').className = 'sura-title'; if (!$('#bar .solid')) $('#bar').append(round('play', 'استماع للسورة', () => play(n, 1, d.ayahs.length), 'solid')); }
    // البسملة سطر مستقل في أول السورة، ما عدا الفاتحة (هي آيتها الأولى) والتوبة
    let basmala = '';
    const pages = [];
    for (const a of d.ayahs) {
      let text = a.text.replace(/\uFEFF/g, '').trim();
      if (a.numberInSurah === 1 && n !== 1 && n !== 9) {
        const w = text.split(/\s+/);
        if (w.length > 4 && plain(w[0]) === 'بسم') { basmala = w.slice(0, 4).join(' '); text = w.slice(4).join(' '); }
      }
      if (a.numberInSurah === target) setTimeout(() => { const x = document.querySelector(`[data-ayah="${n}:${target}"]`); x?.scrollIntoView({ block: 'center' }); x?.classList.add('picked'); }, 150);
      if (!pages.length || pages[pages.length - 1].page !== a.page) pages.push({ page: a.page, juz: a.juz, list: [] });
      pages[pages.length - 1].list.push([a.numberInSurah, text]);
    }
    setTimeout(() => tjColor(n).catch(e => console.warn('tajweed', e?.message || e)));
    return [h('div', { class: 'voice' }, h('a', { class: 'row grow', href: '#reciters' }, art(ui('mic', 20)), h('span', { class: 'grow' }, reciter().name), h('small', {}, 'تغيير')), downloadButton(reciter().id, n, d.name)), h('a', { class: 'btn row', style: 'justify-content:center; max-width:620px; margin:0 auto 14px', href: '#waraq/' + SURA_PAGE[n - 1] }, 'افتحها في مصحف الورق'), tjLegend(),
    both ? withMeaning(n, d, pages, basmala) : pinch(h('div', { class: 'pages' + (pages.length > 1 ? ' many' : '') + (settings.hide ? ' blur' : '') }, pages.map((p, i) => h('div', { class: 'frame' }, [0, 1, 2, 3].map(() => art(CORNER)),
      h('div', { class: 'leaf' }, h('div', { class: 'leaf-top' }, h('span', {}, p.juz ? `الجزء ${ar(p.juz)}` : ''), h('span', {}, d.name)),
        i === 0 && h('div', { class: 'cartouche' }, art(CARTOUCHE), h('b', {}, d.name)), i === 0 && basmala && h('div', { class: 'basmala' }, basmala),
        h('div', { class: 'ayahs' }, p.list.map(([k, text]) => [h('span', { 'data-ayah': `${n}:${k}`, class: marks.has(n, k) ? 'marked' : '', role: 'button', tabindex: 0, onclick: e => { const x = e.currentTarget; if (settings.hide && !x.classList.contains('show')) x.classList.add('show'); else openAyah(n, k, text, d); }, onkeydown: e => e.key === 'Enter' && e.currentTarget.click() }, h('span', {}, text), h('i', { class: 'num' }, eastern(k))), ' '])),
        p.page && h('div', { class: 'folio' }, ar(p.page))))))),
    h('div', { class: 'row narrow', style: 'margin-top:22px' }, n > 1 && h('a', { class: 'btn grow row', style: 'justify-content:center', href: '#surah/' + (n - 1) }, 'السورة السابقة'),
      n < 114 && h('a', { class: 'btn grow row', style: 'justify-content:center', href: '#surah/' + (n + 1) }, 'السورة التالية'))];
  });
}
// كل آية وتحتها ترجمة معناها، لغير العربية
function withMeaning(n, d, pages, basmala) {
  const slots = {}, rows = pages.flatMap(p => p.list).map(([k, text]) => h('div', { class: 'ayah-row' }, h('div', { class: 'ayahs' }, h('span', { 'data-ayah': `${n}:${k}`, class: marks.has(n, k) ? 'marked' : '', role: 'button', tabindex: 0, onclick: e => { const x = e.currentTarget; if (settings.hide && !x.classList.contains('show')) x.classList.add('show'); else openAyah(n, k, text, d); }, onkeydown: e => e.key === 'Enter' && e.currentTarget.click() }, h('span', {}, text), h('i', { class: 'num' }, eastern(k)))), slots[k] = h('p', { class: 'meaning', dir: 'auto' }, '…')));
  const note = h('p', { class: 'muted' }, `ترجمة المعاني: ${QURAN_BY}`);
  quranMeaning(n).then(list => { for (const k in slots) slots[k].textContent = `${ar(Number(k))}. ${list[k - 1]}`; }).catch(() => { Object.values(slots).forEach(x => x.remove()); note.textContent = 'الترجمة تحتاج إلى إنترنت أول مرة، وبعدها تعمل بدونه.'; });
  return h('div', { class: 'narrow panel pad reading' + (settings.hide ? ' blur' : '') }, basmala && h('div', { class: 'basmala' }, basmala), rows, note);
}
const latinKey = s => s.toLowerCase().replace(/^(al|an|as|ash|at|ad|adh|ar|az)-/, '').replace(/[^a-z]/g, '').replace(/(.)\1/g, '$1');
const RECITERS = 'edition?format=audio&language=ar&type=versebyverse';
const surahsText = n => n === 1 ? 'سورة واحدة' : n === 2 ? 'سورتان' : `${ar(n)} ${n <= 10 ? 'سور' : 'سورة'}`;
const megabytes = b => b < 1e9 ? `${ar(Math.max(1, Math.round(b / 1e6)))} ميجا` : `${(b / 1e9).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} جيجا`;
const bytesOf = rid => downloads.list(rid).reduce((t, x) => t + x.bytes, 0);
// يعيد رسم الجزء كلما تغيرت حالة التحميل، ما دامت الصفحة مفتوحة
function live(draw) { draw(); addEventListener('downloads', draw); cleanup.push(() => removeEventListener('downloads', draw)); }
function downloadButton(rid, n, name) {
  const b = h('button', { class: 'round dl' });
  live(() => {
    const st = downloads.state(rid, n), p = downloads.percent();
    b.className = 'round dl ' + st;
    b.innerHTML = st === 'none' ? ui('download') : st === 'done' ? ui('trash', 22) : st === 'active' ? `<span>${ar(p)}٪</span>` : ui('clock', 22);
    b.style.background = st === 'active' ? `conic-gradient(var(--main) ${p * 3.6}deg, var(--line) 0deg)` : '';
    const label = { none: 'تحميل', done: 'حذف من الجهاز', active: 'إلغاء تحميل', queued: 'إلغاء تحميل' }[st] + ' ' + name;
    b.setAttribute('aria-label', label); b.title = label;
  });
  b.onclick = () => {
    const st = downloads.state(rid, n);
    if (st === 'none') downloads.add(rid, [n]); else if (st !== 'done') downloads.cancel(rid, n);
    else if (confirm(`حذف تلاوة ${name} من الجهاز؟`)) downloads.remove(rid, n);
  };
  return b;
}
function reciters() {
  return lazy(async () => {
    const list = (await get(RECITERS)).filter(e => !e.identifier.endsWith('-2'));
    return h('div', { class: 'surahs people' }, list.map(e => {
      const on = e.identifier === reciter().id, meta = h('small'), rid = e.identifier;
      live(() => { const c = downloads.list(rid).length; meta.textContent = c ? `${c === 114 ? 'المصحف كامل' : surahsText(c)} على جهازك` : 'اضغط للتحميل والاستماع'; });
      return h('div', {}, h('button', { class: 'round' + (on ? ' on' : ''), 'aria-pressed': String(on), 'aria-label': `اختيار ${e.name}`, html: ui(on ? 'check' : 'mic', 22),
        onclick: () => { store.set('reciter', { id: rid, name: e.name }); render(); toast(`القارئ الآن: ${e.name}`); } }),
      h('a', { class: 'row grow', style: 'min-height:56px', href: '#reciter/' + rid }, h('div', { class: 'grow' }, h('b', {}, e.name), meta), art(ui('next', 20))));
    }));
  });
}
// خيارات الآية: تظهر عند الضغط عليها
const marks = { list: store.get('marks', []), has(n, k) { return this.list.some(m => m.n === n && m.k === k); },
  flip(n, k, name) { this.list = this.has(n, k) ? this.list.filter(m => m.n !== n || m.k !== k) : [{ n, k, name }, ...this.list]; store.set('marks', this.list);
    document.querySelector(`[data-ayah="${n}:${k}"]`)?.classList.toggle('marked', this.has(n, k)); } };
function openAyah(n, k, text, d, tafsir = false) {
  const box = $('#ayah'), title = `${d.name}، آية ${ar(k)}`, close = () => box.close();
  const go = step => { const x = document.querySelector(`[data-ayah="${n}:${k + step}"] > span`); if (x) openAyah(n, k + step, x.textContent, d, tafsir); };
  const head = h('div', { class: 'row' }, h('div', { class: 'grow' }, h('h2', {}, title), !tafsir && isSajda(n, k) && h('a', { class: 'sajda', href: '#sujud', onclick: close }, 'آية سجدة، اضغط لمعرفة ماذا تفعل')), round('close', 'إغلاق', close));
  const option = (icon, label, act) => h('button', { class: 'option', onclick: act }, h('span', { class: 'round', html: ui(icon) }), label);
  const listen = () => { close(); play(n, 1, d.ayahs.length, 1, 1, k); };
  // معاني الكلمات وسبب النزول وأحكام التجويد
  if (EXTRA[tafsir]) {
    const [, name, view] = EXTRA[tafsir], body = h('div', { class: 'tafsir' }, 'جاري التحميل…');
    box.replaceChildren(head, h('p', { class: 'verse' }, text), h('h2', {}, name), body, h('div', { class: 'row' }, tafsir !== 'why' && round('back', 'الآية السابقة', () => go(-1)), h('button', { class: 'btn solid grow', onclick: () => openAyah(n, k, text, d) }, 'رجوع'), tafsir !== 'why' && round('next', 'الآية التالية', () => go(1))));
    view(n, k, text).then(x => body.replaceChildren(...[x].flat())).catch(() => body.textContent = 'تعذر فتح هذه الصفحة. جرّب مرة أخرى.');
  } else if (tafsir) {
    const body = h('div', { class: 'tafsir' }, 'جاري التحميل…');
    const which = store.get('tafsir', ARABIC ? 'muyassar' : 'meaning'), show = async id => { body.textContent = 'جاري التحميل…'; body.lang = id === 'meaning' ? LANG : 'ar'; body.dir = 'auto'; try { const t = id === 'meaning' ? await quranMeaning(n) : id === 'muyassar' ? await get('tafsir/' + n) : (await get(`surah/${n}/ar.${id}`)).ayahs.map(a => a.text); body.textContent = t[k - 1]; } catch { body.lang = ''; body.textContent = id === 'meaning' ? 'الترجمة تحتاج إلى إنترنت أول مرة، وبعدها تعمل بدونه.' : id === 'muyassar' ? 'التفسير يحتاج إلى إنترنت أول مرة في نسخة المتصفح.' : 'هذا التفسير يحتاج إلى إنترنت أول مرة لكل سورة، وبعدها يعمل بدونه.'; } };
    box.replaceChildren(head, h('p', { class: 'verse' }, text), segment([!ARABIC && ['meaning', 'الترجمة'], ['muyassar', 'الميسر'], ['jalalayn', 'الجلالين'], ['baghawi', 'البغوي']].filter(Boolean), which, v => { store.set('tafsir', v); show(v); }), body, h('div', { class: 'row' }, round('back', 'الآية السابقة', () => go(-1)), h('button', { class: 'btn solid grow', onclick: listen }, 'استمع من هنا'), round('next', 'الآية التالية', () => go(1))));
    show(which);
  } else {
    const on = marks.has(n, k);
    box.replaceChildren(head, h('p', { class: 'verse' }, text), h('div', { class: 'options' },
      option('book', ARABIC ? 'التفسير' : 'الترجمة والتفسير', () => openAyah(n, k, text, d, true)), option('play', 'استمع من هنا', listen),
      ayahExtras(n, k).map(id => option(EXTRA[id][0], EXTRA[id][1], () => openAyah(n, k, text, d, id))),
      option('repeat', 'كرّر الآية', () => { close(); play(n, k, k, 1, 20); toast('تتكرر الآية ٢٠ مرة، اضغط إغلاق لإيقافها'); }),
      option(on ? 'marked' : 'mark', on ? 'إزالة العلامة' : 'ضع علامة', () => { marks.flip(n, k, d.name); close(); toast(on ? 'أُزيلت العلامة' : 'حُفظت العلامة، تجدها في صفحة المصحف'); }),
      option('image', 'صورة', () => shareAyahPicture(text, title).catch(() => toast('تعذر رسم الصورة'))),
      option('copy', 'نسخ', async () => { try { await navigator.clipboard.writeText(`﴿${text}﴾ [${title}]`); toast('نُسخت الآية'); } catch { toast('تعذر النسخ على هذا الجهاز'); } close(); })));
  }
  document.querySelectorAll('.picked').forEach(x => x.classList.remove('picked'));
  document.querySelector(`[data-ayah="${n}:${k}"]`)?.classList.add('picked');
  if (!box.open) box.showModal(); box.scrollTop = 0;
}
$('#ayah').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };
$('#ayah').onclose = () => document.querySelectorAll('.picked').forEach(x => x.classList.remove('picked'));
function reciterPage(_, rid) {
  return lazy(async () => {
    const [people, list] = [await get(RECITERS), await get('surah')], e = people.find(x => x.identifier === rid) || people[0];
    rid = e.identifier; $('#bar h1').textContent = e.name;
    const use = () => store.set('reciter', { id: rid, name: e.name });
    const head = h('div', { class: 'panel pad stack', style: 'gap:14px' }), rows = h('div', { class: 'surahs' });
    live(() => {
      const have = downloads.list(rid).length, waiting = downloads.queue.filter(q => q.rid === rid).length + (downloads.cur?.rid === rid ? 1 : 0);
      head.replaceChildren(...[
        h('div', {}, h('h2', {}, have === 114 ? 'المصحف كامل على جهازك' : have ? `${surahsText(have)} على جهازك` : 'لا توجد سور محمّلة بعد'),
          h('small', {}, have ? `المساحة ${megabytes(bytesOf(rid))}. تعمل بدون إنترنت` : 'حمّل السور التي تريدها وستعمل بدون إنترنت'), meter(have / 114)),
        waiting ? h('div', {}, h('p', { class: 'muted', style: 'margin-bottom:10px' }, `جاري تحميل ${surahsText(waiting)}. اترك التطبيق مفتوحًا حتى ينتهي`), h('button', { class: 'btn wide', onclick: () => downloads.cancel(rid) }, 'إيقاف التحميل'))
          : have < 114 && h('button', { class: 'btn solid wide', onclick: () => confirm('المصحف الكامل قد يحتاج أكثر من ١ جيجا. الأفضل التحميل على واي فاي. هل تبدأ؟') && downloads.add(rid, list.map(s => s.number)) }, have ? 'تحميل باقي المصحف' : 'تحميل المصحف كاملًا')
      ].filter(Boolean));
    });
    rows.append(...list.map(s => {
      const meta = h('small');
      live(() => { const d = downloads.saved(rid, s.number); meta.textContent = d ? `على جهازك، ${megabytes(d.bytes)}` : ayahCount(s.numberOfAyahs); });
      return h('div', {}, round('play', `استماع ${s.name}`, () => { use(); play(s.number, 1, s.numberOfAyahs); }), h('div', { class: 'grow' }, h('b', {}, s.name), meta), downloadButton(rid, s.number, s.name));
    }));
    return h('div', { class: 'stack' }, head, rows);
  });
}
function tahfeez() {
  return lazy(async () => {
    const list = await get('surah'); let s = list[0];
    const ay = v => ar(v), times = v => v === 1 ? 'مرة' : v === 2 ? 'مرتان' : `${ar(v)} ${v <= 10 ? 'مرات' : 'مرة'}`;
    const from = stepper(1, 1, () => s.numberOfAyahs, ay, v => { if (to.get() < v) to.set(v); });
    const to = stepper(s.numberOfAyahs, 1, () => s.numberOfAyahs, ay, v => { if (from.get() > v) from.set(v); });
    const each = stepper(1, 1, 20, times), all = stepper(3, 1, 20, times);
    const pick = h('select', { class: 'input', onchange: e => { s = list[e.target.value - 1]; from.set(1); to.set(s.numberOfAyahs); } }, list.map(x => h('option', { value: x.number }, ARABIC ? bareName(x.name) : surahName(x.number))));
    const line = (label, control) => h('div', { class: 'line' }, label, control);
    return h('div', { class: 'stack' }, h('div', { class: 'split' },
      h('div', { class: 'stack' }, h('label', { class: 'field' }, h('span', {}, 'السورة'), pick),
        h('div', { class: 'panel', style: 'padding:4px 18px' }, line('من آية', from), line('إلى آية', to))),
      h('div', { class: 'stack' }, h('div', { class: 'field' }, h('span', {}, 'القارئ'), h('a', { class: 'input row', href: '#reciters' }, h('span', { class: 'grow' }, reciter().name), art(ui('next', 20)))),
        h('div', { class: 'panel', style: 'padding:4px 18px' }, line('تكرار كل آية', each), line('تكرار المقطع', all)))),
    h('button', { class: 'btn solid wide', onclick: () => play(s.number, from.get(), to.get(), each.get(), all.get()) }, 'ابدأ التحفيظ'), h('div', { class: 'split shelf' }, [['tahfeez', '#hifz', 'خطة الحفظ', 'ورد يومي ومراجعة منظمة'], ['reciters', '#record', 'سجّل تلاوتك', 'اسمع نفسك وقارن بالقارئ']].map(shelfItem)));
  });
}

// ---------- الأذكار (العدّ محفوظ ليوم واحد) ----------
const today = () => new Date().toDateString();
let done = store.get('done', {});
if (done.day !== today()) done = { day: today() };
const progress = i => { const items = ADHKAR[i].items; return items.filter((x, j) => (done[i + '-' + j] || 0) >= x[2]).length / items.length; };
const count = n => n === 1 ? 'ذكر واحد' : n === 2 ? 'ذكران' : `${ar(n)} ${n <= 10 ? 'أذكار' : 'ذكرًا'}`;
function adhkar() {
  const skies = ['linear-gradient(200deg,#2F7FB8,#C96F2B)', 'linear-gradient(200deg,#35265F,#A8476F)'];
  return h('div', { class: 'stack', style: 'gap:18px' }, h('a', { class: 'btn row', style: 'justify-content:center', href: '#hisn' }, art(ui('search', 22)), 'ابحث في كل الأذكار والأدعية'), h('div', { class: 'cats' }, ADHKAR.map((c, i) => h('a', { href: '#dhikr/' + i, class: i < 2 ? 'big' : '', style: i < 2 ? 'background:' + skies[i] : null },
    art(arch(c.icon)), h('div', {}, i < 2 ? 'أذكار ' + c.name : c.name, h('small', { style: 'display:block' }, count(c.items.length)), progress(i) > 0 && meter(progress(i)))))), moreAdhkar());
}
function dhikr(i) {
  $('#bar h1').textContent = (i < 5 ? 'أذكار ' : '') + ADHKAR[i].name;
  $('#bar').append(round('reset', 'إعادة العد', () => { Object.keys(done).filter(k => k.startsWith(i + '-')).forEach(k => delete done[k]); store.set('done', done); render(); }));
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, ADHKAR[i].items.map(([text, note, times], j) => counter(i + '-' + j, text, note, times)));
}
function counter(id, text, note, times) {
  const num = h('span'), tally = h('div', { class: 'tally' }, num);
  const btn = h('button', { class: 'dhikr' }, h('p', {}, text), h('div', { class: 'row' }, h('div', { class: 'grow note' }, h('small', {}, note)), tally)), box = h('div', { class: 'dhikrbox' }, btn, star(text, note));
  const draw = () => {
    const n = done[id] || 0, over = n >= times;
    num.innerHTML = over ? ui('check', 26) : ar(times - n);
    tally.style.background = `conic-gradient(var(--main) ${n / times * 360}deg, var(--line) 0deg)`;
    btn.classList.toggle('done', over); btn.setAttribute('aria-label', `${text}، ${over ? 'تم' : 'باقي ' + ar(times - n)}`);
  };
  btn.onclick = () => {
    if ((done[id] || 0) >= times) return;
    done[id] = (done[id] || 0) + 1; daily.add('dhikr'); store.set('done', done); draw();
    const over = done[id] >= times; navigator.vibrate?.(over ? 80 : 20);
    if (over) box.nextElementSibling?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  draw(); return box;
}

// ---------- السبحة ----------
const PHRASES = ['سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'لَا إِلَهَ إِلَّا اللَّهُ', 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ'];
function tasbih() {
  let { n = 0, p = 0, target = 33, mode = 'ring' } = store.get('beads', {});
  const save = () => store.set('beads', { n, p, target, mode });
  const phrase = h('p'), stage = h('div');
  const swap = d => () => { p = (p + d + PHRASES.length) % PHRASES.length; n = 0; save(); draw(); };
  const total = h('b'), sub = h('small');
  const ring = h('button', { class: 'ring', 'aria-label': 'تسبيحة' }, art(svg('0 0 330 330', Array.from({ length: 33 }, (_, i) => { const a = Math.PI * 2 * i / 33 - Math.PI / 2; return `<circle cx="${165 + 148 * Math.cos(a)}" cy="${165 + 148 * Math.sin(a)}" r="11.500"/>`; }).join(''))));
  const slots = [-12, 5, 21, 37, 70, 86, 102, 118], curve = x => 34 + x * .36 - Math.sin(x / 100 * Math.PI) * -8;
  const pearls = slots.map(() => h('span', { class: 'pearl' }));
  const string = h('button', { class: 'string', 'aria-label': 'تسبيحة' }, h('div', {}, art(svg('0 0 100 100', `<path d="M${Array.from({ length: 13 }, (_, i) => `${i * 10 - 10} ${curve(i * 10 - 10).toFixed(1)}`).join('L')}" fill="none" stroke="${GOLD}" stroke-width="3" vector-effect="non-scaling-stroke"/>`, 'preserveAspectRatio="none"')), pearls));
  const draw = () => {
    phrase.textContent = PHRASES[p]; total.textContent = ar(n);
    const inRound = target ? (n && n % target === 0 ? target : n % target) : n % 33;
    sub.textContent = target ? (n >= target ? `أتممت ${ar(Math.floor(n / target))} × ${ar(target)}` : `الهدف ${ar(target)}`) : 'بدون هدف';
    const lit = target ? Math.floor(inRound / target * 33) : inRound;
    ring.querySelectorAll('circle').forEach((c, i) => c.classList.toggle('lit', i < lit));
    pearls.forEach((b, i) => { const s = (i + n) % 8; b.style.transition = s === 0 ? 'none' : ''; b.style.left = slots[s] + '%'; b.style.top = curve(slots[s]) + '%'; });
  };
  const show = () => { stage.replaceChildren(mode === 'ring' ? ring : string); (mode === 'ring' ? ring : string).append(h('div', mode === 'ring' ? {} : { style: 'height:auto;overflow:visible;text-align:center;display:flex;flex-direction:column;gap:10px' }, total, sub)); };
  const swapStage = m => { mode = m; [ring, string].forEach(x => { if (x.contains(total)) total.parentNode.remove(); }); save(); show(); };
  ring.onclick = string.onclick = () => { n++; daily.add('dhikr'); navigator.vibrate?.(target && n % target === 0 ? 120 : 20); save(); draw(); };
  show(); draw();
  $('#bar').append(round('reset', 'تصفير العداد', () => { n = 0; save(); draw(); }));
  return h('div', { class: 'narrow stack' }, segment([['ring', 'العداد'], ['string', 'السبحة']], mode, swapStage),
    h('div', { class: 'phrase' }, round('back', 'الذكر السابق', swap(-1)), phrase, round('next', 'الذكر التالي', swap(1))), stage,
    segment([[33, ar(33)], [100, ar(100)], [0, 'مفتوح']], target, t => { target = t; n = 0; save(); draw(); }));
}

// ---------- الختمة ----------
function khatma() {
  const k = store.get('khatma', null), save = v => { store.set('khatma', v); alerts.refresh(); render(); };
  if (k) {
    const per = Math.ceil(604 / k.days), read = Math.min(604, k.read), over = read >= 604;
    return h('div', { class: 'narrow panel pad stack', style: 'text-align:center;padding-block:28px' }, h('div', {}, h('h2', {}, k.name), h('small', {}, `ختمة ${k.goal}`)),
      h('div', { class: 'donut', style: `background:conic-gradient(var(--main) ${read / 604 * 360}deg, var(--line) 0deg)` }, h('div', {}, h('b', {}, ar(read)), h('small', {}, `من ${ar(604)} صفحة`))),
      h('div', {}, over ? h('h2', {}, 'تمت الختمة، تقبل الله منك') : [h('small', {}, 'وردك القادم'), h('h2', {}, `من صفحة ${ar(read + 1)} إلى ${ar(Math.min(604, read + per))}`)]),
      !over && h('button', { class: 'btn solid', onclick: () => { daily.add('pages', Math.min(604, read + per) - read); save({ ...k, read: read + per }); } }, 'أتممت الورد'),
      !over && h('div', { style: 'text-align:start' }, khatmaReminder()),
      h('button', { class: 'btn', onclick: () => confirm('ستُحذف الختمة الحالية وتقدمك فيها. هل تبدأ ختمة جديدة؟') && save(null) }, 'ابدأ ختمة جديدة'));
  }
  let goal = 'قراءة';
  const name = h('input', { class: 'input', placeholder: 'مثلًا: ختمة رمضان' }), pages = h('b', { style: 'font-size:44px;line-height:1.3;font-weight:600' });
  const show = d => pages.textContent = ar(Math.ceil(604 / d));
  const days = stepper(30, 1, 604, v => `${ar(v)} ${v >= 3 && v <= 10 ? 'أيام' : 'يوم'}`, show); show(30);
  return h('div', { class: 'split' }, h('div', { class: 'stack' }, h('label', { class: 'field' }, h('span', {}, 'اسم الختمة'), name),
    h('div', { class: 'field' }, h('span', {}, 'المقصد'), segment([['قراءة', 'قراءة'], ['حفظ', 'حفظ'], ['مراجعة', 'مراجعة'], ['تدبر', 'تدبر']], goal, g => goal = g))),
  h('div', { class: 'stack' }, h('div', { class: 'panel pad' }, h('h2', { style: 'margin-bottom:12px' }, 'المدة'), days, h('div', { style: 'text-align:center;margin-top:18px' }, h('small', { style: 'display:block' }, 'وردك اليومي بالصفحات'), pages)),
    h('button', { class: 'btn solid wide', onclick: () => save({ name: name.value.trim() || 'ختمتي', goal, days: days.get(), read: 0 }) }, 'ابدأ الختمة')));
}

// ---------- التنبيهات ----------
function switchLine(label, on, flip) {
  const b = h('button', { class: 'switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), 'aria-label': label });
  b.onclick = async () => { if (!(await flip(!on))) return; on = !on; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); };
  return h('div', { class: 'line' }, label, b);
}
function khatmaReminder() {
  const s = alerts.state;
  return [switchLine('تذكير يومي بالورد', s.khatma, v => alerts.set({ khatma: v })),
    h('label', { class: 'line' }, 'وقت التذكير', h('input', { class: 'input time', type: 'time', value: s.khatmaTime, onchange: e => e.target.value && alerts.set({ khatmaTime: e.target.value }) }))];
}
// اختيار صوت الأذان مع سماعه قبل الاختيار
const sample = new Audio();
function adhanPicker() {
  const box = h('div', { class: 'panel pad' }), stop = () => { sample.pause(); sample.removeAttribute('src'); };
  let playing = null;
  const draw = () => box.replaceChildren(h('h2', {}, 'صوت التنبيه'), ...ADHANS.map(([id, name]) => {
    const on = alerts.state.sound === id;
    return h('div', { class: 'line' }, h('button', { class: 'row grow pick', 'aria-pressed': String(on), onclick: async () => { await alerts.set({ sound: id }); draw(); } },
      h('span', { class: 'radio' + (on ? ' on' : ''), html: on ? ui('check', 16) : '' }), h('span', {}, name)),
    id !== 'chime' && round(playing === id ? 'pause' : 'play', `سماع ${name}`, () => { if (playing === id) { stop(); playing = null; } else { stopAudio(); playing = id; sample.src = adhanFile(id); sample.play().catch(() => { playing = null; draw(); }); } draw(); }));
  }));
  sample.onended = () => { playing = null; draw(); };
  cleanup.push(stop); draw(); return box;
}
function alertsPage() {
  const s = alerts.state, t = timesFor(new Date());
  return h('div', { class: 'split' },
    h('div', { class: 'panel pad' }, h('h2', {}, 'تنبيه عند دخول الوقت'), PRAYERS.map(p => switchLine(`${NAMES[p]} ${clock(t[p])}`, s[p], v => alerts.set({ [p]: v }))),
      h('button', { class: 'btn solid wide', style: 'margin-top:12px', onclick: async () => { if (await alerts.set(Object.fromEntries(PRAYERS.map(p => [p, true])))) { render(); toast('تم تفعيل تنبيهات الصلوات الخمس'); } } }, 'تفعيل الصلوات الخمس')),
    h('div', { class: 'stack' }, h('div', { class: 'panel pad' }, h('h2', { style: 'margin-bottom:12px' }, 'عدّاد الأذان في شريط الإشعارات'),
      segment([['off', 'بدون'], ['fixed', 'ثابت'], ['soft', 'يمكن مسحه']], s.countdown, async v => { if (!(await alerts.set({ countdown: v }))) render(); }),
      h('p', { class: 'muted', style: 'margin-top:10px' }, 'إشعار صامت يعدّ الوقت الباقي على الصلاة القادمة ويتغير وحده بعد كل أذان. الثابت يبقى دائمًا، والآخر إن مسحته يعود مع الصلاة التالية.')), adhanPicker(), iqamaPanel(), quietPanel(), h('div', { class: 'field' }, h('span', {}, 'تنبيه «اقتربت الصلاة» قبل الأذان'), segment([[0, 'بدون'], [5, '٥ دقائق'], [10, '١٠ دقائق'], [15, '١٥ دقيقة']], s.before, v => alerts.set({ before: v }))),
      h('div', { class: 'panel pad' }, h('h2', {}, 'الختمة'), store.get('khatma', null) ? khatmaReminder() : h('a', { class: 'line', href: '#khatma' }, 'ابدأ ختمة أولًا لتذكيرك بوردها', art(ui('next', 20)))),
      h('div', { class: 'panel pad' }, h('h2', {}, 'أذكار الصباح والمساء'), [['adhkarAm', 'تذكير بأذكار الصباح'], ['adhkarPm', 'تذكير بأذكار المساء']].map(([k, name]) => [switchLine(name, s[k], v => alerts.set({ [k]: v })), h('label', { class: 'line' }, 'الوقت', h('input', { class: 'input time', type: 'time', value: s[k + 'Time'], 'aria-label': `وقت ${name}`, onchange: e => e.target.value && alerts.set({ [k + 'Time']: e.target.value }) }))])),
      h('div', { class: 'panel pad' }, h('h2', {}, 'تذكيرات أخرى'), switchLine('الجمعة: الكهف والصلاة على النبي ﷺ', s.friday, v => alerts.set({ friday: v })), switchLine('حديث اليوم، ١٠ صباحًا', s.hadith, v => alerts.set({ hadith: v })), h('a', { class: 'line', href: '#nawafil' }, 'تنبيهات القيام والضحى والوتر', art(ui('next', 20))), h('a', { class: 'line', href: '#ramadan' }, 'تنبيه السحور في رمضان', art(ui('next', 20)))),
      h('button', { class: 'btn wide', onclick: () => alerts.test() }, 'جرّب التنبيه الآن'),
      h('p', { class: 'muted' }, `المواقيت ${placeText()}. افتح التطبيق مرة كل أسبوعين على الأقل لتتجدد التنبيهات. لو تأخر التنبيه، اجعل بطارية التطبيق «غير مقيّدة» من إعدادات الهاتف.`)));
}

// ---------- القبلة ----------
function qibla() {
  const r = d => d * Math.PI / 180, { lat, lng } = coords(), dl = r(39.8262 - lng);
  const deg = (Math.atan2(Math.sin(dl), Math.cos(r(lat)) * Math.tan(r(21.4225)) - Math.sin(r(lat)) * Math.cos(dl)) * 180 / Math.PI + 360) % 360;
  const ticks = Array.from({ length: 72 }, (_, i) => `<path transform="rotate(${i * 5} 170 170)" d="M170 22v${i % 18 ? (i % 6 ? 7 : 12) : 18}" stroke="var(--${i % 18 ? 'muted' : 'ink'})" stroke-width="${i % 6 ? 1.5 : 3}"/>`).join('');
  const letters = [['ش', 0], ['ق', 90], ['ج', 180], ['غ', 270]].map(([t, a]) => `<text x="${170 + 112 * Math.sin(r(a))}" y="${178 - 112 * Math.cos(r(a))}" text-anchor="middle" font-size="22" font-weight="600" fill="var(--${a ? 'muted' : 'ink'})">${t}</text>`).join('');
  const dial = art(svg('0 0 340 340', `<circle cx="170" cy="170" r="164" fill="var(--surface)" stroke="var(--line)" stroke-width="4"/>${ticks}${letters}<g transform="rotate(${deg} 170 170)"><path d="M170 78l16 92h-32z" fill="var(--main)"/><path d="M170 78v92h-16z" fill="var(--deep)"/><g transform="translate(138 20) scale(1)">${ARCH.qibla[1].replace(/M17 36/, 'M17 36')}</g></g><circle cx="170" cy="170" r="13" fill="var(--gold)"/>`));
  const note = h('p', { class: 'muted' }, 'ضع الهاتف مستويًا ووجّه أعلاه نحو الشمال، ثم اتبع السهم.');
  // البوصلة تشير للشمال المغناطيسي، والقبلة محسوبة من الشمال الحقيقي. الفرق يختلف من بلد لبلد
  let drift = 0; native('MozakkerWidget')?.declination?.({ lat, lng }).then(x => drift = Number(x.value) || 0).catch(() => {});
  const turn = e => {
    const north = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha + drift : null);
    if (north == null) return;
    const head = (north + (screen.orientation?.angle || 0) + 360) % 360, off = Math.abs(((deg - head + 540) % 360) - 180);
    dial.style.transform = `rotate(${-head}deg)`;
    note.textContent = off < 5 ? 'أنت الآن باتجاه القبلة' : 'لف الهاتف حتى يشير السهم إلى الأعلى. أبعده عن المعادن.';
  };
  const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  addEventListener(type, turn); cleanup.push(() => removeEventListener(type, turn));
  return h('div', { class: 'narrow stack', style: 'text-align:center' }, h('div', { class: 'dial' }, dial), h('div', {}, h('h2', {}, `القبلة على ${ar(Math.round(deg))}° من الشمال`), note),
    h('button', { class: 'btn', onclick: locate }, place?.gps ? 'تحديث موقعي' : `استخدم موقعي بدل ${placeName()}`));
}

// ---------- الإعدادات ----------
function settingsPage() {
  const version = h('small', { style: 'display:block' }); Promise.all([native('App')?.getInfo(), native('MozakkerUpdate')?.info()]).then(([x, y]) => { if (x) version.textContent = `نسختك ${y?.version || `${x.version}.${x.build}`}`; }).catch(() => {});
  const toggle = (label, key) => { const b = h('button', { class: 'switch' + (settings[key] ? ' on' : ''), role: 'switch', 'aria-checked': String(settings[key]), 'aria-label': label, onclick: () => { change({ [key]: !settings[key] }, false); b.classList.toggle('on', settings[key]); b.setAttribute('aria-checked', String(settings[key])); } }); return h('div', { class: 'line' }, label, b); };
  const sample = h('div', { class: 'basmala' }, 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');
  const swatches = h('div', { class: 'swatches' }), draw = () => swatches.replaceChildren(...COLORS.map(([name, c]) => h('button', { style: 'background:' + c, 'aria-label': name, title: name, 'aria-pressed': String(c === settings.color), onclick: () => { change({ color: c }, false); draw(); alerts.refresh(); }, html: c === settings.color ? ui('check') : '' })));
  draw();
  const language = h('label', { class: 'panel pad row', lang: 'ar' }, art(ui('globe', 26)), h('b', {}, ARABIC ? 'اللغة' : 'Language'), h('select', { class: 'input grow', 'aria-label': 'Language', onchange: e => { store.set('lang', e.target.value); location.hash = 'home'; location.reload(); } }, Object.entries(LANGS).map(([id, [name]]) => h('option', { value: id, selected: id === LANG ? '' : null }, name))));
  return h('div', { class: 'split' }, h('div', { class: 'stack' }, language, h('div', { class: 'panel pad' }, h('h2', { style: 'margin-bottom:12px' }, 'لون التطبيق'), swatches, toggle('الوضع الليلي', 'dark'), toggle('خط كبير وأزرار أوضح', 'big')),
    h('div', { class: 'panel', style: 'padding:4px 18px' }, window.Capacitor?.Plugins?.MozakkerWidget && h('button', { class: 'line pin', onclick: async () => { await alerts.refresh(); const r = await window.Capacitor.Plugins.MozakkerWidget.pin({}); if (!r.asked) toast('اضغط مطولًا على شاشة الهاتف، ثم اختر الأدوات (Widgets) ومنها مذكر'); } }, 'إضافة المواقيت لشاشة الهاتف', art(ui('plus', 20))),
      window.Capacitor?.Plugins?.MozakkerWidget && h('button', { class: 'line pin', onclick: async () => { await alerts.refresh(); const r = await window.Capacitor.Plugins.MozakkerWidget.pin({ size: 'wisdom' }); if (!r.asked) toast('اضغط مطولًا على شاشة الهاتف، ثم اختر الأدوات (Widgets) ومنها مذكر'); } }, 'إضافة آية أو ذكر اليوم لشاشة الهاتف', art(ui('plus', 20))), h('a', { class: 'line', href: '#alerts' }, 'تنبيهات الصلاة والختمة', art(ui('next', 20))), h('a', { class: 'line', href: '#cities' }, 'المدينة وطريقة الحساب', h('span', { class: 'row muted' }, placeName(), art(ui('next', 20)))), h('a', { class: 'line', href: '#arrange' }, 'ترتيب الصفحة الرئيسية', art(ui('next', 20))), toggle('إبقاء الشاشة مضيئة', 'awake'), hijriLine())),
  h('div', { class: 'panel pad' }, h('h2', {}, 'المصحف'), sample, h('div', { class: 'line' }, 'حجم الخط', stepper(Math.round(settings.size), SIZE[0], maxSize, ar, v => change({ size: v }, false))),
    toggle('تلوين أحكام التجويد', 'tajweed'), toggle('إخفاء الآيات للتسميع', 'hide'), h('a', { class: 'line', href: '#reciters' }, 'القارئ والتحميل', h('span', { class: 'row muted' }, reciter().name, art(ui('next', 20)))),
    h('button', { class: 'line pin', onclick: () => update.manual() }, h('span', {}, 'تحقق من وجود تحديث', version), art(ui('download', 20))),
    h('a', { class: 'line', href: '#backup' }, 'نسخة احتياطية', art(ui('next', 20))), h('button', { class: 'line pin', onclick: shareApp }, 'شارك التطبيق', art(ui('next', 20))),
    h('a', { class: 'line', href: '#about' }, 'الخصوصية والمصادر', art(ui('next', 20)))));
}

function about() {
  return lazy(async () => { const doc = new DOMParser().parseFromString(await (await fetch(ARABIC ? 'privacy.html' : 'privacy-en.html')).text(), 'text/html'); return h('div', { class: 'narrow panel pad prose', lang: ARABIC ? 'ar' : 'en', dir: ARABIC ? 'rtl' : 'ltr', html: doc.querySelector('main').innerHTML }); });
}

// ---------- التنقل ----------
const PAGES = { home: ['مذكر', home], quran: ['المصحف', quran], surah: ['المصحف', surah, 'quran'], reciters: ['القراء', reciters, 'quran'], reciter: ['القراء', reciterPage, 'quran'], tahfeez: ['التحفيظ', tahfeez, 'quran'],
  adhkar: ['الأذكار', adhkar], dhikr: ['الأذكار', dhikr, 'adhkar'], tasbih: ['السبحة', tasbih], khatma: ['الختمة', khatma, 'home'], alerts: ['التنبيهات', alertsPage, 'home'], zakat: ['حاسبة الزكاة', zakatPage, 'home'], qibla: ['القبلة', qibla, 'home'], settings: ['الإعدادات', settingsPage], about: ['الخصوصية والمصادر', about, 'settings'],
  ramadan: ['رمضان', ramadanPage, 'home'], prayers: ['صلواتي', prayersPage, 'home'], search: ['البحث في القرآن', searchPage, 'quran'], hadiths: ['الأربعون النووية', hadiths, 'home'], hadith: ['الأربعون النووية', hadith, 'home'],
  names: ['أسماء الله الحسنى', namesPage, 'home'], sadaqa: ['صدقة جارية', sadaqa, 'home'], backup: ['نسخة احتياطية', backupPage, 'settings'], more: ['كل الأقسام', morePage, 'home'],
  teach: ['تعليم الصلاة', teachPage, 'home'], wudu: ['تعليم الوضوء', wuduPage, 'home'], special: ['صلوات خاصة', specialPage, 'home'], fasts: ['صيام السنن', fastsPage, 'home'], qada: ['القضاء', qadaPage, 'home'],
  hisn: ['كل الأذكار والأدعية', hisnPage, 'adhkar'], bab: ['الأذكار', babPage, 'adhkar'], quranduas: ['أدعية القرآن', quranDuas, 'adhkar'], jawami: ['جوامع الدعاء', jawamiPage, 'adhkar'], ruqyah: ['الرقية الشرعية', ruqyahPage, 'adhkar'],
  kids: ['ركن الأطفال', kidsPage, 'home'], stats: ['إحصائياتي', statsPage, 'home'], occasions: ['المناسبات', occasionsPage, 'home'], goals: ['أهداف اليوم', goalsPage, 'home'], sujud: ['السجود', sujudPage, 'home'], group: ['الختمة الجماعية', groupPage, 'home'],
  cities: ['المدينة والمواقيت', citiesPage, 'home'], land: ['المدن', landPage, 'home'], city: ['المواقيت', cityPage, 'home'], favs: ['المفضلة', favsPage, 'adhkar'], daydua: ['دعاء اليوم', dayDua, 'adhkar'], arrange: ['ترتيب الرئيسية', arrangePage, 'settings'],
  seerah: ['رحلة النبي ﷺ', seerahPage, 'home'], tajweed: ['أحكام التجويد', tajweedPage, 'quran'], hifz: ['خطة الحفظ', hifzPage, 'quran'], record: ['سجّل تلاوتك', recordPage, 'quran'],
  asbab: ['أسباب النزول', asbabPage, 'quran'], sahaba: ['قصص الصحابة', sahabaPage, 'home'], anbiya: ['قصص الأنبياء', anbiyaPage, 'home'], nabi: ['قصص الأنبياء', nabiPage, 'home'], umrah: ['العمرة بالحركة', umrahPage, 'home'], khalwa: ['خلوة الليل', khalwaPage, 'quran'], waraq: ['مصحف الورق', waraqPage, 'quran'], ...(MIRATH_OPEN && { mirath: ['حاسبة المواريث', mirathPage, 'home'] }),
  nawafil: ['القيام والضحى والوتر', nawafilPage, 'home'], travel: ['صلاة المسافر', travelPage, 'home'],
  duas: ['أدعية', duasPage, 'home'], quiz: ['سؤال اليوم', quizPage, 'home'], hajj: ['الحج والعمرة', hajjPage, 'home'] };
const TABS = [['home', 'الرئيسية', 'home'], ['quran', 'المصحف', 'book'], ['adhkar', 'الأذكار', 'moon'], ['tasbih', 'السبحة', 'beads'], ['settings', 'الإعدادات', 'sliders']];
$('nav').append(h('div', { class: 'brand' }, 'مُذكِّر'), ...TABS.map(([id, name, icon]) => h('a', { href: '#' + id }, h('i', { html: ui(icon) }), name)));
function render() {
  let [page, arg, extra] = (location.hash.slice(1) || 'home').split('/');
  if (!PAGES[page]) page = 'home';
  const [title, view, tab = page] = PAGES[page];
  let n = Number(arg) || 0;
  if (page === 'surah') n = Math.min(114, Math.max(1, n)); if (page === 'dhikr') n = Math.min(ADHKAR.length - 1, Math.max(0, n));
  cleanup.forEach(f => f()); cleanup = [];
  if ($('#ayah').open) $('#ayah').close();
  document.body.classList.toggle('home', page === 'home'); document.body.dataset.page = page;
  const main = TABS.some(t => t[0] === page);
  $('#bar').hidden = page === 'home';
  $('#bar').replaceChildren(...[!main && round('back', 'رجوع', () => history.length > 1 ? history.back() : (location.hash = tab)), h('h1', {}, title)].filter(Boolean));
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + tab; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('#view').replaceChildren(...[view(n, arg, Number(extra))].flat().filter(Boolean));
}
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
applySettings();
render();
alerts.refresh();
update.start(); setTimeout(() => update.alive(), 1200); followPlace();
if (!ARABIC) setTimeout(() => navigator.onLine && quranMeaning(1).catch(() => {}), 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { alerts.refresh(); update.start(); followPlace(); } else autosave.run(); });
autosave.run();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
// زر الرجوع في أندرويد: يرجع صفحة، ويخرج من الرئيسية
window.Capacitor?.Plugins?.App?.addListener('backButton', ({ canGoBack }) => {
  if ($('#ayah').open) return $('#ayah').close();
  if ($('#update').open) return $('#update').close();
  const home = !location.hash || location.hash === '#home';
  if (home || !canGoBack) window.Capacitor.Plugins.App.exitApp(); else history.back();
});
