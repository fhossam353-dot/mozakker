#!/usr/bin/env python3
"""ملفات التحديث الصغير: update.txt قائمة ببصمات ملفات الواجهة، وupdate.bin الملفات مضغوطة وراء بعضها.
الاستخدام: make-update.py <مجلد public داخل مشروع أندرويد> <مجلد الناتج> <الإصدار> <رقم البناء>
نفس القائمة توضع داخل التطبيق (web-files.txt) ليعرف ما عنده. الشرح في android-src/WebPatch.java"""
import gzip, hashlib, os, re, sys
public, out, version, build = sys.argv[1:5]
here = os.path.dirname(os.path.abspath(__file__))

# بصمة جزء أندرويد: إن تغيرت لا يكفي التحديث الصغير ويُطلب التطبيق كاملًا. رقم الإصدار وحده لا يغيرها، ولا السطور التي تنسخ ملفات الواجهة فقط
shell = hashlib.sha256()
for folder in ('android-src', 'android-res'):
    for d, _, names in sorted(os.walk(os.path.join(here, folder))):
        for n in sorted(names):
            p = os.path.join(d, n); shell.update(os.path.relpath(p, here).encode() + b'\0' + open(p, 'rb').read() + b'\0')
script = open(os.path.join(here, 'prepare-android.sh'), encoding='utf-8').read()
script = re.sub(r'(?<=public update )\d+\.\d+', '2.2', script)  # رقم الإصدار هنا أيضًا، والقيمة 2.2 ثابتة لأن أول نسخة حُسبت بها
shell.update(re.sub(r'\\?"\d+\.\d+\\?"', '"X"', '\n'.join(l for l in script.split('\n') if not l.startswith('#') and '# ملفات الواجهة' not in l)).encode())

os.makedirs(out, exist_ok=True)
lines = ['mozakker-files 1', f'build\t{int(build)}', f'version\t{version}.{int(build)}', f'shell\t{shell.hexdigest()[:20]}']
at = 0
with open(os.path.join(out, 'update.bin'), 'wb') as f:
    names = sorted(os.path.relpath(os.path.join(d, n), public).replace(os.sep, '/') for d, _, ns in os.walk(public) for n in ns)
    for n in names:
        if n in ('cordova.js', 'cordova_plugins.js'): continue  # يضيفهما Capacitor من التطبيق نفسه
        assert not re.search(r'[\t\n\\]|\.\.', n), n
        raw = open(os.path.join(public, n), 'rb').read(); small = gzip.compress(raw, 9, mtime=0); gz = len(small) < len(raw) * .97
        part = small if gz else raw
        lines.append('\t'.join(['file', n, hashlib.sha256(raw).hexdigest(), str(at), str(len(part)), str(len(raw)), '1' if gz else '0']))
        f.write(part); at += len(part)
assert len(lines) > 300 and any(l.startswith('file\tindex.html\t') for l in lines), len(lines)
open(os.path.join(out, 'update.txt'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print('small update:', len(lines) - 4, 'files,', at // 1024, 'KB, shell', shell.hexdigest()[:20])
