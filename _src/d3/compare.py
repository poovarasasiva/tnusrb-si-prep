import json,glob,re,sys,collections
key={};meta={}
for f in glob.glob('parts/paper-*.json'):
    m=re.search(r'paper-(\d+)-(\w+)-',f); p=int(m.group(1)); sec=m.group(2).upper()
    for q in json.load(open(f,encoding='utf-8')):
        i=f'P{p:02d}-{sec}-{q["n"]}'; key[i]=q['ans'].upper(); meta[i]=(q['subject'],q['topic'],(q.get('q_en') or q.get('q_ta'))[:110].replace('\n',' '))
dis=[];tot=0;lowc=0
for f in sorted(glob.glob('verdicts/paper-*.json')):
    for v in json.load(open(f,encoding='utf-8')):
        tot+=1; i=v['id']
        if v.get('conf')=='low': lowc+=1
        if i in key and v['pick'].upper()!=key[i]: dis.append((i,key[i],v['pick'].upper(),v.get('conf'),v.get('note','')))
print('verified',tot,'| disagreements',len(dis),'| low-conf',lowc)
json.dump([{'id':i,'key':k,'verifier':p,'conf':c,'note':n,'subject':meta[i][0],'topic':meta[i][1],'q':meta[i][2]} for i,k,p,c,n in dis],open('disagreements.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
for i,k,p,c,n in dis: print(i,'key',k,'verifier',p,c,'|',meta[i][1],'|',meta[i][2][:70],'|',n[:70])
