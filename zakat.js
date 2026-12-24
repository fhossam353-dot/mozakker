// زكاة المال: ربع العشر (٢٫٥٪) إذا بلغ صافي المال النصاب وحال عليه الحول
// النصاب ٨٥ جرام ذهب: عيار ٢١ (المعتمد في دار الإفتاء المصرية) أو عيار ٢٤
function zakat({ price21 = 0, silver = 0, cash = 0, g24 = 0, g21 = 0, g18 = 0, silverGrams = 0, goods = 0, owed = 0, debts = 0, basis = 21 }) {
  const gram = k => price21 * k / 21;
  const gold = g24 * gram(24) + g21 * gram(21) + g18 * gram(18);
  const total = Math.max(0, cash + gold + silverGrams * silver + goods + owed - debts);
  const nisab = 85 * gram(basis);
  const reached = nisab > 0 && total >= nisab;
  return { total, nisab, reached, due: reached ? total * .025 : 0 };
}
const ZAKAT_FIELDS = [
  ['سعر جرام الذهب اليوم', [['price21', 'جرام عيار ٢١']]],
  ['أموالك', [['cash', 'نقود وحسابات بنكية'], ['goods', 'بضاعة للتجارة بسعر اليوم'], ['owed', 'ديون لك مضمونة الرجوع']]],
  ['ذهب وفضة (بالجرام)', [['g24', 'ذهب عيار ٢٤'], ['g21', 'ذهب عيار ٢١'], ['g18', 'ذهب عيار ١٨'], ['silverGrams', 'فضة'], ['silver', 'سعر جرام الفضة']]],
  ['يُخصم منها', [['debts', 'ديون عليك حان سدادها']]]
];
const toNumber = s => { const n = parseFloat(s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫', '.').replace(/[٬,\s]/g, '')); return n > 0 ? n : 0; };
const money = n => n.toLocaleString('ar-EG', { maximumFractionDigits: 0 });
function zakatPage() {
  const v = { basis: 21, ...store.get('zakat', {}) }, result = h('div', { class: 'panel pad result' });
  const draw = () => {
    store.set('zakat', v); const z = zakat(v);
    result.replaceChildren(...(!v.price21 ? [h('h2', {}, 'اكتب سعر جرام الذهب أولًا'), h('p', { class: 'muted' }, 'نحسب به النصاب، وهو الحد الذي تجب عنده الزكاة.')] : [
      h('small', {}, z.reached ? 'زكاتك المستحقة' : 'لا زكاة عليك في هذا المال'), h('b', { class: 'due' }, money(z.due)),
      h('div', { class: 'line' }, 'صافي أموالك', h('b', {}, money(z.total))), h('div', { class: 'line' }, 'النصاب', h('b', {}, money(z.nisab)))]));
  };
  const field = ([key, label]) => { const i = h('input', { class: 'input', inputmode: 'decimal', placeholder: '٠', value: v[key] || '', oninput: e => { v[key] = toNumber(e.target.value); draw(); } }); return h('label', { class: 'money' }, h('span', {}, label), i); };
  draw();
  return h('div', { class: 'split' }, h('div', { class: 'stack' }, ZAKAT_FIELDS.map(([title, fields]) => h('div', { class: 'panel pad' }, h('h2', {}, title), fields.map(field)))),
    h('div', { class: 'stack sticky' }, result, h('div', { class: 'field' }, h('span', {}, 'النصاب على أساس ذهب'), segment([[21, 'عيار ٢١'], [24, 'عيار ٢٤']], v.basis, b => { v.basis = b; draw(); })),
      h('p', { class: 'muted' }, 'تجب الزكاة إذا بلغ المال النصاب ومرّت عليه سنة هجرية. عيار ٢١ هو المعتمد في دار الإفتاء المصرية. ذهب الزينة الذي تلبسه المرأة لا زكاة فيه عند دار الإفتاء المصرية، فلا تكتبه. أما ذهب الادخار ففيه الزكاة. الحساب للمساعدة، واسأل أهل العلم في حالتك.')));
}
