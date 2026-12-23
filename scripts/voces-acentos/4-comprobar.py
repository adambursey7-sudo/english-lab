import sys,glob,re,json,subprocess,difflib,os
sys.stdout.reconfigure(encoding='utf8')
import numpy as np
from faster_whisper import WhisperModel
D=json.load(open('voces.json',encoding='utf8')); T=json.load(open('frases.json',encoding='utf8'))['236']
tx={(v,n):t for v,d in D.items() for n,t in d['propias']}
k=int(sys.argv[1]); m=WhisperModel('base.en',device='cpu',compute_type='int8',cpu_threads=4)
w=lambda s:re.sub(r"[^a-z' ]",' ',s.lower().replace('-',' ').replace('colour','color')).split()
B='C:/dev/english-lab-t-acentos/public/acentos/'
fs=sorted(glob.glob(B+'voces/*.mp3'))[k::3]+(sorted(glob.glob(B+'dub/charla-*.mp3')) if k==0 else [])
for f in fs:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    s,_=m.transcribe(a,language='en',beam_size=1); s=' '.join(x.text.strip() for x in s); b=os.path.basename(f)[:-4]
    if b.startswith('charla'): print('CH',b,round(len(a)/16000,1),s,flush=True); continue
    v,n=b.rsplit('-',1); t=tx.get((v,int(n))) or T[n]
    r=difflib.SequenceMatcher(None,w(t),w(s)).ratio()
    if r<.85: print(f'{r:.2f} {b} {len(a)/16000:.1f}s | {t} | {s}',flush=True)
print('fin',k,len(fs))
