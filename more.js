// الأقسام الإضافية: التحديث والمشاركة، والبحث، والأحاديث، والأسماء الحسنى، وصدقة جارية، والنسخة الاحتياطية
const native = name => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins[name] : null;
const REPO = 'fhossam353-dot/mozakker';
const APP_LINK = 'https://github.com/fhossam353-dot/mozakker/releases/latest/download/mozakker.apk';

// ---------- نسخة جديدة ----------
const update = {
  // يسأل مع كل فتح للتطبيق. عند الرجوع إليه من الخلفية ننتظر ١٠ دقائق بين السؤالين
  opened: true,
  async check(force = false) {
    const info = native('App'), w = native('MozakkerWidget');
    if (!info || !w || !navigator.onLine) return;
    // نسخة جوجل بلاي يحدّثها المتجر نفسه
    if ((await w.installer()).name === 'com.android.vending') return;
    const last = store.get('update', {});
    if (!force && !this.opened && last.at && Math.abs(Date.now() - last.at) < 6e5) return;
    this.opened = false;
    let tag = '', news = '';
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`).catch(() => null);
    if (r?.ok) { const x = await r.json(); tag = x.tag_name || ''; news = String(x.body || '').split('\n')[0].replace(/\*\*[^*]*\*\*/, '').trim().slice(0, 400); }
    // الشبكات المشتركة قد تتخطى حد الأسئلة المسموح، فنقرأ الرقم من عنوان صفحة النسخة
    else { const x = await window.Capacitor.Plugins.CapacitorHttp.get({ url: `https://github.com/${REPO}/releases/latest`, disableRedirects: true }); tag = /tag\/(v[\d.]+)/.exec(x.headers?.Location || x.headers?.location || '')?.[1] || ''; }
    if (!this.number(tag)) throw new Error('no version');
    // تحديث صغير من داخل التطبيق إن كان المتغير ملفات الواجهة فقط، وإلا فالتطبيق كاملًا
    let small = last.tag === tag ? last.small || 0 : 0;
    store.set('update', { ...last, at: Date.now(), tag, news, small });
    if (!await this.newer()) return;
    const x = await native('MozakkerUpdate').look({ tag }).catch(e => console.warn('small update', e?.message || e)); small = x?.small ? x.bytes : 0;
    store.set('update', { ...store.get('update', {}), small });
    this.show();
  },
  // زر الإعدادات: يخبر بالنتيجة دائمًا
  async manual() {
    if (!native('App')) return toast('التحديث يعمل في تطبيق أندرويد');
    if (!navigator.onLine) return toast('افتح الإنترنت أولًا');
    toast('جاري البحث عن تحديث…');
    try {
      if ((await native('MozakkerWidget').installer()).name === 'com.android.vending') return toast('حدّث التطبيق من متجر جوجل بلاي');
      await this.check(true);
      if (await this.newer()) { store.set('update', { ...store.get('update', {}), later: '' }); if (document.body.dataset.page === 'home') render(); else location.hash = 'home'; }
      else toast('عندك أحدث نسخة');
    } catch (e) { console.warn('update', e?.message || e); toast('تعذر البحث عن تحديث، حاول بعد قليل'); }
  },
  build: null,
  number: tag => Number(/(\d+)$/.exec(tag || '')?.[1] || 0),
  async newer() {
    if (this.build == null) { const info = native('MozakkerUpdate'); if (!info) return false; this.build = Number((await info.info()).build); }
    return this.ready;
  },
  get ready() { return this.build != null && this.number(store.get('update', {}).tag) > this.build; },
  show() { if (document.body.dataset.page === 'home') render(); },
  // رسالة عند فتح التطبيق، ومن يغلقها لا تظهر له لنفس النسخة إلا بعد يوم
  ask() {
    const u = store.get('update', {}), box = $('#update');
    if (!this.ready || box.open || document.body.dataset.page !== 'home' || document.hidden || (u.later === u.tag && Date.now() - u.laterAt < DAY)) return;
    const later = () => box.close();
    box.onclose = () => store.set('update', { ...store.get('update', {}), later: u.tag, laterAt: Date.now() });
    box.replaceChildren(h('div', { class: 'row' }, h('h2', { class: 'grow' }, 'تحديث جديد لمذكر'), round('close', 'ليس الآن', later)), h('p', { class: 'news' }, u.news || 'إضافات وتحسينات جديدة.'), h('p', { class: 'muted' }, u.small ? this.size(u.small) : 'بعد التحميل افتح الملف وثبّته فوق النسخة الحالية. لن تفقد شيئًا من بياناتك.'),
      u.small ? h('button', { class: 'btn solid wide', onclick: e => this.install(e.currentTarget) }, 'حدّث الآن') : h('a', { class: 'btn solid wide row', style: 'justify-content:center', href: APP_LINK, target: '_blank', rel: 'noopener', onclick: () => setTimeout(later) }, art(ui('download')), 'نزّل التحديث'));
    box.showModal();
  },
  size: n => n < 1048576 ? `حجمه ${ar(Math.ceil(n / 1024))} ك.ب فقط، ويتم من داخل التطبيق. لن تفقد شيئًا من بياناتك.` : `حجمه ${ar(Math.ceil(n / 1048576))} ميجا فقط، ويتم من داخل التطبيق. لن تفقد شيئًا من بياناتك.`,
  busy: false,
  async install(button) {
    if (this.busy) return; this.busy = true; button.disabled = true; stopAudio();
    const p = native('MozakkerUpdate'), { tag } = store.get('update', {}), say = t => button.textContent = t; say(`جاري التحديث… ${ar(0)}٪`);
    const on = await p.addListener('progress', e => say(`جاري التحديث… ${ar(Math.min(100, Math.round(e.done / Math.max(1, e.total) * 100)))}٪`));
    // بعد النجاح تُفتح الصفحة من جديد بالنسخة الجديدة
    try { store.set('updated', this.number(tag)); await p.install({ tag }); say('جاري فتح النسخة الجديدة…'); }
    catch (e) {
      console.warn('install', e?.message || e); store.set('updated', 0); store.set('update', { ...store.get('update', {}), small: 0 }); this.busy = false; on.remove();
      const box = $('#update'); box.onclose = null; box.close(); toast('تعذر التحديث السريع. نزّل النسخة كاملة.'); this.show();
    }
  },
  // يخبر أندرويد أن الواجهة فتحت بسلام، وإلا رجع وحده للنسخة السابقة
  alive(left = 25) {
    const p = native('MozakkerUpdate'); if (!p) return;
    if (!$('#view').childElementCount) return left && setTimeout(() => this.alive(left - 1), 1000);
    p.ready().then(() => p.info()).then(x => { const to = store.get('updated', 0); if (!to) return; store.set('updated', 0); if (Number(x.build) === to) toast('تم التحديث، وأنت الآن على أحدث نسخة.'); }).catch(e => console.warn('update', e?.message || e));
  },
  start() { this.newer().then(yes => yes && this.show()).then(() => this.check()).catch(e => console.warn('update', e?.message || e)); }
};
const updateCard = () => {
  if (!update.ready) return false;
  setTimeout(() => update.ask()); const { small } = store.get('update', {}), text = h('div', { class: 'grow' }, h('b', {}, 'نسخة جديدة من مذكر جاهزة'), h('small', {}, small ? 'اضغط للتحديث من داخل التطبيق' : 'اضغط للتحميل، ثم ثبّتها فوق الحالية'));
  if (!small) return h('a', { class: 'update', href: APP_LINK, target: '_blank', rel: 'noopener' }, text, art(ui('download')));
  return h('button', { class: 'update', onclick: () => { store.set('update', { ...store.get('update', {}), later: '' }); update.ask(); } }, text, art(ui('download')));
};

