// Background: a field of words. Slang drifts loose in warm colour; scrolling pulls every word into
// ruled lines of a page, and on arrival each slang word turns into its clean counterpart.
import * as THREE from './vendor/three.module.min.js';

const canvas = document.getElementById('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAIRS = [
  ['nggak', 'tidak'], ['udah', 'sudah'], ['banget', 'sekali'], ['kayak', 'seperti'], ['aja', 'saja'], ['doang', 'hanya'],
  ['emang', 'memang'], ['gitu', 'begitu'], ['gimana', 'bagaimana'], ['bikin', 'membuat'], ['kelar', 'selesai'], ['ngapain', 'untuk apa'],
  ['ngomong', 'bicara'], ['ngerti', 'mengerti'], ['mikir', 'berpikir'], ['inget', 'ingat'], ['seneng', 'senang'], ['capek', 'lelah'],
  ['dateng', 'datang'], ['liat', 'lihat'], ['ketemu', 'bertemu'], ['nyari', 'mencari'], ['cuma', 'hanya'], ['bareng', 'bersama'],
  ['gede', 'besar'], ['barusan', 'baru saja'], ['soalnya', 'karena'], ['terus', 'lalu'], ['pas', 'saat'], ['sama', 'dan'],
  ['nyopotnya', 'melepaskannya'], ['ngitung', 'menghitung'], ['tatkala', 'saat'], ['engkau', 'kamu'], ['menyantap', 'makan'], ['sesungguhnya', 'sebenarnya']
];
const PLAIN = ('pintu tangga sungai ubin biru kobalt kapel jendela dapur malam hujan garam laut pelabuhan kunci rantai foto kaleng kancing ' +
  'saputangan nenek lampu kopi dermaga perahu mantel tangan telinga suara langkah napas dinding lemari surat abu api kertas ' +
  'karena sehingga ketika sementara tetapi padahal lalu kemudian setelah sebelum').split(' ');

const dpr = Math.min(devicePixelRatio || 1, 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(dpr);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, .1, 200);
camera.position.set(0, 0, 22);

// Atlas of every word, measured so each quad keeps its true width.
const words = [...new Set([...PAIRS.flat(), ...PLAIN])];
const CW = 512, CH = 96, COLS = 8, ROWS = Math.ceil(words.length / COLS);
const atlas = document.createElement('canvas'); atlas.width = CW * COLS; atlas.height = CH * ROWS;
const widths = {};
async function drawAtlas() {
  try { await document.fonts.load('64px "Instrument Serif"'); } catch {}
  const c = atlas.getContext('2d'); c.clearRect(0, 0, atlas.width, atlas.height);
  c.font = '64px "Instrument Serif", Georgia, serif'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
  words.forEach((w, i) => { c.fillText(w, (i % COLS) * CW + 8, Math.floor(i / COLS) * CH + CH / 2); widths[w] = Math.min(CW - 16, c.measureText(w).width + 16) / CH; });
}
await drawAtlas();
const tex = new THREE.CanvasTexture(atlas); tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
const cell = w => { const i = words.indexOf(w); return [(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / ROWS]; };

const small = innerWidth < 760;
const N = small ? 520 : 1300;
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const aChaos = new Float32Array(N * 3), aOrder = new Float32Array(N * 3), aA = new Float32Array(N * 4), aB = new Float32Array(N * 4), aSeed = new Float32Array(N * 2);
const LINE_W = small ? 9 : 26, LH = .62, S = .42;
let x = -LINE_W / 2, y = 7.5, z = -4;
for (let i = 0; i < N; i++) {
  const slang = rnd() < .42; const p = PAIRS[Math.floor(rnd() * PAIRS.length)];
  const a = slang ? p[0] : PLAIN[Math.floor(rnd() * PLAIN.length)]; const b = slang ? p[1] : a;
  const r = 9 + rnd() * 16, th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1);
  aChaos.set([r * Math.sin(ph) * Math.cos(th) * 1.5, r * Math.cos(ph) * .8, r * Math.sin(ph) * Math.sin(th) - 6], i * 3);
  const wb = widths[b] * S;
  if (x + wb > LINE_W / 2) { x = -LINE_W / 2; y -= LH; if (y < -7.5) { y = 7.5; z -= 3.2; } }
  aOrder.set([x + wb / 2, y, z], i * 3); x += wb + .12;
  aA.set([...cell(a), widths[a], slang ? 1 : 0], i * 4); aB.set([...cell(b), widths[b], 0], i * 4);
  aSeed.set([rnd(), rnd()], i * 2);
}
const geo = new THREE.InstancedBufferGeometry();
geo.copy(new THREE.PlaneGeometry(1, 1));
geo.instanceCount = N;
geo.setAttribute('aChaos', new THREE.InstancedBufferAttribute(aChaos, 3));
geo.setAttribute('aOrder', new THREE.InstancedBufferAttribute(aOrder, 3));
geo.setAttribute('aA', new THREE.InstancedBufferAttribute(aA, 4));
geo.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4));
geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 2));

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const uni = {
  uTex: { value: tex }, uP: { value: 0 }, uT: { value: 0 }, uS: { value: S }, uCell: { value: new THREE.Vector2(1 / COLS, 1 / ROWS) },
  uInk: { value: new THREE.Color() }, uWarm: { value: new THREE.Color() }, uCobalt: { value: new THREE.Color() }, uFade: { value: 1 }, uMouse: { value: new THREE.Vector2() }
};
const setColors = () => { uni.uInk.value.set(css('--ink')); uni.uWarm.value.set(css('--warm')); uni.uCobalt.value.set(css('--cobalt')); };
setColors(); addEventListener('bt-theme', () => requestAnimationFrame(setColors));

