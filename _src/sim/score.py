import json,sys,collections
def load_key_real(path):
    d=json.load(open(path,encoding='utf-8')); k={}
    for s in d['sections']:
        for q in s['questions']:
            acc=[x.upper() for x in (q.get('acc') or [q['ans']])]
            k[f"{s['key']}-{q['n']}"]=(acc,q['subject'])
    return k
def score(key,cand,mark):
    tot=collections.Counter(); ok=collections.Counter(); basis=collections.Counter(); basisok=collections.Counter(); sub=collections.defaultdict(lambda:[0,0])
    for c in cand:
        acc,sj=key[c['id']]; good=c['pick'].upper() in acc
        part='GK' if c['id'].startswith('GK') else ('PSY' if c['id'].startswith('PSY') else 'TET')
        tot[part]+=1; ok[part]+=good; b=c.get('basis','?'); basis[b]+=1; basisok[b]+=good; sub[sj][0]+=good; sub[sj][1]+=1
    return tot,ok,basis,basisok,sub
if __name__=='__main__':
    key=load_key_real('d3/real/real-2025-main.json'); cand=json.load(open('sim/cand-real2025main.json',encoding='utf-8'))
    tot,ok,basis,basisok,sub=score(key,cand,.5)
    gk,psy=ok['GK']*.5,ok['PSY']*.5
    print(f"GK {ok['GK']}/{tot['GK']} = {gk}/40 | PSY {ok['PSY']}/{tot['PSY']} = {psy}/30 | MAIN {gk+psy}/70 (min to qualify 25)")
    for b in sorted(basis): print(f"  basis {b}: {basisok[b]}/{basis[b]} correct ({round(basisok[b]/basis[b]*100)}%)")
    for s,(a,n) in sorted(sub.items(),key=lambda x:x[1][0]/x[1][1]): print(f"  {s:22s} {a}/{n}")
