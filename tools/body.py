from sdf import *
# Tělo zbroje, cm, ve stoje. Pravá strana (+x), zrcadlí se v prohlížeči.
PIV = dict(chest=(0, 112, 0), abdomen=(0, 104, 0), pelvis=(0, 97, 0), neck=(0, 162, -1), pauldron=(23.4, 153, -1.5), upperarm=(23.4, 153, -1.5),
           forearm=(25.8, 125, -2), hand=(27.4, 98.2, -1), fingers=(27.3, 88.1, -1), thumb=(27, 94.5, 2.9), thigh=(9.6, 95, 0), shin=(11, 53, .5), boot=(11.6, 12, -2), reactor=(0, 143.5, 15))
A = lambda p: (np.abs(p[:, 0]), p[:, 1], p[:, 2])
def one(i, n): m = np.zeros((n, 4), F); m[:, i] = 1; return m
RED, GOLD, DARK, GLOW = [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]

def gem(d, c, h, sl, w=.3): return d - ss(-w, w, c) * .4 - np.clip(c * sl, 0, h)          # plát broušený do jehlance (pražský kubismus)
SEM = [(-2, 152.2), (1.3, 152.2), (2.5, 149.4), (2.5, 138.4), (1.3, 135.4), (-2, 135.4)]        # šém: svislá zářící štola v hrudi
# ---------- hrudník ----------
CH = Loft([[115, 14.6, 10.8, 10, 2.7], [120, 15.8, 11.8, 10.8, 2.7], [127, 17.6, 13, 12, 2.7], [134, 19.6, 14.2, 13.2, 2.8], [141, 21.4, 14.9, 14.2, 2.9], [147, 22.4, 14.6, 14.6, 2.9],
           [152, 21.8, 13.2, 14.2, 2.8], [156, 18.6, 11.2, 12.8, 2.6], [159.5, 13.4, 9.2, 10.8, 2.4], [163, 8.6, 7.6, 8.6, 2.2], [166, 7.4, 6.8, 7.4, 2.1]])
PEC = [(3.9, 152.4), (9, 156.2), (16.2, 154.2), (21, 147.2), (20.4, 139.6), (12.4, 133.4), (4.3, 137.4)]
MID = [(-2, 155), (3.0, 155), (5.2, 150.8), (5.2, 137.2), (3.2, 131.2), (-2, 129.4)]
RIB = [(5.0, 134.6), (12, 131.6), (20.6, 137), (21, 129), (18, 118), (12.4, 116.2), (6.2, 121)]
RIB2 = [(-2, 127.6), (3.0, 129.4), (4.4, 121), (3.2, 116), (-2, 116)]
BLADE = [(2.6, 155), (10, 157), (18, 151), (18.6, 141), (10, 131), (2.6, 136)]
LBACK = [(2.8, 133), (9.4, 129.6), (20, 137.6), (22, 130), (18, 117), (3.2, 114.5)]
def chest0(p):
    ax, y, z = A(p); d = CH(p)
    d = smin(d, ellipsoid(np.stack([ax, y, z], 1), (10.6, 144.6, 7.9), (10.2, 8.6, 8.1)), 3)      # prsní objem
    n = np.array([0, -.5, .86]); d = smax(d, y * n[1] + z * n[2] + 57.4, 2.2)                       # zkosení pod prsy
    return d
chestB = Dist(chest0, (-25, 112, -19), (25, 169, 20), .6)
def chest(p):
    ax, y, z = A(p); q = np.stack([ax, y, z], 1); d = chestB(p); fr = z > 0
    d = gem(d, np.where(fr, poly(ax, y, PEC), -9), 2.6, .46); d = gem(d, np.where(fr, poly(ax, y, RIB), -9), 1.7, .36); d = gem(d, np.where(fr, poly(ax, y, RIB2), -9), 1.2, .4)
    sm = poly(ax, y, SEM); d = np.where(z > 4, plate(d, .9 - np.abs(sm + 1.05), 1.25, .3), d); d = np.where(z > 4, d + 2.2 * ss(-.15, .15, sm), d)
    d = groove(d, np.where(fr, line(ax, y, [(4.6, 133.4), (12.2, 130.6), (21, 136.2)]), 9), .22, .5)
    d = groove(d, np.where(fr & (ax > 6), y - 124.4 - ax * .12, 9), .26, .7)
    d = gem(d, np.where(fr, -9, poly(ax, y, BLADE)), 2.0, .36); d = gem(d, np.where(fr, -9, poly(ax, y, LBACK)), 1.4, .34)
    d = groove(d, np.where(fr | (ax > 1.9), 9, np.abs((y + 1) % 4.4 - 2.2)), .3, .7)
    v = poly(ax, y, [(8.6, 147.6), (11.4, 146), (10.4, 139), (8.2, 137)]); d = np.where(fr, d, d + 2.2 * ss(-.2, .2, v))
    d = groove(d, np.where((y > 152), y - 158.6 - .16 * z, 9), .22, .5); d = groove(d, np.where(y < 152, np.abs(z + .4), 9), .24, .7)
    d = smax(d, -sphere(q, (25.4, 152.4, -1.5), 10.0), .5); d = smax(d, -ellipsoid(p, (0, 168, -1.2), (7.4, 7.5, 7.6)), .5)
    return smax(d, 115.6 - y, .4)
