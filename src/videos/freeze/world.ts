// 3D world for "The Engineer Who Froze the Ground":
// Five distinct cleanly isolated zones toggled by s.zone:
//   1. "pit": Open quarry rim, circular 16-pipe freeze ring, hoisted pipe, cryo chiller rig & unlit blueprint easel
//   2. "shaft": Timber-shored mine tunnel cutaway with rising floodwater plane
//   3. "underground": Macro cutaway of soil grains, pore water droplets & expanding fused radial ice cylinders + ring reveal
//   4. "fortress": Protected dry pit inside glowing ice wall blocking outer groundwater + Problem/Protection split view
//   5. "tunnel": Modern precast concrete tunnel arch encased in glowing frozen soil ring with rotating TBM cutterhead
import * as THREE from "three";
import { V, lam, Kit } from "../tacoma/build";
import { twoTone, untone, TONE, CHAR } from "../tacoma/shade";
import { NOINK } from "../tacoma/ink";
import {
  soilTex, steelPipeTex, iceCrystalTex, blueprintRingTex, snowflakePanelTex,
  concreteTunnelTex, tbmWheelTex, floodWaterTex, splitBoardTex,
  rep, beam, planksHD, stoneHD, brick, cloudHD, CLOUD_DAY, CLOUD_GOLD, ctex,
} from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, FreezeState, camAt, freezeAt } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) kitP = Promise.resolve({} as Kit);
  return kitP;
};

