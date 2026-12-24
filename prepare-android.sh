#!/usr/bin/env bash
# يجهز مشروع أندرويد داخل build/ : الخطوط والأيقونة والاسم والألوان
set -euo pipefail
rm -rf build/www && mkdir -p build/www/fonts
mkdir -p build/www/adhan
cp index.html privacy.html style.css *.js manifest.json icon.svg build/www/
cp android-res/raw/adhan_*.mp3 build/www/adhan/
cd build
[ -f package.json ] || npm init -y >/dev/null
npm install @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7 @capacitor/app@7 @capacitor/filesystem@7 @capacitor/local-notifications@7 @fontsource/readex-pro@5 @fontsource/amiri@5 @fontsource/amiri-quran@5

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
save('surahs', get('surah'))
# التفسير الميسر، ملف لكل سورة
os.makedirs('www/data/tafsir', exist_ok=True)
n = 0
for s in get('quran/ar.muyassar')['surahs']:
    t = [a['text'] for a in s['ayahs']]; n += len(t); assert all(t)
    save(f"tafsir/{s['number']}", t)
assert n == 6236, n
people = [{k: e[k] for k in ('identifier', 'name')} for e in get('edition?format=audio&language=ar&type=versebyverse')
          if not e['identifier'].endswith('-2')]  # نسخ مكررة لنفس القارئ
save('reciters', people)
print('bundled', total, 'ayahs + tafsir', n, 'ayahs;', ', '.join(e['identifier'] + ' ' + e['name'] for e in people))
PY

npx cap init "مذكر" com.mozakker.app --web-dir www
python3 - <<'PY'
import json
p = 'capacitor.config.json'; c = json.load(open(p))
c['plugins'] = {'LocalNotifications': {'smallIcon': 'ic_stat_mozakker', 'iconColor': '#0877A8'}}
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
python3 - "$res/values/styles.xml" <<'PY'
import sys
p = sys.argv[1]; s = open(p).read()
mark = '<style name="AppTheme.NoActionBar"'
i = s.index('>', s.index(mark)) + 1
s = s[:i] + """
        <item name="android:windowOptOutEdgeToEdgeEnforcement" tools:targetApi="35">true</item>
        <item name="android:statusBarColor">#0A3247</item>
        <item name="android:navigationBarColor">#0A3247</item>
        <item name="android:windowLightStatusBar">false</item>""" + s[i:]
if 'xmlns:tools' not in s: s = s.replace('<resources', '<resources xmlns:tools="http://schemas.android.com/tools"', 1)
open(p, 'w').write(s)
PY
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
s = s.replace('</application>', receiver('PrayerWidget', 'widget_prayer_info', 'مواقيت مذكر') + receiver('PrayerWidgetSmall', 'widget_prayer_small_info', 'الصلاة القادمة') + '\n    </application>')
open(p, 'w').write(s)
PY
sed -i 's#</manifest>#<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/><uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/><uses-permission android:name="android.permission.USE_EXACT_ALARM"/><uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32"/></manifest>#' android/app/src/main/AndroidManifest.xml
sed -i "s/versionCode 1\b/versionCode ${GITHUB_RUN_NUMBER:-1}/" android/app/build.gradle
sed -i 's/versionName "1.0"/versionName "1.1"/' android/app/build.gradle
node ../test/adhkar.mjs www/data
