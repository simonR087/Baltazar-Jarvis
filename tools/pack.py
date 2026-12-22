import numpy as np, json
def pack(parts, path):
    """parts: jméno -> dict(v,f,n,ao,cur,mat,pivot,...) ; pozice u16 v bboxu, normály i8"""
    blob = b''; meta = {'parts': []}
    def add(a):
        nonlocal blob
        while len(blob) % 4: blob += b'\0'
        o = len(blob); blob += a.tobytes(); return o
    for k, m in parts.items():
        piv = np.array(m.get('pivot', (0, 0, 0)), float); v = m['v'] - piv
        lo = v.min(0); hi = v.max(0); sc = (hi - lo).max()
        P = np.zeros((len(v), 4), np.uint16); P[:, :3] = np.round((v - lo) / sc * 65535)
        N = np.zeros((len(v), 4), np.int8); N[:, :3] = np.round(m['n'] * 127); N[:, 3] = np.round(m['ao'] * 127)
        M = np.round(np.clip(m['mat'], 0, 1) * 255).astype(np.uint8)
        P[:, 3] = np.round(m['cur'] * 65535)
        big = len(v) > 65535
        I = m['f'].astype(np.uint32 if big else np.uint16)
        meta['parts'].append(dict(name=k, nv=len(v), ni=int(I.size), p=add(P), n=add(N), m=add(M), i=add(I), big=big,
            lo=[round(float(x), 4) for x in lo], sc=round(float(sc), 5), pivot=[round(float(x), 3) for x in piv], **m.get('extra', {})))
    h = json.dumps(meta, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    open(path, 'wb').write(np.array([len(h)], np.uint32).tobytes() + h + blob)
    print(path, round(len(blob) / 1e6, 2), 'MB')
