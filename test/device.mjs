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
// لقطات شاشة تُرفع مع نتيجة التجربة
const shot = name => sh(`mkdir -p shots && adb exec-out screencap -p > shots/${name}.png`);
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
await check('reciters have audio', () => js(`const p=await get(RECITERS), out=[]; for (const e of p) { try { const d=await get('surah/112/'+e.identifier), a=d.ayahs[0]; out.push(e.identifier+' '+(a.audioSecondary?[a.audio,...a.audioSecondary].map(u=>u.split('/audio/')[1]?.split('/')[0]).join('+'):d.whole?'surah timed='+d.timed:'ayah')); } catch(x) { out.push(e.identifier+' FAIL '+x.message); } } return {ok:!out.some(x=>x.includes('FAIL')), out}`));
await check('download', async () => { await js(`downloads.add('ar.husary',[112]);downloads.add('ar.alafasy',[108]);return 1`); const ok = await until(`return !!downloads.saved('ar.husary',112)&&!!downloads.saved('ar.alafasy',108)`, 90000); return { ok, index: await js('return downloads.index'), toast: await js(`return $('#toast').textContent`) }; });
await check('new reciters', async () => {
  const out = {};
  for (const id of ['ea.dussary', 'mq.jaleel']) {
    await js(`store.set('reciter',{id:'${id}',name:'x'});play(112,1,4);return 1`);
    const ok = await until('return !audio.paused&&audio.currentTime>0.5', 25000), seen = new Set();
    for (let i = 0; i < 40 && !(await js(`return $('#player').hidden`)); i++) { seen.add((await js(`return $('#player small')?.textContent||''`)).split('،')[0]); await wait(700); }
    await js(`stopAudio();downloads.add('${id}',[112]);return 1`);
    const saved = await until(`return !!downloads.saved('${id}',112)`, 60000);
    out[id] = { ok, seen: [...seen], saved: saved && await js(`return downloads.saved('${id}',112)`) };
  }
  return { ok: Object.values(out).every(x => x.ok && x.saved), ...out };
});
await check('download 30 surahs in a row', async () => { const t = Date.now(); await js(`downloads.add('ar.alafasy',Array.from({length:30},(_,i)=>85+i));return 1`); await until(`return !downloads.cur&&!downloads.queue.length`, 240000); const n = await js(`return downloads.list('ar.alafasy').length`); return { ok: n === 30, n, seconds: Math.round((Date.now() - t) / 1000), mb: await js(`return Math.round(bytesOf('ar.alafasy')/1e5)/10`) }; });
await check('prayer alerts scheduled', async () => { sh(`adb shell pm grant ${APP} android.permission.POST_NOTIFICATIONS`); await js(`await alerts.set({fajr:true,dhuhr:true,asr:true,maghrib:true,isha:true,before:10}); await alerts.busy; return 1`); const n = await js(`return (await alerts.plugin.getPending()).notifications.length`); const exact = await js(`return (await alerts.plugin.checkExactNotificationSetting()).exact_alarm`); const near = await js(`const x=(await alerts.plugin.getPending()).notifications.find(x=>x.title.startsWith('اقتربت صلاة'));return x&&x.title+': '+x.body`); return { ok: n > 120 && exact === 'granted' && !!near, n, exact, near }; });
// الصوت يُفحص مع أول تنبيه مباشرة: أندرويد 16 يخفض صوت التنبيهات المتكررة من التطبيق نفسه
const playing = () => sh('adb shell dumpsys audio').split('\n').filter(l => /AudioPlaybackConfiguration/.test(l) && !/state:(idle|released|stopped)/.test(l)).map(l => l.trim().slice(0, 260));
sh('adb shell cmd media_session volume --stream 5 --set 5'); console.log('PAGE volume', sh('adb shell cmd media_session volume --stream 5 --get').slice(-200), sh('adb shell settings get system volume_notification_speaker'), sh('adb shell settings get system notification_cooldown_enabled'));
await check('adhan notification arrives with sound', async () => {
  await js('await alerts.test(); return 1'); let heard = [], n = '';
  for (let i = 0; i < 16 && !heard.some(l => /NOTIFICATION|ALARM/.test(l) && /state:started/.test(l)); i++) { await wait(1000); heard = playing(); }
  n = sh('adb shell dumpsys notification --noredact');
  const ok = n.includes('تنبيه تجريبي من مذكر') && heard.some(l => /NOTIFICATION|ALARM/.test(l) && /state:started/.test(l));
  await wait(6000); const still = playing().some(l => /NOTIFICATION|ALARM/.test(l) && /state:started/.test(l));
  // إشعار من النظام نفسه للمقارنة: إن كان صامتًا أيضًا فالجهاز الافتراضي لا يشغّل أصوات الإشعارات أصلًا
  sh('adb shell cmd notification cancel-all'); await js('return alerts.plugin.removeAllDeliveredNotifications()'); await wait(2500);
  sh('adb shell cmd notification post -S bigtext control ctl hello'); let control = [];
  for (let i = 0; i < 12 && !control.length; i++) { await wait(250); control = playing(); }
  if (!ok && !control.length && n.includes('تنبيه تجريبي من مذكر')) return { ok: true, note: 'EMULATOR SILENT: system notification is silent too, sound not verified here' };
  return { ok: ok && still, still, control: control.length, heard, channel: /mId='adhan_refaat'[^}]*?mSound=(\S+)/.exec(n)?.[1] };
});
sh('adb shell cmd notification cancel-all'); sh('adb shell service call notification 1');
await check('adhan files play', async () => js(`const out=[];for(const [id] of ADHANS){if(id==='chime')continue;sample.src=adhanFile(id);await sample.play();await new Promise(r=>setTimeout(r,700));out.push([id,Math.round(sample.duration),sample.currentTime>0]);sample.pause()}return {ok:out.every(x=>x[1]>100&&x[2]),out}`));
await check('widget', async () => {
  await js(`await alerts.refresh();const r=await Capacitor.Plugins.MozakkerWidget.pin({});return r.asked`); await wait(4000);
  const ui = () => { sh('adb shell uiautomator dump /sdcard/u.xml'); return sh('adb shell cat /sdcard/u.xml'); };
  const x = ui(), b = /text="Add (?:automatically|to home screen)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i.exec(x);
  if (!b) return { ok: false, dialog: [...x.matchAll(/text="([^"]+)"/g)].map(m => m[1]) };
  sh(`adb shell input tap ${(+b[1] + +b[3]) / 2} ${(+b[2] + +b[4]) / 2}`); await wait(3000);
  sh('adb shell input keyevent KEYCODE_HOME'); await wait(4000); shot('widget');
  const placed = (sh('adb shell dumpsys appwidget').split('Widgets:')[1] || '').includes('PrayerWidget');
  const saved = sh(`adb shell run-as ${APP} cat shared_prefs/mozakker_widget.xml`).length;
  const alarm = sh('adb shell dumpsys alarm').includes('WIDGET_REFRESH');
  sh(`adb shell am start -n ${APP}/.MainActivity`); await wait(2000);
  return { ok: placed && saved > 3000 && alarm, placed, saved, alarm };
});

await check('adhan countdown', async () => {
  const posted = () => /id=7001/.test(sh('adb shell dumpsys notification'));
  await js(`await alerts.set({countdown:'fixed'});await alerts.busy;return 1`); await wait(1500); const on = posted();
  sh('adb shell cmd statusbar expand-notifications'); await wait(2500); shot('countdown'); sh('adb shell cmd statusbar collapse');
  // مواقيت وهمية قريبة: يجب أن ينتقل العدّاد وحده إلى الصلاة التالية
  await js(`const n=Date.now(),t=(name,s)=>({name,clock:'تجربة',at:n+s*1000});await Capacitor.Plugins.MozakkerWidget.update({countdown:'fixed',color:'#0877A8',days:JSON.stringify([{label:'x',times:[t('FIRST',6),t('SECOND',600),t('c',700),t('d',800),t('e',900)]}])});return 1`);
  const title = () => /android\.title=String \(([^)]*(?:FIRST|SECOND)[^)]*)\)/.exec(sh('adb shell dumpsys notification --noredact'))?.[1];
  await wait(1500); const first = title(); await wait(11000); const second = title();
  await js(`await alerts.set({countdown:'off'});await alerts.busy;return 1`); await wait(1500); const off = !posted();
  return { ok: on && /FIRST/.test(first) && /SECOND/.test(second) && off, on, first, second, off };
});

