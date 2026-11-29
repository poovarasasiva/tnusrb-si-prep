"""Verify every evidence quote exists verbatim in the allowed study content, and score the candidate.
usage: python3 verify_quotes.py <content_root> <cand.json> <key_paper.json> [out.json]
content_root contains d1/ and d2/ (HTML fragments). Quotes are matched after stripping tags/whitespace, case-insensitive."""
import json,re,sys,html,glob,collections,random
root,candf,keyf=sys.argv[1:4]
def norm(s): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',s))).lower().strip()
corpus=''
for f in glob.glob(root+'/d1/**/*.html',recursive=True)+glob.glob(root+'/d2/*.html'):
    corpus+=' '+norm(open(f,encoding='utf-8').read())
corpus=re.sub(r'[‐-―]','-',corpus)
key={q['id']:q for q in json.load(open(keyf,encoding='utf-8'))['questions']}
cand=json.load(open(candf,encoding='utf-8'))
res=[];stats=collections.Counter();ok=collections.Counter()
for c in cand:
    q=key[c['id']]; good=c['pick'].upper()==q['ans'].upper(); basis=c.get('basis'); ev=c.get('evidence','')
    valid=None
    if basis=='C':
        e=re.sub(r'[‐-―]','-',norm(ev)); valid=len(e)>=12 and e in corpus
        if not valid: basis='C-invalid'
    part='GK' if c['id'].startswith('GK') else 'PSY'
    stats[(part,basis)]+=1; ok[(part,basis)]+=good
    res.append({'id':c['id'],'basis':basis,'good':good,'valid':valid,'subject':q.get('subject','')})
json.dump(res,open(sys.argv[4] if len(sys.argv)>4 else '/dev/null','w'),indent=0)
tot=sum(1 for r in res if r['good']); gk=sum(1 for r in res if r['good'] and r['id'].startswith('GK')); psy=tot-gk
print(f"SCORE: GK {gk}/80, PSY {psy}/60 -> {(gk+psy)*.5}/70")
for k in sorted(stats): print(f"  {k[0]:3s} {k[1]:10s} {ok[k]}/{stats[k]}")
print('  quoted-evidence validity:',sum(1 for r in res if r['valid']),'valid /',sum(1 for r in res if r['valid'] is not None),'claimed')
