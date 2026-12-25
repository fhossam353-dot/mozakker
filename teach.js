// تعليم الصلاة والوضوء: شخص مرسوم يتحرك مع كل ركن. الوجه بدون ملامح.
// كل وضع: الورك، زاوية الجذع، الكاحل، اليد. الركبة والكوع يُحسبان حتى تبقى أطوال الأطراف ثابتة.
const POSES = {
  stand: { hip: [140, 107.2], lean: 0, foot: [140, 199], hand: [146, 113] },
  takbir: { hip: [140, 107.2], lean: 0, foot: [140, 199], hand: [151, 35] },
  qiyam: { hip: [140, 107.2], lean: 0, foot: [140, 199], hand: [153, 77] },
  ruku: { hip: [128, 108.2], lean: 88, foot: [138, 199], hand: [141, 153], head: 92 },
  sujud: { hip: [140, 154], lean: 117, foot: [104, 196], hand: [190, 200], head: 128, nod: 100 },
  sit: { hip: [111, 181], lean: 0, foot: [106, 197], hand: [135, 181] },
  // هيئة المرأة: تنخفض وتضم بعضها في السجود
  sujudW: { hip: [134, 160], lean: 112, foot: [103, 197], hand: [185, 200], head: 126, nod: 100 }
};
const LIMB = { thigh: 46, shin: 46, torso: 58, neck: 21, arm: 33, fore: 32 };
function bend(a, b, l1, l2, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - .01, Math.hypot(dx, dy) || .01), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, l1 * l1 - k * k)), ux = dx / d, uy = dy / d;
  return [a[0] + ux * k - uy * q * side, a[1] + uy * k + ux * q * side];
}
const toward = (p, deg, l) => [p[0] + Math.sin(deg * Math.PI / 180) * l, p[1] - Math.cos(deg * Math.PI / 180) * l];
function figure(pose, turn = 0, finger = false, woman = false) {
  const { hip, lean, foot, hand } = pose, neck = toward(hip, lean, LIMB.torso), head = toward(neck, pose.head ?? lean + 4, LIMB.neck), knee = bend(hip, foot, LIMB.thigh, LIMB.shin, -1), elbow = bend(neck, hand, LIMB.arm, LIMB.fore, lean > 60 && lean < 100 && !woman ? -1 : 1);
  const P = p => p.map(v => v.toFixed(1)).join(' '), skin = '#C98F62', robe = woman ? 'var(--main)' : '#F4F6F8', shade = woman ? 'var(--deep)' : '#D5DEE6', edge = woman ? 'var(--deep)' : '#B9C6D1';
  const flat = foot[1] < 198 ? `M${P([foot[0] - 11, foot[1] - 3])}l-4 8` : `M${P([foot[0] - 2, foot[1] + 2])}l24 1`, line = (pts, w, c) => `<path d="M${pts.map(P).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const body = c => o => line([hip, knee, tall > 0 ? [foot[0], foot[1] - 14 * Math.min(1, tall)] : foot], 25 + o, c) + line([neck, hip], 33 + o, c), tilt = pose.nod ?? pose.head ?? lean, tall = Math.max(0, Math.hypot(hip[0] - foot[0], hip[1] - foot[1]) - 80) / 12;
  const skirt = o => tall > 0 ? `<path d="M${P([hip[0] - 13 - o, hip[1]])}L${P([hip[0] + 13 + o, hip[1]])}L${P([foot[0] + 12 + 7 * tall + o, foot[1] - 1 + o])}L${P([foot[0] - 12 - 7 * tall - o, foot[1] - 1 + o])}z" fill="${o ? edge : robe}"/>` : '';
  const cloth = [toward(neck, lean + 180, 26), neck, head];
  return `<path d="${flat}" stroke="${skin}" stroke-width="8" stroke-linecap="round" fill="none"/>` + body(edge)(3) + skirt(1.5) + body(robe)(0) + skirt(0) +
    `<circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="13.500" fill="${turn > 0 ? (woman ? shade : '#4A3426') : skin}"/>` +
    (woman ? line(cloth, 30, shade) + (turn > 0 ? '' : `<circle cx="${toward(head, tilt + 90, turn < 0 ? 0 : 6).map(v => v.toFixed(1)).join('" cy="')}" r="8.500" fill="${skin}"/>`)
      : `<g transform="translate(${P(head)}) rotate(${tilt.toFixed(1)})"><path d="M-14 -2a14 14 0 0 1 28 0z" fill="#fff" stroke="${edge}" stroke-width="1.500"/>${turn ? '' : `<path d="M13 1l4 4-4 2z" fill="${skin}"/><circle cx="-2" cy="4" r="3" fill="#B57B50"/>`}</g>`) +
    line([neck, elbow, hand], 16, edge) + line([neck, elbow, hand], 13, shade) + `<circle cx="${hand[0].toFixed(1)}" cy="${hand[1].toFixed(1)}" r="6.500" fill="${skin}"/>` + (finger ? `<path d="M${P(hand)}l13 -3" stroke="${skin}" stroke-width="4" stroke-linecap="round"/>` : '');
}
const blend = (a, b, t) => ({ hip: a.hip.map((v, i) => v + (b.hip[i] - v) * t), foot: a.foot.map((v, i) => v + (b.foot[i] - v) * t), hand: a.hand.map((v, i) => v + (b.hand[i] - v) * t), lean: a.lean + (b.lean - a.lean) * t, nod: (a.nod ?? a.head ?? a.lean) + ((b.nod ?? b.head ?? b.lean) - (a.nod ?? a.head ?? a.lean)) * t, head: (a.head ?? a.lean + 4) + ((b.head ?? b.lean + 4) - (a.head ?? a.lean + 4)) * t });
// مسرح الحركة: go(خطوة) ينقل الشخص من وضعه الحالي إلى الوضع الجديد
function stage() {
  const g = '<g class="man"></g>', box = art(`<svg viewBox="0 0 280 226" class="stage" role="img" aria-label="شخص يصلي"><path d="M60 226V96C60 52 118 40 140 12c22 28 80 40 80 84v130z" fill="var(--soft)"/><path d="M30 206h220l10 14H20z" fill="var(--main)"/><path d="M42 209.500h196l5 7H37z" fill="none" stroke="var(--gold)" stroke-width="1.600"/><g transform="translate(280 0) scale(-1 1)">${g}</g></svg>`);
  const man = box.querySelector('.man'); let now = POSES.stand, frame = 0;
  const woman = () => !!store.get('teachWoman', false), pose = n => woman() && POSES[n + 'W'] || POSES[n];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  cleanup.push(() => cancelAnimationFrame(frame));
  return { box, go(step, jump) {
    cancelAnimationFrame(frame); const from = now, to = pose(step.pose), start = performance.now(), far = Math.hypot(from.hip[0] - to.hip[0], from.hip[1] - to.hip[1]) + Math.hypot(from.hand[0] - to.hand[0], from.hand[1] - to.hand[1]), ms = Math.min(1500, 450 + far * 7);
    const draw = t => { now = t < 1 ? blend(from, to, t * t * (3 - 2 * t)) : to; man.innerHTML = figure(now, t > .6 ? step.turn || 0 : 0, step.finger && t > .9, woman()); };
    if (jump || calm) return draw(1);
    const tick = at => { const t = Math.min(1, (at - start) / ms); draw(t); if (t < 1) frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick);
  } };
}
// درس بخطوات: السابق والتالي وتشغيل تلقائي
function lesson(steps, view, src) {
  let i = 0, timer = 0, on = 0, runs = 0;
  const count = h('small'), title = h('h2', { 'aria-live': 'polite' }), say = h('p', { class: 'arabic say' }), note = h('p', { class: 'muted' }), bar = h('div');
  // الراوي يشرح الخطوة ثم يقول ذكرها، والقرآن بصوت القارئ. والزر يغلق الصوت. مع التشغيل التلقائي تنتظر الخطوة نهاية الكلام
  let sound = store.get('voice', true), turn = 0, talking = false; const spoken = ARABIC || steps.some(s => s.ayah);
  const mute = round(sound ? 'sound' : 'mute', ARABIC ? 'الصوت' : 'صوت الآيات', () => { sound = !sound; store.set('voice', sound); mute.innerHTML = ui(sound ? 'sound' : 'mute'); mute.classList.toggle('on', sound); if (on) run(); else if (sound) speak(); else hush(); }, sound ? 'on' : '');
  const hush = () => { turn++; if (talking) { talking = false; stopAudio(); } };
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  // ترجع: read وقت قراءة ما لم يقله الراوي، وstop إن قُطع
  const speak = async () => {
    hush(); const s = steps[i], mine = turn, slow = 2600 + (s.say || '').length * 45 + (s.note || '').length * 25; if (!sound) return { read: slow }; let heard = false, read = 0; await wait(350); if (mine !== turn) return { stop: true };
    const texts = [s.note, !s.ayah && s.say].filter(Boolean); teller.now?.stop();
    for (const [k, t] of texts.entries()) { talking = true; const r = await rawi.tell(t, s.title); if (mine !== turn) return { stop: true }; if (r === undefined) { talking = false; return { stop: true }; } talking = r; heard ||= r; if (!r) read += 1500 + t.length * 45; if (k < texts.length - 1) await wait(300); if (mine !== turn) return { stop: true }; }
    if (s.ayah) { talking = true; const before = Date.now(), r = await reciteAyah(s.ayah); if (mine !== turn) return { stop: true }; if (r === undefined && Date.now() - before > 1200) { talking = false; return { stop: true }; } }
    talking = false; return { read: heard ? read : slow };
  };
  const back = round('back', 'الخطوة السابقة', () => { stop(); show(i - 1); speak(); }), next = round('next', 'الخطوة التالية', () => { stop(); show(i + 1); speak(); });
  const playBtn = h('button', { class: 'btn solid grow', onclick: () => { if (on) return stop(); if (i === steps.length - 1) show(0); playBtn.textContent = 'إيقاف'; on = 1; stayOn = true; keepAwake(); run(); } }, 'شغّل الخطوات');
  const stop = () => { clearTimeout(timer); hush(); if (on) { on = 0; stayOn = false; keepAwake(); } playBtn.textContent = 'شغّل الخطوات'; };
  const run = async () => {
    clearTimeout(timer); const me = ++runs, began = Date.now(), s = steps[i], { read, stop: cut } = await speak(); if (!on || me !== runs) return; if (cut) { talking = false; return stop(); }
    // ما قاله الراوي لا ينتظر وقت القراءة، والحركة تكمل على كل حال
    timer = setTimeout(() => { if (!on) return; if (i >= steps.length - 1) return stop(); show(i + 1); run(); }, Math.max(600, read, (s.ms || 0) - (Date.now() - began)));
  };
  const show = (n, jump) => {
    i = Math.max(0, Math.min(steps.length - 1, n)); const s = steps[i]; view.go(s, jump);
    count.textContent = `${s.part ? s.part + '، ' : ''}خطوة ${ar(i + 1)} من ${ar(steps.length)}`; title.textContent = s.title; say.textContent = s.say || ''; say.hidden = !s.say; note.textContent = s.note || ''; note.hidden = !s.note;
    bar.replaceChildren(meter((i + 1) / steps.length)); back.disabled = i === 0; next.disabled = i === steps.length - 1;
  };
  cleanup.push(stop); show(0, true);
  return h('div', { class: 'panel pad lesson' }, view.box, h('div', { class: 'words' }, count, title, say, note), bar, h('div', { class: 'row' }, back, playBtn, spoken && mute, next), src && h('p', { class: 'muted source' }, src), ARABIC && h('p', { class: 'muted source' }, RAWI_NOTE));
}

const TASHAHHUD = 'التَّحِيَّاتُ لِلَّهِ، وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ';
const SALAH_NABI = 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ';
const RAKA = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة'];
const LESSONS = [['fajr', 'الفجر', 2], ['dhuhr', 'الظهر', 4], ['asr', 'العصر', 4], ['maghrib', 'المغرب', 3], ['isha', 'العشاء', 4]];
function prayerSteps(name, n) {
  const loud = ['fajr', 'maghrib', 'isha'].includes(name), out = [{ part: 'البداية', title: 'النية', pose: 'stand', note: `قف مستقبلًا القبلة، وانوِ بقلبك صلاة ${NAMES[name]}، ${n === 2 ? 'ركعتين' : ar(n) + ' ركعات'}.` },
    { part: 'البداية', title: 'تكبيرة الإحرام', pose: 'takbir', say: 'اللَّهُ أَكْبَرُ', note: 'ارفع يديك وأنت تكبّر.' }];
  for (let r = 0; r < n; r++) {
    const part = 'الركعة ' + RAKA[r], add = (title, pose, say, note, more) => out.push({ part, title, pose, say, note, ...more });
    if (r === 0) add('دعاء الافتتاح', 'qiyam', 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ', 'ضع يدك اليمنى على اليسرى تحت الصدر. هذا الدعاء سنة، ثم تستعيذ بالله من الشيطان الرجيم.');
    add('قراءة الفاتحة', 'qiyam', '', `اقرأ سورة الفاتحة ثم قل «آمين»${r < 2 ? (loud ? '. القراءة جهرًا في هذه الركعة' : '. القراءة سرًا') : '. القراءة سرًا'}.`, { ayah: [1, 1, 7] });
    if (r < 2) add('قراءة سورة قصيرة', 'qiyam', '', 'اقرأ بعد الفاتحة ما تيسر من القرآن. القراءة بعد الفاتحة سنة.', { ayah: r ? [112, 1, 4] : [108, 1, 3] });
    add('الركوع', 'ruku', 'سُبْحَانَ رَبِّيَ الْعَظِيمِ', 'كبّر واركع، وضع يديك على ركبتيك وظهرك مستوٍ. قلها ثلاثًا واطمئن.');
    add('الرفع من الركوع', 'stand', 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ، رَبَّنَا وَلَكَ الْحَمْدُ', 'قف معتدلًا حتى تطمئن.');
    add('السجدة الأولى', 'sujud', 'سُبْحَانَ رَبِّيَ الْأَعْلَى', 'كبّر واسجد على سبعة أعضاء: الجبهة مع الأنف، واليدين، والركبتين، وأطراف القدمين. قلها ثلاثًا واطمئن.');
    add('الجلوس بين السجدتين', 'sit', 'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي', 'كبّر واجلس مطمئنًا، ويداك على فخذيك.');
    add('السجدة الثانية', 'sujud', 'سُبْحَانَ رَبِّيَ الْأَعْلَى', 'كبّر واسجد مثل السجدة الأولى.');
    if (r === n - 1) {
      add('التشهد الأخير', 'sit', TASHAHHUD, 'اجلس، وأشر بالسبابة في التشهد.', { finger: true });
      add('الصلاة على النبي ﷺ', 'sit', SALAH_NABI, '', { finger: true });
      add('التسليم يمينًا', 'sit', 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ', 'التفت برأسك إلى اليمين.', { turn: 1 });
      add('التسليم يسارًا', 'sit', 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ', 'التفت برأسك إلى اليسار. تمت الصلاة، تقبل الله.', { turn: -1 });
    } else {
      if (r === 1) add('التشهد الأوسط', 'sit', TASHAHHUD, 'اجلس وقل التشهد، ثم قم للركعة التالية.', { finger: true });
      add('القيام للركعة ' + RAKA[r + 1], 'stand', 'اللَّهُ أَكْبَرُ', 'كبّر وقم.');
    }
  }
  return out;
}
const TEACH_SRC = 'المصدر: دار الإفتاء المصرية، ود. علي جمعة في هيئات الصلاة، والأذكار من البخاري ومسلم وأبي داود والنسائي. توجد فروق يسيرة بين المذاهب، وكلها صحيحة.';
function teachPage() {
  const box = h('div'); let pick = store.get('teach', 'fajr');
  const draw = () => { while (cleanup.length) cleanup.pop()(); const [, , n] = LESSONS.find(x => x[0] === pick) || LESSONS[0]; box.replaceChildren(lesson(prayerSteps(pick, n), stage(), TEACH_SRC)); };
  draw();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, h('a', { class: 'btn row', style: 'justify-content:center', href: '#wudu' }, 'تعلّم الوضوء أولًا'), segment(LESSONS.map(x => [x[0], x[1]]), pick, v => { pick = v; store.set('teach', v); draw(); }),
    segment([[false, 'رجل'], [true, 'امرأة']], !!store.get('teachWoman', false), v => { store.set('teachWoman', v); draw(); }), box, h('p', { class: 'muted' }, 'تُستحب للمرأة هيئة أستر لها: تضم بعضها إلى بعض في السجود وتتورك في الجلوس (دار الإفتاء المصرية).'));
}

// ---------- الوضوء ----------
const WUDU = [
  ['النية والتسمية', 'none', 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', 'انوِ الوضوء بقلبك.'],
  ['غسل الكفين', 'hands', '', 'ثلاث مرات، مع تخليل الأصابع.'],
  ['المضمضة والاستنشاق', 'mouth', '', 'ثلاث مرات.'],
  ['غسل الوجه', 'face', '', 'ثلاث مرات، من منابت الشعر إلى الذقن، ومن الأذن إلى الأذن. فرض.'],
  ['غسل اليدين إلى المرفقين', 'arms', '', 'اليمنى ثم اليسرى، ثلاث مرات، ويدخل المرفقان. فرض.'],
  ['مسح الرأس', 'head', '', 'مرة واحدة: من مقدمة الرأس إلى القفا ثم العودة. فرض.'],
  ['مسح الأذنين', 'ears', '', 'السبابة داخل الأذن والإبهام خارجها.'],
  ['غسل القدمين إلى الكعبين', 'feet', '', 'اليمنى ثم اليسرى، ثلاث مرات، ويدخل الكعبان. فرض.'],
  ['الدعاء بعد الوضوء', 'none', 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ', 'من قالها فُتحت له أبواب الجنة الثمانية (أبو داود، وأصله في مسلم).']
].map(([title, part, say, note]) => ({ title, wash: part, say, note }));
function washStage() {
  const parts = { hands: [[88, 150], [192, 150]], mouth: [[140, 70]], face: [[140, 58]], arms: [[92, 128], [188, 128]], head: [[140, 34]], ears: [[117, 58], [163, 58]], feet: [[122, 206], [158, 206]] };
  const W = 'var(--main)', box = art(`<svg viewBox="0 0 280 226" class="stage wash" role="img" aria-label="رسم يوضح العضو الذي يُغسل"><path d="M60 226V96C60 52 118 40 140 12c22 28 80 40 80 84v130z" fill="var(--soft)"/>
    <path d="M124 176v26M156 176v26" stroke="#C98F62" stroke-width="13" stroke-linecap="round"/><path data-p="feet" d="M122 200h-6M158 200h6" stroke="#C98F62" stroke-width="15" stroke-linecap="round"/>
    <path d="M112 92h56l12 88h-80z" fill="#F4F6F8" stroke="#B9C6D1" stroke-width="2" stroke-linejoin="round"/>
    <path d="M114 100L98 124M166 100l16 24" stroke="#D5DEE6" stroke-width="18" stroke-linecap="round"/><path data-p="arms" d="M97 124l-9 20M183 124l9 20" stroke="#C98F62" stroke-width="12" stroke-linecap="round"/><path data-p="hands" d="M87 149l0 .1M193 149l0 .1" stroke="#C98F62" stroke-width="17" stroke-linecap="round"/>
    <path data-p="ears" d="M117 58v.1M163 58v.1" stroke="#C98F62" stroke-width="11" stroke-linecap="round"/><path d="M140 78v14" stroke="#B57B50" stroke-width="15"/><ellipse data-p="face" cx="140" cy="57" rx="22" ry="26" fill="#C98F62"/><path data-p="mouth" d="M140 60v.1M134 71h12" stroke="#C98F62" stroke-width="5" stroke-linecap="round"/><path data-p="head" d="M118 52c0-32 44-32 44 0-8-12-36-12-44 0z" fill="#4A3426"/><g class="drops"></g></svg>`);
  return { box, go(step) {
    box.querySelectorAll('[data-p]').forEach(e => e.classList.toggle('wet', e.dataset.p === step.wash || step.wash === 'arms' && e.dataset.p === 'hands'));
    box.querySelector('.drops').innerHTML = (parts[step.wash] || []).map(([x, y]) => [[-15, 0], [0, .35], [15, .7]].map(([d, t]) => `<path d="M${x + d} ${y - 26}c4 6 5 8 5 10a5 5 0 0 1-10 0c0-2 1-4 5-10z" fill="${W}" style="animation-delay:${t}s"/>`).join('')).join('');
  } };
}
const wuduPage = () => h('div', { class: 'narrow stack', style: 'gap:14px' }, lesson(WUDU, washStage(), 'المصدر: دار الإفتاء المصرية في فرائض الوضوء (النية، والوجه، واليدان، والرأس، والرجلان، والترتيب، على مذهب الشافعية)، وصدى البلد وابن باز في الصفة. الواجب مرة واحدة لكل عضو، والثلاث أفضل.'), h('a', { class: 'btn solid wide row', style: 'justify-content:center', href: '#teach' }, 'التالي: تعلّم الصلاة'));

// ---------- صلوات خاصة ----------
const JANAZA_DUA = 'اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا وَصَغِيرِنَا وَكَبِيرِنَا وَذَكَرِنَا وَأُنْثَانَا وَشَاهِدِنَا وَغَائِبِنَا، اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِيمَانِ، وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِسْلَامِ';
const ISTIKHARA = 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ، اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ، وَاقْدُرْ لِيَ الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ';
const SPECIAL = {
  janaza: ['الجنازة', [
    { title: 'النية', pose: 'stand', note: 'صلاة الجنازة أربع تكبيرات وأنت واقف، بدون ركوع ولا سجود.' },
    { title: 'التكبيرة الأولى', pose: 'takbir', say: 'اللَّهُ أَكْبَرُ' }, { title: 'قراءة الفاتحة', pose: 'qiyam', note: 'اقرأ سورة الفاتحة.' },
    { title: 'التكبيرة الثانية', pose: 'takbir', say: 'اللَّهُ أَكْبَرُ' }, { title: 'الصلاة على النبي ﷺ', pose: 'qiyam', say: SALAH_NABI },
    { title: 'التكبيرة الثالثة', pose: 'takbir', say: 'اللَّهُ أَكْبَرُ' }, { title: 'الدعاء للميت', pose: 'qiyam', say: JANAZA_DUA, note: 'أبو داود. وادعُ للميت بما تيسر.' },
    { title: 'التكبيرة الرابعة', pose: 'takbir', say: 'اللَّهُ أَكْبَرُ' }, { title: 'دعاء بعد الرابعة', pose: 'qiyam', say: 'اللَّهُمَّ لَا تَحْرِمْنَا أَجْرَهُ وَلَا تُضِلَّنَا بَعْدَهُ', note: 'أبو داود' },
    { title: 'التسليم', pose: 'stand', say: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ', turn: 1, note: 'تسليمة عن اليمين، ويجوز أن تسلّم ثانية عن اليسار.' }], 'المصدر: كيفية الصلاة كما نشرتها «الوطن» مع فيديو دار الإفتاء المصرية، والأدعية من سنن أبي داود.'],
  eid: ['العيد', [
    { part: 'الركعة الأولى', title: 'النية وتكبيرة الإحرام', pose: 'takbir', say: 'اللَّهُ أَكْبَرُ', note: 'صلاة العيد ركعتان.' },
    { part: 'الركعة الأولى', title: 'سبع تكبيرات', pose: 'takbir', say: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ', note: 'كبّر سبعًا غير تكبيرة الإحرام، وارفع يديك مع كل تكبيرة. وتقول هذا الذكر بين كل تكبيرتين.' },
    { part: 'الركعة الأولى', title: 'القراءة', pose: 'qiyam', note: 'الفاتحة ثم سورة الأعلى أو سورة ق، جهرًا.' }, { part: 'الركعة الأولى', title: 'الركوع', pose: 'ruku', say: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ' }, { part: 'الركعة الأولى', title: 'السجود', pose: 'sujud', say: 'سُبْحَانَ رَبِّيَ الْأَعْلَى', note: 'سجدتان بينهما جلوس، كأي صلاة.' },
    { part: 'الركعة الثانية', title: 'خمس تكبيرات', pose: 'takbir', say: 'اللَّهُ أَكْبَرُ', note: 'كبّر خمسًا غير تكبيرة القيام، قبل القراءة.' }, { part: 'الركعة الثانية', title: 'القراءة', pose: 'qiyam', note: 'الفاتحة ثم سورة الغاشية أو سورة القمر، جهرًا.' },
    { part: 'الركعة الثانية', title: 'الركوع والسجود', pose: 'sujud', say: 'سُبْحَانَ رَبِّيَ الْأَعْلَى' }, { part: 'الركعة الثانية', title: 'التشهد والتسليم', pose: 'sit', turn: 1, note: 'ثم يُستحب أن تستمع إلى الخطبة بعد الصلاة. ومن جاء متأخرًا لا يقضي التكبيرات التي فاتته.' }], 'المصدر: دار الإفتاء المصرية، كيفية أداء صلاة العيد.'],
  istikhara: ['الاستخارة', [
    { title: 'صلِّ ركعتين', pose: 'qiyam', note: 'ركعتان من غير الفريضة، بنية الاستخارة.' }, { title: 'سلّم من الركعتين', pose: 'sit', turn: 1, say: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ' },
    { title: 'دعاء الاستخارة', pose: 'sit', say: ISTIKHARA, note: 'اذكر حاجتك مكان «هذا الأمر».' }, { title: 'توكّل على الله', pose: 'sit', note: 'امضِ في الأمر، وما يختاره الله لك هو الخير.' }], 'المصدر: صحيح البخاري.']
};
function specialPage() {
  const box = h('div'); let pick = 'janaza';
  const draw = () => { while (cleanup.length) cleanup.pop()(); const [, steps, src] = SPECIAL[pick]; box.replaceChildren(lesson(steps, stage(), src)); };
  draw();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, segment(Object.entries(SPECIAL).map(([k, v]) => [k, v[0]]), pick, v => { pick = v; draw(); }), box);
}
