import sys, glob, os, numpy as np
from PIL import Image
def lum(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.float64)
    return a, 0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2]
def ssim(x,y,b=8):
    C1,C2=(0.01*255)**2,(0.03*255)**2
    h,w=(x.shape[0]//b)*b,(x.shape[1]//b)*b
    X=x[:h,:w].reshape(h//b,b,w//b,b).swapaxes(1,2).reshape(-1,b*b)
    Y=y[:h,:w].reshape(h//b,b,w//b,b).swapaxes(1,2).reshape(-1,b*b)
    mx,my=X.mean(1),Y.mean(1); vx,vy=X.var(1),Y.var(1); cxy=((X-mx[:,None])*(Y-my[:,None])).mean(1)
    s=((2*mx*my+C1)*(2*cxy+C2))/((mx**2+my**2+C1)*(vx+vy+C2))
    # smooth blocks (low variance in ref): where banding/blocking shows
    smooth=vx<4
    return s.mean(), s[smooth].mean() if smooth.any() else float('nan'), np.abs(X-Y)[smooth].max() if smooth.any() else 0
for d in sys.argv[1:]:
    for W in (1440,2880):
        ra,rl=lum(f'{d}/ref-{W}.png')
        for p in sorted(glob.glob(f'{d}/*-{W}.png')):
            if 'ref-' in p: continue
            a,l=lum(p)
            mse=((ra-a)**2).mean(); psnr=10*np.log10(255**2/mse)
            s,ss,mx=ssim(rl,l)
            print(f'{os.path.basename(d):18s} {W} {os.path.basename(p)[:-9]:14s} PSNR {psnr:5.1f}  SSIM {s:.4f}  SSIM-smooth {ss:.4f}  max err in smooth {mx:.0f}')
