/* Triple Labs hero bot: a fluffy three.js bot that lives in the hero artwork slot.
   It watches the cursor anywhere on the page, leans toward it, points when it is close,
   reacts to clicks in the hero, gets poked (and dizzy), twirls on double-click and naps when idle. */
import * as THREE from 'three';

/** Mounts the bot into the hero's `.hero-bot` element and returns a function that tears it down. */
export function mountHeroBot(host) {
const signal = new AbortController();
const on = (target, type, fn, opts = {}) => target.addEventListener(type, fn, { ...opts, signal: signal.signal });

const V3 = THREE.Vector3;
const { clamp, damp } = THREE.MathUtils;
const TAU = Math.PI * 2;
const easeOutBack = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const slot = host.closest('.hero-artwork') || host.parentElement;
const hero = host.closest('.hero') || document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const VIEW_H = 6.9;                 // world units across the canvas height; the canvas is 1.5x the artwork slot
const ANCHOR = new V3(0, -0.35, 0); // where the bot sits when nothing is happening
const SLEEP_AFTER = 9;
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
    else if (expr === 'dizzy') {
      c.rotate(t * 7);
      c.lineWidth = 6.5;
      for (let a = 0; a < Math.PI * 4.4; a += 0.22) { const r = 2 + a * 1.75; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.stroke();
    }
    c.restore();
  }
  c.save();
  c.translate(cx, my);
  c.scale(pop, pop);
  c.lineWidth = 8;
  c.beginPath();
  if (expr === 'happy') { c.arc(0, -6, 17, 0, Math.PI); c.closePath(); c.fill(); }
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
  'uniform float uFur; uniform float uHasFace; uniform vec2 uFaceOff; uniform vec3 uSway; uniform float uTime;',
  'varying vec3 vN; varying vec3 vV; varying vec3 vObj; varying vec3 vNo; varying float vShell;',
  'void main(){',
  '  float h = float(gl_InstanceID + FIRST) / float(SHELLS);',
  '  vShell = h; vObj = position; vNo = normal;',
  '  float fur = uFur;',
  '  if (uHasFace > 0.5) {',
  '    vec3 d = normalize(position);',
  '    float a = length(vec2(atan(d.x, d.z) - uFaceOff.x, (asin(d.y) - uFaceOff.y) * 1.35));',
  '    fur *= mix(0.14, 1.0, smoothstep(0.6, 1.15, a));',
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
  '  vec3 mid = vec3(0.73, 0.76, 0.735);',
  '  vec3 col = s < 0.5 ? mix(vec3(0.40, 0.45, 0.42), mid, s / 0.5) : mix(mid, vec3(1.0, 0.998, 0.985), min((s - 0.5) / 0.4, 1.0));',
  '  col = mix(col, col * vec3(0.80, 1.04, 1.03), pow(max(dot(N, normalize(vec3(0.8, -0.45, 0.35))), 0.0), 2.0) * 0.55 * (1.0 - s));',   // teal bounce from the lower right
  '  col = mix(col, col * vec3(1.10, 1.07, 0.82), pow(max(-N.y, 0.0), 2.0) * 0.5 * (1.0 - s));',                                          // pale-yellow bounce from below
  '  col = mix(col, vec3(1.0, 0.84, 0.78), min(uFlash * 1.6, 0.6));',                                  // a quick blush when poked
  '  col = mix(col, mix(vec3(0.141, 0.153, 0.137), vec3(1.0), glint), face);',
  '  gl_FragColor = vec4(col, alpha);',
  '}'
].join('\n');