// ---------- المشاركة ----------
async function share({ text, file }) {
  text = tr(text);
  const s = native('Share');
  try {
    if (s) await s.share({ text, dialogTitle: 'مشاركة', ...(file ? { files: [file] } : {}) });
    else if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('نُسخ النص، الصقه حيث تريد'); }
  } catch (e) { if (!/cancel|abort/i.test(e?.message || e)) toast('تعذرت المشاركة على هذا الجهاز'); }
}
const shareApp = () => share({ text: `تطبيق مذكر، مجاني وبدون إعلانات: مواقيت الصلاة والأذان، والمصحف والتفسير بدون إنترنت، والأذكار.\nللتحميل على أندرويد:\n${APP_LINK}` });

// الآية كصورة: تُرسم على الجهاز نفسه
async function ayahPicture(text, title) {
  const W = 1080, pad = 130, c = document.createElement('canvas'), x = c.getContext('2d');
  const root = getComputedStyle(document.documentElement), main = settings.color, deep = root.getPropertyValue('--deep').trim();
  await Promise.all(['60px "Amiri Quran"', '700 60px Amiri'].map(f => document.fonts.load(f, text))).catch(() => {});
  const wrap = size => {
    x.font = `${size}px "Amiri Quran", Amiri, serif`;
    const lines = []; let line = '';
    for (const w of text.split(/\s+/)) { const next = line ? line + ' ' + w : w; if (line && x.measureText(next).width > W - pad * 2 - 40) { lines.push(line); line = w; } else line = next; }
    return [...lines, line];
  };
  let size = 74, lines = wrap(size);
  while (size > 38 && lines.length * size * 2.15 > 820) lines = wrap(size -= 4);
  const step = size * 2.15, H = Math.max(1350, Math.ceil(lines.length * step + 560));
  c.width = W; c.height = H; x.direction = 'rtl'; x.textAlign = 'center';
  x.fillStyle = deep; x.fillRect(0, 0, W, H);
  // محراب بلون الورق وإطار ذهبي
  const arc = m => { x.beginPath(); x.moveTo(W / 2, m); x.bezierCurveTo(W / 2 + 70, m + 110, W - m, m + 90, W - m, m + 270); x.lineTo(W - m, H - m); x.lineTo(m, H - m); x.lineTo(m, m + 270); x.bezierCurveTo(m, m + 90, W / 2 - 70, m + 110, W / 2, m); x.closePath(); };
  arc(50); x.fillStyle = main; x.fill(); arc(74); x.fillStyle = '#FFFDF7'; x.fill(); x.strokeStyle = GOLD; x.lineWidth = 5; x.stroke(); arc(92); x.lineWidth = 2; x.stroke();
  x.fillStyle = GOLD; x.save(); x.translate(W / 2, 235); for (let i = 0; i < 2; i++) { x.fillRect(-20, -20, 40, 40); x.rotate(Math.PI / 4); } x.restore();
  x.fillStyle = '#172030'; x.font = `${size}px "Amiri Quran", Amiri, serif`;
  const top = 300 + (H - 560 - lines.length * step) / 2;
  const way = s => x.direction = /[\u0600-\u06FF]/.test(s) ? 'rtl' : 'ltr';
  way(text); lines.forEach((l, i) => x.fillText(l, W / 2, top + step * (i + .62)));
  x.fillStyle = deep; x.font = '700 44px Amiri, serif'; way(tr(title)); x.fillText(tr(title), W / 2, H - 185);
  x.fillStyle = '#566273'; x.font = '400 32px Amiri, serif'; way(tr('تطبيق مذكر')); x.fillText(tr('تطبيق مذكر'), W / 2, H - 125);
  return c;
}
async function shareAyahPicture(text, title) {
  const c = await ayahPicture(text, title), url = c.toDataURL('image/png'), box = $('#ayah');
  const send = async () => {
    const fs = native('Filesystem');
    if (!fs) { const a = h('a', { href: url, download: 'mozakker-ayah.png' }); a.click(); return; }
    const { uri } = await fs.writeFile({ path: 'mozakker-ayah.png', data: url.split(',')[1], directory: 'CACHE' });
    await share({ file: uri });
  };
  box.replaceChildren(h('div', { class: 'row' }, h('h2', { class: 'grow' }, title), round('close', 'إغلاق', () => box.close())), h('img', { class: 'picture', src: url, alt: `صورة ${title}` }),
    h('div', { class: 'row' }, h('button', { class: 'btn solid grow', onclick: () => send().catch(() => toast('تعذرت مشاركة الصورة')) }, native('Filesystem') ? 'مشاركة الصورة' : 'حفظ الصورة')));
}

