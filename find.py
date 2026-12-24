import json,os,re,subprocess,urllib.parse,urllib.request,time
def get(u,t=60): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'mozakker-build/1.0'}),timeout=t).read()
os.makedirs('out',exist_ok=True); os.makedirs('tmp',exist_ok=True)
C=[]
try:
    for x in json.loads(get('https://api.github.com/repos/Kiwifu/adhan-mp3/git/trees/HEAD?recursive=1'))['tree']:
        if re.search(r'Minshawi|Refaat|Naqshbandi|Fajr_Cairo',x['path']): C.append(('kiwifu',x['path'],'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/HEAD/'+urllib.parse.quote(x['path']),0))
except Exception as e: print('ERR tree',e)
# الشيوخ الذين انتهت مدة حماية تسجيلاتهم
who=r'رفعت|منشاوي|منشاوى|نقشبند|شعشاع|سلامة|الفشني|الفشنى|refa+t|rif.?at|minsh?a|naqsh|sha.?sha'
adh=r'[اأآ]ذان|azan|adhan|athan|adan'; faj=r'فجر|fa[jg]r|النوم'
qs=['اذان الفجر','أذان الفجر','اذان النقشبندي','اذان محمد رفعت','اذان المنشاوي','اذان الفشني','اذان نادر','اذان الاذاعة المصرية','adhan fajr','azan fajr','azan refaat','adhan minshawi','azan naqshbandi','azan egypt','الشيخ محمد رفعت','النقشبندي','المنشاوي اذان']
ids={}
for q in qs:
    for field in ('','title:'):
        try:
            u='https://archive.org/advancedsearch.php?'+urllib.parse.urlencode({'q':f'{field}({q}) AND mediatype:(audio)','fl[]':'identifier','rows':60,'output':'json'})
            for d in json.loads(get(u))['response']['docs']: ids[d['identifier']]=1
        except Exception as e: print('ERR',q,e)
print('ITEMS',len(ids))
for i in ids:
    try: m=json.loads(get('https://archive.org/metadata/'+i,40))
    except Exception: continue
    t=str(m.get('metadata',{}).get('title',''))
    for f in m.get('files',[]):
        n=f['name']
        if not re.search(r'\.(mp3|ogg|wav|flac|m4a|wma)$',n,re.I): continue
        s=' '.join(map(str,[n,f.get('title','')])); a=s+' '+t+' '+str(f.get('artist',f.get('creator','')))
        if re.search(adh,a,re.I) and re.search(who,a,re.I):
            try: L=sum(float(x)*60**k for k,x in enumerate(reversed(str(f.get('length',0)).split(':'))))
            except Exception: L=0
            if L and not 90<L<600: continue
            C.append((i,n,'https://archive.org/download/'+i+'/'+urllib.parse.quote(n),0 if re.search(faj,s,re.I) else 1 if re.search(adh,s,re.I) else 2))
seen=set(); D=[]
for c in sorted(C,key=lambda c:c[3]):
    k=re.sub(r'\W|\.\w+$','',c[1])
    if k not in seen: seen.add(k); D.append(c)
print('CANDIDATES',len(D)); [print('  C',c[0],c[1]) for c in D[:120]]
import numpy as np
def pcm(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
from faster_whisper import WhisperModel
M=WhisperModel('large-v3-turbo',device='cpu',compute_type='int8')
end=time.time()+50*60; res=[]
norm=lambda s:re.sub(r'[إأآ]','ا',re.sub(r'[\u064b-\u0652]','',s)).replace('ة','ه')
for n,c in enumerate(D):
    if time.time()>end: print('TIME',n); break
    e=os.path.splitext(c[1])[1]; p=f'tmp/{n}{e}'
    try:
        d=get(c[2],120)
        if len(d)>40e6: continue
        open(p,'wb').write(d); seg,_=M.transcribe(pcm(p),language='ar',beam_size=3,condition_on_previous_text=False)
        seg=[(round(s.start),round(s.end),s.text.strip()) for s in seg]; T=norm(' '.join(s[2] for s in seg))
        hit='النوم' in T or 'خير من' in T
        print('HIT' if hit else 'no ',n,c[0],'|',c[1],'|',seg if hit else T[:160])
        if hit:
            q=f'out/{n}{e}'; os.rename(p,q); res.append([n,c,seg])
            r=subprocess.run(['ffmpeg','-hide_banner','-i',q,'-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr
            print('    [',re.findall(r'Duration: \S+|bitrate: .*|Audio: .*|mean_volume.*|max_volume.*',r))
    except Exception as x: print('ERR',c[1],str(x)[:120])
json.dump(res,open('out/hits.json','w'),ensure_ascii=False,indent=1)