def chest_m(v, n):
    m = one(0, len(v)); ax, y, z = A(v); fr = z > 0; b = chestB(v); sm = poly(ax, y, SEM)
    m[(b < -.2)] = DARK; m[(z > 4) & (np.abs(sm + 1.05) < 1.02) & (b > -.1)] = GOLD; m[(z > 4) & (sm > -.12) & (b < .9)] = DARK
    m[fr & (poly(ax, y, RIB2) > -.05)] = GOLD
    m[~fr & (poly(ax, y, [(8.6, 147.6), (11.4, 146), (10.4, 139), (8.2, 137)]) > .12)] = GLOW
    m[length(ax - 25.4, y - 152.4, z + 1.5) < 10.4] = DARK; m[(length(ax / 7.4, (y - 168) / 7.5, (z + 1.2) / 7.6) < 1.06)] = DARK; m[y < 115.9] = DARK
    return m

# ---------- šém v hrudi ----------
ROW = (149.6, 146.9, 144.2, 141.5, 138.8)
def reactor(p): # zářící svitek přepásaný příčkami
    ax, y, z = A(p); c = poly(ax, y, SEM) - .3
    d = smax(-c, np.abs(z - 14.6) - .8, .2); d = d - np.clip(c * .35, 0, .5) * (z > 14.6)
    for i, r in enumerate(ROW): d = np.minimum(d, box(np.stack([ax, y, z], 1), (0, r - 1.3, 15.3), (2.1, .22, .5), .1))
    return d
def reactor_m(v, n):
    m = one(3, len(v)); y = v[:, 1]
    for r in ROW: m[(np.abs(y - r + 1.3) < .3) & (v[:, 2] > 15.1)] = DARK
    m[v[:, 2] < 14.2] = DARK; return m

# ---------- břicho ----------
AB = Loft([[98, 13.8, 9.8, 9.6, 2.7], [104, 13.4, 9.8, 9.4, 2.7], [110, 13.7, 10.2, 9.7, 2.7], [118, 14.8, 11, 10.2, 2.7]])
def abdomen(p):
    ax, y, z = A(p); d = AB(p) + .55; fr = z > 0
    for i, (y0, y1) in enumerate(((99, 103.6), (104.3, 109), (109.7, 114.6))):
        w0, w1 = 5.6 + i * .4, 6.2 + i * .5
        d = plate(d, np.where(fr, poly(ax, y, [(-2, y0 - 1.6), (w0, y0 + .6), (w1, y1 + .4), (-2, y1 - 1.8)]), -9), 1.05, .3); d = gem(d, np.where(fr, poly(ax, y, [(-2, y0 - 1.6), (w0, y0 + .6), (w1, y1 + .4), (-2, y1 - 1.8)]), -9), .8, .4)
        d = plate(d, np.where(ax > 5, poly(z, y, [(-8, y0 - 1), (5.4, y0 + .4), (6.2, y1 + .2), (-7.4, y1 - 1.4)]), -9), .95, .3)
        d = plate(d, np.where(fr, -9, poly(ax, y, [(-2, y0), (6, y0), (6.4, y1), (-2, y1)])), .9, .3)
    d = groove(d, np.where(fr, ax, 9), .2, .5)
    return np.maximum(np.maximum(d, 97.6 - y), y - 117.6)
