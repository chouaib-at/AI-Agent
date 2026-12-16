import json,subprocess,os,sys
tl=json.load(open('timeline.json'))['sec']
C='mixkit/clips/'
# (section, rel_start, rel_end, clip, src_offset, crop_x 0..1, speed)
S=[
 ('intro',0,3.4,'6734',1,.6,1),('intro',3.4,6.3,'1086',2,.6,1),('intro',6.3,9.2,'44392',3,.25,1),('intro',9.2,None,'1648',.5,.5,1),
 ('finale',0,None,'4119',0,.55,1),
 ('problem',0,3.6,'1737',2,.55,1),('problem',3.6,7.0,'4953',1,.5,1),('problem',7.0,None,'4533',3,.72,1),
 ('restaurant',0,2.6,'29050',1,.5,1),('restaurant',2.6,5.1,'24405',2,.62,1),('restaurant',5.1,7.6,'15875',.3,.5,1),('restaurant',7.6,None,'4672',3,.5,1),
 ('beauty',0,3.2,'36905',2,.55,1),('beauty',3.2,6.2,'24701',3,.45,1),('beauty',6.2,None,'40540',4,.55,1),
 ('phones',0,3.2,'11658',1,.6,1),('phones',3.2,6.2,'42123',2,.62,1),('phones',6.2,None,'11658',12,.45,1),
 ('clothing',0,2.3,'33167',1,.5,1),('clothing',2.3,4.6,'23889',2,.4,1),('clothing',4.6,6.9,'15901',1,.6,1),('clothing',6.9,None,'21325',4,.6,1),
 ('montage',0,1,'41174',1,.5,1),('montage',1,2,'44008',2,.5,1),('montage',2,3,'21328',1,.5,1),('montage',3,4,'36905',6,.5,1),('montage',4,5,'15914',3,.6,1),('montage',5,6,'3574',2,.5,1),('montage',6,7,'48714',4,.3,1),('montage',7,None,'4672',8,.5,1),
]
order=['intro','problem','reveal','drop','restaurant','beauty','phones','clothing','montage','finale','logo','end']
def secend(s):
    if s=='finale': return tl['logo']+.3
    return tl[order[order.index(s)+1]] if s!='reveal' else tl['drop']
out=[]
for i,(s,a,b,clip,off,cx,sp) in enumerate(S):
    t0=tl[s]+a; t1=tl[s]+(b if b is not None else secend(s)-tl[s]); d=t1-t0+.5
    name=f'{i:02d}_{clip}'; dd=f'shots/{name}'; os.makedirs(dd,exist_ok=True)
    w,h=map(int,subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',C+clip+'.mp4'],capture_output=True,text=True).stdout.strip().split(','))
    cw=int(h*9/16)//2*2; x=int((w-cw)*cx) if w>cw else 0
    crop=f'crop={min(cw,w)}:{h}:{x}:0,' if w>cw else ''
    vf=f'{crop}scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,eq=contrast=1.05:saturation=1.08,fps=30'
    if not os.path.exists(dd+'/00001.jpg'):
        subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(off),'-i',C+clip+'.mp4','-t',str(d),'-vf',vf,'-q:v','3',dd+'/%05d.jpg'],check=True)
    n=len(os.listdir(dd))
    out.append(dict(name=name,sec=s,t0=round(t0,3),t1=round(t1,3),n=n))
    print(name,s,round(t0,2),round(t1,2),n,flush=True)
json.dump(out,open('shots.json','w'),indent=1)