const flashU = { value: 0 };
const faceOffU = { value: new THREE.Vector2(0, -0.17) };
const swayU = { value: new V3() };
const timeU = { value: 0 };
const cores = [];
function fuzzy(geo, o = {}) {
  const g = new THREE.Group();
  const uniforms = {
    uFur: { value: o.fur ?? 0.26 },
    uFreq: { value: o.freq ?? 50 },
    uAo: { value: new THREE.Vector2(...(o.ao ?? [0, 1])) },
    uAoMin: { value: o.aoMin ?? 1 },
    uFlash: flashU, uSway: swayU, uTime: timeU,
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

const armGeo = lathe([[0, -0.68], [0.13, -0.665], [0.21, -0.56], [0.215, -0.45], [0.18, -0.31], [0.16, -0.15], [0.15, 0], [0.1, 0.05], [0, 0.07]], 32);
const DOWN = new V3(0, -1, 0);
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
  uniforms: { uGlow: { value: 1 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
  fragmentShader: [
    'uniform float uGlow; varying vec3 vN; varying vec3 vV;',
    'void main(){',
    '  vec3 N = normalize(vN); vec3 V = normalize(vV); vec3 L = normalize(vec3(-0.5, 0.78, 0.55));',
    '  vec3 base = mix(vec3(0.80, 0.66, 0.58), vec3(0.725, 0.275, 0.157), clamp(uGlow, 0.0, 1.0));',
    '  vec3 col = base * mix(0.66, 1.14, dot(N, L) * 0.5 + 0.5) + vec3(1.0, 0.62, 0.4) * max(uGlow - 1.0, 0.0) * 0.3;',
    '  col += pow(max(dot(N, normalize(L + V)), 0.0), 36.0) * 0.5;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n')
});
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 24), ballMat);
scene.add(ball);
const mkSprite = (map, o = {}) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: o.color ?? 0xffffff, transparent: true, depthWrite: false, depthTest: o.depthTest ?? false, opacity: o.opacity ?? 1 }));
  s.renderOrder = o.order ?? 20;
  return s;
};
const halo = mkSprite(dotTex, { color: 0xd9703f });
scene.add(halo);
const shadow = mkSprite(shadowTex, { color: 0x34432f, opacity: 0.3, depthTest: true, order: 0 });   // soft shadow on the page behind the bot
scene.add(shadow);

const marks = mkSprite(marksTexL, { color: 0x242723 });
marks.visible = false;
scene.add(marks);
const dizzyStars = [0, 1, 2].map(() => { const s = mkSprite(starTex, { depthTest: true, color: 0xb94628 }); s.visible = false; scene.add(s); return s; });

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
    const star = Math.random() < 0.7;
    spawn(star ? starTex : dotTex, x, y, 1.2, Math.cos(a) * v, Math.sin(a) * v, 0.5 + Math.random() * 0.45, 0.16 + Math.random() * 0.26, { grav: 3, drag: 3.2, spin: (Math.random() - 0.5) * 6, rot: Math.random() * TAU, color: star ? 0xb94628 : 0x76966f });
  }
}
const rings = Array.from({ length: 4 }, () => {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 80), new THREE.MeshBasicMaterial({ color: 0xb94628, transparent: true, depthWrite: false, depthTest: false }));
  m.visible = false; m.renderOrder = 20; scene.add(m);
  return { m, age: 0 };
});
function ring(x, y) {
  const r = rings.find((q) => !q.m.visible) || rings[0];
  r.m.position.set(x, y, 1.1); r.age = 0; r.m.visible = true;
}

/* ---------- state ---------- */
const pointer = { ndc: new THREE.Vector2(), world: new V3(0, 0.6, 0), active: false, lastMove: -99, lastActive: 0 };
const S = {
  pos: ANCHOR.clone(), vel: new V3(),
  squash: 0, squashV: 0, hop: 0, hopV: 0, lean: 0,
  yaw: 0, pitch: 0, roll: 0, spinP: 1,
  expr: '', queue: [], pop: 1, popV: 0, blinkAt: 2.5, blinkP: 1,
  asleep: false, dizzyUntil: 0, pointUntil: 0, dashUntil: 0, side: 1,
  pokes: [], ballFlash: 0, marksAt: -9, marksSide: -1, nextZ: 0, appear: 1, baseScale: 1
};
const tip = new V3(), tipV = new V3(), furP = new V3(), furV = new V3();
let tipReady = false;
const now = () => performance.now() / 1000;
const ray = new THREE.Raycaster();
const tmp = new V3(), tmp2 = new V3(), headW = new V3(), base = new V3(), ctrl = new V3(), restTip = new V3(), qW = new THREE.Quaternion();

const hitBot = () => { ray.setFromCamera(pointer.ndc, camera); return ray.intersectObjects(cores, false)[0]; };
const say = (...steps) => { let t = now(); S.queue = steps.map(([expr, dur]) => ({ expr, until: (t += dur) })); };
const showMarks = () => { S.marksAt = now(); S.marksSide = pointer.world.x > S.pos.x ? -1 : 1; };