def abdomen_m(v, n):
    m = one(0, len(v)); ax, y, z = A(v); b = AB(v)
    m[b < -.22] = DARK; m[(ax > 6.4) & (np.abs((y + .1) % 5.35 - 1.2) < .3)] = DARK; return m

# ---------- pánev ----------
PV = Loft([[82, 3.6, 5.4, 5, 2.4], [86, 6.4, 7.8, 8, 2.5], [91, 11.6, 9.4, 10.2, 2.6], [96, 14.2, 10, 10.6, 2.7], [101, 14, 10, 9.8, 2.7], [103.4, 13.2, 9.6, 9.2, 2.6]])
def pelvis(p):
    ax, y, z = A(p); q = np.stack([ax, y, z], 1); d = PV(p); fr = z > 0
    d = gem(d, np.where(fr, poly(ax, y, [(-2, 102.4), (4.6, 102.4), (7.0, 98), (3.4, 86), (1.2, 80), (-2, 80)]), -9), 1.6, .42)
    d = gem(d, np.where(ax > 6, poly(z, y, [(-7, 94), (-6, 102), (5, 102.6), (6.6, 96), (1, 91)]), -9), 1.6, .42)
    d = plate(d, np.where(fr, -9, poly(ax, y, [(-2, 102), (6, 102), (9, 95), (6, 87), (-2, 85)])), .9, .3)
    d = groove(d, np.where(fr, line(ax, y, [(0, 97.6), (2.8, 97.6), (3.8, 100)]), 9), .2, .4)
    d = smax(d, -sphere(q, (11.4, 87.6, .4), 9.6), .6)
    return smax(d, y - 103, .3)
def pelvis_m(v, n):
    m = one(0, len(v)); ax, y, z = A(v); b = PV(v)
    m[(z > 0) & (poly(ax, y, [(-2, 102.4), (4.6, 102.4), (7.0, 98), (3.4, 86), (1.2, 80), (-2, 80)]) > -.05)] = GOLD
    m[(b < -.25)] = DARK; m[(b < .25) & (ax > 5.5)] = DARK; m[length(ax - 11.4, y - 87.6, z - .4) < 10] = DARK; return m

# ---------- krk ----------
def neck(p):
    y = p[:, 1]; r = length(p[:, 0] / 1.0, (p[:, 2] + 1.6) / 1.05)
    return np.maximum(np.maximum(r - (6.2 + .38 * np.sin(y * 4.2)), 158 - y), y - 171.5)
neck_m = lambda v, n: one(2, len(v))

# ---------- rameno ----------
PC = (24.2, 152.6, -1.6)
def paul0(p):
    x, y, z = p[:, 0] - PC[0], p[:, 1] - PC[1], p[:, 2] - PC[2]; az = np.abs(z)
    o = ellipsoid(p, PC, (13.6, 13.4, 13.8))
    for a, b, c, r in ((.50, .70, .50, 10.6), (.86, .16, .49, 10.7), (.12, .80, .59, 10.8), (.70, -.45, .55, 10.8)): k = (a * a + b * b + c * c) ** .5; o = smax(o, (x * a + y * b + az * c) / k - r, .3)
    return o
def paul(p):
    x, y, z = p[:, 0] - PC[0], p[:, 1] - PC[1], p[:, 2] - PC[2]; o = base = paul0(p); t = y + x * .42; az = np.abs(z)
    o = gem(o, np.minimum(np.minimum(t - 3.4, 12.4 - t), 8.2 - az - (t - 3.4) * .25), 1.8, .34)       # horní jehlan
    o = gem(o, np.minimum(np.minimum(t + 5.4, 2.6 - t), 7.4 - az + t * .2), 1.3, .4)                   # spodní lamela
    o = groove(o, t - 3.0, .3, .8)
    s = np.maximum(o, -(base + 1.1)); s = smax(s, -(t + 5.9) + az * .28, .2)
    return smax(s, -(x + 5.8) - .26 * y - az * .12, .2)
def paul_m(v, n):
    m = one(0, len(v)); x, y, z = [v[:, i] - PC[i] for i in range(3)]; t = y + x * .42; b = paul0(v)
    m[(np.abs(t - 3.0) < .36)] = DARK; m[(t < 2.7) & (b > .12) & (np.abs(z) < 7.6 + t * .2)] = GOLD; m[b < -.35] = DARK; return m

