/*
 * Interactive 3D hero: a bridge-type coordinate measuring machine probing a machined part.
 *
 * Built entirely from procedural geometry (no model files, no network requests) so it works
 * under the site's strict Content-Security-Policy. Loaded on demand by components/Hero3D.tsx,
 * never during prerendering.
 *
 * Machine axes follow CMM convention mapped onto three.js space:
 *   CMM X (along the bridge beam)  -> three x
 *   CMM Y (bridge travel)          -> three z
 *   CMM Z (ram, vertical)          -> three y
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type HeroHud = { x: HTMLElement; y: HTMLElement; z: HTMLElement; status: HTMLElement };
export type HeroSceneOptions = {
  canvas: HTMLCanvasElement;
  /** The hero section: used for sizing, pointer parallax and visibility. */
  host: HTMLElement;
  hud?: HeroHud;
  /** Drag to rotate. */
  interactive: boolean;
  /** Frame the whole machine in a standalone panel, independent of hero copy and scroll. */
  centered?: boolean;
  /** Phones and small tablets: lower resolution, no shadow maps, fewer scan points. */
  lite: boolean;
  onReady?: () => void;
  onFirstInteraction?: () => void;
};

const ORANGE = 0xf15637;
const BALL_R = 0.055;          // ruby ball radius
const TIP_OFFSET = 1.63;       // ram bottom -> ball centre
const PLATE_TOP = 0.6;
const BORE = new THREE.Vector3(-0.45, 0, 0);
const BORE_R = 0.3;
const BLOCK = { x: 0.82, w: 0.9, h: 0.48, d: 1.25 };
const BLOCK_TOP = PLATE_TOP + BLOCK.h;
const BLOCK_FACE_X = BLOCK.x + BLOCK.w / 2;
const SAFE_Y = 1.78;
const HOME = new THREE.Vector3(2.05, 2.25, 2.4);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/* ------------------------------------------------------------------ textures */
function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function graniteTexture() {
  const t = canvasTexture(256, 256, g => {
    g.fillStyle = '#2a2f38'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const v = Math.random();
      g.fillStyle = v < 0.55 ? 'rgba(8,10,14,.55)' : v < 0.9 ? 'rgba(86,94,108,.42)' : 'rgba(214,219,226,.32)';
      const s = Math.random() * 1.7 + 0.4;
      g.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.4, 3);
  t.anisotropy = 4;
  return t;
}

function fixtureTexture() {
  return canvasTexture(512, 368, g => {
    g.fillStyle = '#344151'; g.fillRect(0, 0, 512, 368);
    for (let y = 22; y < 368; y += 30) for (let x = 22; x < 512; x += 30) {
      g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.fillStyle = '#080b11'; g.fill();
      g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.strokeStyle = 'rgba(255,255,255,.26)'; g.lineWidth = 1.6; g.stroke();
    }
    // The workpiece stays fixed on the plate even when real-time shadows are off.
    g.shadowColor = '#030912'; g.shadowBlur = 32;
    g.fillStyle = '#080d15'; g.fillRect(72, 60, 368, 248);
  });
}

function cabinetTexture() {
  return canvasTexture(384, 128, g => {
    // Recessed access panels and the overhang of the granite bed.
    const paint = g.createLinearGradient(0, 0, 0, 128);
    paint.addColorStop(0, '#101621'); paint.addColorStop(0.35, '#3b4656'); paint.addColorStop(1, '#202b3b');
    g.fillStyle = paint; g.fillRect(0, 0, 384, 128);
    for (const x of [20, 192, 364]) {
      g.fillStyle = '#0c111b'; g.fillRect(x, 4, 2, 120);
      g.fillStyle = '#465468'; g.fillRect(x + 2, 4, 1, 120);
    }
    g.fillStyle = '#0c111b';
    for (let y = 66; y <= 96; y += 6) g.fillRect(284, y, 56, 3);
    g.fillStyle = '#101621'; g.fillRect(40, 31, 108, 24);
    g.fillStyle = '#8397ac'; g.fillRect(44, 36, 58, 3); g.fillRect(44, 43, 38, 3);
    g.fillStyle = '#f15223'; g.fillRect(124, 36, 18, 6);
  });
}

function housingTexture() {
  return canvasTexture(8, 128, g => {
    // Soft occlusion at the ends where the housings meet the bridge and pads.
    const paint = g.createLinearGradient(0, 0, 0, 128);
    paint.addColorStop(0, '#4d5462'); paint.addColorStop(0.09, '#cedcea');
    paint.addColorStop(0.35, '#f8fbff'); paint.addColorStop(0.7, '#e8eff8');
    paint.addColorStop(0.98, '#abb8ca'); paint.addColorStop(1, '#596377');
    g.fillStyle = paint; g.fillRect(0, 0, 8, 128);
  });
}

function glowTexture() {
  return canvasTexture(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
}

function shadowTexture() {
  return canvasTexture(128, 128, g => {
    // A rectangular contact patch follows the footprint, including the corners.
    g.shadowColor = '#000'; g.shadowBlur = 16;
    g.fillStyle = '#000'; g.fillRect(28, 28, 72, 72);
  });
}

/* ------------------------------------------------------------------ geometry helpers */
function rbox(w: number, h: number, d: number, material: THREE.Material, r = 0.04) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

function cylinder(r: number, h: number, material: THREE.Material, seg = 32) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

/** Tapered bridge leg: trapezoid profile extruded front-to-back. */
function legGeometry(bottom: number, top: number, height: number, depth: number) {
  const s = new THREE.Shape();
  s.moveTo(-bottom / 2, 0); s.lineTo(bottom / 2, 0); s.lineTo(top / 2, height); s.lineTo(-top / 2, height); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  const { uv, position } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / height);
  return g;
}

/** Machined base plate with four through-holes, lying flat with its underside at y = 0. */
function plateGeometry(w: number, d: number, thickness: number, holes: [number, number][]) {
  const s = new THREE.Shape();
  const x0 = -w / 2, y0 = -d / 2, c = 0.14;
  s.moveTo(x0 + c, y0); s.lineTo(x0 + w - c, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + c);
  s.lineTo(x0 + w, y0 + d - c); s.quadraticCurveTo(x0 + w, y0 + d, x0 + w - c, y0 + d);
  s.lineTo(x0 + c, y0 + d); s.quadraticCurveTo(x0, y0 + d, x0, y0 + d - c);
  s.lineTo(x0, y0 + c); s.quadraticCurveTo(x0, y0, x0 + c, y0);
  for (const [hx, hz] of holes) { const p = new THREE.Path(); p.absarc(hx, -hz, 0.11, 0, Math.PI * 2, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thickness - 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 28 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.02, 0);
  return g;
}

/* ------------------------------------------------------------------ shaders */
const gridMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uOpacity: { value: 1 } },
  vertexShader: 'varying vec3 vLocal; void main(){ vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    varying vec3 vLocal; uniform float uOpacity;
    float gridLine(vec2 c){ vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c); return 1.0 - min(min(g.x, g.y), 1.0); }
    void main(){
      vec2 p = vLocal.xz;
      float minor = gridLine(p);
      float major = gridLine(p / 4.0);
      float fade = 1.0 - smoothstep(5.0, 23.0, length(p));
      vec3 col = mix(vec3(0.33, 0.43, 0.60), vec3(0.95, 0.42, 0.30), major);
      float a = max(minor * 0.16, major * 0.42) * fade * uOpacity;
      if (a < 0.004) discard;
      gl_FragColor = vec4(col, a);
    }`,
});

const cloudMaterial = (pixelRatio: number) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uScan: { value: -9 }, uFade: { value: 0 }, uSize: { value: 2.3 }, uPixelRatio: { value: pixelRatio } },
  vertexShader: `
    uniform float uScan; uniform float uFade; uniform float uSize; uniform float uPixelRatio;
    attribute float aRand; varying float vAlpha; varying float vHeat;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float passed = step(position.x, uScan);
      vHeat = passed * (1.0 - smoothstep(0.0, 0.55, uScan - position.x));
      vAlpha = passed * uFade * (0.5 + 0.5 * aRand);
      gl_PointSize = uSize * uPixelRatio * (1.0 + vHeat * 1.4) * (14.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying float vAlpha; varying float vHeat;
    void main(){
      float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
      float soft = 1.0 - smoothstep(0.2, 0.5, d);
      gl_FragColor = vec4(mix(vec3(0.55, 0.78, 1.0), vec3(1.0, 0.47, 0.30), vHeat), vAlpha * soft);
    }`,
});

const laserMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uOpacity: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    varying vec2 vUv; uniform float uOpacity;
    void main(){
      float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
      float fall = mix(1.0, 0.35, vUv.y);
      gl_FragColor = vec4(1.0, 0.36, 0.2, uOpacity * edge * fall * 0.5);
    }`,
});

