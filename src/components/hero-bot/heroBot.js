/* Triple Labs hero bot: a fluffy three.js bot that lives in the hero artwork slot.
   It watches the cursor anywhere on the page, leans toward it, points when it is close,
   reacts to clicks in the hero, gets poked (and dizzy), twirls on double-click and naps when idle. */
import * as THREE from 'three';

/* A character is described by data: how it looks, how it moves, how it reacts and what it says.
   CLASSIC is the hero's bot; cast.js holds the others, each a partial laid over CLASSIC.
   Colours in fur, blush and tip are display values written straight to the framebuffer. */
const CLASSIC = {
  fur: [[0.40, 0.45, 0.42], [0.73, 0.76, 0.735], [1.0, 0.998, 0.985]],   // root shadow, body, tip highlight
  blush: [1.0, 0.84, 0.78],                                              // the flush when poked
  tip: [[0.80, 0.66, 0.58], [0.725, 0.275, 0.157], [1.0, 0.62, 0.4]],    // antenna ball: dim, lit, hot
  halo: 0xd9703f,
  antenna: [0.2, 0.84, 0],        // where the antenna leaves the head
  wear: {},                       // glasses, goggles, beard, hat, beret, atom
  freckles: false,
  mood: {
    sleepAfter: 9,                // idle seconds before it naps
    pull: 0.45, dash: 0.75,       // how far it leans toward the cursor, and toward a click
    look: 9,                      // how quickly its head follows
    bob: 1, tempo: 1,             // size and speed of its idle bob
    hop: 1, pokeHop: 0,           // how high it jumps when called, and when poked
    weight: 1,                    // heavier bots squash and slide less when poked
    pokes: 4,                     // pokes in a row before it gets dizzy
    spin: 0.75,                   // seconds for a double-click twirl
    rest: 'open', track: 'focus'  // its face at rest, and while it follows the cursor
  },
  react: { poke: [['poke', 0.7]], call: [['wow', 0.16], ['happy', 1.15]], wake: [['wow', 0.55]] },
  fx: { burst: [['star', 0xb94628, 0.7], ['dot', 0x76966f, 0.3]], ring: 0xb94628, dizzy: ['star', 0xb94628] },
  quirk: null,                    // an idle habit: tally, lab, ponder, trek, paint
  lines: null,                    // things it says, by moment: idle, poke, call, wake, sleep, dizzy, spin
  directed: false                 // true when a director (troupe.js) moves its host around the page
};

/** Mounts the bot into the hero's `.hero-bot` element and returns a function that tears it down. */
export function mountHeroBot(host, character = {}) {
const who = { ...CLASSIC, ...character, mood: { ...CLASSIC.mood, ...character.mood }, react: { ...CLASSIC.react, ...character.react }, fx: { ...CLASSIC.fx, ...character.fx } };
const M = who.mood;
const signal = new AbortController();
const on = (target, type, fn, opts = {}) => target.addEventListener(type, fn, { ...opts, signal: signal.signal });

const V3 = THREE.Vector3;
const { clamp, damp } = THREE.MathUtils;
const TAU = Math.PI * 2;
const easeOutBack = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const slot = host.closest('.hero-artwork') || host.parentElement;
const hero = host.closest('.hero, [data-bot-stage]') || document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const VIEW_H = 6.9;                 // world units across the canvas height; the canvas is 1.5x the artwork slot
const ANCHOR = new V3(0, -0.35, 0); // where the bot sits when nothing is happening
const SHELLS = 36;
const MAX_DPR = 2;
const perf = { auto: true, quality: 1, acc: 0, frames: 0 };

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0, (VIEW_H / 2) / Math.tan(THREE.MathUtils.degToRad(14)));

/* ---------- textures drawn in code ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const starTex = canvasTex(96, 96, (c, w) => {
  c.translate(w / 2, w / 2);
  c.fillStyle = '#fff';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 7 : 34, a = (i / 8) * TAU;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath(); c.fill();
});
const dotTex = canvasTex(96, 96, (c, w) => {
  const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.14, 'rgba(255,255,255,.5)'); g.addColorStop(0.36, 'rgba(255,255,255,.16)'); g.addColorStop(0.66, 'rgba(255,255,255,.035)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, w);
});
const shadowTex = canvasTex(128, 128, (c, w) => {
  const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.62)'); g.addColorStop(0.75, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, w);
});
const zTex = canvasTex(96, 96, (c) => {
  c.strokeStyle = '#fff'; c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(28, 28); c.lineTo(68, 28); c.lineTo(28, 68); c.lineTo(68, 68); c.stroke();
});
const marksDraw = (flip) => (c, w) => {
  if (flip) { c.translate(w, 0); c.scale(-1, 1); }
  c.strokeStyle = '#fff'; c.lineWidth = 15; c.lineCap = 'round';
  c.beginPath(); c.moveTo(30, 58); c.lineTo(50, 86); c.stroke();
  c.beginPath(); c.moveTo(66, 26); c.lineTo(84, 66); c.stroke();
};
const marksTexL = canvasTex(128, 128, marksDraw(false));
const marksTexR = canvasTex(128, 128, marksDraw(true));
// particle shapes by name; any other name is drawn as that character
const DRAWN = {
  bubble: (c, w) => {
    c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, w / 2, 32, 0, TAU); c.stroke();
    c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, w / 2, 20, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
  },
  blob: (c, w) => {
    c.fillStyle = '#fff'; c.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = 31 + Math.sin(a * 5 + 1) * 4 + Math.sin(a * 2) * 3; c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); }
    c.fill();
  },
  bulb: (c, w) => {
    c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.arc(w / 2, 40, 21, 0, TAU); c.fill();
    c.fillRect(w / 2 - 10, 58, 20, 14);
    c.beginPath(); c.moveTo(w / 2 - 7, 80); c.lineTo(w / 2 + 7, 80); c.stroke();
    for (const a of [-2.5, -1.57, -0.64]) { c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 29, 40 + Math.sin(a) * 29); c.lineTo(w / 2 + Math.cos(a) * 37, 40 + Math.sin(a) * 37); c.stroke(); }
  },
  compass: (c, w) => {
    c.translate(w / 2, w / 2); c.fillStyle = '#fff'; c.beginPath();
    for (let i = 0; i < 8; i++) { const r = i % 2 ? 9 : (i % 4 ? 26 : 40), a = (i / 8) * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill();
  }
};
const texCache = { star: starTex, dot: dotTex };
const tex = (name) => texCache[name] || (texCache[name] = canvasTex(96, 96, DRAWN[name] || ((c, w) => {
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 66px Georgia, "Times New Roman", serif'; c.fillText(name, w / 2, w / 2 + 4);
})));
const TUMBLES = { star: true, dot: true, blob: true, compass: true };   // shapes that may spin freely; letters and symbols stay upright

/* ---------- the face, redrawn on a canvas and projected onto the fuzzy head ---------- */
const FW = 512, FH = 384;
const faceCanvas = document.createElement('canvas');
faceCanvas.width = FW; faceCanvas.height = FH;
const fctx = faceCanvas.getContext('2d');
const faceTex = new THREE.CanvasTexture(faceCanvas);
faceTex.generateMipmaps = false;
faceTex.minFilter = THREE.LinearFilter;

