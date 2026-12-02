// 3D world controller for "Two Men: Buckets vs Pipeline" (`pipeline`).
// Unifies procedural valley-to-village world (buildWorld), continuous cut-free camera + animation state (story.ts),
// smooth day <-> golden <-> twilight sky/lighting/shade blending, pipeline assembly/valve/burst/repair/water/coin VFX,
// and NOINK plum-inked character/FX billboard syncing (cast.ts).
import * as THREE from "three";
import { buildWorld, WorldRefs, Kit, V } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, lerpPreset, GreedyLight } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, camAt, moodAt, pipeState, coinState,
} from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = (): Promise<Kit> => {
  if (!kitP) kitP = Promise.resolve({} as Kit);
  return kitP;
};

const discTex = () =>
  ctex("sunDisc", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const haloTex = () =>
  ctex("sunHalo", 256, 256, (g) => {
    const im = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = Math.hypot(x - 127.5, y - 127.5) / 128;
        const a =
          (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) *
          (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    }
    g.putImageData(im, 0, 0);
  });

const easeOutBack = (x: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private refs: WorldRefs;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#c2d6ec", 36, 320);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private cloudMaps: Record<GreedyLight, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();
  private baseGlowI: number[];

  constructor(kit: Kit) {
    const R = this.root;

    // ---- 1. Sky Dome Shader (5-stop continuous horizon->zenith gradient) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        e: { value: new THREE.Vector4() },
      },
      vertexShader:
        "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){
          float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0);
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), this.skyMat);
    this.sky.renderOrder = -1;
    this.sky.frustumCulled = false;
    this.sky.layers.set(NOINK);
    R.add(this.sky);

    // ---- 2. Golden Sun Disc & Halo + Directional/Hemi Lights ----
    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: discTex(),
        color: new THREE.Color(5.2, 3.8, 2.0),
        fog: false,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex(),
        color: new THREE.Color(1, 1, 1),
        fog: false,
        depthWrite: false,
        depthTest: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.sunDisc.renderOrder = -0.5;
    this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) {
      m.frustumCulled = false;
      m.layers.set(NOINK);
      R.add(m);
    }

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.58);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.0);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    // ---- 3. Stylized 3D Cloud Cards (NOINK = 3, per mood palette) ----
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      twilight: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.twilight.cloud)),
    };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.25;
      const d = 500 + (i % 3) * 55;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: this.cloudMaps.day[i % 4],
          color: new THREE.Color(1.06, 1.06, 1.06),
          transparent: true,
          depthWrite: false,
          fog: false,
        }),
      );
      const w = 115 + (i % 4) * 28;
      m.position.set(Math.cos(a) * d, 105 + (i % 4) * 32, Math.sin(a) * d);
      m.scale.set(w, w * 0.5, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      R.add(m);
    }

    // ---- 4. Procedural 3D Valley-to-Village World & Interactive Set Refs ----
    const built = buildWorld(kit);
    R.add(built.root);
    this.refs = built.refs;
    this.baseGlowI = this.refs.cottageGlows.map((pl) => pl.intensity);
  }

  private actor(i: number) {
    while (this.actors.length <= i) this.actors.push(new Actor(this.root));
    return this.actors[i];
  }

  private fx(i: number) {
    while (this.fxs.length <= i) this.fxs.push(new Fx(this.root));
    return this.fxs[i];
  }

  /** Computes directional sun vector anchored smoothly relative to farm orientation & preset az/el. */
  private computeSunDir(camPos: THREE.Vector3, lookPos: THREE.Vector3, azDeg: number, elDeg: number): THREE.Vector3 {
    const fx = lookPos.x - camPos.x;
    const fz = lookPos.z - camPos.z;
    const n = Math.hypot(fx, fz) || 1;
    const ux = fx / n;
    const uz = fz / n;
    // Blend camera-relative azimuth with stable farm estate west-sunset orientation so lighting never spins wildly during whips
    const az = THREE.MathUtils.degToRad(azDeg);
    const el = THREE.MathUtils.degToRad(elDeg);
    const hx = ux * Math.cos(az) - uz * Math.sin(az);
    const hz = uz * Math.cos(az) + ux * Math.sin(az);
    return new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
  }

  private updateDynamicSet(f: number, t: number, goldenW: number, twilightW: number) {
    const {
      pipeSegments,
      trestles,
      valveWheel,
      burstJoint,
      repairCollar,
      burstJets,
      pipeWaterStream,
      cisternWater,
      cisternSpoutStream,
      bucketCoins,
      passiveCoins,
      fallingCoins,
      cottageGlows,
      lanternFlames,
      springWater,
    } = this.refs;

    const ps = pipeState(f);
    const cs = coinState(f);

    // 1) Modular Copper-Iron Pipe Assembly + Trestles (8 segments)
    const totalSegs = pipeSegments.length;
    const segFloat = Math.max(0, Math.min(totalSegs, ps.buildProgress * totalSegs));
    for (let i = 0; i < totalSegs; i++) {
      const seg = pipeSegments[i];
      const segT = Math.max(0, Math.min(1, segFloat - i));
      const vis = segT > 0.02;
      seg.visible = vis;
      const drop = vis && segT < 1 ? (1 - easeOutBack(segT)) * 0.25 : 0;
      const shk = (i === 3 || i === 4) ? ps.pipeShake * 0.028 * Math.sin(t * 48 + i) : 0;
      seg.position.set(shk, drop, 0);
      if (trestles[i]) {
        trestles[i].visible = segT > 0.01;
      }
    }

    // 2) Gate Valve Wheel, Critical Burst Joint & Repair Collar
    valveWheel.rotation.z = ps.valveSpin * Math.PI * 2;
    const bx = 3.6;
    const by = 1.84;
    const bz = 2.0;
    const sX = ps.pipeShake * 0.032 * Math.sin(t * 54);
    const sY = ps.pipeShake * 0.022 * Math.cos(t * 43);
    burstJoint.position.set(bx + sX, by + sY, bz);

    repairCollar.visible = ps.repairCollar > 0.02;
    if (repairCollar.visible) {
      const rc = easeOutBack(ps.repairCollar);
      repairCollar.scale.setScalar(Math.max(0.05, rc));
    }

    // 3) Burst Pipe High-Pressure Water Jets
    burstJets.visible = ps.burstIntensity > 0.02;
    if (burstJets.visible) {
      const bi = ps.burstIntensity;
      burstJets.scale.set(0.65 + 0.45 * bi, 0.55 + 0.65 * bi, 0.65 + 0.45 * bi);
      burstJets.children.forEach((ch, idx) => {
        const pulse = 0.84 + 0.22 * Math.sin(t * 28 + idx * 1.3);
        ch.scale.set(pulse, 0.8 + 0.35 * pulse, pulse);
      });
    }

    // 4) Pressurized Pipe Flow Stream -> Cistern Lion Spout -> Rising Cistern Pool
    pipeWaterStream.visible = ps.flowProgress > 0.02;
    if (pipeWaterStream.visible) {
      const mat = pipeWaterStream.material as THREE.MeshPhongMaterial;
      mat.opacity = 0.45 + 0.45 * Math.min(1, ps.flowProgress);
      mat.emissiveIntensity = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 14));
    }

    cisternSpoutStream.visible = ps.cisternLevel > 0.03 || ps.flowProgress > 0.72;
    if (cisternSpoutStream.visible) {
      const spMat = cisternSpoutStream.material as THREE.MeshPhongMaterial;
      spMat.emissiveIntensity = 0.42 + 0.25 * Math.sin(t * 18);
      spMat.opacity = 0.80 + 0.12 * Math.sin(t * 22);
    }

    const cLvl = Math.max(0.04, ps.cisternLevel);
    cisternWater.position.y = 2.94 + 0.30 * cLvl;
    cisternWater.scale.set(0.72 + 0.28 * Math.min(1, cLvl * 1.4), 1.0, 0.72 + 0.28 * Math.min(1, cLvl * 1.4));

    // Gentle valley spring ripple
    springWater.position.y = -0.18 + 0.012 * Math.sin(t * 2.1);

    // 5) Man A's Bucket Coin Stacks & Man B's Passive Sleep Coins + Falling Coin Chute
    for (let i = 0; i < bucketCoins.length; i++) {
      bucketCoins[i].visible = i < cs.bucketStacks;
    }
    for (let i = 0; i < passiveCoins.length; i++) {
      passiveCoins[i].visible = i < cs.passiveCoins;
    }
    const showFalling = ps.flowProgress > 0.78 || cs.passiveCoins > 0;
    for (let i = 0; i < fallingCoins.length; i++) {
      const fc = fallingCoins[i];
      fc.visible = showFalling;
      if (showFalling) {
        const u = (cs.fallingCoinPhase + i / fallingCoins.length) % 1;
        fc.position.set(13.76 + u * 0.38, 2.80 + 0.96 - u * 0.46 + Math.sin(u * Math.PI) * 0.08, -14.40 + Math.sin(i * 1.7 + t * 5) * 0.06);
        fc.rotation.set(t * 6.5 + i, t * 4.2 + i * 0.7, t * 3.1);
      }
    }

    // 6) Lantern Flames & Warm Zone D Honey-Cedar Cottage Interior Lights
    const flicker = 0.92 + 0.08 * Math.sin(t * 11.3) + 0.05 * Math.cos(t * 17.7);
    for (let i = 0; i < lanternFlames.length; i++) {
      const fl = lanternFlames[i];
      const f2 = 0.92 + 0.10 * Math.sin(t * 9.5 + i * 1.9);
      fl.scale.setScalar(f2);
    }
    for (let i = 0; i < cottageGlows.length; i++) {
      const pl = cottageGlows[i];
      const base = this.baseGlowI[i] ?? 2.3;
      const moodBoost = 1.0 + 0.25 * goldenW + 0.18 * twilightW;
      pl.intensity = base * moodBoost * flicker;
    }
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH = 2560): THREE.Vector3 {
    const t = f / FPS;
    const c = camAt(f);

    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.fov = c.fov;
    cam.near = 0.2;
    cam.far = 1200;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.layers.enable(NOINK);

    const focus = V(...c.look);
    const dist = cam.position.distanceTo(focus);

    // Smooth Mood Light & Look Blending (`day` <-> `golden` <-> `twilight`)
    const mood = moodAt(f);
    const { preset: L, look: K } = lerpPreset(mood);
    const sunDir = this.computeSunDir(cam.position, focus, L.az, L.el);

    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;

    let Rr = THREE.MathUtils.clamp(dist * 1.35 + 10, 14, 72);
    if (mood.golden > 0.3) Rr = Math.max(Rr, 26);
    this.sun.position.copy(focus).addScaledVector(sunDir, 180);
    this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr;
    sc.right = Rr;
    sc.top = Rr;
    sc.bottom = -Rr;
    sc.near = 20;
    sc.far = 420;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;

    // Two-Tone & CardShade Global Uniforms
    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uFloor.value.set(...L.floor);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    // Sky Dome + Fog
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const eRad = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(eRad[1], eRad[2], eRad[3], eRad[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    // Sun Disc & Halo during Golden phase (blends smoothly without harsh pop)
    const sunVis = Math.max(0, Math.min(1, mood.golden * 1.25));
    this.sunDisc.visible = this.sunHalo.visible = sunVis > 0.03;
    if (this.sunDisc.visible) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 760);
      this.sunDisc.scale.setScalar(2 * 760 * Math.tan(THREE.MathUtils.degToRad(1.8)));
      (this.sunDisc.material as THREE.SpriteMaterial).opacity = sunVis;
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 760 * Math.tan(THREE.MathUtils.degToRad(22)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.2 * sunVis);
    }

    // Clouds switch seamlessly to dominant mood palette
    const domMood: GreedyLight =
      mood.twilight >= mood.golden && mood.twilight >= mood.day
        ? "twilight"
        : mood.golden >= mood.day
          ? "golden"
          : "day";
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      const mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[domMood][i % 4];
    }

    // Dynamic 3D Props & Interiors
    this.updateDynamicSet(f, t, mood.golden, mood.twilight);

    // Character Cards & 2D FX Stage Sync
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(f, t, { pos: cam.position, right, sun: sunDir }, renderH);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      const rad = 3.6;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 0.9 * sc2, p.z), rad))) continue;
      const a = this.actor(ai++);
      a.setGeo(p.geo);
      const [w, h, k] = p.size ?? [600, 1000, 1.0];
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
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h) + 1.2))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      if (p.soft) e.soft.opacity = p.opacity ?? 1.0;
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) {
        e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      } else {
        e.mesh.quaternion.copy(cam.quaternion);
        e.mesh.rotateZ(p.rot ?? 0);
      }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();

    return focus;
  }
}

export { LIGHTS, LOOK, untone };
