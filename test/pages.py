# يفتح كل صفحات التطبيق في المتصفح قبل النشر، ويوقف النشر لو ظهر خطأ أو خرج شيء عن الشاشة
import functools, http.server, sys, threading
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=sys.argv[1]))
threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w, h, big in [(390, 844, 0), (320, 640, 1), (820, 1180, 0)]:
        pg = br.new_context(viewport={'width': w, 'height': h}, service_workers='block', timezone_id='Africa/Cairo').new_page()
        pg.on('pageerror', lambda e: bad.append(f'error {e}'))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/'); pg.wait_for_selector('.sections')
        pg.evaluate('b => change({big: !!b})', big)
        pages = pg.evaluate('Object.keys(PAGES)')
        for n in pages:
            path = {'surah': 'surah/1', 'hadith': 'hadith/1', 'bab': 'bab/0-0', 'land': 'land/US', 'city': 'city/GB/0'}.get(n, n)
            pg.evaluate('n => location.hash = n', path); pg.wait_for_timeout(400)
            if pg.evaluate('document.documentElement.scrollWidth > innerWidth'): bad.append(f'wide {n} {w}')
            if len(pg.inner_text('#view').strip()) < 5: bad.append(f'empty {n} {w}')
        print(w, len(pages), 'pages')
    data = pg.evaluate("Promise.all(['search', 'nawawi'].map(get)).then(([s, n]) => [s.length, s.flat().length, n.length, s.flatMap((x, i) => x.map((t, j) => [i + 1, j + 1, searchable(t)])).filter(x => x[2].includes(searchable('ولا يؤوده حفظهما'))).map(x => x[0] + ':' + x[1]).join()])")
    print(data)
    if data != [114, 6236, 42, '2:255']: bad.append(f'data {data}')
print('\n'.join(bad) or 'PASS all pages'); sys.exit(bool(bad))