function drawFace(expr, pop, blink, t) {
  const c = fctx;
  c.clearRect(0, 0, FW, FH);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#000'; c.fillStyle = '#000';
  const cx = FW / 2, ey = FH / 2 - 20, ex = 108, my = ey + 58;
  const glint = (x, y, r) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = '#000'; c.beginPath(); };
  for (const side of [-1, 1]) {
    c.save();
    c.translate(cx + side * ex, ey);
    c.scale(-side * pop, pop);
    c.lineWidth = 12;
    c.beginPath();
    if (expr === 'focus') { c.lineWidth = 14; c.moveTo(-31, -8); c.lineTo(31, 8); c.stroke(); }
    else if (expr === 'open') { c.ellipse(0, 0, 15, Math.max(2, 19 * (1 - 0.92 * blink)), 0, 0, TAU); c.fill(); if (blink < 0.25) glint(side * 5, -7, 4.6); }
    else if (expr === 'wow') { c.ellipse(0, 0, 19, 23, 0, 0, TAU); c.fill(); glint(side * 6, -8, 5.6); }
    else if (expr === 'happy') { c.arc(0, 12, 26, Math.PI * 1.14, Math.PI * 1.86); c.stroke(); }
    else if (expr === 'poke') { c.moveTo(-19, -18); c.lineTo(17, 0); c.lineTo(-19, 18); c.stroke(); }
    else if (expr === 'sleep') { c.arc(0, -10, 25, Math.PI * 0.14, Math.PI * 0.86); c.stroke(); }
    else if (expr === 'lidded') { c.ellipse(0, 1, 15, 15, 0, 0, Math.PI); c.fill(); c.beginPath(); c.lineWidth = 7; c.moveTo(-19, 0); c.lineTo(19, 0); c.stroke(); }
    else if (expr === 'think') { c.ellipse(0, -4, 14, 17, 0, 0, TAU); c.fill(); glint(side * 3, -14, 5); }
    else if (expr === 'sparkle') { c.ellipse(0, 0, 19, 23, 0, 0, TAU); c.fill(); glint(side * 6, -9, 6.6); glint(-side * 7, 9, 3.2); }
    else if (expr === 'wink') {
      if (side < 0) { c.arc(0, 12, 26, Math.PI * 1.14, Math.PI * 1.86); c.stroke(); }
      else { c.ellipse(0, 0, 15, 19, 0, 0, TAU); c.fill(); glint(side * 5, -7, 4.6); }
    }
    else if (expr === 'dizzy') {
      c.rotate(t * 7);
      c.lineWidth = 6.5;
      for (let a = 0; a < Math.PI * 4.4; a += 0.22) { const r = 2 + a * 1.75; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.stroke();
    }
    c.restore();
  }
  if (who.freckles) for (const side of [-1, 1]) for (const [x, y] of [[-17, 40], [0, 47], [17, 40]]) { c.beginPath(); c.arc(cx + side * (ex + 10) + x, ey + y, 3.6, 0, TAU); c.fill(); }
  c.save();
  c.translate(cx, my);
  c.scale(pop, pop);
  c.lineWidth = 8;
  c.beginPath();
  if (expr === 'happy' || expr === 'sparkle') { c.arc(0, -6, 17, 0, Math.PI); c.closePath(); c.fill(); }
  else if (expr === 'think') { c.moveTo(-3, 5); c.lineTo(15, 1); c.stroke(); }
  else if (expr === 'wink') { c.arc(0, -8, 16, Math.PI * 0.12, Math.PI * 0.88); c.stroke(); }
  else if (expr === 'wow') { c.ellipse(0, 2, 8, 10, 0, 0, TAU); c.fill(); }
  else if (expr === 'poke') { c.ellipse(0, 2, 10, 7, 0, 0, TAU); c.stroke(); }
  else if (expr === 'sleep') { c.ellipse(0, 3, 5.5, 6.5, 0, 0, TAU); c.fill(); }
  else if (expr === 'dizzy') { for (let x = -22; x <= 22; x += 2) c.lineTo(x, 3 + Math.sin(x * 0.3 + t * 9) * 5); c.stroke(); }
  else { c.moveTo(0, -11); c.lineTo(0, 0); c.moveTo(-10, 11); c.lineTo(0, 0); c.lineTo(10, 11); c.stroke(); }
  c.restore();
  faceTex.needsUpdate = true;
}

