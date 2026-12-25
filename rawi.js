// الراوي: يقرأ القصص والسيرة وخطوات التعليم بصوت رجل مولّد بالكمبيوتر، والقرآن وحده بصوت القارئ المختار
// كل نص له ملف في مجلد rawi اسمه بصمة النص نفسه، وdata/rawi.json فيه أسماء الملفات الموجودة. إن تغيّر النص يحتاج تسجيلًا جديدًا، ونص بلا تسجيل يُقرأ على الشاشة
// الملفات داخل التطبيق فتعمل بدون إنترنت. طريقة عملها في store/rawi.md
const RAWI_NOTE = 'صوت الراوي مولّد بالكمبيوتر، والآيات بصوت القارئ.';
const rawi = {
  list: null,
  // بصمة قصيرة ثابتة للنص (cyrb53)
  id(s) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  },
  async has(text) { if (!ARABIC || !text) return false; this.list ||= fetch('data/rawi.json').then(r => r.ok ? r.json() : []).catch(() => []); return (await this.list).includes(this.id(text.trim())); },
  // ترجع true إذا اكتمل النص، وfalse إذا لا يوجد تسجيل أو تعذر، وundefined إذا أوقفه المستخدم أو شغّل صوتًا آخر
  async tell(text, title = '') {
    if (!(await this.has(text))) return false;
    stopAudio(); const mine = session; let watch;
    const end = new Promise(ok => { audio.onended = () => ok(true); audio.onerror = () => ok(false); audio.onloadedmetadata = audio.ontime = audio.onplay = audio.onpause = null; watch = setInterval(() => mine !== session && ok(undefined), 150); });
    audio.open({ url: new URL(`rawi/${this.id(text.trim())}.ogg`, location.href.split('#')[0]).href, title: title || 'مذكر' }, 'الراوي'); Promise.resolve(audio.play()).catch(() => {});
    const r = await end; clearInterval(watch); if (mine === session) audio.stop(); return r;
  }
};
// قارئ له تلاوة آية آية، يُستخدم في المواضع القصيرة إذا كان القارئ المختار له ملف واحد للسورة، لأن تحميل سورة طويلة من أجل آية يتأخر
const AYAH_READER = { id: 'ar.alafasy', name: 'مشاري العفاسي' };
// آية بصوت القارئ. false: لا يمكن الآن (بدون إنترنت)
async function reciteAyah([s, a, b = a]) {
  const { id } = reciter(); let other = null;
  if (!navigator.onLine && !downloads.saved(id, s)) return false;
  try { const e = (await get(RECITERS)).find(x => x.identifier === id); if (!e || e.kind === 'surah') other = AYAH_READER; } catch { other = AYAH_READER; }
  if (!navigator.onLine && other) return false;
  reciter.once = other; const said = play(s, a, b, 1, 1, a, true); reciter.once = null; return said;
}
// يعرض المشاهد وراء بعضها مع الصوت. scene: {show(), text, title, ayah, wait}
function teller(scenes, onstate = () => {}) {
  let on = 0, timer = 0, voice = false;
  // quiet: توقف لأن المستخدم شغّل صوتًا آخر، فلا نوقفه
  const end = quiet => { if (!on) return; on = 0; clearTimeout(timer); if (voice && !quiet) stopAudio(); voice = false; if (teller.now === me) teller.now = null; stayOn = false; keepAwake(); onstate(false); };
  const me = {
    get on() { return !!on; },
    stop() { end(); },
    async run(from = 0) {
      teller.now?.stop(); teller.now = me; const mine = on = (teller.count = (teller.count || 0) + 1); stayOn = true; keepAwake(); onstate(true);
      let mark = session; const pause = ms => new Promise(ok => timer = setTimeout(ok, ms));
      for (let i = from; i < scenes.length; i++) {
        const s = scenes[i]; s.show?.(i); await pause(i === from ? 300 : 700); if (mine !== on) return; if (mark !== session) return end(true);
        voice = true; const r = await rawi.tell(s.text, s.title); if (mine !== on) return; if (r === undefined) return end(true);
        // بدون راوٍ نترك وقتًا للقراءة قبل الآية
        voice = !!r; if (!r && s.wait) { await pause(s.wait); if (mine !== on) return; }
        if (s.ayah) { if (r) await pause(350); if (mine !== on) return; voice = true; const before = Date.now(), done = await reciteAyah(s.ayah); if (mine !== on) return; if (done === undefined && Date.now() - before > 1200) return end(true); voice = false; }
        mark = session;
      }
      if (mine === on) end();
    }
  };
  cleanup.push(() => end());
  return me;
}
// زر يقرأ به الراوي قصة قصيرة ثم آياتها. يظهر بالعربية فقط
function listenButton(scenes, label = 'استمع للقصة', cls = 'btn') {
  if (!ARABIC) return null;
  const b = h('button', { class: cls, onclick: () => t.on ? t.stop() : t.run() }, label), t = teller(scenes, on => b.textContent = on ? 'إيقاف الاستماع' : label);
  b.classList.add('listens');
  return b;
}
