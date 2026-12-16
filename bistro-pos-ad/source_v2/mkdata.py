import json,os,glob
from PIL import Image
R='/tmp/claude-0/s/759231831672/scratchpad/real/'
tl=json.load(open(R+'timeline.json')); sh=json.load(open(R+'shots.json'))
ph={}
os.makedirs('photos_sm',exist_ok=True)
for f in sorted(glob.glob(R+'photos/p*.jpg')):
    k=os.path.basename(f)[:3]; out=f'photos_sm/{k}.jpg'
    try:
        im=Image.open(f); im.load()
    except Exception: continue
    im=im.convert('RGB'); im.thumbnail((2600,2600),Image.LANCZOS); im.save(out,quality=92)
    ph[k]=dict(src=out,w=im.width,h=im.height)
open('data.js','w').write('window.TL='+json.dumps(tl,ensure_ascii=False)+';\nwindow.SHOTS='+json.dumps(sh)+';\nwindow.PHOTOS='+json.dumps(ph)+';\n')
print('photos',list(ph))