/* ---------- fur: instanced shells of fine tapered strands, shaded dark at the roots and soft at the tips ---------- */
const FUR_VERT = [
  'uniform float uFur; uniform float uHasFace; uniform vec2 uFaceOff; uniform vec3 uSway; uniform float uTime; uniform vec4 uCrop;',
  'varying vec3 vN; varying vec3 vV; varying vec3 vObj; varying vec3 vNo; varying float vShell;',
  'void main(){',
  '  float h = float(gl_InstanceID + FIRST) / float(SHELLS);',
  '  vShell = h; vObj = position; vNo = normal;',
  '  float fur = uFur;',
  '  if (uHasFace > 0.5) {',
  '    vec3 d = normalize(position);',
  '    float a = length(vec2(atan(d.x, d.z) - uFaceOff.x, (asin(d.y) - uFaceOff.y) * 1.35));',
  '    fur *= mix(0.14, 1.0, smoothstep(0.6, 1.15, a));',
  '    fur *= mix(1.0, 0.3, smoothstep(uCrop.w - 0.14, uCrop.w + 0.04, dot(d, uCrop.xyz)));',   // fur lies flat under a hat
  '  }',
  '  vec4 mv = modelViewMatrix * vec4(position + normal * (h * fur), 1.0);',
  '  vec3 breeze = vec3(sin(uTime * 1.7 + position.y * 5.0 + position.z * 3.0), cos(uTime * 1.3 + position.x * 4.0), 0.0) * 0.012;',
  '  mv.xyz += (uSway + breeze) * (h * h) * (fur / 0.15);',
  '  vN = normalMatrix * normal;',
  '  vV = -mv.xyz;',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');
const FUR_FRAG = [
  'uniform float uFreq; uniform vec2 uAo; uniform float uAoMin; uniform float uFlash;',
  'uniform vec3 uDark; uniform vec3 uMid; uniform vec3 uLight; uniform vec3 uBlush;',
  'uniform sampler2D uFace; uniform float uHasFace; uniform vec2 uFaceOff; uniform vec2 uFaceSpan;',
  'varying vec3 vN; varying vec3 vV; varying vec3 vObj; varying vec3 vNo; varying float vShell;',
  'vec3 hash3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }',
  // one strand per grid cell: a column along the normal whose radius tapers to a point at its own random length
  'float strand(vec3 p, vec3 n, float freq, float h, float tuft, out float rnd, out float fade){',
  '  vec3 q = p * freq; vec3 c = floor(q);',
  '  vec3 r = hash3(c); vec3 j = hash3(c + 19.7);',
  '  rnd = r.z;',
  '  float len = (0.3 + 0.7 * r.x * r.x) * tuft;',
  '  fade = clamp((len - h) / (0.22 * len), 0.0, 1.0);',
  '  float rad = 0.47 * pow(max(1.0 - h / len, 0.0), 0.42);',
  '  vec3 dv = q - (c + 0.5 + (j - 0.5) * 0.5);',
  '  return rad - length(dv - n * dot(dv, n));',
  '}',
  'void main(){',
  '  float h = vShell; float alpha = 1.0; float rnd = 0.5;',
  '  if (h > 0.0) {',
  '    vec3 curl = vec3(sin(vObj.y * 9.0 + vObj.z * 5.0), sin(vObj.z * 8.0 + vObj.x * 6.0), sin(vObj.x * 9.0 + vObj.y * 4.0));',
  '    vec3 curl2 = vec3(sin(vObj.z * 23.0 + vObj.y * 17.0), sin(vObj.x * 21.0 + vObj.z * 19.0), sin(vObj.y * 25.0 + vObj.x * 15.0));',
  '    vec3 p = vObj + (curl * 0.04 + curl2 * 0.02) * (h * h);',
  '    float tuft = 0.84 + 0.16 * sin(vObj.x * 12.0 + 1.3) * sin(vObj.y * 13.0 + 2.1) * sin(vObj.z * 11.0 + 0.7);',
  '    float r1, r2, f1, f2;',
  '    vec3 no = normalize(vNo);',
  '    float d1 = strand(p, no, uFreq, h, tuft, r1, f1);',
  '    float d2 = strand(p.zxy + 3.71, no.zxy, uFreq * 1.29, h, tuft, r2, f2);',
  // strands seen edge-on blur into each other; blended (not dithered) they read as a soft halo of wisps
  '    float aa = clamp(length(fwidth(vObj)) * uFreq * 0.75, 0.05, 0.6);',
  '    float a1 = smoothstep(-aa, aa, d1) * f1; float a2 = smoothstep(-aa, aa, d2) * f2;',
  '    alpha = max(a1, a2); rnd = a1 > a2 ? r1 : r2;',
  '    if (alpha < 0.01) discard;',
  '  }',
  '  vec3 N = normalize(vN); vec3 V = normalize(vV);',
  '  vec3 L = normalize(vec3(-0.5, 0.78, 0.55));',
  '  float d = dot(N, L) * 0.5 + 0.5;',
  '  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.2);',
  '  float shade = mix(0.42, 1.03, smoothstep(0.02, 0.88, d));',
  '  shade *= mix(0.6, 1.0, pow(h, 0.6));',              // light is lost on the way down to the roots
  '  shade -= rim * 0.3 * (1.0 - 0.4 * h);',               // on a light page the outline reads by shading, not glow
  '  shade *= mix(uAoMin, 1.0, clamp((vObj.y - uAo.x) / (uAo.y - uAo.x), 0.0, 1.0));',
  '  shade *= mix(0.84, 1.08, rnd);',
  '  float face = 0.0; float glint = 0.0;',
  '  if (uHasFace > 0.5) {',
  '    vec3 dir = normalize(vObj);',
  '    if (dir.z > 0.0) {',
  '      vec2 uv = vec2((atan(dir.x, dir.z) - uFaceOff.x) / uFaceSpan.x, (asin(dir.y) - uFaceOff.y) / uFaceSpan.y) + 0.5;',
  '      if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { vec4 ft = texture2D(uFace, uv); face = ft.a; glint = ft.r; }',
  '    }',
  '  }',
  '  float s = clamp(shade, 0.0, 1.0);',
  '  vec3 col = s < 0.5 ? mix(uDark, uMid, s / 0.5) : mix(uMid, uLight, min((s - 0.5) / 0.4, 1.0));',
  '  col = mix(col, col * vec3(0.80, 1.04, 1.03), pow(max(dot(N, normalize(vec3(0.8, -0.45, 0.35))), 0.0), 2.0) * 0.55 * (1.0 - s));',   // teal bounce from the lower right
  '  col = mix(col, col * vec3(1.10, 1.07, 0.82), pow(max(-N.y, 0.0), 2.0) * 0.5 * (1.0 - s));',                                          // pale-yellow bounce from below
  '  col = mix(col, uBlush, min(uFlash * 1.6, 0.6));',                                  // a quick blush when poked
  '  col = mix(col, mix(vec3(0.141, 0.153, 0.137), vec3(1.0), glint), face);',
  '  gl_FragColor = vec4(col, alpha);',
  '}'
].join('\n');

const flashU = { value: 0 };
const faceOffU = { value: new THREE.Vector2(0, -0.17) };
const swayU = { value: new V3() };
const timeU = { value: 0 };
const rgb = (c) => ({ value: new V3(...c) });
const furRamp = (fur) => ({ uDark: rgb(fur[0]), uMid: rgb(fur[1]), uLight: rgb(fur[2]) });
const furU = { ...furRamp(who.fur), uBlush: rgb(who.blush) };
const cropU = { value: new THREE.Vector4(0, 1, 0, 2) };   // axis and height above which the head's fur is pressed down; 2 means nowhere
const cores = [];
function fuzzy(geo, o = {}) {
  const g = new THREE.Group();
  const uniforms = {
    uFur: { value: o.fur ?? 0.26 },
    uFreq: { value: o.freq ?? 50 },
    uAo: { value: new THREE.Vector2(...(o.ao ?? [0, 1])) },
    uAoMin: { value: o.aoMin ?? 1 },
    uFlash: flashU, uSway: swayU, uTime: timeU, uCrop: cropU, ...furU, ...(o.ramp ? furRamp(o.ramp) : null),
    uFace: { value: faceTex },
    uHasFace: { value: o.face ? 1 : 0 },
    uFaceOff: faceOffU,
    uFaceSpan: { value: new THREE.Vector2(FW / 250, FH / 250) }
  };
  const mat = (first, extra) => new THREE.ShaderMaterial({ defines: { SHELLS, FIRST: first }, uniforms, vertexShader: FUR_VERT, fragmentShader: FUR_FRAG, ...extra });
  const skin = new THREE.Mesh(geo, mat(0));                                                        // opaque body under the fur
  const fur = new THREE.InstancedMesh(geo, mat(1, { transparent: true, depthWrite: false }), SHELLS); // blended shells, drawn inside-out
  skin.frustumCulled = fur.frustumCulled = false;
  fur.raycast = () => {};
  fur.renderOrder = o.order ?? 10;
  cores.push(skin);
  g.add(skin, fur);
  return g;
}
const lathe = (pts, seg = 56) => new THREE.LatheGeometry(
  new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(56).map((p) => (p.x = Math.max(p.x, 0.0005), p)), seg);

/* ---------- build the bot ---------- */
const root = new THREE.Group();       // follows the cursor
const tilt = new THREE.Group();       // bob, hop, lean
const squashG = new THREE.Group();    // jelly squash, pivots at the feet
const bodyYaw = new THREE.Group();    // turns toward the cursor
const headPivot = new THREE.Group();
scene.add(root); root.add(tilt); tilt.add(squashG); squashG.add(bodyYaw); bodyYaw.add(headPivot);
squashG.position.y = -1.54;
bodyYaw.position.y = 0.92;
headPivot.position.set(0, 1.25, 0.04);
headPivot.rotation.order = 'YXZ';

const body = fuzzy(lathe([[0, -0.92], [0.26, -0.9], [0.5, -0.8], [0.66, -0.58], [0.7, -0.3], [0.64, 0], [0.54, 0.3], [0.44, 0.55], [0.36, 0.78], [0.2, 0.95], [0, 1]]), { ao: [0.6, -0.05], aoMin: 0.55, fur: 0.22, order: 10 });
bodyYaw.add(body);

const head = fuzzy(new THREE.SphereGeometry(0.95, 72, 56), { face: true, order: 11 });
head.scale.set(1.07, 0.96, 1);
headPivot.add(head);

/* ---------- things it wears ---------- */
const solid = (col, shine = 0.6) => new THREE.ShaderMaterial({   // a smooth, lit material for frames, hats and bands
  uniforms: { uCol: rgb(col), uShine: { value: shine } },
  side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
  fragmentShader: [
    'uniform vec3 uCol; uniform float uShine; varying vec3 vN; varying vec3 vV;',
    'void main(){',
    '  vec3 N = normalize(vN); vec3 V = normalize(vV); vec3 L = normalize(vec3(-0.5, 0.78, 0.55));',
    '  if (!gl_FrontFacing) N = -N;',
    '  vec3 col = uCol * mix(0.8, 1.5, dot(N, L) * 0.5 + 0.5);',
    '  col += pow(max(dot(N, normalize(L + V)), 0.0), 30.0) * uShine;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n')
});
const INK = [0.141, 0.153, 0.137], WHITE_FUR = [[0.5, 0.51, 0.6], [0.85, 0.85, 0.9], [1, 1, 1]];
const FWD = new V3(0, 0, 1), UP = new V3(0, 1, 0), DOWN = new V3(0, -1, 0);
const still = (o) => o.traverse((m) => { m.frustumCulled = false; if (!cores.includes(m)) m.raycast = () => {}; });

// glasses and goggles sit over the eyes and slide with the face as the bot looks around
const EYE_LON = 108 / 250, EYE_LAT = 20 / 250;   // where drawFace puts the eyes, in radians from the face centre
const eyewear = who.wear.glasses
  ? { lens: 0.285, rim: 0.033, out: 0.07, frame: INK, tint: '255,255,255', haze: [0.06, 0.36] }
  : who.wear.goggles
    ? { lens: 0.31, rim: 0.06, out: 0.085, frame: [0.80, 0.56, 0.13], strap: [0.15, 0.17, 0.17], tint: '176,255,226', haze: [0.16, 0.52] }
    : null;
const specs = eyewear ? new THREE.Group() : null;
const specsS = { slip: 0, jolt: 0, joltV: 0 };
if (specs) {
  const { lens: LENS, rim: RIM, out: OUT } = eyewear, WRAP = 0.7;
  const frameMat = solid(eyewear.frame), strapMat = eyewear.strap ? solid(eyewear.strap, 0.08) : frameMat;
  const lensTex = canvasTex(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, w * 0.18, w / 2, w / 2, w / 2);
    g.addColorStop(0, `rgba(${eyewear.tint},${eyewear.haze[0]})`); g.addColorStop(1, `rgba(${eyewear.tint},${eyewear.haze[1]})`);
    c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, TAU); c.clip();
    c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineCap = 'round';
    c.lineWidth = 9; c.beginPath(); c.moveTo(28, 60); c.lineTo(56, 26); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.moveTo(20, 48); c.lineTo(40, 23); c.stroke();
  });
  const lensMat = new THREE.MeshBasicMaterial({ map: lensTex, transparent: true, depthWrite: false });
  const tube = (a, b, c, r, mat = frameMat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 20, r, 8), mat);
  const onHead = (lon, y, r) => new V3(Math.sin(lon) * r, y, Math.cos(lon) * r);
  const inner = [];
  for (const side of [-1, 1]) {
    const centre = onHead(side * EYE_LON, 0, 0.95 + OUT);
    const facing = onHead(side * EYE_LON * WRAP, 0, 1);            // each lens is turned most of the way round, so the frame wraps the face
    const across = new V3(facing.z, 0, -facing.x).multiplyScalar(side);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(LENS, RIM, 12, 56), frameMat);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(LENS, 48), lensMat);
    lens.renderOrder = 13;
    for (const m of [rim, lens]) { m.position.copy(centre); m.quaternion.setFromUnitVectors(FWD, facing); specs.add(m); }
    inner.push(centre.clone().addScaledVector(across, -LENS * 0.93).addScaledVector(UP, LENS * 0.37));
    const hinge = centre.clone().addScaledVector(across, LENS + RIM * 0.5).addScaledVector(UP, LENS * 0.1);
    const temple = tube(hinge, onHead(side * 1.0, 0.06, 1.07), onHead(side * 1.45, 0.08, 0.97), RIM * 0.8, strapMat);   // temples dive under the fur
    if (eyewear.strap) temple.scale.y = 2;                                                                           // a goggle strap is a wide band
    specs.add(temple);
  }
  specs.add(tube(inner[0], new V3(0, inner[0].y + 0.07, inner[0].z + 0.05), inner[1], RIM * 0.9));
  specs.rotation.order = 'YXZ';
  still(specs);
  head.add(specs);
}

