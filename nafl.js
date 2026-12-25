// الإقامة، وصمت الهاتف وقت الصلاة، والنوافل، وصلاة المسافر. كلها اختيارية ومقفولة حتى يفتحها المستخدم
// ---------- الإقامة ----------
// دقائق بعد الأذان بترتيب PRAYERS. الأرقام من الجهات الرسمية حيث أُعلنت، وغير ذلك تقدير يعدّله المستخدم حسب مسجده:
// السعودية: تعميم وزارة الشؤون الإسلامية ٢٠٢١، قطر: وزارة الأوقاف ٢٠٢١، المغرب: قواعد وزارة الأوقاف للعبادة في المساجد،
// فلسطين: أوقاف غزة ٢٠٢١، الكويت: وزارة الشؤون الإسلامية ٢٠٢٥ (عشر دقائق حدًا أقصى)
const IQAMA = { SA: [25, 20, 20, 10, 20], QA: [20, 20, 20, 10, 20], MA: [20, 15, 15, 10, 15], EH: [20, 15, 15, 10, 15], PS: [20, 15, 15, 10, 10], KW: [10, 10, 10, 10, 10] };
// المعمول به غالبًا دون إعلان رسمي بالأرقام
const IQAMA_USUAL = { AE: [25, 20, 20, 5, 20], OM: [20, 20, 20, 5, 20] };
const IQAMA_ANY = [20, 15, 15, 10, 15];
const iqama = {
  get mine() { const m = alerts.state.iqamaMine; return m && m.cc === placeLand() ? m : {}; },
  base(p) { const cc = placeLand(); return (IQAMA[cc] || IQAMA_USUAL[cc] || IQAMA_ANY)[PRAYERS.indexOf(p)]; },
  get(p) { return this.mine[p] ?? this.base(p); },
  set(p, v) { alerts.set({ iqamaMine: { ...this.mine, cc: placeLand(), [p]: v } }); },
  // الجمعة فيها خطبة، فلا إقامة محسوبة لظهرها
  skip: (p, d) => p === 'dhuhr' && d.getDay() === 5,
  now(d, t) {
    if (!alerts.state.iqama) return null;
    const x = hoursNow(d), p = PRAYERS.find(p => x >= t[p] && x < t[p] + this.get(p) / 60);
    return p && !this.skip(p, d) ? { p, left: t[p] + this.get(p) / 60 - x } : null;
  }
};
const QUIET_FRIDAY = 45;
// فترات الصمت: من الإقامة، ويوم الجمعة من الأذان حتى تنتهي الخطبة والصلاة
function quietWindows(now = new Date()) {
  const s = alerts.state, out = []; if (s.quiet === 'off') return out;
  for (let i = -1; i < DAYS; i++) {
    const day = noon(now, i), t = timesFor(day);
    PRAYERS.forEach(p => { const friday = iqama.skip(p, day), at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(t[p] * 60) + (friday ? 0 : iqama.get(p))).getTime(); out.push([at, at + (friday ? QUIET_FRIDAY : s.quietFor) * 6e4]); });
  }
  return out;
}
const sendQuiet = async () => native('MozakkerWidget')?.quiet?.({ mode: alerts.state.quiet, windows: JSON.stringify(quietWindows()) });
async function setQuiet(mode) {
  const p = native('MozakkerWidget');
  if (mode !== 'off' && !p) { toast('هذه الميزة تعمل في تطبيق أندرويد فقط'); return false; }
  if (mode === 'silent' && !(await p.quietAccess({})).granted) { toast('فعّل «مذكر» في الصفحة التي ستفتح، ثم ارجع واختر «صامت»'); await p.quietAccess({ ask: true }); return false; }
  Object.assign(alerts.state, { quiet: mode }); store.set('alerts', alerts.state); alerts.refresh();
  if (mode !== 'off') toast('سيتغير صوت الهاتف وقت الإقامة ثم يرجع وحده'); return true;
}
const minutesText = n => `${ar(n)} ${n >= 3 && n <= 10 ? 'دقائق' : 'دقيقة'}`;
function iqamaPanel() {
  const s = alerts.state, box = h('div', { class: 'panel pad' }), cc = placeLand();
  const draw = () => box.replaceChildren(...[h('h2', {}, 'الإقامة (اختياري)'), switchLine('عدّاد الإقامة بعد الأذان', s.iqama, async v => { s.iqama = v; store.set('alerts', s); alerts.refresh(); draw(); return false; }),
    s.iqama && [switchLine('تنبيه عند الإقامة', s.iqamaBell, v => alerts.set({ iqamaBell: v })),
      h('p', { class: 'muted' }, IQAMA[cc] ? 'هذه الأوقات من الجهة الرسمية في بلدك، وعدّلها إن اختلف مسجدك.' : 'هذه أوقات تقديرية، لأن الإقامة تختلف من مسجد لآخر. عدّلها حسب مسجدك.'),
      PRAYERS.map(p => h('div', { class: 'line' }, NAMES[p], stepper(iqama.get(p), 1, 60, minutesText, v => { const first = !iqama.mine.cc; iqama.set(p, v); if (first) draw(); }))),
      Object.keys(iqama.mine).length > 1 && h('button', { class: 'btn wide', style: 'margin-top:12px', onclick: () => { alerts.set({ iqamaMine: null }); draw(); } }, 'رجّع الأوقات الأصلية')]].flat(3).filter(Boolean));
  draw(); return box;
}
function quietPanel() {
  const s = alerts.state;
  return h('div', { class: 'panel pad' }, h('h2', { style: 'margin-bottom:12px' }, 'صمت الهاتف وقت الصلاة'),
    segment([['off', 'بدون'], ['vibrate', 'اهتزاز'], ['silent', 'صامت']], s.quiet, async v => { if (!(await setQuiet(v))) render(); }),
    h('p', { class: 'muted', style: 'margin:10px 0 14px' }, 'يبدأ مع الإقامة ثم يرجع صوت الهاتف كما كان. ويوم الجمعة يبدأ من الأذان ٤٥ دقيقة للخطبة والصلاة.'),
    h('small', { style: 'display:block;margin-bottom:8px' }, 'مدة الصمت'), segment([10, 15, 20, 30].map(n => [n, ar(n)]), s.quietFor, v => { s.quietFor = v; store.set('alerts', s); alerts.refresh(); }), h('p', { class: 'muted', style: 'margin-top:8px' }, 'بالدقائق'));
}

