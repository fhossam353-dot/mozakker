// كل الأذكار والأدعية: أبواب حصن المسلم، وأدعية القرآن، وجوامع الدعاء، والرقية. النصوص في data/hisn.json
// أرقام الآيات من «البقرة ١٢٧ و١٢٨» أو «طه ٢٥ إلى ٢٨»
const refAyahs = (ref, k) => { const n = (ref.match(/[٠-٩]+/g) || []).map(x => Number(x.replace(/./g, d => d.charCodeAt(0) - 1632))); return n.length ? span(n[0], n[n.length - 1]) : [k]; };
const wish = (text, src, extra, under) => h('div', { class: 'panel pad wishcard' }, h('p', { class: 'arabic', 'data-own': under ? 1 : null }, text), under, h('div', { class: 'row' }, h('small', { class: 'grow' }, src), star(text, src), extra, h('button', { class: 'btn', onclick: () => share({ text: src ? `${text}\n(${src})` : text }) }, 'مشاركة')));
const shelfItem = ([icon, href, title, sub]) => h('a', { class: 'panel shelfitem', href }, art(arch(icon)), h('div', { class: 'grow' }, h('b', {}, title), h('small', {}, sub)), art(ui('next', 20)));
const moreAdhkar = () => h('div', { class: 'split shelf' }, [['gem', '#favs', 'المفضلة', 'الأذكار والأدعية التي حفظتها بالنجمة'], ['adhkar', '#daydua', 'دعاء اليوم', 'دعاء جديد كل يوم'], ['hadith', '#hisn', 'حصن المسلم كاملًا', '١٣١ بابًا لكل المواقف'], ['ruqyah', '#ruqyah', 'الرقية الشرعية', 'من القرآن والسنة'], ['quran', '#quranduas', 'أدعية القرآن', 'أكثر من ٥٠ دعاء من المصحف'], ['dua', '#jawami', 'جوامع الدعاء', 'أدعية جامعة من السنة'], ['more', '#duas', 'أدعية حسب الموقف', 'الهم والرزق والسفر وغيرها'], ['goals', '#goals', 'أهداف اليوم', 'استغفار وتسبيح كل يوم']]
  .map(shelfItem));
let hisnWords = '';
const hisnPage = () => lazy(async () => {
  const d = await get('hisn'), out = h('div'), info = h('p', { class: 'muted', role: 'status' }), input = h('input', { type: 'search', placeholder: 'مثلًا: السفر، الدين، المطر', 'aria-label': 'ابحث في الأذكار', value: hisnWords });
  // كل النصوص مرة واحدة: [النص، المصدر، الباب، الرابط، نص البحث]
  const all = [...d.groups.flatMap(([, , chapters], g) => chapters.flatMap(([title, items], c) => items.map(([t, s]) => [t, s, title, `#bab/${g}-${c}`]))), ...d.quran.map(([t, s]) => [t, s, 'أدعية القرآن', '#quranduas']), ...d.jawami.map(([t, s]) => [t, s, 'جوامع الدعاء', '#jawami']), ...d.ruqyah.map(([t, s]) => [t, s, 'الرقية الشرعية', '#ruqyah'])].map(x => [...x, searchable(x[2]) + ' ' + searchable(x[0])]);
  const browse = () => { info.textContent = `${ar(all.length)} ذكر ودعاء في ${ar(d.groups.reduce((n, g) => n + g[2].length, 0))} بابًا.`;
    return h('div', { class: 'stack', style: 'gap:12px' }, d.groups.map(([name, icon, chapters], g) => h('details', { class: 'panel group' }, h('summary', {}, art(arch(icon)), h('b', { class: 'grow' }, name), h('small', {}, `${ar(chapters.length)} ${chapters.length > 10 ? 'بابًا' : 'أبواب'}`)), h('div', { class: 'babs' }, chapters.map(([title, items], c) => h('a', { class: 'line', href: `#bab/${g}-${c}` }, h('span', { class: 'grow' }, title), h('small', {}, ar(items.length)), art(ui('next', 20)))))))); };
  let wait; const run = () => {
    hisnWords = input.value; const q = searchable(input.value).replace(/^ال(?=..)/, ''); if (q.length < 2) { out.replaceChildren(browse()); return; }
    const hits = all.filter(x => x[4].includes(q)); info.textContent = hits.length ? `النتائج: ${ar(hits.length)}` : 'لا توجد نتائج. جرّب كلمة أقصر.';
    out.replaceChildren(h('div', { class: 'stack', style: 'gap:12px' }, hits.slice(0, 60).map(([t, s, title, href]) => wish(t, s, h('a', { class: 'btn', href }, title.length > 22 ? 'افتح الباب' : title)))));
  };
  input.oninput = () => { clearTimeout(wait); wait = setTimeout(run, 200); }; run();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, h('label', { class: 'search' }, art(ui('search', 22)), input), info, out, h('p', { class: 'muted' }, 'النص من كتاب «حصن المسلم» لسعيد بن وهف القحطاني، وقورن بكتب الحديث وبثلاث نسخ من الكتاب.'));
});
function babPage() {
  const [g, c] = String(location.hash.split('/')[1] || '0-0').split('-').map(Number);
  return lazy(async () => {
    const d = await get('hisn'), chapters = d.groups[g]?.[2] || d.groups[0][2], [title, items] = chapters[c] || chapters[0]; $('#bar h1').textContent = title;
    return h('div', { class: 'narrow stack', style: 'gap:14px' }, items.map(([t, s, n], j) => n ? counter(`h${g}-${c}-${j}`, t, s, n) : wish(t, s)),
      h('div', { class: 'row' }, c > 0 && h('a', { class: 'btn grow row', style: 'justify-content:center', href: `#bab/${g}-${c - 1}` }, 'الباب السابق'), c < chapters.length - 1 && h('a', { class: 'btn grow row', style: 'justify-content:center', href: `#bab/${g}-${c + 1}` }, 'الباب التالي')));
  });
}
const quranDuas = () => lazy(async () => h('div', { class: 'narrow stack', style: 'gap:14px' }, (await get('hisn')).quran.map(([t, ref, s, k]) => wish(t, ref, h('a', { class: 'btn', href: `#surah/${s}/${k}` }, 'في المصحف'), ayahsMeaning(s, refAyahs(ref, k))))));
const jawamiPage = () => lazy(async () => h('div', { class: 'narrow stack', style: 'gap:14px' }, (await get('hisn')).jawami.map(([t, s]) => wish(t, s))));

