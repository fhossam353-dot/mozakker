const $ = s => document.querySelector(s);
const ar = n => n.toLocaleString('ar-EG');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

// التبويبات
function show(tab) {
  document.querySelectorAll('main > section').forEach(s => s.hidden = s.id !== tab);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'quran') loadSurahs();
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => show(b.dataset.tab));

// الوضع الليلي
const setDark = on => { document.documentElement.classList.toggle('dark', on); store.set('dark', on); $('#theme').textContent = on ? 'الوضع النهاري' : 'الوضع الليلي'; };
$('#theme').onclick = () => setDark(!document.documentElement.classList.contains('dark'));
setDark(store.get('dark', matchMedia('(prefers-color-scheme: dark)').matches));

// مواقيت الصلاة
const names = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
let place = store.get('place', null);
const clock = h => {
  const d = new Date(); d.setHours(0, Math.round(h * 60), 0, 0);
  return d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
};
function renderTimes() {
  const now = new Date();
  const { lat, lng } = place || { lat: 30.0444, lng: 31.2357 };
  const at = day => prayerTimes(day, lat, lng, -day.getTimezoneOffset() / 60);
  const t = at(now);
  const hours = now.getHours() + now.getMinutes() / 60;
  let next = Object.keys(names).find(k => k !== 'sunrise' && t[k] > hours);
  let when = t[next], left = when - hours;
  if (!next) {
    next = 'fajr';
    when = at(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)).fajr;
    left = 24 - hours + when;
  }
  const mins = Math.round(left * 60);
  $('#nextName').textContent = `${names[next]} ${clock(when)}`;
  $('#nextLeft').textContent = `باقي ${ar(Math.floor(mins / 60))} ساعة و${ar(mins % 60)} دقيقة`;
  $('#times').replaceChildren(...Object.keys(names).map(k => {
    const li = el('li'); li.append(el('span', names[k]), el('span', clock(t[k]))); return li;
  }));
  $('#place').textContent = place ? 'المواقيت حسب موقعك' : 'المواقيت حسب القاهرة';
}
$('#locate').onclick = () => {
  if (!navigator.geolocation) return void ($('#place').textContent = 'الموقع غير متاح على هذا الجهاز');
  navigator.geolocation.getCurrentPosition(
    p => { place = { lat: p.coords.latitude, lng: p.coords.longitude }; store.set('place', place); renderTimes(); },
    () => { $('#place').textContent = 'لم نتمكن من تحديد موقعك'; });
};
renderTimes();
setInterval(renderTimes, 30000);

// المصحف (النص من api.alquran.cloud)
const api = 'https://api.alquran.cloud/v1/surah';
async function getData(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).data;
}
let loaded = false;
async function loadSurahs() {
  if (loaded) return;
  $('#surahs').textContent = 'جاري التحميل…';
  try {
    const list = await getData(api);
    $('#surahs').replaceChildren(...list.map(s => {
      const b = el('button', `${ar(s.number)}. ${s.name}`);
      b.onclick = () => openSurah(s);
      return b;
    }));
    loaded = true;
  } catch { $('#surahs').textContent = 'تعذر التحميل، تأكد من الإنترنت وحاول مرة أخرى.'; }
}
async function openSurah(s) {
  $('#surahs').hidden = true; $('#reader').hidden = false;
  $('#surahName').textContent = s.name;
  $('#ayahs').textContent = 'جاري التحميل…';
  window.scrollTo(0, 0);
  try {
    const data = await getData(`${api}/${s.number}/quran-uthmani`);
    if ($('#surahName').textContent !== s.name) return;
    $('#ayahs').textContent = data.ayahs.map(a => `${a.text} ﴿${ar(a.numberInSurah)}﴾`).join(' ');
  } catch { $('#ayahs').textContent = 'تعذر تحميل السورة.'; }
}
$('#back').onclick = () => { $('#reader').hidden = true; $('#surahs').hidden = false; };

// الأذكار
const common = [
  ['اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', 1],
  ['بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', 3],
  ['رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا', 3],
  ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 100]
];
const sets = {
  morning: [['أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', 1], ...common],
  evening: [['أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', 1], ['أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', 3], ...common]
};
function showAdhkar(key) {
  document.querySelectorAll('[data-set]').forEach(b => b.classList.toggle('active', b.dataset.set === key));
  $('#dhikr').replaceChildren(...sets[key].map(([text, times]) => {
    const card = el('div', undefined, 'card dhikr'), btn = el('button', `باقي ${ar(times)}`, 'primary');
    let left = times;
    btn.onclick = () => { if (left > 0) left--; btn.textContent = left ? `باقي ${ar(left)}` : 'تم'; };
    card.append(el('p', text), btn);
    return card;
  }));
}
document.querySelectorAll('[data-set]').forEach(b => b.onclick = () => showAdhkar(b.dataset.set));
showAdhkar(new Date().getHours() < 12 ? 'morning' : 'evening');

// السبحة
let count = store.get('tasbih', 0);
const drawCount = () => { $('#count').textContent = ar(count); store.set('tasbih', count); };
$('#count').onclick = () => { count++; drawCount(); };
$('#reset').onclick = () => { count = 0; drawCount(); };
drawCount();

show('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