// ---------- قيام الليل والضحى والوتر ----------
// الأوقات والأحكام من فتاوى دار الإفتاء المصرية (١٩٨٨٣، ١٩٩١٨، ١٧١٢٣، ٢٤٥٤٥، ٢١٥٧٤)
const nightOf = t => 24 - t.maghrib + t.fajr;
const lastThird = t => t.maghrib + nightOf(t) * 2 / 3;
const duhaBest = t => t.sunrise + (t.maghrib - t.sunrise) / 4;
const NAFL = [
  ['duha', 'صلاة الضحى', 'sun', t => [t.sunrise + 1 / 3, t.dhuhr - 1 / 3], 'أقلها ركعتان، ومن زاد فخير، ويسلّم من كل ركعتين. وأفضل وقتها بعد مضي ربع النهار.'],
  ['qiyam', 'قيام الليل', 'adhkar', t => [t.isha, t.fajr], 'من بعد العشاء إلى الفجر، ركعتين ركعتين بما تيسّر لك. وأفضله الثلث الأخير من الليل.'],
  ['witr', 'صلاة الوتر', 'nawafil', t => [t.isha, t.fajr], 'سنة مؤكدة، ركعة أو ثلاث أو أكثر بعدد فردي. من نام عنها أو نسيها يقضيها بعد طلوع الفجر أو إذا ذكرها.']
];
const nafl = {
  all: store.get('nafl', {}),
  // ما قبل الفجر يُحسب لليلة التي بدأت أمس
  day(k, now = new Date()) { return k !== 'duha' && hoursNow(now) < timesFor(now).fajr ? noon(now, -1) : noon(now); },
  get(d) { return this.all[dayKey(d)] || []; },
  flip(d, k) { const x = this.get(d); this.all[dayKey(d)] = x.includes(k) ? x.filter(q => q !== k) : [...x, k]; store.set('nafl', this.all); }
};
function nawafilPage() {
  const now = new Date(), t = timesFor(now), s = alerts.state, box = h('div', { class: 'split' });
  const bell = { duha: [`تنبيه الضحى ${clock(duhaBest(t))}`, 'duha'], qiyam: [`تنبيه الثلث الأخير ${clock(lastThird(t))}`, 'qiyam'], witr: ['تذكير بالوتر', 'witr'] };
  const draw = () => {
    const week = Array.from({ length: 7 }, (_, i) => noon(now, i - 6));
    box.replaceChildren(h('div', { class: 'stack' }, NAFL.map(([k, name, icon, span, about]) => { const day = nafl.day(k, now), on = nafl.get(day).includes(k), [a, b] = span(t);
      return h('div', { class: 'panel pad' }, h('button', { class: 'line pray', 'aria-pressed': String(on), onclick: () => { nafl.flip(day, k); navigator.vibrate?.(20); draw(); } }, art(arch(icon)), h('span', { class: 'grow' }, h('b', {}, name), h('small', { style: 'display:block' }, `من ${clock(a)} إلى ${clock(b)}`)), h('span', { class: 'round' + (on ? ' on' : ''), html: ui('check', 22) })),
        h('p', { class: 'muted', style: 'margin:4px 0 6px' }, about), switchLine(bell[k][0], s[bell[k][1]], v => alerts.set({ [bell[k][1]]: v })),
        k === 'witr' && h('label', { class: 'line' }, 'وقت التذكير', h('input', { class: 'input time', type: 'time', value: s.witrTime, onchange: e => e.target.value && alerts.set({ witrTime: e.target.value }) }))); })),
    h('div', { class: 'stack' }, h('div', { class: 'panel pad' }, h('h2', {}, 'آخر ٧ أيام'), h('p', { class: 'muted' }, 'اضغط على الدائرة لتسجيل صلاة سابقة.'),
      h('div', { class: 'week three' }, h('span'), ['الضحى', 'القيام', 'الوتر'].map(x => h('small', {}, x)), week.map((d, i) => [h('small', {}, i === 6 ? 'اليوم' : dateText(d, { weekday: 'long' })), NAFL.map(([k, name]) => { const on = nafl.get(d).includes(k); return h('button', { class: on ? 'on' : '', 'aria-pressed': String(on), 'aria-label': `${name} ${dateText(d, { weekday: 'long' })}`, onclick: () => { nafl.flip(d, k); draw(); } }, h('i')); })]))),
      h('p', { class: 'muted' }, 'من صلى الوتر أول الليل ثم قام آخره، يصلي ما شاء ولا يعيد الوتر. والأفضل تأخير الوتر آخر الليل لمن وثق أنه سيقوم.'),
      h('p', { class: 'muted' }, 'المصدر: فتاوى دار الإفتاء المصرية.')));
  };
  draw(); return box;
}