// ---------- الرقية الشرعية ----------
const RUQYAH = [
  ['سور وآيات ثبت فضلها في السنة', [['الفاتحة', 1, 1, 7, 'رقى بها الصحابة وأقرهم النبي ﷺ (البخاري ومسلم)'], ['آية الكرسي', 2, 255, 255, 'من قرأها عند النوم لم يزل عليه من الله حافظ (البخاري)'], ['آخر آيتين من البقرة', 2, 285, 286, 'من قرأهما في ليلة كفتاه (البخاري ومسلم)'], ['الإخلاص', 112, 1, 4, 'كان النبي ﷺ يقرؤها مع المعوذتين وينفث (البخاري)'], ['الفلق', 113, 1, 5, ''], ['الناس', 114, 1, 6, '']]],
  ['آيات ذُكر فيها الشفاء', [['التوبة ١٤', 9, 14, 14, ''], ['يونس ٥٧', 10, 57, 57, ''], ['النحل ٦٩', 16, 69, 69, ''], ['الإسراء ٨٢', 17, 82, 82, ''], ['الشعراء ٨٠', 26, 80, 80, ''], ['فصلت ٤٤', 41, 44, 44, '']]],
  ['آيات في السحر والعين', [['الأعراف ١١٧ إلى ١٢٢', 7, 117, 122, ''], ['يونس ٧٩ إلى ٨٢', 10, 79, 82, ''], ['طه ٦٥ إلى ٧٠', 20, 65, 70, ''], ['القلم ٥١ و٥٢', 68, 51, 52, '']]]
];
const ruqyahPage = () => lazy(async () => {
  const d = await get('hisn'), texts = {}; for (const [, list] of RUQYAH) for (const [, s] of list) texts[s] ||= (await get(`surah/${s}/quran-uthmani`)).ayahs;
  const clean = t => t.replace(/\uFEFF/g, '');
  return h('div', { class: 'narrow stack' }, h('div', { class: 'panel pad' }, h('h2', {}, 'قبل أن تبدأ'), h('p', { class: 'muted', style: 'margin-top:8px' }, 'الرقية جائزة بثلاثة شروط: أن تكون بكلام الله أو أسمائه وصفاته، وبالعربية أو بما يُعرف معناه، وأن تعتقد أن الشافي هو الله وحده. ولا تترك الطبيب والدواء، واحذر من الدجالين الذين يأخذون أجرًا بدعوى الرقية (دار الإفتاء المصرية).')),
    h('button', { class: 'btn solid wide', onclick: () => playAll(RUQYAH.flatMap(([, list]) => list.map(([, s, a, b]) => [s, a, b]))).catch(() => toast('تحتاج التلاوة إلى إنترنت')) }, 'استمع للرقية كاملة'),
    RUQYAH.map(([title, list], i) => h('section', { class: 'stack', style: 'gap:12px' }, h('h2', {}, title), i > 0 && h('p', { class: 'muted' }, 'يقرؤها كثير من الناس في الرقية. القرآن كله شفاء، ولا نعرف حديثًا في كتب الحديث الستة يخصص هذه الآيات.'),
      list.map(([name, s, a, b, why]) => h('details', { class: 'panel group', open: s === 1 ? '' : null }, h('summary', {}, h('div', { class: 'grow' }, h('b', {}, name), why && h('small', { style: 'display:block' }, why))), h('div', { class: 'wish' }, h('p', { class: 'verse' }, texts[s].slice(a - 1, b).map(x => `${clean(x.text)} ﴿${eastern(x.numberInSurah)}﴾`).join(' ')), ayahsMeaning(s, span(a, b)), h('button', { class: 'btn solid wide', onclick: () => play(s, a, b) }, 'استمع')))))),
    h('section', { class: 'stack', style: 'gap:12px' }, h('h2', {}, 'أدعية الرقية من السنة'), d.ruqyah.map(([t, s]) => wish(t, s))),
    h('div', { class: 'panel pad' }, h('h2', {}, 'إذا أحسست بوجع'), h('p', { class: 'muted', style: 'margin-top:8px' }, 'ضع يدك على موضع الألم وقل «باسم الله» ثلاثًا، ثم قل سبع مرات: «أعوذ بالله وقدرته من شر ما أجد وأحاذر» (مسلم).')));
});
