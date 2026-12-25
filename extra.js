// الأطفال، والإحصائيات، والمناسبات، ومؤقت النوم، والأهداف اليومية، والسجود، والختمة الجماعية
// ---------- سجل يومي للإحصائيات: {اليوم: {pages, dhikr}} ----------
const daily = {
  all: store.get('log', {}), timer: 0,
  add(kind, n = 1) { const k = dayKey(new Date()), d = this.all[k] ||= {}; d[kind] = Math.max(0, (d[kind] || 0) + n); clearTimeout(this.timer); this.timer = setTimeout(() => this.save(), 400); },
  save() { clearTimeout(this.timer); store.set('log', this.all); },
  get(d) { return this.all[dayKey(d)] || {}; }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) daily.save(); });
function statsPage() {
  const now = new Date(), box = h('div', { class: 'stack' }); let back = 0;
  const draw = () => {
    const first = new Date(now.getFullYear(), now.getMonth() - back, 1, 12), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), list = Array.from({ length: days }, (_, i) => noon(first, i)), past = list.filter(d => d <= noon(now));
    const pray = list.map(d => prayed.get(d).length), pages = list.map(d => daily.get(d).pages || 0), dhikr = list.map(d => daily.get(d).dhikr || 0), sum = a => a.reduce((x, y) => x + y, 0);
    const chart = (title, values, unit, top) => { const max = Math.max(top || 0, ...values, 1), total = sum(values), best = values.indexOf(Math.max(...values));
      return h('div', { class: 'panel pad' }, h('div', { class: 'row' }, h('h2', { class: 'grow' }, title), h('b', { class: 'sum' }, ar(total))), h('div', { class: 'bars', role: 'img', 'aria-label': `${title}: ${ar(total)} ${unit}` }, values.map((v, i) => h('i', { class: v ? 'on' : '', title: `${ar(i + 1)}: ${ar(v)}`, style: `height:${v ? Math.max(6, v / max * 100) : 3}%` }))),
        h('div', { class: 'row axis' }, h('small', { class: 'grow' }, ar(1)), h('small', {}, ar(days))), h('p', { class: 'muted' }, total ? `أفضل يوم: ${ar(best + 1)}، ${ar(values[best])} ${unit}` : 'لا يوجد تسجيل في هذا الشهر.')); };
    box.replaceChildren(h('div', { class: 'row month' }, round('back', 'الشهر السابق', () => { back++; draw(); }), h('h2', { class: 'grow' }, dateText(first, { month: 'long', year: 'numeric' })), h('button', { class: 'round', 'aria-label': 'الشهر التالي', disabled: back ? null : '', html: ui('next'), onclick: () => { back--; draw(); } })),
      h('div', { class: 'trio' }, [['الصلوات', `${ar(sum(pray))} من ${ar(past.length * 5)}`], ['أيام كاملة', ar(pray.filter(x => x === 5).length)], ['صفحات الورد', ar(sum(pages))]].map(([t, v]) => h('div', { class: 'panel' }, h('b', {}, v), h('small', {}, t)))),
      h('div', { class: 'split' }, chart('الصلوات', pray, 'صلوات', 5), h('div', { class: 'stack' }, chart('صفحات الختمة', pages, 'صفحة'), chart('الأذكار والتسبيح', dhikr, 'مرة'))),
      h('p', { class: 'muted' }, 'تُحسب من «صلواتي» والختمة والأذكار والسبحة، وتبقى على جهازك فقط.'));
  };
  draw(); return box;
}