// a white beard and bushy brows, which also ride the face
const faceG = who.wear.beard ? new THREE.Group() : null;
if (faceG) {
  const chin = new V3(0, -Math.sin(0.44), Math.cos(0.44)).multiplyScalar(0.9), hang = new V3(0, -0.72, 0.69).normalize();
  const beard = fuzzy(lathe([[0, -0.42], [0.1, -0.37], [0.22, -0.2], [0.27, -0.02], [0.23, 0.12], [0.12, 0.2], [0, 0.22]], 32), { ramp: WHITE_FUR, fur: 0.15, ao: [0.22, -0.05], aoMin: 0.8, order: 13 });
  beard.position.copy(chin).addScaledVector(hang, 0.12);
  beard.quaternion.setFromUnitVectors(DOWN, hang);
  faceG.add(beard);
  for (const side of [-1, 1]) {
    const lat = EYE_LAT + 0.31, at = new V3(Math.cos(lat) * Math.sin(side * EYE_LON), Math.sin(lat), Math.cos(lat) * Math.cos(EYE_LON));
    const brow = fuzzy(new THREE.SphereGeometry(0.1, 20, 14), { ramp: WHITE_FUR, fur: 0.075, freq: 62, order: 13 });
    brow.position.copy(at).multiplyScalar(0.965);
    brow.quaternion.setFromUnitVectors(FWD, at);
    brow.rotateZ(-side * 0.3);
    brow.scale.set(1.8, 0.62, 0.7);
    faceG.add(brow);
  }
  faceG.rotation.order = 'YXZ';
  still(faceG);
  head.add(faceG);
}

// hats sit on the head itself, and the fur under them lies flat
if (who.wear.hat) {
  const hat = new THREE.Group();
  hat.add(new THREE.Mesh(lathe([[1.14, 0.55], [1.12, 0.6], [0.9, 0.66], [0.73, 0.7], [0.7, 0.8], [0.68, 1.0], [0.6, 1.2], [0.4, 1.34], [0, 1.39]], 64), solid([0.53, 0.5, 0.33], 0.04)));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.705, 0.728, 0.13, 48, 1, true), solid([0.55, 0.21, 0.12], 0.1));
  band.position.y = 0.79;
  hat.add(band);
  hat.scale.x = 1.05;
  hat.rotation.set(-0.1, 0, 0.07);
  still(hat);
  headPivot.add(hat);
  cropU.value.set(0, 1, 0, 0.62);
}
if (who.wear.beret) {
  const beret = new THREE.Group(), felt = solid([0.2, 0.2, 0.24], 0.12);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.6, 40, 24), felt);
  cap.scale.y = 0.34;
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.14, 10), felt);
  stalk.position.y = 0.25;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.055, 10, 40), felt);
  rim.rotation.x = Math.PI / 2; rim.position.y = -0.13;
  beret.add(cap, stalk, rim);
  beret.scale.setScalar(1.12);
  beret.position.set(-0.3, 0.93, 0.1);
  beret.rotation.set(0.1, 0, 0.42);
  still(beret);
  headPivot.add(beret);
  cropU.value.set(...new V3(-0.3, 0.95, 0.1).normalize().toArray(), 0.8);
}

const armGeo = lathe([[0, -0.68], [0.13, -0.665], [0.21, -0.56], [0.215, -0.45], [0.18, -0.31], [0.16, -0.15], [0.15, 0], [0.1, 0.05], [0, 0.07]], 32);
const arms = [-1, 1].map((side) => {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.5, 0.1, 0.1);
  pivot.add(fuzzy(armGeo, { ao: [0.05, -0.4], aoMin: 0.66, fur: 0.16, order: 12 }));
  bodyYaw.add(pivot);
  return { side, pivot, w: 0, cheer: 0, qRest: new THREE.Quaternion(), qAim: new THREE.Quaternion(), qCheer: new THREE.Quaternion().setFromUnitVectors(DOWN, new V3(side * 0.85, 0.6, 0.15).normalize()) };
});

const antennaMat = new THREE.MeshBasicMaterial({ color: 0x242723 });
const antenna = new THREE.Mesh(new THREE.BufferGeometry(), antennaMat);
antenna.frustumCulled = false;
scene.add(antenna);
const ballMat = new THREE.ShaderMaterial({                      // the terracotta sphere from the hero artwork, as the antenna tip
  uniforms: { uGlow: { value: 1 }, uDim: rgb(who.tip[0]), uLit: rgb(who.tip[1]), uHot: rgb(who.tip[2]) },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
  fragmentShader: [
    'uniform float uGlow; uniform vec3 uDim; uniform vec3 uLit; uniform vec3 uHot; varying vec3 vN; varying vec3 vV;',
    'void main(){',
    '  vec3 N = normalize(vN); vec3 V = normalize(vV); vec3 L = normalize(vec3(-0.5, 0.78, 0.55));',
    '  vec3 base = mix(uDim, uLit, clamp(uGlow, 0.0, 1.0));',
    '  vec3 col = base * mix(0.66, 1.14, dot(N, L) * 0.5 + 0.5) + uHot * max(uGlow - 1.0, 0.0) * 0.3;',
    '  col += pow(max(dot(N, normalize(L + V)), 0.0), 36.0) * 0.5;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n')
});
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 24), ballMat);
scene.add(ball);
const electrons = who.wear.atom ? [0, 1].map(() => {                // two orbits turn the antenna tip into an atom
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 6, 48), new THREE.MeshBasicMaterial({ color: who.halo }));
  ball.add(m);
  return m;
}) : [];
const mkSprite = (map, o = {}) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: o.color ?? 0xffffff, transparent: true, depthWrite: false, depthTest: o.depthTest ?? false, opacity: o.opacity ?? 1 }));
  s.renderOrder = o.order ?? 20;
  return s;
};
const halo = mkSprite(dotTex, { color: who.halo });
scene.add(halo);
const shadow = mkSprite(shadowTex, { color: 0x34432f, opacity: 0.3, depthTest: true, order: 0 });   // soft shadow on the page behind the bot
scene.add(shadow);

const marks = mkSprite(marksTexL, { color: 0x242723 });
marks.visible = false;
scene.add(marks);
const dizzyStars = [0, 1, 2].map(() => { const s = mkSprite(tex(who.fx.dizzy[0]), { depthTest: true, color: who.fx.dizzy[1] }); s.visible = false; scene.add(s); return s; });

