// حساب مواقيت الصلاة بطريقة الهيئة المصرية العامة للمساحة (الفجر 19.5°، العشاء 17.5°)
function prayerTimes(date, lat, lng, tzHours) {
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
  const asrAlt = deg(Math.atan(1 / (1 + Math.tan(Math.abs(rad(lat) - decl)))));
  return {
    fajr: noon - span(-19.5),
    sunrise: noon - span(-0.833),
    dhuhr: noon,
    asr: noon + span(asrAlt),
    maghrib: noon + span(-0.833),
    isha: noon + span(-17.5)
  };
}
if (typeof module !== 'undefined') module.exports = prayerTimes;
