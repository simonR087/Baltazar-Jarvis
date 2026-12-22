from sdf import *
# Helma Golema: broušený „kubistický“ tvar. Střed hlavy v počátku, cm.
H = Loft([ # y, šířka, vpředu, vzadu, exponent
    [-14.2, 3.0, 8.4, 1.5, 2.4], [-12.8, 5.0, 10.4, 3.0, 2.5], [-10, 7.2, 12.0, 7, 2.6], [-6, 9.0, 12.8, 11.0, 2.6],
    [-1, 10.0, 13.2, 13.0, 2.6], [4, 10.2, 13.0, 13.8, 2.6], [8, 9.6, 11.8, 13.2, 2.5], [11.5, 7.8, 9.2, 11.0, 2.4],
    [14.2, 4.6, 5.8, 7.4, 2.2], [15.8, 0, 0, 0, 2]])
FACE = [(-2, 12.2), (2.2, 12.2), (6.2, 8.6), (8.9, 5.2), (9.1, 1.2), (7.9, -4.6), (5.9, -9.6), (3.4, -15.5), (-2, -15.5)]
EYE = [(1.7, .1), (4.6, 1.7), (8.3, 3.7), (8.5, 2.5), (5.4, .2), (2.3, -1.15)]
SEM = [(-2, 9.9), (.55, 9.9), (.95, 9.2), (.95, 5.2), (.55, 4.5), (-2, 4.5)]                      # štěrbina pro šém na čele
CHEEK = [(2.1, -2.3), (5.6, -.9), (7.7, .9), (7.4, -3.6), (5.6, -8.4), (3.4, -10.2), (2.1, -8.6)]
def nrm(*n): n = np.array(n, float); return n / np.linalg.norm(n)
CUT = [(nrm(.52, .06, .85), 10.35), (nrm(.50, .62, .60), 11.55), (nrm(.62, -.30, .72), 10.95), (nrm(.95, -.22, .20), 10.05), (nrm(.80, .58, -.10), 12.3), (nrm(.62, .25, -.74), 12.7), (nrm(.0, .93, -.36), 13.9), (nrm(.55, -.18, -.82), 12.4)]
def head0(p):
    ax = np.abs(p[:, 0]); d = H(p)
    for n, c in CUT: d = smax(d, ax * n[0] + p[:, 1] * n[1] + p[:, 2] * n[2] - c, .32)
    return d
head = Dist(head0, (-13, -17, -16), (13, 18, 15.5), cap=15)
def gem(d, c, h, sl, w=.2): return d - ss(-w, w, c) * .28 - np.clip(c * sl, 0, h)                     # plát broušený do hrany
def fields(p):
    ax = np.abs(p[:, 0]); y = p[:, 1]; z = p[:, 2]
    return ax, y, z, np.where(z > .5, poly(ax, y, FACE), -9)