// ---------- الأهداف اليومية ----------
const GOALS = [['أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', 100, '«إني لأستغفر الله في اليوم مائة مرة» (مسلم)'], ['اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ', 100, '«من صلى علي واحدة صلى الله عليه عشرًا» (مسلم)'], ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 100, 'من قالها مائة مرة حُطّت خطاياه (البخاري ومسلم)'], ['لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', 100, 'البخاري ومسلم'], ['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 50, 'كنز من كنوز الجنة (البخاري ومسلم)']];
const goals = { get() { const g = store.get('goals', {}); return g.day === dayKey(new Date()) ? g : { ...g, day: dayKey(new Date()), n: {} }; }, target: i => store.get('goals', {}).to?.[i] ?? GOALS[i][1] };
function goalsPage() {
  const box = h('div', { class: 'narrow stack', style: 'gap:14px' });
  const draw = () => box.replaceChildren(...GOALS.map(([text, , why], i) => {
    const need = goals.target(i), num = h('b'), bar = h('div'), tap = h('button', { class: 'btn solid grow big-tap' });
    const show = () => { const n = goals.get().n[i] || 0; num.textContent = `${ar(n)} من ${ar(need)}`; bar.replaceChildren(meter(Math.min(1, n / need))); tap.textContent = n >= need ? 'اكتمل الهدف، زد إن شئت' : 'اضغط مع كل ذكر'; };
    tap.onclick = () => { const g = goals.get(), n = (g.n[i] || 0) + 1; g.n[i] = n; store.set('goals', g); daily.add('dhikr'); navigator.vibrate?.(n === need ? [120, 80, 120] : n % 33 === 0 ? 90 : 20); if (n === need) toast('اكتمل هدف اليوم، تقبل الله'); show(); }; show();
    return h('div', { class: 'panel pad' }, h('p', { class: 'arabic', style: 'text-align:start;margin:0' }, text), h('small', {}, why), h('div', { class: 'row', style: 'margin:12px 0 10px' }, h('span', { class: 'grow' }, num), h('small', {}, 'الهدف'), h('select', { class: 'input goal', 'aria-label': 'الهدف اليومي', onchange: e => { const g = goals.get(); g.to = { ...g.to, [i]: Number(e.target.value) }; store.set('goals', g); draw(); } }, [33, 50, 100, 300, 500, 1000].map(v => h('option', { value: v, selected: v === need ? '' : null }, ar(v))))), bar, h('div', { class: 'row', style: 'margin-top:14px' }, tap));
  }), h('p', { class: 'muted' }, 'العد يبدأ من جديد كل يوم. الهاتف يهتز عند كل ٣٣ وعند اكتمال الهدف.'));
  draw(); return box;
}

// ---------- مؤقت النوم ----------
const sleep = { at: 0, check() { if (this.at && Date.now() >= this.at) { this.at = 0; stopAudio(); } } };
function sleepBox() {
  const box = $('#ayah'), left = sleep.at ? Math.max(1, Math.round((sleep.at - Date.now()) / 60000)) : 0, set = m => { sleep.at = m ? Date.now() + m * 60000 : 0; box.close(); toast(m ? `تتوقف التلاوة بعد ${ar(m)} دقيقة، وتنتقل إلى السورة التالية حتى ذلك الوقت` : 'أُلغي مؤقت النوم'); };
  box.replaceChildren(h('div', { class: 'row' }, h('h2', { class: 'grow' }, 'مؤقت النوم'), round('close', 'إغلاق', () => box.close())), h('p', { class: 'muted', style: 'margin:10px 0' }, left ? `باقي ${ar(left)} دقيقة تقريبًا.` : 'اختر متى تتوقف التلاوة وحدها.'),
    h('div', { class: 'times-pick' }, [10, 15, 30, 45, 60, 90].map(m => h('button', { class: 'btn', onclick: () => set(m) }, `${ar(m)} دقيقة`))), h('div', { class: 'row' }, left ? h('button', { class: 'btn wide', onclick: () => set(0) }, 'إلغاء المؤقت') : h('span')));
  box.showModal();
}

// ---------- المناسبات: [شهر، يوم، الاسم، نص التهنئة، تنبيه] ----------
const OCCASIONS = [
  [1, 1, 'رأس السنة الهجرية', 'كل عام وأنتم بخير، جعلها الله سنة خير وبركة'], [3, 12, 'المولد النبوي الشريف', 'كل عام وأنتم بخير، اللهم صلِّ وسلم على سيدنا محمد'], [7, 27, 'ذكرى الإسراء والمعراج', 'كل عام وأنتم بخير، تقبل الله منا ومنكم'], [8, 15, 'النصف من شعبان', 'كل عام وأنتم بخير، بلّغنا الله وإياكم رمضان'],
  [9, 1, 'شهر رمضان', 'رمضان كريم، تقبل الله منا ومنكم الصيام والقيام'], [9, 21, 'العشر الأواخر من رمضان', 'بلّغنا الله وإياكم ليلة القدر'], [10, 1, 'عيد الفطر المبارك', 'عيد سعيد، تقبل الله منا ومنكم'], [12, 9, 'يوم عرفة', 'تقبل الله منا ومنكم صالح الأعمال'], [12, 10, 'عيد الأضحى المبارك', 'عيد أضحى مبارك، تقبل الله منا ومنكم']
];
const occasionOn = d => { const x = hijri(d); return OCCASIONS.find(o => o[0] === x.month && o[1] === x.day); };
function occasionsPage() {
  const now = new Date(), next = []; for (let i = 0; i < 370 && next.length < OCCASIONS.length; i++) { const o = occasionOn(noon(now, i)); if (o && !next.some(x => x[0] === o)) next.push([o, noon(now, i), i]); }
  const name = h('input', { class: 'input', placeholder: 'اسمك على الصورة (اختياري)', maxlength: 40, value: store.get('greet', ''), 'aria-label': 'اسمك على الصورة', onchange: e => store.set('greet', e.target.value.trim()) });
  return h('div', { class: 'split' }, h('div', { class: 'stack' }, h('div', { class: 'panel', style: 'padding:4px 18px' }, switchLine('تنبيه صباح كل مناسبة', alerts.state.occasions, v => alerts.set({ occasions: v }))), name,
    h('p', { class: 'muted' }, 'التهنئة بمواسم الخير مستحبة (دار الإفتاء المصرية). المواعيد محسوبة بتقويم أم القرى، والعبرة بإعلان الرؤية.')),
  h('div', { class: 'panel pad' }, next.map(([o, d, i]) => h('div', { class: 'line' }, h('div', { class: 'grow' }, h('b', {}, o[2]), h('small', { style: 'display:block' }, `${i === 0 ? 'اليوم' : i === 1 ? 'غدًا' : 'بعد ' + daysText(i)}، ${dateText(d, { day: 'numeric', month: 'long' })}`)),
    h('button', { class: 'btn', onclick: () => { const who = name.value.trim(); store.set('greet', who); shareAyahPicture(tr(o[3]), who ? `${tr(o[2])}، ${who}` : tr(o[2])).then(() => $('#ayah').showModal()).catch(() => toast('تعذر رسم الصورة')); } }, 'صورة تهنئة')))));
}

// ---------- السجود ----------
const SAJDA = [[7, 206], [13, 15], [16, 50], [17, 109], [19, 58], [22, 18], [22, 77], [25, 60], [27, 26], [32, 15], [38, 24], [41, 38], [53, 62], [84, 21], [96, 19]];
const isSajda = (n, k) => SAJDA.some(x => x[0] === n && x[1] === k);
const SAJDA_DUA = 'سَجَدَ وَجْهِيَ لِلَّذِي خَلَقَهُ وَشَقَّ سَمْعَهُ وَبَصَرَهُ بِحَوْلِهِ وَقُوَّتِهِ';
const sujudPage = () => lazy(async () => {
  const list = await get('surah'); let tab = 'sahw'; const box = h('div');
  const views = {
    sahw: () => [h('div', { class: 'panel pad' }, h('h2', {}, 'متى تسجد للسهو؟'), [['شككت في عدد الركعات', 'ابنِ على الأقل، فمن شك أصلى ثلاثًا أم أربعًا اعتبرها ثلاثًا، وأتِ بركعة ثم اسجد للسهو: «فليطرح الشك وليبنِ على ما استيقن، ثم يسجد سجدتين قبل أن يسلم» (مسلم).'], ['نسيت التشهد الأوسط', 'أكمل صلاتك واسجد للسهو، كما فعل النبي ﷺ حين قام من اثنتين ولم يجلس (البخاري).'], ['زدت في الصلاة سهوًا', 'اسجد للسهو سجدتين.']].map(([t, d]) => h('div', { class: 'wish' }, h('b', {}, t), h('p', { class: 'muted' }, d)))),
      h('div', { class: 'panel pad' }, h('h2', {}, 'كيف تسجد؟'), h('p', {}, 'سجدتان في آخر الصلاة، تقول فيهما: سبحان ربي الأعلى، ثم تسلّم. يجوز قبل السلام أو بعده، وبين المذاهب خلاف في الأفضل.'), h('p', { class: 'muted', style: 'margin-top:10px' }, 'سجود السهو سنة لجبر الزيادة والنقص. من ترك ركنًا كالركوع يأتي به أو بركعة بدلًا منه. ومن كثر عليه الشك لا يلتفت إليه. المصدر: أمناء الفتوى بدار الإفتاء المصرية كما نشرت «صدى البلد»، وموقع «العين».'))],
    tilawa: () => [h('div', { class: 'panel pad' }, h('h2', {}, 'سجود التلاوة'), h('p', {}, 'إذا قرأت آية سجدة فاسجد سجدة واحدة وقل:'), h('p', { class: 'arabic' }, SAJDA_DUA), h('small', {}, 'الترمذي، وقال: حسن صحيح')), h('div', { class: 'panel pad' }, h('h2', {}, 'مواضع السجود في المصحف'), SAJDA.map(([n, k]) => h('a', { class: 'line', href: `#surah/${n}/${k}` }, `${list[n - 1].name}، آية ${ar(k)}`, art(ui('next', 20)))))]
  };
  const draw = () => box.replaceChildren(h('div', { class: 'stack', style: 'gap:14px' }, views[tab]())); draw();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, segment([['sahw', 'سجود السهو'], ['tilawa', 'سجود التلاوة']], tab, v => { tab = v; draw(); }), box);
});

