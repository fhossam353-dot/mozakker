// يجرب الـAPK على جهاز افتراضي: القرآن بدون إنترنت، تحميل تلاوة، تشغيلها والنت مقفول، والتنبيهات
import { execSync } from 'node:child_process';
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (e) { return 'ERR ' + (e.stderr || e.message); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const APP = 'com.mozakker.app';
let ws, id = 0, failed = 0;
const pending = new Map();
async function open() {
  sh(`adb shell am start -W -n ${APP}/.MainActivity`);
  for (let i = 0; i < 40; i++) {
    await wait(1500);
    const pid = sh(`adb shell pidof ${APP}`);
    if (!/^\d+$/.test(pid)) continue;
    sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);
    try {
      const page = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(p => p.type === 'page' && p.url.startsWith('https://localhost'));
      if (!page) continue;
      ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
      ws.onmessage = m => {
        const d = JSON.parse(m.data);
        if (d.id) { pending.get(d.id)?.(d); pending.delete(d.id); }
        else if (d.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR', d.params.exceptionDetails.exception?.description);
        else if (d.method === 'Runtime.consoleAPICalled' && /warn|error/.test(d.params.type)) console.log('PAGE', d.params.type, d.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
      };
      ws.send(JSON.stringify({ id: ++id, method: 'Runtime.enable' }));
      return;
    } catch {}
  }
  throw new Error('app did not open');
}
const js = code => new Promise((ok, no) => {
  const n = ++id;
  pending.set(n, d => d.result?.exceptionDetails ? no(new Error(d.result.exceptionDetails.exception?.description || 'js')) : ok(d.result?.result?.value));
  ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true, userGesture: true } }));
});
async function check(name, fn) {
  try { const r = await fn(); const ok = r?.ok ?? !!r; if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, JSON.stringify(r)); }
  catch (e) { failed++; console.log('FAIL', name, e.message.slice(0, 400)); }
}
async function until(code, ms) { const end = Date.now() + ms; while (Date.now() < end) { if (await js(code)) return true; await wait(700); } return false; }

sh('adb shell cmd connectivity airplane-mode disable');
await open();
console.log('webview', await js('return navigator.userAgent'));
await check('native plugins', () => js('return !!files.native && !!alerts.plugin'));
await check('bundled mushaf', () => js(`const a=await (await fetch('data/2.json')).json(), l=await get('surah'), p=await get(RECITERS); return {ok:a.ayahs.length===286&&l.length===114&&p.length>5, first:a.ayahs[0].text, page:a.ayahs[285].page, reciters:p.length}`));
await check('reciters have audio', () => js(`const p=await get(RECITERS), out=[]; for (const e of p) { try { const d=await get('surah/112/'+e.identifier), a=d.ayahs[0]; out.push(e.identifier+' '+[a.audio,...(a.audioSecondary||[])].map(u=>u.split('/audio/')[1]?.split('/')[0]).join('+')); } catch(x) { out.push(e.identifier+' FAIL '+x.message); } } return {ok:!out.some(x=>x.includes('FAIL')), out}`));
await check('download', async () => { await js(`downloads.add('ar.husary',[112]);downloads.add('ar.alafasy',[108]);return 1`); const ok = await until(`return !!downloads.saved('ar.husary',112)&&!!downloads.saved('ar.alafasy',108)`, 90000); return { ok, index: await js('return downloads.index'), toast: await js(`return $('#toast').textContent`) }; });
await check('download 30 surahs in a row', async () => { const t = Date.now(); await js(`downloads.add('ar.alafasy',Array.from({length:30},(_,i)=>85+i));return 1`); await until(`return !downloads.cur&&!downloads.queue.length`, 240000); const n = await js(`return downloads.list('ar.alafasy').length`); return { ok: n === 30, n, seconds: Math.round((Date.now() - t) / 1000), mb: await js(`return Math.round(bytesOf('ar.alafasy')/1e5)/10`) }; });
await check('prayer alerts scheduled', async () => { sh(`adb shell pm grant ${APP} android.permission.POST_NOTIFICATIONS`); await js(`await alerts.set({fajr:true,dhuhr:true,asr:true,maghrib:true,isha:true,before:10}); await alerts.busy; return 1`); const n = await js(`return (await alerts.plugin.getPending()).notifications.length`); const exact = await js(`return (await alerts.plugin.checkExactNotificationSetting()).exact_alarm`); return { ok: n > 120 && exact === 'granted', n, exact }; });
await check('notification arrives', async () => { await js('await alerts.test(); return 1'); await wait(12000); const n = sh('adb shell dumpsys notification --noredact'); return { ok: n.includes('تنبيه تجريبي من مذكر'), channel: /mId='prayer'[^}]*?mSound=(\S+)/.exec(n)?.[1] }; });

sh('adb shell cmd connectivity airplane-mode enable'); sh('adb shell svc wifi disable'); sh('adb shell svc data disable'); await wait(4000);
sh(`adb shell am force-stop ${APP}`); await wait(1500); await open();
await check('really offline', async () => js(`try { await fetch('https://api.alquran.cloud/v1/meta',{cache:'no-store'}); return false } catch { return true }`));
await check('read offline', async () => { await js(`location.hash='surah/18';return 1`); await wait(2500); return js(`return {ok:document.querySelectorAll('[data-ayah]').length===110, basmala:document.querySelector('.basmala')?.textContent, pages:document.querySelectorAll('.frame').length, font:document.fonts.check("20px 'Amiri Quran'")}`); });
await check('listen offline', async () => { await js(`store.set('reciter',{id:'ar.husary',name:'الحصري'});play(112,1,4);return 1`); const started = await until('return !audio.paused&&audio.currentTime>0.4', 15000); const mid = await js(`return {src:audio.src,duration:audio.duration,player:$('#player').textContent}`); const ended = await until(`return $('#player').hidden`, 60000); return { ok: started && ended, ...mid }; });
await check('delete', async () => js(`await downloads.remove('ar.husary',112); try { await files.native.stat({path:'audio/ar.husary/112',directory:'DATA'}); return false } catch { return true }`));
await check('fits screen', async () => js(`const bad=[];for(const p of ['home','quran','reciters','reciter/ar.husary','alerts','zakat','khatma','settings','tasbih','qibla','adhkar']){location.hash=p;await new Promise(r=>setTimeout(r,500));if(document.documentElement.scrollWidth>innerWidth)bad.push(p)}return {ok:!bad.length,bad,w:innerWidth}`));
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
process.exit(failed ? 1 : 0);
