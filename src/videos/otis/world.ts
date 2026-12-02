// 3D world for "Elisha Otis & The 1854 Safety Elevator":
//   Zone A (x = 0, z = 0): New York's 1854 Crystal Palace exhibition hall (vaulted iron-glass arches, warm sunbeams,
//     wooden exhibition floor, 14 m vertical hoist tower with physical toothed ratchet rails, animated steel leaf spring,
//     articulated iron pawl catches, severable braided hemp rope, assistant catwalk, cargo & Otis platform).
//   Zone B (x = CITY_X): 1880s cutaway brass passenger elevator -> Manhattan skyscrapers rising into cumulus clouds.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, kitClone } from "../tacoma/build";
import { Pen } from "../tacoma/toon";
import { twoTone, untone, TONE, CHAR } from "../tacoma/shade";
import { NOINK } from "../tacoma/ink";
import {
  palaceWallTex, hallFloorTex, ropeTex, steelMetalTex, bannerTex, brassCabTex, skyscraperTex,
  rep, beam, stoneHD, brick, cobbleHD, cloudHD, CLOUD_DAY, CLOUD_GOLD, ctex,
} from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, TOWER_H, CATWALK_Y, CITY_X, ElevState, camAt, elevAt, V3 } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) kitP = Promise.resolve({} as Kit);
  return kitP;
};

