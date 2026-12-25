// السيرة النبوية، وأحكام التجويد، وخطة الحفظ، وتسجيل التلاوة

// ---------- السيرة: [العنوان، الزمن، النص، المصدر، آية من المصحف] ----------
const SEERAH = [
  ['في مكة قبل البعثة', [
    ['مولده ﷺ', 'عام الفيل', 'وُلد النبي ﷺ في مكة يوم الاثنين، في عام الفيل، وهو العام الذي حفظ الله فيه الكعبة من جيش أبرهة. والمشهور أن ذلك كان في ربيع الأول. ومات أبوه عبد الله قبل ولادته.', 'مسلم (صوم الاثنين: «ذاك يوم ولدتُ فيه»)، وكتب السيرة', [105, 1]],
    ['يتيم في رعاية الله', 'من الولادة إلى ٨ سنين', 'أرضعته حليمة السعدية في البادية. وماتت أمه آمنة وعمره ست سنين، فكفله جده عبد المطلب، ثم مات جده وعمره ثماني سنين، فكفله عمه أبو طالب.', 'كتب السيرة، إسلام ويب', [93, 6]],
    ['الصادق الأمين', 'شبابه', 'رعى الغنم، ثم عمل بالتجارة، وعرفه الناس بالصدق والأمانة. وتزوج خديجة بنت خويلد رضي الله عنها وعمره خمس وعشرون سنة، ولم يتزوج عليها حتى ماتت.', 'البخاري (رعي الغنم)، ومسلم (لم يتزوج على خديجة حتى ماتت)', null]
  ]],
  ['البعثة والصبر في مكة', [
    ['نزول الوحي', 'عمره ٤٠ سنة، في رمضان', 'كان يتعبد في غار حراء، فجاءه جبريل عليه السلام وقال له: اقرأ. فرجع إلى خديجة يرجف فؤاده وقال: «زمّلوني»، فطمأنته وقالت إن الله لا يخزيه أبدًا، لأنه يصل الرحم ويعين الضعيف ويكرم الضيف.', 'البخاري ومسلم', [96, 1]],
    ['الدعوة سرًّا ثم جهرًا', 'السنوات الأولى', 'دعا أقرب الناس إليه أولًا، فآمنت خديجة، وأبو بكر، وعلي، وزيد بن حارثة. ثم أمره الله أن ينذر عشيرته، فصعد على الصفا ونادى بطون قريش.', 'البخاري ومسلم (النداء على الصفا)، وكتب السيرة', [26, 214]],
    ['الأذى والهجرة إلى الحبشة', 'السنة الخامسة من البعثة', 'آذت قريش المسلمين أذى شديدًا، فأذن النبي ﷺ لبعضهم بالهجرة إلى الحبشة عند ملكها النجاشي الذي لا يُظلم عنده أحد.', 'البخاري (أصل الهجرة إلى الحبشة)، وكتب السيرة', null],
    ['الحصار وعام الحزن', 'إلى السنة العاشرة من البعثة', 'قاطعت قريش بني هاشم وحاصرتهم في الشِّعب. وانتهى الحصار في المحرم من السنة العاشرة، ثم مات أبو طالب وماتت خديجة رضي الله عنها في العام نفسه، واشتد أذى قريش.', 'دار الإفتاء المصرية', [6, 33]],
    ['رحلة الطائف', 'شوال، السنة العاشرة', 'خرج إلى الطائف ومعه زيد بن حارثة يدعو أهلها، فردوه ورموه بالحجارة حتى أدموا قدميه. ولما عرض عليه ملك الجبال أن يهلكهم قال: «بل أرجو أن يُخرج الله من أصلابهم من يعبد الله وحده لا يشرك به شيئًا».', 'البخاري ومسلم، ودار الإفتاء المصرية', [46, 29]],
    ['الإسراء والمعراج', 'قبل الهجرة', 'أسرى الله به ليلًا من المسجد الحرام إلى المسجد الأقصى، ثم عُرج به إلى السماوات، وفُرضت الصلوات الخمس. واختلف العلماء في تاريخ هذه الليلة.', 'البخاري ومسلم', [17, 1]],
    ['بيعتا العقبة', 'قبل الهجرة', 'عرض النبي ﷺ دعوته على القبائل في الحج، فآمن به رجال من يثرب وبايعوه. وفي البيعة الثانية جاء ثلاثة وسبعون رجلًا وامرأتان، وبايعوه على أن ينصروه.', 'دار الإفتاء المصرية', null]
  ]],
  ['الهجرة وبناء المدينة', [
    ['الهجرة', 'بعد ١٣ سنة في مكة', 'هاجر ومعه أبو بكر رضي الله عنه، واختبآ في غار ثور. وقال أبو بكر: لو نظر أحدهم تحت قدميه لرآنا، فقال ﷺ: «ما ظنك باثنين الله ثالثهما؟».', 'البخاري ومسلم', [9, 40]],
    ['المسجد والمؤاخاة', 'السنة ١ هـ', 'بنى المسجد النبوي وعمل فيه بيده مع أصحابه، وآخى بين المهاجرين والأنصار، فتقاسموا البيوت والأموال.', 'البخاري ومسلم', [59, 9]],
    ['تحويل القبلة', 'السنة ٢ هـ', 'صلى المسلمون نحو بيت المقدس ستة عشر أو سبعة عشر شهرًا، ثم أمرهم الله أن يتوجهوا إلى الكعبة. وفي السنة نفسها فُرض صيام رمضان.', 'البخاري ومسلم', [2, 144]]
  ]],
  ['الغزوات والصلح', [
    ['بدر', '١٧ رمضان ٢ هـ', 'كان المسلمون ثلاثمائة وبضعة عشر رجلًا، والمشركون نحو ألف، فنصرهم الله. وسماه القرآن يوم الفرقان.', 'مسلم والبخاري', [3, 123]],
    ['أُحد', 'شوال ٣ هـ', 'أمر النبي ﷺ الرماة ألا يتركوا مكانهم، فلما نزل أكثرهم انقلبت المعركة، واستُشهد سبعون من المسلمين منهم عمه حمزة رضي الله عنه.', 'البخاري', [3, 152]],
    ['الخندق', '٥ هـ', 'اجتمعت الأحزاب على المدينة، فحفر المسلمون خندقًا حولها، وعمل فيه النبي ﷺ معهم. ثم أرسل الله على الأحزاب ريحًا فرجعوا خائبين.', 'البخاري ومسلم', [33, 9]],
    ['صلح الحديبية', '٦ هـ', 'خرج النبي ﷺ معتمرًا فمنعته قريش، فصالحهم على ترك الحرب والرجوع للعمرة في العام التالي. وسماه القرآن فتحًا مبينًا، ودخل بعده كثير من الناس في الإسلام.', 'البخاري', [48, 1]],
    ['خيبر ومؤتة', '٧ و٨ هـ', 'فتح الله خيبر على يد علي رضي الله عنه. وفي مؤتة استُشهد القادة الثلاثة: زيد بن حارثة، ثم جعفر بن أبي طالب، ثم عبد الله بن رواحة رضي الله عنهم.', 'البخاري', null],
    ['فتح مكة', 'رمضان ٨ هـ', 'دخل النبي ﷺ مكة في عشرة آلاف، وأزال الأصنام من حول الكعبة وهو يقرأ: ﴿جَاءَ الْحَقُّ وَزَهَقَ الْبَاطِلُ﴾. وأعطى أهلها الأمان.', 'البخاري ومسلم', [110, 1]],
    ['حنين', 'شوال ٨ هـ', 'أُعجب المسلمون بكثرتهم فتراجعوا أول الأمر، وثبت النبي ﷺ، ثم أنزل الله سكينته ونصرهم.', 'البخاري ومسلم', [9, 25]],
    ['تبوك', '٩ هـ', 'خرج النبي ﷺ في حر شديد وسفر بعيد، وسُمي الجيش جيش العسرة، وجهزه الصحابة بأموالهم. وهي آخر غزواته.', 'البخاري ومسلم', [9, 117]]
  ]],
  ['الوداع', [
    ['حجة الوداع', '١٠ هـ', 'حج النبي ﷺ حجته الوحيدة بعد الهجرة، وخطب الناس فقال: «إن دماءكم وأموالكم وأعراضكم بينكم حرام»، وأوصى بالنساء خيرًا.', 'البخاري ومسلم', [5, 3]],
    ['وفاته ﷺ', '١١ هـ', 'مرض النبي ﷺ ومات في بيت عائشة رضي الله عنها يوم الاثنين، وعمره ثلاث وستون سنة. والأرجح أنه يوم ١٢ ربيع الأول. ودُفن حيث مات، صلى الله عليه وسلم.', 'البخاري ومسلم، ودار الإفتاء المصرية (التاريخ)', [3, 144]]
  ]]
];
function seerahPage() {
  let n = 0;
  const next = store.get('seerah', 0), total = SEERAH.reduce((t, x) => t + x[1].length, 0);
  return h('div', { class: 'narrow stack' }, h('p', { class: 'muted' }, `${ar(total)} محطة من مولده ﷺ إلى وفاته. اضغط العنوان لتقرأ.`),
    SEERAH.map(([part, list]) => h('section', { class: 'stack', style: 'gap:12px' }, h('h2', {}, part), list.map(([title, when, text, src, ref]) => {
      const i = n++;
      return h('details', { class: 'panel group', open: i === next ? '' : null, ontoggle: e => e.currentTarget.open && store.set('seerah', i) }, h('summary', {}, h('span', { class: 'badge' }, ar(i + 1)), h('div', { class: 'grow' }, h('b', {}, title), h('small', { style: 'display:block' }, when))),
        h('div', { class: 'wish tale' }, h('p', {}, text), h('small', { style: 'display:block' }, `المصدر: ${src}`), h('div', { class: 'row', style: 'margin-top:12px' }, ref && h('a', { class: 'btn row', href: `#surah/${ref[0]}/${ref[1]}` }, 'الآية في المصحف'), h('button', { class: 'btn', onclick: () => share({ text: `${title} (${when})\n${text}\n(${src})` }) }, 'مشاركة'))));
    }))), h('p', { class: 'muted' }, 'النص ملخص بأسلوب التطبيق، والأحاديث في صحيحي البخاري ومسلم. وبعض التواريخ التفصيلية من كتب السيرة وفيها خلاف بين العلماء.'));
}

