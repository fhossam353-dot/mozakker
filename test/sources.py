# يقارن الأدعية ونصوص تعليم الصلاة بكتب الحديث (hadith-api): python3 test/sources.py <editions>
import json, re, subprocess, sys
js = "const v=require('vm'),f=require('fs'),c={};v.createContext(c);c.PRAYERS=['fajr','dhuhr','asr','maghrib','isha'];c.NAMES={};c.ar=String;v.runInContext(['teach.js','deeds.js'].map(x=>f.readFileSync(x,'utf8')).join('\\n')+';this.D=DUAS;this.T={TASHAHHUD,SALAH_NABI,JANAZA_DUA,ISTIKHARA,TALBIYA};this.S=[...prayerSteps(\"isha\",4),...SPECIAL.janaza[1],...WUDU].filter(x=>x.say).map(x=>[x.title,x.say])',c);console.log(JSON.stringify([c.D,c.T,c.S]))"
D, T, S = json.loads(subprocess.check_output(['node', '-e', js]))
def N(s):
    s = s.replace('ٱ', 'ا'); s = re.sub(r'[\u064b-\u065f\u0670\u0640\u200e\u200f]', '', s)
    s = re.sub('[إأآ]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي').replace('السماوات', 'السموات').replace('الرحمان','الرحمن')
    return ' '.join(re.sub(r'[^\u0621-\u064a ]+', ' ', s).split())
B = [(f, x['hadithnumber'], ' ' + N(x['text']) + ' ') for f in 'bukhari muslim abudawud tirmidhi ibnmajah nasai'.split() for x in json.load(open(f'{sys.argv[1]}/ara-{f}.json'))['hadiths']]
items = [(f'{n}: {src}', t) for n, l in D for t, src in l] + list(T.items()) + S
seen, bad = set(), 0
for name, t in items:
    w = N(t)
    if w in seen: continue
    seen.add(w); hits = [f'{f} {n}' for f, n, x in B if f' {w} ' in x]
    if not hits: bad += 1
    print('ok ' if hits else '?? ', name, '|', ', '.join(hits[:4]) or t[:70])
print(bad, 'not found literally')
