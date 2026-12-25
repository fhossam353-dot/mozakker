// المدن وطرق الحساب، والمفضلة، ودعاء اليوم، وترتيب الصفحة الرئيسية
// قاعدة المدن data/cities.json: كل دول العالم، والسطر «الاسم العربي|الاسم المحلي|خط العرض|خط الطول|المنطقة الزمنية»
// طريقة الحساب لكل دولة، والباقي رابطة العالم الإسلامي
const LAND_METHOD = { EG: 'egypt', IQ: 'egypt', LB: 'egypt', SA: 'makkah', AE: 'dubai', KW: 'kuwait', QA: 'qatar', BH: 'qatar', SY: 'syria', MA: 'morocco', EH: 'morocco', US: 'isna', CA: 'isna', RU: 'russia', SG: 'asia', MY: 'asia', ID: 'asia', BN: 'asia',
  JO: 'karachi', PS: 'karachi', LY: 'karachi', SD: 'karachi', OM: 'karachi', TN: 'karachi', PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi' };
const HANAFI = ['PK', 'IN', 'BD', 'AF'];
const landMethod = cc => LAND_METHOD[cc] || 'mwl';
const cityLists = {}, regions = ARABIC ? null : new Intl.DisplayNames([LANG], { type: 'region', fallback: 'none' });
const landName = (d, cc) => ARABIC ? d.lands[cc][0] : regions.of(cc) || d.lands[cc][1];
async function citiesOf(cc) {
  const d = await get('cities');
  return cityLists[cc] ||= (d.lands[cc]?.[2] || '').split('\n').map((l, i) => { const [ar, en, lat, lng, z] = l.split('|'); return { cc, i, ar, en, name: ARABIC && ar || en.replace(/, [A-Z]{2}$/, ''), lat: Number(lat), lng: Number(lng), zone: d.zones[z] }; });
}
const kmBetween = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
// أقرب مدينة في العالم لموقع الهاتف، ومنها الدولة وطريقة الحساب. المدينة المشهورة القريبة تُقدَّم على الحي الصغير
async function nearestCity(p) {
  const d = await get('cities'), cos = Math.cos(p.lat * Math.PI / 180); let best = null, top = 1e9, big = null, bigTop = 1e9;
  for (const [cc, [, , text]] of Object.entries(d.lands)) text.split('\n').forEach((l, i) => {
    const [ar, , la, ln] = l.split('|'), dx = ((ln - p.lng + 540) % 360 - 180) * cos, dy = la - p.lat, m = dx * dx + dy * dy;
    if (m < top) { top = m; best = [cc, i]; } if (ar && m < bigTop) { bigTop = m; big = [cc, i]; }
  });
  const one = async ([cc, i]) => (await citiesOf(cc))[i], near = await one(best), known = big && await one(big);
  const city = known && known.cc === near.cc && kmBetween(p, known) < 12 ? known : near;
  return { ...city, km: kmBetween(p, city) };
}
// الطريقة المختارة، أو طريقة بلد الموقع الحالي
const placeLand = () => place ? place.cc || '' : 'EG';
const methodId = () => METHODS[settings.method] ? settings.method : landMethod(placeLand());
const asrHanafi = () => settings.asr === 'hanafi' || (settings.asr !== 'most' && HANAFI.includes(placeLand()));
const placeName = () => place ? place.name || 'موقعك الحالي' : 'القاهرة';
const placeText = () => place?.gps ? place.name ? `حسب موقعك (${place.name})` : 'حسب موقعك' : `حسب ${placeName()}`;

// ---------- تحديد الموقع ----------
const position = o => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, o));
async function savePosition(p) {
  const at = { lat: p.coords.latitude, lng: p.coords.longitude, gps: true, acc: Math.round(p.coords.accuracy || 0) };
  try { const c = await nearestCity(at); at.cc = c.cc; at.lang = LANG; if (c.km < 40) at.name = c.name; } catch (e) { console.warn('city', e?.message || e); if (place?.cc) at.cc = place.cc; }
  place = at; store.set('place', place); alerts.refresh();
  if (['home', 'cities', 'qibla', 'alerts'].includes(document.body.dataset.page)) render();
}
let locating = false;
// الأقمار الصناعية أولًا، وإن لم تصل الإشارة (داخل البيوت) فالشبكة
async function locate() {
  if (!navigator.geolocation) return toast('تحديد الموقع غير متاح على هذا الجهاز');
  if (locating) return; locating = true; toast('جاري تحديد موقعك…');
  try {
    let p; try { p = await position({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }); } catch (e) { if (e.code === 1) throw e; p = await position({ enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }); }
    await savePosition(p); toast(`المواقيت والقبلة الآن ${placeText()}`);
  } catch (e) { toast(e.code === 1 ? 'اسمح لمذكر بالموقع من إعدادات الهاتف، أو اختر مدينتك من القائمة' : 'لم نصل لموقعك. افتح GPS وجرّب في مكان مفتوح، أو اختر مدينتك من القائمة'); } finally { locating = false; }
}
// أول مرة يسأل عن الموقع، وبعدها يتابع بهدوء من سافر أو انتقل لمدينة أخرى
async function followPlace() {
  if (!navigator.geolocation || locating || document.hidden) return;
  if (!place) { if (native('App') && !store.get('asked', false)) { store.set('asked', true); await locate(); } return; }
  // بعد تغيير اللغة يُكتب اسم المدينة باللغة الجديدة
  if (place.name && (place.lang || 'ar') !== LANG) { try { const c = await nearestCity(place); place = { ...place, name: c.name, lang: LANG }; store.set('place', place); render(); } catch {} }
  if (!place.gps && !place.name) { place.gps = true; store.set('place', place); }
  if (!place.gps) return;
  try { const p = await position({ enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }); if (!place.cc || kmBetween(place, { lat: p.coords.latitude, lng: p.coords.longitude }) > 3 + (p.coords.accuracy || 0) / 1000) await savePosition(p); } catch {}
}

