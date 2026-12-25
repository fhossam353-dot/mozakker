# يفتح كل صفحات التطبيق في المتصفح قبل النشر، ويوقف النشر لو ظهر خطأ أو خرج شيء عن الشاشة
import functools, http.server, re, sys, threading
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=sys.argv[1]))
threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = []
def visit(pg, w, tag):
    pages = pg.evaluate('Object.keys(PAGES)')
    for n in pages:
        path = {'surah': 'surah/1', 'hadith': 'hadith/1', 'bab': 'bab/0-0', 'land': 'land/US', 'city': 'city/GB/0'}.get(n, n)
        pg.evaluate('n => location.hash = n', path); pg.wait_for_timeout(400)
        if pg.evaluate('document.documentElement.scrollWidth > innerWidth'): bad.append(f'wide {n} {tag}')
        t = pg.inner_text('#view')
        if len(t.strip()) < 5: bad.append(f'empty {n} {tag}')
        if re.search(r'\{\d+\}|undefined|NaN', t): bad.append(f'slot {n} {tag} ' + re.search(r'.{0,20}(\{\d+\}|undefined|NaN)', t)[0])
    for i in range(8):  # كل مجموعة أذكار، ومعها ترجمة المعاني
        pg.evaluate('i => location.hash = "dhikr/" + i', i); pg.wait_for_timeout(250)
        if pg.evaluate('document.querySelectorAll("#view .meaning").length > document.querySelectorAll("#view .arabic, #view .dhikr").length * 2'): bad.append(f'meaning {i} {tag}')
    print(tag, w, len(pages), 'pages', flush=True)
def start(br, w, h, lang, big=0):
    c = br.new_context(viewport={'width': w, 'height': h}, service_workers='block', timezone_id='Africa/Cairo', locale='ar-EG')
    c.add_init_script(f"localStorage.setItem('mz_lang', JSON.stringify('{lang}'))"); pg = c.new_page(); pg.set_default_timeout(30000)
    pg.on('pageerror', lambda e: bad.append(f'error {lang} {e}'))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/'); pg.wait_for_selector('.sections'); pg.evaluate('b => change({big: !!b, tajweed: true})', big); return pg
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w, h, big in [(390, 844, 0), (320, 640, 1), (820, 1180, 0)]:
        pg = start(br, w, h, 'ar', big); visit(pg, w, 'ar')
    pg.evaluate('location.hash = "surah/112"'); pg.wait_for_selector('.ayahs [class^=tj-]')  # التجويد الملوّن يغيّر اللون فقط ولا يغيّر حرفًا
    if not pg.evaluate("get('surah/112/quran-uthmani').then(d => document.querySelector('.ayahs').textContent.includes(d.ayahs[2].text))"): bad.append('tajweed text')
    langs = pg.evaluate("Object.keys(LANGS).filter(l => l !== 'ar')")
    data = pg.evaluate("Promise.all(['search', 'nawawi'].map(get)).then(([s, n]) => [s.length, s.flat().length, n.length, s.flatMap((x, i) => x.map((t, j) => [i + 1, j + 1, searchable(t)])).filter(x => x[2].includes(searchable('ولا يؤوده حفظهما'))).map(x => x[0] + ':' + x[1]).join()])")
    print(data); br.close()
    if data != [114, 6236, 42, '2:255']: bad.append(f'data {data}')
    if len(langs) < 15: bad.append(f'langs {langs}')
    for l in langs:  # كل لغة: تفتح كل الصفحات، وقاموسها ومعاني أذكارها موجودة
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = start(br, 360, 740, l); visit(pg, 360, l)
        if pg.evaluate("tr('القبلة') === 'القبلة' || !meaningOf(ADHKAR[0].items[1][0])"): bad.append(f'dictionary {l}')
        br.close()
print('\n'.join(bad) or 'PASS all pages'); sys.exit(bool(bad))
