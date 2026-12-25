#!/usr/bin/env bash
# يجهز مشروع أندرويد داخل build/ : الخطوط والأيقونة والاسم والألوان
set -euo pipefail
rm -rf build/www && mkdir -p build/www/fonts
mkdir -p build/www/adhan
cp index.html privacy.html privacy-en.html style.css *.js manifest.json icon.svg build/www/
mkdir -p build/www/data && cp -r data/*.json data/lang data/gharib build/www/data/
cp android-res/raw/adhan_*.mp3 build/www/adhan/
cp -r rawi build/www/  # ملفات الواجهة
cd build
[ -f package.json ] || npm init -y >/dev/null
npm install @capacitor/core@8 @capacitor/cli@8 @capacitor/android@8 @capacitor/app@8 @capacitor/filesystem@8 @capacitor/local-notifications@8 @capacitor/share@8 @fontsource/readex-pro@5 @fontsource/amiri@5 @fontsource/amiri-quran@5

# الخطوط داخل التطبيق بدل تحميلها من الإنترنت
for f in readex-pro/400 readex-pro/500 readex-pro/600 amiri/400 amiri/700 amiri-quran/400; do
  sed "s#\./files/#fonts/#g" "node_modules/@fontsource/$f.css" >> www/fonts.css
  grep -o 'files/[^)]*\.woff2' "node_modules/@fontsource/$f.css" | while read -r x; do cp "node_modules/@fontsource/${f%/*}/$x" www/fonts/; done
done
sed -i 's#<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>#<link rel="stylesheet" href="fonts.css">#' www/index.html
grep -q 'href="fonts.css"' www/index.html

# نص المصحف وأسماء السور والقراء داخل التطبيق
python3 - <<'PY'
import json, os, time, urllib.request
def get(p):
    for i in range(5):
        try:
            r = urllib.request.Request('https://api.alquran.cloud/v1/' + p, headers={'User-Agent': 'mozakker-build'})
            return json.load(urllib.request.urlopen(r, timeout=60))['data']
        except Exception as e: err = e; time.sleep(5 * (i + 1))
    raise err
os.makedirs('www/data', exist_ok=True)
def save(n, d): json.dump(d, open(f'www/data/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
quran = get('quran/quran-uthmani')['surahs']
total = 0
for s in quran:
    ay = [{k: a[k] for k in ('numberInSurah', 'text', 'page', 'juz')} for a in s['ayahs']]
    total += len(ay); save(s['number'], {'name': s['name'], 'ayahs': ay})
assert len(quran) == 114 and total == 6236, (len(quran), total)
# ألوان التجويد محسوبة على هذا النص نفسه، فأي تغيير في طوله يوقف البناء
colors = json.load(open('www/data/tajweed.json')); words = 0
for s in quran:
    for a in s['ayahs']:
        t = a['text'].replace('\ufeff', '').strip()
        if a['numberInSurah'] == 1 and s['number'] not in (1, 9): t = ' '.join(t.split()[4:])
        assert int(colors[s['number'] - 1][a['numberInSurah'] - 1].split(':')[0]) == len(t), ('tajweed', s['number'], a['numberInSurah'])
    words += len(json.load(open(f"www/data/gharib/{s['number']}.json", encoding='utf-8')))
assert words == 5069, words
save('surahs', get('surah'))
# نص بالرسم الإملائي للبحث فقط، بدون البسملة في أول السور
B = 'بسم الله الرحمن الرحيم'
clean = []
for s in get('quran/quran-simple-clean')['surahs']:
    t = [a['text'].replace('\ufeff', '').strip() for a in s['ayahs']]
    if s['number'] not in (1, 9) and t[0].startswith(B): t[0] = t[0][len(B):].strip()
    assert all(t), s['number']; clean.append(t)
assert sum(map(len, clean)) == 6236 and sum(x.startswith(B) for s in clean for x in s) == 1
save('search', clean)
# تفسيرا الجلالين والبغوي يُقرآن من الإنترنت، فنتأكد أنهما ما زالا متاحين
for e in ('ar.jalalayn', 'ar.baghawi'):
    assert len([a for a in get(f'surah/112/{e}')['ayahs'] if len(a['text']) > 10]) == 4, e
# ترجمات معاني القرآن لكل لغة في i18n.js تُقرأ من الإنترنت أيضًا
import re
trs = re.findall(r"^  \w\w: \['[^']+', '[^']+', '(\w\w\.\w+)'", open('www/i18n.js', encoding='utf-8').read(), re.M); assert len(trs) >= 10, trs
for e in trs:
    assert len([a for a in get(f'surah/112/{e}')['ayahs'] if a['text'].strip()]) == 4, e
# التفسير الميسر، ملف لكل سورة
os.makedirs('www/data/tafsir', exist_ok=True)
n = 0
for s in get('quran/ar.muyassar')['surahs']:
    t = [a['text'] for a in s['ayahs']]; n += len(t); assert all(t)
    save(f"tafsir/{s['number']}", t)
assert n == 6236, n
people = [{k: e[k] for k in ('identifier', 'name')} for e in get('edition?format=audio&language=ar&type=versebyverse')
          if not e['identifier'].endswith('-2')]  # نسخ مكررة لنفس القارئ

# قراء من مصادر أخرى: ياسر الدوسري (ملف لكل آية) وخالد الجليل (ملف لكل سورة مع توقيت الآيات)
def raw(url, method='GET'):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 mozakker-build'}, method=method), timeout=60)
        except Exception as e: err = e; time.sleep(3 * (i + 1))
    raise err
counts = {s['number']: len(s['ayahs']) for s in quran}
base = 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps'
for a in ('001001', '002286', '114006'): assert int(raw(f'{base}/{a}.mp3', 'HEAD').headers['Content-Length']) > 5000, a
people.append({'identifier': 'ea.dussary', 'name': 'ياسر الدوسري', 'kind': 'ayah', 'base': base})

mq = json.load(raw('https://mp3quran.net/api/v3/reciters?language=ar'))['reciters']
who = next(r for r in mq if 'الجليل' in r['name'])
full = [m for m in who['moshaf'] if m['surah_total'] == 114]
print('jaleel', who['name'], [(m['id'], m['name'], m['server'], m['surah_total']) for m in who['moshaf']])
m = next((m for m in full if 'حفص' in m['name']), full[0])
server = m['server'].rstrip('/')
for a in ('001', '002', '114'): assert int(raw(f'{server}/{a}.mp3', 'HEAD').headers['Content-Length']) > 20000, a
reads = json.load(raw('https://mp3quran.net/api/v3/ayat_timing/reads'))
read = next((r for r in reads if r.get('folder_url', '').rstrip('/') == server), None) or next((r for r in reads if 'الجليل' in r['name'] and 'حفص' in r.get('rewaya', 'حفص')), None)
print('jaleel timing read', read)
timed = 0
os.makedirs('www/data/timing/mq.jaleel', exist_ok=True)
if read:
    for n in counts:
        try: t = json.load(raw(f"https://mp3quran.net/api/v3/ayat_timing?surah={n}&read={read['id']}"))
        except Exception as e: print('no timing', n, e); continue
        t = sorted((x['ayah'], x['start_time'], x['end_time']) for x in t if x['ayah'] >= 1)
        ok = [x[0] for x in t] == list(range(1, counts[n] + 1)) and all(b[1] >= a[1] and a[2] > a[1] for a, b in zip(t, t[1:] + [(0, 10**12, 0)]))
        if ok: save(f'timing/mq.jaleel/{n}', [x[1:] for x in t]); timed += 1
        else: print('bad timing', n, len(t), counts[n])
people.append({'identifier': 'mq.jaleel', 'name': 'خالد الجليل', 'kind': 'surah', 'base': server})
print('jaleel surahs with ayah timing:', timed)
save('reciters', people)
print('bundled', total, 'ayahs + tafsir', n, 'ayahs;', ', '.join(e['identifier'] + ' ' + e['name'] for e in people))
PY

# الرابط القصير داخل التطبيق فقط إن كان يفتح ملف مذكر فعلًا
short=https://tinyurl.com/mozakker-app
if curl -sIL -m 20 "$short" | tr -d '\r' | grep -qi '^location: https://github.com/fhossam353-dot/mozakker/releases/'; then
  sed -i "s#^const APP_LINK = .*#const APP_LINK = '$short';#" www/more.js; echo "short link: ok"
else echo "short link: not used"; fi

npx cap init "مذكر" com.mozakker.app --web-dir www
python3 - <<'PY'
import json
p = 'capacitor.config.json'; c = json.load(open(p))
c['plugins'] = {'SystemBars': {'insetsHandling': 'disable', 'style': 'DARK'}, 'LocalNotifications': {'smallIcon': 'ic_stat_mozakker', 'iconColor': '#0877A8'}}
json.dump(c, open(p, 'w'), ensure_ascii=False, indent=2)
PY
npx cap add android
# الويدجت
java=android/app/src/main/java/com/mozakker/app
mkdir -p $java && cp ../android-src/*.java $java/
res=android/app/src/main/res
find $res -name 'splash.png' -delete
find $res -name 'ic_launcher_background.xml' -delete
rm -f $res/drawable-v24/ic_launcher_foreground.xml
cp -r ../android-res/* $res/
python3 - <<'PY'
p = 'android/app/src/main/AndroidManifest.xml'; s = open(p).read()
def receiver(name, info, label):
    return f'''
        <receiver android:name=".{name}" android:exported="false" android:label="{label}">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE"/>
                <action android:name="android.intent.action.BOOT_COMPLETED"/>
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED"/>
                <action android:name="android.intent.action.TIME_SET"/>
                <action android:name="android.intent.action.TIMEZONE_CHANGED"/>
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/{info}"/>
        </receiver>'''
s = s.replace('</application>', receiver('PrayerWidget', 'widget_prayer_info', 'مواقيت مذكر') + receiver('PrayerWidgetSmall', 'widget_prayer_small_info', 'الصلاة القادمة') + receiver('WisdomWidget', 'widget_wisdom_info', 'آية أو ذكر اليوم') + '''
        <receiver android:name=".QuietReceiver" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED"/>
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED"/>
                <action android:name="android.intent.action.TIME_SET"/>
                <action android:name="android.intent.action.TIMEZONE_CHANGED"/>
            </intent-filter>
        </receiver>
        <service android:name=".ReciteService" android:exported="false" android:foregroundServiceType="mediaPlayback">
            <intent-filter>
                <action android:name="androidx.media3.session.MediaSessionService"/>
            </intent-filter>
        </service>''' + '\n    </application>')
open(p, 'w').write(s)
PY
sed -i 's#</manifest>#<uses-permission android:name="android.permission.RECORD_AUDIO"/><uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/><uses-feature android:name="android.hardware.microphone" android:required="false"/><uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/><uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/><uses-permission android:name="android.permission.ACCESS_NOTIFICATION_POLICY"/><uses-permission android:name="android.permission.WAKE_LOCK"/><uses-permission android:name="android.permission.FOREGROUND_SERVICE"/><uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK"/><uses-permission android:name="android.permission.USE_EXACT_ALARM"/><uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32"/></manifest>#' android/app/src/main/AndroidManifest.xml
sed -i -E "s/(versionCode *=? *)1\b/\1${GITHUB_RUN_NUMBER:-1}/; s/(versionName *=? *)\"1\.0\"/\1\"2.4\"/" android/app/build.gradle
grep -q '"2.4"' android/app/build.gradle
# مشغل التلاوة (ReciteService)
printf '\ndependencies {\n    implementation "androidx.media3:media3-exoplayer:1.8.0"\n    implementation "androidx.media3:media3-session:1.8.0"\n}\n' >> android/app/build.gradle
node ../test/adhkar.mjs www/data
node ../test/mirath.mjs
# التحديث الصغير: قائمة الملفات داخل التطبيق، ونسختها للنشر
python3 ../make-update.py android/app/src/main/assets/public update 2.4 "${GITHUB_RUN_NUMBER:-1}"
cp update/update.txt android/app/src/main/assets/web-files.txt
