// "Elisha Otis & The 1854 Safety Elevator" — React 19 postprocessing composer with InkPass, WhipBlur, LensBlur, Bloom & GradeEffect.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer as PPComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "../tacoma/ink";
import { LensBlur, GrainEffect } from "../tacoma/lensblur";
import { WhipBlur } from "./whip";
import { GradeEffect, GRADES, gradeFor } from "./grade";
import type { Kit } from "../tacoma/build";
import { TOTAL, FLASH_AT, TRANS_AT, SHOTS, layersAt, dofAt, camAt, isCutFrame, smooth } from "./story";

export const OTIS_FRAMES = TOTAL;

type PostToggles = { ink: boolean; whip: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({
  ink: true, whip: true, lens: true, pre: true, bloom: true, grade: true, grain: false,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}),
});

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();
const npt = new THREE.Vector3(), nxtCam = new THREE.PerspectiveCamera(40, 9 / 16, 0.2, 1500);

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("otis kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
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
    const grade = new GradeEffect(GRADES.interior, 1);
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
    return () => { fx.ink.dispose(); fx.composer.dispose(); };
  }, [fx, gl]);
  useEffect(() => {
    fx.composer.setSize(size.width, size.height, false);
  }, [fx, size.width, size.height]);

  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  const s = SHOTS[id - 1];
  fx.ink.set({ concaveGain: s.concaveGain }); // 0 indoors (no ugly wall/floor outlines), 0.7 outdoors

  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  const focusDist = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.focus = focusDist;
  fx.lens.cInf = d.cInf;

  // Continuous camera follow velocity -> WhipBlur active only on fast pan/drop (> 32 px/f @ 720p)
  if (!on.whip || f + 1 >= TOTAL || isCutFrame(id, f + 1)) {
    fx.whip.setVel(0, 0);
  } else {
    const nc = camAt(id, f + 1);
    nxtCam.position.set(...nc.pos); nxtCam.up.set(0, 1, 0); nxtCam.lookAt(...nc.look); nxtCam.rotateZ(nc.roll);
    nxtCam.fov = nc.fov; nxtCam.aspect = cam.aspect; nxtCam.near = cam.near; nxtCam.far = cam.far;
    nxtCam.updateProjectionMatrix(); nxtCam.updateMatrixWorld();
    npt.copy(cam.position).addScaledVector(fwd, focusDist).project(nxtCam);
    const du = npt.x * 0.5, dv = npt.y * 0.5;
    const gain = smooth((Math.hypot(du * 720, dv * 1280) - 32) / 16) * 0.5;
    fx.whip.setVel(du * gain, dv * gain);
  }

  gradeFor(fx.grade, s.light);
  fx.grain.seed = f;
  useFrame((_, delta) => {
    fx.composer.setSize(size.width, size.height, false);
    gl.toneMapping = THREE.NoToneMapping;
    fx.composer.render(delta);
  }, 1);

  return <primitive object={world.root} dispose={null} />;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
      gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const OtisShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  const tDist = Math.abs(f - TRANS_AT);
  const trans = tDist <= 2 ? [0.85, 0.55, 0.25][tDist] : 0;
  const veil = Math.max(flash, trans);
  return (
    <AbsoluteFill style={{ background: "#dce8f4" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {veil > 0 && <AbsoluteFill style={{ background: "#fff9ef", opacity: veil }} />}
    </AbsoluteFill>
  );
};