const mat = new THREE.ShaderMaterial({
  uniforms: uni, transparent: true, depthWrite: false,
  vertexShader: `
    attribute vec3 aChaos; attribute vec3 aOrder; attribute vec4 aA; attribute vec4 aB; attribute vec2 aSeed;
    uniform float uP, uT, uS; uniform vec2 uCell, uMouse;
    varying vec2 vUv; varying float vSlang, vP, vDepth;
    void main() {
      float p = smoothstep(aSeed.x * .45, aSeed.x * .45 + .55, uP);
      float e = p * p * (3. - 2. * p);
      vec3 drift = vec3(sin(uT * .21 + aSeed.y * 40.), cos(uT * .17 + aSeed.x * 30.), sin(uT * .13 + aSeed.y * 9.)) * (1. - e) * .9;
      vec3 c = aChaos + drift;
      vec3 pos = mix(c, aOrder, e);
      float swap = step(.62, p);
      vec4 w = mix(aA, aB, swap);
      float spin = (1. - e) * (aSeed.y - .5) * 1.4 + sin(uT * .5 + aSeed.x * 9.) * .15 * (1. - e);
      vec2 q = position.xy * vec2(w.z * uS, uS);
      q = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * q;
      vec4 mv = modelViewMatrix * vec4(pos + vec3(q, 0.) + vec3(uMouse * (1. - e) * (aChaos.z + 12.) * .04, 0.), 1.);
      gl_Position = projectionMatrix * mv;
      vUv = vec2(w.x + uv.x * uCell.x * (w.z / 5.333), w.y + uv.y * uCell.y);
      vSlang = aA.w * (1. - swap); vP = e; vDepth = -mv.z;
    }`,
  fragmentShader: `
    uniform sampler2D uTex; uniform vec3 uInk, uWarm, uCobalt; uniform float uFade;
    varying vec2 vUv; varying float vSlang, vP, vDepth;
    void main() {
      float a = texture2D(uTex, vUv).a;
      if (a < .02) discard;
      vec3 col = mix(uInk, uWarm, vSlang);
      col = mix(col, uCobalt, step(.5, vP) * (1. - vSlang) * .0);
      float fog = smoothstep(46., 16., vDepth);
      float alpha = a * fog * mix(.62, .26, vP) * uFade;
      gl_FragColor = vec4(col, alpha);
    }`
});
const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);

function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
size(); addEventListener('resize', size);
const target = new THREE.Vector2();
addEventListener('pointermove', e => target.set(e.clientX / innerWidth - .5, .5 - e.clientY / innerHeight));

let prog = 0;
const scrollP = () => { const reg = document.getElementById('register'); const end = reg ? reg.offsetTop : innerHeight * 2; return Math.min(1, Math.max(0, scrollY / end)); };
const clock = new THREE.Clock();
let visible = true; document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const t = clock.getElapsedTime();
  const want = reduce ? 1 : scrollP();
  prog += (want - prog) * .06;
  uni.uP.value = prog; uni.uT.value = reduce ? 0 : t;
  uni.uMouse.value.lerp(target, .05);
  const below = Math.max(0, scrollY - innerHeight * 2.2) / innerHeight;
  uni.uFade.value = Math.max(.35, 1 - below * .25);
  camera.position.x = uni.uMouse.value.x * 1.2; camera.position.y = uni.uMouse.value.y * .8 - prog * .6;
  camera.position.z = 22 - prog * 7; camera.lookAt(0, -prog * .4, -4);
  renderer.render(scene, camera);
}
frame();