// ---------- التجويد: الأمثلة مواضع حقيقية في المصحف [السورة، الآية، من كلمة، إلى كلمة، النص للفحص] ----------
const TAJWEED = [
  ['النون الساكنة والتنوين', [
    ['الإظهار', 'تنطق النون واضحة بدون غنة زائدة، إذا جاء بعدها حرف من حروف الحلق: ء هـ ع ح غ خ.', [[106, 4, 6, 7, 'من خوف'], [112, 4, 4, 5, 'كفوا أحد'], [1, 7, 3, 3, 'أنعمت']]],
    ['الإدغام بغنة', 'تدخل النون في الحرف الذي بعدها مع غنة بمقدار حركتين. حروفه مجموعة في كلمة «ينمو».', [[99, 7, 1, 2, 'فمن يعمل'], [111, 5, 4, 5, 'من مسد'], [88, 2, 1, 2, 'وجوه يومئذ']]],
    ['الإدغام بغير غنة', 'تدخل النون في الحرف الذي بعدها بدون غنة، مع اللام والراء.', [[2, 5, 4, 5, 'من ربهم'], [101, 7, 3, 4, 'عيشة راضية'], [104, 1, 3, 4, 'همزة لمزة']]],
    ['استثناء من الإدغام', 'لو اجتمعت النون والواو أو الياء في كلمة واحدة تنطق النون واضحة. وهي أربع كلمات: الدنيا، بنيان، صنوان، قنوان.', [[61, 4, 10, 10, 'بنيان']]],
    ['الإقلاب', 'تنقلب النون ميمًا مع غنة بمقدار حركتين، إذا جاء بعدها حرف الباء. وعلامته في المصحف ميم صغيرة.', [[104, 4, 3, 3, 'لينبذن'], [98, 4, 7, 8, 'من بعد']]],
    ['الإخفاء', 'تنطق بين الإظهار والإدغام مع غنة بمقدار حركتين، مع باقي الحروف وعددها ١٥: ص ذ ث ك ج ش ق س د ط ز ف ت ض ظ.', [[113, 2, 1, 2, 'من شر'], [82, 11, 1, 2, 'كراما كاتبين']]]]],
  ['الميم الساكنة والغنة', [
    ['الإخفاء الشفوي', 'ميم ساكنة بعدها باء: تُخفى الميم مع غنة بمقدار حركتين.', [[105, 4, 1, 2, 'ترميهم بحجارة']]],
    ['الإدغام الشفوي', 'ميم ساكنة بعدها ميم: تصيران ميمًا واحدة مشددة مع الغنة.', [[106, 4, 2, 3, 'أطعمهم من']]],
    ['الإظهار الشفوي', 'ميم ساكنة بعدها أي حرف آخر: تنطق واضحة بدون غنة زائدة، وانتبه خصوصًا مع الواو والفاء.', [[109, 6, 1, 2, 'لكم دينكم'], [105, 1, 1, 2, 'ألم تر']]],
    ['النون والميم المشددتان', 'فيهما غنة بمقدار حركتين دائمًا.', [[108, 1, 1, 1, 'إنا'], [78, 1, 1, 1, 'عم'], [114, 6, 2, 2, 'الجنة']]]]],
  ['القلقلة', [
    ['القلقلة الصغرى', 'اهتزاز خفيف للحرف الساكن في وسط الكلام. حروفها مجموعة في «قطب جد».', [[96, 1, 1, 1, 'اقرأ'], [106, 4, 2, 2, 'أطعمهم']]],
    ['القلقلة الكبرى', 'اهتزاز أوضح عند الوقف على كلمة آخرها حرف قلقلة.', [[112, 1, 4, 4, 'أحد'], [113, 1, 4, 4, 'الفلق']]]]],
  ['المدود', [
    ['المد الطبيعي', 'حركتان. ألف قبلها فتحة، أو واو ساكنة قبلها ضمة، أو ياء ساكنة قبلها كسرة، وليس بعدها همزة ولا سكون.', [[110, 3, 7, 7, 'كان'], [2, 8, 4, 4, 'يقول'], [2, 11, 2, 2, 'قيل']]],
    ['المد المتصل', '٤ أو ٥ حركات. حرف المد وبعده همزة في نفس الكلمة.', [[110, 1, 2, 2, 'جاء'], [2, 5, 1, 1, 'أولئك']]],
    ['المد المنفصل', '٤ أو ٥ حركات في رواية حفص المشهورة. حرف المد في آخر كلمة والهمزة في أول الكلمة التي بعدها.', [[108, 1, 1, 2, 'إنا أعطيناك'], [109, 1, 2, 2, 'يا أيها']]],
    ['المد اللازم', '٦ حركات. حرف المد وبعده سكون أصلي أو حرف مشدد، ومنه بعض الحروف في أوائل السور.', [[1, 7, 9, 9, 'الضالين'], [69, 1, 1, 1, 'الحاقة'], [2, 1, 1, 1, 'الم']]],
    ['المد العارض للسكون', '٢ أو ٤ أو ٦ حركات عند الوقف على كلمة قبل آخرها حرف مد. اختر مقدارًا واحدًا واثبت عليه.', [[1, 2, 4, 4, 'العالمين']]],
    ['مد اللين', '٢ أو ٤ أو ٦ حركات عند الوقف، في الواو والياء الساكنتين وقبلهما فتحة.', [[106, 1, 2, 2, 'قريش'], [106, 3, 4, 4, 'البيت']]],
    ['مد البدل', 'حركتان. همزة بعدها حرف مد.', [[103, 3, 3, 3, 'آمنوا']]]]],
  ['التفخيم والترقيق', [
    ['لام لفظ الجلالة', 'تُفخَّم بعد الفتح أو الضم، وتُرقَّق بعد الكسر.', [[112, 1, 2, 3, 'هو الله'], [1, 1, 1, 2, 'بسم الله']]],
    ['الراء المفخمة', 'إذا كانت مفتوحة أو مضمومة، أو ساكنة وقبلها فتح أو ضم.', [[1, 2, 3, 3, 'رب'], [110, 1, 3, 3, 'نصر']]],
    ['الراء المرققة', 'إذا كانت مكسورة، أو ساكنة وقبلها كسر أصلي وليس بعدها حرف استعلاء.', [[113, 2, 2, 2, 'شر'], [89, 10, 1, 1, 'وفرعون']]]]],
  ['اللام الشمسية والقمرية', [
    ['اللام القمرية', 'تنطق لام «ال» واضحة، مثل: القمر.', [[91, 2, 1, 1, 'والقمر']]],
    ['اللام الشمسية', 'لا تنطق لام «ال»، ويُشدَّد الحرف الذي بعدها، مثل: الشمس.', [[91, 1, 1, 1, 'والشمس']]]]]
];
const WAQF = [['\u06D8', 'وقف لازم: قف هنا'], ['\u06D7', 'الوقف أفضل من الوصل'], ['\u06DA', 'يجوز الوقف ويجوز الوصل'], ['\u06D6', 'الوصل أفضل من الوقف'], ['\u06D9', 'لا تقف هنا'], ['\u06DB', 'تأتي مرتين: قف على واحدة منهما فقط']];
// كلمات الآية بدون البسملة التي تسبق الآية الأولى
async function ayahWords(s, k) {
  const w = (await get(`surah/${s}/quran-uthmani`)).ayahs[k - 1].text.replace(/\uFEFF/g, '').trim().split(/\s+/);
  return k === 1 && s !== 1 && s !== 9 && w.length > 4 && plain(w[0]) === 'بسم' ? w.slice(4) : w;
}
const tajweedPage = () => lazy(async () => {
  const names = await get('surah'), words = {};
  for (const [, rules] of TAJWEED) for (const [, , list] of rules) for (const [s, k] of list) words[s + ':' + k] ||= await ayahWords(s, k);
  return h('div', { class: 'narrow stack' }, h('div', { class: 'panel pad' }, h('p', {}, 'الأحكام على رواية حفص عن عاصم. الكلمة الملونة هي مكان الحكم، واضغط «استمع» لتسمعها من القارئ.'), h('p', { class: 'muted', style: 'margin-top:8px' }, 'الحركة مقدار نطق حرف واحد متحرك. والتجويد يُؤخذ بالسماع، فاقرأ على شيخ متقن كلما أمكنك.')),
    TAJWEED.map(([part, rules]) => h('section', { class: 'stack', style: 'gap:12px' }, h('h2', {}, part), rules.map(([name, text, list]) => h('details', { class: 'panel group' }, h('summary', {}, h('b', { class: 'grow' }, name)), h('div', { class: 'wish tale' }, h('p', {}, text), list.map(([s, k, a, b]) => {
      const w = words[s + ':' + k], from = Math.max(0, a - 4), to = Math.min(w.length, b + 3);
      return h('div', { class: 'example' }, h('p', { class: 'verse' }, from > 0 && '… ', w.slice(from, a - 1).join(' '), ' ', h('mark', {}, w.slice(a - 1, b).join(' ')), ' ', w.slice(b, to).join(' '), to < w.length && ' …'), h('div', { class: 'row' }, h('small', { class: 'grow' }, `${bareName(names[s - 1].name)}، ${ar(k)}`), h('button', { class: 'btn', onclick: () => play(s, k, k, 1, 1, k, true) }, 'استمع')));
    })))))),
    h('section', { class: 'stack', style: 'gap:12px' }, h('h2', {}, 'علامات الوقف في المصحف'), h('div', { class: 'panel', style: 'padding:4px 18px' }, WAQF.map(([c, text]) => h('div', { class: 'line' }, h('span', { class: 'waqf' }, '\u25CC' + c), h('span', { class: 'grow' }, text))))),
    h('p', { class: 'muted' }, 'المراجع: تحفة الأطفال وشروحها، والرائد الفريد في علم التجويد. ومقدار المدود من طريق الشاطبية، وقد تسمع القارئ يقصر المنفصل أو يطيله.'));
});

