import sys; sys.stdout.reconfigure(encoding='utf8')
src=open('zipbase.py',encoding='utf8').read()
import pickle
if os.path.exists('idx.pkl') if (os:=__import__('os')) else 0:
    k=src.index('n=11747302977'); exec(src[:k]); INF=pickle.load(open('idx.pkl','rb'))
else:
    import time
    for _ in range(6):
        try: exec(src); INF=z.infolist(); pickle.dump(INF,open('idx.pkl','wb')); break
        except Exception as e: print('reintento',e,flush=True); time.sleep(3)
import json,struct,zlib,subprocess,urllib.parse as q
H_={'ny-a':('297','ny','F'),'ny-b':('306','ny','F'),'bir-a':('256','bir','M'),'man-a':('236','man','F'),'man-b':('244','man','F'),'dub-a':('245','dub','M'),'dub-b':('288','dub','F'),'dub-c':('295','dub','F'),'dub-d':('340','dub','F'),'aus-a':('326','aus','M'),'aus-b':('374','aus','M'),'edi-a':('262','edi','F'),'edi-b':('285','edi','M'),'bel-a':('238','bel','F'),'bel-b':('304','bel','M'),'new-a':('282','new','F'),'new-b':('286','new','M'),'car-a':('253','car','F')}
P={'297':'31 45 48 50 57 76','306':'28 29 40 54 70 36','256':'53 68 75 83 91 96','236':'41 51 58 62 63 89','244':'26 27 66 67 70 75','245':'44 47 61 62 93 102','288':'31 33 65 81 89 93','295':'30 34 35 54 62 57','340':'26 27 34 47 94 98','326':'30 39 43 44 47 52','374':'25 37 45 48 60 66','262':'50 66 67 80 93 104','285':'84 71 104 105 36 109','238':'36 65 84 96 67 75','304':'37 46 59 62 67 35','282':'54 92 98 109 113 111','286':'66 40 39 64 57 86','253':'54 92 98 109 113 99'}
COM=[2,3,4,5,7,9,10,12,13,17,20]
T=json.load(open('frases.json',encoding='utf8')); OUT='C:/dev/english-lab-t-acentos/public/acentos/voces/'; os.makedirs(OUT,exist_ok=True)
N={i.filename.split('/')[-1]:i for i in INF if i.filename.endswith('_mic1.flac')}
def flac(s,n):
    f=f'p{s}_{n:03d}_mic1.flac'; loc='vctk-clips/'+f
    if os.path.exists(loc): return open(loc,'rb').read()
    i=N[f]
    for k in range(5):
        try:
            h=rng(i.header_offset,i.header_offset+i.compress_size+400); assert h[:4]==b'PK\x03\x04'
            a,b=struct.unpack('<HH',h[26:30]); d=h[30+a+b:30+a+b+i.compress_size]
            if i.compress_type==8:d=zlib.decompress(d,-15)
            assert zlib.crc32(d)==i.CRC; open(loc,'wb').write(d); return d
        except Exception as e: err=e
    raise err
AF='highpass=f=70,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.08,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.15,areverse,loudnorm=I=-16:TP=-1.5,aresample=24000'
def mp3(d,o,af=AF):
    if not os.path.exists(o): subprocess.run(['ffmpeg','-v','error','-y','-i','-','-af',af,'-ac','1','-b:a','48k',o],input=d,check=True)
def uno(x):
    v,n=x; s=H_[v][0]
    try: mp3(flac(s,n),f'{OUT}{v}-{n:03d}.mp3'); return None
    except Exception as e: return f'{v} {n} {e}'
J=[(v,n) for v,(s,_,_) in H_.items() for n in COM+[int(x) for x in P[s].split()]]
with c.ThreadPoolExecutor(8) as p: print(len(J),'fallos',[r for r in p.map(uno,J) if r],flush=True)
D={v:dict(sitio=t,sexo=g,propias=[[int(n),T[s][f'{int(n):03d}']] for n in P[s].split()]) for v,(s,t,g) in H_.items()}
json.dump(D,open('voces.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
