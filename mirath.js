// حاسبة المواريث: أصحاب الفروض والعصبات والحجب والعول والرد كما في قانون المواريث المصري ٧٧ لسنة ١٩٤٣ وفتاوى دار الإفتاء المصرية
// الفحص في test/mirath.mjs على مسائل محلولة منشورة في موقع دار الإفتاء. ما لا تغطيه الحاسبة لا تخمّنه بل تحيل إلى دار الإفتاء
// الصفحة مقفولة حتى يراجعها شيخ أو متخصص في المواريث. بعد المراجعة تُجعل true ويُضاف سطرها في وصف التحديث والمتجر وصفحة الخصوصية
const MIRATH_OPEN = false;
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const F = (n, d = 1) => { const g = gcd(Math.abs(n), d) || 1; return { n: n / g, d: d / g }; };
const plus = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d), times = (a, b) => F(a.n * b.n, a.d * b.d), over = (a, b) => F(a.n * b.d, a.d * b.n), minus = (a, b) => plus(a, { n: -b.n, d: b.d });
// الورثة: الأعداد فقط. الناتج: نصيب كل نوع مجموعًا، أو سبب يمنع الحساب
function mirath(x) {
  const h = { husband: 0, wives: 0, father: 0, mother: 0, grandfather: 0, gmM: 0, gmF: 0, sons: 0, daughters: 0, fb: 0, fs: 0, pb: 0, ps: 0, mat: 0, kin: 0, ...x };
  const kids = h.sons + h.daughters, sibs = h.fb + h.fs + h.pb + h.ps + h.mat, out = {}, fixed = {}, give = (k, f) => { fixed[k] = fixed[k] ? plus(fixed[k], f) : f; };
  // الجد مع الإخوة فيه خلاف وقواعد خاصة
  if (!h.father && h.grandfather && !h.sons && h.fb + h.fs + h.pb + h.ps) return { stop: 'grandfather' };
  const male = h.father ? 'father' : h.grandfather ? 'grandfather' : null; // الأب أو الجد عند غيابه
  if (h.husband) give('husband', kids ? F(1, 4) : F(1, 2));
  if (h.wives) give('wives', kids ? F(1, 8) : F(1, 4));
  const spouse = fixed.husband || fixed.wives;
  if (h.mother) give('mother', kids || sibs > 1 ? F(1, 6) : h.father && spouse ? times(F(1, 3), minus(F(1), spouse)) : F(1, 3));
  // الجدة تُحجب بالأم، والجدة أم الأب تُحجب بالأب أيضًا
  const gm = h.mother ? [] : [h.gmM && 'gmM', h.gmF && !h.father && 'gmF'].filter(Boolean);
  gm.forEach(k => give(k, F(1, 6 * gm.length)));
  if (!h.sons && h.daughters) give('daughters', h.daughters === 1 ? F(1, 2) : F(2, 3));
  if (male && kids) give(male, F(1, 6));
  const matIn = h.mat && !kids && !male; if (matIn) give('mat', h.mat === 1 ? F(1, 6) : F(1, 3));
  // من يحجب الإخوة: الابن والأب
  const open = !h.sons && !male, fsWith = open && h.fs && !h.fb && h.daughters, pOpen = open && !h.fb && !fsWith;
  const psWith = pOpen && h.ps && !h.pb && h.daughters && !h.fs;
  if (open && h.fs && !h.fb && !h.daughters) give('fs', h.fs === 1 ? F(1, 2) : F(2, 3));
  if (pOpen && h.ps && !h.pb && !h.daughters) { if (!h.fs) give('ps', h.ps === 1 ? F(1, 2) : F(2, 3)); else if (h.fs === 1) give('ps', F(1, 6)); }
  const total = Object.values(fixed).reduce(plus, F(0)); let left = minus(F(1), total), note = '';
  if (left.n < 0) { for (const k in fixed) out[k] = over(fixed[k], total); return { shares: out, note: 'awl' }; }
  Object.assign(out, fixed);
  const share = (list, all) => { const units = list.reduce((s, [k, w]) => s + h[k] * w, 0); list.forEach(([k, w]) => { if (h[k]) out[k] = out[k] ? plus(out[k], times(all, F(h[k] * w, units))) : times(all, F(h[k] * w, units)); }); };
  const rest = h.sons ? [['sons', 2], ['daughters', 1]] : male ? [[male, 1]] : h.fb ? [['fb', 2], ['fs', 1]] : fsWith ? [['fs', 1]] : h.pb ? [['pb', 2], ['ps', 1]] : psWith ? [['ps', 1]] : h.kin ? [['kin', 1]] : null;
  // المسألة المشتركة: لم يبق للأشقاء شيء فيشاركون الإخوة لأم في الثلث بالتساوي
  if (!left.n && matIn && h.mat > 1 && h.fb && open) { delete out.mat; share([['mat', 1], ['fb', 1], ['fs', 1]], F(1, 3)); return { shares: out, note: 'shared' }; }
  if (rest) { if (left.n) share(rest, left); return { shares: out, note: '' }; }
  if (!left.n) return { shares: out, note: '' };
  // لا عاصب: يُرد الباقي على أصحاب الفروض غير الزوجين
  const back = Object.keys(fixed).filter(k => k !== 'husband' && k !== 'wives'), base = back.reduce((s, k) => plus(s, fixed[k]), F(0));
  if (!back.length) return { shares: out, note: Object.keys(fixed).length ? 'spouse' : 'none', left };
  back.forEach(k => out[k] = plus(fixed[k], times(left, over(fixed[k], base)))); return { shares: out, note: 'radd' };
}
const HEIRS = [
  ['husband', 'الزوج', 1], ['wives', 'الزوجة', 4], ['sons', 'الابن', 30], ['daughters', 'البنت', 30], ['father', 'الأب', 1], ['mother', 'الأم', 1], ['grandfather', 'الجد أبو الأب', 1], ['gmM', 'الجدة أم الأم', 1], ['gmF', 'الجدة أم الأب', 1],
  ['fb', 'الأخ الشقيق', 30], ['fs', 'الأخت الشقيقة', 30], ['pb', 'الأخ من الأب', 30], ['ps', 'الأخت من الأب', 30], ['mat', 'الإخوة والأخوات من الأم', 30], ['kin', 'أقرب رجل من جهة الأب بعدهم', 30]
];
const MIRATH_NOTE = { awl: 'زادت الأنصبة عن التركة، فنقص نصيب كل وارث بنفس النسبة. وهذا اسمه العول.', radd: 'بقي من التركة جزء ولا عاصب له، فرجع على أصحاب الأنصبة غير الزوج والزوجة. وهذا اسمه الرد.', shared: 'لم يبق للإخوة الأشقاء شيء، فاشتركوا مع الإخوة من الأم في الثلث بالتساوي.' };
function mirathPage() {
  const s = { male: true, money: '', debt: '', will: '', orphans: false, n: {}, ...store.get('mirath', {}) }, box = h('div', { class: 'split' });
  const save = () => { store.set('mirath', s); result(); }, num = v => toNumber(v || '') || 0, out = h('div', { class: 'stack' });
  const field = (k, label, hint) => h('label', { class: 'field' }, h('span', {}, label), h('input', { class: 'input', inputmode: 'decimal', value: s[k], placeholder: hint, oninput: e => { s[k] = e.target.value; save(); } }));
  function result() {
    const list = Object.fromEntries(Object.entries(s.n).filter(([k, v]) => v && k !== (s.male ? 'husband' : 'wives')));
    const ask = text => out.replaceChildren(h('div', { class: 'panel pad' }, h('h2', {}, 'هذه الحالة تحتاج سؤال دار الإفتاء'), h('p', { style: 'margin-top:8px' }, text)));
    if (!Object.keys(list).length) return out.replaceChildren(h('div', { class: 'panel pad' }, h('p', { class: 'muted' }, 'اختر الورثة الموجودين وقت الوفاة، وسيظهر نصيب كل واحد هنا.')));
    if (s.orphans) return ask('لأبناء الابن أو البنت الذي مات في حياة صاحب التركة وصية واجبة في القانون المصري، وتُحسب قبل تقسيم الميراث في حدود الثلث.');
    const r = mirath(list);
    if (r.stop) return ask('اجتماع الجد مع الإخوة له حساب خاص وفيه أقوال للفقهاء.');
    if (r.note === 'none') return ask('الباقي لا يستحقه أحد ممن اخترتهم.');
    const clean = Math.max(0, num(s.money) - num(s.debt)), will = Math.min(num(s.will), clean / 3), net = clean - will;
    const rows = HEIRS.filter(([k]) => list[k]).map(([k, name]) => { const f = r.shares[k], count = list[k];
      return h('div', { class: 'line heir' }, h('div', { class: 'grow' }, h('b', {}, name), count > 1 && h('small', {}, ` × ${ar(count)}`), !f ? h('small', { style: 'display:block' }, 'لا يرث مع وجود من هو أقرب، أو لم يبق له شيء') : count > 1 && h('small', { style: 'display:block' }, `لكل واحد ${part(over(f, F(count)))}`, net > 0 && h('b', {}, `، ${money(net * f.n / f.d / count)}`))), f && h('div', { style: 'text-align:end' }, h('b', {}, part(f)), net > 0 && h('small', { style: 'display:block' }, money(net * f.n / f.d)))); });
    out.replaceChildren(h('div', { class: 'panel pad' }, h('h2', {}, 'الأنصبة'), num(s.money) > 0 && h('p', { class: 'muted' }, `المبلغ الذي يُقسم بعد الديون والوصية: ${money(net)}`), num(s.will) > clean / 3 && clean > 0 && h('p', { class: 'muted' }, 'الوصية لا تزيد عن الثلث إلا إذا وافق الورثة، فحُسبت بالثلث.'), rows,
      MIRATH_NOTE[r.note] && h('p', { class: 'muted', style: 'margin-top:10px' }, MIRATH_NOTE[r.note]), r.note === 'spouse' && h('p', { class: 'muted', style: 'margin-top:10px' }, `الباقي ${part(r.left)} قد يستحقه أقارب آخرون، فاسأل دار الإفتاء.`)),
    h('button', { class: 'btn wide', onclick: () => { s.n = {}; s.money = s.debt = s.will = ''; s.orphans = false; store.set('mirath', s); render(); } }, 'ابدأ من جديد'));
  }
  const people = h('div', { class: 'panel pad' }), draw = () => people.replaceChildren(h('h2', {}, 'الورثة الأحياء وقت الوفاة'), ...HEIRS.filter(([k]) => k !== (s.male ? 'husband' : 'wives')).map(([k, name, max]) => max === 1 ? switchLine(name, !!s.n[k], async v => { s.n[k] = v ? 1 : 0; save(); return true; }) : h('div', { class: 'line' }, name, stepper(s.n[k] || 0, 0, max, ar, v => { s.n[k] = v; save(); }))),
    h('p', { class: 'muted', style: 'margin-top:10px' }, 'أقرب رجل من جهة الأب بالترتيب: ابن الأخ الشقيق، ثم ابن الأخ من الأب، ثم العم الشقيق، ثم العم من الأب، ثم أبناؤهم. اكتب عدد الأقرب درجة فقط.'));
  box.replaceChildren(h('div', { class: 'stack' }, h('div', { class: 'panel pad' }, h('p', {}, 'هذه الحاسبة للاسترشاد فقط. لا تقسم تركة قبل الرجوع إلى دار الإفتاء أو المحكمة.')),
    h('div', { class: 'field' }, h('span', {}, 'صاحب التركة'), segment([[true, 'رجل'], [false, 'امرأة']], s.male, v => { s.male = v; draw(); save(); })),
    h('div', { class: 'panel pad stack', style: 'gap:12px' }, field('money', 'قيمة التركة (اختياري)', 'بأي عملة'), field('debt', 'الديون ومصاريف الجنازة', '٠'), field('will', 'الوصية لغير الورثة', '٠')), people,
    h('div', { class: 'panel', style: 'padding:4px 18px' }, switchLine('مات له ابن أو بنت قبله وترك أولادًا', s.orphans, async v => { s.orphans = v; save(); return true; }))),
  h('div', { class: 'stack' }, out, h('p', { class: 'muted' }, 'الحساب على قانون المواريث المصري وفتاوى دار الإفتاء المصرية، وعلى أن الورثة مسلمون ولا يوجد مانع من الإرث.')));
  draw(); result(); return box;
}
const part = f => f.d === 1 ? 'كل التركة' : `${ar(f.n)} من ${ar(f.d)}`;