// ---------- البحث في القرآن ----------
const searchable = s => plain(s).replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]و/g, 'و').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').replace(/\s+/g, ' ').trim();
let searchWords = '';
function searchPage() {
  const input = h('input', { type: 'search', placeholder: 'مثلًا: الصبر', 'aria-label': 'كلمة البحث', value: searchWords }), out = h('div'), info = h('p', { class: 'muted', role: 'status' });
  let index = null, meanings = null, wait, turn = 0;
  const run = async () => {
    const mine = ++turn, q = searchable(input.value); searchWords = input.value;
    if (q.length < 2) { out.replaceChildren(); info.textContent = 'اكتب كلمة أو جزءًا من آية، بدون تشكيل.'; return; }
    if (!index) { info.textContent = 'جاري التحميل…'; try { index = (await get('search')).map(s => s.map(searchable)); if (!ARABIC) meanings = await Promise.all(index.map((_, i) => quranMeaning(i + 1))).then(l => l.map(s => s.map(t => t.toLowerCase()))).catch(() => null); } catch { info.textContent = 'البحث يعمل داخل تطبيق أندرويد. في المتصفح يحتاج إلى إنترنت.'; return; } }
    if (mine !== turn) return;
    const hits = []; const foreign = !/[\u0621-\u064A]/.test(input.value) || ['ur', 'fa'].includes(LANG), low = input.value.trim().toLowerCase();
    index.forEach((s, i) => s.forEach((t, j) => (t.includes(q) || foreign && meanings?.[i]?.[j]?.includes(low)) && hits.push([i + 1, j + 1])));
    info.textContent = hits.length ? hits.length === 1 ? 'وُجدت في آية واحدة' : `وُجدت في ${ayahCount(hits.length)}` : 'لا توجد آية بهذا النص. جرّب كلمة أقصر.';
    const list = h('div', { class: 'stack', style: 'gap:12px' }); let shown = 0;
    const more = h('button', { class: 'btn wide', onclick: () => add() }, 'عرض المزيد');
    const add = async () => {
      const part = hits.slice(shown, shown += 30), rows = [];
      for (const [n, k] of part) { const s = await get(`surah/${n}/quran-uthmani`); if (mine !== turn) return; rows.push(h('a', { class: 'panel pad found', href: `#surah/${n}/${k}` }, h('p', {}, s.ayahs[k - 1].text.replace(/\uFEFF/g, '')), ayahsMeaning(n, [k]), h('small', {}, `${s.name}، آية ${ar(k)}`))); }
      list.append(...rows); more.hidden = shown >= hits.length;
    };
    out.replaceChildren(list, more); await add();
  };
  input.oninput = () => { clearTimeout(wait); wait = setTimeout(run, 250); }; run();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, h('label', { class: 'search' }, art(ui('search', 22)), input), info, out);
}

