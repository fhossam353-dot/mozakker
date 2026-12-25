// يقارن الآيات المكتوبة في الأذكار بنص المصحف المرفق، حتى لا يمر خطأ في حرف
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const dir = process.argv[2], ctx = { PRAYERS: [], NAMES: {}, ARABIC: true, RTL: true, tr: s => s, store: { get: (k, d) => d }, document: { addEventListener() {} } };
vm.runInNewContext(['art.js', 'adhkar.js', 'deeds.js', 'extra.js', 'learn.js', 'rihla.js', 'anbiya.js'].map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n') + ';this.S=STORIES;this.T=TAJWEED;this.V=SEERAH;this.N=ANBIYA;this.P=PLACES;this.J=SAJDA;this.A=[...ADHKAR, { name: "الويدجت", items: WISDOM }, ...DUAS.map(([name, items]) => ({ name, items: items.map(([t, s]) => [t, s.replace(/^للوالدين، /, "")]) }))]', ctx);
// الهيكل بدون تشكيل ولا ألف ولا همزة، لأن الرسم العثماني يختلف فيها عن الإملائي
// ىٰ في وسط الكلمة العثمانية (مَوْلَىٰنَا) تُنطق ألفًا، وكذلك وٰ في الصلوٰة
const bare = s => s.replace(/[ىو]\u0670/g, '').replace(/ى/g, 'ي').replace(/[^\u0621-\u064A]/g, '').replace(/[اأإآٱءؤئـ]/g, '').replace(/[\u064B-\u065F]/g, '');
const REF = { 'آية الكرسي': [2, 255], 'سورة الإخلاص': [112, 1, 4], 'سورة الفلق': [113, 1, 5], 'سورة الناس': [114, 1, 6], 'خواتيم البقرة': [2, 285, 286],
  'البقرة ٢٠١': [2, 201], 'آل عمران ٨': [3, 8], 'الأعراف ٢٣': [7, 23], 'طه ٢٥': [20, 25, 26], 'طه ١١٤': [20, 114], 'الأنبياء ٨٧': [21, 87], 'الأنبياء ٨٣': [21, 83], 'القصص ٢٤': [28, 24], 'الفرقان ٧٤': [25, 74], 'الإسراء ٢٤': [17, 24], 'إبراهيم ٤٠': [14, 40],
  'البقرة ١٥٢': [2, 152], 'البقرة ١٥٣': [2, 153], 'الشرح ٦': [94, 6], 'الرعد ٢٨': [13, 28], 'غافر ٦٠': [40, 60], 'الحديد ٤': [57, 4], 'الطلاق ٣': [65, 3], 'إبراهيم ٧': [14, 7] };
let bad = 0, seen = new Set();
for (const c of ctx.A) for (const [text, note] of c.items) {
  const key = Object.keys(REF).find(k => note.startsWith(k));
  if (!key) continue;
  seen.add(key);
  const [s, a, b = a] = REF[key], list = JSON.parse(readFileSync(`${dir}/${s}.json`, 'utf8')).ayahs;
  if (!bare(list.slice(a - 1, b).map(x => x.text).join('')).includes(bare(text))) { bad++; console.log('MISMATCH', c.name, key, bare(text), bare(list.slice(a - 1, b).map(x => x.text).join(''))); }
}
for (const k of Object.keys(REF)) if (!seen.has(k)) { bad++; console.log('NOT FOUND', k); }
// كل قصة نبي: اسمه داخل السورة المذكورة، والآيات موجودة
const ayahs = s => JSON.parse(readFileSync(`${dir}/${s}.json`, 'utf8')).ayahs;
for (const [name, , , [s, a, b]] of ctx.S) { const l = ayahs(s), who = bare({ 'إسماعيل': 'إبراهيم', 'موسى': 'موس' }[name.split(' ')[0]] || name.split(' ')[0]); if (b > l.length || (s !== 93 && !l.slice(a - 1, b).some(x => bare(x.text).includes(who)))) { bad++; console.log('MISMATCH story', name, s, a, b); } }
const marked = Array.from({ length: 114 }, (_, i) => ayahs(i + 1).filter(x => x.text.includes('\u06E9')).map(x => `${i + 1}:${x.numberInSurah}`)).flat(), want = ctx.J.map(x => x.join(':')).sort().join();
console.log('sajda marks', marked.length); if (marked.length && marked.sort().join() !== want) { bad++; console.log('MISMATCH sajda', marked.join(), want); }
// أمثلة التجويد: الكلمة المختارة هي المقصودة فعلًا. ومراجع السيرة آيات موجودة
let examples = 0;
for (const [, rules] of ctx.T) for (const [name, , list] of rules) for (const [s, k, a, b, want] of list) {
  let w = ayahs(s)[k - 1].text.replace(/\uFEFF/g, '').trim().split(/\s+/); if (k === 1 && s !== 1 && s !== 9) w = w.slice(4);
  examples++; if (bare(w.slice(a - 1, b).join('')) !== bare(want)) { bad++; console.log('MISMATCH tajweed', name, s, k, w.slice(a - 1, b).join(' '), want); }
}
for (const [, list] of ctx.V) for (const [title, , , , ref] of list) if (ref && !ayahs(ref[0])[ref[1] - 1]) { bad++; console.log('MISMATCH seerah', title); }
for (const [, list] of ctx.V) for (const x of list) if (!ctx.P[x[5]]) { bad++; console.log('MISMATCH place', x[0]); }
// قصص الأنبياء: الخمسة والعشرون، وكل آية موجودة
if (ctx.N.length !== 25) { bad++; console.log('prophets', ctx.N.length); }
for (const [name, , , parts] of ctx.N) for (const [title, , [s, a]] of parts) if (!ayahs(s)[a - 1]) { bad++; console.log('MISMATCH prophet', name, title); }
console.log('tajweed examples', examples);
console.log(bad ? `adhkar check: ${bad} problems` : `adhkar check: all ${seen.size} Quran passages match`);
process.exit(bad ? 1 : 0);
