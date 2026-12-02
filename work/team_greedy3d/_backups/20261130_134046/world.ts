// 3D world for the 1940 Tacoma Narrows Bridge short ("Galloping Gertie"):
// Puget Sound water & hills, twin Art-Deco suspension towers, solid 8-foot plate girders vs rebuilt open steel truss,
// 1940s cartoon cars riding & twisting on the span, and the golden-hour park desk fan + fluttering paper strip.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, Strand, boxGeo, V, lam, buildTown, flagTex, Kit, Ray } from "./build";
import { beam, bed, rep, ctex, stoneHD, cobbleHD, grassHD, waterNear, waterFar, cloudHD } from "./paint";
import { Pen, fxTacomaSign } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, SIGN_AT } from "./cast";
import {
  FPS, D0, HALF, SHOTS, PARK, SNAP, camAt, bridgeState, deckY, deckSurfaceY, twistAt, dropW, BridgeState, V3, ShotDef, FOREGROUND,
} from "./story";
import { kitClone } from "./build";

const KENNEY = [
  "tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree_cone", "tree-high-round", "tree",
  "plant_bushLarge", "plant_bushDetailed", "plant_bush", "hedge",
];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) kitP = Promise.resolve({} as Kit);
  return kitP;
};

// ---------------- bridge geometry constants ----------------
const NZ = 121;
const ZS = Array.from({ length: NZ }, (_, j) => -30 + j * 0.5); // -30..+30 main span
const HANG = Array.from({ length: 37 }, (_, k) => -27 + k * 1.5);
const CZ = Array.from({ length: 81 }, (_, k) => -30 + k * 0.75);
const TOP = 21.5; // tall suspension towers
const ANCHOR_Z = 44;
const DECK_HALF_W = 3.2;

const catY = (z: number) => D0 + 2.8 + (TOP - (D0 + 2.8)) * (z / HALF) ** 2;

const asphaltTex = () => ctex("asphaltHD", 512, 512, (g, r) => {
  g.fillStyle = "#525864"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
    g.fillRect(r() * 512, r() * 512, 4 + r() * 8, 4 + r() * 8);
  }
  // yellow center line & white shoulders
  g.fillStyle = "#e8be4a"; g.fillRect(244, 0, 8, 512); g.fillRect(260, 0, 8, 512);
  g.fillStyle = "#dce2eb"; g.fillRect(18, 0, 8, 512); g.fillRect(486, 0, 8, 512);
});

const plateTex = () => ctex("plateHD", 512, 256, (g) => {
  g.fillStyle = "#627873"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#526661"; g.fillRect(0, 0, 512, 24); g.fillRect(0, 232, 512, 24);
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = "#485955"; g.fillRect(x, 0, 8, 256);
    g.fillStyle = "#7a928c"; g.fillRect(x + 8, 24, 4, 208);
  }
});

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const smokeTex = () => ctex("smoke", 256, 256, (g) => {
  const p = new Pen(g);
  for (const [x, y, r, c] of [[90, 150, 60, "#8f8d96"], [150, 120, 70, "#a3a1aa"], [170, 165, 55, "#8f8d96"], [120, 100, 50, "#b4b2ba"]] as const) p.ell(x, y, r, r * 0.85, c, 0);
});

const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

