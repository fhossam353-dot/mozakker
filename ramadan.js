// التاريخ الهجري (تقويم أم القرى) مع تعديل يدوي بيوم أو يومين حسب الرؤية
const DAY = 864e5;
const noon = (d, add = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, 12);
function hijri(date) {
  const p = {};
  try { new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(noon(date, settings.hijri)).forEach(x => p[x.type] = parseInt(x.value)); } catch {}
  return { day: p.day, month: p.month, year: p.year };
}
function hijriText(date, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (DATES) { const x = hijri(date); return [x.day, DATES[2][x.month - 1], options.year && `${x.year} ${DATES[3]}`].filter(Boolean).join(' '); }
  try { return new Intl.DateTimeFormat(LOCALE + '-u-ca-islamic-umalqura', options).format(noon(date, settings.hijri)).replace('যুগ', 'হিজরি').replace('г. AH', 'г. х.').replace(LANG === 'hi' ? /\s*AH\s*/ : '', ' ').trim(); } catch { return ''; }
}
// أول رمضان الحالي أو القادم، وعدد أيامه
function ramadan(now = new Date()) {
  let d = noon(now), x = hijri(d);
  if (!x.month) return null;
  if (x.month === 9) d = noon(d, 1 - x.day);
  else for (let i = 0; i < 360 && x.month !== 9; i++) { d = noon(d, 1); x = hijri(d); }
  const length = hijri(noon(d, 29)).month === 9 ? 30 : 29;
  const today = Math.round((noon(now) - d) / DAY);
  return { start: d, length, today, year: hijri(d).year, inside: today >= 0 };
}
const daysText = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : `${ar(n)} ${n <= 10 ? 'أيام' : 'يومًا'}`;