// ---------- الأربعون النووية ----------
const todayHadith = (d = new Date()) => Math.floor(noon(d).getTime() / DAY) % NAWAWI.length;
function hadiths() {
  const t = todayHadith();
  return h('div', { class: 'stack' }, h('a', { class: 'resume', href: '#hadith/' + (t + 1) }, h('div', { class: 'grow' }, h('small', {}, 'حديث اليوم'), h('b', {}, NAWAWI[t])), art(ui('next'))),
    h('div', { class: 'panel', style: 'padding:4px 18px' }, switchLine('تنبيه بحديث اليوم، ١٠ صباحًا', alerts.state.hadith, v => alerts.set({ hadith: v }))),
    h('div', { class: 'surahs' }, NAWAWI.map((name, i) => h('a', { href: '#hadith/' + (i + 1) }, h('span', { class: 'badge' }, ar(i + 1)), h('b', { class: 'grow', style: 'font-size:18px' }, name), art(ui('next', 20))))));
}
// ترجمة الأربعين المنشورة: الإنجليزية والفرنسية والتركية والبنغالية، وباقي اللغات بالإنجليزية
function hadithMeaning(n) { const l = ['fr', 'tr', 'bn'].includes(LANG) ? LANG : 'en', p = h('p', { class: 'meaning', dir: 'auto', lang: l }, '…'); fetch(`data/lang/nawawi-${l}.json`).then(r => r.json()).then(t => p.textContent = t[n - 1]).catch(() => p.remove()); return p; }
function hadith(n) {
  n = Math.min(NAWAWI.length, Math.max(1, n));
  return lazy(async () => {
    const text = (await get('nawawi'))[n - 1];
    return h('article', { class: 'narrow panel pad stack' }, h('div', {}, h('small', {}, `الحديث ${ar(n)} من الأربعين النووية`), h('h2', {}, NAWAWI[n - 1])), h('p', { class: 'arabic', style: 'text-align:start' }, text), !ARABIC && hadithMeaning(n),
      h('div', { class: 'row' }, n > 1 && round('back', 'الحديث السابق', () => location.replace('#hadith/' + (n - 1))), h('button', { class: 'btn solid grow', onclick: () => share({ text }) }, 'مشاركة'), n < NAWAWI.length && round('next', 'الحديث التالي', () => location.replace('#hadith/' + (n + 1)))));
  });
}