const discTex = () => ctex("otisSunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("otisSunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const sunShaftTex = () => ctex("otisShaft", 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,244,210,0.45)");
  gr.addColorStop(0.55, "rgba(255,238,195,0.22)");
  gr.addColorStop(1, "rgba(255,232,180,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
});
const floorPoolTex = () => ctex("otisFloorPool", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 20, 128, 128, 124);
  gr.addColorStop(0, "rgba(255,236,178,0.42)");
  gr.addColorStop(0.6, "rgba(255,228,162,0.18)");
  gr.addColorStop(1, "rgba(255,220,150,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

const phongMetal = (hex: string, map?: THREE.Texture) =>
  twoTone(new THREE.MeshPhongMaterial({ color: hex, map: map ?? null, specular: "#f6f8ff", shininess: 45 }), 0.14);

type TowerItem = { mesh: THREE.Mesh; baseH: number; growH: number };

export class World {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
  private fill = new THREE.DirectionalLight("#ffffff", 0);
  private fog = new THREE.Fog("#d8e3f2", 28, 180);
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<"interior" | "day" | "golden", THREE.CanvasTexture[]>;

  private palaceGroup = new THREE.Group();
  private cityGroup = new THREE.Group();

  // Animated Crystal Palace Elevator Rig
  private platformGroup = new THREE.Group();
  private cargoGroup = new THREE.Group();
  private unsafeFrame = new THREE.Group();
  private safetyGroup = new THREE.Group();
  private sheaveWheel = new THREE.Group();
  private springL!: THREE.Mesh;
  private springR!: THREE.Mesh;
  private saddleMesh!: THREE.Mesh;
  private rodMesh!: THREE.Mesh;
  private linkL!: THREE.Mesh;
  private linkR!: THREE.Mesh;
  private pawlL = new THREE.Group();
  private pawlR = new THREE.Group();
  private topRope!: THREE.Mesh;
  private botRope!: THREE.Mesh;

  // Beat 6-7 Passenger Cab + Telescoping Manhattan Skyscrapers
  private shaftRails = new THREE.Group();
  private passCabGroup = new THREE.Group();
  private flagshipGroup = new THREE.Group();
  private towers: TowerItem[] = [];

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

    // Sky sphere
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
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffd9a0", blending: THREE.AdditiveBlending, transparent: true, opacity: 0.72, fog: false, depthWrite: false }));
    this.sunDisc.layers.set(NOINK); this.sunHalo.layers.set(NOINK);
    R.add(this.sunDisc, this.sunHalo);

    this.cloudMaps = {
      interior: [0, 1, 2, 3].map((i) => cloudHD(i, CLOUD_DAY)),
      day: [0, 1, 2, 3].map((i) => cloudHD(i, CLOUD_DAY)),
      golden: [0, 1, 2, 3].map((i) => cloudHD(i, CLOUD_GOLD)),
    };
    const cg = new THREE.PlaneGeometry(1, 0.5);
    const cp: V3[] = [[CITY_X - 45, 78, 95], [CITY_X + 35, 92, 110], [CITY_X + 85, 68, 70], [CITY_X - 80, 105, 130], [CITY_X + 10, 115, 145]];
    cp.forEach(([x, y, z], i) => {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(x, y, z);
      m.scale.setScalar(80 + (i % 3) * 28);
      m.layers.set(NOINK);
      this.clouds.push(m);
      this.cityGroup.add(m);
    });

    this.buildPalace();
    this.buildElevatorRig();
    this.buildCity();
    R.add(this.palaceGroup, this.cityGroup);
  }

  private buildPalace() {
    const P = this.palaceGroup;
    const M = {
      floor: lam("hallFloor", () => ({ map: rep(hallFloorTex(), 8, 8) })),
      carpet: lam("carpetRed", () => ({ color: "#8c2b32" })),
      iron: phongMetal("#505c6e", steelMetalTex("ironArch", "#505c6e", "#8796ad")),
      glassWall: lam("palaceWall", () => ({ map: rep(palaceWallTex(), 4, 2) })),
      stone: lam("hallStone", () => ({ map: rep(stoneHD("hallStone"), 6, 1) })),
      wood: lam("hallWood", () => ({ map: beam() })),
      rail: phongMetal("#6c788c", steelMetalTex("railMat")),
      gold: phongMetal("#d8a648", steelMetalTex("brassTex", "#b8842c", "#f5da82")),
    };

    // Main exhibition floor + warm crimson aisle runner
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), M.floor);
    floor.receiveShadow = true; P.add(floor);
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 22), M.carpet);
    carpet.position.set(0, 0.012, -11); carpet.receiveShadow = true; P.add(carpet);

    // Exhibition hall iron-and-glass walls & stone wainscoting (back z = +24, left/right x = +-24)
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(48, 16, 0.5), M.glassWall);
    wallB.position.set(0, 9.5, 24); P.add(wallB);
    const wainB = new THREE.Mesh(new THREE.BoxGeometry(48, 2.2, 0.7), M.stone);
    wainB.position.set(0, 1.1, 23.8); wainB.receiveShadow = true; P.add(wainB);
    for (const sx of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 16, 48), M.glassWall);
      sw.position.set(sx * 24, 9.5, 0); P.add(sw);
      const sd = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 48), M.stone);
      sd.position.set(sx * 23.8, 1.1, 0); sd.receiveShadow = true; P.add(sd);
    }

    // Cast-iron vaulted columns, arched roof ribs & warm sky skylights overhead (vault y = 17.5 m)
    const b = new Batch();
    for (const zBay of [-12, -3, 6, 15]) {
      for (const sx of [-1, 1]) {
        b.add(boxGeo(V(sx * 10.6 - 0.35, 0, zBay - 0.35), V(sx * 10.6 + 0.35, 12.2, zBay + 0.35), 2), M.iron);
        b.add(boxGeo(V(sx * 10.6 - 0.5, 0, zBay - 0.5), V(sx * 10.6 + 0.5, 1.1, zBay + 0.5), 2), M.stone);
      }
      // pitched cast-iron skylight roof trusses spanning x = -11..+11
      const archPts = [[-10.6, 12.0], [-7.2, 14.8], [-3.6, 16.4], [0, 17.0], [3.6, 16.4], [7.2, 14.8], [10.6, 12.0]];
      for (let i = 0; i < archPts.length - 1; i++) {
        const [x0, y0] = archPts[i], [x1, y1] = archPts[i + 1];
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0);
        const g = new THREE.BoxGeometry(L + 0.15, 0.36, 0.42);
        g.rotateZ(ang); g.translate(mx, my, zBay);
        b.add(g, M.iron);
      }
    }
    // Longitudinal iron purlins overhead
    for (const xP of [-7.2, -3.6, 3.6, 7.2]) {
      b.add(boxGeo(V(xP - 0.14, 15.6, -22), V(xP + 0.14, 15.9, 24), 0), M.iron);
    }

    // Exhibition gallery velvet/wood railings flanking crowd zones
    for (const sx of [-1, 1]) {
      b.add(boxGeo(V(sx * 3.1, 0.85, -6.5), V(sx * 3.22, 0.96, 3.2), 0), M.gold);
      for (let z = -6.5; z <= 3.2; z += 2.4) {
        b.add(boxGeo(V(sx * 3.08, 0, z - 0.08), V(sx * 3.24, 0.96, z + 0.08), 0), M.iron);
      }
    }

    // Timber Rigging Gallery / Assistant Catwalk extended forward (z = -0.95) so assistant stands in clear view ahead of the post
    b.add(boxGeo(V(1.42, CATWALK_Y - 0.25, -1.05), V(4.2, CATWALK_Y, 0.9), 2), M.wood);
    b.add(boxGeo(V(3.85, 0, -0.95), V(4.15, CATWALK_Y, -0.65), 2), M.wood);
    b.add(boxGeo(V(3.85, 0, 0.55), V(4.15, CATWALK_Y, 0.85), 2), M.wood);
    b.add(boxGeo(V(1.5, CATWALK_Y + 0.85, 0.8), V(4.1, CATWALK_Y + 0.95, 0.9), 0), M.wood);
    b.add(boxGeo(V(4.0, CATWALK_Y, 0.8), V(4.1, CATWALK_Y + 0.95, 0.9), 0), M.wood);
    b.build(P);

    // Ornate Banner high on the back Crystal Palace gallery (unlit NOINK so always crisp & readable)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 3.6), new THREE.MeshBasicMaterial({ map: bannerTex() }));
    sign.position.set(0, 10.2, 14.8); sign.rotation.y = Math.PI;
    sign.layers.set(NOINK);
    P.add(sign);

    // Warm sunlit floor pools + diagonal skylight shafts (NOINK soft additive/alpha lighting flair from references)
    const poolM = new THREE.MeshBasicMaterial({ map: floorPoolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const [px, pz, sc] of [[0, -2.5, 9.5], [-4.5, -1.5, 6.5], [4.5, -1.0, 6.5]] as const) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sc, sc * 0.85).rotateX(-Math.PI / 2), poolM);
      m.position.set(px, 0.025, pz); m.layers.set(NOINK); P.add(m);
    }
    const shaftM = new THREE.MeshBasicMaterial({ map: sunShaftTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    for (const [sx, sz, rotZ] of [[-2.5, 2.0, 0.34], [2.2, 3.5, 0.34]] as const) {
      const beamM = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 18), shaftM);
      beamM.position.set(sx, 8.8, sz); beamM.rotation.set(0, 0.25, rotZ); beamM.layers.set(NOINK); P.add(beamM);
    }
  }

  private buildElevatorRig() {
    const P = this.palaceGroup;
    const M = {
      wood: lam("rigWood", () => ({ map: beam() })),
      plank: lam("platPlank", () => ({ map: rep(hallFloorTex(), 2, 2) })),
      steel: phongMetal("#7c899e", steelMetalTex("steelHoist", "#7c899e", "#dce6f5")),
      tooth: phongMetal("#626e82", steelMetalTex("toothSteel", "#68758a", "#b4c1d4")),
      catchRed: twoTone(new THREE.MeshPhongMaterial({ color: "#cf3c42", specular: "#ffe2d6", shininess: 40 }), 0.12),
      brass: phongMetal("#e4b14a", steelMetalTex("brassGear", "#c48d2f", "#ffe596")),
      rope: lam("hempRope", () => ({ map: rep(ropeTex(), 1, 6) })),
      crate: lam("crateWood", () => ({ map: beam(), color: "#d49b5c" })),
    };

    // Stationary 14.2m Elevator Shaft Frame (x = +-1.45) + Physical Toothed Guide Rails (x = +-1.24)
    const sb = new Batch();
    for (const sx of [-1, 1]) {
      // outer timber post
      sb.add(boxGeo(V(sx * 1.48 - 0.14, 0, -0.18), V(sx * 1.48 + 0.14, TOWER_H, 0.18), 2), M.wood);
      // heavy floor timber sleeper
      sb.add(boxGeo(V(sx * 1.48 - 0.45, 0, -0.75), V(sx * 1.48 + 0.45, 0.26, 0.75), 2), M.wood);
      // vertical steel spine rail
      sb.add(boxGeo(V(sx * 1.31 - 0.04, 0.1, -0.09), V(sx * 1.31 + 0.04, TOWER_H - 0.4, 0.09), 0), M.steel);
      // 42 physical saw-tooth iron ratchet blocks facing INWARD every 0.30 m!
      for (let ty = 0.45; ty < 13.0; ty += 0.30) {
        const tGeo = new THREE.BoxGeometry(0.14, 0.11, 0.14);
        tGeo.rotateZ(sx * 0.36);
        tGeo.translate(sx * 1.21, ty, 0);
        sb.add(tGeo, M.tooth);
      }
    }
    // Overhead crosshead beam (y = 13.8..14.3)
    sb.add(boxGeo(V(-1.75, TOWER_H - 0.55, -0.26), V(1.75, TOWER_H, 0.26), 2), M.wood);
    sb.add(boxGeo(V(-0.35, TOWER_H - 1.1, -0.22), V(0.35, TOWER_H - 0.5, 0.22), 0), M.steel);
    sb.build(P);

    // Overhead spinning iron pulley sheave wheel at [0, TOWER_H - 0.75, 0]
    this.sheaveWheel.position.set(0, TOWER_H - 0.75, 0);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24).rotateX(Math.PI / 2), M.steel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 14).rotateX(Math.PI / 2), M.brass);
    this.sheaveWheel.add(rim, hub);
    for (let a = 0; a < 4; a++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 0.09), M.steel);
      sp.rotation.z = (a * Math.PI) / 4;
      this.sheaveWheel.add(sp);
    }
    this.sheaveWheel.traverse((o) => { o.castShadow = true; });
    P.add(this.sheaveWheel);

    // Moving Elevator Platform Group (origin at deck bottom center y = elev.platY)
    const plat = this.platformGroup;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.18, 1.8), M.plank);
    deck.position.set(0, 0.09, 0); deck.castShadow = true; deck.receiveShadow = true;
    plat.add(deck);
    // Iron corner shoes & rear safety rail
    for (const sx of [-1, 1]) {
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.45, 0.14), M.steel);
      stile.position.set(sx * 1.07, 1.32, 0); stile.castShadow = true;
      plat.add(stile);
    }
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.08), M.wood);
    backRail.position.set(0, 1.05, 0.85); plat.add(backRail);
    for (const sx of [-1.02, 1.02]) {
      const rp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), M.wood);
      rp.position.set(sx, 0.55, 0.85); plat.add(rp);
    }

    // Cargo Group (wooden freight crate + burlap drum, right half of deck so Otis clears it on left x = -0.35)
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.88, 0.88), M.crate);
    crate1.position.set(0.56, 0.62, 0.18); crate1.castShadow = true; crate1.receiveShadow = true;
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 0.58), M.crate);
    crate2.position.set(0.52, 1.34, 0.15); crate2.rotation.y = 0.25; crate2.castShadow = true;
    this.cargoGroup.add(crate1, crate2);
    plat.add(this.cargoGroup);

    // Unsafe early hoist plain overhead bar (no spring, no catches - used in Beat 3)
    const plainBar = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.12, 0.16), M.wood);
    plainBar.position.set(0, 2.48, 0);
    const plainHook = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 16), M.steel);
    plainHook.position.set(0, 2.66, 0);
    this.unsafeFrame.add(plainBar, plainHook);
    plat.add(this.unsafeFrame);

    // Otis Patent Safety Crosshead Mechanism (Beats 1, 4, 5)
    const sg = this.safetyGroup;
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.16, 0.22), M.wood);
    crossBeam.position.set(0, 2.40, 0); crossBeam.castShadow = true; sg.add(crossBeam);

    // Arched Steel Wagon Leaf Spring (left & right leaf wings meeting at center brass saddle)
    const wingGeo = new THREE.BoxGeometry(0.82, 0.06, 0.14);
    this.springL = new THREE.Mesh(wingGeo, M.brass);
    this.springR = new THREE.Mesh(wingGeo, M.brass);
    this.saddleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), M.brass);
    this.rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), M.steel);
    sg.add(this.springL, this.springR, this.saddleMesh, this.rodMesh);

    // Twin linkage bars + Hinged Iron Pawl Catches (bite right into toothed rails at x = +-1.22!)
    const linkGeo = new THREE.BoxGeometry(0.95, 0.05, 0.06);
    this.linkL = new THREE.Mesh(linkGeo, M.steel);
    this.linkR = new THREE.Mesh(linkGeo, M.steel);
    sg.add(this.linkL, this.linkR);

    for (const [grp, sx] of [[this.pawlL, -1], [this.pawlR, 1]] as const) {
      grp.position.set(sx * 0.94, 2.42, 0);
      const dog = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.18), M.catchRed);
      dog.position.set(sx * 0.17, 0, 0);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10).rotateX(Math.PI / 2), M.brass);
      grp.add(dog, pin);
      grp.traverse((o) => { o.castShadow = true; });
      sg.add(grp);
    }
    plat.add(sg);
    P.add(plat);

    // Braided Lifting Rope (upper sheave drop + lower stub above spring saddle)
    const rGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.0, 12).translate(0, 0.5, 0);
    this.topRope = new THREE.Mesh(rGeo, M.rope);
    this.botRope = new THREE.Mesh(rGeo, M.rope);
    this.topRope.castShadow = this.botRope.castShadow = true;
    P.add(this.topRope, this.botRope);
  }

  private buildCity() {
    const C = this.cityGroup;
    const M = {
      street: lam("cityStreet", () => ({ map: rep(cobbleHD(), 14, 14) })),
      stone: lam("cityStone", () => ({ map: rep(stoneHD("skyStone"), 4, 8) })),
      brick: lam("cityBrick", () => ({ map: rep(brick(), 4, 8) })),
      skyA: lam("skyA", () => ({ map: rep(skyscraperTex("skyA", "#d8c4a6", "#f2ead8"), 1, 3) })),
      skyB: lam("skyB", () => ({ map: rep(skyscraperTex("skyB", "#b86b52", "#e8c8b0"), 1, 3) })),
      skyC: lam("skyC", () => ({ map: rep(skyscraperTex("skyC", "#8392ab", "#dfe6f0"), 1, 3) })),
      brass: phongMetal("#dfb14b", steelMetalTex("cabBrass", "#c4902c", "#ffe799")),
      steel: phongMetal("#505c6e", steelMetalTex("shaftSteel")),
      cabCage: new THREE.MeshLambertMaterial({ map: brassCabTex(), transparent: true, alphaTest: 0.15, side: THREE.DoubleSide }),
    };

    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2), M.street);
    gnd.position.set(CITY_X, 0, 0); gnd.receiveShadow = true; C.add(gnd);

    // Central Flagship Shaft Building framing the ascending cutaway passenger elevator (at x = CITY_X)
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1, 0.9), M.steel);
      rail.position.set(CITY_X + sx * 1.38, 0, -1.0);
      this.shaftRails.add(rail);
    }
    C.add(this.shaftRails);

    // side brick wings flanking the shaft (rise up to 48 m, leaving flagship penthouse at 54 m proud atop!)
    for (const [x0, x1] of [[-7.0, -1.6], [1.6, 7.0]]) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1, 6), x0 < 0 ? M.skyA : M.skyB);
      mesh.position.set(CITY_X + (x0 + x1) / 2, 0.5, 2.4);
      mesh.castShadow = true; mesh.receiveShadow = true;
      C.add(mesh);
      this.towers.push({ mesh, baseH: 15, growH: 33 });
    }

    // Central flagship core + Flanking Manhattan skyscrapers rising high into golden clouds
    const centerCore = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1, 5.2), M.skyA);
    centerCore.position.set(CITY_X, 0.5, 2.6); centerCore.castShadow = true; centerCore.receiveShadow = true;
    C.add(centerCore);
    this.towers.push({ mesh: centerCore, baseH: 15.6, growH: 38.0 });

    const layout: [number, number, number, number, number, number, THREE.Material][] = [
      [-15, 12, 9, 8, 16, 42, M.skyC], [15, 14, 9, 8, 17, 45, M.skyA],
      [-25, 24, 11, 10, 20, 56, M.skyB], [25, 22, 11, 10, 19, 52, M.skyC],
      [-9, 32, 12, 10, 22, 62, M.skyA], [10, 30, 12, 10, 21, 58, M.skyB],
      [-34, 38, 13, 12, 18, 66, M.skyC], [34, 36, 13, 12, 18, 64, M.skyA],
    ];
    for (const [ox, oz, w, d, bH, gH, mat] of layout) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), mat);
      m.position.set(CITY_X + ox, 0.5, oz); m.castShadow = true; m.receiveShadow = true;
      C.add(m);
      this.towers.push({ mesh: m, baseH: bH, growH: gH });
    }

    // Rooftop flagship crown / parapet rising with grow (at CITY_X, y = 16 -> 54 m)
    const crown = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 5.4), M.stone);
    crown.position.set(0, 0, 1.2);
    crown.receiveShadow = true; crown.castShadow = true;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 7, 10), M.brass);
    spire.position.set(2.4, 3.8, 1.8);
    this.flagshipGroup.add(crown, spire);
    C.add(this.flagshipGroup);

    // Ornate Brass & Glass Cutaway Passenger Cab riding cleanly outside centerCore (z = -1.0)
    const cg = this.passCabGroup;
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 1.7), M.brass);
    cabFloor.position.set(0, 0.09, 0);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 1.75), M.brass);
    cabRoof.position.set(0, 2.55, 0);
    const grilleF = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.38), M.cabCage);
    grilleF.position.set(0, 1.32, -0.82);
    const grilleB = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.38), lam("cabWarmBack", () => ({ color: "#d8c08a" })));
    grilleB.position.set(0, 1.32, 0.82);
    cg.add(cabFloor, cabRoof, grilleF, grilleB);
    C.add(cg);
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

  private poseMechanics(elev: ElevState) {
    this.platformGroup.position.set(0, elev.platY, 0);
    this.cargoGroup.visible = elev.hasCargo;
    this.unsafeFrame.visible = !elev.hasSafety;
    this.safetyGroup.visible = elev.hasSafety;

    // Arched leaf spring & hinged catches
    const bow = elev.springBow; // +1 arched tight, -0.35 snapped open
    const saddleY = 2.48 + 0.30 * bow;
    this.saddleMesh.position.set(0, saddleY, 0);
    this.rodMesh.position.set(0, saddleY + 0.14, 0);
    const leafTilt = 0.34 * bow;
    this.springL.position.set(-0.46, 2.46 + 0.14 * bow, 0); this.springL.rotation.z = leafTilt;
    this.springR.position.set(0.46, 2.46 + 0.14 * bow, 0);  this.springR.rotation.z = -leafTilt;

    // Catches pivot inward (+0.62 rad) when disengaged, horizontal/bite (-0.08 rad) when locked into toothed rails
    const cAng = THREE.MathUtils.lerp(0.62, -0.08, elev.catchLock);
    this.pawlL.rotation.z = -cAng;
    this.pawlR.rotation.z = cAng;
    // Link arms connect saddle to catch levers
    this.linkL.position.set(-0.48, 2.44 + 0.15 * bow, 0.08); this.linkL.rotation.z = leafTilt * 0.85;
    this.linkR.position.set(0.48, 2.44 + 0.15 * bow, 0.08);  this.linkR.rotation.z = -leafTilt * 0.85;

    // Lifting rope & sheave wheel
    const attachY = elev.platY + (elev.hasSafety ? saddleY + 0.32 : 2.66);
    const topY = TOWER_H - 0.75;
    this.sheaveWheel.rotation.z = -elev.platY * 1.1;
    if (!elev.ropeCut) {
      this.topRope.visible = true; this.botRope.visible = false;
      this.topRope.position.set(0, attachY, 0);
      this.topRope.scale.set(1, Math.max(0.1, topY - attachY), 1);
      this.topRope.rotation.set(0, 0, 0);
    } else {
      const cutY = Math.min(topY - 0.4, attachY + 0.55);
      this.botRope.visible = true;
      this.botRope.position.set(0, attachY, 0);
      this.botRope.scale.set(1, 0.52, 1);
      this.botRope.rotation.z = 0.28; // slack cut lower rope leans gently
      const upperStart = Math.min(topY - 0.25, cutY + elev.cutGap);
      this.topRope.visible = topY - upperStart > 0.15;
      this.topRope.position.set(0, upperStart, 0);
      this.topRope.scale.set(1, Math.max(0.1, topY - upperStart), 1);
      this.topRope.rotation.set(0, 0, 0);
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const elev: ElevState = elevAt(id, t);

    // Camera
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    // Toggle Palace vs Skyline zone cleanly
    const inPalace = s.light === "interior";
    this.palaceGroup.visible = inPalace;
    this.cityGroup.visible = !inPalace;

    // Light rig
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

    // Sky, fog, clouds, sun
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
    }

    if (inPalace) {
      this.poseMechanics(elev);
    } else {
      const sh = 15.6 + 38 * elev.skyGrow;
      this.shaftRails.scale.y = sh;
      this.shaftRails.position.y = sh / 2;
      this.passCabGroup.position.set(CITY_X, elev.passCabY, -1.0);
      for (const tw of this.towers) {
        const h = tw.baseH + tw.growH * elev.skyGrow;
        tw.mesh.scale.y = h;
        tw.mesh.position.y = h / 2;
      }
      this.flagshipGroup.visible = s.mode === "skyline";
      this.flagshipGroup.position.set(CITY_X, 16 + 38 * elev.skyGrow - 0.6, 0.2);
    }

    // Cast & VFX billboards
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, elev, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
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
    for (const p of st.fx) {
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
