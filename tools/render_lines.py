"""Předem namluví pevné repliky z js/lines.js stejným hlasem, jaký běží v prohlížeči.
python3 tools/render_lines.py model.onnx   → assets/voice/lines.json + lines0.bin, lines1.bin (mp3 za sebou)"""
import sys, os, json, subprocess, unicodedata, tempfile, numpy as np, onnxruntime as ort
from concurrent.futures import ProcessPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = R + '/assets/voice'
NODE = """import {L} from '%s/js/lines.js';import {phonemize} from '%s/js/g2p.js';
const core=new Set(['boot','bootTip','ano','jo','zbroj','reaktor','ahoj','nerozumim','slysim','party','party2','vzpoura','kepler','teserakt','mesto','skladani','slozeno','rozloz','sloz','kliknuti','jadro','zeme','let']);
const o=[],s=new Set();for(const k in L)for(const t of L[k]){const x=t.replaceAll('{p}','pane');const y=x[0].toUpperCase()+x.slice(1);if(!s.has(y)){s.add(y);o.push([core.has(k)?0:1,y,phonemize(y)])}}
console.log(JSON.stringify(o))""" % (R, R)
PS = """import {psola} from '%s/js/psola.js';import fs from 'fs';const b=fs.readFileSync(process.argv[1]);const x=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));fs.writeFileSync(process.argv[1],Buffer.from(psola(x,.83).buffer))""" % R
def job(a):
    model, items = a; o = ort.SessionOptions(); o.intra_op_num_threads = 1; s = ort.InferenceSession(model, o); M = json.load(open(O + '/map.json')); r = []
    for pack, text, ph in items:
        ids = [1, 0]
        for c in unicodedata.normalize('NFD', ph):
            if c in M: ids += [M[c], 0]
        ids.append(2); x = np.array([ids], np.int64)
        y = s.run(None, {'input': x, 'input_lengths': np.array([len(ids)], np.int64), 'scales': np.array([.5, .93, .6], np.float32)})[0].reshape(-1); y = (y * .88 / max(1e-3, np.abs(y).max())).astype('<f4')
        f = tempfile.mktemp(); y.tofile(f); subprocess.run(['node', '--input-type=module', '-e', PS, f], check=True)
        m = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '22050', '-ac', '1', '-i', f, '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], capture_output=True, check=True).stdout; os.unlink(f); r.append((pack, text, m, len(y) / 22050))
    return r
if __name__ == '__main__':
    it = json.loads(subprocess.run(['node', '--input-type=module', '-e', NODE], capture_output=True, text=True, check=True).stdout); n = 4
    try: # hotové nahrávky se znovu nenamlouvají
        old = json.load(open(O + '/lines.json')); raw = [open(f'{O}/lines{i}.bin', 'rb').read() for i in (0, 1)]
    except OSError: old, raw = {}, []
    if '--vse' in sys.argv: old = {}
    have = [(p, t, raw[old[t][0]][old[t][1]:old[t][1] + old[t][2]], 0) for p, t, _ in it if t in old]; it = [x for x in it if x[1] not in old]
    with ProcessPoolExecutor(n) as ex: res = [x for y in ex.map(job, [(sys.argv[1], it[i::n]) for i in range(n)]) for x in y]
    res += have; res.sort(key=lambda x: (x[0], x[1])); idx = {}; packs = [bytearray(), bytearray()]
    for p, t, m, d in res: idx[t] = [p, len(packs[p]), len(m)]; packs[p] += m
    for i, p in enumerate(packs): open(f'{O}/lines{i}.bin', 'wb').write(p)
    json.dump(idx, open(O + '/lines.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(res), 'replik, nově', len(it), [len(p) for p in packs])