/* ------------------------------------------------------------------ probing plan */
type Contact = { p: THREE.Vector3; n: THREE.Vector3; feature: 'A' | 'B' | 'C' };
type Step = { to: THREE.Vector3; speed: number; touch?: number; event?: string; hold?: number };

function contacts(): Contact[] {
  const up = new THREE.Vector3(0, 1, 0);
  const list: Contact[] = [
    { p: new THREE.Vector3(-1.22, PLATE_TOP, 0), n: up, feature: 'A' },
    { p: new THREE.Vector3(-0.45, PLATE_TOP, -0.8), n: up, feature: 'A' },
    { p: new THREE.Vector3(0.82, PLATE_TOP, -0.8), n: up, feature: 'A' },
    { p: new THREE.Vector3(0.82, PLATE_TOP, 0.8), n: up, feature: 'A' },
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    list.push({ p: new THREE.Vector3(BORE.x, 1.0, BORE.z).addScaledVector(dir, BORE_R), n: dir.clone().negate(), feature: 'B' });
  }
  const side = new THREE.Vector3(1, 0, 0);
  for (const [y, z] of [[0.86, -0.4], [0.86, 0.4], [0.98, 0]]) list.push({ p: new THREE.Vector3(BLOCK_FACE_X, y, z), n: side, feature: 'C' });
  return list;
}

