import numpy as np, wave
SR=44100; DUR=75.0; N=int(SR*DUR); rng=np.random.default_rng(1)
L=np.zeros(N); R=np.zeros(N)
def tt(n): return np.arange(n)/SR
def add(sig,t0,gain=1.0,pan=0.0):
    i=int(t0*SR); n=min(len(sig),N-i)
    if n<=0: return
    L[i:i+n]+=sig[:n]*gain*(1-pan)*0.5*2**.5; R[i:i+n]+=sig[:n]*gain*(1+pan)*0.5*2**.5
def lp(x,a):  # one-pole lowpass, a in (0,1)
    y=np.empty_like(x); s=0.
    for i in range(len(x)): s+=a*(x[i]-s); y[i]=s
    return y
def lp_fast(x,cut):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X/= (1+(f/cut)**4)**.5; return np.fft.irfft(X,len(x))
def hp_fast(x,cut):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*= 1/(1+(cut/np.maximum(f,1))**4)**.5; return np.fft.irfft(X,len(x))
def bp_fast(x,lo,hi): return hp_fast(lp_fast(x,hi),lo)
def nf(n): return 440*2**((n-69)/12)
def saw(f,n,det=0):
    t=tt(n); out=np.zeros(n)
    for d in (-det,0,det):
        ph=(t*f*(1+d))%1; out+=2*ph-1
    return out/3
def adsr(n,a,r,s=1.0):
    e=np.ones(n)*s; ai=int(a*SR); ri=int(r*SR)
    e[:ai]=np.linspace(0,s,ai) if ai else e[:ai]
    if ri: e[-ri:]*=np.linspace(1,0,ri)
    return e
# --- chords: Am F C G (each 4s = 2 bars @120bpm)
CH=[[57,60,64],[53,57,60],[48,55,64],[55,59,62]]
ROOT=[45,41,48,43]
def pad(t0,t1,gain,cut=1800):
    t=t0
    while t<t1-1e-6:
        k=int((t)/4)%4; n=int(min(4,t1-t)*SR)+int(.8*SR)
        sig=sum(saw(nf(m),n,.004) for m in CH[k])+0.5*saw(nf(CH[k][0]+12),n,.006)
        sig=lp_fast(sig,cut)*adsr(n,.9,1.2)
        add(sig,t,gain,-.2); add(np.roll(sig,300),t,gain,.2)
        t+=4
def kick(t0,g=1.0):
    n=int(.45*SR); t=tt(n); f=45+90*np.exp(-t*28); ph=2*np.pi*np.cumsum(f)/SR
    s=np.sin(ph)*np.exp(-t*7)+0.3*np.exp(-t*90)*rng.standard_normal(n)*.3; add(s,t0,g)
def clap(t0,g=.5):
    n=int(.25*SR); s=bp_fast(rng.standard_normal(n),900,5000)*np.exp(-tt(n)*22); add(s,t0,g,.1)
def hat(t0,g=.12,open_=False):
    n=int((.18 if open_ else .05)*SR); s=hp_fast(rng.standard_normal(n),7000)*np.exp(-tt(n)*(18 if open_ else 80)); add(s,t0,g,-.3)
def bass(t0,note,dur,g=.45):
    n=int(dur*SR); t=tt(n); s=np.sin(2*np.pi*nf(note)*t)+.35*np.sign(np.sin(2*np.pi*nf(note)*t))*.5
    s=lp_fast(s,500)*adsr(n,.005,.05); add(s,t0,g)
def pluck(t0,note,g=.16,pan=0):
    n=int(.6*SR); t=tt(n); f=nf(note); s=(np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)+.25*np.sin(6*np.pi*f*t))*np.exp(-t*7); add(s,t0,g,pan)
def boom(t0,g=1.2,dur=3.0):
    n=int(dur*SR); t=tt(n); f=30+70*np.exp(-t*6); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*1.6)
    s+=lp_fast(rng.standard_normal(n),900)*np.exp(-t*4)*.6; add(s,t0,g)
def whoosh(t_end,dur=.7,g=.35):
    n=int(dur*SR); x=rng.standard_normal(n); e=np.linspace(0,1,n)**2.5
    s=bp_fast(x,600,6000)*e; add(s,t_end-dur,g,.0)
def riser(t0,t1,g=.4):
    n=int((t1-t0)*SR); t=tt(n); p=t/t[-1]; f=200*2**(p*4)
    s=np.sin(2*np.pi*np.cumsum(f)/SR)*.4+hp_fast(rng.standard_normal(n),2000)*.6; add(s*p**2,t0,g)
def tick(t0,g=.25):
    n=int(.03*SR); s=hp_fast(rng.standard_normal(n),3000)*np.exp(-tt(n)*200); add(s,t0,g,.4)
