// 3D world for "The Three Fishermen":
//   - Unified harbor bay with animated wave shimmer, distant village cottages & red-white coastal lighthouse
//   - Zone "pier": oak plank wharf, dynamic fish baskets (0 / 10 / 20 / crates), savings chest, NEXT MORNING sign, & 5-boat trawler fleet
//   - Zone "market": cobblestone harbor plaza with sizzle campfire grill, striped fish market stall, roast feast table, chest & gear display
//   - Zone "boat": open-water wooden trawler deck with davit hoisting a bulging 20-fish net from the sea
import * as THREE from "three";
import { Kit } from "../tacoma/build";
import { twoTone, untone, TONE, CHAR } from "../tacoma/shade";
import { NOINK } from "../tacoma/ink";
import {
  basketTex, fishPileTex, awningTex, lighthouseTex, netMeshTex, chestTex, boatHullTex, harborSignTex,
  ropeTex, barrelTex, sackTex, lanternTex, fabricTex,
  rep, planksHD, stoneHD, brick, cloudHD, CLOUD_DAY, CLOUD_GOLD, cobbleHD, facadeHD, roofHD, grassHD, water, ctex,
} from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, FisherState, camAt, fisherAt } from "./story";

let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) kitP = Promise.resolve({} as Kit);
  return kitP;
};

const discTex = () => ctex("fiSunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("fiSunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

const lam = (mat: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(mat), 0.16);
const V3v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---- Set-dressing primitive builders (shared across all zones) ----

/** Rope coil sitting on the ground — 3 stacked torus rings */
function makeRopeCoil(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const rm = lam({ map: ropeTex() });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 16).rotateX(Math.PI / 2), rm);
    ring.position.y = 0.08 + i * 0.12;
    ring.rotation.z = i * 0.4;
    g.add(ring);
  }
  g.scale.setScalar(scale);
  return g;
}

/** Wooden barrel standing upright */
function makeBarrel(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const bm = lam({ map: barrelTex() });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.72, 12), bm);
  body.position.y = 0.36; body.castShadow = true;
  g.add(body);
  g.scale.setScalar(scale);
  return g;
}

/** Burlap sack pile (2–3 sacks) */
function makeSackPile(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const sm = lam({ map: sackTex() });
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), sm);
  s1.position.set(0, 0.18, 0); s1.scale.set(1.2, 0.7, 0.9);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sm);
  s2.position.set(0.18, 0.15, 0.1); s2.scale.set(1.0, 0.65, 0.85);
  const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), sm);
  s3.position.set(-0.1, 0.38, 0.05); s3.scale.set(0.9, 0.6, 0.8);
  g.add(s1, s2, s3);
  g.scale.setScalar(scale);
  return g;
}

/** Hanging lantern on a post hook */
function makeLantern(postH = 2.0): THREE.Group {
  const g = new THREE.Group();
  const wood = lam({ map: rep(planksHD(), 1, 1) });
  // Post
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, postH, 0.08), wood);
  post.position.y = postH / 2; post.castShadow = true;
  // Hook arm
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), wood);
  hook.position.set(0.18, postH - 0.08, 0);
  // Lantern body — warm glowing box
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22),
    new THREE.MeshStandardMaterial({ color: "#ffd860", emissive: "#ffb020", emissiveIntensity: 0.65 }));
  body.position.set(0.35, postH - 0.32, 0); body.layers.set(NOINK);
  // Iron frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.26), lam({ color: "#2e2a24" }));
  frame.position.set(0.35, postH - 0.14, 0);
  const frameB = frame.clone();
  frameB.position.set(0.35, postH - 0.5, 0);
  g.add(post, hook, body, frame, frameB);
  return g;
}

/** Simple buoy — colored ball on water */
function makeBuoy(col = "#d44638", scale = 1): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lam({ color: col }));
  m.scale.setScalar(scale);
  m.castShadow = true;
  return m;
}