// ---------- الختمة الجماعية ----------
const group = () => store.get('group', null);
function groupPage() {
  const g = group();
  if (!g) {
    const name = h('input', { class: 'input', placeholder: 'مثلًا: ختمة العائلة', maxlength: 50 }), who = h('textarea', { class: 'input', rows: 6, placeholder: 'اكتب كل اسم في سطر' });
    return h('div', { class: 'narrow stack' }, h('label', { class: 'field' }, h('span', {}, 'اسم الختمة'), name), h('label', { class: 'field' }, h('span', {}, 'المشاركون'), who),
      h('button', { class: 'btn solid wide', onclick: () => { const people = [...new Set(who.value.split('\n').map(x => x.trim().slice(0, 40)).filter(Boolean))].slice(0, 30); if (people.length < 2) return toast('اكتب اسمين على الأقل، كل اسم في سطر'); store.set('group', { name: name.value.trim() || 'ختمة جماعية', people, juz: Array.from({ length: 30 }, (_, i) => Math.floor(i * people.length / 30)), done: [] }); render(); } }, 'قسّم الأجزاء'),
      h('p', { class: 'muted' }, 'يقسم التطبيق الأجزاء الثلاثين على الأسماء بالتساوي، ثم ترسل القائمة لهم على واتساب.'));
  }
  const save = x => { store.set('group', x); render(); }, count = g.done.length, juzText = l => l.length === 1 ? `الجزء ${ar(l[0])}` : l.length === l.at(-1) - l[0] + 1 ? `الأجزاء من ${ar(l[0])} إلى ${ar(l.at(-1))}` : 'الأجزاء ' + l.map(ar).join(' و');
  const text = `${g.name}\n\n${g.people.map((p, i) => { const l = g.juz.map((x, j) => x === i ? j + 1 : 0).filter(Boolean); return l.length ? `${l.every(j => g.done.includes(j)) ? '✅' : '▫️'} ${p}: ${juzText(l)}` : ''; }).filter(Boolean).join('\n')}\n\nتم ${ar(count)} من ${ar(30)} جزءًا. بارك الله فيكم.`;
  return h('div', { class: 'split' }, h('div', { class: 'stack' }, h('div', { class: 'panel pad result' }, h('h2', {}, g.name), h('b', { class: 'due' }, `${ar(count)} من ${ar(30)}`), meter(count / 30), count === 30 && h('p', { style: 'margin-top:12px' }, 'تمت الختمة، تقبل الله منكم')),
    h('button', { class: 'btn solid wide', onclick: () => share({ text }) }, 'أرسل القائمة للمجموعة'), h('button', { class: 'btn wide', onclick: () => confirm('ستُحذف هذه الختمة الجماعية. هل تكمل؟') && save(null) }, 'ختمة جماعية جديدة'), h('p', { class: 'muted' }, 'عندما يخبرك أحد أنه أتم جزءه، علّم عليه هنا وأرسل القائمة من جديد.')),
  h('div', { class: 'panel pad' }, g.juz.map((p, i) => { const on = g.done.includes(i + 1); return h('div', { class: 'line juz' }, h('button', { class: 'round' + (on ? ' on' : ' off'), 'aria-pressed': String(on), 'aria-label': `الجزء ${ar(i + 1)}`, html: ui('check', 22), onclick: () => save({ ...g, done: on ? g.done.filter(x => x !== i + 1) : [...g.done, i + 1] }) }), h('b', { class: 'grow' }, `الجزء ${ar(i + 1)}`),
    h('select', { class: 'input goal', 'aria-label': `قارئ الجزء ${ar(i + 1)}`, onchange: e => { const juz = [...g.juz]; juz[i] = Number(e.target.value); save({ ...g, juz }); } }, g.people.map((x, j) => h('option', { value: j, selected: j === p ? '' : null }, x)))); })));
}

