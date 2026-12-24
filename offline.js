// تحميل التلاوات على الجهاز وتشغيلها بدون إنترنت.
// في تطبيق أندرويد تُحفظ كملفات، وفي المتصفح داخل Cache.
const files = {
  get native() { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins.Filesystem : null; },
  async save(url, path) {
    let size;
    if (this.native) {
      await this.native.downloadFile({ url, path, directory: 'DATA', recursive: true, progress: true });
      size = Number((await this.native.stat({ path, directory: 'DATA' })).size);
    } else {
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status);
      const blob = await r.blob(); size = blob.size;
      await (await caches.open('mozakker-audio')).put('/' + path, new Response(blob));
    }
    if (size < 500) throw new Error('empty file');
    return size;
  },
  async src(path) {
    if (this.native) return window.Capacitor.convertFileSrc((await this.native.getUri({ path, directory: 'DATA' })).uri);
    const r = await (await caches.open('mozakker-audio')).match('/' + path);
    if (!r) throw new Error('missing');
    return URL.createObjectURL(await r.blob());
  },
  async mkdir(path) { if (this.native) try { await this.native.mkdir({ path, directory: 'DATA', recursive: true }); } catch {} },
  async rmdir(path) {
    if (this.native) { try { await this.native.rmdir({ path, directory: 'DATA', recursive: true }); } catch {} return; }
    const c = await caches.open('mozakker-audio');
    for (const k of await c.keys()) if (new URL(k.url).pathname.startsWith(`/${path}/`)) await c.delete(k);
  }
};

// index: { القارئ: { رقم السورة: { name, count, bytes } } } للسور المكتملة فقط
// parts: آيات السورة التي لم تكتمل، حتى يُستأنف التحميل من مكانه
const downloads = {
  index: store.get('audio', {}), parts: store.get('audioParts', {}), queue: [], cur: null,
  saved(rid, n) { return this.index[rid]?.[n]; },
  list(rid) { return Object.values(this.index[rid] || {}); },
  folder: (rid, n) => `audio/${rid}/${n}`,
  state(rid, n) {
    if (this.saved(rid, n)) return 'done';
    if (this.cur?.rid === rid && this.cur.n === n) return 'active';
    return this.queue.some(q => q.rid === rid && q.n === n) ? 'queued' : 'none';
  },
  percent() { return this.cur?.total ? Math.min(99, Math.floor((this.cur.done + (this.cur.part || 0)) / this.cur.total * 100)) : 0; },
  add(rid, numbers) {
    for (const n of numbers) if (this.state(rid, n) === 'none') this.queue.push({ rid, n });
    this.changed(); this.run();
  },
  cancel(rid, n) {
    this.queue = this.queue.filter(q => q.rid !== rid || (n && q.n !== n));
    if (this.cur?.rid === rid && (!n || this.cur.n === n)) this.cur.stop = true;
    this.changed();
  },
  async remove(rid, n) {
    delete this.index[rid]?.[n]; store.set('audio', this.index);
    this.changed(); await files.rmdir(this.folder(rid, n));
  },
  changed() { dispatchEvent(new Event('downloads')); },
  async run() {
    if (this.cur) return;
    while (this.queue.length) {
      const job = this.cur = { ...this.queue.shift(), done: 0, total: 0, stop: false };
      keepAwake(); this.changed();
      try { await this.surah(job); }
      catch (e) {
        if (!job.stop) { this.queue = []; toast('توقف التحميل. تأكد من الإنترنت والمساحة، ثم اضغط تحميل ليكمل من مكانه'); console.warn('download', e?.message || e); }
      }
      this.cur = null; this.changed();
    }
    keepAwake();
  },
  async surah(job) {
    const { rid, n } = job, key = `${rid}/${n}`, folder = this.folder(rid, n);
    const data = await get(`surah/${n}/${rid}`);
    const part = this.parts[key] ||= { got: [], bytes: 0 };
    await files.mkdir(folder);
    const wanted = data.whole ? [{ numberInSurah: 0, audio: data.ayahs[0].audio }] : data.ayahs;
    const left = wanted.filter(a => !part.got.includes(a.numberInSurah));
    job.total = wanted.length; job.done = part.got.length; this.changed();
    const worker = async () => {
      while (left.length && !job.stop && !job.failed) {
        const a = left.shift();
        try {
          part.bytes += await this.fetchAyah(a, `${folder}/${a.numberInSurah}.mp3`);
          part.got.push(a.numberInSurah); job.done++;
          store.set('audioParts', this.parts); this.changed();
        } catch (e) { job.failed = e; }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    if (job.stop) return;
    if (job.failed) throw job.failed;
    (this.index[rid] ||= {})[n] = { name: data.name, count: data.ayahs.length, bytes: part.bytes };
    delete this.parts[key];
    store.set('audio', this.index); store.set('audioParts', this.parts);
  },
  // نسخة 64kbps إن وجدت توفر نصف المساحة، وإلا فالنسخة الأساسية
  async fetchAyah(a, path) {
    const light = (a.audioSecondary || []).find(u => u.includes('/64/'));
    let error;
    for (const url of [light, a.audio, light, a.audio].filter(Boolean)) {
      try { return await files.save(url, path); } catch (e) { error = e; await new Promise(r => setTimeout(r, 400)); }
    }
    throw error || new Error('no audio');
  }
};
// نسبة التقدم داخل الملف الواحد، مهمة للسور المحفوظة في ملف كبير
let drawn = 0;
files.native?.addListener('progress', e => {
  if (!downloads.cur || downloads.cur.total !== 1 || !(e.contentLength > 0)) return;
  downloads.cur.part = Math.min(1, e.bytes / e.contentLength);
  if (Date.now() - drawn > 400) { drawn = Date.now(); downloads.changed(); }
});