const discTex = () => ctex("frSunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("frSunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

const phongMetal = (hex: string, map?: THREE.Texture) =>
  twoTone(new THREE.MeshPhongMaterial({ color: hex, map: map ?? null, specular: "#f4f8ff", shininess: 48 }), 0.14);

const hh = (i: number, k = 1) => { const x = Math.sin((i + 1) * 91.7 + k * 213.3) * 43758.5453; return x - Math.floor(x); };

export class World {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.56);
  private fill = new THREE.DirectionalLight("#ffffff", 0);
  private fog = new THREE.Fog("#b8d0ec", 32, 280);
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<"day" | "golden" | "tunnel" | "underground", THREE.CanvasTexture[]>;

  // Five Zone Roots
  private pitGroup = new THREE.Group();
  private shaftGroup = new THREE.Group();
  private underGroup = new THREE.Group();
  private fortressGroup = new THREE.Group();
  private tunnelGroup = new THREE.Group();

  // Animated handles across zones
  private easelGroup = new THREE.Group();
  private dropPipe!: THREE.Mesh;
  private dropCable!: THREE.Mesh;
  private snowBadgeMat!: THREE.MeshStandardMaterial;
  private chillerRings: THREE.MeshStandardMaterial[] = [];
  private floodWater!: THREE.Mesh;
  private macroIceCyls: THREE.Mesh[] = [];
  private macroPoreBeads: THREE.Mesh[] = [];
  private undergroundRing = new THREE.Group();
  private fortPitView = new THREE.Group();
  private fortSplitView = new THREE.Group();
  private splitWaveIce!: THREE.Mesh;
  private tbmWheel = new THREE.Group();

  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private pool = new Pool();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private sph = new THREE.Sphere();
  private v = new THREE.Vector3();
  private sunCache = new Map<number, THREE.Vector3>();

  constructor(_kit: Kit) {
    const R = this.root;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.fill, this.sun, this.sun.target);

    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(vP.y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(950, 28, 18), this.skyMat);
    this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: "#ffcf9e", fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffd9a0", blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, fog: false, depthWrite: false }));
    this.sunDisc.layers.set(NOINK); this.sunHalo.layers.set(NOINK);
    R.add(this.sunDisc, this.sunHalo);

    const dayClouds = [0, 1, 2, 3].map((i) => cloudHD(i, CLOUD_DAY));
    const goldClouds = [0, 1, 2, 3].map((i) => cloudHD(i, CLOUD_GOLD));
    this.cloudMaps = { day: dayClouds, tunnel: dayClouds, underground: dayClouds, golden: goldClouds };
    const ring: [number, number, number, number][] = [[140, 24, 15, 16], [155, 22, 48, 22], [170, 26, 82, 20], [160, 22, 120, 17], [170, 25, 215, 21], [155, 22, 255, 16], [165, 24, 295, 19], [160, 26, 335, 18]];
    for (let i = 0; i < ring.length; i++) {
      const [dist, y, az, s] = ring[i], r2 = THREE.MathUtils.degToRad(az);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.4, s * 0.7), new THREE.MeshBasicMaterial({ map: dayClouds[i % 4], transparent: true, depthWrite: false }));
      m.position.set(Math.sin(r2) * dist, y, Math.cos(r2) * dist);
      m.layers.set(NOINK);
      R.add(m);
      this.clouds.push(m);
    }

    this.buildPit();
    this.buildShaft();
    this.buildUnderground();
    this.buildFortress();
    this.buildTunnel();
    R.add(this.pitGroup, this.shaftGroup, this.underGroup, this.fortressGroup, this.tunnelGroup);
  }

  private buildPit() {
    const G = this.pitGroup;
    const M = {
      ground: lam("pitGnd", () => ({ map: rep(soilTex("pitEarth", "#a8794f", "#7a5230", false), 14, 14) })),
      pitWall: lam("pitWall", () => ({ map: rep(soilTex("pitStrata", "#785032", "#4d311c", true), 6, 3), side: THREE.DoubleSide })),
      pipe: phongMetal("#c8d6e4", steelPipeTex("pitPipe", true)),
      timber: lam("pitTimb", () => ({ map: rep(planksHD(), 2, 2) })),
      blueRig: phongMetal("#2d5a8c", steelPipeTex("chillerSteel")),
      craneYel: lam("craneYel", () => ({ color: "#e3a826" })),
      stone: lam("pitStone", () => ({ map: rep(stoneHD("pitSt"), 2, 2) })),
      frostRing: new THREE.MeshStandardMaterial({ color: "#52d8ff", emissive: "#3cebff", emissiveIntensity: 0.4, roughness: 0.25 }),
    };

    // Quarry surface with real circular pit hole (R = 4.6 m)
    const apron = new THREE.Mesh(new THREE.RingGeometry(4.6, 130, 48).rotateX(-Math.PI / 2), M.ground);
    apron.receiveShadow = true; G.add(apron);
    const pitCyl = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.3, 6.2, 40, 1, true), M.pitWall);
    pitCyl.position.y = -3.1; G.add(pitCyl);
    const pitFloor = new THREE.Mesh(new THREE.CircleGeometry(4.5, 36).rotateX(-Math.PI / 2), M.pitWall);
    pitFloor.position.y = -6.0; pitFloor.receiveShadow = true; G.add(pitFloor);

    // Subtle distant quarry rock berm Hills at z > +16 (never blocking -z camera!)
    for (const [bx, bz, rx, ry] of [[-14, 22, 12, 5.5], [15, 24, 14, 6.5], [0, 32, 20, 7.0]] as const) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(rx, ry, 7), M.ground);
      hill.position.set(bx, ry * 0.42, bz); G.add(hill);
    }

    // 16 Vertical Freeze Pipes arranged cleanly in a circle R = 5.4 m (pipe #13 at theta ~ 252 deg drops dynamically)
    const headerRing = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.14, 10, 48).rotateX(Math.PI / 2), M.pipe);
    headerRing.position.y = 1.65; G.add(headerRing);

    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const px = Math.cos(a) * 5.4, pz = Math.sin(a) * 5.4;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.4, 12), M.pipe);
      pipe.position.set(px, 0.1, pz); pipe.castShadow = true;
      if (k === 13) {
        this.dropPipe = pipe;
        this.dropCable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), M.stone);
        this.dropCable.position.set(px, 6.0, pz);
        G.add(this.dropCable);
      }
      G.add(pipe);

      // Glowing ice collar ring at ground entry around each pipe
      const rm = M.frostRing.clone();
      this.chillerRings.push(rm);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 16).rotateX(Math.PI / 2), rm);
      collar.position.set(px, 0.08, pz);
      collar.layers.set(NOINK);
      G.add(collar);
    }

    // Construction Crane arm on far-right side lowering pipe #13
    const craneMast = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11.5, 0.6), M.craneYel);
    craneMast.position.set(7.4, 5.75, -2.5); craneMast.castShadow = true; G.add(craneMast);
    const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.48, 0.48), M.craneYel);
    craneBoom.position.set(4.5, 11.2, -3.5); craneBoom.rotation.y = 0.25; G.add(craneBoom);

    // Unlit Blueprint Easel Board cleanly offset so screen face never z-fights backing (shown in Idea shot)
    const easel = this.easelGroup;
    easel.position.set(-0.9, 0, -6.7);
    easel.rotation.y = 0.08;
    for (const [lx, rx] of [[-0.55, 0.12], [0.55, -0.12]] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.35, 0.09), M.timber);
      leg.position.set(lx, 1.15, 0.12); leg.rotation.z = rx; easel.add(leg);
    }
    const backing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.45, 0.08), M.timber);
    backing.position.set(0, 1.45, 0); easel.add(backing);
    const bpFace = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 1.32), new THREE.MeshBasicMaterial({ map: blueprintRingTex(), toneMapped: false }));
    bpFace.position.set(0, 1.45, -0.12);
    bpFace.rotation.y = Math.PI;
    bpFace.layers.set(NOINK);
    easel.add(bpFace);
    G.add(easel);

    // Industrial Cryo Chiller Compressor Machine at (3.8, 0, -6.6)
    const ch = new THREE.Group();
    ch.position.set(3.8, 0, -6.6);
    ch.rotation.y = -0.35;
    const chBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, 1.4), M.blueRig);
    chBody.position.y = 0.92; chBody.castShadow = true; ch.add(chBody);
    const chTank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.0, 16).rotateZ(Math.PI / 2), M.pipe);
    chTank.position.set(0, 1.95, 0); ch.add(chTank);
    for (const gx of [-0.55, 0.55]) {
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16).rotateX(Math.PI / 2), M.stone);
      dial.position.set(gx, 2.32, -0.2); ch.add(dial);
    }
    this.snowBadgeMat = new THREE.MeshStandardMaterial({
      map: snowflakePanelTex(), emissiveMap: snowflakePanelTex(), emissive: "#54ebff", emissiveIntensity: 0.45, roughness: 0.3,
    });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), this.snowBadgeMat);
    badge.position.set(0, 0.96, -0.72); badge.rotation.y = Math.PI; badge.layers.set(NOINK); ch.add(badge);
    // Frosted feed manifold connecting chiller to pit header ring
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 10).rotateX(Math.PI / 2), M.pipe);
    feed.position.set(-0.3, 0.28, 1.6); ch.add(feed);
    G.add(ch);
  }

  private buildShaft() {
    const G = this.shaftGroup;
    const M = {
      earth: lam("shEarth", () => ({ map: rep(soilTex("shSoil", "#6e472b", "#452a16", true), 6, 4), side: THREE.DoubleSide })),
      timber: lam("shTimb", () => ({ map: rep(planksHD(), 2, 2) })),
      rail: phongMetal("#5c6778", steelPipeTex("shRail")),
      lamp: new THREE.MeshStandardMaterial({ color: "#ffe08a", emissive: "#ffbe44", emissiveIntensity: 1.6 }),
      water: new THREE.MeshStandardMaterial({
        map: rep(floodWaterTex(), 4, 4), color: "#3ec5f2", emissive: "#156ea6", emissiveIntensity: 0.35,
        transparent: true, opacity: 0.88, side: THREE.DoubleSide,
      }),
    };

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 22).rotateX(-Math.PI / 2), M.earth);
    floor.position.set(0, 0, 2); floor.receiveShadow = true; G.add(floor);
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 6.2), M.earth);
    backWall.position.set(0, 3.0, 9.2); backWall.rotation.y = Math.PI; G.add(backWall);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 22).rotateX(Math.PI / 2), M.earth);
    roof.position.set(0, 5.5, 2); G.add(roof);
    for (const sx of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(22, 6.2), M.earth);
      sideWall.position.set(sx * 4.0, 3.0, 2);
      sideWall.rotation.y = sx * -Math.PI / 2;
      G.add(sideWall);
    }

    // Timber bents along tunnel + overhead hanging lanterns
    for (const tz of [-4.0, -1.2, 1.6, 4.4, 7.2]) {
      for (const sx of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), M.timber);
        post.position.set(sx * 3.55, 2.7, tz); G.add(post);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.48, 0.48), M.timber);
      cap.position.set(0, 5.15, tz); G.add(cap);
      if (tz > -3) {
        const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), M.lamp);
        lmp.position.set(2.4, 4.7, tz); lmp.layers.set(NOINK); G.add(lmp);
      }
    }
    // Mine cart rails
    for (const rx of [-0.65, 0.65]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 18), M.rail);
      r.position.set(rx, 0.05, 1.5); G.add(r);
    }

    // Dynamic Flood Water Volume
    this.floodWater = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 18).rotateX(-Math.PI / 2), M.water);
    this.floodWater.position.set(0, -0.25, 2.0);
    this.floodWater.layers.set(NOINK);
    G.add(this.floodWater);
  }

  private buildUnderground() {
    const G = this.underGroup;
    const M = {
      earth: lam("ugEarth", () => ({ map: rep(soilTex("ugSoil", "#7a5233", "#4e321d", true), 6, 6) })),
      pebble: twoTone(new THREE.MeshLambertMaterial({ color: "#9c6d45" }), 0.22),
      pebbleDark: twoTone(new THREE.MeshLambertMaterial({ color: "#684429" }), 0.25),
      pipe: phongMetal("#cbe6f5", steelPipeTex("ugPipe", true)),
      waterDrop: new THREE.MeshStandardMaterial({ color: "#5cd8ff", emissive: "#22a4e8", emissiveIntensity: 0.75, transparent: true, opacity: 0.86 }),
      iceWall: new THREE.MeshStandardMaterial({
        map: rep(iceCrystalTex(), 2, 2), color: "#68e6ff", emissive: "#22bce8", emissiveIntensity: 0.42,
        transparent: true, opacity: 0.46, roughness: 0.18, depthWrite: false,
      }),
    };

    // Deep earth backdrop wall
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), M.earth);
    wall.position.set(0, 3.0, 1.8); G.add(wall);

    // 72 Sculpted 3D Sand & Gravel Cobbles nestled between pipes
    const cobGeo = new THREE.DodecahedronGeometry(0.32, 0);
    for (let i = 0; i < 72; i++) {
      const m = new THREE.Mesh(cobGeo, i % 3 ? M.pebble : M.pebbleDark);
      const px = -4.2 + (i % 12) * 0.76 + (hh(i, 2) - 0.5) * 0.3;
      const py = 0.6 + Math.floor(i / 12) * 0.92 + (hh(i, 3) - 0.5) * 0.28;
      const sc = 0.65 + hh(i, 4) * 0.85;
      m.position.set(px, py, 1.15 + hh(i, 5) * 0.45);
      m.scale.set(sc * 1.1, sc * 0.85, sc);
      m.rotation.set(hh(i, 6) * 3, hh(i, 7) * 3, 0);
      G.add(m);
    }

    // Water pore beads between grains (shrinking away as ice expands!)
    const beadGeo = new THREE.SphereGeometry(0.14, 10, 8);
    for (let i = 0; i < 36; i++) {
      const b = new THREE.Mesh(beadGeo, M.waterDrop);
      b.position.set(-3.4 + (i % 9) * 0.85 + (hh(i, 8) - 0.5) * 0.25, 1.0 + Math.floor(i / 9) * 1.15, 0.88);
      b.layers.set(NOINK);
      G.add(b);
      this.macroPoreBeads.push(b);
    }

    // 3 Foreground Vertical Steel Freeze Pipes + Expanding Cyan Ice Jackets
    for (const px of [-2.4, 0.0, 2.4]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 10, 16), M.pipe);
      pipe.position.set(px, 3.2, 0.55); G.add(pipe);

      const iceCyl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9.4, 24), M.iceWall);
      iceCyl.position.set(px, 3.2, 0.55);
      iceCyl.layers.set(NOINK);
      G.add(iceCyl);
      this.macroIceCyls.push(iceCyl);
    }

    // Full Cylindrical Underground Ice Wall Ring Reveal behind (appears smoothly on Pullback)
    const ringWall = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 7.5, 32, 1, true), M.iceWall);
    ringWall.position.set(0, 2.2, 7.2);
    ringWall.layers.set(NOINK);
    this.undergroundRing.add(ringWall);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7.8, 10), M.pipe);
      p.position.set(Math.cos(a) * 5.6, 2.2, 7.2 + Math.sin(a) * 5.6);
      this.undergroundRing.add(p);
    }
    G.add(this.undergroundRing);
  }

  private buildFortress() {
    const G = this.fortressGroup;
    const M = {
      dryFloor: lam("fortDry", () => ({ map: rep(soilTex("fortDrySoil", "#b8895a", "#8a5e38", false), 5, 5) })),
      iceArc: new THREE.MeshStandardMaterial({
        map: rep(iceCrystalTex(), 4, 2), color: "#80f0ff", emissive: "#48e2ff", emissiveIntensity: 1.05,
        side: THREE.DoubleSide, roughness: 0.22,
      }),
      outerWater: new THREE.MeshStandardMaterial({
        map: rep(floodWaterTex(), 5, 5), color: "#2ab4e6", emissive: "#156ea6", emissiveIntensity: 0.35,
        transparent: true, opacity: 0.9,
      }),
      pipe: phongMetal("#c8d6e4", steelPipeTex("fortPipe", true)),
      timber: lam("fortWood", () => ({ map: rep(planksHD(), 2, 2) })),
      brick: lam("fortBrk", () => ({ map: rep(brick(), 2, 2) })),
      wetSoil: lam("wetSoilSp", () => ({ map: rep(soilTex("spWet", "#664226", "#3d2412", true), 3, 3) })),
    };

    // ---- View A: Safe Dry Interior Excavation Pit Surrounded by Frozen Ice Fortress Wall ----
    const PV = this.fortPitView;
    const dryDisc = new THREE.Mesh(new THREE.CircleGeometry(5.2, 36).rotateX(-Math.PI / 2), M.dryFloor);
    dryDisc.receiveShadow = true; PV.add(dryDisc);

    // Semicircular / 230-deg Ice Fortress Barrier Wall (open toward camera -z so lens looks cleanly inside)
    const iceArc = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.1, 7.2, 32, 1, true, -Math.PI * 0.65, Math.PI * 1.3), M.iceArc);
    iceArc.position.set(0, 3.6, 0.4); PV.add(iceArc);
    for (let k = -4; k <= 4; k++) {
      const a = (k / 5) * Math.PI * 0.55;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 7.4, 10), M.pipe);
      p.position.set(Math.sin(a) * 5.0, 3.7, 0.4 + Math.cos(a) * 5.0); PV.add(p);
    }

    // Outer Groundwater arc kept ONLY behind the frozen barrier (+Y -> +Z via rotateX(+PI/2)!)
    const outWater = new THREE.Mesh(new THREE.RingGeometry(5.5, 26, 40, 1, 0, Math.PI).rotateX(Math.PI / 2), M.outerWater);
    outWater.position.set(0, 2.6, 0.4); outWater.layers.set(NOINK); PV.add(outWater);

    // Upper rim timber walkway where Engineer beams down
    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.35, 1.8), M.timber);
    catwalk.position.set(0, 4.1, 3.6); PV.add(catwalk);
    // Dry soil pile & wooden bucket hoisted cleanly inside pit
    const dirtMound = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.85, 8), M.dryFloor);
    dirtMound.position.set(-0.2, 0.4, 2.2); PV.add(dirtMound);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.75, 12), M.timber);
    bucket.position.set(-1.1, 2.8, 1.5); PV.add(bucket);
    const bRope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.5, 6), M.timber);
    bRope.position.set(-1.1, 5.2, 1.5); PV.add(bRope);
    G.add(PV);

    // ---- View B: Problem -> Protection Clean Split Comparison (note -X is screen RIGHT, +X is screen LEFT!) ----
    const SV = this.fortSplitView;
    const splitFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), M.dryFloor);
    SV.add(splitFloor);
    const leftWet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 1.2), M.wetSoil);
    leftWet.position.set(1.5, 1.7, 0.8); SV.add(leftWet);
    const rightIce = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 1.2), M.iceArc);
    rightIce.position.set(-1.1, 1.7, 0.8); SV.add(rightIce);
    this.splitWaveIce = rightIce;
    // Unlit technical split diagram board
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.55), new THREE.MeshBasicMaterial({ map: splitBoardTex(), toneMapped: false }));
    board.position.set(0.2, 2.0, -0.05);
    board.rotation.y = Math.PI;
    board.layers.set(NOINK);
    SV.add(board);
    G.add(SV);
  }

  private buildTunnel() {
    const G = this.tunnelGroup;
    const M = {
      gnd: lam("tunGnd", () => ({ map: rep(soilTex("tunEarth", "#8f633e", "#5b3a21", false), 14, 14) })),
      conc: new THREE.MeshStandardMaterial({ map: rep(concreteTunnelTex(), 4, 3), emissive: "#ffe4b8", emissiveIntensity: 0.22, roughness: 0.65, side: THREE.DoubleSide }),
      iceHalo: new THREE.MeshStandardMaterial({
        map: rep(iceCrystalTex(), 5, 2), color: "#80f0ff", emissive: "#48e2ff", emissiveIntensity: 1.15,
        side: THREE.DoubleSide, roughness: 0.2,
      }),
      pipe: phongMetal("#cde2f2", steelPipeTex("tunPipe", true)),
      tbmFace: new THREE.MeshStandardMaterial({ map: tbmWheelTex(), emissiveMap: tbmWheelTex(), emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.35 }),
      cone: new THREE.MeshStandardMaterial({ color: "#ff7218", emissive: "#ff4800", emissiveIntensity: 0.28, roughness: 0.4 }),
      rail: phongMetal("#4f5a6b", steelPipeTex("tunRail")),
    };

    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), M.gnd);
    gnd.receiveShadow = true; G.add(gnd);

    // Cutaway soil slope berm framing tunnel portal mouth (side wings leaving arch clear!)
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(10, 9.5, 4.5), M.gnd);
      wing.position.set(sx * 9.5, 4.75, 2.0); G.add(wing);
    }

    // Glowing Cyan Frozen Ground Halo Ring surrounding concrete tunnel arch
    const iceArch = new THREE.Mesh(new THREE.TorusGeometry(4.85, 0.72, 12, 32, Math.PI), M.iceHalo);
    iceArch.position.set(0, 1.4, 0.8); iceArch.layers.set(NOINK); G.add(iceArch);
    // Freeze pipes studded radially around portal arch
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 10).rotateX(Math.PI / 2), M.pipe);
      p.position.set(Math.cos(a) * 5.2, 1.4 + Math.sin(a) * 5.2, 0.2); G.add(p);
    }

    // Modern Illuminated Arched Concrete Segmental Tunnel Shell + flat concrete deck (-PI/2 rotateX puts +Z arc UP over ceiling!)
    const archShell = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.35, 22, 28, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), M.conc);
    archShell.position.set(0, 1.4, 11.5); G.add(archShell);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 24).rotateX(-Math.PI / 2), lam("tunDeck", () => ({ map: rep(stoneHD("tunFloor"), 3, 6) })));
    deck.position.set(0, 0.02, 11.0); deck.receiveShadow = true; G.add(deck);

    // Steel rails & bright orange safety cones
    for (const rx of [-0.9, 0.9]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 20), M.rail);
      r.position.set(rx, 0.06, 10); G.add(r);
    }
    for (const cz of [0.8, 3.2, 5.6]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 10), M.cone);
      cone.position.set(-1.35, 0.34, cz); G.add(cone);
    }

    // Rotating Giant Tunnel Boring Machine (TBM) Cutterhead inside tunnel at z = 11.2 m
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 4.0, 28).rotateX(Math.PI / 2), M.rail);
    shield.position.set(0, 2.55, 13.5); G.add(shield);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.85, 36), M.tbmFace);
    disc.rotation.y = Math.PI;
    this.tbmWheel.add(disc);
    this.tbmWheel.position.set(0, 2.55, 11.4);
    G.add(this.tbmWheel);
  }

  private shotSun(id: number, L: (typeof LIGHTS)["day"]) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, Math.max(0, f)), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const st3: FreezeState = freezeAt(id, t);

    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    this.pitGroup.visible = st3.zone === "pit";
    this.shaftGroup.visible = st3.zone === "shaft";
    this.underGroup.visible = st3.zone === "underground";
    this.fortressGroup.visible = st3.zone === "fortress";
    this.tunnelGroup.visible = st3.zone === "tunnel";

    const sunDir = this.shotSun(id, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 12, 110);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;

    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[0], e[1], e[2], e[3]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = s.light === "day" || s.light === "golden";
    }

    // Dynamic zone updates
    if (st3.zone === "pit") {
      this.easelGroup.visible = s.mode === "idea";
      this.dropPipe.position.y = 0.1 + st3.pipeDropY;
      this.dropCable.visible = st3.pipeDropY > 0.05;
      const topC = 11.2, botC = this.dropPipe.position.y + 2.2;
      this.dropCable.position.y = (topC + botC) * 0.5;
      this.dropCable.scale.y = Math.max(0.1, topC - botC);
      this.snowBadgeMat.emissiveIntensity = 0.35 + 1.1 * st3.chillerOn;
      for (const rm of this.chillerRings) rm.emissiveIntensity = 0.25 + 1.05 * st3.chillerOn;
    } else if (st3.zone === "shaft") {
      this.floodWater.position.y = st3.floodY;
    } else if (st3.zone === "underground") {
      for (const cyl of this.macroIceCyls) cyl.scale.set(st3.iceR, 1, st3.iceR);
      for (const b of this.macroPoreBeads) {
        const dPipe = Math.min(Math.abs(b.position.x - (-2.4)), Math.abs(b.position.x), Math.abs(b.position.x - 2.4));
        const sc2 = Math.max(0.01, 1 - Math.max(0, st3.iceR - dPipe + 0.15) * 2.2);
        b.visible = sc2 > 0.05;
        b.scale.setScalar(sc2);
      }
      this.undergroundRing.visible = st3.ringReveal > 0.02;
      this.undergroundRing.scale.setScalar(0.75 + 0.25 * st3.ringReveal);
    } else if (st3.zone === "fortress") {
      this.fortPitView.visible = !st3.splitMode;
      this.fortSplitView.visible = st3.splitMode;
      this.splitWaveIce.scale.set(1 + 0.4 * st3.splitFreezeK, 1, 1);
      this.splitWaveIce.position.x = -1.1 + 0.55 * st3.splitFreezeK;
    } else if (st3.zone === "tunnel") {
      this.tbmWheel.rotation.z = st3.tbmSpin;
    }

    // Cast & VFX billboards
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const castSt = stage(id, t, st3, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of castSt.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.6))) continue;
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
    for (const p of castSt.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h) + 0.5))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