/** 3D 1940s cartoon coupe car (~3.8 m long x 1.65 m wide x 1.55 m tall) */
function makeCar(color: string): THREE.Group {
  const g = new THREE.Group();
  const bodyM = twoTone(new THREE.MeshLambertMaterial({ color }));
  const roofM = twoTone(new THREE.MeshLambertMaterial({ color: "#e8dec8" }));
  const glassM = twoTone(new THREE.MeshLambertMaterial({ color: "#8cb8d8" }));
  const tireM = twoTone(new THREE.MeshLambertMaterial({ color: "#262830" }));
  const chromeM = twoTone(new THREE.MeshPhongMaterial({ color: "#d8dee6", specular: "#ffffff", shininess: 60 }), 0.15);

  const low = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 3.7), bodyM);
  low.position.set(0, 0.56, 0); low.castShadow = true; low.receiveShadow = true;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.62, 1.9), roofM);
  cab.position.set(0, 1.18, -0.15); cab.castShadow = true;
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 1.55), glassM);
  wind.position.set(0, 1.16, -0.15);
  const bumpF = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.18), chromeM);
  bumpF.position.set(0, 0.34, 1.88);
  const bumpB = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.18), chromeM);
  bumpB.position.set(0, 0.34, -1.88);
  g.add(low, cab, wind, bumpF, bumpB);

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14);
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.82, 1.15], [0.82, 1.15], [-0.82, -1.15], [0.82, -1.15]]) {
    const w = new THREE.Mesh(wGeo, tireM);
    w.position.set(wx, 0.32, wz); w.castShadow = true;
    g.add(w);
  }
  return g;
}

