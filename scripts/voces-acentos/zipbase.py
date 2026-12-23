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
