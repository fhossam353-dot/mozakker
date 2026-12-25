// المصحف زي الورق: ٦٠٤ صفحات بنفس تقسيم مصحف المدينة، صفحة كاملة بإطار تُقلب باليد
// أول صفحة لكل سورة
const SURA_PAGE = [1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312, 322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, 467, 477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549, 551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, 582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, 598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604];
// ما في الصفحة: [السورة، بياناتها، آياتها]
async function pageParts(p) {
  const out = [];
  for (let n = 114; n >= 1; n--) {
    if (SURA_PAGE[n - 1] > p) continue;
    const d = await get(`surah/${n}/quran-uthmani`), list = d.ayahs.filter(a => a.page === p); if (!list.length) break;
    out.unshift([n, d, list]); if (list[0].numberInSurah > 1) break;
  }
  return out;
}
async function paperPage(p) {
  const parts = await pageParts(p), body = h('div', { class: 'sheet-text' }), last = parts[parts.length - 1], d0 = parts[0][1];
  for (const [n, d, list] of parts) {
    const flow = h('div', { class: 'ayahs' + (list[list.length - 1].numberInSurah === d.ayahs.length ? ' closes' : '') });
    for (const a of list) {
      let text = a.text.replace(/\uFEFF/g, '').trim();
      if (a.numberInSurah === 1) {
        body.append(h('div', { class: 'cartouche' }, art(CARTOUCHE), h('b', {}, d.name)));
        if (n !== 1 && n !== 9) { const w = text.split(/\s+/); body.append(h('div', { class: 'basmala' }, w.slice(0, 4).join(' '))); text = w.slice(4).join(' '); }
      }
      flow.append(h('span', { 'data-ayah': `${n}:${a.numberInSurah}`, class: marks.has(n, a.numberInSurah) ? 'marked' : '', onclick: () => openAyah(n, a.numberInSurah, text, d) }, h('span', {}, text), h('i', { class: 'num' }, eastern(a.numberInSurah))), ' ');
    }
    body.append(flow);
  }
  const paper = h('div', { class: 'paper ' + (p % 2 ? 'right' : 'left') }, h('div', { class: 'frame' }, [0, 1, 2, 3].map(() => art(CORNER)), h('div', { class: 'leaf' }, h('div', { class: 'leaf-top' }, h('span', {}, `الجزء ${eastern(last[2][0].juz)}`), h('span', {}, d0.name)), body, h('div', { class: 'folio' }, eastern(p)))));
  paper.page = p; paper.parts = parts; for (const [n] of parts) tjColor(n, paper).catch(() => {});
  return paper;
}
// أكبر خط تدخل به الصفحة كاملة في إطارها، ثم يوزع الفراغ الباقي بين السطور
function fitPaper(paper) {
  const t = paper.querySelector('.sheet-text'), flow = t?.lastElementChild; if (!t?.clientHeight) return; let a = 9, b = Math.min(46, t.clientWidth * .088), lead = 1.95;
  const set = (k, v) => t.style.setProperty(k, v), over = () => t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1; set('--lead', lead); set('--last', 'start');
  for (let i = 0; i < 9; i++) { const m = (a + b) / 2; set('--quran', m + 'px'); if (over()) b = m; else a = m; }
  // كم يملأ السطر الأخير من عرض الصفحة. نصغّر الخط قليلًا حتى يمتلئ، بدل كلمتين متباعدتين
  const filled = () => { const r = flow.lastElementChild.getClientRects(), box = flow.getBoundingClientRect(), end = r[r.length - 1]; return end ? (paper.closest('.rear') ? end.right - box.left : box.right - end.left) / box.width : 1; }, px = k => Math.floor(a * (1 - k * .008) * 100 - 4) / 100;
  let size = px(0), full = false; if (!flow.classList.contains('closes')) for (let k = 0; k < 16 && !full; k++) { set('--quran', px(k) + 'px'); if (filled() > .82) { size = px(k); full = true; } }
  set('--quran', size + 'px'); set('--last', full ? 'justify' : 'center');
  while (lead < 2.6) { set('--lead', lead + .05); if (over()) break; lead += .05; } set('--lead', lead.toFixed(2));
}
function waraqPage(arg) {
  let p = Math.min(604, Math.max(1, Number(arg) || store.get('waraq', 1))), wide = false, busy = false, playing = 0;
  const book = h('div', { class: 'book' }), where = h('button', { class: 'btn grow', onclick: () => pick() }), box = h('div', { class: 'waraq' }, book, h('div', { class: 'row foot' }, round('back', 'الصفحة السابقة', () => turn(-1)), where, round('play', 'استماع للصفحة', () => listen(), 'solid listen'), round('next', 'الصفحة التالية', () => turn(1))));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, first = x => wide ? x - (x + 1) % 2 : x, step = () => wide ? 2 : 1;
  // المعروض: صفحة واحدة، أو صفحتان على الشاشة العريضة (الفردية يمينًا)
  const spread = async x => { const list = [first(x)]; if (wide && list[0] < 604) list.push(list[0] + 1); return Promise.all(list.map(paperPage)); };
  const label = () => { const a = book.querySelector('.paper'); if (!a) return; where.textContent = `${bareName(a.parts[0][1].name)}، ${ar(p)}`; };
  const put = list => { book.replaceChildren(...list); list.forEach(fitPaper); };
  async function open(x) { p = first(Math.min(604, Math.max(1, x))); store.set('waraq', p); put(await spread(p)); label(); for (const k of [p + step(), p - step()]) if (k >= 1 && k <= 604) pageParts(k).catch(() => {}); }
  // تقليب الصفحة: الورقة تدور حول الكعب، وتحتها الصفحة التالية. pull من 0 إلى 1
  async function start(dir) {
    const to = p + dir * step(); if (to < 1 || to > 604) return null;
    const next = await spread(to), now = [...book.children].filter(x => x.matches('.paper'));
    const under = h('div', { class: 'under' }), leaf = h('div', { class: 'turning' }); next.forEach(x => x.classList.add('new'));
    let set;
    if (!wide) { // صفحة واحدة: الخارجة تدور، أو السابقة ترجع فوق الحالية
      const top = dir > 0 ? now[0] : next[0], below = dir > 0 ? next[0] : now[0]; under.append(below); leaf.append(top, h('div', { class: 'shade' })); book.replaceChildren(under, leaf); [top, below].forEach(fitPaper);
      set = t => { const k = dir > 0 ? t : 1 - t; leaf.style.transform = `perspective(1800px) rotateY(${(k * 100).toFixed(1)}deg)`; leaf.lastChild.style.opacity = (k * .5).toFixed(2); };
    } else { // صفحتان: وجه الورقة الصفحة الحالية وظهرها الصفحة الجديدة
      const [a, b] = now, [c, d] = next, front = h('div', { class: 'face' }, dir > 0 ? b || h('div', { class: 'paper left' }) : a), rear = h('div', { class: 'face rear' }, dir > 0 ? c : d || h('div', { class: 'paper left' }));
      under.append(...(dir > 0 ? [a, d || h('div', { class: 'paper left' })] : [c, b || h('div', { class: 'paper left' })])); leaf.append(front, rear); leaf.classList.add('double', dir > 0 ? 'from-left' : 'from-right'); book.replaceChildren(under, leaf); [...book.querySelectorAll('.sheet-text')].forEach(x => fitPaper(x.closest('.paper')));
      set = t => leaf.style.transform = `perspective(2600px) rotateY(${(dir * t * 180).toFixed(1)}deg)`;
    }
    set(0); return { set, to, done: () => { p = to; store.set('waraq', p); put(next); label(); }, undo: () => put(now) };
  }
  const glide = (job, from, to, ms) => new Promise(ok => { if (calm) { job.set(to); return ok(); } const t0 = performance.now(), go = now => { if (!box.isConnected) return ok(); const t = Math.min(1, (now - t0) / ms), e = 1 - (1 - t) ** 3; job.set(from + (to - from) * e); t < 1 ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go); });
  async function turn(dir) { if (busy) return; busy = true; try { const job = await start(dir); if (job) { await glide(job, 0, 1, wide ? 750 : 480); job.done(); if (dir > 0) daily.add('pages', step()); } } finally { busy = false; } }
  // السحب باليد: في العربية تُسحب الصفحة لليمين للانتقال إلى التالية
  let drag = null;
  book.addEventListener('pointerdown', e => { if (!busy && e.isPrimary) drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  book.addEventListener('pointermove', async e => {
    if (!drag || !e.isPrimary) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.dx = dx; drag.at = e.timeStamp;
    if (!drag.dir) { if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.2) return; const mine = drag; mine.dir = dx > 0 ? 1 : -1; busy = true; try { book.setPointerCapture(e.pointerId); } catch {} mine.job = await start(mine.dir); if (!mine.job) { busy = false; if (drag === mine) drag = null; } else if (mine.over) finish(mine); return; }
    drag.job?.set(Math.min(1, Math.max(0, dx * drag.dir / (book.clientWidth * .85))));
  });
  async function finish(d) { const k = Math.min(1, Math.max(0, d.dx * d.dir / (book.clientWidth * .85))), speed = Math.abs(d.dx) / Math.max(1, d.at - d.t), yes = k > .33 || (speed > .45 && k > .04); await glide(d.job, k, yes ? 1 : 0, 280); yes ? d.job.done() : d.job.undo(); if (yes && d.dir > 0) daily.add('pages', step()); label(); busy = false; }
  const release = () => { const d = drag; drag = null; if (!d?.dir) return; if (d.job) finish(d); else d.over = true; };
  book.addEventListener('pointerup', release); book.addEventListener('pointercancel', release);
  // سحب الصفحة لا يفتح الآية التي بدأ عندها
  book.addEventListener('click', e => { if (busy) { e.stopPropagation(); e.preventDefault(); } }, true);
  async function listen() {
    if (playing && !$('#player').hidden) { playing = 0; return stopAudio(); }
    const mine = ++playing; for (;;) {
      const list = [...book.querySelectorAll('.paper')].flatMap(x => x.parts.map(([n, , l]) => [n, l[0].numberInSurah, l[l.length - 1].numberInSurah]));
      if (!(await playAll(list, true)) || mine !== playing || !box.isConnected || p + step() > 604) return; await turn(1);
    }
  }
  function pick() {
    const dlg = $('#ayah'), out = h('b', {}), bar = h('input', { type: 'range', min: 1, max: 604, value: p, dir: 'rtl', 'aria-label': 'رقم الصفحة' }), show = () => { const n = SURA_PAGE.reduce((k, x, i) => x <= Number(bar.value) ? i + 1 : k, 1); out.textContent = `صفحة ${ar(Number(bar.value))}`; sura.value = n; };
    const sura = h('select', { 'aria-label': 'السورة', onchange: () => { bar.value = SURA_PAGE[sura.value - 1]; show(); } }); get('surah').then(l => { sura.append(...l.map((s, i) => h('option', { value: i + 1 }, `${ar(i + 1)}. ${bareName(s.name)}`))); show(); });
    bar.oninput = show; dlg.replaceChildren(h('div', { class: 'row' }, h('h2', { class: 'grow' }, 'اذهب إلى صفحة'), round('close', 'إغلاق', () => dlg.close())), h('div', { class: 'stack goto', style: 'gap:16px;margin-top:14px' }, out, bar, sura, h('button', { class: 'btn solid wide', onclick: () => { dlg.close(); open(Number(bar.value)); } }, 'افتح الصفحة'))); dlg.showModal();
  }
  const size = new ResizeObserver(() => { const w = book.clientWidth > 860 && book.clientWidth > book.clientHeight * 1.15; if (w !== wide || !book.children.length) { wide = w; box.classList.toggle('wide', wide); open(p); } else if (!busy) book.querySelectorAll('.paper').forEach(fitPaper); });
  size.observe(book); document.fonts?.ready.then(() => book.querySelectorAll('.paper').forEach(fitPaper)); cleanup.push(() => { size.disconnect(); playing = 0; });
  document.body.classList.add('paper-mode'); cleanup.push(() => document.body.classList.remove('paper-mode'));
  return box;
}