function wake() {
  S.asleep = false;
  hero.classList.remove('bot-asleep');
  say(['wow', 0.55]);
  showMarks();
  if (!calm) S.hopV = 5.5;
  S.ballFlash = 1;
}
function poke(point) {
  const t = now();
  S.pokes = S.pokes.filter((p) => t - p < 2.4); S.pokes.push(t);
  S.squashV += 7.5; flashU.value = 0.3; S.ballFlash = 0.8;
  tmp.copy(S.pos).sub(pointer.world).setZ(0);
  if (tmp.lengthSq() < 1e-4) tmp.set(0, -1, 0);
  S.vel.addScaledVector(tmp.normalize(), 3.2);
  tipV.addScaledVector(tmp, 7);
  if (S.pokes.length >= 4 && !calm) {
    S.pokes = []; S.dizzyUntil = t + 3; S.queue = [];
    burst(point.x, point.y, 16, 5.5);
  } else {
    say(['poke', 0.7]);
    if (!calm) burst(point.x, point.y, 7, 3.4);
  }
}
function call(x, y) {
  const t = now();
  if (!calm && Math.abs(pointer.ndc.x) < 0.95 && Math.abs(pointer.ndc.y) < 0.95) { ring(x, y); burst(x, y, 10); }
  if (t < S.dizzyUntil) return;
  if (!calm) S.hopV = 8.5;
  S.ballFlash = 1;
  say(['wow', 0.16], ['happy', 1.15]);
  showMarks();
  S.pointUntil = S.dashUntil = t + 1.7;
  if (!calm) arms.forEach((a) => (a.cheer = 1));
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
  const px = pointer.world.x, py = pointer.world.y, was = pointer.active;
  setPointer(e);
  if (!was || Math.hypot(pointer.world.x - px, pointer.world.y - py) > 0.004) {
    pointer.lastMove = pointer.lastActive = now();
    if (S.asleep) wake();
  }
  const over = !interactive(e.target) && !!hitBot();
  if (over !== hovering) { hovering = over; hero.classList.toggle('bot-hover', over); }
}, { passive: true });
on(window, 'scroll', () => { if (lastClient.has) project(); }, { passive: true });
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
  if (S.spinP >= 1 && now() > S.dizzyUntil) { S.spinP = 0; arms.forEach((a) => (a.cheer = 1.6)); }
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
  const C = pointer.world;
  const dizzy = t < S.dizzyUntil;
  if (!S.asleep && !dizzy && t - pointer.lastActive > SLEEP_AFTER) { S.asleep = true; S.nextZ = t + 0.6; hero.classList.add('bot-asleep'); }

  // stay in the artwork slot, leaning a little toward wherever the cursor is
  const dash = t < S.dashUntil, s0 = S.baseScale;
  let tx = ANCHOR.x, ty = ANCHOR.y;
  if (pointer.active && !S.asleep && !dizzy && !calm) {
    const dx = C.x - ANCHOR.x, dy = C.y - (ANCHOR.y + 1), d = Math.hypot(dx, dy);
    if (d > 0.001) {
      const pull = (dash ? 0.75 : 0.45) * (1 - Math.exp(-d / 3));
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
  S.lean = damp(S.lean, clamp(-S.vel.x * 0.05, -0.5, 0.5), 8, dt);
  if (S.spinP < 1) S.spinP = Math.min(1, S.spinP + dt / 0.75);
  S.appear = Math.min(1, S.appear + dt / 0.9);

  root.position.copy(S.pos);
  root.scale.setScalar(Math.max(0.001, s0 * easeOutBack(S.appear)));
  tilt.position.y = (calm ? 0 : Math.sin(t * (S.asleep ? 1.1 : 2.1)) * 0.07) + S.hop;
  tilt.rotation.z = S.lean + (calm ? 0 : Math.sin(t * 1.3) * 0.025) + (dizzy ? Math.sin(t * 4.2) * 0.16 : 0);
  tilt.rotation.x = clamp(S.vel.y * 0.018, -0.2, 0.2);
  const stretch = clamp(S.hopV * 0.014, -0.08, 0.14) + Math.sin(t * 2.1 + 1) * 0.012;
  squashG.scale.set(1 + S.squash * 0.55 - stretch * 0.5, 1 - S.squash + stretch, 1 + S.squash * 0.55 - stretch * 0.5);

  // head look
  headPivot.getWorldPosition(headW);
  const dxh = C.x - headW.x, dyh = C.y - headW.y, dHead = Math.hypot(dxh, dyh);
  let yawT = 0, pitchT = 0, rollT = 0;
  if (dizzy) { yawT = Math.cos(t * 6) * 0.3; pitchT = Math.sin(t * 6) * 0.2 + 0.05; rollT = Math.sin(t * 3) * 0.22; }
  else if (S.asleep) { yawT = 0.16; pitchT = 0.34; rollT = 0.14; }
  else if (pointer.active) {
    yawT = clamp(Math.atan2(dxh, 2.4) * 0.9, -0.58, 0.58);
    pitchT = clamp(-Math.atan2(dyh, 2.4) * 0.8, -0.5, 0.55);
    rollT = -yawT * 0.14;
  } else { yawT = Math.sin(t * 0.7) * 0.25; pitchT = Math.sin(t * 0.9) * 0.06; }
  const lookSpeed = S.asleep ? 2.5 : 9;
  S.yaw = damp(S.yaw, yawT, lookSpeed, dt); S.pitch = damp(S.pitch, pitchT, lookSpeed, dt); S.roll = damp(S.roll, rollT, lookSpeed, dt);
  bodyYaw.rotation.y = S.yaw * 0.36 + easeInOut(S.spinP) * TAU;
  headPivot.rotation.set(S.pitch, S.yaw * 0.52, S.roll - S.lean * 0.35);
  faceOffU.value.set(S.yaw * 0.22, -0.17 - S.pitch * 0.26);

  // expression
  while (S.queue.length && S.queue[0].until < t) S.queue.shift();
  let expr = 'open';
  if (dizzy) expr = 'dizzy';
  else if (S.queue.length) expr = S.queue[0].expr;
  else if (S.asleep) expr = 'sleep';
  else if (pointer.active && dHead > 1.15 * s0 && dHead < 4.5 * s0 && t - pointer.lastMove < 0.9) expr = 'focus';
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
    a.w = damp(a.w, pointing && a.side === S.side ? 1 : 0, 10, dt);
    a.cheer = Math.max(0, a.cheer - dt * 1.5);
    tmp2.set(a.side * 0.5 - clamp(S.vel.x * 0.03, -0.4, 0.4), -1, 0.14).normalize();
    a.qRest.setFromUnitVectors(DOWN, tmp2);
    tmp2.copy(tmp).sub(a.pivot.position).normalize();
    a.qAim.setFromUnitVectors(DOWN, tmp2);
    a.pivot.quaternion.copy(a.qRest).slerp(a.qCheer, clamp(a.cheer, 0, 1) * (1 - a.w)).slerp(a.qAim, a.w);
    a.pivot.scale.y = 1 + 0.26 * a.w + (a.w > 0.6 ? Math.sin(t * 7) * 0.03 : 0);
  }
  root.updateMatrixWorld(true);

  // antenna: a springy wire with a glowing tip, simulated in world space so it trails behind
  const s = root.scale.x;
  base.set(0.2, 0.84, 0).applyMatrix4(headPivot.matrixWorld);
  headPivot.getWorldQuaternion(qW);
  restTip.set(S.asleep ? 0.68 : 0.36, S.asleep ? 0.42 : 0.8, 0).applyQuaternion(qW).multiplyScalar(s).add(base);
  if (!tipReady) { tip.copy(restTip); tipReady = S.appear >= 1; }
  tipV.x += ((restTip.x - tip.x) * 170 - tipV.x * 7.5) * dt;
  tipV.y += ((restTip.y - tip.y) * 170 - tipV.y * 7.5) * dt;
  tipV.z += ((restTip.z - tip.z) * 170 - tipV.z * 7.5) * dt;
  tip.addScaledVector(tipV, dt);
  tmp.copy(tip).sub(base).setLength(0.88 * s); tip.copy(base).add(tmp);
  ctrl.set(0, 0.52, 0).applyQuaternion(qW).multiplyScalar(s).add(base);
  antenna.geometry.dispose();
  antenna.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(base, ctrl, tip), 18, 0.026 * s, 6);
  S.ballFlash = Math.max(0, S.ballFlash - dt * 1.8);
  const glow = (S.asleep ? 0.25 + Math.sin(t * 1.4) * 0.12 : 1 + Math.sin(t * 3.1) * 0.06) + S.ballFlash * 1.6;
  ball.position.copy(tip); ball.scale.setScalar(s * (1 + S.ballFlash * 0.25));
  ballMat.uniforms.uGlow.value = glow;
  halo.position.copy(tip); halo.scale.setScalar(s * (1.0 + glow * 0.5)); halo.material.opacity = clamp(glow * 0.26 - 0.04, 0, 0.7);
  flashU.value = Math.max(0, flashU.value - dt * 1.4);
  shadow.position.set(S.pos.x + 0.42 * s, S.pos.y - (0.55 + S.hop * 0.2) * s, -1.6);
  shadow.scale.set(3.4 * s, (3.9 + S.hop * 0.5) * s, 1);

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
let raf = 0, onScreen = true, live = false;
function sync() {
  if (onScreen && !document.hidden) { if (!raf) { last = now(); raf = requestAnimationFrame(frame); } }
  else if (raf) { cancelAnimationFrame(raf); raf = 0; }
}
const viewObs = new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); }, { rootMargin: '120px' });
viewObs.observe(host);
on(document, 'visibilitychange', sync);
sync();

return () => {
  signal.abort();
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
  renderer.dispose();
  renderer.domElement.remove();
  slot.classList.remove('bot-live');
  hero.classList.remove('bot-hover', 'bot-asleep');
};
}
