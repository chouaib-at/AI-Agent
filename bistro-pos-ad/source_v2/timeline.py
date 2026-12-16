import json,math
dur={l.split()[0]:float(l.split()[1]) for l in open('vo/dur.txt')}
txt={k:t for k,t in json.load(open('vo/lines.json'))}
def q(x): return math.ceil(x*2-1e-6)/2   # snap to beat (120bpm)
T=1.5; vo=[]; sec={}
def say(k,gap=.25):
    global T; vo.append([k,round(T,3),round(T+dur[k],3)]); T+=dur[k]+gap
sec['intro']=0
say('v01',.45); say('v02',.5)
T=q(T); sec['problem']=T-.25; T+=.1
say('v03',.25); say('v04',.4)
T=q(T); sec['reveal']=T-.25; T+=.4
say('v05',0); T=q(T+.6); sec['drop']=T; T+=.35
say('v06',.4)
for n,(a,b) in zip(['restaurant','beauty','phones','clothing'],[('v07','v08'),('v09','v10'),('v11','v12'),('v13','v14')]):
    T=q(T); sec[n]=T-.25; T+=.15; say(a,.2); say(b,.35)
T=q(T); sec['montage']=T-.25; T+=.1; say('v15',.25); say('v16',.35)
T=q(T); sec['finale']=T-.25; T+=.4; say('v17',.35); say('v18',.25); say('v19',.35)
sec['logo']=T-.6; say('v20',0)
sec['end']=q(T+2.6)
subs=[[a,b,txt[k].replace('بيسترو بوس','BISTRO POS')] for k,a,b in vo]
json.dump({'sec':sec,'vo':vo,'subs':subs},open('timeline.json','w'),ensure_ascii=False,indent=1)
for k,v in sec.items(): print(f'{k:11s}{v:7.2f}')
