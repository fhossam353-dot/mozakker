// حساب مواقيت الصلاة. الطريقة: زاوية الفجر، ثم زاوية العشاء أو عدد الدقائق بعد المغرب
const METHODS = {
  egypt: { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
  makkah: { name: 'جامعة أم القرى بمكة', fajr: 18.5, mins: 90, ramadan: 120 },
  mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
  karachi: { name: 'زاوية ١٨ للفجر والعشاء', fajr: 18, isha: 18 },
  dubai: { name: 'الإمارات', fajr: 18.2, isha: 18.2 },
  kuwait: { name: 'الكويت', fajr: 18, isha: 17.5 },
  qatar: { name: 'قطر والبحرين', fajr: 18, mins: 90 },
  syria: { name: 'سوريا', fajr: 18.5, isha: 17.5 },
  morocco: { name: 'المغرب', fajr: 19, isha: 17 },
  asia: { name: 'ماليزيا وإندونيسيا وسنغافورة', fajr: 20, isha: 18 },
  isna: { name: 'أمريكا الشمالية', fajr: 15, isha: 15 },
  russia: { name: 'مسلمو روسيا', fajr: 16, isha: 15 },
  france: { name: 'اتحاد المنظمات الإسلامية بفرنسا', fajr: 12, isha: 12 }
};
function prayerTimes(date, lat, lng, tzHours, method = METHODS.egypt, { ramadan = false, hanafi = false, makkah = false } = {}) {
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const fix = (a, b) => ((a % b) + b) % b;
  const jd = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000 + 2440587.5;
  const D = jd - 2451545.0 + 0.5 - lng / 360;
  const g = rad(fix(357.529 + 0.98560028 * D, 360));
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = rad(fix(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g), 360));
  const e = rad(23.439 - 0.00000036 * D);
  const ra = fix(deg(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))) / 15, 24);
  const decl = Math.asin(Math.sin(e) * Math.sin(L));
  const eqt = fix(q / 15 - ra + 12, 24) - 12;
  const noon = 12 + tzHours - lng / 15 - eqt;
  // عدد الساعات بين الزوال ووصول الشمس لارتفاع معين
  const span = alt => deg(Math.acos(
    (Math.sin(rad(alt)) - Math.sin(rad(lat)) * Math.sin(decl)) /
    (Math.cos(rad(lat)) * Math.cos(decl)))) / 15;
  const asrAlt = deg(Math.atan(1 / ((hanafi ? 2 : 1) + Math.tan(Math.abs(rad(lat) - decl)))));
  const day = span(-0.833), night = 24 - 2 * day;
  // لا شروق أو لا غروب، أو نهار ١٨ ساعة فأكثر لمن اختار ذلك: تُقدَّر الأوقات بمقادير مكة (دار الإفتاء المصرية)
  if (Number.isNaN(day) || (makkah && (day >= 9 || day <= 3))) {
    const m = prayerTimes(date, 21.4225, 39.8262, 3, METHODS.makkah, { ramadan, hanafi });
    return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, noon + v - m.dhuhr]));
  }
  // في البلاد الشمالية صيفًا قد لا تصل الشمس لزاوية الشفق، فيؤخذ جزء من الليل بنسبة الزاوية
  const dark = angle => { const far = span(-angle), part = day + night * angle / 60; return Number.isNaN(far) || (Math.abs(lat) >= 48 && far > part) ? part : far; };
  return {
    fajr: noon - dark(method.fajr),
    sunrise: noon - day,
    dhuhr: noon,
    asr: noon + span(asrAlt),
    maghrib: noon + day,
    isha: method.mins ? noon + day + (ramadan && method.ramadan || method.mins) / 60 : noon + dark(method.isha)
  };
}
if (typeof module !== 'undefined') module.exports = prayerTimes;
