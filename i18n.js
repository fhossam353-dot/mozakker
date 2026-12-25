// لغات البرنامج. النصوص الأصلية بالعربية داخل الكود، ولكل لغة قاموس في data/lang يترجمها عند ظهورها على الشاشة.
// نص القرآن والأذكار يبقى بالعربية دائمًا، وتحته ترجمة معناه.
// [الاسم، تنسيق الأرقام والتواريخ، ترجمة معاني القرآن في AlQuran Cloud، اسم المترجم، من اليمين]
const LANGS = {
  ar: ['العربية', 'ar-EG', '', '', true],
  en: ['English', 'en-GB', 'en.sahih', 'Saheeh International'],
  fr: ['Français', 'fr-FR', 'fr.hamidullah', 'Muhammad Hamidullah'],
  tr: ['Türkçe', 'tr-TR', 'tr.diyanet', 'Diyanet İşleri'],
  ru: ['Русский', 'ru-RU', 'ru.kuliev', 'Эльмир Кулиев'],
  id: ['Bahasa Indonesia', 'id-ID', 'id.indonesian', 'Kementerian Agama RI'],
  ur: ['اردو', 'ur-PK', 'ur.jalandhry', 'فتح محمد جالندھری', true],
  fa: ['فارسی', 'fa-IR', 'fa.khorramdel', 'مصطفی خرم‌دل', true],
  bn: ['বাংলা', 'bn-BD', 'bn.bengali', 'মুহিউদ্দীন খান'],
  hi: ['हिन्दी', 'hi-IN', 'hi.farooq', 'मुहम्मद फ़ारूक़ ख़ान'],
  ms: ['Bahasa Melayu', 'ms-MY', 'ms.basmeih', 'Abdullah Muhammad Basmeih'],
  ha: ['Hausa', 'en-GB', 'ha.gumi', 'Abubakar Mahmoud Gumi'],
  uz: ['O‘zbekcha', 'uz-UZ', 'uz.sodik', 'Muhammad Sodik Muhammad Yusuf'],
  sw: ['Kiswahili', 'sw-TZ', 'sw.barwani', 'Ali Muhsin Al-Barwani'],
  so: ['Soomaali', 'en-GB', 'so.abduh', 'Mahmud Muhammad Abduh'],
  zh: ['中文', 'zh-CN', 'zh.jian', '马坚']
};
const LANG = (() => {
  const saved = store.get('lang', '');
  if (LANGS[saved]) return saved;
  // من يستخدم البرنامج من قبل يبقى على العربية، والجديد يأخذ لغة هاتفه
  const old = ['settings', 'alerts', 'place', 'last', 'update', 'asked'].some(k => store.get(k, null) != null);
  const mine = old ? 'ar' : (navigator.languages || [navigator.language || 'ar']).map(l => l.slice(0, 2).toLowerCase().replace('in', 'id')).find(l => LANGS[l]) || 'en';
  store.set('lang', mine); return mine;
})();
const [, LOCALE, QURAN_TR, QURAN_BY, RTL] = LANGS[LANG], ARABIC = LANG === 'ar';
// لغات لا يعرف متصفح الهاتف أسماء أيامها وشهورها: الأيام من الأحد، ثم الشهور الميلادية، ثم الهجرية
const DATES = {
  uz: ['yakshanba|dushanba|seshanba|chorshanba|payshanba|juma|shanba', 'yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|oktabr|noyabr|dekabr', 'Muharram|Safar|Rabiulavval|Rabiussoniy|Jumodulavval|Jumodussoniy|Rajab|Sha\'bon|Ramazon|Shavvol|Zulqa\'da|Zulhijja', 'hijriy'],
  ha: ['Lahadi|Litinin|Talata|Laraba|Alhamis|Juma\'a|Asabar', 'Janairu|Fabrairu|Maris|Afirilu|Mayu|Yuni|Yuli|Agusta|Satumba|Oktoba|Nuwamba|Disamba', 'Muharram|Safar|Rabi\'ul Awwal|Rabi\'us Sani|Jumada Ula|Jumada Akhir|Rajab|Sha\'aban|Ramadan|Shawwal|Zulkida|Zulhijja', 'H'],
  so: ['Axad|Isniin|Talaado|Arbaco|Khamiis|Jimce|Sabti', 'Janaayo|Febraayo|Maarso|Abriil|Maajo|Juun|Luuliyo|Ogosto|Sebtembar|Oktoobar|Nofembar|Desembar', 'Muxarram|Safar|Rabiicul Awal|Rabiicu Thaani|Jumaadul Awal|Jumaadu Thaani|Rajab|Shacbaan|Ramadaan|Shawaal|Dul-Qicda|Dul-Xijja', 'H']
}[LANG]?.map(x => x.split('|'));
function dateText(d, o) {
  if (!DATES) return d.toLocaleDateString(LOCALE, o);
  const day = o.weekday && DATES[0][d.getDay()], date = o.month === 'numeric' ? `${d.getDate()}/${d.getMonth() + 1}` : [o.day && d.getDate(), o.month && DATES[1][d.getMonth()], o.year && d.getFullYear()].filter(Boolean).join(LANG === 'uz' && o.day ? '-' : ' ').replace(/-(\d{4})$/, ' $1');
  return [day, date].filter(Boolean).join(', ');
}
document.documentElement.lang = LANG; document.documentElement.dir = RTL ? 'rtl' : 'ltr';
const SURAH_LATIN = 'Al-Fatihah|Al-Baqarah|Ali Imran|An-Nisa|Al-Ma\'idah|Al-An\'am|Al-A\'raf|Al-Anfal|At-Tawbah|Yunus|Hud|Yusuf|Ar-Ra\'d|Ibrahim|Al-Hijr|An-Nahl|Al-Isra|Al-Kahf|Maryam|Ta-Ha|Al-Anbiya|Al-Hajj|Al-Mu\'minun|An-Nur|Al-Furqan|Ash-Shu\'ara|An-Naml|Al-Qasas|Al-Ankabut|Ar-Rum|Luqman|As-Sajdah|Al-Ahzab|Saba|Fatir|Ya-Sin|As-Saffat|Sad|Az-Zumar|Ghafir|Fussilat|Ash-Shura|Az-Zukhruf|Ad-Dukhan|Al-Jathiyah|Al-Ahqaf|Muhammad|Al-Fath|Al-Hujurat|Qaf|Adh-Dhariyat|At-Tur|An-Najm|Al-Qamar|Ar-Rahman|Al-Waqi\'ah|Al-Hadid|Al-Mujadilah|Al-Hashr|Al-Mumtahanah|As-Saff|Al-Jumu\'ah|Al-Munafiqun|At-Taghabun|At-Talaq|At-Tahrim|Al-Mulk|Al-Qalam|Al-Haqqah|Al-Ma\'arij|Nuh|Al-Jinn|Al-Muzzammil|Al-Muddaththir|Al-Qiyamah|Al-Insan|Al-Mursalat|An-Naba|An-Nazi\'at|Abasa|At-Takwir|Al-Infitar|Al-Mutaffifin|Al-Inshiqaq|Al-Buruj|At-Tariq|Al-A\'la|Al-Ghashiyah|Al-Fajr|Al-Balad|Ash-Shams|Al-Layl|Ad-Duha|Ash-Sharh|At-Tin|Al-Alaq|Al-Qadr|Al-Bayyinah|Az-Zalzalah|Al-Adiyat|Al-Qari\'ah|At-Takathur|Al-Asr|Al-Humazah|Al-Fil|Quraysh|Al-Ma\'un|Al-Kawthar|Al-Kafirun|An-Nasr|Al-Masad|Al-Ikhlas|Al-Falaq|An-Nas'.split('|');
const SURAH_ARABIC = 'الفاتحة|البقرة|آل عمران|النساء|المائدة|الأنعام|الأعراف|الأنفال|التوبة|يونس|هود|يوسف|الرعد|إبراهيم|الحجر|النحل|الإسراء|الكهف|مريم|طه|الأنبياء|الحج|المؤمنون|النور|الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجدة|الأحزاب|سبأ|فاطر|يس|الصافات|ص|الزمر|غافر|فصلت|الشورى|الزخرف|الدخان|الجاثية|الأحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|النجم|القمر|الرحمن|الواقعة|الحديد|المجادلة|الحشر|الممتحنة|الصف|الجمعة|المنافقون|التغابن|الطلاق|التحريم|الملك|القلم|الحاقة|المعارج|نوح|الجن|المزمل|المدثر|القيامة|الإنسان|المرسلات|النبأ|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الأعلى|الغاشية|الفجر|البلد|الشمس|الليل|الضحى|الشرح|التين|العلق|القدر|البينة|الزلزلة|العاديات|القارعة|التكاثر|العصر|الهمزة|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الإخلاص|الفلق|الناس'.split('|');
let SURAHS = RTL ? SURAH_ARABIC : SURAH_LATIN;
const surahName = n => SURAHS[n - 1];
let tr = s => s, meaningOf = () => '';
if (!ARABIC) {
  const load = f => { try { const x = new XMLHttpRequest(); x.open('GET', `data/lang/${f}.json`, false); x.send(); return JSON.parse(x.responseText); } catch (e) { console.warn('lang', f, e?.message || e); return {}; } };
  const DICT = load(LANG), AR = /[\u0621-\u064A،؛؟]/, LETTER = /[\u0621-\u064A]/, MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, NUM = /\p{Nd}+(?:[:.,٫٬]\p{Nd}+)*/gu, NUMS = '(\\p{Nd}+(?:[:.,٫٬]\\p{Nd}+)*)';
  const west = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/٫/g, '.').replace(/٪/g, '%');
  const digits = s => ['fa', 'bn'].includes(LANG) ? s.replace(/\d/g, d => Number(d).toLocaleString(LOCALE)) : s;
  const comma = RTL ? '، ' : LANG === 'zh' ? '，' : ', ', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (DICT['@surahs']) SURAHS = DICT['@surahs'].split('|');
  // جمل فيها أسماء: {0} نص يُترجم وحده، و# رقم
  const RULES = Object.keys(DICT).filter(k => /\{\d\}/.test(k)).sort((a, b) => b.replace(/\{\d\}/g, '').length - a.replace(/\{\d\}/g, '').length).map(k => {
    const slots = []; const re = esc(k).replace(/\\\{(\d)\\\}|#/g, (m, n) => { slots.push(n ? '{' + n + '}' : '#'); return n ? '([\\s\\S]*?)' : NUMS; });
    return [new RegExp(`^${re}$`, 'u'), slots, DICT[k]];
  });
  const fill = (out, nums) => { let i = 0; return out.split(/(#\d?|\{\d\})/).map((p, k) => p[0] === '{' && k % 2 ? p : k % 2 ? nums[p[1] ? p[1] - 1 : i++] ?? '' : digits(p)).join(''); };
  const place = Object.fromEntries(SURAH_ARABIC.map((s, i) => [s.replace(/[أإآ]/g, 'ا'), i + 1]));
  const surah = s => {
    const t = s.replace(MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/^سور[ةه] /, '').trim(), m = /^(.*?)(?: (\p{Nd}[\p{Nd} ،و-]*(?:الى \p{Nd}+)?))?$/u.exec(t);
    if (!m || !place[m[1]]) return null;
    // «ص» و«ق» و«الناس» قد تكون حرفًا أو كلمة عادية، فلا تُعامل كسورة إلا مع كلمة سورة أو رقم
    if (!m[2] && !/^سُ?ور/.test(s) && ['ص', 'ق', 'الناس', 'محمد', 'نوح', 'يونس', 'هود', 'يوسف', 'ابراهيم', 'مريم', 'لقمان', 'الفجر', 'العصر', 'الحج', 'الشمس', 'القمر', 'الليل', 'الرحمن'].includes(m[1])) return null;
    return surahName(place[m[1]]) + (m[2] ? ' ' + digits(west(m[2]).replace(/ الى /, '-').replace(/ و/g, ', ').trim()) : '');
  };
  const pieces = (s, split, join) => { const p = s.split(split); if (p.length < 2) return null; const t = p.map(x => LETTER.test(x) ? find(x.trim()) : x); return (RTL ? t.some((x, i) => x != null && x !== p[i]) : t.every(x => x != null)) ? t.map((x, i) => x ?? p[i]).join(join) : null; };
  function find(s) {
    if (!LETTER.test(s)) return s.replace(/،\s*/g, comma).replace(/؛/g, RTL ? '؛' : ';').replace(/؟/g, RTL ? '؟' : '?');
    const w = west(s.replace(/\s+/g, ' ').trim());
    if (DICT[w] != null) return digits(DICT[w]);
    const nums = [], k = w.replace(NUM, m => { nums.push(m); return '#'; });
    if (DICT[k] != null) return fill(DICT[k], nums);
    const sura = surah(w); if (sura) return sura;
    for (const [re, slots, out] of RULES) {
      const m = re.exec(w); if (!m) continue;
      const vals = {}, n = []; slots.forEach((x, i) => { if (x === '#') n.push(m[i + 1]); else vals[x] = AR.test(m[i + 1]) ? tr(m[i + 1]) : m[i + 1]; });
      return fill(out, n).replace(/\{\d\}/g, x => vals[x] ?? '');
    }
    const edge = /^([،:.؛]?)\s*(.*?)\s*([،:.؛]?)$/u.exec(w);
    if (edge && (edge[1] || edge[3])) { const t = find(edge[2]), P = { '،': comma.trim(), '؛': ';' }; if (t != null) return (edge[1] ? (P[edge[1]] || edge[1]) + ' ' : '') + t + (P[edge[3]] || edge[3]); }
    // «الفجر الاثنين»: كلمة معروفة وبعدها رقم أو نص تُرجم من قبل
    const tail = /^(\S+) ([^\u0621-\u064A]+)$/.exec(w); if (tail && DICT[tail[1]] != null) return DICT[tail[1]] + ' ' + tail[2];
    // في الأردية والفارسية أسماء الأيام والشهور من الهاتف مكتوبة بحروف عربية أيضًا
    const first = RTL && /^(\S+) (.+)$/.exec(w); if (first && DICT[first[1]] != null) return DICT[first[1]] + ' ' + (find(first[2]) ?? first[2]);
    return pieces(w, /(?<=[.؟!])\s+/, ' ') ?? pieces(w, /،\s*/, comma) ?? pieces(w, /:\s+/, ': ') ?? pieces(w, /\s+و(?=[\u0621-\u064A])/, comma);
  }
  const memo = new Map();
  tr = s => {
    if (typeof s !== 'string' || !AR.test(s)) return s;
    let hit = memo.get(s); if (hit !== undefined) return hit;
    hit = s.split('\n').map(line => { if (!AR.test(line)) return line; const t = find(line); if (t == null) { window.__miss?.add(line.trim()); return line; } return /^\s*/.exec(line)[0] + t + /\s*$/.exec(line)[0]; }).join('\n');
    if (memo.size > 4000) memo.clear(); memo.set(s, hit); return hit;
  };
  // ترجمة معاني الأذكار: المفتاح هو الحروف بدون تشكيل
  const bones = s => s.replace(MARKS, '').replace(/[أإآٱاءؤئىي\s]/g, '').replace(/[^\u0621-\u064A]/g, ''), ADHKAR_TR = load(LANG + '-adhkar');
  meaningOf = s => ADHKAR_TR[bones(s)] || '';
  // كل ما يظهر على الشاشة يمر من هنا، ما عدا نص القرآن والأذكار وما يكتبه المستخدم
  const SACRED = '.arabic, .verse, .ayahs, .basmala, .dhikr > p, .phrase p, .found p, .names b, .cartouche, .waqf, .meaning, mark, textarea, input, script, style, [lang=ar]', ATTRS = ['aria-label', 'title', 'placeholder', 'alt'], mine = new WeakMap();
  const text = n => { const p = n.parentElement; if (!p || mine.get(n) === n.data || !AR.test(n.data) || p.closest(SACRED)) return; const t = tr(n.data); if (t !== n.data) { mine.set(n, t); n.data = t; } };
  const attrs = e => { for (const a of ATTRS) { const v = e.getAttribute(a); if (v && AR.test(v) && e['_' + a] !== v) { const t = tr(v); e['_' + a] = t; if (t !== v) e.setAttribute(a, t); } } };
  // معنى الذكر يظهر تحت نصه، ويتغير معه
  const GLOSS = '.arabic:not(.meaning), .dhikr > p:not(.meaning)';
  const gloss = p => {
    if (!p?.isConnected && !p?.parentElement) return; const t = p.dataset.own ? '' : meaningOf(p.textContent); let next = p.nextElementSibling; if (!next?.classList.contains('auto')) next = null;
    if (!t) return next?.remove(); if (!next) { next = document.createElement('p'); next.className = 'meaning auto'; next.dir = 'auto'; p.after(next); } if (next.textContent !== t) next.textContent = t;
  };
  const walk = root => {
    if (root.nodeType === 3) { if (root.parentElement?.matches(GLOSS)) gloss(root.parentElement); return text(root); } if (root.nodeType !== 1) return;
    if (root.matches(GLOSS)) gloss(root); root.querySelectorAll(GLOSS).forEach(gloss); attrs(root); const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? text(n) : attrs(n);
  };
  new MutationObserver(list => { for (const m of list) m.type === 'characterData' ? text(m.target) : m.type === 'attributes' ? attrs(m.target) : m.addedNodes.length ? m.addedNodes.forEach(walk) : m.target.matches?.(GLOSS) && gloss(m.target); })
    .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  const ask = window.confirm.bind(window); window.confirm = s => ask(tr(s));
  document.title = tr(document.title);
}
// الترجمة الأوزبكية مكتوبة بالحروف الكيريلية، والبرنامج باللاتينية
const UZ = Object.fromEntries('а=a б=b в=v г=g д=d ё=yo ж=j з=z и=i й=y к=k л=l м=m н=n о=o п=p р=r с=s т=t у=u ф=f х=x ц=s ч=ch ш=sh щ=sh ъ=ʼ ы=i ь= э=e ю=yu я=ya ў=oʻ қ=q ғ=gʻ ҳ=h'.split(' ').map(x => x.split('=')));
const uzLatin = s => s.normalize('NFC').replace(/(^|[^\p{L}]|[аоуэиёюяўъь])е/giu, (m, b) => b + (m.endsWith('Е') ? 'Ye' : 'ye')).replace(/ц/g, (m, i, t) => /[аоуэиеёюяў]/i.test(t[i - 1] || '') ? 'ts' : 's')
  .replace(/[Ѐ-ӿ]/g, c => { const l = c.toLowerCase(), t = l === 'е' ? 'e' : UZ[l] ?? c; return c === l ? t : t[0] === undefined ? '' : t[0].toUpperCase() + t.slice(1); });
// ترجمة معاني القرآن كاملة: تُحمَّل مرة واحدة وتبقى على الجهاز
let quranTr = null;
function quranMeaning(n) {
  quranTr ||= (async () => {
    let box = null; const key = 'https://mozakker.local/' + QURAN_TR;
    try { box = await caches.open('mozakker-data'); const hit = await box.match(key); if (hit) return await hit.json(); } catch {}
    const r = await fetch(API + 'quran/' + QURAN_TR); if (!r.ok) throw new Error(r.status);
    const all = (await r.json()).data.surahs.map(s => s.ayahs.map(a => LANG === 'uz' ? uzLatin(a.text) : a.text));
    try { await box?.put(key, new Response(JSON.stringify(all))); } catch {}
    return all;
  })().catch(e => { quranTr = null; throw e; });
  return quranTr.then(all => all[n - 1]);
}
// فقرة فيها ترجمة معاني آيات محددة
function ayahsMeaning(n, list) {
  if (ARABIC) return null; const p = h('p', { class: 'meaning', dir: 'auto' }, '…');
  quranMeaning(n).then(t => p.textContent = list.map(k => t[k - 1]).join(' ')).catch(() => p.remove()); return p;
}
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