/* ---------- particles + rings ---------- */
const particles = Array.from({ length: 64 }, () => { const s = mkSprite(starTex); s.visible = false; scene.add(s); return { s, age: 0, life: 0, vel: new V3(), size: 1, grav: 0, drag: 0, spin: 0, grow: 0 }; });
function spawn(map, x, y, z, vx, vy, life, size, o = {}) {
  const p = particles.find((q) => !q.s.visible) || particles[0];
  p.s.material.map = map; p.s.material.color.set(o.color ?? 0xb94628); p.s.position.set(x, y, z); p.vel.set(vx, vy, 0);
  p.age = 0; p.life = life; p.size = size; p.grav = o.grav ?? 0; p.drag = o.drag ?? 2.5; p.spin = o.spin ?? 0; p.grow = o.grow ?? 0;
  p.s.material.rotation = o.rot ?? 0; p.s.visible = true;
}
function burst(x, y, n, speed = 4.2) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.random() * 0.6, v = speed * (0.45 + Math.random() * 0.75);
    let pick = Math.random(), kind = who.fx.burst[0];
    for (const k of who.fx.burst) { if ((pick -= k[2]) < 0) { kind = k; break; } }
    const tumble = TUMBLES[kind[0]] ? 1 : 0.12;
    spawn(tex(kind[0]), x, y, 1.2, Math.cos(a) * v, Math.sin(a) * v, 0.5 + Math.random() * 0.45, 0.16 + Math.random() * 0.26, { grav: 3, drag: 3.2, spin: (Math.random() - 0.5) * 6 * tumble, rot: (Math.random() - 0.5) * TAU * tumble, color: kind[1] });
  }
}
// one shape drifting up and fading, like a thought
const float = (name, x, y, size, color) => spawn(tex(name), x, y, 1.4, (Math.random() - 0.5) * 0.3, 0.5 + Math.random() * 0.2, 2.1, size, { drag: 0.25, grow: 0.7, color });
const rings = Array.from({ length: 4 }, () => {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 80), new THREE.MeshBasicMaterial({ color: who.fx.ring, transparent: true, depthWrite: false, depthTest: false }));
  m.visible = false; m.renderOrder = 20; scene.add(m);
  return { m, age: 0 };
});
function ring(x, y) {
  const r = rings.find((q) => !q.m.visible) || rings[0];
  r.m.position.set(x, y, 1.1); r.age = 0; r.m.visible = true;
}

/* ---------- state ---------- */
const PAINTS = [0xb94628, 0x3f6fd9, 0xe2b23a, 0x4c9a6a, 0xd9609a];
const pointer = { ndc: new THREE.Vector2(), world: new V3(0, 0.6, 0), active: false, lastMove: -99, lastActive: 0 };
const S = {
  pos: ANCHOR.clone(), vel: new V3(),
  squash: 0, squashV: 0, hop: 0, hopV: 0, lean: 0,
  yaw: 0, pitch: 0, roll: 0, spinP: 1,
  expr: '', queue: [], pop: 1, popV: 0, blinkAt: 2.5, blinkP: 1,
  asleep: false, dizzyUntil: 0, pointUntil: 0, dashUntil: 0, side: 1,
  pokes: [], ballFlash: 0, marksAt: -9, marksSide: -1, nextZ: 0, appear: 1, baseScale: 1,
  gaze: null, chinUntil: 0, thinkUntil: 0, paint: PAINTS[0],
  walk: 0, turn: 0, turnTo: 0, turnUntil: 0
};
const tip = new V3(), tipV = new V3(), furP = new V3(), furV = new V3();
let tipReady = false;
const now = () => performance.now() / 1000;
const ray = new THREE.Raycaster();
const tmp = new V3(), tmp2 = new V3(), headW = new V3(), base = new V3(), ctrl = new V3(), restTip = new V3(), qW = new THREE.Quaternion();

const hitBot = () => { ray.setFromCamera(pointer.ndc, camera); return ray.intersectObjects(cores, false)[0]; };
const say = (...steps) => { let t = now(); S.queue = steps.map(([expr, dur]) => ({ expr, until: (t += dur) })); };
const showMarks = () => { S.marksAt = now(); S.marksSide = pointer.world.x > S.pos.x ? -1 : 1; };

/* ---------- speech: a small bubble beside the head ---------- */
const bubble = who.lines ? host.appendChild(Object.assign(document.createElement('div'), { className: 'bot-say' })) : null;
if (bubble) { bubble.innerHTML = '<span></span><svg aria-hidden="true"><path/><path/></svg>'; document.fonts?.load('16px "Playpen Sans"').catch(() => {});
  // the box is filled with the character's own coat: its body colour lifted towards the tip highlight, as the fur reads on screen
  bubble.style.setProperty('--bot-skin', `rgb(${who.fur[1].map((c, i) => Math.round((c + (who.fur[2][i] - c) * 0.55) * 255)).join(' ')})`);
}
// the outline is drawn fresh for every line: a rounded box walked in short, slightly unsteady strokes that overshoot where the pen ends
function penOutline(w, h, wobble) {
  const r = Math.min(16, h / 2.4), pts = [], jit = () => (Math.random() - 0.5) * wobble;
  const edge = (x0, y0, x1, y1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 22)); for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n + jit(), y0 + ((y1 - y0) * i) / n + jit()]); };
  const corner = (cx, cy, a0) => { for (let i = 0; i <= 3; i++) { const a = a0 + (i / 3) * Math.PI / 2; pts.push([cx + Math.cos(a) * r + jit() * 0.5, cy + Math.sin(a) * r + jit() * 0.5]); } };
  edge(r, 0, w - r, 0); corner(w - r, r, -Math.PI / 2);
  edge(w, r, w, h - r); corner(w - r, h - r, 0);
  edge(w - r, h, r, h); corner(r, h - r, Math.PI / 2);
  edge(0, h - r, 0, r); corner(r, r, Math.PI);
  pts.push([pts[0][0] + 9 + jit(), pts[0][1] + 1.5 + jit()]);            // the stroke runs a little past its own start
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) d += `Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1)} ${((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1)}`;
  return d;
}
let speakUntil = 0, lastLine = '', bubbleSide = -1;
function tell(line, side = -1) {
  if (!bubble) return;
  lastLine = line; bubbleSide = side > 0 ? 1 : -1;
  bubble.firstChild.textContent = line;
  const w = bubble.offsetWidth, h = bubble.offsetHeight, [ink, ghost] = bubble.lastChild.children;
  ink.setAttribute('d', penOutline(w, h, 2.6)); ghost.setAttribute('d', penOutline(w, h, 4.2));
  bubble.classList.toggle('is-right', side > 0);
  bubble.classList.add('is-on');
  speakUntil = now() + 1.7 + line.length * 0.05;
}
function speak(moment, chance = 1) {
  const pool = bubble && who.lines[moment];
  if (!pool || Math.random() > chance) return;
  let line = pool[Math.floor(Math.random() * pool.length)];
  if (line === lastLine) line = pool[(pool.indexOf(line) + 1) % pool.length];
  tell(line, bubbleSide);
}

function wake() {
  S.asleep = false;
  hero.classList.remove('bot-asleep');
  say(...who.react.wake);
  showMarks();
  if (!calm) S.hopV = 5.5 * M.hop;
  S.ballFlash = 1;
  speak('wake', 0.7);
}
function poke(point) {
  const t = now();
  S.pokes = S.pokes.filter((p) => t - p < 0.6 * M.pokes); S.pokes.push(t);
  S.squashV += 7.5 / M.weight; flashU.value = 0.3; S.ballFlash = 0.8;
  if (!calm) { specsS.joltV += 11; S.hopV += M.pokeHop; }
  S.gaze = null; S.chinUntil = S.thinkUntil = 0;
  tmp.copy(S.pos).sub(pointer.world).setZ(0);
  if (tmp.lengthSq() < 1e-4) tmp.set(0, -1, 0);
  S.vel.addScaledVector(tmp.normalize(), 3.2 / M.weight);
  tipV.addScaledVector(tmp, 7);
  if (S.pokes.length >= M.pokes && !calm) {
    S.pokes = []; S.dizzyUntil = t + 3; S.queue = [];
    burst(point.x, point.y, 16, 5.5);
    speak('dizzy');
  } else {
    say(...who.react.poke);
    if (!calm) burst(point.x, point.y, 7, 3.4);
    speak('poke', 0.8);
  }
}
function call(x, y) {
  const t = now();
  if (!calm && Math.abs(pointer.ndc.x) < 0.95 && Math.abs(pointer.ndc.y) < 0.95) { ring(x, y); burst(x, y, 10); }
  if (t < S.dizzyUntil) return;
  if (!calm) S.hopV = 8.5 * M.hop;
  S.ballFlash = 1;
  S.gaze = null; S.chinUntil = S.thinkUntil = 0;
  say(...who.react.call);
  showMarks();
  S.pointUntil = S.dashUntil = t + 1.7;
  if (!calm) arms.forEach((a) => (a.cheer = 1));
  speak('call', 0.8);
}