// ---------- أسماء الله الحسنى ----------
const namesPage = () => [h('div', { class: 'names' }, ALLAH_NAMES.map(([name, meaning]) => h('div', { class: 'panel' }, h('b', {}, name), h('small', {}, meaning)))),
  h('p', { class: 'muted narrow', style: 'margin-top:18px' }, 'السرد من رواية الترمذي، واختلف العلماء هل هو من كلام النبي ﷺ أم من بعض الرواة، وأسماء الله ليست محصورة في هذا العدد (دار الإفتاء المصرية). المعاني مختصرة بالرجوع إلى تفسير الزجاج.')];

// ---------- صدقة جارية ----------
const DUA = { m: 'اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مُدْخَلَهُ، وَاغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ، وَنَقِّهِ مِنَ الْخَطَايَا كَمَا نَقَّيْتَ الثَّوْبَ الْأَبْيَضَ مِنَ الدَّنَسِ',
  f: 'اللَّهُمَّ اغْفِرْ لَهَا وَارْحَمْهَا، وَعَافِهَا وَاعْفُ عَنْهَا، وَأَكْرِمْ نُزُلَهَا، وَوَسِّعْ مُدْخَلَهَا، وَاغْسِلْهَا بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ، وَنَقِّهَا مِنَ الْخَطَايَا كَمَا نَقَّيْتَ الثَّوْبَ الْأَبْيَضَ مِنَ الدَّنَسِ' };
const loved = () => store.get('loved', []);
function sadaqa() {
  let who = 'm';
  const name = h('input', { class: 'input', placeholder: 'اسم المتوفى', 'aria-label': 'اسم المتوفى', maxlength: 60 }), save = list => { store.set('loved', list); render(); };
  const add = () => { const v = name.value.trim(); if (!v) return toast('اكتب الاسم أولًا'); save([...loved(), { name: v, who }]); };
  return h('div', { class: 'narrow stack' }, loved().map((p, i) => { const f = p.who === 'f'; return h('div', { class: 'panel pad stack', style: 'gap:12px' }, h('div', { class: 'row' }, h('h2', { class: 'grow' }, `${p.name}، ${f ? 'رحمها' : 'رحمه'} الله`), round('trash', `حذف ${p.name}`, () => confirm(`حذف ${p.name} من القائمة؟`) && save(loved().filter((_, j) => j !== i)))),
    h('p', { class: 'arabic', style: 'text-align:start' }, DUA[f ? 'f' : 'm']), h('small', {}, 'مسلم'),
    h('div', { class: 'row' }, h('button', { class: 'btn grow', onclick: () => share({ text: `ادعوا لـ${p.name}، ${f ? 'رحمها' : 'رحمه'} الله:\n${DUA[f ? 'f' : 'm']}` }) }, 'اطلب الدعاء'),
      !store.get('khatma', null) && h('button', { class: 'btn solid grow', onclick: () => { store.set('khatma', { name: `ختمة لـ${p.name}`, goal: 'قراءة', days: 30, read: 0 }); alerts.refresh(); location.hash = 'khatma'; } }, 'ابدأ ختمة'))); }),
  h('div', { class: 'panel pad stack', style: 'gap:14px' }, h('h2', {}, loved().length ? 'أضف اسمًا آخر' : 'أضف من تحب الدعاء له'), name, segment([['m', 'رجل'], ['f', 'امرأة']], who, v => who = v), h('button', { class: 'btn solid wide', onclick: add }, 'إضافة')),
  h('p', { class: 'muted' }, 'قراءة القرآن للميت جائزة، ويصل ثوابها بأن تقول بعدها: «اللهم اجعل مثل ثواب ما قرأتُ لفلان» (دار الإفتاء المصرية). الأسماء التي تكتبها تبقى على جهازك فقط.'));
}

