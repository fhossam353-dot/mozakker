// يقارن الآيات المكتوبة في الأذكار بنص المصحف المرفق، حتى لا يمر خطأ في حرف
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const dir = process.argv[2], ctx = { PRAYERS: [], NAMES: {} };
vm.runInNewContext(['adhkar.js', 'deeds.js'].map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n') + ';this.A=[...ADHKAR, ...DUAS.map(([name, items]) => ({ name, items: items.map(([t, s]) => [t, s.replace(/^للوالدين، /, "")]) }))]', ctx);
// الهيكل بدون تشكيل ولا ألف ولا همزة، لأن الرسم العثماني يختلف فيها عن الإملائي
// ىٰ في وسط الكلمة العثمانية (مَوْلَىٰنَا) تُنطق ألفًا، وكذلك وٰ في الصلوٰة
const bare = s => s.replace(/[ىو]\u0670/g, '').replace(/ى/g, 'ي').replace(/[^\u0621-\u064A]/g, '').replace(/[اأإآٱءؤئـ]/g, '').replace(/[\u064B-\u065F]/g, '');
const REF = { 'آية الكرسي': [2, 255], 'سورة الإخلاص': [112, 1, 4], 'سورة الفلق': [113, 1, 5], 'سورة الناس': [114, 1, 6], 'خواتيم البقرة': [2, 285, 286],
  'البقرة ٢٠١': [2, 201], 'آل عمران ٨': [3, 8], 'الأعراف ٢٣': [7, 23], 'طه ٢٥': [20, 25, 26], 'طه ١١٤': [20, 114], 'الأنبياء ٨٧': [21, 87], 'الأنبياء ٨٣': [21, 83], 'القصص ٢٤': [28, 24], 'الفرقان ٧٤': [25, 74], 'الإسراء ٢٤': [17, 24], 'إبراهيم ٤٠': [14, 40] };
let bad = 0, seen = new Set();
for (const c of ctx.A) for (const [text, note] of c.items) {
  const key = Object.keys(REF).find(k => note.startsWith(k));
  if (!key) continue;
  seen.add(key);
  const [s, a, b = a] = REF[key], list = JSON.parse(readFileSync(`${dir}/${s}.json`, 'utf8')).ayahs;
  if (!bare(list.slice(a - 1, b).map(x => x.text).join('')).includes(bare(text))) { bad++; console.log('MISMATCH', c.name, key, bare(text), bare(list.slice(a - 1, b).map(x => x.text).join(''))); }
}
for (const k of Object.keys(REF)) if (!seen.has(k)) { bad++; console.log('NOT FOUND', k); }
console.log(bad ? `adhkar check: ${bad} problems` : `adhkar check: all ${seen.size} Quran passages match`);
process.exit(bad ? 1 : 0);
