// Společné: kamera a MediaPipe (běží celé v zařízení, obraz nikam neodchází).
let vis = null; export const base = new URL('..', import.meta.url).href;
export async function camera(w = 1280, h = 720) {
  if (!navigator.mediaDevices?.getUserMedia) return null; let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: 30 } } }); } catch (e) { console.warn('kamera', e.name); return null; }
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = s; await v.play().catch(() => { }); for (let i = 0; i < 60 && !v.videoWidth; i++) await new Promise(r => setTimeout(r, 50)); v.end = () => { s.getTracks().forEach(t => t.stop()); v.srcObject = null; }; return v;
}
export async function task(kind, file, opt) {
  vis ||= await import('../lib/mediapipe/vision_bundle.mjs'); const f = { wasmLoaderPath: base + 'lib/mediapipe/vision_wasm_internal.js', wasmBinaryPath: base + 'lib/mediapipe/vision_wasm_internal.wasm' }, mk = d => vis[kind].createFromOptions(f, { baseOptions: { modelAssetPath: base + 'assets/models/' + file, delegate: d }, runningMode: 'VIDEO', ...opt });
  try { return await mk('GPU'); } catch (e) { console.warn('GPU', e); return mk('CPU'); }
}