// ---------- خطة الحفظ والمراجعة ----------
const REVIEW = [1, 3, 7, 15, 30, 60];
const daysAfter = (d, n) => dayKey(noon(d, n));
const hifz = {
  get data() { return store.get('hifz', null); },
  save(v) { store.set('hifz', v); alerts.refresh(); render(); },
  part: x => [x.next, Math.min(x.total, x.next + x.per - 1)],
  due: (x, key = dayKey(new Date())) => x.done.filter(p => p.due <= key),
  // نص التنبيه ليوم معين
  notice(day) { const x = this.data; if (!x) return ''; const n = this.due(x, dayKey(day)).length, [a, b] = this.part(x); return [x.over ? '' : `${bareName(x.name)} من ${ar(a)} إلى ${ar(b)}`, n ? `المراجعة: ${ar(n)}` : ''].filter(Boolean).join('، '); }
};
const hifzEntry = entry => { const x = hifz.data; if (!x) return false; const n = hifz.due(x).length, did = x.last === dayKey(new Date()); return entry('tahfeez', '#hifz', 'خطة الحفظ', n ? `عندك مراجعة: ${ar(n)}` : did || x.over ? 'أتممت ورد اليوم' : hifz.notice(new Date())); };
const hifzPage = () => lazy(async () => {
  const list = await get('surah'), x = hifz.data, today = new Date(), key = dayKey(today);
  if (!x) {
    let dir = -1;
    const pick = h('select', { class: 'input' }, list.map(s => h('option', { value: s.number, selected: s.number === 114 ? '' : null }, bareName(s.name)))), per = stepper(5, 1, 40, v => ayahCount(v).replace(/^١ آية$/, 'آية واحدة').replace(/^٢ آية$/, 'آيتان'));
    const start = () => { const s = list[pick.value - 1]; hifz.save({ n: s.number, name: s.name, total: s.numberOfAyahs, next: 1, per: per.get(), dir, done: [], last: '' }); };
    return h('div', { class: 'split' }, h('div', { class: 'stack' }, h('label', { class: 'field' }, h('span', {}, 'ابدأ من سورة'), pick), h('div', { class: 'field' }, h('span', {}, 'وبعدها'), segment([[-1, 'السورة التي قبلها'], [1, 'السورة التي بعدها']], dir, v => dir = v)), h('p', { class: 'muted' }, 'أغلب الناس يبدؤون من سورة الناس ويرجعون سورة سورة.')),
      h('div', { class: 'stack' }, h('div', { class: 'panel pad' }, h('h2', { style: 'margin-bottom:12px' }, 'تحفظ كل يوم'), per), h('button', { class: 'btn solid wide', onclick: start }, 'ابدأ الخطة'), h('p', { class: 'muted' }, 'كل ما تحفظه يرجع لك للمراجعة بعد يوم، ثم ٣ أيام، ثم أسبوع، ثم أسبوعين، ثم شهر، ثم شهرين.')));
  }
  const [a, b] = hifz.part(x), did = x.last === key && !x.extra, due = hifz.due(x), range = (p, q) => p === q ? `آية ${ar(p)}` : `من آية ${ar(p)} إلى ${ar(q)}`;
  const learned = () => {
    const y = { ...x, done: [...x.done, { n: x.n, name: x.name, a, b, step: 0, due: daysAfter(today, REVIEW[0]) }], last: key, extra: false, next: b + 1 };
    if (y.next > x.total) { const s = list[x.n - 1 + x.dir]; if (s) Object.assign(y, { n: s.number, name: s.name, total: s.numberOfAyahs, next: 1 }); else { y.over = true; y.next = x.total; } }
    hifz.save(y); toast('ثبتك الله. ستراجعه غدًا');
  };
  const mark = (p, ok) => { const step = ok ? Math.min(REVIEW.length - 1, p.step + 1) : 0; hifz.save({ ...x, done: x.done.map(q => q === p ? { ...p, step, due: daysAfter(today, REVIEW[step]) } : q) }); };
  const buttons = (n, p, q) => h('div', { class: 'row' }, h('button', { class: 'btn grow', onclick: () => play(n, p, q, 3, 3) }, 'استمع وكرر'), h('a', { class: 'btn grow row', style: 'justify-content:center', href: `#record/${n}/${p}` }, 'سمّع لنفسك'));
  const total = x.done.reduce((t, p) => t + p.b - p.a + 1, 0);
  return h('div', { class: 'narrow stack' },
    h('div', { class: 'panel pad stack', style: 'gap:14px' }, x.over ? h('h2', {}, 'أتممت الخطة، تقبل الله منك') : did ? [h('div', {}, h('small', {}, 'ورد اليوم'), h('h2', {}, 'أتممته، بارك الله فيك')), h('button', { class: 'btn', onclick: () => hifz.save({ ...x, extra: true }) }, 'خذ وردًا آخر الآن')]
      : [h('div', {}, h('small', {}, 'ورد اليوم'), h('h2', { class: 'sura-title' }, x.name), h('p', {}, range(a, b))), buttons(x.n, a, b), h('a', { class: 'btn wide row', style: 'justify-content:center', href: `#surah/${x.n}/${a}` }, 'افتحه في المصحف'), h('button', { class: 'btn solid wide', onclick: learned }, 'حفظته')], h('div', {}, h('small', {}, `${bareName(x.name)}: ${ar(x.over ? x.total : x.next - 1)} من ${ar(x.total)}. حفظت في الخطة كلها ${ar(total)}`), meter((x.over ? x.total : x.next - 1) / x.total))),
    h('section', { class: 'stack', style: 'gap:12px' }, h('h2', {}, due.length ? `مراجعة اليوم: ${ar(due.length)}` : 'لا توجد مراجعة اليوم'), due.map(p => h('div', { class: 'panel pad stack', style: 'gap:12px' }, h('div', {}, h('b', { class: 'sura-title' }, p.name), h('small', { style: 'display:block' }, range(p.a, p.b))), buttons(p.n, p.a, p.b), h('div', { class: 'row' }, h('button', { class: 'btn grow', onclick: () => mark(p, false) }, 'نسيته'), h('button', { class: 'btn solid grow', onclick: () => mark(p, true) }, 'راجعته'))))),
    h('div', { class: 'panel', style: 'padding:4px 18px' }, switchLine('تذكير يومي', alerts.state.hifz, v => alerts.set({ hifz: v })), h('label', { class: 'line' }, 'وقت التذكير', h('input', { class: 'input time', type: 'time', value: alerts.state.hifzTime, onchange: e => e.target.value && alerts.set({ hifzTime: e.target.value }) })),
      h('div', { class: 'line' }, 'آيات كل يوم', stepper(x.per, 1, 40, ar, v => { const y = { ...hifz.data, per: v }; store.set('hifz', y); })), h('button', { class: 'line pin', onclick: () => confirm('ستُحذف الخطة وسجل المراجعة. هل تبدأ خطة جديدة؟') && hifz.save(null) }, 'ابدأ خطة جديدة', art(ui('reset', 20)))));
});