// ---------- مواقيت مدن العالم ----------
// تاريخ اليوم والساعة وفرق التوقيت في منطقة أخرى
function zoneNow(zone, lng = 0, now = new Date()) {
  let at;
  try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now).map(x => [x.type, Number(x.value)])); at = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); }
  catch { at = now.getTime() + Math.round(lng / 15) * 36e5; }
  const d = new Date(at);
  return { day: new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12), hours: d.getUTCHours() + d.getUTCMinutes() / 60, offset: Math.round((at - now.getTime()) / 9e5) / 4 };
}
const cityTimes = (c, z = zoneNow(c.zone, c.lng)) => prayerTimes(z.day, c.lat, c.lng, z.offset, METHODS[landMethod(c.cc)], { ramadan: hijri(z.day).month === 9, hanafi: HANAFI.includes(c.cc), makkah: settings.makkah });
// بحث بالعربي عن مدينة اسمها مكتوب بحروف لاتينية: مقارنة الحروف الساكنة المتقاربة
const SOUND = [[/c(?=[eiy])/g, 'S'], [/خ/g, 'K'], [/[شسصزظ]/g, 'S'], [/[ثتط]/g, 'T'], [/[دضذ]/g, 'D'], [/[كق]/g, 'K'], [/[جغ]/g, 'G'], [/ب|پ/g, 'B'], [/ف|ڤ/g, 'F'], [/ر/g, 'R'], [/ل/g, 'L'], [/م/g, 'M'], [/ن/g, 'N'], [/tch|sch|sh|ch|[szʂ]|z/g, 'S'], [/kh|ck|[ckqx]/g, 'K'], [/gh|[gj]/g, 'G'], [/th|t/g, 'T'], [/dh|d/g, 'D'], [/ph|[fv]/g, 'F'], [/[bp]/g, 'B'], [/r/g, 'R'], [/l/g, 'L'], [/m/g, 'M'], [/n/g, 'N']];
const latin = s => s.normalize('NFD').replace(/[\u0300-\u036f‘’'`]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ß/g, 'ss');
const sound = s => { let t = latin(s).replace(/,.*$/, '').replace(/(^|[ -])(al|el|ash|as|at|ad|az|ar|an)[ -]/g, '$1').replace(/(^| )ال(?=...)/g, '$1'); for (const [a, b] of SOUND) t = t.replace(a, b); return t.replace(/[^A-Z]/g, '').replace(/(.)\1+/g, '$1'); };
// غ وج يتبادلان في كتابة الأسماء الأجنبية (برمنغهام وبرمنجهام)
const cityText = s => searchable(s).replace(/غ/g, 'ج').replace(/^ال(?=...)/, '');
function matchCities(list, words, near = '') {
  const q = cityText(words), en = latin(words).trim(), key = /[\u0621-\u064A]/.test(words) ? sound(words) : '';
  if (!q) return list;
  const rank = c => { const n = c.ar && cityText(c.ar), e = latin(c.en); if (n === q || e === en) return 0; if (n && n.startsWith(q) || e.startsWith(en)) return 1; if (n && n.includes(q) || e.includes(en)) return 2; if (key.length > 1 && !c.ar) { const s = c.key ||= sound(c.en); if (s === key) return 3; if (key.length > 2 && s.startsWith(key)) return 4; } return 9; };
  const hits = list.map(c => [rank(c), c]).filter(x => x[0] < 9), sure = near && hits.some(x => x[0] < 3);
  // الشبيه بالنطق فقط إن لم يوجد الاسم نفسه، وفي بلد المستخدم أولًا
  return hits.filter(x => !sure || x[0] < 3 || x[1].cc === near).sort((a, b) => a[0] - b[0] || (b[1].cc === near) - (a[1].cc === near) || (b[1].ar ? 1 : 0) - (a[1].ar ? 1 : 0)).map(x => x[1]);
}
const cityRow = (c, land) => h('a', { class: 'line', href: `#city/${c.cc}/${c.i}` }, h('div', { class: 'grow' }, h('span', {}, c.name), c.ar && land && h('small', { style: 'display:block' }, land), !c.ar && land && h('small', { style: 'display:block' }, land)), art(ui('next', 20)));
let cityWords = '';
const PRAY = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const citiesPage = () => lazy(async () => {
  const d = await get('cities'), lands = Object.entries(d.lands).map(([cc, [name, en]]) => ({ cc, name: landName(d, cc), arabic: name, en })).sort((a, b) => a.name.replace(/^ال/, '').localeCompare(b.name.replace(/^ال/, ''), LANG));
  const input = h('input', { type: 'search', placeholder: 'اسم المدينة أو الدولة', 'aria-label': 'ابحث عن مدينة في العالم', value: cityWords }), out = h('div', { class: 'stack', style: 'gap:12px' });
  const nameOf = Object.fromEntries(lands.map(l => [l.cc, l.name]));
  let known = null, turn = 0, wait;
  const landRow = l => h('a', { class: 'line', href: '#land/' + l.cc }, h('span', { class: 'grow' }, l.name), art(ui('next', 20)));
  const panel = (title, rows) => rows.length > 0 && h('section', { class: 'panel', style: 'padding:14px 18px 4px' }, h('h2', {}, title), rows);
  const draw = async () => {
    const mine = ++turn, q = searchable(input.value), en = latin(input.value).trim(); cityWords = input.value;
    if (!q) return out.replaceChildren(panel(`كل دول العالم: ${ar(lands.length)}`, lands.map(landRow)));
    // المدن المعروفة من كل الدول، ثم بلد المستخدم كاملًا
    if (!known) { out.replaceChildren(h('p', { class: 'muted' }, 'جاري البحث…')); await new Promise(ok => setTimeout(ok, 30)); }
    known ||= (await Promise.all(lands.map(l => citiesOf(l.cc)))).flat();
    if (mine !== turn) return;
    const l = lands.filter(x => searchable(x.name).includes(q) || searchable(x.arabic).includes(q) || latin(x.name).includes(en) || latin(x.en).startsWith(en)), home = placeLand(), hits = q.length > 1 ? matchCities(known, input.value, home || 'EG').slice(0, 40) : [];
    out.replaceChildren(...[panel('دول', l.map(landRow)), panel('مدن', hits.map(c => cityRow(c, nameOf[c.cc]))), !l.length && !hits.length && h('p', { class: 'muted' }, 'لا توجد نتيجة. جرّب الاسم بالإنجليزية، أو اضغط «حدد موقعي» وستُحسب المواقيت لمكانك بالضبط.')].filter(Boolean));
  };
  input.oninput = () => { clearTimeout(wait); wait = setTimeout(draw, 200); }; await draw();
  const set = patch => { change(patch, false); alerts.refresh(); render(); };
  const select = (label, value, options, pick) => h('label', { class: 'field' }, h('span', {}, label), h('select', { class: 'input', onchange: e => pick(e.target.value) }, options.map(([v, name]) => h('option', { value: v, selected: v === value ? '' : null }, name))));
  const tune = settings.tune || {};
  return h('div', { class: 'narrow stack' }, h('div', { class: 'panel pad stack', style: 'gap:14px' }, h('div', {}, h('small', {}, 'مواقيت التطبيق الآن'), h('h2', {}, placeName()), h('small', { style: 'display:block' }, place?.gps ? `من موقع هاتفك${place.acc ? `، بدقة ${ar(place.acc)} متر` : ''}. يتحدث وحده إذا سافرت` : place ? 'مدينة اخترتها' : 'لم تحدد مكانك بعد')), h('button', { class: 'btn solid wide row', style: 'justify-content:center', onclick: locate }, art(ui('pin', 20)), place?.gps ? 'تحديث موقعي' : 'حدد موقعي')),
    h('details', { class: 'panel group' }, h('summary', {}, h('div', { class: 'grow' }, h('b', {}, 'طريقة الحساب'), h('small', { style: 'display:block' }, METHODS[methodId()].name))), h('div', { class: 'wish stack', style: 'gap:16px' },
      select('الفجر والعشاء', settings.method || 'auto', [['auto', 'تلقائي حسب البلد'], ...Object.entries(METHODS).map(([id, m]) => [id, m.name])], v => set({ method: v })),
      select('العصر', settings.asr || 'auto', [['auto', 'تلقائي حسب البلد'], ['most', 'جمهور الفقهاء'], ['hanafi', 'المذهب الحنفي']], v => set({ asr: v })),
      switchLine('إذا بلغ النهار ١٨ ساعة، قدّر الأوقات على مكة', !!settings.makkah, v => { set({ makkah: v }); return true; }),
      h('p', { class: 'muted' }, 'لبلاد أقصى الشمال، وهو ما اختارته دار الإفتاء المصرية. وإن كان في مدينتك مسجد له تقويم فاتبعه.'),
      h('div', {}, h('b', {}, 'ضبط الدقائق'), h('p', { class: 'muted' }, 'لو أذان مسجدك يسبق أو يتأخر دقائق.'), PRAY.map(k => h('div', { class: 'line' }, NAMES[k], stepper(tune[k] || 0, -30, 30, v => v ? `${v > 0 ? '+' : '−'}${ar(Math.abs(v))}` : ar(0), v => { change({ tune: { ...settings.tune, [k]: v } }, false); clearTimeout(tuneWait); tuneWait = setTimeout(() => alerts.refresh(), 800); })))))),
    h('label', { class: 'search' }, art(ui('search', 22)), input), out, h('p', { class: 'muted' }, 'أسماء المدن ومواقعها من GeoNames (CC BY 4.0).'));
});
let tuneWait;
const landPage = (_, cc) => lazy(async () => {
  const d = await get('cities'); if (!d.lands[cc]) cc = 'EG';
  $('#bar h1').textContent = landName(d, cc);
  const list = await citiesOf(cc), sorted = [...list], input = h('input', { type: 'search', placeholder: 'اسم المدينة، بالعربي أو الإنجليزي', 'aria-label': 'ابحث عن مدينة' }), box = h('div', { class: 'panel', style: 'padding:4px 18px' }), info = h('p', { class: 'muted', role: 'status' });
  let wait; const draw = () => { const hits = matchCities(sorted, input.value); info.textContent = hits.length > 80 ? `${ar(hits.length)} مدينة وبلدة. اكتب الاسم لتصل أسرع.` : hits.length ? '' : 'لا توجد نتيجة. جرّب الاسم بالإنجليزية.'; box.hidden = !hits.length; box.replaceChildren(...hits.slice(0, 80).map(c => cityRow(c))); };
  input.oninput = () => { clearTimeout(wait); wait = setTimeout(draw, 150); }; draw();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, h('label', { class: 'search' }, art(ui('search', 22)), input), info, box);
});
const cityPage = (_, cc, i) => lazy(async () => {
  const d = await get('cities'), list = await citiesOf(d.lands[cc] ? cc : 'EG'), c = list[i] || list[0]; $('#bar h1').textContent = c.name;
  const local = h('b', { class: 'sum' }), rows = h('div', { class: 'panel', style: 'padding:4px 18px' });
  every(() => { const z = zoneNow(c.zone, c.lng), t = cityTimes(c, z), next = Object.keys(NAMES).find(k => k !== 'sunrise' && t[k] > z.hours);
    local.textContent = HOURS24 ? clock(z.hours) : `${clock(z.hours)} ${z.hours < 12 ? 'صباحًا' : 'مساءً'}`;
    rows.replaceChildren(...Object.keys(NAMES).map(k => h('div', { class: 'line' + (k === next ? ' next-one' : '') }, h('span', { class: 'grow' }, NAMES[k], k === next && h('small', {}, ' القادمة')), h('b', {}, clock(t[k]))))); }, 30000);
  const same = Math.abs(zoneNow(c.zone, c.lng).offset + new Date().getTimezoneOffset() / 60) < .01;
  const use = () => { if (!same && !confirm(`توقيت ${c.name} يختلف عن توقيت هاتفك. لو جعلتها مدينتك ستظهر المواقيت بساعة هاتفك. هل تكمل؟`)) return; place = { lat: c.lat, lng: c.lng, name: c.name, cc: c.cc, lang: LANG }; store.set('place', place); alerts.refresh(); toast(`المواقيت الآن حسب ${c.name}`); location.hash = 'home'; };
  return h('div', { class: 'narrow stack' }, h('div', { class: 'panel pad', style: 'text-align:center' }, h('small', { style: 'display:block' }, `الساعة الآن في ${c.name}، ${landName(d, c.cc)}`), local), rows,
    h('button', { class: 'btn solid wide', onclick: use }, 'اجعلها مدينتي'), h('p', { class: 'muted' }, `بتوقيت ${c.name}. طريقة الحساب: ${METHODS[landMethod(c.cc)].name}. قد يختلف الوقت دقائق عن التقويم المحلي، والمرجع أذان المسجد هناك.${Math.abs(c.lat) >= 48 ? ' وفي الصيف قد لا يغيب الشفق في هذه البلاد، فيُقدَّر الفجر والعشاء بنسبة من الليل. وإذا لم تغب الشمس أو لم تطلع تُقدَّر الأوقات على مكة.' : ''}`));
});

// ---------- المفضلة ----------
const favs = { list: store.get('favs', []), has(t) { return this.list.some(x => x[0] === t); },
  flip(t, src) { this.list = this.has(t) ? this.list.filter(x => x[0] !== t) : [[t, src || ''], ...this.list]; store.set('favs', this.list); return this.has(t); } };
function star(text, src) {
  const b = round('star', '', () => { const on = favs.flip(text, src); draw(); toast(on ? 'أُضيف إلى المفضلة' : 'أُزيل من المفضلة'); });
  const draw = () => { const on = favs.has(text); b.className = 'round fav' + (on ? ' on' : ''); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'إزالة من المفضلة' : 'أضف إلى المفضلة'; b.setAttribute('aria-label', b.title); };
  draw(); return b;
}
const favsPage = () => favs.list.length ? h('div', { class: 'narrow stack', style: 'gap:14px' }, favs.list.map(([t, s]) => wish(t, s)))
  : h('div', { class: 'state' }, art(arch('gem')), h('h2', {}, 'لا يوجد شيء في المفضلة بعد'), h('p', { class: 'muted' }, 'اضغط النجمة بجوار أي ذكر أو دعاء وستجده هنا.'), h('a', { class: 'btn solid row', href: '#hisn' }, 'افتح الأذكار والأدعية'));

// ---------- دعاء اليوم: من أدعية القرآن وجوامع الدعاء ----------
async function duaOn(d = new Date()) { const x = await get('hisn'), all = x.quran.map((q, i) => [q[0], q[1], `#surah/${q[2]}/${q[3]}`]).flatMap((q, i) => x.jawami[i] ? [q, x.jawami[i]] : [q]); return all[Math.floor(noon(d).getTime() / DAY) % all.length]; }
const dayDua = () => lazy(async () => {
  const [text, src, href] = await duaOn();
  const picture = async () => { await shareAyahPicture(text, src); if (!$('#ayah').open) $('#ayah').showModal(); };
  return h('div', { class: 'narrow stack' }, wish(text, src, href && h('a', { class: 'btn', href }, 'في المصحف'), href && ayahsMeaning(Number(href.split('/')[1]), refAyahs(src, 1))), h('button', { class: 'btn solid wide', onclick: () => picture().catch(() => toast('تعذر رسم الصورة')) }, 'شاركه كصورة'), h('a', { class: 'btn wide row', style: 'justify-content:center', href: '#favs' }, 'أدعيتك المفضلة'));
});
function duaEntry(entry) { const e = entry('dua', '#daydua', 'دعاء اليوم', '…'); if (!ARABIC) { e.querySelector('small').textContent = 'دعاء جديد كل يوم'; return e; } duaOn().then(([t]) => { const s = bareName(t.split('\n')[0]).replace(/ٱ/g, 'ا').replace(/[^\u0621-\u064A ]/g, '').replace(/ +/g, ' ').trim(); e.querySelector('small').textContent = s.length > 44 ? s.slice(0, 44).replace(/ \S*$/, '') + '…' : s; }).catch(() => e.remove()); return e; }

// ---------- ترتيب الصفحة الرئيسية ----------
const HOME_MAX = 11;
const homeCatalog = () => Object.fromEntries([['المصحف', 'quran', 'quran'], ['الأذكار', 'adhkar', 'adhkar'], ['السبحة', 'tasbih', 'tasbih'], ...menu().flatMap(g => g[1])].filter(x => !x[2].startsWith('http')).map(x => [x[2], x]));
const homeDefault = () => settings.big ? ['quran', 'adhkar', 'tasbih', 'prayers', 'qibla'] : ['quran', 'adhkar', 'tasbih', 'khatma', 'prayers', 'ramadan', 'qibla'];
const homeKeys = () => { const all = homeCatalog(), mine = (settings.home || []).filter(k => all[k]); return mine.length ? mine : homeDefault(); };
const homeTiles = () => { const all = homeCatalog(); return homeKeys().map(k => section(all[k][0], all[k][1], '#' + k)); };
function arrangePage() {
  const all = homeCatalog(), box = h('div', { class: 'stack' });
  const save = list => { change({ home: list }, false); draw(); };
  const draw = () => {
    const mine = homeKeys(), rest = Object.keys(all).filter(k => !mine.includes(k));
    const move = (i, d) => { const l = [...mine]; [l[i], l[i + d]] = [l[i + d], l[i]]; save(l); };
    const off = (b, no) => { b.disabled = no; return b; };
    box.replaceChildren(h('div', { class: 'panel pad' }, h('h2', {}, 'على الصفحة الرئيسية'), mine.map((k, i) => h('div', { class: 'line arrange' }, art(arch(all[k][1])), h('span', { class: 'grow' }, all[k][0]), off(round('up', `ارفع ${all[k][0]}`, () => move(i, -1)), i === 0), off(round('down', `أنزل ${all[k][0]}`, () => move(i, 1)), i === mine.length - 1), off(round('minus', `أزل ${all[k][0]}`, () => save(mine.filter(x => x !== k))), mine.length === 1)))),
      h('div', { class: 'panel pad' }, h('h2', {}, 'أضف قسمًا'), h('p', { class: 'muted' }, mine.length >= HOME_MAX ? `وصلت إلى ${ar(HOME_MAX)} قسمًا. أزل قسمًا لتضيف غيره.` : 'كل الأقسام تبقى موجودة أيضًا في «المزيد».'), rest.map(k => h('div', { class: 'line arrange' }, art(arch(all[k][1])), h('span', { class: 'grow' }, all[k][0]), off(round('plus', `أضف ${all[k][0]}`, () => save([...mine, k])), mine.length >= HOME_MAX)))),
      h('button', { class: 'btn wide', onclick: () => { change({ home: null }, false); draw(); toast('رجع الترتيب الأصلي'); } }, 'رجّع الترتيب الأصلي'));
  };
  draw(); return h('div', { class: 'narrow' }, box);
}
