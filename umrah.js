// العمرة بالحركة: معتمر مرسوم يطوف ويسعى مع كل خطوة. الوجه بدون ملامح
// المنظر من جهة الحجر الأسود: ركن الحجر في الأمام، وباب الكعبة ومقام إبراهيم على اليمين، والركن اليماني على اليسار، والطواف عكس عقارب الساعة
function umrahSteps(woman) {
  const T = 'الطواف', S = 'السعي';
  return [
    { part: 'الإحرام', title: 'الاستعداد', scene: 'miqat', note: woman ? 'اغتسلي والبسي ملابسك الساترة المعتادة بأي لون، بدون نقاب ولا قفازين.' : 'اغتسل وتطيّب، والبس الإزار والرداء. واكشف رأسك، ولا تلبس المخيط.' },
    { part: 'الإحرام', title: 'النية من الميقات', scene: 'miqat', say: 'لَبَّيْكَ اللَّهُمَّ عُمْرَةً', note: 'انوِ العمرة بقلبك وقل هذا قبل أن تتجاوز الميقات. من هنا تبدأ ممنوعات الإحرام.' },
    { part: 'الإحرام', title: 'التلبية', scene: 'road', say: TALBIYA, note: woman ? 'أكثري منها حتى تبدئي الطواف، بصوت تسمعينه أنتِ ومن بجانبك.' : 'أكثر منها وارفع بها صوتك حتى تبدأ الطواف.' },
    { part: T, title: 'دخول المسجد الحرام', scene: 'enter', say: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', note: 'ادخل بقدمك اليمنى وأنت على وضوء.' },
    { part: T, title: 'أمام الحجر الأسود', scene: 'tawaf', laps: [0, 0], say: 'اللَّهُ أَكْبَرُ', note: 'منه يبدأ كل شوط. المسه إن تيسر، أو أشر إليه من بعيد وكبّر، ولا تزاحم الناس.' },
    { part: T, title: 'الأشواط الثلاثة الأولى', scene: 'tawaf', laps: [0, 3], fast: !woman, note: woman ? 'اجعلي الكعبة عن يسارك، وامشي مشيًا عاديًا، وادعي بما تحبين.' : 'اجعل الكعبة عن يسارك، وأسرع قليلًا مع تقارب الخطى إن لم يكن زحام. ويُسن كشف الكتف الأيمن في الطواف كله.' },
    { part: T, title: 'بين الركن اليماني والحجر الأسود', scene: 'tawaf', laps: [3, 4], corner: true, say: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', ayah: [2, 201], note: 'قلها في هذا الجزء من كل شوط. وباقي الطواف ادعُ فيه بما تحب.' },
    { part: T, title: 'إكمال سبعة أشواط', scene: 'tawaf', laps: [4, 7], note: 'امشِ مشيًا عاديًا في الأشواط الأربعة الأخيرة. وينتهي الطواف عند الحجر الأسود.' },
    { part: T, title: 'ركعتان عند مقام إبراهيم', scene: 'maqam', say: 'وَاتَّخِذُوا مِنْ مَقَامِ إِبْرَاهِيمَ مُصَلًّى', ayah: [2, 125], note: 'صلِّ ركعتين خلف المقام، أو في أي مكان من المسجد عند الزحام. تقرأ فيهما «الكافرون» ثم «الإخلاص».' },
    { part: T, title: 'ماء زمزم', scene: 'zamzam', note: 'يُستحب أن تشرب من ماء زمزم وتدعو الله.' },
    { part: S, title: 'الصعود إلى الصفا', scene: 'sai', laps: [0, 0], say: 'إِنَّ الصَّفَا وَالْمَرْوَةَ مِنْ شَعَائِرِ اللَّهِ', ayah: [2, 158], note: 'اقرأها عند بداية السعي فقط، وقل: أبدأ بما بدأ الله به.' },
    { part: S, title: 'الدعاء على الصفا', scene: 'sai', laps: [0, 0], say: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ', note: 'استقبل القبلة وكبّر، وقلها ثلاث مرات، وادعُ بينها بما تحب.' },
    { part: S, title: 'إلى المروة', scene: 'sai', laps: [0, 1], fast: !woman, note: woman ? 'امشي مشيًا عاديًا حتى المروة. هذا شوط كامل.' : 'امشِ، وأسرع بين العلامتين الخضراوين. الوصول إلى المروة شوط كامل.' },
    { part: S, title: 'على المروة', scene: 'sai', laps: [1, 1], note: 'استقبل القبلة وافعل كما فعلت على الصفا. والرجوع إلى الصفا شوط ثانٍ.' },
    { part: S, title: 'إكمال السعي', scene: 'sai', laps: [1, 7], fast: !woman, note: 'أكمل سبعة أشواط، وآخرها ينتهي عند المروة.' },
    { part: 'التحلل', title: 'الحلق أو التقصير', scene: 'halq', note: woman ? 'تقصين من أطراف شعرك قدر أنملة، وهي طرف الإصبع.' : 'احلق رأسك كله، وهو الأفضل، أو قصّر من شعرك كله.' },
    { part: 'التحلل', title: 'تمت العمرة', scene: 'done', note: 'حلّ لك ما كان ممنوعًا بالإحرام. تقبل الله منك.' }
  ];
}
// معتمر واقف عند (x, y)، swing لحركة الرجلين
function pilgrim(x, y, k, woman, swing = 0, hair = true) {
  const s = Math.sin(swing) * 3.2, up = Math.abs(Math.cos(swing)) * 1.2, skin = '#C98F62';
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})"><ellipse cy="1" rx="10" ry="2.800" fill="#000" opacity=".18"/><g transform="translate(0 ${(-up).toFixed(1)})">` +
    (woman ? `<path d="M-3.500-3l${(-s).toFixed(1)} 4M3.500-3l${s.toFixed(1)} 4" stroke="var(--deep)" stroke-width="4" stroke-linecap="round"/><path d="M0-34c-8 0-9 7-9 13l-3 20h24l-3-20c0-6-1-13-9-13z" fill="var(--main)"/><path d="M-9-21c5 4 13 4 18 0l1 9c-6 3-14 3-20 0z" fill="var(--deep)" opacity=".45"/><circle cy="-36" r="7.500" fill="var(--deep)"/><circle cy="-35.500" r="5" fill="${skin}"/>`
      : `<path d="M-3.500-6l${(-s).toFixed(1)} 6M3.500-6l${s.toFixed(1)} 6" stroke="${skin}" stroke-width="4" stroke-linecap="round"/><path d="M-8-19h16l1.500 14h-19z" fill="#fff" stroke="#C3CDD6" stroke-width=".8"/><path d="M-8-30c5-3 11-3 16 0l1 12H-9z" fill="${skin}"/><path d="M8.500-30.500C3-32-2-31-3-29l-6 9 .5 3H9z" fill="#F4F6F8" stroke="#C3CDD6" stroke-width=".8"/><path d="M-8.500-28l-2.500 10" stroke="${skin}" stroke-width="3.600" stroke-linecap="round"/><circle cy="-37" r="6" fill="${skin}"/>${hair ? '<path d="M-6.200-37.500a6.200 6.200 0 0 1 12.400 0c-3-2.500-9.400-2.500-12.400 0z" fill="#3A2A1E"/>' : ''}`) + '</g></g>';
}
const KAABA_BIG = '<path d="M160 158l-38-15V86l38 14z" fill="#1B202B"/><path d="M160 158l38-15V86l-38 14z" fill="#262D3B"/><path d="M122 86l38-14 38 14-38 14z" fill="#3A4252"/><path d="M122 99l38 14v7l-38-14zM198 99l-38 14v7l38-14z" fill="#E3B04B"/><path d="M174 148.500v-22l12-4.700v22z" fill="#E3B04B"/><path d="M176.500 145v-16.500l7-2.700v16.500z" fill="#B98A2E"/><circle cx="160" cy="146" r="3.600" fill="#0B0E14" stroke="#D5DEE6" stroke-width="1.800"/>';
function umrahStage(woman) {
  const box = art('<svg viewBox="0 0 320 230" class="stage walk" role="img" aria-label="رسم متحرك لخطوات العمرة"></svg>'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let frame = 0;
  cleanup.push(() => cancelAnimationFrame(frame));
  const sky = (a, b) => `<defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="320" height="230" rx="20" fill="url(#wsky)"/>`;
  const label = (x, y, t, c = '#3B2C17') => `<text x="${x}" y="${y}" fill="${c}">${tr(t)}</text>`;
  const laps = (n, y = 24) => `<g transform="translate(${160 - 6 * 17} ${y})">${Array.from({ length: 7 }, (_, i) => `<circle cx="${(RTL ? 6 - i : i) * 34}" cy="0" r="10" fill="${i < n ? 'var(--gold)' : 'rgba(255,255,255,.55)'}"/><text x="${(RTL ? 6 - i : i) * 34}" y="4.500" class="n" fill="#172030">${ar(i + 1)}</text>`).join('')}</g>`;
  // t: مكان الطائف بالأشواط، والقيمة 0 أمام الحجر الأسود ثم يمين الناظر
  const tawaf = (t, step, swing) => {
    const a = t % 1 * Math.PI * 2, x = 160 + 108 * Math.sin(a), y = 152 + 46 * Math.cos(a), k = .92 + .2 * Math.cos(a), me = pilgrim(x, y, k, woman, swing), back = Math.cos(a) < 0;
    const arc = step.corner ? '<path d="M52 152A108 46 0 0 0 160 198" fill="none" stroke="var(--gold)" stroke-width="16" stroke-linecap="round" opacity=".6"/>' : '';
    return sky('#8FB6C9', '#E8EEF0') + '<path d="M0 92h320v138H0z" fill="#EDE6D8"/><path d="M0 92V62h320v30z" fill="#D9CDB8"/>' + Array.from({ length: 11 }, (_, i) => `<path d="M${6 + i * 29} 92V76a9 9 0 0 1 18 0v16z" fill="#B9AB92"/>`).join('') + '<ellipse cx="160" cy="152" rx="142" ry="66" fill="#F8F4EA"/><ellipse cx="160" cy="152" rx="108" ry="46" fill="none" stroke="#D9CDB8" stroke-width="2" stroke-dasharray="3 7"/>' + arc +
      '<path d="M160 160v44" stroke="#7E9C6B" stroke-width="3"/><path d="M196 116c26-14 40-4 34 12-3 8-12 12-24 14" fill="none" stroke="#C9BCA3" stroke-width="7" stroke-linecap="round"/>' + (back ? me : '') + KAABA_BIG + '<path d="M226 178v-9a6 6 0 0 1 12 0v9z" fill="#E3B04B"/><path d="M224 178h16" stroke="#8A6B3C" stroke-width="3" stroke-linecap="round"/>' + (back ? '' : me) + (step.corner ? label(80, 214, 'الركن اليماني') + label(208, 218, 'الحجر الأسود') : '') + laps(Math.floor(t + .001));
  };
  // t: الشوط الفردي من الصفا (يمين) إلى المروة، والزوجي رجوع
  const sai = (t, step, swing) => {
    const lap = Math.min(6, Math.floor(t)), part = t >= 7 ? 1 : t - lap, go = lap % 2 ? 1 - part : part, x = 268 - 216 * go, hill = Math.max(0, Math.abs(x - 160) - 84) * .7;
    return sky('#D8D2C4', '#F6F1E6') + '<path d="M0 60h320v14H0z" fill="#C9BCA3"/>' + Array.from({ length: 6 }, (_, i) => `<path d="M${14 + i * 56} 74v98" stroke="#DDD3C0" stroke-width="10"/>`).join('') + '<path d="M0 172h320v58H0z" fill="#EFE8DA"/><path d="M216 190c14-30 34-38 56-40 22-2 38 8 48 20v60H216zM104 190c-14-30-34-38-56-40-22-2-38 8-48 20v60h104z" fill="#A98C6A"/><path d="M232 190c12-20 26-28 44-28M88 190c-12-20-26-28-44-28" stroke="#C7AD8B" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M128 74h64v6h-64z" fill="#49A35B"/><path d="M128 80v92M192 80v92" stroke="#49A35B" stroke-width="4"/><path d="M128 190h64" stroke="#49A35B" stroke-width="5" opacity=".5"/>' + pilgrim(x, 196 - hill, 1.05, woman, swing) + label(278, 222, 'الصفا', '#fff') + label(42, 222, 'المروة', '#fff') + laps(Math.floor(t + .001), 30);
  };
  const still = {
    miqat: s => sky('#7FB2CF', '#F3E2BF') + '<path d="M0 168c70-24 140-20 320 0v62H0z" fill="#E0BF86"/><path d="M196 170v-46h78v46z" fill="#F7EFDD"/><path d="M212 124c-1-22 14-30 23-42 9 12 24 20 23 42z" fill="#2F8F5B"/><path d="M288 170V96l6-8 6 8v74z" fill="#F7EFDD"/><path d="M227 170v-22a8 8 0 0 1 16 0v22z" fill="#8A6B3C"/><path d="M235 80V68" stroke="#E3B04B" stroke-width="3" stroke-linecap="round"/>' + pilgrim(104, 200, 2.7, woman, 0),
    road: s => sky('#7FB2CF', '#F3E2BF') + '<path d="M0 160c70-24 140-20 320 0v70H0z" fill="#E0BF86"/><path d="M0 214c90-24 200-34 320-34v20c-120 2-220 12-320 30z" fill="#C9A469"/><g transform="translate(-6 26) scale(.36)">' + KAABA_BIG + '</g>' + pilgrim(208 - (s % 1) * 60, 206, 2, woman, s * 14),
    enter: s => sky('#8FB6C9', '#E8EEF0') + '<path d="M0 176h320v54H0z" fill="#EDE6D8"/><path d="M58 176V88c0-36 60-46 102-70 42 24 102 34 102 70v88z" fill="#D9CDB8"/><path d="M96 176V98c0-22 40-28 64-46 24 18 64 24 64 46v78z" fill="#F8F4EA"/><g transform="translate(48 34) scale(.7)">' + KAABA_BIG + '</g>' + pilgrim(160, 208 - Math.min(1, s) * 14, 1.7, woman, s < 1 ? s * 12 : 0),
    zamzam: s => sky('#8FB6C9', '#E8EEF0') + '<path d="M0 170h320v60H0z" fill="#EDE6D8"/><path d="M178 176v-54h76v54z" fill="#C9BCA3"/><path d="M172 122h88v-9h-88z" fill="#8A6B3C"/><path d="M196 136v9M216 136v9M236 136v9" stroke="#8A6B3C" stroke-width="6" stroke-linecap="round"/><path d="M216 146v20" stroke="#4AA3CF" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 5" stroke-dashoffset="' + (-s * 40).toFixed(0) + '"/><path d="M208 164h16l-2 14h-12z" fill="#fff" stroke="#9FB2C0" stroke-width="1.500"/><path d="M178 180h76" stroke="#A89A80" stroke-width="6"/>' + pilgrim(110, 204, 2.5, woman, 0),
    halq: s => { const o = Math.abs(Math.sin(s * 5)) * 14 + 16; return sky('#D8D2C4', '#F6F1E6') + '<path d="M0 176h320v54H0z" fill="#E3D8C4"/><path d="M196 44h84v96h-84z" fill="#BFD6E0" stroke="#8A6B3C" stroke-width="6"/>' + pilgrim(112, 206, 3, woman, 0, woman || s < 1.6) + `<g transform="translate(${woman ? 170 : 160} ${woman ? 128 : 92}) scale(1.300)" stroke="#5B6B7A" stroke-width="4" stroke-linecap="round" fill="none"><g transform="rotate(${180 + o})"><path d="M-4-1L26 0"/><circle cx="-10" cy="-1.500" r="5"/></g><g transform="rotate(${180 - o})"><path d="M-4 1L26 0"/><circle cx="-10" cy="1.500" r="5"/></g></g>`; },
    done: s => sky('#18235A', '#6C6AA5') + '<path d="M0 178h320v52H0z" fill="#3C3A66"/><g transform="translate(64 6) scale(1.050)">' + KAABA_BIG + '</g>' + [[40, 40, 2], [92, 70, 1.4], [60, 104, 1.2], [128, 34, 1.6], [288, 38, 1.8], [206, 28, 1.2]].map(([x, y, k], i) => STAR(x, y, k * (1 + .25 * Math.sin(s * 3 + i)), '#FFE9A8')).join('') + pilgrim(86, 208, 2.2, woman, 0)
  };
  // ركعتان خلف المقام: نفس شخص تعليم الصلاة بدون طاقية
  const PRAY = ['stand', 'takbir', 'qiyam', 'ruku', 'stand', 'sujud', 'sit', 'sujud'];
  const maqam = t => { const i = Math.floor(t) % PRAY.length, f = Math.min(1, (t % 1) * 1.8), P = n => woman && POSES[n + 'W'] || POSES[n], pose = calm ? P('qiyam') : blend(P(PRAY[(i + PRAY.length - 1) % PRAY.length]), P(PRAY[i]), f * f * (3 - 2 * f));
    return sky('#8FB6C9', '#E8EEF0') + '<path d="M0 150h320v80H0z" fill="#EDE6D8"/><g transform="translate(118 -34) scale(1.080)">' + KAABA_BIG + '</g><path d="M196 196v-34a14 14 0 0 1 28 0v34z" fill="#E3B04B"/><path d="M201 192v-28a9 9 0 0 1 18 0v28z" fill="#FFF6E3" opacity=".7"/><path d="M190 198h40" stroke="#8A6B3C" stroke-width="5" stroke-linecap="round"/><path d="M20 214h166" stroke="var(--main)" stroke-width="7" stroke-linecap="round"/><g transform="translate(-22 54) scale(.780)">' + figure(pose, 0, false, woman).replace('a14 14 0 0 1 28 0z" fill="#fff" stroke="#B9C6D1"', 'a14 14 0 0 1 28 0z" fill="#3A2A1E" stroke="#3A2A1E"') + '</g>'; };
  function go(step, jump) {
    cancelAnimationFrame(frame); const t0 = performance.now(), [a, b] = step.laps || [0, 0], per = step.scene === 'sai' ? (step.fast ? 1900 : 2300) : step.fast ? 2100 : 2900;
    // السعي: يمشي، ويسرع الرجل بين العلامتين
    const run = p => !step.fast || step.scene !== 'sai' ? p : p < .42 ? p / .42 * .35 : p < .58 ? .35 + (p - .42) / .16 * .3 : .65 + (p - .58) / .42 * .35;
    const draw = now => {
      const s = (now - t0) / 1000, d = calm || jump ? b : Math.min(b, a + (now - t0) / per), moving = d < b, lap = Math.floor(d), t = step.scene === 'sai' && moving ? lap + run(d - lap) : d;
      box.innerHTML = step.scene === 'tawaf' ? tawaf(t, step, moving ? now / 90 : 0) : step.scene === 'sai' ? sai(t, step, moving ? now / 85 : 0) : step.scene === 'maqam' ? maqam(calm ? 0 : s / 1.2) : still[step.scene](calm ? 2 : s);
      if (!calm && (moving && !jump || !step.laps)) frame = requestAnimationFrame(draw);
    };
    draw(t0);
  }
  return { box, go };
}
function umrahPage() {
  const box = h('div');
  const draw = () => { const woman = !!store.get('teachWoman', false); while (cleanup.length) cleanup.pop()(); const steps = umrahSteps(woman); for (const s of steps) if (s.laps) s.ms = (s.laps[1] - s.laps[0]) * (s.scene === 'sai' ? 2300 : 2900) + 900; box.replaceChildren(lesson(steps, umrahStage(woman), 'المصدر: دار الإفتاء المصرية (أركان العمرة وواجباتها، وسنن العمرة)، وصحيح مسلم (صفة حج النبي ﷺ)، والبخاري، وأبو داود.')); };
  draw();
  return h('div', { class: 'narrow stack', style: 'gap:14px' }, segment([[false, 'رجل'], [true, 'امرأة']], !!store.get('teachWoman', false), v => { store.set('teachWoman', v); draw(); }), box,
    h('a', { class: 'btn row', style: 'justify-content:center', href: '#hajj' }, 'عدّاد الأشواط وأعمال الحج'), h('p', { class: 'muted' }, 'بين المذاهب فروق في بعض التفاصيل، فاتبع مشرف رحلتك أو اسأل دار الإفتاء إذا اختلف عليك شيء.'));
}