# ---------- paže ----------
UA = Loft([[124, 4.6, 4.8, 4.8, 2.4, 23.8, -2], [129, 5.5, 5.7, 5.7, 2.5, 23.4, -1.9], [137, 6.4, 6.5, 6.6, 2.5, 22.8, -1.8], [145, 6.6, 6.6, 6.8, 2.4, 22.2, -1.6], [151, 5.6, 5.6, 5.8, 2.2, 21.6, -1.5]])
def ang(p, cx, cz, R): return np.arctan2(p[:, 0] - cx, p[:, 2] - cz) * R
def upperarm(p):
    p = p - np.array([1.8, 0, 0], F)
    y = p[:, 1]; d = UA(p); u = ang(p, 23, -1.8, 6.3)
    d = plate(d, np.minimum(np.minimum(y - 129.6, 143.6 - y), np.abs(np.abs(u) - 9.9) - .4), .65, .28)
    d = groove(d, np.where((y > 130) & (y < 143), u, 9), .2, .4); d = groove(d, y - 134.6 - np.abs(u) * .12, .2, .45)
    d = np.minimum(d, sphere(p, (24, 125, -2), 5.0)); return smax(d, y - 151, .3)
def upperarm_m(v, n):
    v = v - np.array([1.8, 0, 0], F)
    m = one(2, len(v)); y = v[:, 1]; b = UA(v); m[(y < 129.5) | (y > 143.8) | (b < -.3)] = DARK; m[(y > 144) & (y < 148.6)] = DARK; return m
FA = Loft([[96.5, 4.9, 5.0, 4.9, 2.8, 25.7, -1], [99, 5.6, 5.9, 5.7, 3, 25.6, -1], [105, 6.1, 6.5, 6.3, 3, 25.3, -1.2], [112, 7.0, 7.5, 7.4, 2.9, 25, -1.5], [118, 7.2, 7.7, 7.9, 2.8, 24.6, -1.8], [123, 6.4, 7, 7.2, 2.6, 24.2, -2], [127.5, 5.0, 5.2, 6.4, 2.4, 24, -2]])
def forearm(p):
    p = p - np.array([1.8, 0, 0], F)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]; d = FA(p); u = ang(p, 25, -1.5, 7)
    out = np.where(x > 25, poly(z + 1.4, y, [(-5, 122.6), (3.6, 123.8), (5, 117), (4, 106), (2.2, 101.4), (-3.4, 101.4), (-4.8, 107), (-6, 116)]), -9)
    d = gem(d, out, 2.3, .55)
    d = groove(d, np.where(x > 25, line(z + 1.4, y, [(-.6, 121), (-.6, 113), (1.8, 110), (1.8, 104)]), 9), .22, .5)
    d = groove(d, np.where(x > 25, 9, line(z + 1.4, y, [(-7, 112), (0, 108), (7, 112)])), .22, .5); d = groove(d, np.where(x > 25, 9, line(z + 1.4, y, [(0, 96), (0, 108)])), .22, .5)
    d = plate(d, 1.5 - np.abs(y - 98.8), .55, .25); d = groove(d, y - 100.9, .22, .5); d = groove(d, np.where(x < 25.5, y - 118.6, 9), .24, .55)
    d = smax(d, -sphere(p, (24, 127.6, 1.5), 4.6), .4)
    return smax(np.maximum(d, 96.9 - y), y - 127, .5)
def forearm_m(v, n):
    v = v - np.array([1.8, 0, 0], F)
    m = one(0, len(v)); x, y, z = v.T; b = FA(v)
    m[(y < 100.6) & (y > 97.2)] = GOLD; m[b < -.3] = DARK; m[y < 97.1] = DARK; m[length(x - 24, y - 127.6, z - 1.5) < 5] = DARK
    return m