// ---------- تسجيل التلاوة: يبقى في ذاكرة الهاتف حتى تخرج من الصفحة ولا يُرسل لأحد ----------
function recordPage(n, _, k) {
  return lazy(async () => {
    const list = await get('surah'); n = Math.min(114, Math.max(1, n || 1)); k = Math.min(list[n - 1].numberOfAyahs, Math.max(1, k || 1));
    const mine = new Audio(), takes = {}; let rec = null, stream = null, hidden = true, gone = false, turn = 0;
    const text = h('p', { class: 'verse' }), box = h('div', { class: 'stack', style: 'gap:12px' }), info = h('p', { class: 'muted', role: 'status', style: 'text-align:center' });
    const key = () => `${n}:${k}`, quiet = () => { turn++; mine.pause(); stopAudio(); };
    const close = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
    cleanup.push(() => { gone = true; rec?.state === 'recording' && rec.stop(); close(); mine.pause(); Object.values(takes).forEach(URL.revokeObjectURL); });
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('التسجيل غير متاح على هذا الجهاز');
      quiet();
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast(e.name === 'NotFoundError' ? 'لا يوجد ميكروفون على هذا الجهاز' : 'اسمح لمذكر باستخدام الميكروفون ثم حاول مرة أخرى'); }
      if (gone) return close();
      const at = key(), parts = []; rec = new MediaRecorder(stream);
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      rec.onstop = () => { close(); rec = null; if (gone || !parts.length) return; if (takes[at]) URL.revokeObjectURL(takes[at]); takes[at] = URL.createObjectURL(new Blob(parts, { type: parts[0].type })); draw(); };
      rec.start(); draw();
    };
    const hear = () => new Promise(ok => { mine.src = takes[key()]; mine.onended = () => ok(true); mine.onerror = () => { toast('تعذر تشغيل التسجيل'); ok(false); }; mine.play().catch(() => ok(false)); });
    const compare = async () => { quiet(); const my = turn; info.textContent = 'القارئ…'; const done = await play(n, k, k, 1, 1, k, true); if (gone || my !== turn) return; if (done) { info.textContent = 'أنت…'; await hear(); } if (!gone && my === turn) info.textContent = ''; };
    const go = d => { if (rec) return toast('أوقف التسجيل أولًا'); k = Math.min(list[n - 1].numberOfAyahs, Math.max(1, k + d)); quiet(); show(); };
    const draw = () => {
      const on = !!rec, have = takes[key()];
      info.textContent = on ? 'جاري التسجيل، اقرأ الآية' : have ? 'استمع لتسجيلك وقارنه بالقارئ' : 'اضغط «سجّل» واقرأ الآية';
      box.replaceChildren(...[h('button', { class: 'btn solid wide row rec' + (on ? ' on' : ''), style: 'justify-content:center', onclick: () => on ? rec.stop() : start() }, art(ui(on ? 'stop' : 'mic', 22)), on ? 'أوقف التسجيل' : have ? 'سجّل من جديد' : 'سجّل'),
        !on && h('div', { class: 'row' }, h('button', { class: 'btn grow', onclick: () => { quiet(); play(n, k, k, 1, 1, k, true); } }, 'اسمع القارئ'), have && h('button', { class: 'btn grow', onclick: () => { quiet(); hear(); } }, 'اسمع تسجيلك')),
        !on && have && h('button', { class: 'btn wide', onclick: compare }, 'القارئ ثم أنت')].filter(Boolean));
    };
    const eye = h('button', { class: 'btn', onclick: () => { hidden = !hidden; veil(); } }), veil = () => { text.classList.toggle('veil', hidden); eye.textContent = hidden ? 'أظهر الآية' : 'أخفِ الآية'; };
    const title = h('b', { class: 'sura-title grow', style: 'text-align:center;font-size:22px' });
    const show = async () => { const at = key(); title.textContent = `${list[n - 1].name}، ${ar(k)}`; const w = await ayahWords(n, k); if (at === key()) { text.textContent = w.join(' '); draw(); } };
    const pick = h('select', { class: 'input', 'aria-label': 'السورة', onchange: e => { if (rec) { e.target.value = n; return toast('أوقف التسجيل أولًا'); } n = Number(e.target.value); k = 1; quiet(); show(); } }, list.map(s => h('option', { value: s.number, selected: s.number === n ? '' : null }, bareName(s.name))));
    veil(); await show();
    return h('div', { class: 'narrow stack' }, pick, h('div', { class: 'panel pad' }, h('div', { class: 'row' }, round('back', 'الآية السابقة', () => go(-1)), title, round('next', 'الآية التالية', () => go(1))), text, h('div', { style: 'text-align:center' }, eye)), box, info,
      h('p', { class: 'muted' }, 'تسجيلك يبقى على هاتفك فقط، ويُحذف عندما تخرج من هذه الصفحة. ولا يحكم التطبيق على صحة القراءة، فاستمع وقارن بنفسك، والأفضل أن تقرأ على شيخ.'));
  });
}
