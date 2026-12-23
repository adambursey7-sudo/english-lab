import json,urllib.request as u,urllib.parse as q,subprocess,concurrent.futures as c,time
I={7984:'A',8078:'A',8257:'A',8165:'A',7956:'A',7993:'B',8196:'B',8172:'B'}
O='C:/dev/english-lab-t-acentos/public/acentos/dub/'
def f(x):
    i,s=x
    for k in range(4):
        try:
            r=json.loads(u.urlopen(u.Request('https://datasets-server.huggingface.co/rows?'+q.urlencode(dict(dataset='edinburghcstr/edacc',config='default',split='validation',offset=i,length=1)),headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read())['rows'][0]['row']
            d=u.urlopen(r['audio'][0]['src'],timeout=40).read(); break
        except Exception as e: err=e; time.sleep(2)
    else: return i,str(err)
    subprocess.run(['ffmpeg','-v','error','-y','-i','-','-af','highpass=f=70,loudnorm=I=-16:TP=-1.5,aresample=24000','-ac','1','-b:a','56k',f'{O}charla-{i}.mp3'],input=d,check=True); return i,r['speaker'],r['text'][:60]
with c.ThreadPoolExecutor(3) as p: print(*p.map(f,I.items()),sep='\n')
