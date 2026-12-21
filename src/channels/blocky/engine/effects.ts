/**
 * Deterministic 3D Effects System (`src/channels/blocky/engine/effects.ts`).
 * Renders pooled diagonal rain streaks, rising underwater bubbles, water surface ripple rings,
 * and comic breath/sneeze puffs without per-frame allocations.
 */
import * as THREE from "three";
import type { FxSpec, V3 } from "./types";

const MAX_RAIN = 240;
const MAX_BUBBLES = 96;
const MAX_RIPPLES = 20;
const MAX_PUFFS = 24;

function hash01(i: number, k: number): number {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export class BlockyEffectsManager {
  readonly root = new THREE.Group();

  private rainInst: THREE.InstancedMesh;
  private bubbleInst: THREE.InstancedMesh;
  private rippleInst: THREE.InstancedMesh;
  private puffInst: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();

  constructor() {
    // 1. Diagonal rain streaks (camera-centered volume)
    const rainGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 1.35, 4);
    const rainMat = new THREE.MeshBasicMaterial({
      color: "#d4e6f5",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.rainInst = new THREE.InstancedMesh(rainGeo, rainMat, MAX_RAIN);
    this.rainInst.frustumCulled = false;
    this.rainInst.count = 0;
    this.root.add(this.rainInst);

    // 2. Underwater air bubbles
    const bubGeo = new THREE.SphereGeometry(0.065, 10, 8);
    const bubMat = new THREE.MeshStandardMaterial({
      color: "#eefbff",
      emissive: "#a8eaff",
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    });
    this.bubbleInst = new THREE.InstancedMesh(bubGeo, bubMat, MAX_BUBBLES);
    this.bubbleInst.frustumCulled = false;
    this.bubbleInst.count = 0;
    this.root.add(this.bubbleInst);

    // 3. Expanding white water surface ripple rings
    const ripGeo = new THREE.RingGeometry(0.86, 1.0, 28);
    ripGeo.rotateX(-Math.PI * 0.5);
    const ripMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rippleInst = new THREE.InstancedMesh(ripGeo, ripMat, MAX_RIPPLES);
    this.rippleInst.frustumCulled = false;
    this.rippleInst.count = 0;
    this.root.add(this.rippleInst);

    // 4. Comic white sneeze / breath puffs
    const puffGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const puffMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    this.puffInst = new THREE.InstancedMesh(puffGeo, puffMat, MAX_PUFFS);
    this.puffInst.frustumCulled = false;
    this.puffInst.count = 0;
    this.root.add(this.puffInst);
  }

  update(localFrame: number, camPos: V3, camLook: V3, fx?: FxSpec): void {
    // 1. Rain
    const rainAmt = Math.max(0, Math.min(1, fx?.rainIntensity ?? 0));
    const rainCount = Math.round(rainAmt * MAX_RAIN);
    if (rainCount > 0) {
      const cx = (camPos[0] + camLook[0]) * 0.5;
      const cy = (camPos[1] + camLook[1]) * 0.5;
      const cz = (camPos[2] + camLook[2]) * 0.5;
      for (let i = 0; i < rainCount; i++) {
        const rx = (hash01(i, 1) - 0.5) * 14;
        const rz = (hash01(i, 2) - 0.5) * 14;
        const t = ((localFrame * 0.09 + hash01(i, 3)) % 1.0);
        const ry = cy + 6.5 - t * 13.0;
        this.dummy.position.set(cx + rx - t * 0.9, ry, cz + rz);
        this.dummy.rotation.set(0, 0, -0.10);
        this.dummy.scale.set(1, 0.8 + hash01(i, 4) * 0.6, 1);
        this.dummy.updateMatrix();
        this.rainInst.setMatrixAt(i, this.dummy.matrix);
      }
      this.rainInst.instanceMatrix.needsUpdate = true;
    }
    this.rainInst.count = rainCount;

    // 2. Bubbles
    let bIdx = 0;
    for (const src of fx?.bubblesFrom ?? []) {
      const rate = src.rate ?? 14;
      const spread = src.spread ?? 0.35;
      const speed = src.riseSpeed ?? 0.095;
      for (let k = 0; k < rate && bIdx < MAX_BUBBLES; k++) {
        const life = ((localFrame * speed * (0.75 + 0.5 * hash01(k, 11)) + hash01(k, 17)) % 1.0);
        const bx = src.pos[0] + (hash01(k, 23) - 0.5) * spread + Math.sin(localFrame * 0.18 + k) * 0.08;
        const by = src.pos[1] + life * 3.4;
        const bz = src.pos[2] + (hash01(k, 29) - 0.5) * spread;
        const s = (0.55 + hash01(k, 31) * 0.95) * Math.min(1, life * 4) * (1 - life * 0.3);
        this.dummy.position.set(bx, by, bz);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(s);
        this.dummy.updateMatrix();
        this.bubbleInst.setMatrixAt(bIdx++, this.dummy.matrix);
      }
    }
    if (bIdx > 0) this.bubbleInst.instanceMatrix.needsUpdate = true;
    this.bubbleInst.count = bIdx;

    // 3. Water ripples
    let rIdx = 0;
    for (const rip of fx?.ripplesAt ?? []) {
      const baseR = rip.radius ?? 1.15;
      const spd = rip.speed ?? 0.032;
      for (let ring = 0; ring < 2 && rIdx < MAX_RIPPLES; ring++) {
        const t = ((localFrame * spd + ring * 0.5) % 1.0);
        const rad = baseR * (0.35 + t * 0.95);
        this.dummy.position.set(rip.pos[0], rip.pos[1], rip.pos[2]);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(rad, 1, rad);
        this.dummy.updateMatrix();
        this.rippleInst.setMatrixAt(rIdx++, this.dummy.matrix);
      }
    }
    if (rIdx > 0) this.rippleInst.instanceMatrix.needsUpdate = true;
    this.rippleInst.count = rIdx;

    // 4. Sneeze / breath puffs
    let pIdx = 0;
    for (const pf of fx?.puffsAt ?? []) {
      const sc = pf.scale ?? 1.0;
      const dir = pf.dir ?? [0, 0.4, 1];
      for (let k = 0; k < 5 && pIdx < MAX_PUFFS; k++) {
        const t = ((localFrame * 0.07 + k * 0.2) % 1.0);
        this.dummy.position.set(
          pf.pos[0] + dir[0] * t * 0.85 + (hash01(k, 41) - 0.5) * 0.25,
          pf.pos[1] + dir[1] * t * 0.85 + t * 0.22,
          pf.pos[2] + dir[2] * t * 0.85 + (hash01(k, 43) - 0.5) * 0.25,
        );
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(sc * (0.65 + t * 0.75) * (1 - t * 0.55));
        this.dummy.updateMatrix();
        this.puffInst.setMatrixAt(pIdx++, this.dummy.matrix);
      }
    }
    if (pIdx > 0) this.puffInst.instanceMatrix.needsUpdate = true;
    this.puffInst.count = pIdx;
  }
}
