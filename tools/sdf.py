"""Malá SDF sochařská sada: primitiva, panely, drážky, řídké vzorkování, marching cubes, decimace, AO."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
import fast_simplification as fs

F = np.float32

def length(*a):
    s = 0
    for v in a: s = s + v * v
    return np.sqrt(s)

def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)

def smax(a, b, k): return -smin(-a, -b, k)

def sphere(p, c, r): return length(p[:, 0] - c[0], p[:, 1] - c[1], p[:, 2] - c[2]) - r

def ellipsoid(p, c, r):
    q = [(p[:, i] - c[i]) / r[i] for i in range(3)]
    k0 = length(*q); k1 = length(*[q[i] / r[i] for i in range(3)])
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

def capsule(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    a = np.asarray(a, F); b = np.asarray(b, F); ba = b - a
    h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    q = p - a - h[:, None] * ba
    return np.sqrt((q * q).sum(1)) - (ra + (rb - ra) * h)

def box(p, c, b, r=0, R=None):
    q = p - np.asarray(c, F)
    if R is not None: q = q @ np.asarray(R, F).T
    q = np.abs(q) - (np.asarray(b, F) - r)
    return length(*[np.maximum(q[:, i], 0) for i in range(3)]) + np.minimum(q.max(1), 0) - r

def cyl(p, c, axis, r, h, rnd=0):
    q = p - np.asarray(c, F); axis = np.asarray(axis, F); axis = axis / np.linalg.norm(axis)
    t = q @ axis; w = np.sqrt(np.maximum((q * q).sum(1) - t * t, 0))
    dx = w - r + rnd; dy = np.abs(t) - h + rnd
    return np.minimum(np.maximum(dx, dy), 0) + length(np.maximum(dx, 0), np.maximum(dy, 0)) - rnd

def torus(p, c, axis, R, r):
    q = p - np.asarray(c, F); axis = np.asarray(axis, F); axis = axis / np.linalg.norm(axis)
    t = q @ axis; w = np.sqrt(np.maximum((q * q).sum(1) - t * t, 0))
    return length(w - R, t) - r

def rot(ax, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], F)

def poly(u, v, pts, r=0):
    """vzdálenost k polygonu, kladná uvnitř"""
    pts = np.asarray(pts, F); n = len(pts)
    d = np.full(u.shape, 1e9, F); s = np.ones(u.shape, F)
    j = n - 1
    for i in range(n):
        ex, ey = pts[j] - pts[i]; wx = u - pts[i, 0]; wy = v - pts[i, 1]
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12), 0, 1)
        bx = wx - ex * t; by = wy - ey * t
        d = np.minimum(d, bx * bx + by * by)
        c1 = v >= pts[i, 1]; c2 = v < pts[j, 1]; c3 = ex * wy > ey * wx
        flip = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3)
        s = np.where(flip, -s, s); j = i
    return -s * np.sqrt(d) + r

def line(u, v, pts):
    """vzdálenost k lomené čáře"""
    d = np.full(u.shape, 1e9, F); pts = np.asarray(pts, F)
    for a, b in zip(pts[:-1], pts[1:]):
        e = b - a; wx = u - a[0]; wy = v - a[1]
        t = np.clip((wx * e[0] + wy * e[1]) / (e @ e + 1e-12), 0, 1)
        d = np.minimum(d, length(wx - e[0] * t, wy - e[1] * t))
    return d

def plate(d, c, h, w=.2): return d - h * ss(-max(w, .15), max(w, .15), c)
def groove(d, c, w=.14, depth=.35): return d + depth * (1 - ss(w * .15, w * .15 + max(.24, w), np.abs(c)))
def edge(d, c, w=.14, depth=.35): return groove(d, c, w, depth)

class Loft:
    """Průřezy podél osy: řádky (t, wx, zf, zb, n, cx, cz). Zaoblené konce díky interpolaci w^2."""
    def __init__(s, rows, axis=1):
        r = np.array([list(x) + [0] * (7 - len(x)) for x in rows], float); r = r[np.argsort(r[:, 0])]
        s.t0, s.t1 = r[0, 0], r[-1, 0]; s.axis = axis
        f = lambda c: PchipInterpolator(r[:, 0], c, extrapolate=True)
        s.w = [f(np.maximum(r[:, i], 0) ** 2) for i in (1, 2, 3)]; s.n = f(r[:, 4]); s.cx = f(r[:, 5]); s.cz = f(r[:, 6])
        s.lut = np.linspace(s.t0 - 6, s.t1 + 6, 2400)
        y = s.lut
        s.L = [g(y).astype(F) for g in s.w] + [np.clip(s.n(y), 1.6, 9).astype(F), s.cx(y).astype(F), s.cz(y).astype(F)]
    def raw(s, p):
        t = np.clip(p[:, s.axis], s.t0, s.t1); x = p[:, 0]; z = p[:, 2] if s.axis == 1 else p[:, 1]
        k = np.clip((t - s.lut[0]) / (s.lut[-1] - s.lut[0]) * (len(s.lut) - 1), 0, len(s.lut) - 1.001)
        i = k.astype(np.int32); f = (k - i).astype(F)
        wx2, zf2, zb2, n, cx, cz = [a[i] * (1 - f) + a[i + 1] * f for a in s.L]
        x = np.abs(x - cx); z = z - cz
        wz2 = np.where(z > 0, zf2, zb2)
        e = 1e-2
        # záporné w^2 za koncem = vzdálenost roste
        ax = x / np.sqrt(np.maximum(wx2, e)); az = np.abs(z) / np.sqrt(np.maximum(wz2, e))
        return (ax ** n + az ** n + 1e-9) ** (1 / n) - 1
    def __call__(s, p, e=.05):
        f0 = s.raw(p); g = 0
        for i in range(3):
            q = p.copy(); q[:, i] += e; g = g + ((s.raw(q) - f0) / e) ** 2
        d = np.clip(f0 / np.sqrt(g + 1e-6), -40, 40)
        t = p[:, s.axis]; over = np.maximum(s.t0 - t, t - s.t1)
        return np.where(over > 0, length(np.maximum(d, 0), np.maximum(over, 0)), np.maximum(d, over))

class Dist:
    """přesná vzdálenost k základnímu tvaru: u povrchu první řád, dál tabulka z KD stromu"""
    def __init__(s, fn, lo, hi, vox=.45, cap=None):
        s.cap = cap
        from scipy.spatial import cKDTree
        s.fn = fn; s.lo = np.array(lo, F); s.vox = vox
        v, f = mesh(fn, lo, hi, vox * .6, 6)
        g = grad(fn, v, .05); v = v - g / ((g * g).sum(1)[:, None] + 1e-6) * np.clip(fn(v), -.3, .3)[:, None]
        n = np.ceil((np.array(hi) - lo) / vox).astype(int) + 1
        G = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * vox for i in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(F)
        dd, _ = cKDTree(v).query(G, workers=2); sg = np.sign(fn(G)); s.g = (dd * sg).reshape(n).astype(F); s.n = n
    def grid(s, p):
        q = (p - s.lo) / s.vox; i = np.clip(np.floor(q).astype(np.int32), 0, s.n - 2); f = np.clip(q - i, 0, 1); r = 0
        out = length(*[np.maximum(np.abs(q[:, k] - (s.n[k] - 1) / 2) - (s.n[k] - 1) / 2, 0) for k in range(3)]) * s.vox
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    r = r + s.g[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
        return r + out
    def __call__(s, p):
        g = s.grid(p); a = np.abs(g); near = a < 1.3; d = g.copy()
        if s.cap is not None: near &= p[:, 1] < s.cap
        if near.any():
            k = ss(.55, 1.3, a[near]); d[near] = s.fn(p[near]) * (1 - k) + g[near] * k
        return d

from numba import njit
@njit(cache=True)
def cluster(vid, n, w, mat, nv, thr):
    m = len(vid); start = np.zeros(nv + 1, np.int64)
    for i in vid: start[i + 1] += 1
    for i in range(nv): start[i + 1] += start[i]
    pos = start.copy(); order = np.zeros(m, np.int64)
    for i in range(m): order[pos[vid[i]]] = i; pos[vid[i]] += 1
    oid = np.full(m, -1, np.int64); c = 0
    for v in range(nv):
        a, b = start[v], start[v + 1]
        for s in range(a, b):
            i = order[s]
            if oid[i] >= 0: continue
            oid[i] = c; ch = True
            while ch: # souvislé rozšiřování podle úhlu
                ch = False
                for t in range(a, b):
                    j = order[t]
                    if oid[j] >= 0 or mat[j] != mat[i]: continue
                    for u in range(a, b):
                        k = order[u]
                        if oid[k] == c and n[j, 0] * n[k, 0] + n[j, 1] * n[k, 1] + n[j, 2] * n[k, 2] > thr:
                            oid[j] = c; ch = True; break
            c += 1
    return oid, c

def par(jobs, one, n=4):
    """díly paralelně v procesech"""
    from concurrent.futures import ProcessPoolExecutor
    from multiprocessing import get_context
    with ProcessPoolExecutor(n, mp_context=get_context('fork')) as ex: return dict(zip([j[0] for j in jobs], ex.map(one, jobs)))

def mesh(fn, lo, hi, vox, B=8):
    """řídké vyhodnocení + marching cubes"""
    lo = np.array(lo, float); hi = np.array(hi, float)
    nb = np.ceil((hi - lo) / vox / B).astype(int); n = nb * B + 1
    vol = np.full(n, 1e3, F)
    cx = [lo[i] + (np.arange(nb[i]) + .5) * B * vox for i in range(3)]
    C = np.stack(np.meshgrid(*cx, indexing='ij'), -1).reshape(-1, 3).astype(F)
    dc = np.concatenate([fn(c) for c in np.array_split(C, max(1, len(C) // 200000))])
    diag = B * vox * .87 * 1.9 + .3
    act = np.abs(dc) < diag
    idx = np.stack(np.unravel_index(np.arange(len(C)), nb), -1)
    g = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing='ij'), -1).reshape(-1, 3)
    for b, d in zip(idx[~act], dc[~act]):
        vol[b[0]*B:b[0]*B+B+1, b[1]*B:b[1]*B+B+1, b[2]*B:b[2]*B+B+1] = d
    A = idx[act]
    for ch in np.array_split(np.arange(len(A)), max(1, len(A) // 500)):
        if not len(ch): continue
        pts = (A[ch][:, None, :] * B + g[None]).reshape(-1, 3)
        v = fn((lo + pts * vox).astype(F))
        vol[pts[:, 0], pts[:, 1], pts[:, 2]] = v
    vv, ff, _, _ = marching_cubes(vol, 0)
    vv = vv * vox + lo
    return vv.astype(F), ff[:, ::-1].astype(np.int64)

def grad(fn, v, e):
    g = np.zeros_like(v)
    for i in range(3):
        a = v.copy(); b = v.copy(); a[:, i] += e; b[:, i] -= e
        g[:, i] = fn(a) - fn(b)
    return g / (2 * e)

def finish(fn, v, f, target, matfn, eps=.09, ao=(.5, 1.2, 2.6, 5)):
    if len(f) > target:
        v, f = fs.simplify(v.astype(F), f.astype(np.int32), target_count=target, agg=5)
    v = v.astype(F)
    # odstranit drobné ostrůvky
    import trimesh
    tm = trimesh.Trimesh(v, f, process=True); v = tm.vertices.astype(F); f = tm.faces
    cc = trimesh.graph.connected_components(tm.face_adjacency, nodes=np.arange(len(f)))
    keep = np.concatenate([c for c in cc if len(c) > 40]) if len(cc) > 1 else np.arange(len(f))
    f = f[keep]; u, inv = np.unique(f, return_inverse=True); v = v[u]; f = inv.reshape(-1, 3)
    for _ in range(1):
        g = grad(fn, v, eps * .5); m = (g * g).sum(1) + 1e-6
        v = v - g * np.clip(fn(v) / m, -.03, .03)[:, None]
    g0 = grad(fn, v, eps)
    fnm = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (fnm * g0[f[:, 0]]).sum(1).mean() < 0: f = f[:, ::-1]; fnm = -fnm
    ar = np.linalg.norm(fnm, axis=1); ok = ar > 1e-7; f = f[ok]; fnm = fnm[ok] / ar[ok][:, None]; ar = ar[ok]
    # rohy trojúhelníků: vzorek kousek dovnitř plochy
    cen = v[f].mean(1); V = v[f].reshape(-1, 3); C = np.repeat(cen, 3, 0); D = C - V
    q = V + D * np.minimum(.4, .28 / (np.linalg.norm(D, axis=1) + 1e-6))[:, None]; q = q.astype(F)
    n = grad(fn, q, eps * .6); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    FN = np.repeat(fnm, 3, 0); bad = (n * FN).sum(1) < .8; n[bad] = FN[bad]
    occ = np.zeros(len(q), F); w = 1; tot = 0; fq = fn(q)
    for h in ao:
        occ += w * np.clip((h - (fn(q + n * h) - fq)) / h, 0, 1); tot += w; w *= .75
    a = np.clip(1 - 1.05 * occ / tot, 0, 1)
    cur = np.clip(.5 + (.35 - (fq - fn(q - n * .35))) * 3.2 + (.35 - (fn(q + n * .35) - fq)) * -1.2, 0, 1)
    M = np.repeat(matfn(cen.astype(F), fnm.astype(F)), 3, 0)
    vid = f.reshape(-1); oid, idx = cluster(vid, n.astype(np.float64), np.repeat(ar, 3).astype(np.float64), M.argmax(1).astype(np.int64), len(v), .9)
    k = oid.max() + 1; W = np.repeat(ar, 3) + 1e-6
    acc = lambda x: np.bincount(oid, x * W, k) / np.bincount(oid, W, k)
    n2 = np.stack([acc(n[:, i]) for i in range(3)], 1); n2 /= np.linalg.norm(n2, axis=1, keepdims=True) + 1e-9
    vv = np.zeros((k, 3), F); vv[oid] = V; mm = np.zeros((k, 4), F); mm[oid] = M
    print(f'   {k} vrcholů, {len(f)} trojúhelníků')
    return dict(v=vv, f=oid.reshape(-1, 3), n=n2, ao=acc(a), cur=acc(cur), mat=mm)
