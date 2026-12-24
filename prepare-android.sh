#!/usr/bin/env bash
# يجهز مشروع أندرويد داخل build/ : الخطوط والأيقونة والاسم والألوان
set -euo pipefail
rm -rf build/www && mkdir -p build/www/fonts
cp index.html style.css *.js manifest.json icon.svg build/www/
cd build
[ -f package.json ] || npm init -y >/dev/null
npm install @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7 @capacitor/app@7 @fontsource/readex-pro@5 @fontsource/amiri@5 @fontsource/amiri-quran@5

# الخطوط داخل التطبيق بدل تحميلها من الإنترنت
for f in readex-pro/400 readex-pro/500 readex-pro/600 amiri/400 amiri/700 amiri-quran/400; do
  sed "s#\./files/#fonts/#g" "node_modules/@fontsource/$f.css" >> www/fonts.css
  grep -o 'files/[^)]*\.woff2' "node_modules/@fontsource/$f.css" | while read -r x; do cp "node_modules/@fontsource/${f%/*}/$x" www/fonts/; done
done
sed -i 's#<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>#<link rel="stylesheet" href="fonts.css">#' www/index.html
grep -q 'href="fonts.css"' www/index.html

npx cap init "مذكر" com.mozakker.app --web-dir www
npx cap add android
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
sed -i 's#</manifest>#<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/><uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/></manifest>#' android/app/src/main/AndroidManifest.xml
sed -i "s/versionCode 1\b/versionCode ${GITHUB_RUN_NUMBER:-1}/" android/app/build.gradle