function ramadanPage() {
  const r = ramadan(), s = alerts.state;
  if (!r) return h('p', {}, 'التاريخ الهجري غير متاح على هذا الجهاز');
  const label = h('span'), big = h('b', { class: 'due' }), sub = h('small'), k = store.get('khatma', null);
  every(() => {
    if (!r.inside) { label.textContent = 'باقي على رمضان'; big.textContent = daysText(-r.today); sub.textContent = `يبدأ ${dateText(r.start, { weekday: 'long', day: 'numeric', month: 'long' })} حسب الحساب، والعبرة بإعلان الرؤية`; return; }
    const d = new Date(), now = hoursNow(d), t = timesFor(d), fasting = now >= t.fajr && now < t.maghrib;
    const left = Math.max(0, Math.round((fasting ? t.maghrib - now : now < t.fajr ? t.fajr - now : 24 - now + timesFor(noon(d, 1)).fajr) * 3600));
    label.textContent = fasting ? 'باقي على الإفطار' : 'باقي على الفجر';
    big.textContent = `${ar(Math.floor(left / 3600))}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`;
    sub.textContent = `${ar(r.today + 1)} رمضان ${ar(r.year)}`;
  }, 1000);
  const rows = Array.from({ length: r.length }, (_, i) => {
    const d = noon(r.start, i), t = timesFor(d);
    return h('tr', { class: i === r.today ? 'on' : '' }, h('th', { scope: 'row' }, ar(i + 1), h('small', {}, dateText(d, { weekday: 'short', day: 'numeric', month: 'numeric' }))),
      [t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha].map(x => h('td', {}, clock(x))));
  });
  return h('div', { class: 'split' },
    h('div', { class: 'stack' }, h('div', { class: 'panel pad result' }, art(arch('ramadan')), label, big, sub),
      h('div', { class: 'panel pad' }, h('h2', { style: 'margin-bottom:12px' }, 'تنبيه السحور قبل الفجر'),
        segment([[0, 'بدون'], [30, '٣٠ د'], [45, '٤٥ د'], [60, 'ساعة']], s.suhoor, async v => { if (!(await alerts.set({ suhoor: v }))) render(); }), h('p', { class: 'muted', style: 'margin-top:10px' }, 'يعمل في ليالي رمضان فقط.')),
      h('div', { class: 'panel pad' }, h('h2', {}, 'ختمة رمضان'), h('p', { class: 'muted', style: 'margin:6px 0 12px' }, `المصحف كامل في ${ar(r.length)} يومًا، ${ar(Math.ceil(604 / r.length))} صفحة كل يوم.`),
        k ? h('a', { class: 'btn wide row', style: 'justify-content:center', href: '#khatma' }, `افتح ${k.name}`)
          : h('button', { class: 'btn solid wide', onclick: () => { store.set('khatma', { name: `ختمة رمضان ${ar(r.year)}`, goal: 'قراءة', days: r.length, read: 0 }); alerts.refresh(); location.hash = 'khatma'; } }, 'ابدأ ختمة رمضان')),
      h('div', { class: 'panel pad' }, h('h2', {}, 'دعاء الإفطار'), h('p', { class: 'arabic' }, 'ذَهَبَ الظَّمَأُ، وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ'), h('small', {}, 'أبو داود')),
      h('div', { class: 'panel', style: 'padding:4px 18px' }, hijriLine())),
    h('div', { class: 'panel pad' }, h('h2', {}, `إمساكية رمضان ${ar(r.year)}`), h('small', {}, placeText()),
      h('table', { class: 'imsak' }, h('thead', {}, h('tr', {}, ['اليوم', 'الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows)),
      h('p', { class: 'muted', style: 'margin-top:12px' }, 'الإمساك عن الطعام والشراب عند أذان الفجر، والإفطار عند أذان المغرب (دار الإفتاء المصرية).')));
}
const hijriLine = () => h('div', { class: 'line' }, h('div', {}, 'تعديل التاريخ الهجري', h('small', { style: 'display:block' }, `اليوم ${hijriText(new Date())}`)),
  stepper(settings.hijri, -2, 2, v => v ? `${v > 0 ? '+' : '−'}${ar(Math.abs(v))}` : '٠', v => { change({ hijri: v }); alerts.refresh(); }));

// ---------- صلواتي: متابعة الصلوات الخمس على الجهاز فقط ----------
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const prayed = {
  all: store.get('prayed', {}),
  get(d) { return this.all[dayKey(d)] || []; },
  flip(d, p) { const x = this.get(d); this.all[dayKey(d)] = x.includes(p) ? x.filter(q => q !== p) : [...x, p]; store.set('prayed', this.all); },
  // أيام كاملة متتالية تنتهي اليوم أو أمس
  streak(now = new Date()) { let i = this.get(now).length === 5 ? 0 : 1, n = 0; while (this.get(noon(now, -i)).length === 5) { n++; i++; } return n; }
};
function prayersPage() {
  const now = new Date(), box = h('div', { class: 'split' });
  const draw = () => {
    const t = timesFor(now), at = hoursNow(), done = prayed.get(now), week = Array.from({ length: 7 }, (_, i) => noon(now, i - 6)), total = week.reduce((s, d) => s + prayed.get(d).length, 0), run = prayed.streak(now);
    box.replaceChildren(
      h('div', { class: 'panel pad' }, h('h2', {}, 'صلوات اليوم'), PRAYERS.map(p => { const on = done.includes(p), early = t[p] > at && !on;
        return h('button', { class: 'line pray', 'aria-pressed': String(on), disabled: early ? '' : null, onclick: () => { prayed.flip(now, p); navigator.vibrate?.(20); draw(); } }, h('span', {}, NAMES[p], h('small', { style: 'display:block' }, early ? `الأذان ${clock(t[p])}` : clock(t[p]))), h('span', { class: 'round' + (on ? ' on' : ''), html: ui('check', 22) })); })),
      h('div', { class: 'stack' }, h('div', { class: 'panel pad result' }, h('small', {}, 'آخر ٧ أيام'), h('b', { class: 'due' }, `${ar(total)} من ${ar(35)}`), meter(total / 35), run > 0 && h('p', { style: 'margin-top:12px' }, `أيام كاملة متتالية: ${ar(run)}`)), h('a', { class: 'btn wide row', style: 'justify-content:center', href: '#nawafil' }, 'القيام والضحى والوتر'),
        h('div', { class: 'panel pad' }, h('h2', {}, 'الأسبوع'), h('p', { class: 'muted' }, 'اضغط على الدائرة لتسجيل صلاة سابقة.'), h('div', { class: 'week' }, h('span'), PRAYERS.map(p => h('small', {}, NAMES[p])),
          week.map((d, i) => [h('small', {}, i === 6 ? 'اليوم' : dateText(d, { weekday: 'long' })), PRAYERS.map(p => { const on = prayed.get(d).includes(p), early = i === 6 && t[p] > at && !on; return h('button', { class: on ? 'on' : '', disabled: early ? '' : null, 'aria-pressed': String(on), 'aria-label': `${NAMES[p]} ${dateText(d, { weekday: 'long' })}`, onclick: () => { prayed.flip(d, p); draw(); } }, h('i')); })])))));
  };
  draw(); return box;
}
