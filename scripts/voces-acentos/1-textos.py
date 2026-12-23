import sys; sys.stdout.reconfigure(encoding='utf8')
exec(open('zipbase.py',encoding='utf8').read())
import struct,zlib,json
SP='297 306 256 236 244 245 288 295 340 326 374 262 285 238 304 282 286 253'.split()
def sp(s):
    I=[z.getinfo(x) for x in L if x.endswith('.txt') and re.search(rf'/p{s}_\d+\.txt$',x)]
    a=min(i.header_offset for i in I); b=max(i.header_offset+i.compress_size for i in I)+300
    out={}
    if b-a>4_000_000: return s,out,(b-a)
    for k in range(4):
        d=rng(a,b)
        if len(d)>=b-a-400 and d[:4]==b'PK\x03\x04': break
    for i in I:
        o=i.header_offset-a; n,e=struct.unpack('<HH',d[o+26:o+30]); r=d[o+30+n+e:o+30+n+e+i.compress_size]
        if i.compress_type==8: r=zlib.decompress(r,-15)
        out[re.search(r'_(\d+)\.txt',i.filename)[1]]=r.decode('utf8','ignore').strip()
    return s,out,b-a
with c.ThreadPoolExecutor(6) as p: R=list(p.map(sp,SP))
json.dump({s:o for s,o,_ in R},open('frases.json','w',encoding='utf8'))
print([(s,len(o),t) for s,o,t in R])
M=set('kill killed dead death murder died drug drugs sex rape bomb war attack police court jail blood gun victim abuse suicide cancer crime terror israel iraq prison guilty racist tories labour party minister government mps snp election vote'.split())
for s,o,_ in R:
    q=[]
    for n,t in sorted(o.items()):
        w=re.findall(r"[A-Za-z']+",t)
        if int(n)>24 and 7<=len(w)<=11 and not re.search(r'\d|"',t) and not any(x[0].isupper() and x not in("I","I'm","I've","I'll","I'd") for x in w[1:]) and not M&{x.lower() for x in w}: q.append(f'{n} {t}')
    print('##',s,len(q)); print(' | '.join(q[:22]))