// ---------- صلاة المسافر ----------
// المسافة نحو ٨٠٫٦٤٠ كم في فتوى دار الإفتاء المصرية ٢٢٣٨٥، و٨٩ في بحثها ١٧٨، فلا ينبّه التطبيق إلا عند الأكبر
const TRAVEL_KM = 89;
const homeland = () => store.get('homeland', null);
const awayKm = () => { const x = homeland(); return x && place ? kmBetween(x, place) : 0; };
const awayText = () => `على بُعد ${ar(Math.round(awayKm()))} كم من ${homeland().name || 'بلدك'}`;
function travelEntry(entry) { return awayKm() >= TRAVEL_KM && entry('travel', '#travel', 'أنت على سفر', awayText()); }
const TRAVEL = [
  ['المسافة', 'يقصر من سافر نحو ٨١ كيلومترًا فأكثر، وقدّرها بحث آخر للدار بنحو ٨٩، وكان سفره إلى مكان معيّن ولغرض مباح.'],
  ['متى تبدأ', 'بعد أن تجاوز بيوت الحي الذي تسكنه من الجهة التي خرجت منها.'],
  ['مدة الإقامة', 'إن نويت الإقامة في مكان أربعة أيام فأكثر، غير يومي الدخول والخروج، فأتمّ الصلاة ولا تجمع. وإن نويت أقل من ذلك فلك القصر والجمع.'],
  ['حاجة لا تعرف متى تنتهي', 'إن لم تنو الإقامة وكنت تتوقع قضاء حاجتك في أي وقت، فلك القصر حتى ثمانية عشر يومًا.'],
  ['الجمع', 'يُجمع الظهر مع العصر، والمغرب مع العشاء، في وقت أي منهما. وإن أخّرت الأولى إلى وقت الثانية فانوِ الجمع قبل أن يخرج وقت الأولى.'],
  ['قصر بلا جمع', 'لك أن تقصر ولا تجمع، أو تجمع ولا تقصر.'],
  ['خلف إمام مقيم', 'إن صليت خلف إمام يتم الصلاة فأتمّها معه أربعًا.']
];
function travelPage() {
  const t = timesFor(new Date()), x = homeland(), km = awayKm(), away = km >= TRAVEL_KM;
  const here = () => { if (!place) return locate().then(() => place && here()); store.set('homeland', { lat: place.lat, lng: place.lng, name: place.name || '' }); toast('حُفظ بلدك. لو سافرت بعيدًا سيظهر لك ذلك في الرئيسية'); render(); };
  const count = (p, n) => h('div', { class: 'line' }, NAMES[p], h('span', {}, n === 4 ? [h('b', {}, 'ركعتان'), h('small', {}, ' بدل أربع')] : [h('b', {}, n === 2 ? 'ركعتان' : 'ثلاث ركعات'), h('small', {}, ' كما هي')]));
  const pair = (a, b, from, to) => h('div', { class: 'line' }, `${NAMES[a]} مع ${NAMES[b]}`, h('b', {}, `من ${clock(from)} إلى ${clock(to)}`));
  return h('div', { class: 'split' }, h('div', { class: 'stack' },
    h('div', { class: 'panel pad result' }, art(arch('travel')), x ? [h('b', { class: 'due' }, `${ar(Math.round(km))} كم`), h('p', {}, awayText()), h('p', { class: 'muted' }, away ? 'هذه مسافة سفر. راجع مدة إقامتك وباقي الشروط في هذه الصفحة.' : `ينبهك التطبيق إذا ابتعدت ${ar(TRAVEL_KM)} كم أو أكثر.`)]
      : [h('h2', {}, 'حدد بلدك أولًا'), h('p', { class: 'muted' }, 'اضغط الزر وأنت في بلدك، فيعرف التطبيق إذا سافرت بعيدًا ويذكّرك.')],
      h('button', { class: x ? 'btn' : 'btn solid wide', style: 'margin-top:14px', onclick: () => (!x || confirm('هل تريد أن يصبح مكانك الحالي هو بلدك؟')) && here() }, x ? 'مكاني الحالي هو بلدي' : `بلدي هنا: ${placeName()}`)),
    h('div', { class: 'panel pad' }, h('h2', {}, 'القصر'), count('fajr', 2), count('dhuhr', 4), count('asr', 4), count('maghrib', 3), count('isha', 4)),
    h('div', { class: 'panel pad' }, h('h2', {}, 'الجمع اليوم'), pair('dhuhr', 'asr', t.dhuhr, t.maghrib), pair('maghrib', 'isha', t.maghrib, t.fajr))),
  h('div', { class: 'stack' }, h('div', { class: 'panel pad' }, h('h2', {}, 'أحكام صلاة المسافر'), TRAVEL.map(([a, b]) => h('div', { class: 'wish' }, h('b', {}, a), h('p', {}, b)))),
    h('p', { class: 'muted' }, 'المسافة هنا خط مستقيم على الخريطة، والعبرة بمسافة طريقك.'), h('p', { class: 'muted' }, 'المصدر: دار الإفتاء المصرية. وفي المدة أقوال أخرى للفقهاء، فاسأل دار الإفتاء عن حالتك.')));
}
