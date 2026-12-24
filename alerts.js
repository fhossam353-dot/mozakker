// تنبيهات الصلاة والختمة: تُجدول على الجهاز لأيام قادمة، وتتجدد كلما فُتح التطبيق
const DAYS = 14;
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const alerts = {
  state: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false, before: 0, khatma: false, khatmaTime: '20:00', ...store.get('alerts', {}) },
  get plugin() { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins.LocalNotifications : null; },
  get anyPrayer() { return PRAYERS.some(p => this.state[p]); },
  // قائمة التنبيهات القادمة، منفصلة عن الإرسال ليسهل اختبارها
  plan(now = new Date()) {
    const list = [], s = this.state;
    const add = (id, at, title, body, go, channelId) => { if (at > now) list.push({ id, title, body, channelId, schedule: { at, allowWhileIdle: true }, extra: { go } }); };
    for (let d = 0; d < DAYS; d++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12), t = timesFor(day);
      PRAYERS.forEach((p, i) => {
        if (!s[p]) return;
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(t[p] * 60));
        add(1000 + d * 10 + i, at, `حان الآن وقت صلاة ${NAMES[p]}`, `${clock(t[p])}، حي على الصلاة`, 'home', 'prayer');
        if (s.before) add(2000 + d * 10 + i, new Date(at.getTime() - s.before * 60000), `باقي ${ar(s.before)} ${s.before <= 10 ? 'دقائق' : 'دقيقة'} على ${NAMES[p]}`, 'استعد للصلاة', 'home', 'reminder');
      });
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
    const on = Object.entries(patch).some(([k, v]) => v === true);
    if (on && !(await this.allow())) return false;
    Object.assign(this.state, patch); store.set('alerts', this.state);
    this.refresh(); return true;
  },
  busy: Promise.resolve(),
  refresh() { return this.busy = this.busy.then(() => this.schedule()).catch(e => console.warn('alerts', e?.message || e)); },
  async schedule() {
    const p = this.plugin;
    if (!p) return;
    const { notifications } = await p.getPending();
    if (notifications.length) await p.cancel({ notifications: notifications.map(n => ({ id: n.id })) });
    if ((await p.checkPermissions()).display !== 'granted') return;
    await p.createChannel({ id: 'prayer', name: 'مواقيت الصلاة', importance: 5, visibility: 1, vibration: true, sound: 'mozakker_prayer.wav' });
    await p.createChannel({ id: 'reminder', name: 'التذكيرات', importance: 4, visibility: 1, vibration: true });
    const list = this.plan();
    if (list.length) await p.schedule({ notifications: list });
  },
  async test() {
    if (!(await this.allow())) return;
    await this.refresh();
    await this.plugin.schedule({ notifications: [{ id: 9, title: 'تنبيه تجريبي من مذكر', body: 'هكذا سيصلك تنبيه الصلاة', channelId: 'prayer', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, extra: { go: 'alerts' } }] });
    toast('سيصلك تنبيه تجريبي بعد ٥ ثوانٍ');
  }
};
alerts.plugin?.addListener('localNotificationActionPerformed', e => { const go = e.notification?.extra?.go; if (go) location.hash = go; });
