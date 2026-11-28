import json,statistics as st,collections,glob,os,numpy as np,sys
S='/home/box/prod-ship/public/kba/songs/'
ids=open('ids-159.txt').read().split()
def q(v): return [round(x,2) for x in (st.quantiles(v,n=10)[0], st.median(v), st.quantiles(v,n=10)[-1])]
def stats(files):
    A=collections.defaultdict(list)
    for f,sid in files:
        h=json.load(open(f)); s=json.load(open(S+sid+'/song.json')); du=s['duration']
        for d in ('easy','normal','hard'):
            E=h['diff'][d]; n=len(E); A[d+' n/s'].append(n/du); A[d+' holds'].append(sum(1 for e in E if e[2])/n)
        A['silence frac'].append(sum(b-a for a,b in (h.get('silence') or []))/du)
    return A
new=stats([(f'data/v2-auto/{i}.json',i) for i in ids])
ref=stats([(f,os.path.basename(f)[:-5]) for f in glob.glob('data/hand-charts/*.json')])
v1=collections.defaultdict(list)
for i in ids:
    s=json.load(open(S+i+'/song.json')); du=s['duration']
    for d in ('easy','normal','hard'): v1[d+' n/s'].append(len(s['chart']['motif']['diff'][d])/du)
print('metric (p10 / median / p90)        v1 auto (159)    v2 auto (159)    hand v2 refs (23)')
for k in new: print(f'{k:16}', str(q(v1[k]) if k in v1 else '-').ljust(22), str(q(new[k])).ljust(22), q(ref[k]))
tot=off=0
for sid in ids:
    s=json.load(open(S+sid+'/song.json')); h=json.load(open(f'data/v2-auto/{sid}.json'))
    bt=np.array(s['beats']['t']); g=np.concatenate([bt[:-1]+(bt[1:]-bt[:-1])*k/4 for k in range(4)])
    r=np.sort(np.concatenate([g,[e[0] for e in s['chart']['ev']],[n['t'] for n in s['notes']]]))
    v=set((round(e[0],3),e[1]) for e in s['chart']['motif']['diff']['hard'])
    nw=np.array([e[0] for e in h['diff']['hard'] if (round(e[0],3),e[1]) not in v])
    if not len(nw): continue
    i=np.clip(np.searchsorted(r,nw),1,len(r)-1); d=np.minimum(abs(r[i]-nw),abs(r[i-1]-nw)); tot+=len(nw); off+=(d>0.03).sum()
print(f'new Hard notes: {tot}; within 30 ms of the beat grid (16ths), a drum hit or a sung note onset: {100*(1-off/tot):.1f}%')