def outer(p):
    ax, y, z, face = fields(p); d = head(p); fr = z > 1.5
    d = d + .28 * ss(-.05, .3, face) * ss(-.5, 2, z)
    d = gem(d, np.where(fr, poly(ax, y, CHEEK), -9), .9, .42)
    brow = poly(ax, y, [(1.5, 4.0), (1.9, 1.5), (4.9, 2.9), (8.6, 4.9), (7.6, 7.2), (4.6, 7.0), (2.0, 7.4)])
    d = gem(d, np.where(fr, brow, -9), .9, .5)
    e = poly(ax, y, EYE); d = np.where(z > 3, d + 1.0 * ss(-.03, .1, e), d)
    s = poly(ax, y, SEM); d = np.where(z > 3, plate(d, .55 - np.abs(s + .5), .55, .16), d); d = np.where(z > 3, d + .9 * ss(-.03, .1, s), d)
    for k in range(3): d = groove(d, np.where(fr & (y < -9.9 + k * .5) & (y > -13.2 + k * .9), ax - .75 - k * 1.15, 9), .22, .6)      # svislé průduchy brady
    d = groove(d, np.where(fr, y + 9.0 - np.abs(ax - 1.8) * .34, 9), .17, .45)
    # skořepina: trojitý hřeben a lícní štít
    crest = np.where((y > 3) & (face < -.2) | (z < -3) & (y > -4), 1, 0)
    d = np.where(crest > 0, d - np.clip(1.5 - ax * 1.15, 0, 1.35), d); d = groove(d, np.where((crest > 0) & (face < -.2), ax - 1.55, 9), .14, .35); d = np.where((crest > 0) & (y > 2), d - np.clip(.95 - np.abs(ax - 5.0 - .05 * z) * 1.1, 0, .7), d)
    side = poly(z, y, [(4.5, 4.4), (-2.5, 5.6), (-9.5, 2.2), (-8.4, -4.4), (-2.6, -9.2), (3.4, -11.5), (6.2, -4)])
    d = gem(d, np.where((ax > 4) & (face < -.3), side, -9), 1.0, .30)
    for k in range(3): d = groove(d, np.where((ax > 6) & (face < -.4) & (y < 1.8 - k * .4) & (y > -3.6 + k * .5), z + 1.8 + k * 1.5 - y * .22, 9), .26, .7)
    d = groove(d, np.where((face < -.4) & (z < -4) & (y < -4), y + 7 + .2 * z, 9), .16, .4)
    return d
GAP = .13
def neckcut(p): return np.maximum(ellipsoid(p, (0, -16.2, -2.6), (8.2, 9.6, 9.6)), -(p[:, 1] + 30))
def shell(p):
    ax, y, z, face = fields(p); o = outer(p); base = head(p)
    s = np.maximum(o, -(base + 1.0)); s = smax(s, np.where(z > 0, face + GAP, -9), .16)
    lem = np.maximum(np.maximum(base + 1.2, -(base + 1.95)), np.where(z > 0, poly(ax, y, FACE) - 1.1, -9))
    return np.maximum(np.minimum(s, lem), -neckcut(p))
def mask(p):
    ax, y, z, face = fields(p); o = outer(p); base = head(p)
    s = np.maximum(o, -(base + 1.7)); s = smax(s, -(face - GAP * .3), .16); s = np.maximum(s, 1.4 - z)
    return np.maximum(s, -neckcut(p))
def one(i, n): m = np.zeros((n, 4), F); m[:, i] = 1; return m
def shell_mat(v, n):
    m = one(0, len(v)); ax = np.abs(v[:, 0]); y, z = v[:, 1], v[:, 2]; b = head(v)
    m[(b > -.4) & (ax < 1.55) & ((y > 3) | (z < -3) & (y > -4))] = [0, 1, 0, 0]
    m[b < -.45] = [0, 0, 1, 0]; return m
def mask_mat(v, n):
    m = one(0, len(v)); ax = np.abs(v[:, 0]); y, z = v[:, 1], v[:, 2]; b = head(v); fr = z > 3
    s = poly(ax, y, SEM); m[fr & (np.abs(s + .5) < .62) & (b > -.35)] = [0, 1, 0, 0]
    m[fr & (y + 9.0 - np.abs(ax - 1.8) * .34 < 0) & (b > -.5)] = [0, 1, 0, 0]
    gl = ((poly(ax, y, EYE) > .02) | (s > .02)) & fr & (b < -.35) & (b > -1.5) & (n[:, 2] > .25); m[gl] = [0, 0, 0, 1]
    m[(b < -.42) & ~gl & ((b < -1.55) | (poly(ax, y, EYE) < -.3) & (s < -.3))] = [0, 0, 1, 0]
    return m
JOBS = [('shell', shell, shell_mat, 28000, (-13, -16, -17), (13, 18.5, 14.5)), ('mask', mask, mask_mat, 22000, (-10.5, -17, .5), (10.5, 13.5, 15.5))]
def _one(j):
    nm, fn, mt, tgt, lo, hi, vox, q = j
    v, f = mesh(fn, lo, hi, vox); return finish(fn, v, f, int(tgt * q), mt)
def build(vox=.1, q=1, only=None):
    return par([(*j, vox, q) for j in JOBS if not only or j[0] in only], _one)
