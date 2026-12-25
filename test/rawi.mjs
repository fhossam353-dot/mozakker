// يجمع كل نص يقرؤه الراوي ويتأكد أن له تسجيلًا
import vm from 'node:vm'; import {readFileSync,readdirSync} from 'node:fs';
const R=new URL('../',import.meta.url).pathname; const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':el(),apply:()=>el()});
const D='٠١٢٣٤٥٦٧٨٩'; const ctx={document:el(),window:{},navigator:{},ARABIC:true,h:()=>null,art:x=>x,console,matchMedia:()=>({}),ar:n=>String(n).replace(/\d/g,d=>D[d]),tr:x=>x,store:{get:(k,d)=>d,set(){}},NAMES:{fajr:'الفجر',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'},ui:x=>x,noon:()=>new Date(),DAY:1,segment:()=>null,round:()=>null};
vm.createContext(ctx);
const grab=(f,re)=>{const s=readFileSync(R+f,'utf8'); const m=s.match(re); if(!m) throw new Error(f+re); vm.runInContext(m[0].replace(/^const /,'var '),ctx)};
grab('deeds.js',/^const TALBIYA = .*$/m); grab('deeds.js',/^const RITES = \{[\s\S]*?^\};/m);
for (const f of ['art.js','rihla.js','anbiya.js','umrah.js']) vm.runInContext(readFileSync(R+f,'utf8').replace(/^(const|let) /gm,'var '),ctx,{filename:f});
grab('study.js',/^const BM = .*$/m); grab('study.js',/^const SAHABA = \[[\s\S]*?^\];/m); grab('extra.js',/^const STORIES = \[[\s\S]*?^\];/m);
for (const re of [/^const TASHAHHUD = .*$/m,/^const SALAH_NABI = .*$/m,/^const RAKA = .*$/m,/^const LESSONS = .*$/m,/^const JANAZA_DUA = .*$/m,/^const ISTIKHARA = .*$/m,/^const SPECIAL = \{[\s\S]*?^\};/m]) grab('teach.js',re);
vm.runInContext(readFileSync(R+'teach.js','utf8').match(/^function prayerSteps[\s\S]*?^\}/m)[0],ctx); vm.runInContext(readFileSync(R+'teach.js','utf8').match(/^const WUDU = \[[\s\S]*?^\]\.map.*$/m)[0].replace('const ','var '),ctx);
const out=new Map(); const add=(where,t)=>{t=(t||'').trim(); if(t&&!out.has(t)) out.set(t,where)};
ctx.ANBIYA.forEach((x,i)=>{x[3].forEach((s,k)=>add(`nabi/${i+1}/${k+1}`,s[1])); add(`nabi/${i+1}/moral`,x[4])});
let n=0; for(const [p,l] of ctx.SEERAH) for(const x of l) add(`seerah/${++n}`,x[2]);
const steps=(w,l)=>l.forEach((s,i)=>{add(`${w}/${i+1}`,s.note); if(!s.ayah) add(`${w}/${i+1}/say`,s.say)});
steps('umrah',ctx.umrahSteps(false)); steps('umrahw',ctx.umrahSteps(true)); for(const [k,,c] of ctx.LESSONS) steps(k,ctx.prayerSteps(k,c)); steps('wudu',ctx.WUDU); for(const [k,v] of Object.entries(ctx.SPECIAL)) steps(k,v[1]);
for(const [k,v] of Object.entries(ctx.RITES)) v[1].forEach(([t,d],i)=>add(`${k}rite/${i+1}`,`${t}. ${d}`));
ctx.SAHABA.forEach((x,i)=>add(`sahaba/${i+1}`,x[2])); ctx.STORIES.forEach((x,i)=>{add(`kids/${i+1}`,x[1]); add(`kids/${i+1}/moral`,x[2])});
const L=[...out].map(([text,where])=>({where,text}));
// كل نص يقرؤه الراوي له ملف، ولا توجد ملفات زائدة. مع --list يطبع النصوص نفسها
const src=readFileSync(R+'rawi.js','utf8'), id=(0,eval)('({'+src.match(/id\(s\) \{[\s\S]*?\n  \},/)[0].slice(0,-1)+'})').id, have=JSON.parse(readFileSync(R+'data/rawi.json','utf8')), files=readdirSync(R+'rawi').map(f=>f.replace('.ogg',''));
const want=new Map(L.map(x=>[id(x.text),x])), miss=[...want].filter(([k])=>!have.includes(k)||!files.includes(k)), extra=files.filter(f=>!want.has(f));
if(process.argv.includes('--list')) for(const [k,x] of want) console.log([k,x.where,x.text].join('\t'));
for(const [,x] of miss) console.log('no recording:',x.where,x.text.slice(0,60));
if(want.size!==L.length||extra.length||have.length!==files.length) throw new Error(`names clash or extra files: ${extra}`);
console.log(`narrator check: ${want.size-miss.length} of ${want.size} texts have a recording`); // الذكر الذي لم يُنطق مضبوطًا يبقى مكتوبًا فقط
if(miss.some(([,x])=>!x.where.endsWith('/say'))) process.exit(1);