# ---- intro 0-8: sea ambience + soft pad + plucks
n=int(9*SR); sea=lp_fast(rng.standard_normal(n),700)*(0.6+0.4*np.sin(2*np.pi*tt(n)/4.5))*adsr(n,1.5,1.5); add(sea,0,.25)
pad(0,8,.10,1200)
for i,nt in enumerate([69,72,76,72,69,72,76,79,76,72,69,67]):
    pluck(2+i*.5,nt,.08,(-.3 if i%2 else .3))
# ---- problem 8-18: drone + accelerating ticks + dissonance pulse
n=int(10*SR); t=tt(n); dr=(saw(nf(33),n,.01)+saw(nf(34),n,.01)); dr=lp_fast(dr,400)*adsr(n,.3,.4); add(dr,8,.35)
tm=8.0
while tm<17.6:
    tick(tm,.3); step=.5-.3*(tm-8)/10; tm+=step
for b in range(8,18,1): kick(b,.55)
riser(15.8,18,.35)
boom(8,.9,2)
# ---- reveal 18-22
boom(18,1.1,3.5)
n=int(3.5*SR); dr2=lp_fast(saw(nf(33),n,.003),300)*adsr(n,.5,.8); add(dr2,18,.3)
for k,nt in enumerate([57,60,64,69]): pluck(19.2+k*.5,nt,.07)
riser(20.6,21.5,.25)
# silence 21.5-22 (nothing scheduled)
# ---- drop 22
boom(22,1.4,3.5)
n=int(3*SR); crash=hp_fast(rng.standard_normal(n),3000)*np.exp(-tt(n)*1.5); add(crash,22,.25)
pad(22,57,.09,2400)
bt=22.0
while bt<57-1e-6:
    beat=int(round((bt-22)*2))
    kick(bt,.9)
    if beat%2==1: clap(bt,.45)
    hat(bt+.25,.12); hat(bt,.06)
    k=int(bt/4)%4
    bass(bt,ROOT[k],.22); bass(bt+.25,ROOT[k]+(12 if beat%4==3 else 0),.2,.35)
    arp=CH[k]+[CH[k][0]+12]
    pluck(bt,arp[beat%4]+12,.06,.3); pluck(bt+.25,arp[(beat+2)%4]+12,.045,-.3)
    bt+=.5
for c in (25,33,41,49,57): whoosh(c,.6,.4); boom(c,.5,1.2)
# ---- montage 57-63: double-time hats, impacts per second
pad(57,63,.1,3500)
bt=57.0
while bt<63-1e-6:
    kick(bt,1.0); hat(bt+.125,.1); hat(bt+.25,.12); hat(bt+.375,.1)
    if int(round((bt-57)*2))%2==1: clap(bt,.5)
    k=int(bt/4)%4; bass(bt,ROOT[k],.22); bass(bt+.25,ROOT[k]+12,.2,.35)
    bt+=.5
for c in (57.15,59,61): boom(c,.6,1.0)
riser(61.5,63,.35)
# ---- finale 63-75: impact, warm breakdown, final hit
boom(63,1.2,3)
pad(63,75,.12,1500)
for i,nt in enumerate([76,72,69,72,76,79,76,72,74,71,67,71]):
    pluck(63.5+i*.5,nt,.07,(-.3 if i%2 else .3))
n=int(7*SR); sea2=lp_fast(rng.standard_normal(n),600)*(0.6+0.4*np.sin(2*np.pi*tt(n)/4.5))*adsr(n,1,2); add(sea2,63,.15)
boom(69,1.3,4); n=int(4*SR); add(hp_fast(rng.standard_normal(n),3000)*np.exp(-tt(n)*1.2),69,.2)
for k,nt in enumerate([57,64,69,72,76]): pluck(69+k*.08,nt,.1)
# ---- reverb (FFT convolution) + master
irn=int(2.2*SR); ir=rng.standard_normal(irn)*np.exp(-tt(irn)*3.0); ir=lp_fast(ir,5000); ir/=np.abs(ir).sum()**.5*8
def conv(x):
    m=len(x)+irn; F=1<<(m-1).bit_length(); return np.fft.irfft(np.fft.rfft(x,F)*np.fft.rfft(ir,F),F)[:len(x)]
L2=L+conv(L)*.35; R2=R+conv(np.roll(R,200))*.35
fade=np.ones(N); fo=int(1.2*SR); fade[-fo:]=np.linspace(1,0,fo)
st=np.stack([L2,R2],1)*fade[:,None]
st=np.tanh(st/np.max(np.abs(st))*1.6)/np.tanh(1.6)*.89
with wave.open('music.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes())
print('ok')