/** Hanging dried fish on a rope (decorative market element) */
function makeHangingFish(): THREE.Group {
  const g = new THREE.Group();
  const rm = lam({ color: "#7a5228" });
  // Rope line
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 6), rm);
  rope.position.y = 0;
  g.add(rope);
  // 4 fish hanging from the rope
  const fishMat = lam({ map: fishPileTex() });
  for (let i = 0; i < 4; i++) {
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), fishMat);
    fish.scale.set(1.3, 0.6, 0.5);
    fish.position.set(0, -0.6 + i * 0.35, 0.05);
    g.add(fish);
  }
  return g;
}

function makeBoat(hullCol: string, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const hullMat = lam({ map: boatHullTex(hullCol) });
  const woodMat = lam({ map: planksHD() });
  const cabMat = lam({ color: "#f2ece1" });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 1.5), hullMat);
  hull.position.y = 0.48; hull.castShadow = true;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.3, 4).rotateZ(Math.PI / 2).rotateX(Math.PI / 4), hullMat);
  bow.position.set(-2.35, 0.52, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 1.1), cabMat);
  cab.position.set(0.6, 1.45, 0); cab.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 1.25), lam({ color: "#cf463a" }));
  roof.position.set(0.6, 2.08, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8), woodMat);
  mast.position.set(-0.55, 2.1, 0);
  g.add(hull, bow, cab, roof, mast);
  g.scale.setScalar(scale);
  return g;
}

