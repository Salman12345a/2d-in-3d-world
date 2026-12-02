// "The Barren Field & The Roadside Inn" (`clever`) — single-take cut-free 3D short at 1440x2560.
// Post-processing composer order:
//   RenderPass -> InkPass -> WhipBlur -> LensBlur(pre + main) -> EffectPass(Bloom, NEUTRAL, Grade, Grain?)
// MSAA 4 + HalfFloatType preserves HDR sun/gold highlights until NEUTRAL tone mapping;
// pixel-sized parameters scale cleanly with output height (1080p baseline -> 1440x2560 & --scale 0.5).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer as PPComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { WhipBlur } from "./whip";
import { GradeEffect, GRADES, gradeBlend } from "./grade";
import type { Kit } from "./build";
import { TOTAL, camAt, dofAt, moodAt } from "./story";

export const CLEVER_FRAMES = TOTAL;

type PostToggles = {
  ink: boolean;
  whip: boolean;
  lens: boolean;
  pre: boolean;
  bloom: boolean;
  grade: boolean;
  grain: boolean;
  dpr?: number;
};

const postInput = (): Partial<PostToggles> =>
  (getInputProps() as { post?: Partial<PostToggles> } | undefined)?.post ?? {};

const toggles = (): Omit<PostToggles, "dpr"> => {
  const p = postInput();
  return {
    ink: p.ink ?? true,
    whip: p.whip ?? true,
    lens: p.lens ?? true,
    pre: p.pre ?? true,
    bloom: p.bloom ?? true,
    grade: p.grade ?? true,
    grain: p.grain ?? false,
  };
};

const dprOverride = (): number | undefined => {
  const d = postInput().dpr;
  return typeof d === "number" && Number.isFinite(d) && d > 0 ? d : undefined;
};

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth01 = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

/** Emissive-only HDR bloom scaled to a 1080x1920 reference MIP base so glow size matches across 540/720/1440 widths. */
const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.48,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * Math.max(w, 1)) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();
const npt = new THREE.Vector3();
const nxtCam = new THREE.PerspectiveCamera(40, 9 / 16, 0.2, 1500);

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("pipeline kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);

  const fx = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const ink = new InkPass(scene, cam);
    const whip = new WhipBlur();
    const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
    const bloom = makeBloom();
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect(GRADES.day, 1);
    const grain = new GrainEffect({ amount: 0.025, cellPx: 1.5 });
    const composer = new PPComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, cam));
    if (on.ink) composer.addPass(ink);
    if (on.whip) composer.addPass(new EffectPass(cam, whip));
    if (on.lens && on.pre) composer.addPass(new EffectPass(cam, lens.pre));
    if (on.lens) composer.addPass(new EffectPass(cam, lens.main));
    const merged = [
      ...(on.bloom ? [bloom] : []),
      tone,
      ...(on.grade ? [grade] : []),
      ...(on.grain ? [grain] : []),
    ];
    composer.addPass(new EffectPass(cam, ...merged));
    return { ink, whip, lens, bloom, tone, grade, grain, composer };
  }, [camera, scene, gl, on]);

  useEffect(() => {
    gl.toneMapping = THREE.NoToneMapping;
    return () => {
      if (!on.ink) fx.ink.dispose();
      if (!on.whip) fx.whip.dispose();
      if (!on.lens) fx.lens.dispose();
      else if (!on.pre) fx.lens.pre.dispose();
      if (!on.bloom) fx.bloom.dispose();
      if (!on.grade) fx.grade.dispose();
      if (!on.grain) fx.grain.dispose();
      fx.composer.dispose();
    };
  }, [fx, gl, on]);

  useEffect(() => {
    fx.composer.setSize(size.width, size.height, false);
  }, [fx, size.width, size.height]);

  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(f, cam, scene, size.height));
  noInkFallback(world.root);

  // Smoothly lower concave crease gain when camera enters Worker B's sunlit Cottage (x in [9.4..17.6], z in [-20.2..-12.8], y < 6.8)
  // to keep honey-cedar rafters and bedside cabinetry crisp without dark crease buildup.
  const inCotX = smooth01((cam.position.x - 9.2) / 0.8) * (1 - smooth01((cam.position.x - 17.6) / 0.8));
  const inCotZ = smooth01((cam.position.z + 20.4) / 0.7) * (1 - smooth01((cam.position.z + 12.8) / 0.7));
  const inCotY = 1 - smooth01((cam.position.y - 6.0) / 1.0);
  const indoor = inCotX * inCotZ * inCotY;
  fx.ink.set({ concaveGain: 0.7 + (0.20 - 0.7) * indoor });

  const d = dofAt(f);
  cam.updateMatrixWorld();
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus);
  else fpt.copy(target);
  const rawDist = fpt.sub(cam.position).dot(fwd);
  const focusDist = Number.isFinite(rawDist) ? Math.max(0.3, rawDist) : 4.0;
  fx.lens.focus = focusDist;
  fx.lens.cInf = Number.isFinite(d.cInf) ? Math.max(0, d.cInf) : 0;

  // Compute screen-space focus-plane delta between camAt(f) and camAt(min(TOTAL-1, f+1)) for WhipBlur.
  // Silence-only velocity gate: threshold >= 52 px/f ensures dialogue hero tracking stays 100% crisp.
  const fNext = Math.min(TOTAL - 1, f + 1);
  if (!on.whip || f < 0 || fNext <= f) {
    fx.whip.setVel(0, 0);
  } else {
    const nc = camAt(fNext);
    const lx = nc.look[0] - nc.pos[0];
    const ly = nc.look[1] - nc.pos[1];
    const lz = nc.look[2] - nc.pos[2];
    if (Math.hypot(lx, ly, lz) > 1e-4) {
      nxtCam.position.set(...nc.pos);
      nxtCam.up.set(0, 1, 0);
      nxtCam.lookAt(...nc.look);
      nxtCam.rotateZ(nc.roll);
      nxtCam.fov = nc.fov;
      nxtCam.aspect = cam.aspect || 9 / 16;
      nxtCam.near = cam.near;
      nxtCam.far = cam.far;
      nxtCam.updateProjectionMatrix();
      nxtCam.updateMatrixWorld();
      npt.copy(cam.position).addScaledVector(fwd, focusDist).project(nxtCam);
      const du = npt.x * 0.5;
      const dv = npt.y * 0.5;
      if (Number.isFinite(du) && Number.isFinite(dv) && npt.z >= -1 && npt.z <= 1) {
        const speed720 = Math.hypot(du * 720, dv * 1280);
        const gain = smooth01((speed720 - 52) / 18) * 0.45;
        fx.whip.setVel(du * gain, dv * gain);
      } else {
        fx.whip.setVel(0, 0);
      }
    } else {
      fx.whip.setVel(0, 0);
    }
  }

  if (on.grade) gradeBlend(fx.grade, moodAt(f));
  fx.grain.seed = f;

  useFrame((_, delta) => {
    fx.composer.setSize(size.width, size.height, false);
    gl.toneMapping = THREE.NoToneMapping;
    fx.composer.render(delta);
  }, 1);

  return <primitive object={world.root} dispose={null} />;
};

export const CleverShort: React.FC = () => {
  const kit = useKit();
  const dpr = useMemo(dprOverride, []);
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas
        width={1440}
        height={2560}
        {...(dpr !== undefined ? { dpr } : {})}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <Inner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
