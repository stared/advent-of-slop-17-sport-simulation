"""Exploratory one-plane decomposition. Read sample-modes.mjs output on stdin."""
import json
import sys
import numpy as np

raw = [json.loads(line) for line in sys.stdin]
X = np.array([r.pop('frames') for r in raw])
X -= X.mean(axis=1, keepdims=True)
n, frames, joints = X.shape
cov = X.transpose(0, 2, 1) @ X / frames
power = np.trace(cov, axis1=1, axis2=2)
rms = np.sqrt(power / joints)
unit = cov / np.maximum(power[:, None, None], 1e-20)
active = rms >= .01  # avoid normalizing nearly constant poses
spectrum = np.fft.rfft(X, axis=1) / frames
harm = 2 * np.sum(abs(spectrum)**2, axis=2) / np.maximum(power[:, None], 1e-20)
harm[:, -1] /= 2

def pca(c):
    return np.linalg.eigh(c)[1][..., ::-1]

def score(c, q):
    return np.sum((c @ q) * q, axis=(-2, -1)) * 100

def basis():
    # Identical orthogonal projections count only once.
    x = (np.arange(joints) + .5) / joints
    z = x * 2 - 1
    ones = np.ones_like(x)
    pairs = {}
    seen = set()
    def add(name, a, b):
        q = np.linalg.qr(np.column_stack([a, b]))[0]
        key = tuple(np.round(q @ q.T, 9).flat)
        if key not in seen:
            pairs[name] = q
            seen.add(key)
    add('C/S', ones, np.cos(np.pi*x))
    add('linear', ones, z)
    add('sine', np.sin(np.pi*x), np.sin(2*np.pi*x))
    for k in range(1, 21):
        phase = np.pi * k / 8 * x
        add(f'wave {k}/16', np.sin(phase), np.cos(phase))
    for k in [0.5, 1, 2, 3, 5, 10]:
        add(f'tanh {k}', ones, np.tanh(k*z))
        add(f'power {k}', ones, np.sign(z)*abs(z)**k)
    for k in range(2, 16):
        add(f'split {k}', ones, (x < k/joints).astype(float))
    for w in [.08, .16, .24, .32, .48, .64]:
        for h in [.05, .15, .25, .35]:
            g = np.exp(-.5*((x-h)/w)**2)
            add(f'lobes {h} {w}', g, g[::-1])
    for mid in [.2, .4, .6, .8, 1, 1.2, 1.4]:
        for top in [.6, .8, 1, 1.2, 1.4]:
            w = np.repeat([1., mid, top], [5, 8, 4])
            for label, fun in [('cos', np.cos(np.pi*x)), ('line', z)]:
                add(f'region {mid} {top} {label}', w, w*fun)
    return pairs

pairs = basis()
Q = np.stack(list(pairs.values()))
# One score per cycle and candidate. Fitting and selection use whole cycles.
scores = score(unit[:, None], Q)
print(n, 'cycles,', frames, 'frames each,', len(Q), 'distinct fixed pairs,', active.sum(), 'active')
print('equivalent scalar projections (via covariances)', n*frames*len(Q)*2)
sv = np.linalg.eigvalsh(unit)[:, ::-1]*100
regions = np.repeat(np.eye(3), [5, 8, 4], axis=0)
seg = np.linalg.qr(regions)[0]
regional = spectrum[:, 1] @ regions
# Principal lag of the upper relative to the lower region at the fundamental.
lag = np.angle(regional[:, 0]*regional[:, 2].conj())*4/(2*np.pi)
names = np.array([r['name'] for r in raw])
levels = np.array([r['level'] for r in raw])
delay = np.array([r['delay'] for r in raw])
rev = np.array([r['reverse'] for r in raw])
groups = {'Snake':15, 'Tree':15, 'Rau':90, 'Body roll':45, 'Roasted':36, 'Tilt':36}
def show(i):
    print(names[i],levels[i], 'rms', round(rms[i],5))
    if not active[i]:
        return
    print('  variance % | C/S, regions, PCA spectrum, harmonics, lag',
          round(scores[i,0],3),round(score(unit[i],seg),3),sv[i,:4].round(4),
          (100*harm[i,1:5]).round(4),round(lag[i],3))
    # Compare one-, two-, three-mode reconstruction in joint angle and integrated inclination.
    inc = np.triu(np.ones((joints,joints)))
    for label,q in [('C/S',Q[0]),('PCA1',pca(unit[i])[:,:1]),('PCA2',pca(unit[i])[:,:2]),('PCA3',pca(unit[i])[:,:3])]:
        e = X[i] - (X[i] @ q) @ q.T
        j = np.argmax((e*e).mean(axis=0))
        print(' ',label,'RMS, worst joint index, max inclination error, largest residual frequency',
              round(np.sqrt(np.mean(e**2)),5),j+1,round(abs(e@inc).max(),4),
              np.argmax((abs(np.fft.rfft(e,axis=0))**2).sum(axis=1)[1:])+1)
    # Sensitivity to omitting the end joints or assigning equal weight per region.
    for keep in [slice(1,-1),slice(None)]:
        w = (np.ones(joints) if keep.start else 1/np.sqrt(regions.sum(axis=0)@regions.T))
        a = (X[i]*w)[:,keep]
        f = np.fft.rfft(a,axis=0)[1]@regions[keep]
        v = np.linalg.svd(a,compute_uv=False)**2
        print('  sensitivity', round(v[0]/v.sum()*100,2),round(np.angle(f[0]*f[2].conj())*4/(2*np.pi),3))

