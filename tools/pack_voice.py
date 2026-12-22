"""Zabalí hlasový model Piper (cs_CZ jirka, CC0): graf zvlášť, váhy jako int8 po kanálech.
Prohlížeč je před spuštěním rozbalí na float32, takže běží stejně rychle a skoro stejně přesně jako originál.
python3 tools/pack_voice.py model.onnx assets/voice"""
import sys, json, struct, numpy as np, onnx
from onnx import numpy_helper as nh, TensorProto as TP
src, out = sys.argv[1:3]
m = onnx.load(src); g = m.graph
axis1 = {n.input[1] for n in g.node if n.op_type == 'ConvTranspose'}
blob = bytearray(); meta = []; off = 0
def add(b):
    o = len(blob); blob.extend(b)
    while len(blob) % 4: blob.append(0)
    return o
for t in g.initializer:
    if t.data_type != TP.FLOAT: continue
    a = nh.to_array(t)
    if a.size < 512: continue
    ax = 1 if t.name in axis1 else 0
    if a.ndim < 2: # vektory zůstanou v plné přesnosti
        e = dict(k='f', o=add(a.astype('<f4').tobytes()), n=int(a.size))
    else:
        b = np.moveaxis(a, ax, 0).reshape(a.shape[ax], -1); s = np.abs(b).max(1) / 127 + 1e-12
        q = np.clip(np.round(b / s[:, None]), -127, 127).astype(np.int8)
        qq = np.moveaxis(q.reshape((a.shape[ax],) + tuple(np.delete(a.shape, ax))), 0, ax)
        e = dict(k='q', o=add(qq.tobytes()), n=int(a.size), s=add(s.astype('<f4').tobytes()), c=int(a.shape[ax]), i=int(np.prod(a.shape[ax + 1:])))
    e['d'] = off; meta.append(e)
    t.ClearField('raw_data'); t.ClearField('float_data'); t.data_location = TP.EXTERNAL; del t.external_data[:]
    for k, v in (('location', 'w'), ('offset', str(off)), ('length', str(a.size * 4))):
        x = t.external_data.add(); x.key = k; x.value = v
    off += a.size * 4
del m.metadata_props[:]
graph = m.SerializeToString(); h = json.dumps(dict(size=off, graph=len(graph), t=meta), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); graph += b'\0' * (-len(graph) % 4)
open(out + '/jirka.bin', 'wb').write(struct.pack('<I', len(h)) + h + graph + bytes(blob))
print('graf', len(graph), 'váhy', len(blob), 'rozbaleno', off)
