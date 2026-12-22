import body, helmet, numpy as np, sys
HC = np.array([0, 176.2, .6]); K = .97   # střed helmy ve světě a měřítko
def build(vox=.13, q=1, only=None):
    b = body.build(vox, q, only)
    if not only or 'helmet' in only:
        h = helmet.build(vox * .8, q)
        for k, n in (('shell', 'helmet'), ('mask', 'mask')):
            m = h[k]; m['v'] = m['v'] * K + HC; m['pivot'] = (0, 163, -1); b[n] = m
    return b
