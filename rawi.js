// الراوي: تسجيلات بصوت إنسان للقصص والسيرة والخطوات، ومعها الآيات بصوت القارئ المختار. لا يوجد صوت آلي
// data/rawi.json فيه مفاتيح التسجيلات الموجودة (مثل nabi/1/2 أو seerah/5)، وملفاتها في مجلد rawi بالمستودع. وما لا تسجيل له يُقرأ على الشاشة
const RAWI = 'https://raw.githubusercontent.com/fhossam353-dot/mozakker/main/rawi/';
const rawi = {
  list: null,
  async has(key) { if (!ARABIC) return false; this.list ||= fetch('data/rawi.json').then(r => r.ok ? r.json() : []).catch(() => []); return (await this.list).includes(key); },
  // ترجع true إذا اكتمل التسجيل، وfalse إذا تعذر، وundefined إذا أوقفه المستخدم
  async tell(key, title) {
    if (!navigator.onLine || !(await this.has(key))) return false;
    stopAudio(); const mine = session; let watch;
    const end = new Promise(ok => { audio.onended = () => ok(true); audio.onerror = () => ok(false); audio.ontime = null; watch = setInterval(() => mine !== session && ok(undefined), 200); });
    audio.open({ url: `${RAWI}${key}.mp3`, title }); audio.play().catch(() => {}); const r = await end; clearInterval(watch); return r;
  }
};
// آية بصوت القارئ. false: لا يمكن الآن (بدون إنترنت، أو قارئ له سور كاملة فقط)
async function reciteAyah([s, a, b = a]) {
  const { id } = reciter(); if (!navigator.onLine && !downloads.saved(id, s)) return false;
  try { const e = (await get(RECITERS)).find(x => x.identifier === id); if (e?.kind === 'surah' && !(await get(`surah/${s}/${id}`)).timed) return false; } catch { return false; }
  return play(s, a, b, 1, 1, a, true);
}
// يعرض المشاهد وراء بعضها مع الصوت. scene: {show(), key, title, ayah, wait}
function teller(scenes, onstate = () => {}) {
  let on = 0, timer = 0;
  const me = {
    get on() { return !!on; },
    stop() { if (!on) return; on = 0; clearTimeout(timer); stopAudio(); onstate(false); },
    async run(from = 0) {
      const mine = on = (teller.count = (teller.count || 0) + 1); onstate(true);
      for (let i = from; i < scenes.length; i++) {
        const s = scenes[i]; s.show(i); let heard = false;
        await new Promise(ok => timer = setTimeout(ok, 700)); if (mine !== on) return;
        if (s.key) { const r = await rawi.tell(s.key, s.title); if (mine !== on) return; if (r === undefined) return me.stop(); heard = r; }
        // بدون راوٍ نترك وقتًا للقراءة قبل الآية
        if (!heard && s.wait) { await new Promise(ok => timer = setTimeout(ok, s.wait)); if (mine !== on) return; }
        if (s.ayah) { const before = Date.now(), r = await reciteAyah(s.ayah); if (mine !== on) return; if (r === undefined && Date.now() - before > 1200) return me.stop(); }
      }
      if (mine === on) { on = 0; onstate(false); }
    }
  };
  cleanup.push(() => { on = 0; clearTimeout(timer); });
  return me;
}
