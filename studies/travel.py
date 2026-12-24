"""One-plane wave study. Pipe sample-modes.mjs into this file. No fitted spatial modes."""
import sys
import json
import numpy as np

period = 4.
tau = 2*np.pi
# Signed cycles per chain length. Positive travels from bottom to top.
grid = np.arange(-128,129)/128
n = 17
idx = (np.arange(n)+.5)/n

def atoms(s, width):
    # Cell averages of a unit-amplitude curvature wave over each interval.
    phase = grid[:,None]*s
    return np.exp(-1j*tau*phase)*np.sinc(grid[:,None]*width)

def analyse(values,s,width):
    # Complex temporal fundamental; remove the mean. Sum squared error
    # per unit length, weighting each cell by its length.
    x = values-values.mean(axis=1,keepdims=True)
    phasor = np.fft.rfft(x,axis=1)[:,1,:]*2/x.shape[1]
    d = atoms(s,width)
    norm = (abs(d)**2) @ width
    amp = (phasor*width) @ d.conj().T/norm
    total = 2*(np.mean(x*x,axis=1) @ width)
    fundamental = (abs(phasor)**2) @ width
    scores = abs(amp)**2*norm/total[:,None]
    k = scores.argmax(axis=1)
    rows = np.arange(len(x))
    prediction = amp[rows,k,None]*d[k]
    # Additive partition: best uniform wave, mismatch in magnitude,
    # phase mismatch (weighted by both amplitudes), temporal harmonics.
    mag = (abs(phasor)-abs(prediction))**2 @ width / total
    tail = 1-fundamental/total
    fit = scores[rows,k]
    phase = 1-fit-mag-tail
    return np.column_stack([grid[k],fit,mag,phase,tail,scores[:,len(grid)//2]])

# Independent forward experiment. Curvature is prescribed in arc length.
# Bend B is the integrated amplitude in degrees. The lower tangent is fixed.
def forward(B,q,N):
    w = 1/N
    s = (np.arange(N)+.5)*w
    t = np.arange(400)[:,None]/400
    turn = B*w*np.sinc(q*w)*np.cos(tau*(t-q*s))
    angle = np.cumsum(turn,axis=1)-turn/2
    z = np.mean(np.exp(1j*np.deg2rad(angle)),axis=1)
    h = np.fft.rfft(z.imag)
    return np.ptp(turn.sum(axis=1))/2, np.ptp(z.imag), np.ptp(z.real), abs(h[3]/h[1])

for B in [15,45,90]:
    for q in [.125,.25,.5,.75,1]:
        print('input',B,q,'tip angle, transverse range, axial range, transverse H3/H1',
              np.round(forward(B,q,272),5))

def controls():
    # A skewed waveform travelling at one speed and a second spatial
    # frequency oscillating at the fundamental are different hypotheses.
    s = np.arange(1024)/1024
    for a in [0,.15,.4,.5,.6,.8]:
        f = np.exp(1j*tau*s)+a*np.exp(2j*tau*s)
        grad = np.angle(np.roll(f,-1)*f.conj())
        valid = np.minimum(abs(f),abs(np.roll(f,-1)))>1e-8
        print('second spatial amplitude',a,'phase decreasing fraction',round(np.mean(grad[valid]<0),4))
controls()

cases=[]
signals=[]
for line in sys.stdin:
    row=json.loads(line)
    x=np.array(row.pop('frames'),float)
    if np.sqrt(np.mean(np.var(x,axis=0)))<.01: continue
    cases.append((row['name'],row['level'],row['delay'],row['reverse']))
    signals.append(x)
x=np.array(signals)
del signals
# Convention A reproduces the equal-index studies.
base=analyse(x,idx,np.full(n,1/n))
# B omits both boundary rotations, preserving the original coordinate scale.
inner=analyse(x[:,:,1:-1],idx[1:-1],np.full(n-2,1/n))
# C uses tangent samples at the centres of 16 equal links and the
# longer terminal span. Exclude the unknown cell below the first link.
lengths=np.r_[np.full(16,.0370881875),.101542]
centres=(np.cumsum(lengths)-lengths*.5)/sum(lengths)
width=np.diff(centres)
metric=analyse(x[:,:,1:]/width, (centres[:-1]+centres[1:])/2,width)
for name,level in [('Snake',15),('Tree',15),('Rau',90),('Body roll',45),('Body roll',90),('Roasted',36)]:
    i=cases.index((name,level,1.4,False))
    print(name,level,'cycles/length, fit, magnitude loss, phase loss, higher temporal, synchronous fit')
    for tag,a in [('index',base),('interior',inner),('length',metric)]:
        print(tag, a[i].round(5))
    # Phase progression between samples of the temporal fundamental.
    f=np.fft.rfft(x[i],axis=0)[1]
    valid=np.minimum(abs(f[:-1]),abs(f[1:]))>max(abs(f))*1e-6
    step=np.angle(f[:-1]*f[1:].conj())[valid]*period/tau
    print('nonzero phase steps, valid pairs, share of absolute phase change in two largest',
          sum(abs(step)>1e-6),len(step),np.round(sum(sorted(abs(step))[-2:])/sum(abs(step)),4))
for name in ['Snake','Tree','Rau','Body roll','Roasted']:
    mask=np.array([c[0]==name for c in cases])
    print(name,mask.sum(),'q range and fit range by convention')
    for a in [base,inner,metric]:
        print(np.round(np.percentile(a[mask,:2],[0,50,100],axis=0).T,5))

# Compare two different mechanical hypotheses, with no change to the rig.
# w(s) is relative bending amplitude, with average 1. In A, timing follows
# distance. In B, it follows cumulative mobility, so the stiffer centre
# bends less AND accumulates less phase. Both use the same coefficient.
def candidates():
    edges = np.linspace(0,1,n+1)
    for h in [0,.15,.3,.45,.6,.75]:
        coord = edges + h*np.sin(tau*edges)/tau
        size = np.diff(coord)
        yield 'uniform speed', h, atoms(idx,1/n)*size*n
        yield 'mobility clock', h, atoms((coord[1:]+coord[:-1])/2,size)*size*n

f = np.fft.rfft(x,axis=1)[:,1,:]*2/x.shape[1]
total = 2*np.var(x,axis=1).sum(axis=1)
cases_by_name=np.array([r[0] for r in cases])
level=np.array([r[1] for r in cases])
delay=np.array([r[2] for r in cases])
for label,h,d in candidates():
    scores = abs(f@d.conj().T)**2/np.sum(abs(d)**2,axis=1)/total[:,None]
    print(label,h,'fixed family, signed wavelength scan')
    for name,l in [('Snake',15),('Tree',15),('Rau',90),('Body roll',45),('Body roll',90)]:
        i=cases.index((name,l,1.4,False))
        j=scores[i].argmax()
        print(name,l,'q %.4f  %.3f%%'%(grid[j],100*scores[i,j]))
    # Learn the phase span only at 45 deg, 1.4 s, then transfer to
    # every other bend at the same delay with time origin and gain free.
    j=scores[cases.index(('Body roll',45,1.4,False))].argmax()
    sel=(cases_by_name=='Body roll')&(level!=45)&(delay==1.4)
    print('roll transfer %.3f%% worst %.3f%%'%(100*scores[sel,j].mean(),100*scores[sel,j].min()))