TRI = [(-2.3, 94.6), (2.3, 94.6), (0, 90.2)]
def hand(p):
    p = (p - np.array([27.4, 98.5, -1], F)) / 1.14 + np.array([25.6, 98.5, -1], F)
    x, y, z = p[:, 0] - 25.6, p[:, 1], p[:, 2] + 1
    pl = box(p, (25.6, 92.8, -1), (2.0, 4.1, 4.6), 1.3); w = capsule(p, (25.6, 99, -1), (25.6, 95, -1), 3.5, 3.0)
    d = smin(pl, w, 1.0)
    d = plate(d, np.where(x > 0, poly(z, y, [(-3.8, 96), (3.8, 96), (4.2, 91), (3.8, 89.6), (-3.8, 89.6), (-4.2, 91)]), -9), .5, .25)
    d = groove(d, np.where((x > 0) & (y < 93), np.abs(np.abs(z) - 1.1) * 1, 9), .16, .35)
    r = poly(z, y, TRI); d = np.where(x < 0, plate(d, .5 - np.abs(r + .55), .45, .2), d); return np.where(x < 0, d + .8 * ss(-.12, .12, r), d)
def hand_m(v, n):
    v = (v - np.array([27.4, 98.5, -1], F)) / 1.14 + np.array([25.6, 98.5, -1], F)
    m = one(0, len(v)); x, y, z = v[:, 0] - 25.6, v[:, 1], v[:, 2] + 1; r = poly(z, y, TRI)
    m[(x < 0)] = DARK; m[(x < 0) & (np.abs(r + .55) < .56)] = GOLD; m[(x < -.8) & (r > .1)] = GLOW; m[y > 97.2] = DARK; return m
def fingers(p):
    p = (p - np.array([27.4, 98.5, -1], F)) / 1.14 + np.array([25.6, 98.5, -1], F)
    d = np.full(len(p), 50., F)
    for i, (z, l) in enumerate(((2.55, 8.6), (.2, 9.6), (-2.15, 9.0), (-4.4, 7.2))):
        x0 = 25.5; y = 89.4; seg = [l * .44, l * .32, l * .27]; w = 1.16 - .05 * (i == 3); xx = x0
        for k, s in enumerate(seg):
            x1 = xx - [.35, .8, 1.0][k]; y1 = y - s
            c = np.array([(xx + x1) / 2, (y + y1) / 2, z], F); a = np.degrees(np.arctan2(xx - x1, s))
            d = np.minimum(d, box(p, c, (w * (1 - .07 * k), s / 2 - .06, w * (.95 - .07 * k)), .42, rot('z', a)))
            d = np.minimum(d, sphere(p, (x1, y1, z), .78)); xx, y = x1, y1
    return d
fingers_m = lambda v, n: one(0, len(v))
def thumb(p):
    p = (p - np.array([27.4, 98.5, -1], F)) / 1.14 + np.array([25.6, 98.5, -1], F)
    a = np.array([25.2, 95, 2.6]); b = np.array([23.9, 91.8, 6.0]); c = np.array([23.2, 88.6, 7.2])
    return smin(smin(capsule(p, a, b, 1.5, 1.25), capsule(p, b + (0, -.25, .06), c, 1.2, .95), .1), sphere(p, a, 1.7), .4)
thumb_m = lambda v, n: one(0, len(v))

# ---------- nohy ----------
TH = Loft([[52, 5.8, 6.2, 5.6, 2.5, 11, .4], [57, 6.8, 7.4, 6.8, 2.6, 10.9, .4], [65, 7.8, 8.6, 8, 2.6, 10.7, .4], [76, 9.0, 9.8, 9.2, 2.7, 10.3, .3], [86, 9.2, 10, 9.8, 2.7, 9.9, 0], [93, 8.4, 9.2, 9.4, 2.6, 9.7, 0], [98, 6.4, 7.4, 7.6, 2.4, 9.6, 0], [100.5, 0, 0, 0, 2.2, 9.6, 0]])
def thigh0(p): return TH(p)
def thigh(p):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]; d = TH(p); u = ang(p, 10.4, .2, 8.8)
    fp = poly(u, y, [(-7.5, 90.5), (5.4, 95), (8.2, 88), (7.6, 70), (5.4, 60.6), (-4.6, 60.6), (-6.8, 70)])
    d = gem(d, fp, 2.1, .36)
    d = plate(d, poly(u, y, [(9.4, 93.6), (18, 95), (21, 88), (19.4, 68), (12, 60.5), (7, 60.5), (9, 70)]), .8, .32); d = gem(d, poly(u, y, [(9.4, 93.6), (18, 95), (21, 88), (19.4, 68), (12, 60.5), (7, 60.5), (9, 70)]), 1.3, .3)
    d = groove(d, line(u, y, [(9, 82), (14, 78.6), (22, 79)]), .22, .5); d = groove(d, line(u, y, [(10, 66.5), (20, 70)]), .22, .5)
    bk = poly(np.where(u > 0, u, u + 55.3), y, [(23, 92), (35, 92), (36.5, 84), (34.5, 68), (31, 61.5), (25, 61.5), (22, 70), (22.4, 84)])
    d = plate(d, bk, .8, .32); d = groove(d, np.where(bk > 1, np.abs(y - 77 - np.abs(np.where(u > 0, u, u + 55.3) - 29) * .3), 9), .22, .5)
    d = smax(d, -np.maximum(sphere(p, (3, 96, 0), 5.6), x - 9), .4)
    return smax(d, 52.4 - y, .4)