type Mats = Record<string, THREE.Material>;
type CarSpec = { x: number; z0: number; speed: number; col: string; leonard?: boolean };
const TRAFFIC: CarSpec[] = [
  { x: -1.45, z0: 18, speed: -4.2, col: "#b5483a" },
  { x: 1.45, z0: -20, speed: 4.0, col: "#3d6b9c" },
  { x: -1.45, z0: 4, speed: -3.6, col: "#4c7a50" },
  { x: 1.45, z0: -4, speed: 3.8, col: "#d19c42" },
  { x: -1.45, z0: -14, speed: -4.1, col: "#7a5380" },
  { x: 1.25, z0: -15.5, speed: 0, col: "#d6c39a", leonard: true }, // Leonard Coatsworth's stranded tan coupe
];

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private deckTop: THREE.BufferGeometry; private deckSide: THREE.BufferGeometry;
  private deckTopMesh: THREE.Mesh; private deckSideMesh: THREE.Mesh;
  private trussGroup = new THREE.Group();
  private posts: THREE.InstancedMesh; private hangers: THREE.InstancedMesh;
  private rails: Strand[] = []; private chains: Strand[] = []; private stays: Strand[] = [];
  private flags: THREE.Mesh[] = [];
  private cars: { g: THREE.Group; spec: CarSpec }[] = [];
  private fanGroup = new THREE.Group();
  private fanBlades = new THREE.Group();
  private paperMesh: THREE.Mesh;
  private smoke: { m: THREE.Mesh; mat: THREE.MeshLambertMaterial; top: V3; k: number }[] = [];
  private clouds: THREE.Mesh[] = [];
  private sign = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root, M: Mats = {};
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground, banks, Art-Deco steel towers ----
    const b = new Batch();
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.asphalt = lam("asphaltHD", () => ({ map: rep(asphaltTex(), 1, 16) }));
    M.wall = lam("wallHD", () => ({ map: stoneHD("wallHD", ["#c9bcaa", "#bfb19f", "#d1c5b4", "#b8aa97"], "#958776") }));
    M.cope = lam("copeHD", () => ({ map: stoneHD("copeHD", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    M.towerSteel = twoTone(new THREE.MeshPhongMaterial({ color: "#5d736e", specular: "#9ab0aa", shininess: 40 }), 0.15);
    M.iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    M.wood = lam("wood", () => ({ map: beam() }));
    M.bed = lam("bed", () => ({ map: bed() }));

    for (const s of [-1, 1]) {
      const zn = s * 30, zf = s * 900;
      b.add(s < 0 ? quadUp(-900, 900, zf, zn, 450, 217.5) : quadUp(-900, 900, zn, zf, 450, 217.5), M.grass);
      b.add(s < 0 ? quadUp(-160, 160, -36.5, -30, 80, 1.625, 0.012) : quadUp(-160, 160, 30, 36.5, 80, 1.625, 0.012), M.cobble);
      b.add(s < 0 ? quadUp(-4.2, 4.2, -170, -30, 1, 14, 0.016) : quadUp(-4.2, 4.2, 30, 170, 1, 14, 0.016), M.asphalt);
      b.add(s < 0 ? wallQuad(-900, 900, -30, 1) : wallQuad(900, -900, 30, -1), M.wall);
      for (const [x0, x1] of [[-600, -4.6], [4.6, 600]]) b.add(boxGeo(V(x0, D0, s < 0 ? -30.5 : 30), V(x1, D0 + 0.75, s < 0 ? -30 : 30.5), 2), M.cope);
    }
    b.add(quadUp(-900, 900, -30, 30, 225, 7.5, -0.6 - D0), M.bed);

    // Tall twin-leg steel suspension towers at z = +-30
    for (const zc of [-30, 30]) {
      for (const xc of [-3.6, 3.6]) {
        b.add(boxGeo(V(xc - 0.55, -0.6, zc - 0.75), V(xc + 0.55, TOP, zc + 0.75), 2), M.towerSteel);
        b.add(boxGeo(V(xc - 0.85, -0.6, zc - 1.05), V(xc + 0.85, 2.2, zc + 1.05), 2), M.cope);
        b.add(boxGeo(V(xc - 0.35, TOP, zc - 0.45), V(xc + 0.35, TOP + 1.1, zc + 0.45), 0), M.iron);
      }
      // horizontal cross-braces
      for (const cy of [D0 + 4.5, D0 + 9.2, TOP - 1.2]) {
        b.add(boxGeo(V(-3.6, cy, zc - 0.5), V(3.6, cy + 1.1, zc + 0.5), 2, true), M.towerSteel);
      }
      b.add(boxGeo(V(-0.06, TOP - 0.2, zc - 0.06), V(0.06, TOP + 4.2, zc + 0.06)), M.iron);
      // anchorages at z = +-44
      for (const x of [-3.6, 3.6]) {
        const za = Math.sign(zc) * ANCHOR_Z;
        b.add(boxGeo(V(x - 0.9, D0 - 0.3, za - 1.1), V(x + 0.9, D0 + 0.7, za + 1.1), 2), M.cope);
      }
    }
    b.build(R);
    buildTown(R, kit, sightLines());

    // ---- water ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "river1";
    const wm = new THREE.Mesh(quadUp(-900, 900, -30, 30, 1, 1, -D0), waterM);
    wm.receiveShadow = true;
    R.add(wm);

    // ---- bridge deck (dynamic asphalt + solid 8-ft plate girders) ----
    this.deckTop = new THREE.BufferGeometry();
    this.deckTop.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NZ * 2 * 3), 3));
    this.deckTop.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(NZ * 2 * 3), 3));
    this.deckTop.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(ZS.flatMap((z) => [0, z / 6, 1, z / 6])), 2));
    const ti: number[] = [];
    for (let j = 0; j < NZ - 1; j++) { const a = j * 2, c = j * 2 + 1, d = (j + 1) * 2, e = (j + 1) * 2 + 1; ti.push(a, d, e, a, e, c); }
    this.deckTop.setIndex(ti);

    this.deckSide = new THREE.BufferGeometry();
    this.deckSide.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NZ * 6 * 3), 3));
    const sn: number[] = [], su: number[] = [], si: number[] = [];
    ZS.forEach((z) => {
      sn.push(-1, 0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, -1, 0, 0, -1, 0);
      su.push(z / 4, 0, z / 4, 1, z / 4, 0, z / 4, 1, z / 4, 0, z / 4, 1);
    });
    for (let j = 0; j < NZ - 1; j++) {
      const A = (k: number) => j * 6 + k, B = (k: number) => (j + 1) * 6 + k;
      si.push(A(0), A(1), B(1), A(0), B(1), B(0), A(2), B(2), B(3), A(2), B(3), A(3), A(4), A(5), B(5), A(4), B(5), B(4));
    }
    this.deckSide.setAttribute("normal", new THREE.Float32BufferAttribute(sn, 3));
    this.deckSide.setAttribute("uv", new THREE.Float32BufferAttribute(su, 2));
    this.deckSide.setIndex(si);

    const deckM = lam("asphaltDeck", () => ({ map: rep(asphaltTex(), 1, 1) }));
    const plateM = lam("plateHD", () => ({ map: rep(plateTex(), 1, 1) }));
    for (const mm of [deckM, plateM]) if (mm.map) { mm.map.anisotropy = 16; mm.map.needsUpdate = true; }
    this.deckTopMesh = new THREE.Mesh(this.deckTop, deckM);
    this.deckSideMesh = new THREE.Mesh(this.deckSide, plateM);
    for (const mesh of [this.deckTopMesh, this.deckSideMesh]) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; R.add(mesh); }

    // ---- open steel truss (shown in shots 15-16 for the rebuilt bridge) ----
    const trussB = new Batch();
    const tMat = lam("trussSteel", () => ({ color: "#4f6570" }));
    for (const sx of [-DECK_HALF_W, DECK_HALF_W]) {
      trussB.add(boxGeo(V(sx - 0.16, D0 - 3.0, -HALF), V(sx + 0.16, D0 - 2.65, HALF), 0), tMat);
      trussB.add(boxGeo(V(sx - 0.16, D0 - 0.3, -HALF), V(sx + 0.16, D0, HALF), 0), tMat);
      for (let z = -HALF; z < HALF; z += 3.0) {
        trussB.add(beamBetween(V(sx, D0, z), V(sx, D0 - 2.8, z), 0.18), tMat);
        trussB.add(beamBetween(V(sx, D0, z), V(sx, D0 - 2.8, z + 3.0), 0.15), tMat);
        trussB.add(beamBetween(V(sx, D0 - 2.8, z), V(sx, D0, z + 3.0), 0.15), tMat);
      }
    }
    trussB.build(this.trussGroup);
    this.trussGroup.visible = false;
    R.add(this.trussGroup);

    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => {
      const im = new THREE.InstancedMesh(g, m, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; R.add(im); return im;
    };
    this.posts = inst(new THREE.BoxGeometry(0.1, 1.0, 0.1).translate(0, 0.5, 0), M.iron, 41 * 2);
    this.hangers = inst(new THREE.CylinderGeometry(0.04, 0.04, 1, 6).translate(0, 0.5, 0), M.iron, HANG.length * 2);
    for (const [w, h] of [[0.09, 0.09], [0.09, 0.09]]) { const s = new Strand(NZ, w, h, M.iron, 3); this.rails.push(s); R.add(s.mesh); }
    for (let i = 0; i < 2; i++) { const s = new Strand(CZ.length, 0.18, 0.18, M.iron, 2); this.chains.push(s); R.add(s.mesh); }
    for (let i = 0; i < 4; i++) { const s = new Strand(18, 0.16, 0.16, M.iron, 2); this.stays.push(s); R.add(s.mesh); }

    const flagM = lam("flagM", () => ({ map: flagTex(), side: THREE.DoubleSide }));
    for (const zc of [-30, 30]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.25, 12, 1), flagM);
      f.position.set(0, TOP + 3.4, zc); f.castShadow = true; f.frustumCulled = false;
      this.flags.push(f); R.add(f);
    }

    // ---- 1940s cars ----
    for (const spec of TRAFFIC) {
      const g = makeCar(spec.col);
      g.rotation.order = "YXZ";
      R.add(g);
      this.cars.push({ g, spec });
    }

    // ---- golden-hour park desk fan + twisting paper strip (shot 13) ----
    const fanStandM = lam("fanBase", () => ({ color: "#3b4852" }));
    const fanBladeM = lam("fanBlade", () => ({ color: "#d4b26a" }));
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.2), M.wood);
    table.position.set(PARK[0], D0 + 0.45, PARK[2]); table.castShadow = true; table.receiveShadow = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.35, 12), fanStandM);
    base.position.set(PARK[0] - 0.72, D0 + 1.08, PARK[2]);
    this.fanBlades.position.set(PARK[0] - 0.65, D0 + 1.38, PARK[2]);
    for (let k = 0; k < 4; k++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.08), fanBladeM);
      bl.rotation.x = (k * Math.PI) / 2;
      bl.position.set(0, 0.12 * Math.cos(bl.rotation.x), 0.12 * Math.sin(bl.rotation.x));
      this.fanBlades.add(bl);
    }
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 8, 20), fanStandM);
    cage.rotation.y = Math.PI / 2; cage.position.copy(this.fanBlades.position);
    this.fanGroup.add(table, base, cage, this.fanBlades);
    R.add(this.fanGroup);

    const pGeo = new THREE.PlaneGeometry(0.85, 0.22, 16, 2);
    this.paperMesh = new THREE.Mesh(pGeo, lam("paperStrip", () => ({ color: "#f9f5eb", side: THREE.DoubleSide })));
    this.paperMesh.position.set(PARK[0] + 0.25, D0 + 1.38, PARK[2]);
    this.paperMesh.castShadow = true;
    R.add(this.paperMesh);

    // ---- chimney smoke ----
    const smokeT = smokeTex();
    for (const [top, n] of [[[-22, D0 + 30.6, -77], 7], [[-80, D0 + 24.6, 93], 6]] as const)
      for (let k = 0; k < n; k++) {
        const mat = new THREE.MeshLambertMaterial({ map: smokeT, transparent: true, depthWrite: false });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        m.layers.set(NOINK);
        this.smoke.push({ m, mat, top: top as unknown as V3, k: k / n }); R.add(m);
      }

    // ---- Tacoma wind-tunnel rule sign (shots 15-16) ----
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.12), new THREE.MeshBasicMaterial({ map: ctex("tacomaSign", 700, 520, (g) => fxTacomaSign(new Pen(g))), alphaTest: 0.5, color: 0xe6e6e6 }));
    board.layers.set(NOINK);
    board.position.set(SIGN_AT[0], D0 + 1.65, SIGN_AT[2] - 0.04); board.rotation.y = Math.PI;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.18, 0.06), M.wood); back.position.set(SIGN_AT[0], D0 + 1.65, SIGN_AT[2]);
    this.sign.add(board, back);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), M.wood); p.position.set(SIGN_AT[0] + s * 0.55, D0 + 1.1, SIGN_AT[2] + 0.07); this.sign.add(p); }
    this.sign.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    R.add(this.sign);

    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(id === 2 ? 120 : L.az), el = THREE.MathUtils.degToRad(id === 13 ? 16 : L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), b = bridgeState(id, t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 8, 14, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;

    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, m.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }

    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;

    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    this.poseBridge(b, t, tau, id, s.wind ?? 0.2);
    this.poseCars(b, t, tau, id);
    this.sign.visible = id >= 15;
    this.fanGroup.visible = id === 13;
    this.paperMesh.visible = id === 13;
    if (id === 13) {
      this.fanBlades.rotation.x = t * 28;
      const pp = this.paperMesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) {
        const u = (pp.getX(i) + 0.425) / 0.85;
        const y0 = i < 17 ? 0.11 : -0.11;
        const ang = 0.85 * (1 - u) * Math.sin(t * 7.5 + (1 - u) * 1.8);
        pp.setXYZ(i, pp.getX(i), y0 * Math.cos(ang), y0 * Math.sin(ang) + 0.04 * (1 - u) * Math.sin(t * 11));
      }
      pp.needsUpdate = true;
      this.paperMesh.geometry.computeVertexNormals();
    }

    for (const sm of this.smoke) {
      const u = (t * 0.11 + sm.k) % 1, sz = 3 + u * 9;
      sm.m.position.set(sm.top[0] - u * 18, sm.top[1] + u * 13 + u * u * 4, sm.top[2] + u * 3);
      sm.m.scale.set(sz, sz, 1); sm.m.quaternion.copy(cam.quaternion);
      sm.mat.opacity = 0.85 * (1 - u) ** 1.2;
    }

    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, b, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.8))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h) + 1))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }

  private poseCars(b: BridgeState, t: number, tau: number, id: number) {
    const show = id !== 10 && id !== 11 && id !== 13;
    for (let i = 0; i < this.cars.length; i++) {
      const { g, spec } = this.cars[i];
      if (!show) { g.visible = false; continue; }
      if (spec.leonard) {
        g.visible = id === 1 || id === 7 || id === 8 || id === 9;
        if (!g.visible) continue;
        const z = spec.z0, x = spec.x;
        const y = deckSurfaceY(x, z, b), tw = twistAt(z, b);
        const slope = (deckY(z + 0.5, b) - deckY(z - 0.5, b));
        g.position.set(x, y, z);
        g.rotation.set(-slope, 0, tw);
      } else {
        g.visible = id !== 8 && id !== 9 && id !== 12 && id !== 14;
        if (!g.visible) continue;
        const wrap = 72;
        const raw = spec.z0 + spec.speed * tau;
        const z = ((((raw + 36) % wrap) + wrap) % wrap) - 36;
        const y = Math.abs(z) <= HALF ? deckSurfaceY(spec.x, z, b) : D0;
        const tw = Math.abs(z) <= HALF ? twistAt(z, b) : 0;
        const slope = Math.abs(z) < HALF ? (deckY(z + 0.5, b) - deckY(z - 0.5, b)) : 0;
        g.position.set(spec.x, y, z);
        g.rotation.set(-slope, spec.speed > 0 ? 0 : Math.PI, tw * (spec.speed > 0 ? 1 : -1));
      }
    }
  }

  private poseBridge(b: BridgeState, t: number, tau: number, id: number, wind = 0.2) {
    this.trussGroup.visible = b.truss;
    this.deckSideMesh.visible = !b.truss;
    const plateH = b.truss ? 0.5 : 2.1; // 8-foot solid plate girder vs slim curb on open truss
    const dy = ZS.map((z) => deckY(z, b));
    const tw = ZS.map((z) => twistAt(z, b));
    const top = this.deckTop.attributes.position.array as Float32Array;
    const tn = this.deckTop.attributes.normal.array as Float32Array;
    const side = this.deckSide.attributes.position.array as Float32Array;

    for (let j = 0; j < NZ; j++) {
      const z = ZS[j], y = dy[j], th = tw[j], c = Math.cos(th), s = Math.sin(th);
      const lx = -DECK_HALF_W * c, ly = y - DECK_HALF_W * s;
      const rx = DECK_HALF_W * c, ry = y + DECK_HALF_W * s;
      top.set([lx, ly, z, rx, ry, z], j * 6);
      tn.set([-s, c, 0, -s, c, 0], j * 6);
      const bxL = lx + plateH * s, byL = ly - plateH * c;
      const bxR = rx + plateH * s, byR = ry - plateH * c;
      side.set([lx, ly, z, bxL, byL, z, rx, ry, z, bxR, byR, z, bxL, byL, z, rx, ry, z], j * 18);
    }
    this.deckTop.attributes.position.needsUpdate = true;
    this.deckTop.attributes.normal.needsUpdate = true;
    this.deckSide.attributes.position.needsUpdate = true;

    const q = new THREE.Quaternion(), pos = V(0, 0, 0), scl = V(1, 1, 1);
    for (let k = 0; k < 41; k++) {
      const z = -30 + k * 1.5, y = deckY(z, b), th = twistAt(z, b), c = Math.cos(th), s = Math.sin(th);
      q.setFromAxisAngle(V(0, 0, 1), th);
      for (const [i, x0] of [[0, -DECK_HALF_W], [1, DECK_HALF_W]] as const) {
        this.posts.setMatrixAt(k * 2 + i, this.m4.compose(pos.set(x0 * c, y + x0 * s, z), q, scl.set(1, 1, 1)));
      }
    }
    this.posts.instanceMatrix.needsUpdate = true;

    [[-DECK_HALF_W, 0.95], [DECK_HALF_W, 0.95]].forEach(([x0, h], i) =>
      this.rails[i].set(ZS.map((z, j) => {
        const th = tw[j], c = Math.cos(th), s = Math.sin(th);
        return V(x0 * c - h * s, dy[j] + x0 * s + h * c, z);
      }))
    );

    const cableY = (z: number, sideSign: number) => {
      const live = b.collapsed ? 0 : 1 - b.snap;
      const th = twistAt(z, b) * 0.25 * live;
      return catY(z) + sideSign * DECK_HALF_W * Math.sin(th);
    };
    [-3.6, 3.6].forEach((x, i) => this.chains[i].set(CZ.map((z) => V(x, cableY(z, Math.sign(x)), z))));

    HANG.forEach((z, k) => {
      const th = twistAt(z, b), c = Math.cos(th), s = Math.sin(th);
      const snapped = (id === 9 && tau >= SNAP && Math.abs(z) < 23) || (b.collapsed && Math.abs(z) < 23);
      for (const [i, x0] of [[0, -3.4], [1, 3.4]] as const) {
        const topY = cableY(z, Math.sign(x0));
        if (snapped) {
          this.hangers.setMatrixAt(k * 2 + i, this.m4.compose(pos.set(x0, topY - 1.2, z), q.identity(), scl.set(1, 1.2, 1)));
        } else {
          const base = deckY(z, b) + x0 * s, up = Math.max(0.05, topY - base);
          this.hangers.setMatrixAt(k * 2 + i, this.m4.compose(pos.set(x0 * c, base, z), q.identity(), scl.set(1, up, 1)));
        }
      }
    });
    this.hangers.instanceMatrix.needsUpdate = true;

    // Backstays from towers (+-30) to anchorages (+-44)
    const sag = (a: THREE.Vector3, e: THREE.Vector3, n: number, dip: number) =>
      Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return a.clone().lerp(e, u).add(V(0, -dip * 4 * u * (1 - u), 0)); });
    this.stays[0].set(sag(V(-3.6, TOP, -30), V(-3.6, D0 + 0.7, -ANCHOR_Z), 18, 0.5));
    this.stays[1].set(sag(V(3.6, TOP, -30), V(3.6, D0 + 0.7, -ANCHOR_Z), 18, 0.5));
    this.stays[2].set(sag(V(-3.6, TOP, 30), V(-3.6, D0 + 0.7, ANCHOR_Z), 18, 0.5));
    this.stays[3].set(sag(V(3.6, TOP, 30), V(3.6, D0 + 0.7, ANCHOR_Z), 18, 0.5));

    for (const fl of this.flags) {
      const p = fl.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const u = (i % 13) / 12, y = i < 13 ? 0.625 : -0.625;
        p.setXYZ(i, -u * 2.1, y + 0.08 * u * Math.sin(t * (5 + 4 * wind) - u * 3), (0.15 + 0.22 * wind) * u * Math.sin(t * (6 + 5 * wind) - u * 5 + fl.position.z));
      }
      p.needsUpdate = true;
    }
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.35 * wTime, 0.0);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;

function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
function wallQuad(x0: number, x1: number, z: number, dir: number) {
  const g = new THREE.BufferGeometry(), y0 = -0.6, y1 = D0;
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 0, dir]).flat(), 3));
  const u = Math.abs(x1 - x0) / 4, v = (y1 - y0) / 4;
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
function beamBetween(a: THREE.Vector3, b: THREE.Vector3, th: number) {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
}
