import re,glob,sys
def blocks(pg):
    n=0
    for f in sorted(glob.glob(f'_src/d1/{pg}-*/*.html')):
        s=open(f,encoding='utf-8').read()
        for m in re.finditer(r'<div class="mcq"[^>]*data-ans="([^"]+)"[^>]*>(.*?)(?=<div class="mcq"|<h3|<h2|\Z)',s,re.S):
            body=m.group(2)
            if not(re.search(r'<p class="q">',body) and re.search(r'<ol class="opts">',body)): continue
            n+=1; yield n,f,m.start(),m.group(0)
if __name__=='__main__':
    for i in sys.argv[1:]:
        pg,n=i.split('-');n=int(n)
        for k,f,pos,t in blocks(pg):
            if k==n: print('=====',i,f,pos);print(t[:1800])