function planSteps(points: Contact[]): Step[] {
  const RAPID = 2.7, APPROACH = 1.25, PROBE = 0.42;
  const steps: Step[] = [];
  let cur = HOME.clone();
  const go = (to: THREE.Vector3, speed: number, extra: Partial<Step> = {}) => { steps.push({ to: to.clone(), speed, ...extra }); cur = to.clone(); };
  const travel = (to: THREE.Vector3) => {
    if (cur.y < SAFE_Y - 0.01) go(new THREE.Vector3(cur.x, SAFE_Y, cur.z), APPROACH);
    go(new THREE.Vector3(to.x, SAFE_Y, to.z), RAPID);
    go(to, APPROACH);
  };
  const boreCentre = new THREE.Vector3(BORE.x, 1.0, BORE.z);
  points.forEach((c, i) => {
    const centre = c.p.clone().addScaledVector(c.n, BALL_R);
    if (c.feature === 'B') {
      if (points[i - 1]?.feature !== 'B') travel(boreCentre);
      go(centre, PROBE, { touch: i });
      go(boreCentre, APPROACH);
      if (points[i + 1]?.feature !== 'B') { go(new THREE.Vector3(BORE.x, SAFE_Y, BORE.z), APPROACH); steps.push({ to: cur.clone(), speed: 1, event: 'fitB', hold: 1.3 }); }
      return;
    }
    const approach = centre.clone().addScaledVector(c.n, 0.3);
    if (c.feature === 'C' && points[i - 1]?.feature === 'C') go(approach, APPROACH); else travel(approach);
    go(centre, PROBE, { touch: i });
    go(approach, APPROACH);
    if (points[i + 1]?.feature !== c.feature) steps.push({ to: cur.clone(), speed: 1, event: `fit${c.feature}`, hold: 1.3 });
  });
  // Optical pass: lift, sweep a laser line across the part, then park.
  travel(new THREE.Vector3(-1.75, 2.05, 0));
  steps.push({ to: cur.clone(), speed: 1, event: 'scanStart', hold: 0.15 });
  go(new THREE.Vector3(1.75, 2.05, 0), 1.0);
  steps.push({ to: cur.clone(), speed: 1, event: 'scanEnd', hold: 0.2 });
  go(new THREE.Vector3(HOME.x, SAFE_Y + 0.4, HOME.z), RAPID);
  go(HOME, APPROACH);
  steps.push({ to: cur.clone(), speed: 1, event: 'reset', hold: 2.2 });
  return steps;
}