// ---------- النسخة الاحتياطية ----------
const BACKUP = ['settings', 'alerts', 'place', 'last', 'khatma', 'marks', 'beads', 'done', 'zakat', 'prayed', 'loved', 'reciter', 'qada', 'rites', 'laps', 'quiz', 'log', 'goals', 'kids', 'group', 'greet', 'favs', 'hifz', 'lang', 'seerah', 'rihla', 'anbiya', 'waraq', 'khalwa', 'voice', 'nafl', 'homeland', 'mirath'];
const backupData = (skip = []) => Object.fromEntries(BACKUP.filter(k => !skip.includes(k)).map(k => [k, store.get(k, null)]).filter(x => x[1] != null));
// نسخة تلقائية في مجلد Documents تبقى حتى لو حُذف التطبيق. بدون الموقع، ولكل تثبيت ملفه فلا يكتب فوق نسخة أقدم
const autosave = {
  folder: 'Mozakker', busy: false,
  async run() {
    const fs = native('Filesystem'), w = native('MozakkerWidget');
    if (!fs || !w || this.busy || !settings.autosave) return;
    const data = backupData(['place', 'homeland', 'mirath']), now = JSON.stringify(data);
    if (!['khatma', 'prayed', 'marks', 'qada', 'loved', 'last', 'beads', 'rites', 'favs', 'hifz'].some(k => data[k]) || now === store.get('autoText', '')) return;
    this.busy = true;
    try {
      // قبل أندرويد 11 يحتاج المجلد إذنًا إضافيًا، فنكتفي بالحفظ اليدوي
      if (!((await w.installer()).sdk >= 30)) return;
      const file = store.get('autoFile', '') || `mozakker-${dayKey(new Date())}-${Math.floor(100 + Math.random() * 900)}.json`;
      await fs.writeFile({ path: `${this.folder}/${file}`, data: JSON.stringify({ app: 'mozakker', version: 1, date: new Date().toISOString(), data }), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
      store.set('autoFile', file); store.set('autoText', now); store.set('autoAt', Date.now());
    } catch (e) { console.warn('autosave', e?.message || e); } finally { this.busy = false; }
  }
};
function backupPage() {
  const save = async () => {
    const data = { app: 'mozakker', version: 1, date: new Date().toISOString(), data: backupData() };
    const text = JSON.stringify(data), file = `mozakker-backup-${dayKey(new Date())}.json`, fs = native('Filesystem');
    if (fs) { const { uri } = await fs.writeFile({ path: file, data: text, directory: 'CACHE', encoding: 'utf8' }); return share({ file: uri }); }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })); h('a', { href: url, download: file }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const pick = h('input', { type: 'file', accept: '.json,application/json', hidden: '', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let b; try { b = JSON.parse(await f.text()); } catch {}
    if (b?.app !== 'mozakker' || typeof b.data !== 'object' || !b.data) return toast('هذا الملف ليس نسخة احتياطية من مذكر');
    if (!confirm('ستحل النسخة محل بياناتك الحالية على هذا الجهاز. هل تكمل؟')) return;
    for (const k of BACKUP) if (b.data[k] != null) store.set(k, b.data[k]);
    location.hash = 'home'; location.reload();
  } });
  const at = store.get('autoAt', 0);
  return h('div', { class: 'narrow stack' }, h('div', { class: 'panel pad' }, h('h2', {}, 'حفظ تلقائي'), switchLine('احفظ نسخة على هاتفي تلقائيًا', settings.autosave, async v => { change({ autosave: v }, false); if (v) await autosave.run(); return true; }),
      h('p', { class: 'muted' }, at ? `آخر حفظ: ${DATES ? dateText(new Date(at), { weekday: 'long' }) + ' ' + clock(new Date(at).getHours() + new Date(at).getMinutes() / 60) : new Date(at).toLocaleString(LOCALE, { weekday: 'long', hour: 'numeric', minute: '2-digit' })}. تجد الملف في مجلد Documents ثم ${autosave.folder}، ويبقى حتى لو حذفت التطبيق.` : 'يُحفظ ملف في مجلد Documents على هاتفك كلما خرجت من التطبيق، ويبقى حتى لو حذفته. يعمل على أندرويد ١١ فأحدث.')),
    h('div', { class: 'panel pad stack', style: 'gap:12px' }, h('h2', {}, 'حفظ نسخة'), h('p', { class: 'muted' }, 'ملف فيه ختمتك وعلاماتك وصلواتك وإعداداتك. احفظه في Drive أو أرسله لنفسك. التلاوات المحمّلة لا تدخل فيه.'), h('button', { class: 'btn solid wide', onclick: () => save().catch(() => toast('تعذر حفظ النسخة')) }, 'حفظ نسخة احتياطية')),
    h('div', { class: 'panel pad stack', style: 'gap:12px' }, h('h2', {}, 'استرجاع نسخة'), h('p', { class: 'muted' }, `بعد تثبيت مذكر من جديد، اختر الملف الذي حفظته، أو ملف الحفظ التلقائي من Documents ثم ${autosave.folder}.`), h('button', { class: 'btn wide', onclick: () => pick.click() }, 'اختيار الملف'), pick));
}