/* ---------- habits: what a character does when left to itself ---------- */
const CHIN = new V3(0.15, 0.62, 0.95), paintRGB = new V3();
let habitAt = now() + 2.5 + Math.random() * 5, dripAt = 0;
function habits(t, dt, s) {
  const q = who.quirk;
  if (!q && !bubble) return;
  if (q === 'paint') {                                   // the antenna tip is a brush that keeps changing colour
    S.paint = PAINTS[Math.floor(t / 2.8) % PAINTS.length];
    paintRGB.set((S.paint >> 16 & 255) / 255, (S.paint >> 8 & 255) / 255, (S.paint & 255) / 255);
    ballMat.uniforms.uLit.value.lerp(paintRGB, 1 - Math.exp(-dt * 4));
    halo.material.color.set(S.paint);
  }
  if (calm || S.asleep || t < S.dizzyUntil) return;
  if (q === 'trek') ANCHOR.x = Math.sin(t * 0.5) * 0.42;   // paces up and down
  if (t > dripAt) {
    if (q === 'lab') { dripAt = t + 0.45 + Math.random() * 0.6; spawn(tex('bubble'), tip.x + (Math.random() - 0.5) * 0.2 * s, tip.y + 0.15 * s, 1.3, (Math.random() - 0.5) * 0.25, 0.55 + Math.random() * 0.3, 1.7, (0.09 + Math.random() * 0.08) * s, { drag: 0.3, grow: 0.5, color: 0x2f8f78 }); }
    else if (q === 'paint') { dripAt = t + 1.3 + Math.random() * 1.8; spawn(tex('blob'), tip.x, tip.y - 0.16 * s, 1.3, 0, -0.3, 0.85, 0.1 * s, { grav: 7, drag: 0.2, color: S.paint }); }
    else if (q === 'ponder' && t < S.thinkUntil) { dripAt = t + 1.1; float(Math.random() < 0.65 ? '?' : '…', headW.x + Math.sign(S.yaw || 1) * 0.95 * s, headW.y + 0.9 * s, 0.3 * s, 0x6b4fa8); }
  }
  if (t < habitAt) return;
  if (S.queue.length || t < S.pointUntil || S.spinP < 1) { habitAt = t + 2; return; }
  habitAt = t + 9 + Math.random() * 8;
  if (q === 'tally') {                                   // pushes its glasses up and notes a figure
    specsS.joltV -= 8; say(['focus', 0.9]);
    float(['+', '%', '=', '7', '∑'][Math.floor(Math.random() * 5)], headW.x + 0.95 * s, headW.y + 0.75 * s, 0.3 * s, 0x2c4a9c);
  } else if (q === 'lab') {                              // has an idea
    say(['wow', 0.25], ['sparkle', 1.3]); S.hopV = 4.5 * M.hop; S.ballFlash = 1.5;
    float('bulb', headW.x - 0.2 * s, headW.y + 1.25 * s, 0.42 * s, 0xd89a1e);
  } else if (q === 'ponder') {                           // gazes off, hand on beard
    S.gaze = { from: t, until: t + 4.4, yaw: Math.random() < 0.5 ? -0.4 : 0.4, pitch: -0.36, sweep: 0 };
    S.chinUntil = S.thinkUntil = t + 4.4; dripAt = t + 0.9;
    say(['think', 4.4]);
  } else if (q === 'trek') {                             // scans the horizon
    S.gaze = { from: t, until: t + 2.3, yaw: 0.56, pitch: -0.05, sweep: 4.1 };
    say(['focus', 2.3], ['happy', 0.7]);
  } else if (q === 'paint') {                            // flicks the brush
    say(['wink', 1.2]); burst(tip.x, tip.y, 5, 2.2);
  }
  speak('idle', q ? 0.8 : 1);
}


/* ---------- input: page-wide pointer, mapped into the bot's canvas ---------- */
const lastClient = { x: 0, y: 0, has: false };
let hovering = false;
function project() {
  const r = host.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const nx = ((lastClient.x - r.left) / r.width) * 2 - 1, ny = -(((lastClient.y - r.top) / r.height) * 2 - 1);
  pointer.ndc.set(nx, ny);
  pointer.world.set(nx * (VIEW_H / 2) * camera.aspect, ny * (VIEW_H / 2), 0);
  pointer.active = true;
}
function setPointer(e) { lastClient.x = e.clientX; lastClient.y = e.clientY; lastClient.has = true; project(); }
const interactive = (el) => el instanceof Element && !!el.closest('a, button, input, textarea, select, label, summary, [role="button"]');

on(window, 'pointermove', (e) => {
  if (!raf) {                                   // not on screen: remember where the cursor is and skip the layout read and the raycast
    lastClient.x = e.clientX; lastClient.y = e.clientY; lastClient.has = true;
    pointer.lastMove = pointer.lastActive = now();
    if (S.asleep) wake();
    if (hovering) { hovering = false; hero.classList.toggle('bot-hover', false); }
    return;
  }
  const px = pointer.world.x, py = pointer.world.y, was = pointer.active;
  setPointer(e);
  if (!was || Math.hypot(pointer.world.x - px, pointer.world.y - py) > 0.004) {
    pointer.lastMove = pointer.lastActive = now();
    if (S.asleep) wake();
  }
  const over = !interactive(e.target) && !!hitBot();
  if (over !== hovering) { hovering = over; hero.classList.toggle('bot-hover', over); }
}, { passive: true });
on(window, 'scroll', () => { if (raf && lastClient.has) project(); }, { passive: true });
on(window, 'pointerdown', (e) => {
  if (e.button > 0) return;
  setPointer(e);
  pointer.lastActive = now();
  const asleep = S.asleep;
  if (asleep) wake();
  if (interactive(e.target)) return;
  const hit = hitBot();
  if (hit) poke(hit.point);
  else if (!asleep && hero.contains(e.target)) call(pointer.world.x, pointer.world.y);
}, { passive: true });
on(window, 'dblclick', (e) => {
  if (calm || interactive(e.target) || !hitBot()) return;
  if (S.spinP >= 1 && now() > S.dizzyUntil) { S.spinP = 0; arms.forEach((a) => (a.cheer = 1.6)); S.gaze = null; speak('spin', 0.8); }
});
on(document.documentElement, 'pointerleave', () => { pointer.active = false; });

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  const pr = Math.max(0.75, Math.min(devicePixelRatio || 1, MAX_DPR) * perf.quality);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (lastClient.has) project();
}
const resizeObs = new ResizeObserver(resize);
resizeObs.observe(host);
resize();

