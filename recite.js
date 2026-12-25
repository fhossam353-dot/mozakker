// مشغل التلاوة. في تطبيق أندرويد يشغّلها مشغل الهاتف نفسه (ReciteService) ويحمّل الآيات التالية مقدمًا، لأن مشغل صفحة الويب يقطع الصوت لحظات قصيرة.
// في المتصفح، أو إن تعذر مشغل الهاتف، يُستخدم عنصر الصوت العادي. الواجهة واحدة في الحالتين
const audio = (() => {
  const cap = window.Capacitor, web = new Audio(), soon = new Audio(); soon.preload = 'auto';
  let phone = cap?.isNativePlatform?.() && cap.isPluginAvailable?.('MozakkerRecite') ? cap.Plugins.MozakkerRecite : null;
  // at: الآية التي وصلت لها الصفحة، live: الآية التي وصل لها الهاتف. الهاتف ينتقل وحده فلا يسكت بين الآيات، والصفحة تلحق به
  // ملفات التطبيق نفسه: داخل الحزمة، أو في مجلد التحديث بعد تحديث صغير
  let own = 'asset:///public/'; if (phone && cap.Plugins.WebView?.getServerBasePath) cap.Plugins.WebView.getServerBasePath().then(({ path }) => { if (path) own = path.startsWith('/') ? `file://${path.replace(/\/$/, '')}/` : `asset:///${path}/`; }, () => {});
  let list = [], artist = '', id = 0, at = 0, live = 0, base = 0, since = 0, playing = false, wanted = false, moving = false, opening = false;
  const fire = (name, ...x) => me[name]?.(...x);
  const load = (items, time = 0) => {
    list = items; at = live = 0; base = time; playing = false; moving = false; opening = true; const mine = ++id;
    // ملفات الهاتف يقرؤها المشغل من مكانها مباشرة
    const urls = items.map(x => x.url.replace(/^.*\/_capacitor_file_/, 'file://').replace(location.origin + '/', own)), slow = setTimeout(() => mine === id && toWeb(), 6000);
    phone.load({ list: mine, urls, titles: items.map(x => x.title || ''), artist, time: Math.round(time * 1000) }).then(() => clearTimeout(slow), () => { clearTimeout(slow); if (mine === id) toWeb(); });
  };
  function toWeb() {
    const item = list[at], go = wanted, time = base; try { phone?.stop(); } catch {}
    phone = null; id++; playing = false; if (!item) return;
    web.src = item.url; if (time > 1) web.currentTime = time; if (go) web.play().catch(() => {});
  }
  phone?.addListener('recite', e => {
    if (!phone || e.list !== id) return;
    base = e.time / 1000; since = performance.now(); playing = e.playing;
    if (e.type === 'error') { playing = wanted = false; if (e.code >= 2000 && e.code < 3000) return fire('onerror'); wanted = true; return toWeb(); }
    // توقف من الإشعار أو مكالمة أو نزع السماعة
    if (e.type === 'state' && e.wanted !== wanted) { wanted = e.wanted; fire(wanted ? 'onplay' : 'onpause'); }
    if (opening && e.state >= 3) { opening = false; fire('onloadedmetadata'); }
    const to = e.state === 4 ? list.length : e.index;
    if (to !== live) { live = to; if (live > at) fire('onended'); }
    fire('ontime');
  });
  for (const [from, to] of [['ended', 'onended'], ['error', 'onerror'], ['play', 'onplay'], ['pause', 'onpause'], ['loadedmetadata', 'onloadedmetadata'], ['timeupdate', 'ontime']]) web.addEventListener(from, () => phone || fire(to));
  const me = {
    onended: null, onerror: null, onplay: null, onpause: null, onloadedmetadata: null, ontime: null,
    get paused() { return phone ? !wanted : web.paused; },
    get seeking() { return phone ? moving : web.seeking; },
    get currentTime() { return phone ? base + (playing ? (performance.now() - since) / 1000 : 0) : web.currentTime; },
    set currentTime(v) {
      if (!phone) { web.currentTime = v; return; }
      const mine = id, done = () => { if (mine === id) moving = false; }; moving = true; base = v; since = performance.now(); phone.seek({ time: Math.round(v * 1000) }).then(done, done);
    },
    // item: {url, title}، وafter() ترجع ما بعدها بالترتيب. ترجع true إن كان الهاتف قد انتقل إليها وحده، فلا نعيد تشغيل ما أوقفه المستخدم
    open(item, by = '', after = () => []) {
      if (!phone) { web.src = item.url; const n = after(1)[0]; if (n && !n.url.startsWith('blob:') && n.url !== item.url) soon.src = n.url; return; }
      const same = i => list[i]?.url === item.url, mine = id;
      if (live > at && same(at + 1)) { at++; if (live > at) setTimeout(() => mine === id && fire('onended')); return true; }
      if (live !== at && same(live)) { at = live; return true; }
      if (live === at && list.length && same(at + 1)) { at = live = at + 1; base = 0; playing = false; phone.seek({ index: at, time: 0 }).catch(() => {}); return; }
      artist = by; load([item, ...after(300)]);
    },
    play() {
      if (!phone) return web.play();
      if (!wanted) { wanted = true; fire('onplay'); }
      // النظام يغلق المشغل بعد توقف طويل، فنفتحه من نفس المكان
      const mine = id; return phone.play().then(r => { if (!r.ok && mine === id && list.length) { load(list.slice(at), base); return phone?.play(); } });
    },
    pause() { if (!phone) return web.pause(); if (wanted) { wanted = false; fire('onpause'); } phone.pause().catch(() => {}); },
    stop() { web.pause(); if (!phone) return; id++; list = []; at = live = 0; wanted = playing = moving = opening = false; phone.stop().catch(() => {}); }
  };
  return me;
})();
