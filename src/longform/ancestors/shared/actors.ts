/**
 * Pooled NOINK = 3 Character Billboard & Narrative FX Manager (`src/longform/ancestors/shared/actors.ts`).
 * Shares canvas texture pools across all 6 worlds so Part N+1 inherits exact actor poses/blobs.
 */
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxSparkle, fxSweat, fxShadow } from "./toon";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { ctex } from "./paint";
import type { ActorFrame, FxFrame, V3 } from "./types";

const makeBlobTex = () =>
  ctex("actorBlobLF", 128, 128, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 12, 64, 64, 62);
    gr.addColorStop(0, "rgba(115, 102, 130, 1)");
    gr.addColorStop(1, "rgba(255, 255, 255, 1)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export const SU = 0.00216;
const BODY_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const CARD = new THREE.PlaneGeometry(1, 1);
const BLANK_TEX = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export class CanvasPool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];

  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void): Req {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }

  flush(): void {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r); else want.set(r.key, [r]);
    }
    for (const [k, e] of this.live) {
      if (!want.has(k)) { this.live.delete(k); this.free.push(e); }
    }
    for (const [k, rs] of want) {
      let e = this.live.get(k);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(k, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

type ViewPick = { side: boolean; face: -1 | 0 | 1 };
const viewMem = new Map<string, ViewPick>();

const pickView = (id: string, yaw: number, pos: V3, camPos: V3): ViewPick => {
  const vx = camPos[0] - pos[0], vz = camPos[2] - pos[2];
  const d = Math.hypot(vx, vz) || 1;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const dotF = (fx * vx + fz * vz) / d;
  const dotR = (fz * vx - fx * vz) / d;
  const prev = viewMem.get(id);
  let side = Math.abs(dotF) < 0.42;
  if (prev && Math.abs(dotF) > 0.34 && Math.abs(dotF) < 0.50) side = prev.side;
  const face: -1 | 0 | 1 = side ? (dotR >= 0 ? 1 : -1) : (dotR > 0.14 ? 1 : dotR < -0.14 ? -1 : 0);
  const res = { side, face };
  viewMem.set(id, res);
  return res;
};

type ActorSlot = { mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; blob: THREE.Mesh; r?: Req };
type FxSlot = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; r?: Req };

export class CastManager {
  root = new THREE.Group();
  private pool = new CanvasPool();
  private actorSlots: ActorSlot[] = [];
  private fxSlots: FxSlot[] = [];

  private ensureActor(i: number): ActorSlot {
    while (this.actorSlots.length <= i) {
      const mat = cardShade(new THREE.MeshLambertMaterial({
        map: BLANK_TEX, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide,
      }));
      const mesh = new THREE.Mesh(BODY_GEO, mat);
      mesh.layers.set(NOINK);
      mesh.castShadow = true;
      mesh.frustumCulled = false;

      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMaterial(makeBlobTex()));
      blob.rotation.x = -Math.PI / 2;
      blob.layers.set(NOINK);
      blob.frustumCulled = false;
      this.root.add(mesh, blob);
      this.actorSlots.push({ mesh, mat, blob });
    }
    return this.actorSlots[i];
  }

  private ensureFx(i: number): FxSlot {
    while (this.fxSlots.length <= i) {
      const mat = new THREE.MeshBasicMaterial({ map: BLANK_TEX, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(CARD, mat);
      mesh.layers.set(NOINK);
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.fxSlots.push({ mesh, mat });
    }
    return this.fxSlots[i];
  }

  sync(actors: ActorFrame[], fxs: FxFrame[], activeWorld: string, camPos: V3, sunPos: THREE.Vector3, pxHeight: number): void {
    const visibleActors = actors.filter((a) => a.world === activeWorld);
    const visibleFx = fxs.filter((fx) => fx.world === activeWorld);

    visibleActors.forEach((a, i) => {
      const slot = this.ensureActor(i);
      const { side, face } = pickView(a.id, a.yaw ?? 0, a.pos, camPos);
      const camYaw = Math.atan2(camPos[0] - a.pos[0], camPos[2] - a.pos[2]);
      const sc = a.scale ?? 1;
      const crouchY = (a.crouch01 ?? 0) * 0.42 * sc;
      const talkAmt = a.talk ? (Math.sin((a.phase ?? 0) * 2.2) > 0.1 ? 1 : 0) : 0;

      // Pixel resolution scaled smoothly with camera distance
      const dist = Math.max(1.6, Math.hypot(camPos[0] - a.pos[0], camPos[1] - a.pos[1], camPos[2] - a.pos[2]));
      const k = Math.max(0.45, Math.min(1.6, (2.4 * pxHeight) / (dist * 1080)));
      const kw = Math.round(600 * k);
      const kh = Math.round(1000 * k);

      const qPhase = Math.round(((a.phase ?? 0) * 18) % 100);
      const qSwing = Math.round((a.swing ?? 0) * 8);
      const qTilt = Math.round((a.headTilt ?? 0) * 4);
      const qBlink = a.blink ? 1 : 0;
      const propId = Array.isArray(a.prop) ? `${a.prop[0]}_${Math.round(a.prop[1] * 8)}` : (a.prop ?? "");
      const key = `${a.id}|${side ? "S" : "F"}|${face}|${a.mode}|${propId}|${a.expr ?? ""}|${talkAmt}|${qBlink}|${qTilt}|${qSwing}|${qPhase}`;

      slot.r = this.pool.req(key, kw, kh, k, (p) => {
        if (side) {
          bodySide(p, a.outfit, {
            phase: a.phase ?? 0,
            mode: a.mode,
            expr: a.expr ?? (talkAmt ? "talk" : undefined),
            blink: a.blink,
            prop: a.prop,
            headTilt: a.headTilt ?? 0,
            swing: a.swing ?? 0,
            seed: a.seed ?? 1,
          });
        } else {
          bodyFront(p, a.outfit, {
            phase: a.phase ?? 0,
            mode: a.mode,
            expr: a.expr ?? (talkAmt ? "talk" : undefined),
            blink: a.blink,
            prop: a.prop,
            facing: face,
            look: a.look ?? 0,
            headTilt: a.headTilt ?? 0,
            swing: a.swing ?? 0,
            seed: a.seed ?? 1,
          });
        }
      });

      slot.mesh.visible = true;
      slot.mesh.position.set(a.pos[0], a.pos[1] - crouchY, a.pos[2]);
      slot.mesh.rotation.y = camYaw;
      const sx = (side ? -face : 1) * sc;
      slot.mesh.scale.set(sx, sc, sc);

      const bs = (a.shadowScale ?? 1) * sc;
      slot.blob.visible = true;
      slot.blob.position.set(a.pos[0], a.pos[1] + 0.015, a.pos[2]);
      slot.blob.scale.set(0.88 * bs, 0.56 * bs, 1);
      // Slight shadow offset away from sun
      slot.blob.position.x -= Math.sign(sunPos.x || 1) * 0.06;
    });

    for (let i = visibleActors.length; i < this.actorSlots.length; i++) {
      this.actorSlots[i].mesh.visible = false;
      this.actorSlots[i].blob.visible = false;
    }

    visibleFx.forEach((fx, i) => {
      const slot = this.ensureFx(i);
      const qT = Math.round(fx.t01 * 18);
      const key = `fx|${fx.kind}|${qT}`;
      slot.r = this.pool.req(key, 240, 240, 0.8, (p) => {
        if (fx.kind === "sparkle") fxSparkle(p.g, fx.t01);
        else fxSweat(p.g, fx.t01);
      });
      slot.mesh.visible = true;
      slot.mesh.position.set(...fx.pos);
      slot.mesh.rotation.y = Math.atan2(camPos[0] - fx.pos[0], camPos[2] - fx.pos[2]);
      slot.mesh.scale.setScalar(fx.scale ?? 1.0);
    });

    for (let i = visibleFx.length; i < this.fxSlots.length; i++) {
      this.fxSlots[i].mesh.visible = false;
    }

    this.pool.flush();
    visibleActors.forEach((_, i) => {
      const s = this.actorSlots[i];
      if (s.r?.tex && s.mat.map !== s.r.tex) {
        s.mat.map = s.r.tex;
        s.mat.needsUpdate = true;
      }
    });
    visibleFx.forEach((_, i) => {
      const s = this.fxSlots[i];
      if (s.r?.tex && s.mat.map !== s.r.tex) {
        s.mat.map = s.r.tex;
        s.mat.needsUpdate = true;
      }
    });
    void CARD_K;
    void fxShadow;
  }
}
