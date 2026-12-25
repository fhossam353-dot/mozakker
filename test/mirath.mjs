// يفحص حاسبة المواريث على مسائل محلولة في موقع دار الإفتاء المصرية (رقم الفتوى بجانب كل مسألة) ومسائل مشهورة في كتب الفرائض
import fs from 'node:fs'; import vm from 'node:vm';
const ctx = vm.createContext({}); vm.runInContext(fs.readFileSync(new URL('../mirath.js', import.meta.url), 'utf8') + ';this.mirath = mirath;', ctx);
const cases = [
  ['13513', { husband: 1, mother: 1, mat: 2, fb: 1, fs: 1 }, { husband: '1/2', mother: '1/6', mat: '1/6', fb: '1/12', fs: '1/12' }],
  ['13890', { husband: 1, mother: 1, mat: 1, fs: 1, kin: 2 }, { husband: '3/8', mother: '1/8', fs: '3/8', mat: '1/8' }],
  ['13348', { husband: 1, fb: 3, fs: 3, mat: 1 }, { husband: '1/2', mat: '1/6', fb: '2/9', fs: '1/9' }],
  ['11569', { mother: 1, mat: 2, fb: 2, fs: 1, pb: 2 }, { mother: '1/6', mat: '1/3', fb: '2/5', fs: '1/10' }],
  ['11571', { husband: 1, mother: 1, daughters: 2 }, { husband: '3/13', mother: '2/13', daughters: '8/13' }],
  ['11572/1', { wives: 1, mother: 1, daughters: 2, fb: 3 }, { wives: '1/8', mother: '1/6', daughters: '2/3', fb: '1/24' }],
  ['11572/2', { mother: 1, fs: 1, kin: 3 }, { mother: '1/3', fs: '1/2', kin: '1/6' }],
  ['13899', { wives: 1, mother: 1, father: 1, fb: 2 }, { wives: '1/4', mother: '1/6', father: '7/12' }],
  ['15888', { fs: 1, ps: 1 }, { fs: '3/4', ps: '1/4' }],
  ['13807', { husband: 1, mother: 1, daughters: 3, fb: 3, fs: 6 }, { husband: '3/13', mother: '2/13', daughters: '8/13' }],
  ['14206', { wives: 3, daughters: 2, mother: 1, father: 1 }, { wives: '1/9', daughters: '16/27', mother: '4/27', father: '4/27' }],
  ['13515', { husband: 1, father: 1, gmM: 1, fb: 2, fs: 2 }, { husband: '1/2', gmM: '1/6', father: '1/3' }],
  ['11573', { mother: 1, fs: 1, mat: 1 }, { mother: '1/5', fs: '3/5', mat: '1/5' }],
  ['11244', { husband: 1, mother: 1, fs: 2, mat: 3, pb: 1, ps: 4 }, { husband: '3/10', mother: '1/10', fs: '2/5', mat: '1/5' }],
  ['11276', { husband: 1, ps: 4, mat: 1 }, { husband: '3/8', ps: '1/2', mat: '1/8' }],
  ['11237', { husband: 1, ps: 1, mat: 2, mother: 1, kin: 1 }, { husband: '1/3', ps: '1/3', mat: '2/9', mother: '1/9' }],
  ['13418', { wives: 1, daughters: 1 }, { wives: '1/8', daughters: '7/8' }],
  ['13930', { husband: 1, daughters: 1, mother: 1, father: 1 }, { husband: '3/13', daughters: '6/13', mother: '2/13', father: '2/13' }],
  ['11888/1', { wives: 1, daughters: 2, kin: 1 }, { wives: '1/8', daughters: '2/3', kin: '5/24' }],
  ['11888/2', { husband: 1, mother: 1, sons: 4, daughters: 1, kin: 1 }, { husband: '1/4', mother: '1/6', sons: '14/27', daughters: '7/108' }],
  // العمريتان
  ['زوج وأبوان', { husband: 1, father: 1, mother: 1 }, { husband: '1/2', mother: '1/6', father: '1/3' }], ['زوجة وأبوان', { wives: 1, father: 1, mother: 1 }, { wives: '1/4', mother: '1/4', father: '1/2' }],
  // مع الجد تأخذ الأم ثلث الكل
  ['زوج وأم وجد', { husband: 1, mother: 1, grandfather: 1 }, { husband: '1/2', mother: '1/3', grandfather: '1/6' }],
  ['المباهلة', { husband: 1, mother: 1, fs: 1 }, { husband: '3/8', mother: '1/4', fs: '3/8' }], ['المنبرية', { wives: 1, father: 1, mother: 1, daughters: 2 }, { wives: '1/9', father: '4/27', mother: '4/27', daughters: '16/27' }],
  ['أم الفروخ', { husband: 1, mother: 1, fs: 2, mat: 2 }, { husband: '3/10', mother: '1/10', fs: '2/5', mat: '1/5' }], ['الدينارية الصغرى', { wives: 3, gmM: 1, gmF: 1, mat: 4, fs: 8 }, { wives: '3/17', gmM: '1/17', gmF: '1/17', mat: '4/17', fs: '8/17' }],
  // الأخوات مع البنات عصبة
  ['بنت وأخت شقيقة وأخ لأب', { daughters: 1, fs: 1, pb: 1 }, { daughters: '1/2', fs: '1/2' }], ['بنتان وأخت لأب وعم', { daughters: 2, ps: 1, kin: 1 }, { daughters: '2/3', ps: '1/3' }],
  ['أختان شقيقتان وأخت لأب', { fs: 2, ps: 1, kin: 1 }, { fs: '2/3', kin: '1/3' }], ['أختان شقيقتان وأخ وأخت لأب', { fs: 2, ps: 1, pb: 1 }, { fs: '2/3', pb: '2/9', ps: '1/9' }],
  ['بنت وأب', { daughters: 1, father: 1 }, { daughters: '1/2', father: '1/2' }], ['زوجة وأم وأخوان لأم', { wives: 1, mother: 1, mat: 2 }, { wives: '1/4', mother: '1/4', mat: '1/2' }],
  ['زوج وأم وأب وابن', { husband: 1, mother: 1, father: 1, sons: 1 }, { husband: '1/4', mother: '1/6', father: '1/6', sons: '5/12' }], ['ابنان وبنت', { sons: 2, daughters: 1, fb: 2, mat: 1, gmM: 1 }, { gmM: '1/6', sons: '2/3', daughters: '1/6' }],
  ['أم الأب مع الأب', { father: 1, gmF: 1, gmM: 1 }, { gmM: '1/6', father: '5/6' }], ['زوجة فقط', { wives: 1 }, { wives: '1/4' }]
];
let bad = 0;
for (const [name, heirs, want] of cases) { const r = ctx.mirath(heirs), got = Object.fromEntries(Object.entries(r.shares || {}).filter(x => x[1].n).map(([k, f]) => [k, f.d === 1 ? String(f.n) : f.n + '/' + f.d])), a = JSON.stringify(Object.entries(got).sort()), b = JSON.stringify(Object.entries(want).sort()); if (a !== b) { bad++; console.log('WRONG', name, a, 'want', b); } }
if (ctx.mirath({ grandfather: 1, fb: 1 }).stop !== 'grandfather') { bad++; console.log('grandfather'); }
// كل تركيبة: لا نصيب سالب، والمجموع لا يزيد عن التركة ويكون كاملًا ما دام هناك من يأخذ الباقي أو يُرد عليه
let n = 0; const N = [0, 1, 2];
for (const sp of [{}, { husband: 1 }, { wives: 2 }]) for (const father of [0, 1]) for (const mother of [0, 1]) for (const grandfather of [0, 1]) for (const gmM of [0, 1]) for (const sons of N) for (const daughters of N) for (const fb of N) for (const fs of N) for (const pb of [0, 1]) for (const ps of N) for (const mat of N) for (const kin of [0, 1]) {
  const x = { ...sp, father, mother, grandfather, gmM, sons, daughters, fb, fs, pb, ps, mat, kin }, r = ctx.mirath(x); if (r.stop) continue; n++;
  const sum = Object.values(r.shares).reduce((s, f) => s + f.n / f.d, 0), low = Object.values(r.shares).some(f => f.n < 0), open = ['spouse', 'none'].includes(r.note);
  if (low || sum > 1 + 1e-9 || (!open && Math.abs(sum - 1) > 1e-9)) { bad++; if (bad < 10) console.log('SUM', JSON.stringify(x), sum, r.note); }
}
console.log(bad ? `${bad} wrong` : `mirath check: ${cases.length} known cases and ${n} combinations are right`); process.exit(bad ? 1 : 0);