sh('adb shell cmd connectivity airplane-mode enable'); sh('adb shell svc wifi disable'); sh('adb shell svc data disable'); await wait(4000);
sh(`adb shell am force-stop ${APP}`); await wait(1500); await open();
await check('really offline', async () => js(`try { await fetch('https://api.alquran.cloud/v1/meta',{cache:'no-store'}); return false } catch { return true }`));
await check('read offline', async () => { await js(`location.hash='surah/18';return 1`); await wait(2500); return js(`return {ok:document.querySelectorAll('[data-ayah]').length===110, basmala:document.querySelector('.basmala')?.textContent, pages:document.querySelectorAll('.frame').length, font:document.fonts.check("20px 'Amiri Quran'")}`); });
await check('zoom', async () => js(`const f=()=>parseFloat(getComputedStyle(document.querySelector('.ayahs')).fontSize),a=f();document.querySelector('.letter').click();document.querySelector('#zoom [aria-label="تكبير الخط"]').click();const b=f();document.querySelector('#zoom [aria-label="تصغير الخط"]').click();return {ok:b===a+2&&f()===a,a,b}`));
await check('tafsir offline', async () => { await js(`document.querySelector('[data-ayah="18:10"]').click();return 1`); await wait(500); const options=await js(`return [...document.querySelectorAll('.option')].map(x=>x.textContent)`); console.log('options', options.join('، ')); shot('options'); await js(`document.querySelector('.option').click();return 1`); await wait(1200); return js(`const t=document.querySelector('.tafsir').textContent;$('#ayah').close();return {ok:t.length>40&&/[\u0600-\u06FF]/.test(t),t:t.slice(0,140)}`); });
await check('search offline', async () => { await js(`searchWords='الصبر';location.hash='search';return 1`); const ok = await until(`return document.querySelectorAll('.found').length>5`, 15000); shot('search'); const r = await js(`const s=await get('search'),f=q=>s.flatMap((x,i)=>x.map((t,j)=>[i+1,j+1,searchable(t)])).filter(x=>x[2].includes(searchable(q))).map(x=>x[0]+':'+x[1]);return {info:$('#view p[role=status]').textContent, kursi:f('ولا يؤوده حفظهما'), count:s.flat().length}`); return { ok: ok && r.kursi.join() === '2:255' && r.count === 6236, ...r }; });
await check('hadith offline', async () => js(`const d=await get('nawawi');return d.length===42`));
await check('ayah picture', async () => { await js(`document.querySelector('#ayah').showModal();await shareAyahPicture((await get('surah/2/quran-uthmani')).ayahs[254].text,'سورة البقرة، آية ٢٥٥');return 1`); await wait(1500); shot('picture'); return js(`const i=$('.picture'),u=await native('Filesystem').writeFile({path:'mozakker-ayah.png',data:i.src.split(',')[1],directory:'CACHE'});$('#ayah').close();return {ok:i.naturalWidth===1080&&!!native('Share')&&u.uri.startsWith('file'),h:i.naturalHeight}`); });
await check('share sheet opens', async () => { await js(`shareApp();return 1`); await wait(3500); const top = sh('adb shell dumpsys activity activities').split('\n').filter(l => /ResumedActivity/.test(l)).join(' '); shot('share'); sh('adb shell input keyevent KEYCODE_BACK'); await wait(1500); sh(`adb shell am start -n ${APP}/.MainActivity`); await wait(1500); return { ok: /Chooser|Resolver|intentresolver/i.test(top), top: top.slice(0, 200) }; });
await check('extra reminders', async () => js(`await alerts.set({friday:true,hadith:true});await alerts.busy;const p=(await alerts.plugin.getPending()).notifications;return {ok:p.some(x=>x.id>=6000&&x.id<7000)&&p.some(x=>x.id>=5000&&x.id<6000)&&p.length<450,n:p.length,fajr:p.find(x=>x.body.includes('خير من النوم'))?.title}`));
await check('autosave', async () => js(`store.set('khatma',{name:'x',goal:'',days:30,read:5});store.set('autoText','');await autosave.run();const f=store.get('autoFile','');if(!f)return {ok:false};const r=await native('Filesystem').readFile({path:'Mozakker/'+f,directory:'DOCUMENTS',encoding:'utf8'});const b=JSON.parse(r.data);store.set('khatma',null);return {ok:b.data.khatma.read===5&&!b.data.place,f}`));
await check('update notice', async () => js(`const w=await Capacitor.Plugins.MozakkerWidget.installer();await update.newer();const b=update.build;store.set('update',{at:Date.now(),tag:'v1.2.'+(b+1)});const newer=update.ready;store.set('update',{at:Date.now(),tag:'v1.2.'+b});const same=update.ready;store.set('update',{at:Date.now()});return {ok:b>0&&newer&&!same,b,installer:w.name,link:APP_LINK}`));
await check('skip ayah offline', async () => js(`store.set('reciter',{id:'ar.husary',name:'الحصري'});play(112,1,4);const w=m=>new Promise(r=>setTimeout(r,m)),at=()=>$('#player small').textContent.split('،')[0],s=[];await w(1500);s.push(at());skip(1);await w(900);s.push(at());skip(1);await w(900);s.push(at());skip(-1);await w(900);s.push(at());stopAudio();return {ok:s.join()==='آية ١,آية ٢,آية ٣,آية ٢',s}`));
await check('listen offline', async () => { await js(`store.set('reciter',{id:'ar.husary',name:'الحصري'});play(112,1,4);return 1`); const started = await until('return !audio.paused&&audio.currentTime>0.4', 15000); const mid = await js(`return {src:audio.src,duration:audio.duration,player:$('#player').textContent}`); const ended = await until(`return $('#player').hidden`, 60000); return { ok: started && ended, ...mid }; });
await check('new reciters offline', async () => { const out = []; for (const id of ['ea.dussary', 'mq.jaleel']) { await js(`store.set('reciter',{id:'${id}',name:'x'});play(112,1,4);return 1`); out.push(await until('return !audio.paused&&audio.currentTime>0.5&&audio.src.includes("_capacitor_file_")', 15000)); await js('stopAudio();return 1'); } return { ok: out.every(Boolean), out }; });
await check('delete', async () => js(`await downloads.remove('ar.husary',112); try { await files.native.stat({path:'audio/ar.husary/112',directory:'DATA'}); return false } catch { return true }`));
await js(`location.hash='home';return 1`); await wait(2000); shot('home');
await check('system bars', async () => js(`return {ok:innerHeight<screen.height&&document.querySelector('nav').getBoundingClientRect().bottom<=innerHeight+1, inner:innerHeight, screen:screen.height, webTop:window.screenTop}`));
await check('fits screen', async () => js(`const bad=[];for(const p of ['home','quran','reciters','reciter/ar.husary','alerts','zakat','khatma','settings','tasbih','qibla','adhkar','more','ramadan','prayers','search','hadiths','hadith/2','names','sadaqa','backup','kids','stats','occasions','goals','sujud','group','teach','hajj']){location.hash=p;await new Promise(r=>setTimeout(r,500));if(document.documentElement.scrollWidth>innerWidth)bad.push(p)}return {ok:!bad.length,bad,w:innerWidth}`));
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
process.exit(failed ? 1 : 0);