// ---------- ركن الأطفال: [الاسم، القصة، ماذا نتعلم، الآيات [سورة، من، إلى]] ----------
const STORIES = [
  ['آدم عليه السلام', 'خلق الله آدم، وعلّمه أسماء الأشياء كلها، وأمر الملائكة أن تسجد له فسجدوا، إلا إبليس تكبّر ورفض. سكن آدم وزوجه الجنة، وكان لهما أن يأكلا منها حيث شاءا إلا شجرة واحدة. وسوس لهما الشيطان فأكلا منها، ثم ندما ودعوا الله، فتاب الله على آدم.', 'إذا أخطأنا نتوب إلى الله، والله يحب التائبين.', [2, 30, 37]],
  ['نوح عليه السلام', 'دعا نوح قومه إلى عبادة الله زمنًا طويلًا، فلم يؤمن معه إلا قليل. أمره الله أن يصنع سفينة كبيرة، فكان قومه يسخرون منه كلما مروا به. ثم جاء الماء من السماء والأرض، وركب نوح والمؤمنون السفينة ومعهم من كل نوع زوجان، ونجّاهم الله.', 'نصبر على الخير ولا نهتم بمن يسخر منا.', [11, 36, 48]],
  ['إبراهيم عليه السلام', 'كان قوم إبراهيم يعبدون أصنامًا لا تنفع ولا تضر. كسّر إبراهيم الأصنام وترك كبيرها، ليفهموا أنها لا تستطيع أن تدافع عن نفسها. غضبوا وألقوه في النار، فقال الله: يا نار كوني بردًا وسلامًا على إبراهيم، فلم تؤذه.', 'نستعمل عقولنا، ونثق أن الله يحمينا.', [21, 51, 70]],
  ['إسماعيل عليه السلام', 'رأى إبراهيم في المنام أنه يذبح ابنه، فأخبره. قال الابن الصابر: يا أبت افعل ما تؤمر. فلما أطاعا أمر الله، ناداه الله أنه قد صدّق الرؤيا، وفداه بذبح عظيم.', 'طاعة الله وبر الوالدين طريق الفرج.', [37, 100, 107]],
  ['يوسف عليه السلام', 'رأى يوسف وهو صغير أحد عشر كوكبًا والشمس والقمر ساجدين له. غار منه إخوته وألقوه في البئر، فأخذه مسافرون إلى مصر. صبر يوسف على السجن وفسّر رؤيا الملك، حتى صار مسؤولًا عن خزائن مصر. ولما جاءه إخوته سامحهم وقال: لا تثريب عليكم اليوم.', 'الصبر آخره فرج، والقوي هو من يسامح.', [12, 4, 100]],
  ['أيوب عليه السلام', 'مرض أيوب وتعب كثيرًا، فصبر ونادى ربه: أني مسني الضر وأنت أرحم الراحمين. استجاب الله له، وكشف ما به من ضر، وردّ إليه أهله ومثلهم معهم.', 'عند المرض نصبر وندعو الله.', [21, 83, 84]],
  ['موسى عليه السلام', 'خافت أم موسى عليه من فرعون، فأوحى الله إليها أن تلقيه في اليم، ووعدها أن يرده إليها. التقطه آل فرعون، ولم يقبل الرضاعة إلا من أمه، فعاد إليها. ولما كبر أرسله الله إلى فرعون، ثم نجّاه ومن معه حين انفلق لهم البحر.', 'وعد الله حق، ولا نخاف والله معنا.', [28, 7, 13]],
  ['سليمان عليه السلام', 'علّم الله سليمان كلام الطير. ومرّ بجيشه يومًا على وادي النمل، فسمع نملة تقول: يا أيها النمل ادخلوا مساكنكم. فتبسم سليمان من قولها، وشكر الله على نعمته.', 'نرحم الحيوانات الصغيرة، ونشكر الله على النعم.', [27, 16, 19]],
  ['يونس عليه السلام', 'ركب يونس السفينة، ثم التقمه الحوت. وفي الظلمات نادى ربه: لا إله إلا أنت سبحانك إني كنت من الظالمين. فاستجاب الله له ونجّاه من الغم، ثم آمن به قومه كلهم.', 'مهما كانت المشكلة كبيرة ندعو الله ونسبّحه.', [37, 139, 148]],
  ['عيسى عليه السلام', 'وُلد عيسى بن مريم بأمر الله من غير أب. ولما جاءت به أمه إلى قومها، أنطقه الله وهو في المهد فقال: إني عبد الله آتاني الكتاب وجعلني نبيًا. وكان بارًا بوالدته.', 'الله قادر على كل شيء، ونحن نبر أمهاتنا.', [19, 16, 34]],
  ['محمد ﷺ', 'نشأ النبي ﷺ يتيمًا فآواه الله، وهداه وأغناه. ثم نزل عليه القرآن، وأول ما نزل: اقرأ باسم ربك الذي خلق. وأرسله الله رحمة للعالمين.', 'نحب النبي ﷺ ونقتدي به، ونحب القراءة والعلم.', [93, 1, 11]]
];
const SHORT = [[1, 'الفاتحة', 7], [114, 'الناس', 6], [113, 'الفلق', 5], [112, 'الإخلاص', 4], [111, 'المسد', 5], [110, 'النصر', 3], [109, 'الكافرون', 6], [108, 'الكوثر', 3], [107, 'الماعون', 7], [106, 'قريش', 4], [105, 'الفيل', 5], [104, 'الهمزة', 9], [103, 'العصر', 3], [102, 'التكاثر', 8]];
function kidsPage() {
  let tab = store.get('kidsTab', 'surahs'); const box = h('div');
  const views = {
    surahs: () => { const known = store.get('kids', []), n = known.length;
      return [h('div', { class: 'panel pad result' }, h('div', { class: 'stars', 'aria-hidden': 'true' }, SHORT.map((_, i) => h('i', { class: i < n ? 'on' : '' }))), h('h2', {}, n === 0 ? 'احفظ سورة واكسب نجمة' : n === SHORT.length ? 'ما شاء الله، حفظت السور كلها' : `ما شاء الله، معك ${ar(n)} ${n === 1 ? 'نجمة' : n <= 10 ? 'نجوم' : 'نجمة'}`)),
        h('div', { class: 'panel pad' }, SHORT.map(([s, name, count]) => { const on = known.includes(s); return h('div', { class: 'line kid' }, h('button', { class: 'star' + (on ? ' on' : ''), 'aria-pressed': String(on), 'aria-label': `حفظت سورة ${name}`, onclick: () => { store.set('kids', on ? known.filter(x => x !== s) : [...known, s]); if (!on) { navigator.vibrate?.([60, 40, 60]); toast(`أحسنت! حفظت سورة ${name}`); } draw(); } }, h('i')), h('a', { class: 'grow', href: '#surah/' + s }, h('b', {}, name)), round('play', `استمع إلى سورة ${name} مكررة`, () => play(s, 1, count, 3, 1))); }), h('p', { class: 'muted', style: 'margin-top:12px' }, 'زر التشغيل يكرر كل آية ٣ مرات. اضغط على النجمة عندما يحفظ الطفل السورة.'))]; },
    stories: () => [h('div', { class: 'stack', style: 'gap:12px' }, STORIES.map(([name, story, lesson, [s, a, b]], i) => h('details', { class: 'panel group', open: i === 0 ? '' : null }, h('summary', {}, h('b', { class: 'grow' }, name)), h('div', { class: 'wish tale' }, h('p', {}, story), h('p', { class: 'learn' }, h('b', {}, 'نتعلم: '), lesson), listenButton([{ text: story, title: name }, { text: lesson, title: name }], 'استمع للقصة', 'btn solid wide'), h('a', { class: 'btn row', style: 'justify-content:center', href: `#surah/${s}/${a}` }, 'اقرأ القصة في القرآن'))))), ARABIC && h('p', { class: 'muted' }, 'صوت الراوي مولّد بالكمبيوتر.')]
  };
  const draw = () => box.replaceChildren(h('div', { class: 'stack', style: 'gap:14px' }, views[tab]())); draw();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, segment([['surahs', 'السور القصيرة'], ['stories', 'قصص الأنبياء']], tab, v => { tab = v; store.set('kidsTab', v); draw(); }), box);
}

const MOSQUES = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ARABIC ? 'مسجد' : 'mosque');
// آية أو ذكر لكل يوم في ويدجت الهاتف
const WISDOM = [['فَاذْكُرُونِي أَذْكُرْكُمْ', 'البقرة ١٥٢'], ['إِنَّ مَعَ الْعُسْرِ يُسْرًا', 'الشرح ٦'], ['أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', 'الرعد ٢٨'], ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', 'البخاري ومسلم'], ['وَقُل رَّبِّ زِدْنِي عِلْمًا', 'طه ١١٤'], ['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'البخاري ومسلم'], ['إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', 'البقرة ١٥٣'], ['ادْعُونِي أَسْتَجِبْ لَكُمْ', 'غافر ٦٠'], ['وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ', 'الحديد ٤'], ['أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', 'مسلم'], ['وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', 'الطلاق ٣'], ['يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ', 'الترمذي'], ['لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ', 'إبراهيم ٧'], ['اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى', 'مسلم']];
const wisdomOn = d => WISDOM[Math.floor(noon(d).getTime() / DAY) % WISDOM.length];