/* ---------- loop ---------- */
let last = now();
function frame() {
  raf = requestAnimationFrame(frame);
  const t = now(), raw = t - last, dt = Math.min(0.034, Math.max(0.001, raw));
  last = t;

  // if the fur is too heavy for this GPU, drop the render resolution a step until it runs smoothly
  if (perf.auto && S.appear >= 1 && raw < 0.25) {
    perf.acc += raw; perf.frames++;
    if (perf.acc >= 1.2) {
      if (perf.frames / perf.acc < 45 && perf.quality > 0.5) { perf.quality = Math.max(0.5, perf.quality - 0.125); resize(); }
      perf.acc = perf.frames = 0;
    }
  }
  if (who.directed && lastClient.has) project();   // its host moves under the cursor
  const C = pointer.world;
  const dizzy = t < S.dizzyUntil;
  if (!S.asleep && !dizzy && !S.walk && t - pointer.lastActive > M.sleepAfter) { S.asleep = true; S.nextZ = t + 0.6; hero.classList.add('bot-asleep'); speak('sleep', 0.7); }

  // stay in the artwork slot, leaning a little toward wherever the cursor is
  const dash = t < S.dashUntil, s0 = S.baseScale;
  let tx = ANCHOR.x, ty = ANCHOR.y;
  if (pointer.active && !S.asleep && !dizzy && !calm) {
    const dx = C.x - ANCHOR.x, dy = C.y - (ANCHOR.y + 1), d = Math.hypot(dx, dy);
    if (d > 0.001) {
      const pull = (dash ? M.dash : M.pull) * (1 - Math.exp(-d / 3));
      tx += (dx / d) * pull; ty += (dy / d) * pull * 0.6;
    }
  }
  const k = dash ? 62 : 30, c = 2 * Math.sqrt(k) * 0.6;
  S.vel.x += ((tx - S.pos.x) * k - S.vel.x * c) * dt;
  S.vel.y += ((ty - S.pos.y) * k - S.vel.y * c) * dt;
  S.pos.addScaledVector(S.vel, dt);

  // fur trails behind the motion and settles with a wobble
  tmp.set(-S.vel.x * 0.014, -S.vel.y * 0.014 - S.hopV * 0.01, 0);
  if (tmp.length() > 0.11) tmp.setLength(0.11);
  furV.x += ((tmp.x - furP.x) * 140 - furV.x * 9) * dt;
  furV.y += ((tmp.y - furP.y) * 140 - furV.y * 9) * dt;
  furP.addScaledVector(furV, dt);
  swayU.value.set(furP.x * s0, (furP.y - 0.03) * s0, 0);
  timeU.value = calm ? 0 : t;

  // jelly + hop springs
  S.squashV += (-230 * S.squash - 11 * S.squashV) * dt; S.squash += S.squashV * dt;
  const wasUp = S.hop > 0.02;
  S.hopV += (-120 * S.hop - 10 * S.hopV) * dt; S.hop += S.hopV * dt;
  if (wasUp && S.hop <= 0.02 && S.hopV < -1) S.squashV += 3;
  if (S.walk && !calm && S.hop < 0.03 && S.hopV < 0.5) S.hopV = 3.6;                                  // a walk is a run of small hops
  S.turn = damp(S.turn, S.walk ? S.walk * 0.4 : t < S.turnUntil ? S.turnTo : 0, 6, dt);             // turned the way it is going, or toward company
  S.lean = damp(S.lean, clamp(-S.vel.x * 0.05, -0.5, 0.5), 8, dt);
  if (S.spinP < 1) S.spinP = Math.min(1, S.spinP + dt / M.spin);
  S.appear = Math.min(1, S.appear + dt / 0.9);

  root.position.copy(S.pos);
  root.scale.setScalar(Math.max(0.001, s0 * easeOutBack(S.appear)));
  tilt.position.y = (calm ? 0 : Math.sin(t * (S.asleep ? 1.1 : 2.1 * M.tempo)) * 0.07 * M.bob) + S.hop;
  tilt.rotation.z = S.lean - S.walk * 0.08 + (calm ? 0 : Math.sin(t * 1.3) * 0.025) + (dizzy ? Math.sin(t * 4.2) * 0.16 : 0);
  tilt.rotation.x = clamp(S.vel.y * 0.018, -0.2, 0.2);
  const stretch = clamp(S.hopV * 0.014, -0.08, 0.14) + Math.sin(t * 2.1 + 1) * 0.012;
  squashG.scale.set(1 + S.squash * 0.55 - stretch * 0.5, 1 - S.squash + stretch, 1 + S.squash * 0.55 - stretch * 0.5);

  // head look
  headPivot.getWorldPosition(headW);
  const dxh = C.x - headW.x, dyh = C.y - headW.y, dHead = Math.hypot(dxh, dyh);
  let yawT = 0, pitchT = 0, rollT = 0;
  if (dizzy) { yawT = Math.cos(t * 6) * 0.3; pitchT = Math.sin(t * 6) * 0.2 + 0.05; rollT = Math.sin(t * 3) * 0.22; }
  else if (S.asleep) { yawT = 0.16; pitchT = 0.34; rollT = 0.14; }
  else if (S.gaze && t < S.gaze.until) { yawT = S.gaze.sweep ? S.gaze.yaw * Math.sin((t - S.gaze.from) * S.gaze.sweep) : S.gaze.yaw; pitchT = S.gaze.pitch; rollT = -yawT * 0.14; }
  else if (S.walk) { yawT = S.walk * 0.5; pitchT = 0.02; rollT = 0; }
  else if (pointer.active) {
    yawT = clamp(Math.atan2(dxh, 2.4) * 0.9, -0.58, 0.58);
    pitchT = clamp(-Math.atan2(dyh, 2.4) * 0.8, -0.5, 0.55);
    rollT = -yawT * 0.14;
  } else { yawT = Math.sin(t * 0.7) * 0.25; pitchT = Math.sin(t * 0.9) * 0.06; }
  const lookSpeed = S.asleep ? 2.5 : M.look;
  S.yaw = damp(S.yaw, yawT, lookSpeed, dt); S.pitch = damp(S.pitch, pitchT, lookSpeed, dt); S.roll = damp(S.roll, rollT, lookSpeed, dt);
  bodyYaw.rotation.y = S.yaw * 0.36 + S.turn + easeInOut(S.spinP) * TAU;
  headPivot.rotation.set(S.pitch, S.yaw * 0.52, S.roll - S.lean * 0.35);
  faceOffU.value.set(S.yaw * 0.22, -0.17 - S.pitch * 0.26);
  if (specs) {
    // they ride the eye line, jolt when the bot is poked, slip down its nose while it naps and go askew when it is dizzy
    specsS.slip = damp(specsS.slip, S.asleep ? 1 : 0, 2.2, dt);
    specsS.joltV += (-300 * specsS.jolt - 13 * specsS.joltV) * dt; specsS.jolt += specsS.joltV * dt;
    const lat = Math.asin(Math.sin(faceOffU.value.y + EYE_LAT) / Math.cos(EYE_LON));
    specs.rotation.set(-lat + specsS.slip * 0.15 - specsS.jolt * 0.1, faceOffU.value.x, specsS.slip * 0.09 + specsS.jolt * 0.06 + (dizzy ? Math.sin(t * 5.5) * 0.16 : 0));
  }
  if (faceG) faceG.rotation.set(-faceOffU.value.y, faceOffU.value.x, 0);

  // expression
  while (S.queue.length && S.queue[0].until < t) S.queue.shift();
  let expr = M.rest;
  if (dizzy) expr = 'dizzy';
  else if (S.queue.length) expr = S.queue[0].expr;
  else if (S.asleep) expr = 'sleep';
  else if (pointer.active && dHead > 1.15 * s0 && dHead < 4.5 * s0 && t - pointer.lastMove < 0.9) expr = M.track;
  let redraw = false;
  if (expr !== S.expr) { S.expr = expr; S.pop = 0.5; S.popV = 0; redraw = true; }
  if (Math.abs(1 - S.pop) > 0.002 || Math.abs(S.popV) > 0.02) {
    S.popV += (320 * (1 - S.pop) - 21 * S.popV) * dt; S.pop += S.popV * dt; redraw = true;
  }
  let blink = 0;
  if (expr === 'open') {
    if (t > S.blinkAt) { S.blinkP = 0; S.blinkAt = t + (Math.random() < 0.2 ? 0.28 : 1.8 + Math.random() * 3.2); }
    if (S.blinkP < 1) { S.blinkP = Math.min(1, S.blinkP + dt / 0.14); blink = Math.sin(Math.PI * S.blinkP); redraw = true; }
  }
  if (redraw || dizzy) drawFace(expr, S.pop, blink, t);

  // arms: the one nearest the cursor reaches out and points at it
  root.updateMatrixWorld(true);
  tmp.copy(C).setZ(0.9 * s0); bodyYaw.worldToLocal(tmp);
  if (Math.abs(tmp.x) > 0.25) S.side = Math.sign(tmp.x);
  const canPoint = pointer.active && !S.asleep && !dizzy && S.spinP >= 1;
  const pointing = canPoint && (t < S.pointUntil || (Math.hypot(C.x - S.pos.x, C.y - S.pos.y) < 3.6 * s0 && dHead > 1.2 * s0));
  for (const a of arms) {
    const chin = t < S.chinUntil && a.side > 0;            // a thinker's hand goes to its beard
    a.w = damp(a.w, chin || (pointing && a.side === S.side) ? 1 : 0, chin ? 4 : 10, dt);
    a.cheer = Math.max(0, a.cheer - dt * 1.5);
    tmp2.set(a.side * 0.5 - clamp(S.vel.x * 0.03, -0.4, 0.4), -1, 0.14).normalize();
    a.qRest.setFromUnitVectors(DOWN, tmp2);
    tmp2.copy(chin ? CHIN : tmp).sub(a.pivot.position).normalize();
    a.qAim.setFromUnitVectors(DOWN, tmp2);
    a.pivot.quaternion.copy(a.qRest).slerp(a.qCheer, clamp(a.cheer, 0, 1) * (1 - a.w)).slerp(a.qAim, a.w);
    a.pivot.scale.y = 1 + 0.26 * a.w + (a.w > 0.6 ? Math.sin(t * 7) * 0.03 : 0);
  }
  root.updateMatrixWorld(true);

  // antenna: a springy wire with a glowing tip, simulated in world space so it trails behind
  const s = root.scale.x;
  base.set(...who.antenna).applyMatrix4(headPivot.matrixWorld);
  headPivot.getWorldQuaternion(qW);
  restTip.set(S.asleep ? 0.68 : 0.36, S.asleep ? 0.42 : 0.8, 0).applyQuaternion(qW).multiplyScalar(s).add(base);
  restTip.x -= S.walk * 0.24 * s;
  if (!tipReady) { tip.copy(restTip); tipReady = S.appear >= 1; }
  tipV.x += ((restTip.x - tip.x) * 170 - tipV.x * 7.5) * dt;
  tipV.y += ((restTip.y - tip.y) * 170 - tipV.y * 7.5) * dt;
  tipV.z += ((restTip.z - tip.z) * 170 - tipV.z * 7.5) * dt;
  tip.addScaledVector(tipV, dt);
  tmp.copy(tip).sub(base).setLength(0.88 * s); tip.copy(base).add(tmp);
  ctrl.set(0, 0.52, 0).applyQuaternion(qW).multiplyScalar(s).add(base);
  const wire = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(base, ctrl, tip), 18, 0.026 * s, 6);
  if (antenna.geometry.index) {                    // same topology every frame: refill the buffers already on the GPU
    for (const name of ['position', 'normal']) { antenna.geometry.attributes[name].array.set(wire.attributes[name].array); antenna.geometry.attributes[name].needsUpdate = true; }
    wire.dispose();
  } else { antenna.geometry.dispose(); antenna.geometry = wire; }
  S.ballFlash = Math.max(0, S.ballFlash - dt * 1.8);
  const glow = (S.asleep ? 0.25 + Math.sin(t * 1.4) * 0.12 : 1 + Math.sin(t * 3.1) * 0.06) + S.ballFlash * 1.6;
  ball.position.copy(tip); ball.scale.setScalar(s * (1 + S.ballFlash * 0.25));
  ballMat.uniforms.uGlow.value = glow;
  halo.position.copy(tip); halo.scale.setScalar(s * (1.0 + glow * 0.5)); halo.material.opacity = clamp(glow * 0.26 - 0.04, 0, 0.7);
  flashU.value = Math.max(0, flashU.value - dt * 1.4);
  shadow.position.set(S.pos.x + 0.42 * s, S.pos.y - (0.55 + S.hop * 0.2) * s, -1.6);
  shadow.scale.set(3.4 * s, (3.9 + S.hop * 0.5) * s, 1);

  electrons.forEach((e, i) => e.rotation.set(i * 1.2 + t * (1.9 - i * 0.5), t * 1.3 * (1 - i), i * t * 2.1));
  habits(t, dt, s);
  if (bubble) {
    if (t > speakUntil) bubble.classList.remove('is-on');
    else {
      bubble.style.left = `${50 + ((headW.x + bubbleSide * 0.75 * s) / (VIEW_H * camera.aspect)) * 100}%`;
      bubble.style.top = `${50 - ((headW.y + 0.8 * s) / VIEW_H) * 100}%`;
    }
  }

  // excitement marks, dizzy stars, sleepy z's
  const ma = t - S.marksAt;
  marks.visible = ma >= 0 && ma < 0.95;
  if (marks.visible) {
    marks.material.map = S.marksSide < 0 ? marksTexL : marksTexR;
    marks.position.set(headW.x + S.marksSide * 1.0 * s, headW.y + (0.98 + ma * 0.12) * s, 1.4);
    marks.scale.setScalar(0.8 * s * easeOutBack(Math.min(1, ma / 0.2)));
    marks.material.opacity = ma < 0.6 ? 1 : 1 - (ma - 0.6) / 0.35;
  }
  dizzyStars.forEach((st, i) => {
    st.visible = dizzy;
    if (!dizzy) return;
    const a = t * 4.5 + (i / 3) * TAU;
    st.position.set(headW.x + Math.cos(a) * 0.95 * s, headW.y + (1.02 + Math.sin(a * 2) * 0.06) * s, headW.z + Math.sin(a) * 0.95 * s);
    st.scale.setScalar(0.34 * s); st.material.rotation = -t * 3;
    st.material.opacity = Math.min(1, (S.dizzyUntil - t) * 3);
  });
  if (S.asleep && t > S.nextZ) {
    S.nextZ = t + 1.25;
    spawn(zTex, headW.x + 0.85 * s, headW.y + 0.75 * s, 1.4, 0.32, 0.55, 2.3, 0.3 * s, { drag: 0.25, grow: 0.9, rot: -0.2, color: 0x686b62 });
  }
  for (const p of particles) {
    if (!p.s.visible) continue;
    p.age += dt;
    if (p.age >= p.life) { p.s.visible = false; continue; }
    const u = p.age / p.life;
    p.vel.multiplyScalar(Math.exp(-p.drag * dt)); p.vel.y -= p.grav * dt;
    p.s.position.addScaledVector(p.vel, dt);
    if (p.grow) p.s.position.x += Math.sin(p.age * 3) * 0.004;
    p.s.material.rotation += p.spin * dt;
    p.s.scale.setScalar(p.size * (1 + p.grow * u) * (p.grow ? 1 : 1 - u * 0.5));
    p.s.material.opacity = p.grow ? Math.sin(Math.PI * Math.min(1, u * 1.05)) : 1 - u * u;
  }
  for (const r of rings) {
    if (!r.m.visible) continue;
    r.age += dt;
    const u = r.age / 0.6;
    if (u >= 1) { r.m.visible = false; continue; }
    r.m.scale.setScalar(0.12 + (1 - Math.pow(1 - u, 3)) * 0.85);
    r.m.material.opacity = (1 - u) * 0.6;
  }

  renderer.render(scene, camera);
  if (!live) { live = true; slot.classList.add('bot-live'); }
}

