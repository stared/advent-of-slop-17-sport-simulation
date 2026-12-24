"""Fixed spatial and temporal harmonics for the relative angles from sample-modes.mjs."""
import sys
import json
import numpy as np

def cosine(n):
    x = (np.arange(n)+0.5)/n
    q = np.cos(np.pi * x[:,None] * np.arange(n)) * np.sqrt(2/n)
    q[:,0] /= np.sqrt(2)
    return q

def power(x):
    return np.sum(x*x)

def phase_steps(x):
    f = np.fft.rfft(x, axis=0)[1]
    d = np.angle(f[:-1]*f[1:].conj()) * 4/(2*np.pi)
    d[np.minimum(abs(f[:-1]),abs(f[1:])) < max(abs(f))*1e-6] = np.nan
    return d

def examine(x):
    x = x - x.mean(axis=0)
    n = x.shape[1]
    q = cosine(n)
    y = x @ q
    v = np.sum(y*y,axis=0)/power(x)
    f = np.fft.rfft(x,axis=0)
    t = np.sum(abs(f)**2,axis=1)*2/(len(x)*power(x))
    t[-1] /= 2
    # A curvature jump is a difference of neighbouring relative angles.
    jumps = np.sum(np.diff(x,axis=1)**2,axis=0)
    bounds = jumps[[4,12]].sum()/jumps.sum() if n==17 else None
    return v,t,bounds

def detail(name,x):
    v,t,b = examine(x)
    print(name,'spatial %', (100*v[:6]).round(2),'beyond k=1,3',np.round([100*v[2:].sum(),100*v[4:].sum()],3),
          'temporal >1',round(100*t[2:].sum(),4),'boundaries %',round(100*b,3))
    print('  adjacent lags ms',np.round(1000*phase_steps(x),2))
    print('  RMS degrees per joint',np.round(np.std(x,axis=0),3))
    inner = examine(x[:,1:-1])[0]
    print('  interior only k>=4 %',round(100*inner[4:].sum(),3))
    if name.startswith('Rau'):
        # Interpolate pitch with a continuous first derivative through
        # the same four frame orientations. Preserve total regional bend.
        from scipy.interpolate import CubicSpline
        nodes = [0,5,13,17]
        angles = np.column_stack([np.zeros(len(x)),np.cumsum(x,axis=1)])
        interp = CubicSpline(nodes,angles[:,nodes],axis=1,bc_type='natural')
        other = np.diff(interp(np.arange(18)),axis=1)
        w,_,bounds = examine(other)
        print('  smooth interpolation k>=4 %, boundary %, adjacent lag ms',round(100*w[4:].sum(),4),round(100*bounds,2),np.round(1000*phase_steps(other),1))
    q=cosine(x.shape[1])
    for k in [2,3,4]:
        smooth=(x@q[:,:k])@q[:,:k].T
        print('  retained',k,'peak angle error up chain',abs(np.cumsum(x-smooth,axis=1)).max().round(3),
              'upper-lower phase difference s',np.round(np.nansum(phase_steps(smooth)),4))

summary={}
for line in sys.stdin:
    row=json.loads(line)
    x=np.array(row['frames'],dtype=float)
    x-=x.mean(axis=0)
    name=row['name']
    if np.sqrt(np.mean(x*x)) < .01: continue
    v,t,b=examine(x)
    summary.setdefault(name,[]).append([100*v[2:].sum(),100*v[4:].sum(),100*t[2:].sum(),100*b])
    if not row['reverse'] and row['delay']==1.4 and row['level'] in {'Snake':[15],'Tree':[15],'Rau':[90],'Body roll':[45,90],'Roasted':[36]}[name]:
        detail(name+' '+str(row['level']),x)
for name,rows in summary.items():
    print(name,len(rows),'min, median, max',np.percentile(rows,[0,50,100],axis=0).round(3))

# Control: same continuous bend at every resolution. Integrate along length
# to obtain link pitch. Sample that pitch at four stations and compare the
# known wave to the slope obtained by linear interpolation of those samples.
for n in [17,68,272]:
    u=np.arange(n+1)/n
    knots=np.array([0,5,13,17])/17
    time=2*np.pi*np.arange(400)[:,None]/400
    for span in [.6,1.,1.4]:
        def pitch(z):
            return np.sin(time-2*np.pi*span*z/4)
        truth=np.diff(pitch(u),axis=1)
        coarse=np.diff([np.interp(u,knots,p) for p in pitch(knots)],axis=1)
        print(n,span,'s travel. k>=4 % for exact, interpolated',
              [round(100*examine(a)[0][4:].sum(),4) for a in [truth,coarse]])

# Null control with exactly zero higher spatial modes under exact sampling.
# Differencing this pitch gives a uniform mode plus the first DCT cosine.
def two_modes(z):
    return z*np.cos(time)+np.sin(np.pi*z)*np.sin(time)/np.pi
u=np.arange(18)/17
for label,y in [('exact',two_modes(u)),('four stations',[np.interp(u,knots,p) for p in two_modes(knots)])]:
    v=examine(np.diff(y,axis=1))[0]
    print('two-mode control',label,'k>=2 and k>=4 %',100*v[2:].sum(),100*v[4:].sum())