def thigh_m(v, n):
    m = one(0, len(v)); y = v[:, 1]; u = ang(v, 10.4, .2, 8.8); b = TH(v)
    m[(b < .15)] = DARK; m[(y < 60)] = DARK; return m
SH = Loft([[10, 5.4, 5.6, 5.8, 2.6, 11.7, -1.6], [15, 5.9, 5.8, 6.6, 2.6, 11.7, -1.6], [24, 7, 6.6, 8.4, 2.6, 11.6, -1.4], [34, 8.2, 7.4, 10.6, 2.6, 11.4, -1], [42, 8.2, 7.8, 10, 2.6, 11.2, -.4], [48, 7.4, 8, 8, 2.6, 11, 0], [54, 6.8, 8, 6.4, 2.5, 11, .4], [59, 5.4, 7, 4.6, 2.4, 11, .8]])
def shin(p):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]; ax = np.abs(x - 11.2); d = SH(p); fr = z > 0; u = ang(p, 11.4, -.8, 8.2)
    d = smax(d, (z * .86 + ax * .5) - 7.7, .8)                                                      # přední hrana
    d = plate(d, np.where(fr, poly(ax, y, [(-2, 59.4), (3.2, 59), (5.4, 55), (4.6, 49.6), (2.6, 47), (-2, 46.4)]), -9), 1.3, .4); d = gem(d, np.where(fr, poly(ax, y, [(-2, 60.5), (3.4, 59), (5.4, 54), (3.6, 48.6), (-2, 45.6)]), -9), 1.6, .5)
    d = gem(d, np.where(fr, poly(ax, y, [(-2, 44), (3, 46.6), (5.8, 47.8), (6.2, 36), (4.4, 20), (2.6, 13), (-2, 11.8)]), -9), 1.7, .36)
    d = plate(d, np.where(fr, -9, poly(ax, y, [(-2, 44), (5.6, 45), (7.6, 36), (6.4, 24), (4, 15), (-2, 14)])), .9, .32)
    d = groove(d, np.where(fr, y - 28 + ax * .6, 9), .24, .6)
    d = groove(d, np.where(fr, 9, line(ax, y, [(0, 30), (3, 32), (4.6, 40)])), .22, .5); d = groove(d, np.where((np.abs(u) > 7) & (np.abs(u) < 17), y - 27 - np.abs(u) * .3, 9), .22, .5)
    vv = np.where((ax > 5) & (np.abs(z + 1) < 2.4), poly(z + 1, y, [(-1.6, 41), (1.6, 41), (1.2, 35), (-1.2, 35)]), -9); d = d + .7 * ss(-.15, .15, vv)
    return smax(smax(d, 10.8 - y, .4), y - 59.2 + (z < 0) * 6, .6)
def shin_m(v, n):
    m = one(0, len(v)); x, y, z = v.T; ax = np.abs(x - 11.2); fr = z > 0; b = smax(SH(v), (z * .86 + ax * .5) - 7.7, .8)
    m[fr & (poly(ax, y, [(-2, 59.4), (3.2, 59), (5.4, 55), (4.6, 49.6), (2.6, 47), (-2, 46.4)]) > -.1)] = GOLD
    m[(b < -.28)] = DARK; m[(y > 48) & (b < .5) & ~(fr & (ax < 4.6))] = DARK; m[y < 11.4] = DARK
    m[(ax > 5) & (np.abs(z + 1) < 2) & (poly(z + 1, y, [(-1.6, 41), (1.6, 41), (1.2, 35), (-1.2, 35)]) > .1)] = GLOW; return m