/* ---------- only render while the hero is on screen and the tab is visible ---------- */
let raf = 0, onScreen = true, live = false, compiled = false;
function sync() {
  if (onScreen && !document.hidden && compiled) { if (!raf) { last = now(); if (lastClient.has) project(); raf = requestAnimationFrame(frame); } }
  else if (raf) { cancelAnimationFrame(raf); raf = 0; }
}
// build the shaders off the main thread before the first frame, in a task of their own, so neither the mount nor the first render stalls the page
const compileIdle = (window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1)))(() => {
  if (signal.signal.aborted) return;
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => { compiled = true; if (!signal.signal.aborted) sync(); });
}, { timeout: 300 });
const viewObs = new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); }, { rootMargin: '120px' });
viewObs.observe(host);
on(document, 'visibilitychange', sync);
sync();

/* ---------- stage directions, for a director that moves this bot's host around (troupe.js) ---------- */
const turnFor = (side, seconds) => { S.turnTo = side * 0.34; S.turnUntil = now() + seconds; S.gaze = { from: now(), until: now() + seconds, yaw: side * 0.5, pitch: 0, sweep: 0 }; };
const stop = () => teardown();
stop.actor = {
  get asleep() { return S.asleep; },
  get hovered() { return hovering; },
  get busy() { return S.asleep || now() < S.dizzyUntil || S.spinP < 1; },
  walk(dir) { S.walk = dir; pointer.lastActive = now(); if (dir) { S.gaze = null; S.chinUntil = S.thinkUntil = 0; } },   // -1 or 1 hops along turned that way; 0 stands
  face: turnFor,                                                                             // turn toward one side for some seconds
  emote(...steps) { say(...steps); },
  tell,
  speak,
  hop(v = 6) { if (!calm) S.hopV = v; },
  cheer(v = 1) { if (!calm) arms.forEach((a) => (a.cheer = v)); },
  nudge(v = 5) { S.squashV += v; flashU.value = 0.3; S.ballFlash = 0.8; if (!calm) specsS.joltV += 8; },
  sparkle(side, n = 8) { if (!calm) burst(S.pos.x + side * 1.55, S.pos.y + 0.9, n, 3); },
  wake() { pointer.lastActive = now(); if (S.asleep) wake(); },
  warm() { return renderer.compileAsync(scene, camera).catch(() => {}); },                   // build its shaders before it is first seen
  call() { call(pointer.world.x, pointer.world.y); }
};
return stop;

function teardown() {
  signal.abort();
  (window.cancelIdleCallback ?? clearTimeout)(compileIdle);
  resizeObs.disconnect();
  viewObs.disconnect();
  if (raf) cancelAnimationFrame(raf);
  raf = 0; onScreen = false;
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) {
      for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
      m.dispose();
    }
  });
  for (const t of Object.values(texCache)) t.dispose();
  renderer.dispose();
  renderer.domElement.remove();
  if (bubble) bubble.remove();
  slot.classList.remove('bot-live');
  hero.classList.remove('bot-hover', 'bot-asleep');
}
}
