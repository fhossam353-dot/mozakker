// تنبيهات الصلاة والختمة: تُجدول على الجهاز لأيام قادمة، وتتجدد كلما فُتح التطبيق
const DAYS = 14;
const ADHANS = [['refaat', 'أذان الشيخ محمد رفعت'], ['minshawi', 'أذان الشيخ محمد صديق المنشاوي'], ['naqshbandi', 'أذان الشيخ سيد النقشبندي'], ['chime', 'نغمة هادئة قصيرة']];
const adhanFile = id => (alerts.plugin ? 'adhan/' : 'android-res/raw/') + `adhan_${id}.mp3`;
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const alerts = {
  state: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false, before: 10, sound: 'refaat', countdown: 'off', khatma: false, khatmaTime: '20:00', suhoor: 0, hadith: false, friday: false, fasts: [], occasions: false, adhkarAm: false, adhkarAmTime: '06:00', adhkarPm: false, adhkarPmTime: '17:00', hifz: false, hifzTime: '19:00', iqama: false, iqamaBell: false, iqamaMine: null, quiet: 'off', quietFor: 15, duha: false, qiyam: false, witr: false, witrTime: '22:00', ...store.get('alerts', {}) },
  // من كان عنده الإعداد القديم يُفعَّل له تنبيه الاقتراب مرة واحدة
  init() { if (!this.state.near) { this.state.near = true; if (!this.state.before) this.state.before = 10; store.set('alerts', this.state); } },
  get plugin() { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins.LocalNotifications : null; },
  // صوت القناة في أندرويد ثابت، فلكل أذان قناة
  get channel() { return this.state.sound === 'chime' ? 'prayer' : 'adhan_' + this.state.sound; },
  get anyPrayer() { return PRAYERS.some(p => this.state[p]); },
  // قائمة التنبيهات القادمة، منفصلة عن الإرسال ليسهل اختبارها
  plan(now = new Date()) {
    const list = [], s = this.state, channel = this.channel;
    const add = (id, at, title, body, go, channelId) => { if (at > now) list.push({ id, title: tr(title), body: tr(body), channelId, schedule: { at, allowWhileIdle: true }, extra: { go } }); };
    // بعد منتصف الليل يبقى ثلث الليلة التي بدأت أمس
    if (s.qiyam) { const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12), t = timesFor(y); add(15000 + DAYS, new Date(y.getFullYear(), y.getMonth(), y.getDate(), 0, Math.round(lastThird(t) * 60)), 'الثلث الأخير من الليل', `وقت قيام الليل والدعاء. الفجر ${clock(t.fajr)}`, 'nawafil', 'reminder'); }
    for (let d = 0; d < DAYS; d++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12), t = timesFor(day);
      PRAYERS.forEach((p, i) => {
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(t[p] * 60));
        if (s.iqama && s.iqamaBell && !iqama.skip(p, day)) add(13000 + d * 10 + i, new Date(at.getTime() + iqama.get(p) * 60000), `إقامة صلاة ${NAMES[p]}`, 'حان وقت الإقامة الذي ضبطته', 'home', 'reminder');
        if (!s[p]) return;
        add(1000 + d * 10 + i, at, `حان الآن وقت صلاة ${NAMES[p]}`, p === 'fajr' ? `${clock(t[p])}، الصلاة خير من النوم` : `${clock(t[p])}، حي على الصلاة`, 'home', channel);
        if (s.before) add(2000 + d * 10 + i, new Date(at.getTime() - s.before * 60000), `اقتربت صلاة ${NAMES[p]}`, `باقي ${ar(s.before)} ${s.before <= 10 ? 'دقائق' : 'دقيقة'} على الأذان، استعد للصلاة`, 'home', 'reminder');
      });
      const time = (h, m = 0) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
      if (s.suhoor && hijri(day).month === 9) add(4000 + d, time(0, Math.round(t.fajr * 60) - s.suhoor), 'وقت السحور', `باقي ${s.suhoor === 60 ? 'ساعة' : ar(s.suhoor) + ' دقيقة'} على الفجر (${clock(t.fajr)})`, 'ramadan', 'prayer');
      if (s.duha) add(14000 + d, time(0, Math.round(duhaBest(t) * 60)), 'وقت صلاة الضحى', `أقلها ركعتان، ووقتها حتى ${clock(t.dhuhr - 1 / 3)}`, 'nawafil', 'reminder');
      if (s.qiyam) add(15000 + d, time(0, Math.round(lastThird(t) * 60)), 'الثلث الأخير من الليل', `وقت قيام الليل والدعاء. الفجر ${clock(t.fajr)}`, 'nawafil', 'reminder');
      if (s.hadith) add(5000 + d, time(10), 'حديث اليوم', NAWAWI[todayHadith(day)], 'hadith/' + (todayHadith(day) + 1), 'reminder');
      if (s.friday && day.getDay() === 5) {
        add(6000 + d, time(9), 'جمعة مباركة', 'تُستحب قراءة سورة الكهف اليوم', 'surah/18', 'reminder');
        add(6100 + d, time(0, Math.round(t.maghrib * 60) - 90), 'أكثر من الصلاة على النبي ﷺ', 'وأكثر من الدعاء، ففي يوم الجمعة ساعة إجابة', 'tasbih', 'reminder');
      }
      const each = (id, on, hm, ...rest) => { if (on) add(id + d, time(...hm.split(':').map(Number)), ...rest, 'reminder'); };
      each(10000, s.adhkarAm, s.adhkarAmTime, 'أذكار الصباح', 'ابدأ يومك بذكر الله', 'dhikr/0');
      each(11000, s.adhkarPm, s.adhkarPmTime, 'أذكار المساء', 'اختم يومك بذكر الله', 'dhikr/1');
      each(16000, s.witr, s.witrTime, 'صلاة الوتر', 'اختم يومك بالوتر، ووقته حتى الفجر', 'nawafil');
      const wird = s.hifz && hifz.notice(day); if (wird) each(12000, true, s.hifzTime, 'ورد الحفظ', wird, 'hifz');
      const feast = s.occasions && occasionOn(day);
      if (feast) add(9000 + d, time(9), feast[2], 'اضغط لإرسال صورة تهنئة', 'occasions', 'reminder');
      const fast = fastsOn(noon(day, 1)).filter(x => s.fasts.includes(x[0])).map(x => x[1]);
      if (fast.length) add(8000 + d, time(20), 'صيام الغد سنة', fast.join('، '), 'fasts', 'reminder');
      const k = store.get('khatma', null);
      if (s.khatma && k && k.read < 604) {
        const [h, m] = s.khatmaTime.split(':').map(Number), per = Math.ceil(604 / k.days);
        add(3000 + d, new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m), `ورد اليوم من ${k.name}`, `من صفحة ${ar(k.read + 1)} إلى ${ar(Math.min(604, k.read + per))}`, 'khatma', 'reminder');
      }
    }
    return list;
  },
  async allow() {
    const p = this.plugin;
    if (!p) { toast('التنبيهات تعمل في تطبيق أندرويد فقط'); return false; }
    let { display } = await p.checkPermissions();
    if (display !== 'granted') ({ display } = await p.requestPermissions());
    if (display !== 'granted') toast('افتح إذن الإشعارات لتطبيق مذكر من إعدادات الهاتف');
    return display === 'granted';
  },
  async set(patch) {
    const on = Object.entries(patch).some(([k, v]) => v === true || (k === 'countdown' && v !== 'off') || (k === 'suhoor' && v > 0) || (k === 'fasts' && v.length));
    if (on && !(await this.allow())) return false;
    Object.assign(this.state, patch); store.set('alerts', this.state);
    this.refresh(); return true;
  },
  // مواقيت الأيام القادمة للويدجت على شاشة الهاتف
  widgetDays(now = new Date()) {
    return Array.from({ length: DAYS }, (_, d) => {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12), t = timesFor(day);
      const text = hijriText(day, { day: 'numeric', month: 'long' });
      return { label: dateText(day, { weekday: 'long' }) + ' ' + text,
        skies: SKIES.map(([name, from]) => ({ name, at: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(from(t) * 60)).getTime() })),
        times: PRAYERS.map(p => ({ name: tr(NAMES[p]), clock: clock(t[p]), at: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(t[p] * 60)).getTime() })) };
    });
  },
  async widget() { await window.Capacitor?.Plugins?.MozakkerWidget?.update({ days: JSON.stringify(this.widgetDays()), countdown: this.state.countdown, color: settings.color, texts: JSON.stringify({ rtl: !!RTL, next: tr('الصلاة القادمة'), app: tr('مذكر'), open: tr('افتح التطبيق'), left: tr('باقي على'), adhan: tr('الأذان'), channel: tr('الباقي على الأذان') }), wisdom: JSON.stringify(Array.from({ length: 30 }, (_, i) => { const d = noon(new Date(), i), [text, source] = wisdomOn(d); return { text, source: tr(source), at: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }; })) }); },
  busy: Promise.resolve(),
  refresh() { return this.busy = this.busy.then(() => this.widget()).catch(e => console.warn('widget', e?.message || e)).then(sendQuiet).catch(e => console.warn('quiet', e?.message || e)).then(() => this.schedule()).catch(e => console.warn('alerts', e?.message || e)); },
  async schedule() {
    const p = this.plugin;
    if (!p) return;
    const { notifications } = await p.getPending();
    if (notifications.length) await p.cancel({ notifications: notifications.map(n => ({ id: n.id })) });
    if ((await p.checkPermissions()).display !== 'granted') return;
    for (const [id, name] of ADHANS) if (id !== 'chime') await p.createChannel({ id: 'adhan_' + id, name: tr(name), importance: 5, visibility: 1, vibration: true, sound: `adhan_${id}.mp3` });
    await p.createChannel({ id: 'prayer', name: tr('نغمة هادئة'), importance: 5, visibility: 1, vibration: true, sound: 'mozakker_prayer.wav' });
    await p.createChannel({ id: 'reminder', name: tr('التذكيرات'), importance: 4, visibility: 1, vibration: true });
    const list = this.plan();
    if (list.length) await p.schedule({ notifications: list });
  },
  async test() {
    if (!(await this.allow())) return;
    await this.refresh();
    await this.plugin.schedule({ notifications: [{ id: 9, title: tr('تنبيه تجريبي من مذكر'), body: tr('هكذا سيصلك تنبيه الصلاة'), channelId: this.channel, schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, extra: { go: 'alerts' } }] });
    toast('سيصلك تنبيه تجريبي بعد ٥ ثوانٍ');
  }
};
alerts.init();
alerts.plugin?.addListener('localNotificationActionPerformed', e => { const go = e.notification?.extra?.go; if (go) location.hash = go; });