FT = Loft([[-10.4, 3.4, 5.6, 2.4, 2.8, 11.7, 3], [-8, 4.7, 7.6, 3, 3, 11.7, 3], [-3, 5.4, 8.4, 3, 3, 11.8, 3], [3, 5.6, 7.4, 3, 3, 12, 3], [9, 6, 4.6, 3, 3, 12.3, 3], [14, 5.8, 3, 3, 3, 12.5, 3], [17.5, 5.0, 2.4, 2.8, 2.8, 12.6, 3], [22, 4.2, 1.8, 2.6, 2.8, 12.6, 3]], axis=2)
FTB = Dist(lambda p: smin(smax(smax(FT(p), p[:, 2] - 18.6, 1.6), (p[:, 2] * .8 + p[:, 1] * .6 - 17.4) , .5), capsule(p, (11.7, 14, -1.8), (11.7, 6, -2), 5.4, 5.8), 2.2), (3, -2, -13), (21, 22, 22), .5)
def boot(p):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]; d = FTB(p); ax = np.abs(x - 12)
    d = plate(d, np.where(y > 2.2, 6.2 - np.abs(z + 2), -9) * 1., .7, .3); d = plate(d, np.where(y > 1.8, z - 6.4 - ax * .16, -9), .6, .3)
    d = groove(d, y - 1.9, .24, .5); d = groove(d, np.where(z > 6, z - 12.4 + ax * .12, 9), .2, .45); d = groove(d, np.where((z > -6) & (z < 4), y - 8.6, 9), .22, .5)
    r = length(x - 11.9, z + 1.5); d = smax(d, -y, .2); d = np.maximum(d, -cyl(p, (11.9, 0, -1.5), (0, 1, 0), 3.2, .7, .1)); return smax(d, y - 14.4, .4)
def boot_m(v, n):
    m = one(0, len(v)); x, y, z = v.T; r = length(x - 11.9, z + 1.5); m[y < 1.75] = DARK; m[(y < .9) & (r < 3.1)] = GLOW; m[y > 13.6] = DARK
    m[(np.abs(z + 2) > 6.2) & (z < 6.6) & (z > -3) & (y > 2)] = DARK; return m

J = [ # jméno, funkce, materiál, trojúhelníky, meze, násobek voxelu, zrcadlit
 ('chest', chest, chest_m, 26000, (-23, 114, -18), (23, 164, 20), 1.5, 0), ('abdomen', abdomen, abdomen_m, 9000, (-15, 97, -12), (15, 118, 13), 1.35, 0),
 ('pelvis', pelvis, pelvis_m, 9000, (-17, 80, -13), (17, 104, 13), 1.4, 0), ('neck', neck, neck_m, 2500, (-8, 157, -10), (8, 172, 7), 1.5, 0),
 ('reactor', reactor, reactor_m, 6000, (-5.2, 138, 13.4), (5.2, 149, 16.8), .7, 0),
 ('pauldron', paul, paul_m, 10000, (12, 139, -16), (38, 166, 13), 1.3, 1), ('upperarm', upperarm, upperarm_m, 5000, (16, 118, -10), (34, 152, 7), 1.35, 1),
 ('forearm', forearm, forearm_m, 11000, (17, 96, -12), (37, 128, 8), 1.2, 1), ('hand', hand, hand_m, 6000, (22, 85, -8), (33, 104, 6), .9, 1),
 ('fingers', fingers, fingers_m, 5000, (21, 75, -8), (31, 91, 6), .9, 1), ('thumb', thumb, thumb_m, 1000, (21, 84, 0), (31, 99, 10), 1, 1),
 ('thigh', thigh, thigh_m, 13000, (0, 51, -12), (22, 100, 12), 1.5, 1), ('shin', shin, shin_m, 13000, (1, 9, -14), (22, 61, 11), 1.5, 1), ('boot', boot, boot_m, 8000, (4, -1, -13), (20, 15.5, 21), 1.3, 1)]
def _one(j):
    nm, vox, q = j; _, fn, mt, tgt, lo, hi, k, mir = next(x for x in J if x[0] == nm); v, f = mesh(fn, lo, hi, vox * k)
    r = finish(fn, v, f, int(tgt * q), mt); r['pivot'] = PIV[nm]; r['extra'] = dict(mirror=mir); return r
def build(vox=.13, q=1, only=None):
    return par([(j[0], vox, q) for j in sorted(J, key=lambda j: -j[3]) if not only or j[0] in only], _one)