export class World {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.56);
  private fill = new THREE.DirectionalLight("#ffffff", 0);
  private fog = new THREE.Fog("#b8d0ec", 28, 280);
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<"day" | "morning" | "golden", THREE.CanvasTexture[]>;
  private seaTex!: THREE.Texture;

  private pierGroup = new THREE.Group();
  private marketGroup = new THREE.Group();
  private boatGroup = new THREE.Group();

  // Dynamic handles
  private fishMounds: THREE.Mesh[] = [];
  private bigCrates!: THREE.Group;
  private pierChest!: THREE.Group;
  private fleetBoats: THREE.Group[] = [];
  private morningSign!: THREE.Group;
  private mktFeast!: THREE.Group;
  private mktChest!: THREE.Group;
  private mktChestLid!: THREE.Mesh;
  private mktGear!: THREE.Group;
  private heroBoat!: THREE.Group;
  private netBag!: THREE.Group;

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
    this.sky.layers.set(NOINK); R.add(this.sky);

    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: "#ffcf9e", fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffd9a0", blending: THREE.AdditiveBlending, transparent: true, opacity: 0.72, fog: false, depthWrite: false }));
    this.sunDisc.layers.set(NOINK); this.sunHalo.layers.set(NOINK);
    R.add(this.sunDisc, this.sunHalo);

    const dayC = [0, 1, 2, 3].map((i) => cloudHD(i, CLOUD_DAY));
    const goldC = [0, 1, 2, 3].map((i) => cloudHD(i, CLOUD_GOLD));
    this.cloudMaps = { day: dayC, morning: dayC, golden: goldC };
    const ring: [number, number, number, number][] = [[140, 24, 18, 17], [160, 23, 52, 22], [170, 27, 86, 19], [165, 22, 124, 16], [170, 25, 212, 20], [160, 23, 252, 17], [165, 25, 294, 19], [160, 26, 334, 18]];
    for (let i = 0; i < ring.length; i++) {
      const [dist, y, az, s] = ring[i], r2 = THREE.MathUtils.degToRad(az);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.4, s * 0.7), new THREE.MeshBasicMaterial({ map: dayC[i % 4], transparent: true, depthWrite: false }));
      m.position.set(Math.sin(r2) * dist, y, Math.cos(r2) * dist);
      m.layers.set(NOINK); R.add(m); this.clouds.push(m);
    }

    this.buildHarborBackdrop(R);
    this.buildPier();
    this.buildMarket();
    this.buildBoatDeck();
    R.add(this.pierGroup, this.marketGroup, this.boatGroup);
  }

  private buildHarborBackdrop(R: THREE.Group) {
    this.seaTex = rep(water(), 22, 16);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(280, 220).rotateX(-Math.PI / 2), lam({ map: this.seaTex }));
    sea.position.set(0, -1.25, 70); sea.receiveShadow = true; R.add(sea);

    // Distant coastal village hills + colorful cottages + red-white lighthouse across the harbor bay (z > 42)
    const hillMat = lam({ map: rep(grassHD(), 8, 8) });
    for (const [hx, hz, rx, ry] of [[-24, 52, 22, 9], [18, 56, 26, 10], [-2, 66, 32, 12]] as const) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(rx, ry, 8), hillMat);
      h.position.set(hx, ry * 0.35 - 1.2, hz); R.add(h);
    }

    const wallCols = ["#f2dfd0", "#e8c488", "#d89a84", "#b8cde0"];
    const cottages: [number, number, number, number][] = [[-22, 42, 4.2, 3.2], [-16, 44, 3.8, 3.0], [-10, 45, 4.4, 3.4], [12, 43, 4.0, 3.1], [19, 44, 4.5, 3.5]];
    cottages.forEach(([cx, cz, w, h], i) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.6), lam({ map: facadeHD(`cot${i}`, w, h, { wall: wallCols[i % 4], shutter: "#5d7a96", door: true }) }));
      body.position.set(cx, h / 2 - 0.8, cz);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 2.0, 4).rotateY(Math.PI / 4), lam({ map: roofHD("#c24a38") }));
      rf.position.set(cx, h + 0.15, cz);
      R.add(body, rf);
    });

    // Iconic Coastal Red & White Striped Lighthouse on stone jetty island (-7.5, y, 40)
    const lh = new THREE.Group();
    lh.position.set(-7.5, -0.8, 40);
    const jetty = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 1.8, 12), lam({ map: rep(stoneHD("lhJet"), 2, 1) }));
    jetty.position.y = -0.35;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 9.5, 16), lam({ map: lighthouseTex() }));
    tower.position.y = 4.75;
    const dome = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 12), lam({ color: "#cf3c32" }));
    dome.position.y = 10.6;
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.9, 12), new THREE.MeshStandardMaterial({ color: "#fff3b0", emissive: "#ffe078", emissiveIntensity: 1.5 }));
    beacon.position.y = 9.85; beacon.layers.set(NOINK);
    lh.add(jetty, tower, dome, beacon);
    R.add(lh);

    // ---- BACKDROP SET DRESSING: trees, fences, seagulls, buoys ----
    // Simple coniferous trees (cypress/pine silhouettes) around the cottages
    const treeMat = lam({ color: "#3d6b3f" });
    const trunkMat = lam({ color: "#5a3a1e" });
    const treePositions: [number, number][] = [[-26, 48], [-8, 46], [8, 48], [22, 46], [0, 58], [-18, 52], [14, 50]];
    for (const [tx, tz] of treePositions) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.0, 6), trunkMat);
      trunk.position.set(tx, 0.5, tz);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 8), treeMat);
      crown.position.set(tx, 3.8, tz);
      R.add(trunk, crown);
    }

    // Wooden fence segments near the nearest cottages
    const fenceMat = lam({ map: rep(planksHD(), 2, 1) });
    for (const [fx, fz, rot] of [[-24, 40, 0.3], [14, 41, -0.2], [-12, 42, 0.1]] as const) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.12, 0.08), fenceMat);
      rail.position.set(fx, 0.55, fz); rail.rotation.y = rot;
      const rail2 = rail.clone();
      rail2.position.y = 1.0;
      for (let i = -1; i <= 1; i++) {
        const pst = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), fenceMat);
        pst.position.set(fx + i * 1.5 * Math.cos(rot), 0.6, fz + i * 1.5 * Math.sin(rot));
        R.add(pst);
      }
      R.add(rail, rail2);
    }

    // Distant buoys in the harbor water
    for (const [bx, bz, bc] of [[-14, 36, "#d44638"], [10, 38, "#f5c224"], [-4, 32, "#ffffff"], [8, 34, "#2e6ba6"]] as const) {
      const buoy = makeBuoy(bc, 1.1);
      buoy.position.set(bx, -0.9, bz);
      R.add(buoy);
    }
  }

  private buildPier() {
    const G = this.pierGroup;
    const wood = lam({ map: rep(planksHD(), 6, 4) });
    const stone = lam({ map: rep(stoneHD("pierSt"), 3, 2) });
    const bsk = lam({ map: basketTex() });
    const fsh = lam({ map: fishPileTex() });
    const chst = lam({ map: chestTex() });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(28, 0.45, 16), wood);
    deck.position.set(0, -0.22, -5.5); deck.receiveShadow = true; G.add(deck);
    for (const bx of [-4.2, -2.5, 2.5, 4.2]) {
      const boll = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.85, 10), stone);
      boll.position.set(bx, 0.42, 2.2); G.add(boll);
    }

    // 3 Fisherman Baskets & Fish Mounds placed cleanly in FRONT of their feet (z = -2.35 -> unobstructed visibility!)
    for (const [bx, bz] of [[1.55, -2.35], [0.0, -2.35], [-1.55, -2.35]] as const) {
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.34, 14), bsk);
      tub.position.set(bx, 0.17, bz); tub.castShadow = true; G.add(tub);
      const pile = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), fsh);
      pile.position.set(bx, 0.30, bz); pile.scale.set(1, 0.55, 1); G.add(pile);
      this.fishMounds.push(pile);
    }

    // F2 Chest on Pier (center beside F2)
    this.pierChest = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.48), chst);
    cb.position.set(0.62, 0.23, -2.25); cb.castShadow = true;
    this.pierChest.add(cb); G.add(this.pierChest);

    // F3 Overflowing Stacked Crates + Net Bales
    this.bigCrates = new THREE.Group();
    const crMat = wood;
    const netMat = lam({ map: netMeshTex() });
    for (const [cx, cy, cz] of [[-2.35, 0.25, -1.35], [-2.35, 0.72, -1.4], [-2.95, 0.25, -1.1]] as const) {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.56), crMat);
      cr.position.set(cx, cy, cz); cr.castShadow = true;
      const fp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), fsh);
      fp.position.set(cx, cy + 0.2, cz); fp.scale.set(1, 0.5, 1);
      this.bigCrates.add(cr, fp);
    }
    const netRoll = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), netMat);
    netRoll.position.set(-2.9, 0.36, -1.9); this.bigCrates.add(netRoll);
    G.add(this.bigCrates);

    // ---- PIER SET DRESSING: rope coils, barrels, lanterns, buoys ----
    // Rope coils scattered along the pier edges
    const rc1 = makeRopeCoil(1.1);
    rc1.position.set(5.2, 0, -1.5);
    const rc2 = makeRopeCoil(0.9);
    rc2.position.set(-5.0, 0, -2.0);
    rc2.rotation.y = 0.8;
    const rc3 = makeRopeCoil(0.8);
    rc3.position.set(3.4, 0, 1.5);

    // Barrels along the pier back edge
    const br1 = makeBarrel(1.0);
    br1.position.set(6.2, 0, -0.5);
    const br2 = makeBarrel(0.85);
    br2.position.set(6.6, 0, -1.4);
    br2.rotation.y = 0.6;
    const br3 = makeBarrel(0.95);
    br3.position.set(-6.0, 0, -0.8);

    // Sack piles near fishing baskets
    const sp1 = makeSackPile(1.0);
    sp1.position.set(3.0, 0, -2.5);
    const sp2 = makeSackPile(0.85);
    sp2.position.set(-3.6, 0, -2.8);

    // Lanterns on the pier corners
    const ln1 = makeLantern(2.2);
    ln1.position.set(7.5, 0, 1.8);
    const ln2 = makeLantern(2.0);
    ln2.position.set(-7.5, 0, 1.8);

    // Buoys floating near the pier edge
    for (const [bx, bz, bc] of [[4.5, 3.8, "#d44638"], [-3.2, 4.2, "#f5c224"], [1.0, 4.5, "#ffffff"]] as const) {
      const buoy = makeBuoy(bc, 0.9);
      buoy.position.set(bx, -0.85, bz);
      G.add(buoy);
    }

    G.add(rc1, rc2, rc3, br1, br2, br3, sp1, sp2, ln1, ln2);

    // Unlit "NEXT MORNING" Pier Signpost (post stops cleanly at bottom frame y=1.50)
    this.morningSign = new THREE.Group();
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.12), wood);
    sp.position.set(2.5, 0.78, -1.15);
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.78), new THREE.MeshBasicMaterial({ map: harborSignTex("nextMorn", "NEXT", "MORNING"), toneMapped: false }));
    sb.position.set(2.5, 1.85, -1.24); sb.rotation.y = Math.PI; sb.layers.set(NOINK);
    this.morningSign.add(sp, sb);
    G.add(this.morningSign);

    // 5 Spaced Docked Harbor Fishing Trawlers anchored cleanly without hull collisions
    const fleetCfg: [number, number, string, number][] = [
      [-5.6, 8.2, "#2e6ba6", 0.92],
      [-0.2, 9.2, "#3b7d5c", 0.92],
      [5.4, 8.6, "#b8453a", 0.90],
      [-3.4, 15.2, "#425f8c", 0.88],
      [2.8, 16.0, "#d4882a", 0.88],
    ];
    for (const [bx, bz, col, sc] of fleetCfg) {
      const b = makeBoat(col, sc);
      b.position.set(bx, -0.95, bz);
      b.rotation.y = (bx < 0 ? 0.25 : -0.25);
      G.add(b);
      this.fleetBoats.push(b);
    }
  }

  private buildMarket() {
    const G = this.marketGroup;
    const plaza = lam({ map: rep(cobbleHD(), 10, 6) });
    const wood = lam({ map: rep(planksHD(), 4, 3) });
    const brickM = lam({ map: rep(brick(), 4, 3) });
    const chst = lam({ map: chestTex() });
    const gold = new THREE.MeshStandardMaterial({ color: "#ffd84d", emissive: "#e09e12", emissiveIntensity: 0.22, metalness: 0.4, roughness: 0.25 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(28, 0.45, 15), plaza);
    deck.position.set(0, -0.22, -4.5); deck.receiveShadow = true; G.add(deck);

    // 1) Left Area (x = +4.8): Campfire Cooking Grill + 2 Roasting Fish
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.14, 8, 14).rotateX(Math.PI / 2), brickM);
    ring.position.set(4.8, 0.1, -1.2);
    const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 12), new THREE.MeshStandardMaterial({ color: "#ff7824", emissive: "#ff4d00", emissiveIntensity: 1.3 }));
    ember.position.set(4.8, 0.12, -1.2); ember.layers.set(NOINK);
    const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 12), lam({ color: "#3d4654" }));
    grate.position.set(4.8, 0.65, -1.2);
    for (const dx of [-0.18, 0.18]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.06), wood);
      post.position.set(4.8 + dx * 2.4, 0.33, -1.2);
      const gf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lam({ color: "#f28e3d" }));
      gf.position.set(4.8 + dx, 0.74, -1.2); gf.scale.set(1.4, 0.55, 0.7);
      G.add(post, gf);
    }
    G.add(ring, ember, grate);

    // 2) Center Area (x = 0.0): Red & Cream Harbor Fish Market Stall
    const cntr = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 1.1), wood);
    cntr.position.set(0.0, 0.48, -0.8); cntr.castShadow = true;
    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.8), lam({ map: fishPileTex() }));
    tray.position.set(-0.2, 1.0, -0.85);
    const awn = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 1.8), lam({ map: rep(awningTex(), 2, 1) }));
    awn.position.set(0.0, 2.55, -0.8); awn.rotation.x = 0.25;
    for (const sx of [-1.25, 1.25]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.45, 0.12), wood);
      p.position.set(sx, 1.22, -0.15); G.add(p);
    }
    const signM = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.55), new THREE.MeshBasicMaterial({ map: harborSignTex("freshSign", "FISH MARKET"), toneMapped: false }));
    signM.position.set(0.0, 2.15, -1.4); signM.rotation.y = Math.PI; signM.layers.set(NOINK);
    G.add(cntr, tray, awn, signM);

    // ---- MARKET SET DRESSING: hanging fish, barrels, sacks, crates, lanterns ----
    // Hanging dried fish at the market stall
    const hf1 = makeHangingFish();
    hf1.position.set(-0.9, 2.3, -0.4);
    const hf2 = makeHangingFish();
    hf2.position.set(0.9, 2.3, -0.4);

    // Barrels behind the market stall
    const mbr1 = makeBarrel(0.95);
    mbr1.position.set(1.5, 0, -0.2);
    const mbr2 = makeBarrel(1.05);
    mbr2.position.set(-1.6, 0, -0.3);
    mbr2.rotation.y = 1.2;

    // Sack piles near the campfire area
    const msp1 = makeSackPile(1.1);
    msp1.position.set(3.5, 0, -0.5);

    // Extra wooden crates stacked near the gear display
    const woodM = lam({ map: rep(planksHD(), 4, 3) });
    const xcr1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.5), woodM);
    xcr1.position.set(-3.0, 0.21, -0.6); xcr1.castShadow = true;
    const xcr2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.45), woodM);
    xcr2.position.set(-3.3, 0.19, -0.3); xcr2.rotation.y = 0.4; xcr2.castShadow = true;

    // Lanterns on market stall posts (warm ambient glow)
    const mln1 = makeLantern(2.4);
    mln1.position.set(2.8, 0, -0.2);
    const mln2 = makeLantern(2.4);
    mln2.position.set(-2.8, 0, -0.2);

    // Rope coil near the campfire
    const mrc = makeRopeCoil(0.9);
    mrc.position.set(5.8, 0, -0.6);

    G.add(hf1, hf2, mbr1, mbr2, msp1, xcr1, xcr2, mln1, mln2, mrc);

    // 3a) Right Area (x = -4.9): Fisherman 1 Feast Table (roast platter + gold mug)
    this.mktFeast = new THREE.Group();
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.14, 16), wood);
    tblTop.position.set(-4.95, 0.85, -1.35);
    const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.85, 10), wood);
    tblLeg.position.set(-4.95, 0.42, -1.35);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12), lam({ color: "#f5efe1" }));
    platter.position.set(-4.85, 0.95, -1.35);
    const roast = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), lam({ color: "#cf6829" }));
    roast.position.set(-4.85, 1.08, -1.35); roast.scale.set(1.3, 0.75, 0.9);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 10), gold);
    mug.position.set(-5.35, 1.03, -1.5);
    this.mktFeast.add(tblTop, tblLeg, platter, roast, mug);
    G.add(this.mktFeast);

    // 3b) Right Area (x = -4.6): Fisherman 2 Wooden Savings Chest with Opening Lid & Gold Coins!
    this.mktChest = new THREE.Group();
    this.mktChest.position.set(-4.6, 0, -1.2);
    const cBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.8), chst);
    cBody.position.set(0, 0.38, 0);
    const coins = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.6), gold);
    coins.position.set(0, 0.72, 0);
    this.mktChestLid = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.84), chst);
    this.mktChestLid.position.set(0, 0.85, 0.35);
    this.mktChest.add(cBody, coins, this.mktChestLid);
    G.add(this.mktChest);

    // 4) Gear Display (x = -1.6): Woven Fishing Net Bale & Boats for Fisherman 3 Purchase
    this.mktGear = new THREE.Group();
    const netBale = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 12), lam({ map: netMeshTex() }));
    netBale.position.set(-1.7, 0.58, -1.0);
    const boatPreview = makeBoat("#2e6ba6", 0.75);
    boatPreview.position.set(-2.5, -0.8, 5.2);
    this.mktGear.add(netBale, boatPreview);
    G.add(this.mktGear);
  }

  private buildBoatDeck() {
    const G = this.boatGroup;
    const hullMat = lam({ map: boatHullTex("#2e6ba6") });
    const wood = lam({ map: planksHD() });
    const netMat = lam({ map: netMeshTex() });
    const fishMat = lam({ map: fishPileTex() });

    this.heroBoat = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 3.2), hullMat);
    deck.position.set(0.8, 0.0, 0.4); deck.receiveShadow = true;
    const gunwale = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 0.25), wood);
    gunwale.position.set(0.8, 0.62, -1.1);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.85, 2.2), lam({ color: "#f2ece1" }));
    cab.position.set(2.4, 1.35, 0.6);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 10), wood);
    mast.position.set(-0.2, 2.5, 0.2);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), wood);
    boom.position.set(-1.1, 4.2, 0.2); boom.rotation.z = 0.28;
    this.heroBoat.add(deck, gunwale, cab, mast, boom);

    // ---- BOAT DECK SET DRESSING: crates, rope coils, bucket ----
    const boatWood = lam({ map: planksHD() });
    // Rope coil on deck
    const brc = makeRopeCoil(0.8);
    brc.position.set(2.8, 0.5, -0.4);
    // Wooden crate with fish
    const bcr = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.5), boatWood);
    bcr.position.set(-1.8, 0.68, -0.6); bcr.castShadow = true;
    const bfp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), fishMat);
    bfp.position.set(-1.8, 0.88, -0.6); bfp.scale.set(1, 0.5, 1);
    // Water bucket
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.3, 10), lam({ color: "#5a4a3a" }));
    bucket.position.set(3.2, 0.6, 0.6); bucket.castShadow = true;
    // Barrel on deck
    const bbr = makeBarrel(0.7);
    bbr.position.set(-2.5, 0.42, 0.5);

    this.heroBoat.add(brc, bcr, bfp, bucket, bbr);

    // Bulging Harvest Net bursting with shiny fish (clean outer net basket shell over solid upper mound of fish — zero z-fighting!)
    this.netBag = new THREE.Group();
    const bagShell = new THREE.Mesh(new THREE.SphereGeometry(1.12, 16, 14, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.75), netMat);
    bagShell.scale.set(1.05, 1.15, 1.0);
    const fishCore = new THREE.Mesh(new THREE.SphereGeometry(1.02, 14, 12), fishMat);
    fishCore.position.set(0, 0.38, 0);
    fishCore.scale.set(1.02, 0.85, 0.95);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 6), wood);
    cable.position.set(0, 2.2, 0);
    this.netBag.add(bagShell, fishCore, cable);
    this.netBag.position.set(-1.2, 0.6, 0.2);
    this.heroBoat.add(this.netBag);
    G.add(this.heroBoat);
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
    v = V3v(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const st3: FisherState = fisherAt(id, t);

    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V3v(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    this.pierGroup.visible = st3.zone === "pier";
    this.marketGroup.visible = st3.zone === "market";
    this.boatGroup.visible = st3.zone === "boat";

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

    this.seaTex.offset.x = (t * 0.014) % 1;
    this.seaTex.offset.y = (t * 0.008) % 1;

    const showSun = s.light === "golden" || s.light === "morning";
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

    // Pose dynamic zone items
    if (st3.zone === "pier") {
      const fills = [st3.fish1, st3.fish2, st3.fish3];
      for (let i = 0; i < 3; i++) {
        this.fishMounds[i].visible = fills[i] > 0.05;
        this.fishMounds[i].scale.set(1.0, 0.55 * Math.min(1.6, fills[i]), 1.0);
      }
      this.pierChest.visible = st3.chest2Open > 0.05;
      this.bigCrates.visible = st3.fish3 >= 2;
      this.morningSign.visible = st3.showMorningSign;
      this.fleetBoats.forEach((b, i) => {
        b.visible = i < st3.fleetCount;
        b.rotation.z = Math.sin(t * 1.4 + i) * 0.03;
      });
    } else if (st3.zone === "market") {
      this.mktFeast.visible = st3.showMarketFeast;
      this.mktChest.visible = st3.showMarketChest;
      this.mktChestLid.rotation.x = -1.05 * st3.chest2Open;
      this.mktGear.visible = st3.showGearDisplay;
    } else if (st3.zone === "boat") {
      this.heroBoat.rotation.z = Math.sin(t * 1.8) * 0.03;
      this.netBag.position.y = -0.3 + 1.55 * st3.netHaulK;
    }

    // Cast & VFX billboards
    const right = V3v(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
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