/* ------------------------------------------------------------------ scene */
export function mountHeroScene(opts: HeroSceneOptions): () => void {
  const { canvas, host, hud, interactive, lite, centered = false } = opts;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return () => {};
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 1.75);
  renderer.setPixelRatio(pixelRatio);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = pmrem.fromScene(room, 0.04).texture;
  scene.environment = envMap;
  scene.environmentIntensity = 0.72;

  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 200);
  const target = new THREE.Vector3(0, 1.55, 0);
  camera.position.set(11.4, 9.2, 13.4);

  /* lights */
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0a0f18, 0.45));
  // Rake light across the front to distinguish the beam and column faces.
  const key = new THREE.DirectionalLight(0xfff8f2, 3.3);
  key.position.set(-3, 11, 9);
  key.castShadow = !lite;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 7, bottom: -6.5, near: 1, far: 40 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffdfc8, 0.85);
  rim.position.set(-11, 4, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9db8ff, 0.6);
  fill.position.set(10, 3, 2);
  scene.add(fill);
  const back = new THREE.DirectionalLight(0x87baff, 1.15);
  back.position.set(4, 4, -10);
  scene.add(back);

  /* materials */
  const textures = [graniteTexture(), fixtureTexture(), shadowTexture(), glowTexture(), cabinetTexture(), housingTexture()];
  const [graniteTex, fixtureTex, shadowTex, glowTex, cabinetTex, housingTex] = textures;
  const glowMaterial = (opacity: number) => new THREE.SpriteMaterial({ map: glowTex, color: 0xff6a45, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const mat = {
    granite: new THREE.MeshStandardMaterial({ map: graniteTex, color: 0xc8d9ef, roughness: 0.55, metalness: 0.02 }),
    stand: new THREE.MeshStandardMaterial({ map: cabinetTex, roughness: 0.58, metalness: 0.25 }),
    alu: new THREE.MeshStandardMaterial({ map: housingTex, color: 0xd9e2ee, roughness: 0.27, metalness: 0.58 }),
    aluLight: new THREE.MeshStandardMaterial({ color: 0xf0f4fa, roughness: 0.24, metalness: 0.46 }),
    aluDark: new THREE.MeshStandardMaterial({ color: 0x63748c, roughness: 0.32, metalness: 0.86 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.22, metalness: 0.04 }),
    black: new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.42, metalness: 0.55 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.1, metalness: 1 }),
    accent: new THREE.MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.16, roughness: 0.4, metalness: 0.2 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xff6a4a, toneMapped: false }),
    ruby: new THREE.MeshStandardMaterial({ color: 0xff2f55, emissive: 0xff1f45, emissiveIntensity: 0.8, roughness: 0.08, metalness: 0.1 }),
    part: new THREE.MeshStandardMaterial({ color: 0xc8d1dc, roughness: 0.2, metalness: 0.84 }),
    partInner: new THREE.MeshStandardMaterial({ color: 0xb9c5d4, roughness: 0.22, metalness: 0.86, side: THREE.DoubleSide }),
    fixture: new THREE.MeshStandardMaterial({ color: 0xd6dfeb, map: fixtureTex, roughness: 0.55, metalness: 0.45 }),
  };

  /* scene graph */
  const world = new THREE.Group();
  const stage = new THREE.Group();
  world.add(stage);
  scene.add(world);

  const grid = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), gridMaterial());
  grid.position.y = -2.76;
  grid.renderOrder = -1;
  stage.add(grid);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(11, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.85 }));
  blob.position.y = -2.745;
  stage.add(blob);

  // Stand, granite table, guideway
  const stand = rbox(5.8, 1.83, 7.6, mat.stand, 0.06);
  stand.position.y = -1.715;
  stage.add(stand);
  for (const [x, z] of [[-2.55, -3.45], [2.55, -3.45], [-2.55, 3.45], [2.55, 3.45]]) {
    const foot = rbox(0.5, 0.12, 0.5, mat.black, 0.03);
    foot.position.set(x, -2.69, z);
    stage.add(foot);
  }
  const table = rbox(6.6, 0.8, 8.4, mat.granite, 0.05);
  table.position.y = -0.4;
  stage.add(table);
  const rail = rbox(0.13, 0.13, 8.2, mat.chrome, 0.02);
  rail.position.set(3.14, 0.065, 0);
  stage.add(rail);

  // Modular fixture plate, locating pins and clamps
  const fixturePlate = rbox(3.9, 0.08, 2.8, mat.fixture, 0.02);
  fixturePlate.position.y = 0.04;
  const fixtureShadow = blob.clone();
  fixtureShadow.scale.set(0.63, 1, 0.38);
  fixtureShadow.position.y = 0.003;
  stage.add(fixturePlate, fixtureShadow);
  const holes: [number, number][] = [[-1.15, -0.72], [1.15, -0.72], [-1.15, 0.72], [1.15, 0.72]];
  for (const [x, z] of holes) {
    const pin = cylinder(0.085, 0.66, mat.black, 24);
    pin.position.set(x, 0.41, z);
    const cap = cylinder(0.1, 0.06, mat.accent, 24);
    cap.position.set(x, 0.75, z);
    stage.add(pin, cap);
  }
  for (const z of [-1.18, 1.18]) {
    const arm = rbox(0.9, 0.12, 0.26, mat.black, 0.03);
    arm.position.set(-0.45, 0.68, z);
    const post = cylinder(0.07, 0.6, mat.chrome, 20);
    post.position.set(-0.85, 0.38, z);
    const knob = cylinder(0.11, 0.14, mat.accent, 24);
    knob.position.set(-0.85, 0.83, z);
    stage.add(arm, post, knob);
  }

  // Workpiece: plate + bored boss + machined pad
  const part = new THREE.Group();
  const plate = new THREE.Mesh(plateGeometry(2.8, 1.9, 0.34, holes), mat.part);
  plate.castShadow = plate.receiveShadow = true;
  plate.position.y = PLATE_TOP - 0.34;
  const bossProfile = [[0.3, 0.0], [0.56, 0.0], [0.56, 0.62], [0.53, 0.66], [0.33, 0.66], [0.3, 0.63], [0.3, 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
  const boss = new THREE.Mesh(new THREE.LatheGeometry(bossProfile, 56), mat.partInner);
  boss.castShadow = boss.receiveShadow = true;
  boss.position.set(BORE.x, PLATE_TOP, BORE.z);
  const boreFloor = new THREE.Mesh(new THREE.CircleGeometry(BORE_R, 40).rotateX(-Math.PI / 2), mat.black);
  boreFloor.position.set(BORE.x, PLATE_TOP + 0.005, BORE.z);
  const block = rbox(BLOCK.w, BLOCK.h, BLOCK.d, mat.part, 0.03);
  block.position.set(BLOCK.x, PLATE_TOP + BLOCK.h / 2, 0);
  part.add(plate, boss, boreFloor, block);
  stage.add(part);

  // Bridge (moves along z), carriage (x), ram (y)
  const bridge = new THREE.Group();
  stage.add(bridge);
  const legL = new THREE.Mesh(legGeometry(0.72, 0.42, 2.98, 0.8), mat.alu);
  legL.position.x = -2.95;
  const legR = new THREE.Mesh(legGeometry(0.92, 0.56, 2.98, 1.0), mat.alu);
  legR.position.x = 2.95;
  for (const leg of [legL, legR]) {
    leg.position.y = 0.185;
    leg.castShadow = leg.receiveShadow = true;
    bridge.add(leg);
    const pad = rbox(leg === legL ? 0.86 : 1.0, 0.16, 1.12, mat.black, 0.02);
    pad.position.set(leg.position.x, 0.08, 0);
    bridge.add(pad);
  }
  const beam = rbox(6.75, 0.62, 0.8, mat.aluLight, 0.05);
  beam.position.y = 3.45;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.055, 0.02), mat.accent);
  stripe.position.set(0, 3.26, 0.411);
  const capL = rbox(0.12, 0.66, 0.84, mat.aluDark, 0.03);
  capL.position.set(-3.38, 3.45, 0);
  const capR = capL.clone();
  capR.position.x = 3.38;
  bridge.add(beam, stripe, capL, capR);

  const carriage = new THREE.Group();
  bridge.add(carriage);
  const carriageBody = rbox(1.0, 1.06, 1.22, mat.alu, 0.06);
  carriageBody.position.set(0, 3.45, 0.08);
  const carriageTop = rbox(0.74, 0.22, 0.88, mat.aluDark, 0.04);
  carriageTop.position.set(0, 4.09, 0.08);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xff6a4a, toneMapped: false });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.02), ledMat);
  led.position.set(0, 3.74, 0.7);
  carriage.add(carriageBody, carriageTop, led);

  const ram = new THREE.Group();
  carriage.add(ram);
  const ramBar = rbox(0.32, 2.6, 0.32, mat.ceramic, 0.02);
  ramBar.position.y = 1.3;
  const head = cylinder(0.19, 0.28, mat.black);
  head.position.y = -0.14;
  const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 16), mat.aluDark);
  knuckle.castShadow = true;
  knuckle.position.y = -0.36;
  const probeBody = cylinder(0.075, 0.48, mat.black);
  probeBody.position.y = -0.72;
  const band = cylinder(0.079, 0.05, mat.chrome);
  band.position.y = -0.52;
  const stylus = cylinder(0.018, 0.64, mat.ceramic, 16);
  stylus.position.y = -1.28;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), mat.ruby);
  ball.position.y = -TIP_OFFSET;
  const tipLight = new THREE.PointLight(0xff5a3c, 0, 2.4, 2);
  tipLight.position.y = -TIP_OFFSET;
  const tipGlow = new THREE.Sprite(glowMaterial(0.55));
  tipGlow.position.y = -TIP_OFFSET;
  tipGlow.scale.setScalar(0.42);
  ram.add(ramBar, head, knuckle, probeBody, band, stylus, ball, tipLight, tipGlow);

  // Laser line sheet (hangs below the probe during the optical pass)
  const sheetGeo = new THREE.BufferGeometry();
  sheetGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -1, -1, 0, -1, 1], 3));
  sheetGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 0, 0, 1, 1, 1], 2));
  const laser = laserMaterial();
  const sheet = new THREE.Mesh(sheetGeo, laser);
  sheet.position.y = -TIP_OFFSET;
  sheet.visible = false;
  ram.add(sheet);

  /* measurement overlays */
  const points = contacts();
  const steps = planSteps(points);
  const markers: { dot: THREE.Mesh; ring: THREE.Mesh; glow: THREE.Sprite; born: number }[] = [];
  const dotGeo = new THREE.SphereGeometry(0.038, 16, 12);
  const ringGeo = new THREE.RingGeometry(0.05, 0.075, 40);
  const zAxis = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < points.length; i++) {
    const dot = new THREE.Mesh(dotGeo, mat.glow);
    dot.position.copy(points[i].p).addScaledVector(points[i].n, 0.012);
    dot.visible = false;
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    ring.position.copy(dot.position);
    ring.quaternion.setFromUnitVectors(zAxis, points[i].n);
    const glow = new THREE.Sprite(glowMaterial(0.7));
    glow.position.copy(dot.position);
    glow.scale.setScalar(0.22);
    glow.visible = false;
    stage.add(dot, ring, glow);
    markers.push({ dot, ring, glow, born: -1 });
  }

  const featureMats: THREE.Material[] = [];
  const featureGroups: Record<'A' | 'B' | 'C', THREE.Group> = { A: new THREE.Group(), B: new THREE.Group(), C: new THREE.Group() };
  const lineMat = () => { const m = new THREE.LineBasicMaterial({ color: 0xff7a5a, transparent: true, opacity: 0, toneMapped: false }); featureMats.push(m); return m; };
  const fillMat = () => { const m = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); featureMats.push(m); return m; };
  const loop = (pts: number[][]) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), lineMat());
  {
    const y = PLATE_TOP + 0.006;
    featureGroups.A.add(loop([[-1.36, y, -0.91], [1.36, y, -0.91], [1.36, y, 0.91], [-1.36, y, 0.91]]));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 1.82).rotateX(-Math.PI / 2), fillMat());
    f.position.y = y;
    featureGroups.A.add(f);
  }
  {
    const circle = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, BORE_R, BORE_R).getPoints(64).map(p => new THREE.Vector3(p.x, 0, p.y))), lineMat());
    circle.position.set(BORE.x, PLATE_TOP + 0.665, BORE.z);
    const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(BORE.x, PLATE_TOP + 0.05, BORE.z), new THREE.Vector3(BORE.x, 2.15, BORE.z)]), lineMat());
    const cross = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(BORE.x - 0.42, 1.27, BORE.z), new THREE.Vector3(BORE.x + 0.42, 1.27, BORE.z),
      new THREE.Vector3(BORE.x, 1.27, BORE.z - 0.42), new THREE.Vector3(BORE.x, 1.27, BORE.z + 0.42)]), lineMat());
    featureGroups.B.add(circle, axis, cross);
  }
  {
    const x = BLOCK_FACE_X + 0.006;
    featureGroups.C.add(loop([[x, PLATE_TOP + 0.05, -0.6], [x, BLOCK_TOP - 0.04, -0.6], [x, BLOCK_TOP - 0.04, 0.6], [x, PLATE_TOP + 0.05, 0.6]]));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, BLOCK.h - 0.09).rotateY(Math.PI / 2), fillMat());
    f.position.set(x, PLATE_TOP + BLOCK.h / 2, 0);
    featureGroups.C.add(f);
  }
  Object.values(featureGroups).forEach(g => stage.add(g));
  const featureLevel = { A: 0, B: 0, C: 0 };
  const featureTarget = { A: 0, B: 0, C: 0 };

  /* scanned point cloud */
  const cloud = (() => {
    const count = lite ? 1300 : 2600;
    const pos: number[] = [];
    const rnd: number[] = [];
    const push = (x: number, y: number, z: number) => { pos.push(x, y, z); rnd.push(Math.random()); };
    let guard = 0;
    while (pos.length / 3 < count * 0.55 && guard++ < count * 8) {
      const x = rand(-1.38, 1.38), z = rand(-0.93, 0.93);
      if (Math.hypot(x - BORE.x, z - BORE.z) < 0.58) continue;
      if (x > BLOCK.x - BLOCK.w / 2 - 0.02 && x < BLOCK_FACE_X + 0.02 && Math.abs(z) < BLOCK.d / 2 + 0.02) continue;
      if (holes.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 0.14)) continue;
      push(x, PLATE_TOP + 0.004, z);
    }
    for (let i = 0; i < count * 0.14; i++) { const a = Math.random() * Math.PI * 2; push(BORE.x + Math.cos(a) * 0.565, rand(PLATE_TOP, PLATE_TOP + 0.62), BORE.z + Math.sin(a) * 0.565); }
    for (let i = 0; i < count * 0.07; i++) { const a = Math.random() * Math.PI * 2, r = rand(0.34, 0.52); push(BORE.x + Math.cos(a) * r, PLATE_TOP + 0.664, BORE.z + Math.sin(a) * r); }
    for (let i = 0; i < count * 0.14; i++) push(rand(BLOCK.x - BLOCK.w / 2, BLOCK_FACE_X), BLOCK_TOP + 0.004, rand(-BLOCK.d / 2, BLOCK.d / 2));
    for (let i = 0; i < count * 0.1; i++) push(BLOCK_FACE_X + 0.004, rand(PLATE_TOP, BLOCK_TOP), rand(-BLOCK.d / 2, BLOCK.d / 2));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 1));
    const p = new THREE.Points(g, cloudMaterial(pixelRatio));
    p.frustumCulled = false;
    p.renderOrder = 2;
    return p;
  })();
  stage.add(cloud);
  const cloudUniforms = (cloud.material as THREE.ShaderMaterial).uniforms;
  let cloudFadeTarget = 0;

  /* controls */
  let controls: OrbitControls | null = null;
  let resumeTimer = 0;
  let interacted = false;
  if (interactive) {
    controls = new OrbitControls(camera, canvas);
    Object.assign(controls, {
      enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: 0.08, rotateSpeed: 0.55,
      minPolarAngle: 0.72, maxPolarAngle: 1.36, autoRotate: true, autoRotateSpeed: 0.35,
    });
    controls.target.copy(target);
    controls.addEventListener('start', () => {
      window.clearTimeout(resumeTimer);
      if (controls) controls.autoRotate = false;
      if (!interacted) { interacted = true; opts.onFirstInteraction?.(); }
    });
    controls.addEventListener('end', () => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => { if (controls) controls.autoRotate = true; }, 5000);
    });
  }

  /* sizing and framing */
  let width = 1, height = 1;
  let side = false;
  const frameCamera = () => {
    width = Math.max(1, canvas.clientWidth || host.clientWidth); height = Math.max(1, canvas.clientHeight || host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Full-height canvas: the machine stands to the right of the copy. On narrow screens the canvas is
    // its own band under the buttons and the machine is centred in it, sized to fit both ways.
    side = !centered && height >= host.clientHeight * 0.9 && camera.aspect >= 1.2;
    const distance = side ? 26.25 * Math.max(1, 1.75 / camera.aspect) : Math.max(25 / camera.aspect, 27.5);
    const dir = camera.position.clone().sub(target).normalize();
    camera.position.copy(target).addScaledVector(dir, distance);
    if (centered) camera.setViewOffset(width, height, 0, height * 0.035, width, height);
    else if (side) camera.setViewOffset(width, height, -width * 0.2, height * 0.05, width, height);
    else camera.setViewOffset(width, height, 0, -height * 0.02, width, height);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  };
  frameCamera();
  const resizeObserver = new ResizeObserver(() => frameCamera());
  resizeObserver.observe(host);
  resizeObserver.observe(canvas);

  /* pointer parallax */
  const pointer = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    pointer.x = clamp((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = clamp((e.clientY - r.top) / r.height) * 2 - 1;
  };
  host.addEventListener('pointermove', onPointer, { passive: true });

  /* machine state */
  const tip = HOME.clone();
  const from = HOME.clone();
  let stepIndex = 0;
  let stepStart = 0;
  let stepDuration = 0;
  let holding = 0;
  let scanning = false;
  let flash = 0;
  const startStep = (now: number) => {
    const s = steps[stepIndex];
    from.copy(tip);
    stepStart = now;
    stepDuration = Math.max(0.18, from.distanceTo(s.to) / s.speed);
  };
  const fmt = (v: number) => (v >= 0 ? ' ' : '-') + Math.abs(v).toFixed(3).padStart(7, '0');
  const setStatus = (text: string) => { if (hud) hud.status.textContent = text; };
  const featureNames = { A: 'PLANE A', B: 'CIRCLE B', C: 'PLANE C' };
  const featureCount = { A: 0, B: 0, C: 0 };
  points.forEach(p => featureCount[p.feature]++);
  const touched = { A: 0, B: 0, C: 0 };

  const onEvent = (name: string, now: number) => {
    if (name === 'fitA') { featureTarget.A = 1; setStatus(`FIT  ${featureNames.A} · FLATNESS ${rand(0.002, 0.006).toFixed(3)} mm`); }
    if (name === 'fitB') { featureTarget.B = 1; setStatus(`FIT  ${featureNames.B} · Ø ${(60 + rand(-0.004, 0.006)).toFixed(3)} mm`); }
    if (name === 'fitC') { featureTarget.C = 1; setStatus(`FIT  ${featureNames.C} · SQUARENESS ${rand(0.003, 0.009).toFixed(3)} mm`); }
    if (name === 'scanStart') { scanning = true; sheet.visible = true; cloudFadeTarget = 1; cloudUniforms.uScan.value = -2; setStatus('OPTICAL SCAN · LASER LINE PROBE'); }
    if (name === 'scanEnd') { scanning = false; setStatus(`CLOUD ${cloud.geometry.getAttribute('position').count.toLocaleString('en-IN')} PTS · REPORT READY`); }
    if (name === 'reset') {
      featureTarget.A = featureTarget.B = featureTarget.C = 0;
      cloudFadeTarget = 0;
      markers.forEach(m => { m.born = -1; });
      touched.A = touched.B = touched.C = 0;
      window.setTimeout(() => setStatus('DCC CMM · READY · ISO 10360-2'), 900);
    }
    void now;
  };
  const onTouch = (i: number, now: number) => {
    const c = points[i];
    markers[i].born = now;
    flash = 1;
    touched[c.feature]++;
    setStatus(`PROBING  ${featureNames[c.feature]} · PT ${String(touched[c.feature]).padStart(2, '0')}/${String(featureCount[c.feature]).padStart(2, '0')}`);
  };

  const placeMachine = () => {
    bridge.position.z = tip.z;
    carriage.position.x = tip.x;
    ram.position.y = tip.y + TIP_OFFSET;
    if (scanning || sheet.visible) {
      const drop = Math.max(0.2, tip.y - PLATE_TOP + 0.02);
      sheet.scale.set(1, drop, 1.05);
    }
  };

  /* render loop */
  let raf = 0;
  let running = false;
  let started = -1;
  let last = 0;
  let ready = false;
  let hudTimer = 0;
  const frameTimes: number[] = [];
  let downgraded = 0;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const t = now / 1000;
    if (started < 0) { started = t; stepStart = t; startStep(t); }
    const dt = Math.min(0.05, last ? t - last : 0.016);
    last = t;

    // Intro: the machine rises into place and the camera settles.
    const intro = easeOut(clamp((t - started) / 2.2));
    stage.position.y = centered ? 0 : (1 - intro) * -1.1;
    stage.rotation.y = (1 - intro) * -0.55;

    // Scroll depth and pointer parallax.
    const scrollP = centered ? 0 : clamp(window.scrollY / Math.max(1, height));
    world.rotation.y += ((pointer.x * 0.16 + scrollP * 0.55) - world.rotation.y) * 0.05;
    world.rotation.x += ((pointer.y * 0.045) - world.rotation.x) * 0.05;
    world.position.y = side ? -scrollP * 1.4 : 0;

    // Machine motion.
    if (holding > 0) {
      holding -= dt;
      if (holding <= 0) { stepIndex = (stepIndex + 1) % steps.length; startStep(t); }
    } else {
      const s = steps[stepIndex];
      const k = clamp((t - stepStart) / stepDuration);
      tip.lerpVectors(from, s.to, easeInOut(k));
      if (k >= 1) {
        if (s.touch !== undefined) onTouch(s.touch, t);
        if (s.event) onEvent(s.event, t);
        if (s.hold) holding = s.hold;
        else { stepIndex = (stepIndex + 1) % steps.length; startStep(t); }
      }
    }
    placeMachine();
    if (scanning) cloudUniforms.uScan.value = tip.x;
    laser.uniforms.uOpacity.value += ((scanning ? 1 : 0) - laser.uniforms.uOpacity.value) * 0.12;
    if (!scanning && laser.uniforms.uOpacity.value < 0.01) sheet.visible = false;
    cloudUniforms.uFade.value += (cloudFadeTarget - cloudUniforms.uFade.value) * (cloudFadeTarget ? 0.08 : 0.035);
    if (cloudFadeTarget === 0 && cloudUniforms.uFade.value < 0.01) cloudUniforms.uScan.value = -9;

    // Contact flash, markers and fitted features.
    flash = Math.max(0, flash - dt * 2.6);
    tipLight.intensity = flash * 7;
    (tipGlow.material as THREE.SpriteMaterial).opacity = 0.45 + flash * 0.55;
    tipGlow.scale.setScalar(0.42 + flash * 0.5);
    mat.ruby.emissiveIntensity = 0.8 + flash * 2.5;
    ledMat.color.setHex(Math.sin(t * 6) > 0 || flash > 0 ? 0xff6a4a : 0x5a2418);
    for (const m of markers) {
      const alive = m.born >= 0;
      m.dot.visible = alive;
      m.glow.visible = alive;
      const ringMat = m.ring.material as THREE.MeshBasicMaterial;
      if (alive) {
        const age = t - m.born;
        const k = clamp(age / 0.8);
        m.ring.scale.setScalar(1 + k * 4.5);
        ringMat.opacity = (1 - k) * 0.9;
        m.dot.scale.setScalar(age < 0.25 ? 1 + (1 - age / 0.25) * 1.2 : 1);
      } else ringMat.opacity = 0;
    }
    (['A', 'B', 'C'] as const).forEach(f => {
      featureLevel[f] += (featureTarget[f] - featureLevel[f]) * 0.07;
      const lvl = featureLevel[f];
      featureGroups[f].visible = lvl > 0.01;
      featureGroups[f].children.forEach(child => {
        const m = (child as THREE.Mesh).material as THREE.Material & { opacity: number };
        m.opacity = child instanceof THREE.Mesh ? lvl * 0.16 : lvl * 0.95;
      });
    });

    controls?.update();
    camera.lookAt(controls ? controls.target : target);
    renderer.render(scene, camera);

    if (!ready) { ready = true; opts.onReady?.(); }

    // HUD readout (~11 updates per second).
    if (hud && t - hudTimer > 0.09) {
      hudTimer = t;
      hud.x.textContent = fmt((tip.x + 3.35) * 100);
      hud.y.textContent = fmt((tip.z + 4.2) * 100);
      hud.z.textContent = fmt((tip.y - 3.1) * 100);
    }

    // Adaptive quality: drop resolution, then shadows, on slow devices.
    frameTimes.push(dt);
    if (frameTimes.length >= 90) {
      const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
      frameTimes.length = 0;
      if (avg > 0.028 && downgraded < 2) {
        downgraded++;
        if (downgraded === 1 && pixelRatio > 1) { pixelRatio = 1; renderer.setPixelRatio(1); cloudUniforms.uPixelRatio.value = 1; frameCamera(); }
        else { renderer.shadowMap.enabled = false; key.castShadow = false; }
      }
    }
  };

  const start = () => { if (!running) { running = true; last = 0; raf = requestAnimationFrame(tick); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  let inView = true;
  const io = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; if (inView && !document.hidden) start(); else stop(); }, { threshold: 0.01 });
  io.observe(host);
  const onVisibility = () => { if (document.hidden) stop(); else if (inView) start(); };
  document.addEventListener('visibilitychange', onVisibility);
  setStatus('DCC CMM · READY · ISO 10360-2');
  placeMachine();
  start();

  return () => {
    stop();
    io.disconnect();
    resizeObserver.disconnect();
    window.clearTimeout(resumeTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    host.removeEventListener('pointermove', onPointer);
    controls?.dispose();
    scene.traverse(obj => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(m)) m.forEach(x => x.dispose()); else m?.dispose();
    });
    Object.values(mat).forEach(m => m.dispose());
    featureMats.forEach(m => m.dispose());
    ledMat.dispose();
    textures.forEach(t => t.dispose());
    envMap.dispose();
    pmrem.dispose();
    (room as unknown as { dispose?: () => void }).dispose?.();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