// ---------- كل الأقسام ----------
const RADIO = 'https://misrquran.gov.eg';
const menu = () => [['الصلاة', [['تعليم الصلاة', 'teach', 'teach'], ['تعليم الوضوء', 'wudu', 'wudu'], ['الجنازة والعيد والاستخارة', 'special', 'special'], ['صلواتي', 'prayers', 'prayers'], ['القضاء', 'qada', 'qada'], ['القيام والضحى والوتر', 'nawafil', 'nawafil'], ['صلاة المسافر', 'travel', 'travel'], ['السهو والتلاوة', 'sujud', 'sujud'], ['القبلة', 'qibla', 'qibla'], ['مواقيت المدن', 'sun', 'cities'], ['أقرب مسجد', 'mosque', MOSQUES]]],
    ['الصيام والحج والزكاة', [['رمضان', 'ramadan', 'ramadan'], ['صيام السنن', 'fasts', 'fasts'], ['العمرة بالحركة', 'umrah', 'umrah'], ['الحج والعمرة', 'qibla', 'hajj'], ['الزكاة', 'zakat', 'zakat'], ...(MIRATH_OPEN ? [['المواريث', 'mirath', 'mirath']] : [])]],
    ['القرآن', [['مصحف الورق', 'waraq', 'waraq'], ['خلوة الليل', 'khalwa', 'khalwa'], ['البحث في القرآن', 'search', 'search'], ['القراء', 'reciters', 'reciters'], ['التحفيظ', 'tahfeez', 'tahfeez'], ['خطة الحفظ', 'goals', 'hifz'], ['سجّل تلاوتك', 'radio', 'record'], ['أحكام التجويد', 'teach', 'tajweed'], ['أسباب النزول', 'asbab', 'asbab'], ['الختمة', 'khatma', 'khatma'], ['ختمة جماعية', 'group', 'group']]],
    ['أدعية وعلم', [...(anbiyaReady() ? [['قصص الأنبياء', 'anbiya', 'anbiya']] : []), ['رحلة النبي ﷺ', 'journey', 'seerah'], ['قصص الصحابة', 'sahaba', 'sahaba'], ['ركن الأطفال', 'kids', 'kids'], ['المفضلة', 'gem', 'favs'], ['دعاء اليوم', 'dua', 'daydua'], ['حصن المسلم', 'hadith', 'hisn'], ['الرقية الشرعية', 'ruqyah', 'ruqyah'], ['أدعية القرآن', 'quran', 'quranduas'], ['جوامع الدعاء', 'dua', 'jawami'], ['أدعية المواقف', 'dua', 'duas'], ['أهداف اليوم', 'goals', 'goals'], ['الأربعون النووية', 'hadith', 'hadiths'], ['أسماء الله الحسنى', 'names', 'names'], ['سؤال اليوم', 'quiz', 'quiz'], ['المناسبات', 'occasions', 'occasions'], ['صدقة جارية', 'dua', 'sadaqa']]],
    ['التطبيق', [['إحصائياتي', 'stats', 'stats'], ['التنبيهات', 'bell', 'alerts'], ['ترتيب الرئيسية', 'misc', 'arrange'], ['نسخة احتياطية', 'backup', 'backup'], ['الإعدادات', 'settings', 'settings']]]];
function morePage() {
  const groups = menu();
  return h('div', { class: 'stack', style: 'gap:26px' }, groups.map(([title, all]) => h('section', {}, h('h2', { style: 'margin-bottom:12px' }, title), h('div', { class: 'sections' }, all.map(([n, i, p]) => section(n, i, p.startsWith('http') ? p : '#' + p))))),
    h('a', { class: 'panel pad row station', href: RADIO, target: '_blank', rel: 'noopener' }, art(arch('radio')), h('div', { class: 'grow' }, h('b', {}, 'إذاعة القرآن الكريم من القاهرة'), h('small', { style: 'display:block' }, 'تفتح الموقع الرسمي في المتصفح')), art(ui('next', 20))), h('button', { class: 'btn solid wide', onclick: shareApp }, 'شارك مذكر مع غيرك'));
}
