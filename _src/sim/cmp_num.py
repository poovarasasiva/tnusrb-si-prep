import json,sys
key=json.load(open('p19-21-key.json'));B={x['id']:x for x in json.load(open('p19-21-blind.json'))}
def letter(x):
    p=x['pick'];o=B[x['id']]['o']
    if isinstance(p,int): return 'ABCD'[p]
    if isinstance(p,str) and p in list('ABCD'): return p
    if isinstance(p,str) and p in o: return 'ABCD'[o.index(p)]
    return '?'
a=json.load(open(sys.argv[1]));print(len(a),'answers')
bad=0
for x in a:
    l=letter(x)
    if l!=key[x['id']] or x['flag']!='ok':
        bad+=1;print(x['id'],'key',key[x['id']],'pick',l,x['flag'],B[x['id']]['q'][:110],[o[:22] for o in B[x['id']]['o']],x.get('note','')[:140])
print('mismatch/flag',bad)
