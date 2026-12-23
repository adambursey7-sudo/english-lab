import io,sys,zipfile,re,os,time,urllib.request as u,concurrent.futures as c,pickle
URL='https://datashare.ed.ac.uk/bitstream/handle/10283/3443/VCTK-Corpus-0.92.zip'
def rng(a,b):
    for k in range(4):
        try:
            return u.urlopen(u.Request(URL,headers={'User-Agent':'Mozilla/5.0','Range':f'bytes={a}-{b}'}),timeout=40).read()
        except Exception as e: err=e; time.sleep(1+k)
    raise err
class H(io.RawIOBase):
    def __init__(s,n): s.n=n;s.p=0;s.c=(0,b'')
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p=o if w==0 else (s.p+o if w==1 else s.n+o); return s.p
    def read(s,k=-1):
        if k<0:k=s.n-s.p
        if k==0:return b''
        a,b=s.c
        if not(a<=s.p and s.p+k<=a+len(b)):
            e=min(s.n,s.p+max(k,200000))-1; a,b=s.p,rng(s.p,e); s.c=(a,b)
        r=b[s.p-a:s.p-a+k]; s.p+=len(r); return r
n=11747302977; t=time.time()
z=zipfile.ZipFile(H(n)); L=z.namelist(); print(len(L),round(time.time()-t),'s',flush=True)
sp='236 244 256 245 288 295 340 297 306 326 262 238 282 253 225'.split()
fs=[x for x in L if re.search(r'p(\d+)_00[1-5]_mic1\.flac$',x) and re.search(r'p(\d+)_',x)[1] in sp]
extra=[x for x in L if x.count('/')<=1 and x.endswith(('speaker-info.txt',))]
print(len(fs),extra,flush=True)
import struct,zlib
def baja(x):
    dst=os.path.join('vctk-clips',os.path.basename(x))
    if os.path.exists(dst) and os.path.getsize(dst): return True
    i=z.getinfo(x)
    for k in range(4):
        try:
            hd=rng(i.header_offset,i.header_offset+i.compress_size+400)
            assert hd[:4]==b'PK\x03\x04'
            a,b=struct.unpack('<HH',hd[26:30]); d=hd[30+a+b:30+a+b+i.compress_size]
            if i.compress_type==8:d=zlib.decompress(d,-15)
            assert zlib.crc32(d)==i.CRC
            open(dst,'wb').write(d); return True
        except Exception as e: err=e
    print('FALLO',x,err,hd[:60]); return False
with c.ThreadPoolExecutor(6) as p: print(sum(p.map(baja,fs+extra)),'bajados')
print('ok',round(time.time()-t),'s')
