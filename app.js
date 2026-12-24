const $ = s => document.querySelector(s);
const ar = n => n.toLocaleString('ar-EG', { useGrouping: false });
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('mz_' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mz_' + k, JSON.stringify(v)); } catch {} }
};
// h('div', {class:'x', onclick}, child, 'text')
function h(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n[k] = v; else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return n;
}
const ICONS = {
  book: 'M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1zM12 6v14',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  sun: 'M12 8a4 4 0 1 0 .1 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  bed: 'M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5',
  mosque: 'M4 21V11l8-7 8 7v10M9 21v-6a3 3 0 0 1 6 0v6',
  gem: 'M6 4h12l4 6-10 11L2 10zM2 10h20',
  star: 'M12 3l2.5 6 6.5.5-5 4 1.5 6.5-5.5-3.5L6.500 20 8 13.500l-5-4 6.500-.5z',
  beads: 'M12 3a7 7 0 1 0 .1 0M12 17v5M10 22h4',
  head: 'M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z',
  bulb: 'M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0l-1 2H9z',
  compass: 'M12 2a10 10 0 1 0 .1 0M15.5 8.500l-2 5-5 2 2-5z',
  grid: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z'
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.innerHTML = `<path d="${ICONS[name]}"/>`;
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 28, height: 28, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'aria-hidden': true })) s.setAttribute(k, v);
  return s;
}
const tile = (name, ic, href) => h('a', { class: 'tile', href }, h('i', {}, icon(ic)), name);
const toggle = (label, on, fn) => h('div', { class: 'row' }, h('span', {}, label),
  h('button', { class: 'switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), 'aria-label': label, onclick: fn }));

// الإعدادات
const COLORS = [['أزرق', '#0877A8'], ['أخضر', '#2F6B4F'], ['تركواز', '#0B7A75'], ['كحلي', '#1D3053'], ['بنفسجي', '#5B3A91'], ['وردي', '#A8356B'],
  ['أحمر', '#8E2B2B'], ['برتقالي', '#A8500F'], ['ذهبي', '#80601A'], ['بني', '#7A5438'], ['زيتي', '#55661F'], ['رمادي', '#47545C']];
const settings = { dark: false, color: '#0877A8', hide: false, awake: false, size: 26, ...store.get('settings', {}) };
function applySettings() {
  const root = document.documentElement;
  root.classList.toggle('dark', settings.dark);
  // لون التطبيق وحجم خط المصحف
  root.style.setProperty('--main', settings.color);
  root.style.setProperty('--quran', settings.size + 'px');
  $('meta[name=theme-color]').content = settings.color;
  keepAwake();
}
function change(patch) { Object.assign(settings, patch); store.set('settings', settings); applySettings(); render(); }
let lock = null;
async function keepAwake() {
  try {
    if (settings.awake && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; }
    else if (!settings.awake && lock) { await lock.release(); lock = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });

// المواقيت
const NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
let place = store.get('place', null);
const coords = () => place || { lat: 30.0444, lng: 31.2357 };
const timesFor = d => prayerTimes(d, coords().lat, coords().lng, -d.getTimezoneOffset() / 60);
function clock(x) {
  const m = ((Math.round(x * 60) % 1440) + 1440) % 1440;
  return `${ar(Math.floor(m / 60) % 12 || 12)}:${ar(Math.floor(m % 60 / 10))}${ar(m % 10)}`;
}
function locate() {
  navigator.geolocation?.getCurrentPosition(
    p => { place = { lat: p.coords.latitude, lng: p.coords.longitude }; store.set('place', place); render(); },
    () => alert('لم نتمكن من تحديد موقعك'));
}
let tick = null;
function home() {
  const name = h('span'), left = h('strong', { dir: 'ltr' }), grid = h('div', { class: 'times' });
  const update = () => {
    const now = new Date(), t = timesFor(now);
    const at = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    let next = Object.keys(NAMES).find(k => k !== 'sunrise' && t[k] > at);
    let diff = next ? t[next] - at : 24 - at + timesFor(new Date(now.getTime() + 86400000)).fajr;
    next = next || 'fajr';
    const s = Math.max(0, Math.round(diff * 3600)), pad = n => String(n).padStart(2, '0');
    name.textContent = 'متبقي على ' + NAMES[next];
    left.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    grid.replaceChildren(...Object.keys(NAMES).map(k => h('span', { class: k === next ? 'on' : '' }, NAMES[k], h('br'), h('b', {}, clock(t[k])))));
  };
  update(); tick = setInterval(update, 1000);
  const t = timesFor(new Date()), night = 24 - t.maghrib + t.fajr;
  const art = document.createElement('div');
  art.innerHTML = '<svg viewBox="0 0 390 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true" fill="currentColor"><path d="M0 100V88h50V34l9-22 9 22v54h80V70q0-30 48-52 48 22 48 52v18h78V34l9-22 9 22v54h50v12z"/></svg>';
  let hijri = '';
  try { hijri = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch {}
  return [
    h('div', { class: 'hero' }, name, left, h('span', { class: 'muted' }, place ? 'حسب موقعك' : 'القاهرة، مصر'), art.firstChild),
    h('div', { class: 'card center' }, h('div', {}, `${hijri} · ${new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })}`), grid,
      h('div', { class: 'muted' }, `منتصف الليل ${clock(t.maghrib + night / 2)} · الثلث الأخير ${clock(t.maghrib + night * 2 / 3)}`)),
    h('div', { class: 'card grid' }, tile('المصحف', 'book', '#quran'), tile('الأذكار', 'moon', '#adhkar'), tile('السبحة', 'beads', '#tasbih'), tile('الختمة', 'book', '#khatma'),
      tile('القراء', 'head', '#reciters'), tile('التحفيظ', 'bulb', '#tahfeez'), tile('القبلة', 'compass', '#qibla'), tile('المزيد', 'grid', '#menu'))
  ];
}

// القرآن والصوت (من api.alquran.cloud)
const API = 'https://api.alquran.cloud/v1/';
const cache = {};
async function get(path) {
  if (cache[path]) return cache[path];
  const r = await fetch(API + path);
  if (!r.ok) throw new Error(r.status);
  return cache[path] = (await r.json()).data;
}
// يعرض "جاري التحميل" ثم المحتوى، أو زر إعادة المحاولة
function lazy(load) {
  const box = h('div', {}, h('p', { class: 'center' }, 'جاري التحميل…'));
  const run = () => load().then(x => box.replaceChildren(...[x].flat()))
    .catch(() => box.replaceChildren(h('p', { class: 'center' }, 'تعذر التحميل، تأكد من الإنترنت.'), h('button', { onclick: run }, 'إعادة المحاولة')));
  run(); return box;
}
const reciter = () => store.get('reciter', { id: 'ar.alafasy', name: 'مشاري العفاسي' });
const audio = new Audio();
let session = 0;
function stopAudio() { session++; audio.pause(); $('#player').hidden = true; document.querySelectorAll('.playing').forEach(x => x.classList.remove('playing')); }
$('#stop').onclick = stopAudio;
// يشغل الآيات بالترتيب مع تكرار الآية وتكرار المقطع
async function play(surah, from, to, eachAyah = 1, range = 1) {
  stopAudio(); const mine = session, r = reciter();
  $('#player').hidden = false; $('#now').textContent = `${r.name} · جاري التحميل…`;
  try {
    const data = await get(`surah/${surah}/${r.id}`);
    const list = data.ayahs.slice(from - 1, to);
    for (let i = 0; i < range; i++) for (const a of list) for (let j = 0; j < eachAyah; j++) {
      if (mine !== session) return;
      $('#now').textContent = `${r.name} · ${data.name} · آية ${ar(a.numberInSurah)}`;
      document.querySelectorAll('.playing').forEach(x => x.classList.remove('playing'));
      document.querySelector(`[data-ayah="${surah}:${a.numberInSurah}"]`)?.classList.add('playing');
      audio.src = a.audio;
      await audio.play();
      await new Promise((ok, fail) => { audio.onended = ok; audio.onerror = fail; });
    }
    if (mine === session) stopAudio();
  } catch { if (mine === session) $('#now').textContent = 'تعذر تشغيل الصوت'; }
}
function quran() {
  const search = h('input', { placeholder: 'ابحث عن سورة', 'aria-label': 'بحث' });
  const last = store.get('last', null);
  return [search, last && h('a', { class: 'card row', href: '#surah/' + last.n }, h('b', {}, 'آخر قراءة'), h('span', {}, last.name)),
    lazy(async () => {
      const list = await get('surah');
      const box = h('div', { class: 'card' });
      // تجاهل التشكيل في البحث
      const plain = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا');
      const draw = () => box.replaceChildren(...list.filter(s => plain(s.name).includes(plain(search.value)))
        .map(s => h('a', { class: 'item', href: '#surah/' + s.number }, `${ar(s.number)}.`, h('span', {}, s.name), h('small', {}, `${ar(s.numberOfAyahs)} آية`))));
      search.oninput = draw; draw(); return box;
    })];
}
function surah(n) {
  return lazy(async () => {
    const d = await get(`surah/${n}/quran-uthmani`);
    store.set('last', { n, name: d.name });
    const text = h('div', { class: 'ayahs' + (settings.hide ? ' blur' : '') },
      d.ayahs.map(a => [h('span', { 'data-ayah': `${n}:${a.numberInSurah}`, onclick: e => e.currentTarget.classList.toggle('show') }, `${a.text} ﴿${ar(a.numberInSurah)}﴾`), ' ']));
    return [h('div', { class: 'row fill card' },
      h('button', { class: 'primary', onclick: () => play(n, 1, d.ayahs.length) }, 'استماع'),
      h('a', { href: '#reciters' }, h('button', { style: 'width:100%' }, 'القراء')),
      h('button', { class: settings.hide ? 'on' : '', onclick: () => change({ hide: !settings.hide }) }, 'إخفاء الآيات')),
    h('div', { class: 'frame' }, h('div', { class: 'page' }, h('div', { class: 'surah-title' }, d.name), text)),
    h('div', { class: 'row fill' },
      n > 1 && h('a', { href: '#surah/' + (n - 1) }, h('button', { style: 'width:100%' }, 'السابقة')),
      n < 114 && h('a', { href: '#surah/' + (n + 1) }, h('button', { style: 'width:100%' }, 'التالية')))];
  });
}
function reciters() {
  return lazy(async () => {
    const list = (await get('edition?format=audio&language=ar&type=versebyverse'));
    return h('div', { class: 'card' }, list.map(e => {
      const on = e.identifier === reciter().id;
      return h('button', { class: 'item' + (on ? ' on' : ''), onclick: () => { store.set('reciter', { id: e.identifier, name: e.name }); render(); play(1, 1, 7); } },
        h('span', {}, e.name), on ? '✓' : '▶');
    }));
  });
}
function tahfeez() {
  return lazy(async () => {
    const list = await get('surah');
    const pick = h('select', { 'aria-label': 'السورة' }, list.map(s => h('option', { value: s.number }, s.name)));
    const num = label => h('input', { type: 'number', min: 1, value: 1, 'aria-label': label });
    const from = num('من آية'), to = num('إلى آية'), each = num('تكرار الآية'), all = num('تكرار المقطع');
    const max = () => list[pick.value - 1].numberOfAyahs;
    pick.onchange = () => { from.value = 1; to.value = max(); }; to.value = 7; all.value = 3;
    const clamp = (el, hi) => Math.min(hi, Math.max(1, Math.floor(el.value) || 1));
    const field = (label, el) => h('label', { style: 'flex:1' }, label, el);
    return h('div', { class: 'card' }, h('a', { href: '#reciters' }, h('h3', {}, `القارئ: ${reciter().name} (تغيير)`)), field('السورة', pick),
      h('div', { class: 'row fill' }, field('من آية', from), field('إلى آية', to)),
      h('div', { class: 'row fill' }, field('تكرار الآية', each), field('تكرار المقطع', all)),
      h('p', {}, h('button', { class: 'primary', style: 'width:100%', onclick: () => {
        const a = clamp(from, max()), b = Math.max(a, clamp(to, max()));
        play(Number(pick.value), a, b, clamp(each, 50), clamp(all, 50));
      } }, 'ابدأ جلسة التحفيظ')));
  });
}

// الأذكار
const done = {};
function adhkar() {
  return h('div', { class: 'grid three' }, ADHKAR.map((c, i) => h('a', { class: 'tile card', href: '#dhikr/' + i }, h('i', {}, icon(c.icon)), c.name, h('small', { class: 'muted' }, `${ar(c.items.length)} ذكر`))));
}
function dhikr(i) {
  return [h('div', { class: 'card' }, ADHKAR[i].items.map(([text, note, times], j) => {
    const id = i + '-' + j, left = h('em'), btn = h('button', { class: 'item dhikr' }, h('span', {}, h('b', {}, text), h('small', {}, note)), left);
    const draw = () => { const r = times - (done[id] || 0); left.textContent = r > 0 ? ar(r) : '✓'; btn.classList.toggle('done', r <= 0); };
    btn.onclick = () => { done[id] = Math.min(times, (done[id] || 0) + 1); navigator.vibrate?.(done[id] === times ? 80 : 20); draw(); };
    draw(); return btn;
  })), h('button', { onclick: () => { Object.keys(done).filter(k => k.startsWith(i + '-')).forEach(k => delete done[k]); render(); } }, 'إعادة العد')];
}

// السبحة
const PHRASES = ['أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', 'سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'لَا إِلَهَ إِلَّا اللَّهُ', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ'];
let beadsMode = false;
function tasbih() {
  let n = store.get('tasbih', 0);
  const num = h('span'), ring = h('button', { class: 'counter', 'aria-label': 'تسبيحة' }, num);
  const beads = document.createElement('div');
  beads.innerHTML = '<svg viewBox="0 0 390 230" aria-hidden="true" width="100%"><path d="M-10 60Q190 80 400 190" fill="none" stroke="currentColor" stroke-width="3"/>' + '<circle r="22"/>'.repeat(7) + '</svg>';
  const total = h('h1', { class: 'center' }), string = h('button', { class: 'beads', 'aria-label': 'تسبيحة' }, beads.firstChild, total);
  const draw = () => {
    num.textContent = total.textContent = ar(n);
    ring.style.background = `conic-gradient(var(--main) ${(n % 100) * 3.6}deg, var(--line) 0deg)`;
    string.querySelectorAll('circle').forEach((c, i) => {
      const x = [30, 76, 122, 168, 280, 326, 372][i] + (n % 2 ? 6 : 0), t = (x + 10) / 410;
      c.setAttribute('cx', x); c.setAttribute('cy', (1 - t) ** 2 * 60 + 2 * t * (1 - t) * 80 + t * t * 190);
    });
    store.set('tasbih', n);
  };
  ring.onclick = string.onclick = () => { n++; navigator.vibrate?.(20); draw(); };
  draw();
  const select = h('select', { 'aria-label': 'الذكر', onchange: e => store.set('phrase', e.target.value) }, PHRASES.map(p => h('option', {}, p)));
  select.value = store.get('phrase', PHRASES[0]);
  return [h('div', { class: 'row fill' }, ['العداد', 'السبحة'].map((t, i) => h('button', { class: beadsMode === !!i ? 'on' : '', onclick: () => { beadsMode = !!i; render(); } }, t))),
    h('p', {}, select), beadsMode ? string : ring,
    h('div', { class: 'center' }, h('button', { onclick: () => { n = 0; draw(); } }, 'إعادة'))];
}

// الختمة
function khatma() {
  const k = store.get('khatma', null);
  const save = v => { store.set('khatma', v); render(); };
  if (k) {
    const per = Math.ceil(604 / k.days), read = Math.min(604, k.read);
    return h('div', { class: 'card center' }, h('h3', {}, `${k.name} · ${k.goal}`), h('p', {}, `قرأت ${ar(read)} من ${ar(604)} صفحة`),
      h('progress', { max: 604, value: read, style: 'width:100%;accent-color:var(--main)' }),
      h('p', {}, read < 604 ? `وردك القادم: من صفحة ${ar(read + 1)} إلى ${ar(Math.min(604, read + per))}` : 'تمت الختمة، تقبل الله منك'),
      h('div', { class: 'row fill' }, read < 604 && h('button', { class: 'primary', onclick: () => save({ ...k, read: read + per }) }, 'أتممت الورد'),
        h('button', { onclick: () => confirm('حذف هذه الختمة؟') && save(null) }, 'ختمة جديدة')));
  }
  let days = 30, goal = 'قراءة';
  const name = h('input', { placeholder: 'اكتب اسم الختمة', 'aria-label': 'اسم الختمة' }), daysText = h('b'), pages = h('h1', { class: 'center' });
  const draw = d => { days = Math.min(604, Math.max(1, days + d)); daysText.textContent = `${ar(days)} يوم`; pages.textContent = `${ar(Math.ceil(604 / days))} صفحة يوميًا`; };
  draw(0);
  const goals = h('div', { class: 'row fill' }, ['قراءة', 'حفظ', 'مراجعة', 'تدبر'].map(g => h('button', { class: g === goal ? 'on' : '', onclick: e => { goal = g; [...goals.children].forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, g)));
  return h('div', { class: 'card' }, h('h3', {}, 'اسم الختمة'), name, h('h3', {}, 'المقصد'), goals, h('h3', {}, 'المدة'),
    h('div', { class: 'row' }, h('button', { class: 'primary', 'aria-label': 'زيادة', onclick: () => draw(1) }, '+'), daysText, h('button', { class: 'primary', 'aria-label': 'إنقاص', onclick: () => draw(-1) }, '−')),
    pages, h('button', { class: 'primary', style: 'width:100%', onclick: () => save({ name: name.value.trim() || 'ختمتي', goal, days, read: 0 }) }, 'ابدأ الختمة'));
}

// القبلة: الاتجاه من الشمال إلى الكعبة
function qibla() {
  const r = d => d * Math.PI / 180, { lat, lng } = coords(), dl = r(39.8262 - lng);
  const deg = (Math.atan2(Math.sin(dl), Math.cos(r(lat)) * Math.tan(r(21.4225)) - Math.sin(r(lat)) * Math.cos(dl)) * 180 / Math.PI + 360) % 360;
  return h('div', { class: 'card center' }, h('h1', {}, `${ar(Math.round(deg))}°`), h('p', {}, 'من الشمال الحقيقي مع عقارب الساعة'),
    h('div', { style: `font-size:120px;color:var(--main);transform:rotate(${deg}deg)`, 'aria-hidden': 'true' }, '↑'),
    h('p', { class: 'muted' }, 'وجّه أعلى الهاتف نحو الشمال باستخدام البوصلة، ثم اتبع السهم.'), h('button', { class: 'primary', onclick: locate }, 'استخدم موقعي'));
}

function menu() {
  return [h('div', { class: 'card grid' }, tile('المصحف', 'book', '#quran'), tile('القراء', 'head', '#reciters'), tile('التحفيظ', 'bulb', '#tahfeez'), tile('الختمة', 'book', '#khatma'),
    tile('الأذكار', 'moon', '#adhkar'), tile('السبحة', 'beads', '#tasbih'), tile('القبلة', 'compass', '#qibla'), tile('الرئيسية', 'mosque', '#home')),
  h('div', { class: 'card' }, h('h3', {}, 'لون التطبيق'),
    h('div', { class: 'row' }, COLORS.map(([name, c]) => h('button', { class: 'swatch' + (settings.color === c ? ' on' : ''), style: 'background:' + c, 'aria-label': name, title: name, onclick: () => change({ color: c }) }))),
    toggle('الوضع الليلي', settings.dark, () => change({ dark: !settings.dark })),
    toggle('إخفاء الآيات', settings.hide, () => change({ hide: !settings.hide })),
    toggle('عدم إطفاء الشاشة', settings.awake, () => change({ awake: !settings.awake })),
    h('div', { class: 'row' }, h('span', {}, 'حجم خط المصحف'), h('span', {},
      h('button', { 'aria-label': 'تكبير', onclick: () => change({ size: Math.min(44, settings.size + 2) }) }, '+'), ` ${ar(settings.size)} `,
      h('button', { 'aria-label': 'تصغير', onclick: () => change({ size: Math.max(20, settings.size - 2) }) }, '−'))),
    h('p', {}, h('button', { onclick: locate }, place ? 'تحديث موقعي' : 'استخدم موقعي للمواقيت')))];
}

// التنقل
const PAGES = { home: ['مذكر', home], quran: ['المصحف', quran], surah: ['المصحف', surah], reciters: ['القراء', reciters], tahfeez: ['التحفيظ', tahfeez],
  adhkar: ['الأذكار', adhkar], dhikr: ['الأذكار', dhikr], tasbih: ['السبحة', tasbih], khatma: ['الختمة', khatma], qibla: ['القبلة', qibla], menu: ['القائمة', menu] };
function render() {
  const [page, arg] = (location.hash.slice(1) || 'home').split('/');
  const [title, view] = PAGES[page] || PAGES.home;
  clearInterval(tick);
  $('#title').textContent = page === 'dhikr' && ADHKAR[arg] ? 'أذكار ' + ADHKAR[arg].name : title;
  $('#back').hidden = page === 'home';
  const tab = { surah: 'quran', dhikr: 'adhkar' }[page] || page;
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + tab));
  $('#view').replaceChildren(...[view(Number(arg) || (page === 'dhikr' ? 0 : 1))].flat().filter(Boolean));
}
$('#back').onclick = () => history.length > 1 ? history.back() : (location.hash = 'home');
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
applySettings();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