for name,level in groups.items():
    group = (names==name)
    if name=='Body roll':
        group_default = group & (delay==1.4)
        show(np.flatnonzero(group_default & (levels==90))[0])
    show(np.flatnonzero(group & (levels==level) & (delay==1.4) & ~rev)[0])
    mask = group & active
    print('  active, RMS range',mask.sum(),rms[group].min(),rms[group].max())
    if not mask.any(): continue
    print('  lag range', np.round([lag[mask].min(),lag[mask].max()],3))
    print('  weakest PCA2 and fundamental',round(sv[mask,:2].sum(axis=1).min(),4), round(100*harm[mask,1].min(),4))
    # Leave all instances of one level out, then do the same for delay.
    for axis,values in [('level',levels),('delay',delay)]:
        bins = np.unique(values[mask])
        if len(bins)<2: continue
        out = []
        chosen = []
        for val in bins:
            train = mask & (values!=val)
            test = mask & (values==val)
            best = scores[train].mean(axis=0).argmax()
            chosen.append(list(pairs)[best])
            q = pca(unit[train].mean(axis=0))
            out.extend(np.column_stack([scores[test,0],scores[test,best],
                       *[score(unit[test],q[:,:k]) for k in [1,2,3,4]]]))
        out = np.array(out)
        print(' ',axis,'C/S, selected fixed, trained PCA1..4. Mean and min',
              out.mean(axis=0).round(3),out.min(axis=0).round(3),sorted(set(chosen)))
# Signed timing and parameter dependence in the forward waves.
for name in ['Rau','Body roll']:
    for i in np.flatnonzero((names==name)&(delay==1.4)):
        print(name,levels[i], 'first, first two, fundamental, lag',
              np.round([sv[i,0],sv[i,:2].sum(),100*harm[i,1],lag[i]],4))

# Does one figure's two-dimensional subspace describe its opposite?
for left,right in [('Snake','Tree'),('Rau','Body roll')]:
    a = unit[(names==left)&active].mean(axis=0)
    b = unit[(names==right)&active].mean(axis=0)
    common = pca((a+b)/2)[:,:2]
    print('shared pair',left,right,score(a,common),score(b,common),
          'cross',score(a,pca(b)[:,:2]),score(b,pca(a)[:,:2]))

# Residual controls. Centre each cycle, keep the same phase origin across settings.
def pick(name,level,d=1.4):
    return np.flatnonzero((names==name)&(levels==level)&(delay==d)&~rev)[0]

def resid(i,k=2):
    q = pca(unit[i])[:,:k]
    return X[i] - (X[i]@q)@q.T

def cosine(a,b):
    return np.sum(a*b)/np.sqrt(np.sum(a*a)*np.sum(b*b))

def detail(name,level):
    i=pick(name,level)
    e=resid(i)
    if np.linalg.norm(e)<1e-8:
        print(name,level,'residual at numerical precision')
    else:
        print(name,level,'residual harmonic shares',np.round(200*(abs(np.fft.rfft(e,axis=0)/frames)**2).sum(axis=1)[1:6]/np.mean((e*e).sum(axis=1)),2))
    inc=np.cumsum(e,axis=1)
    t,j=np.unravel_index(abs(inc).argmax(),inc.shape)
    print('  peak accumulated error', t/100, j+1, inc[t,j], 'degrees')
    # With the base fixed, sum relative angle errors up to each link.
    for k in (2,3,4):
        err=np.cumsum(resid(i,k),axis=1)
        print('  modes',k,'peak angle error',abs(err).max())
    # Randomly rotate each local time series while preserving its power spectrum.
    rng=np.random.default_rng(42)
    shuffled=[]
    order=[]
    def trend(m):
        # Strict ordering across the three regions within half a cycle.
        f=np.fft.rfft(m,axis=0)[1]@regions
        phases=np.angle(f[0]*f.conj())
        return phases[1]*phases[2]>0 and abs(phases[1])<abs(phases[2])
    for _ in range(100):
        z=X[i][(np.arange(frames)[:,None]+rng.integers(frames,size=joints))%frames,np.arange(joints)]
        order.append(trend(z))
        shuffled.append(np.linalg.eigvalsh(z.T@z)[-2:].sum()/np.sum(z*z))
    print('  region order original, fraction in independent shifts',trend(X[i]),np.mean(order))
    print('  independent phases PCA2 median',np.median(shuffled)*100)

for name,level in groups.items():
    if name!='Tilt': detail(name,level)
detail('Body roll',90)
i=pick('Body roll',90)
e=resid(i)
for bend,d in [(85,1.4),(75,1.4),(90,1.3),(90,1.5)]:
    z=resid(pick('Body roll',bend,d))
    print('residual similarity',bend,d,cosine(e,z),'quarter cycle control',cosine(e,np.roll(z,100,axis=0)))
# Sensitivity to time resolution over the same complete cycle.
for name,level in [('Snake',15),('Tree',15),('Rau',90),('Body roll',90)]:
    i=pick(name,level)
    print('residual sensitivity',name,level)
    for stride in [1,2,4,8]:
        a=X[i,::stride]
        ss=np.linalg.svd(a,compute_uv=False)**2
        print(len(a),100*ss[2:].sum()/ss.sum())
for name,level in [('Snake',15),('Tree',15),('Rau',90),('Body roll',45),('Body roll',90)]:
    i=pick(name,level)
    f=regional[i]
    print('regional lags relative to lower',name,level,(np.angle(f[0]*f.conj())*4/(2*np.pi)).round(4))
    # Fit without any cycle of the target level, including the native default.
    train=(names==name)&active&(levels!=level)
    q=pca(unit[train].mean(axis=0))
    print('held out default', [round(score(unit[i],q[:,:k]),4) for k in range(1,6)])
