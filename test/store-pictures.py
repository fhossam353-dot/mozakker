"""يصنع صور صفحة المتجر من التطبيق نفسه: python3 test/store-pictures.py <مجلد التطبيق> <مجلد الصور>"""
import asyncio, base64, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

WWW, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=WWW))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/'
SHOTS = [  # الصفحة، الوقت، العنوان، لون الخلفية، خطوة إضافية
    ('home', '14:05', 'مواقيت الصلاة والأذان', '#0A3247', None),
    ('surah/1', '14:05', 'المصحف كاملًا بدون إنترنت', '#1F5C48', None),
    ('surah/18/10', '14:05', 'اضغط الآية لتقرأ تفسيرها', '#5A2F66', "document.querySelector('[data-ayah=\"18:10\"]').click();document.querySelector('.option').click()"),
    ('adhkar', '17:10', 'أذكار الصباح والمساء والنوم', '#7A3B2A', None),
    ('reciters', '14:05', 'تلاوات تحمّلها وتسمعها', '#6B5218', None),
    ('home', '21:10', 'تصميم يتغير مع وقت اليوم', '#111C44', None),
]
FONTS = '<base href="%s"><link rel="stylesheet" href="fonts.css">' % URL

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        async def capture(w, h, scale, page_hash, clock, extra):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, timezone_id='Africa/Cairo', service_workers='block')
            page = await ctx.new_page()
            await page.clock.set_fixed_time(f'2026-12-24T{clock}:00+02:00')
            await page.goto(URL + '#' + page_hash); await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(1200)
            if extra: await page.evaluate(extra); await page.wait_for_timeout(700)
            png = await page.screenshot(); await ctx.close(); return png
        async def draw(name, w, h, body, css=''):
            page = await browser.new_page(viewport={'width': w, 'height': h})
            await page.goto(URL + 'manifest.json')  # نفس المصدر حتى تعمل الخطوط
            await page.set_content(f"<html dir=rtl>{FONTS}<style>*{{margin:0;box-sizing:border-box}}body{{width:{w}px;height:{h}px;overflow:hidden;font-family:'Readex Pro','DejaVu Sans',sans-serif;color:#fff}}{css}</style><body>{body}")
            await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(600)
            await page.screenshot(path=f'{OUT}/{name}.png'); await page.close()
        for i, (page_hash, clock, title, color, extra) in enumerate(SHOTS, 1):
            shot = base64.b64encode(await capture(412, 760, 2.1, page_hash, clock, extra)).decode()
            await draw(f'phone-{i}', 1080, 1920, f'<h1>{title}</h1><div class=f><img src="data:image/png;base64,{shot}"></div>',
                       f'body{{background:{color}}}h1{{font-size:62px;font-weight:600;line-height:1.4;text-align:center;padding:84px 50px 0;height:270px}}.f{{width:892px;margin:0 auto;padding:14px;background:#0B0F16;border-radius:58px}}img{{display:block;width:864px;border-radius:46px}}')
            with open(f'{OUT}/tablet-{i}.png', 'wb') as f: f.write(await capture(800, 1280, 2, page_hash, clock, extra))
        icon = open(f'{WWW}/icon.svg', encoding='utf-8').read().replace('rx="112"', '')
        await draw('icon-512', 512, 512, icon, 'svg{display:block;width:512px;height:512px}')
        art = await browser.new_page(); await art.goto(URL); mosque = await art.evaluate('MOSQUE'); await art.close()
        await draw('feature-1024x500', 1024, 500, f'<h1>مُذكِّر</h1><p>الصلاة والقرآن والأذكار في تطبيق واحد</p>{mosque}',
                   "body{background:linear-gradient(#35265F,#A8476F 55%,#F8AE5E);text-align:center;--wall:#F2CFA8;--shade:#D29F80;--trim:#8E4B52;--dome:#0877A8;--glow:#FFE49A;--hill:#8A4766;--ground:#532F55}h1{font:700 92px/1.5 Amiri,serif;padding-top:22px}p{font-size:31px;font-weight:500}.mosque{position:absolute;bottom:0;left:0;width:100%;height:222px;overflow:visible}")
        await browser.close()
asyncio.run(main())
