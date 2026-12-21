/**
 * Unified Soft-PBR Remotion Compositor for the Blocky Story Channel (`src/channels/blocky/engine/BlockyComp.tsx`).
 * Reuses LensBlur, WhipBlur, GradeEffect, RoomEnvironment PMREM, and PCFSoftShadowMap from the core engine.
 */
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  BlendFunction,
  BloomEffect,
  EffectComposer as PPComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import { LensBlur } from "../../../longform/pbr_base/lensblur";
import { WhipBlur } from "../../../longform/pbr_base/whip";
import { GradeEffect } from "../../../longform/pbr_base/grade";
import { BLOCKY_MOODS } from "./moods";
import { BlockyCastManager } from "./character";
import { BlockyEffectsManager } from "./effects";
import { createCloudLayer } from "./world_kit";
import { evalShotCam, findActiveShot } from "./timeline";
import { BlockyCaptionsOverlay } from "./CaptionsOverlay";
import type { BlockyStorySpec, BlockyWorldHandle } from "./types";

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.45,
    luminanceThreshold: 0.90,
    luminanceSmoothing: 0.25,
    mipmapBlur: true,
    levels: 5,
    radius: 0.55,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1440 * Math.max(w, 1)) / Math.max(h, 1)), 1440);
  return b;
};

const dirFrom = (camPos: THREE.Vector3, lookPos: THREE.Vector3, azDeg: number, elDeg: number) => {
  const fx = lookPos.x - camPos.x;
  const fz = lookPos.z - camPos.z;
  const n = Math.hypot(fx, fz) || 1;
  const ux = fx / n;
  const uz = fz / n;
  const az = THREE.MathUtils.degToRad(azDeg);
  const el = THREE.MathUtils.degToRad(elDeg);
  const hx = ux * Math.cos(az) - uz * Math.sin(az);
  const hz = uz * Math.cos(az) + ux * Math.sin(az);
  return new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
};

const _look = new THREE.Vector3();

const InnerBlockyScene: React.FC<{ spec: BlockyStorySpec; worldOnly: boolean }> = ({ spec, worldOnly }) => {
  const frame = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();

  const stage = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();

    const root = new THREE.Group();

    // Realistic procedural sky-dome with layered FBM cirrus/cumulus clouds + horizon mist
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        cCloud: { value: new THREE.Color("#ffffff") },
        uCloudAmt: { value: 0.45 },
        uTime: { value: 0.0 },
        e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4, cCloud; uniform vec4 e; uniform float uCloudAmt, uTime; varying vec3 vP;
        float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise2(vec2 p){
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p){
          float v = 0.0, a = 0.5;
          for(int i = 0; i < 4; i++){ v += a * noise2(p); p *= 2.03; a *= 0.5; }
          return v;
        }
        void main(){
          vec3 dir = normalize(vP);
          float el = asin(clamp(dir.y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          if(dir.y > 0.02 && uCloudAmt > 0.01){
            vec2 cuv = dir.xz / (dir.y + 0.16) * 1.15 + vec2(uTime * 0.012, uTime * 0.005);
            float n = fbm(cuv) * 0.72 + fbm(cuv * 2.3 - 1.7) * 0.28;
            float cloud = smoothstep(0.46, 0.78, n) * smoothstep(0.02, 0.22, dir.y) * uCloudAmt;
            c = mix(c, cCloud, cloud);
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), skyMat);
    sky.frustumCulled = false;
    root.add(sky);

    const clouds = createCloudLayer(12, 68, 25);
    clouds.group.visible = false; // Procedural sky shader renders realistic clouds natively
    root.add(clouds.group);

    const hemi = new THREE.HemisphereLight(BLOCKY_MOODS.day.sky, BLOCKY_MOODS.day.ground, BLOCKY_MOODS.day.hemiI);
    const key = new THREE.DirectionalLight(BLOCKY_MOODS.day.sunCol, BLOCKY_MOODS.day.sunI);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.015;
    root.add(hemi, key, key.target);

    const worlds: Record<string, BlockyWorldHandle> = spec.buildWorlds();
    for (const w of Object.values(worlds)) {
      root.add(w.root);
    }

    const castMgr = new BlockyCastManager();
    const fxMgr = new BlockyEffectsManager();
    root.add(castMgr.root, fxMgr.root);

    return {
      root,
      envRT,
      sky,
      skyMat,
      clouds,
      hemi,
      key,
      worlds,
      castMgr,
      fxMgr,
      fog: new THREE.Fog("#b9d4f2", 38, 220),
    };
  }, [gl, spec]);

  const fx = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const whip = new WhipBlur();
    const lens = new LensBlur({ maxCoC: 16, nearScale: 0.9 });
    const bloom = makeBloom();
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect(BLOCKY_MOODS.day.grade, 1);
    const composer = new PPComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, cam));
    composer.addPass(new EffectPass(cam, whip));
    composer.addPass(new EffectPass(cam, lens.pre));
    composer.addPass(new EffectPass(cam, lens.main));
    composer.addPass(new EffectPass(cam, bloom, tone, grade));
    return { whip, lens, bloom, tone, grade, composer };
  }, [camera, scene, gl]);

  useEffect(() => {
    gl.toneMapping = THREE.NoToneMapping;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    return () => {
      fx.composer.dispose();
      stage.envRT.dispose();
    };
  }, [fx, gl, stage.envRT]);

  useEffect(() => {
    fx.composer.setSize(size.width, size.height, false);
  }, [fx, size.width, size.height]);

  const { shot, localFrame, progress } = findActiveShot(spec.shots, frame);
  const mood = BLOCKY_MOODS[shot.mood];
  const railCam = shot.camAt ? shot.camAt(localFrame, progress) : null;
  const camState = railCam
    ? {
        pos: railCam.pos,
        look: railCam.look,
        fov: railCam.fov ?? 44,
        roll: railCam.roll ?? 0,
      }
    : evalShotCam(shot.cam, localFrame, progress);

  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...camState.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(...camState.look);
  cam.rotateZ(camState.roll);
  cam.fov = camState.fov;
  cam.aspect = size.width / Math.max(1, size.height);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // Environment, Sky, Clouds & Fog
  scene.environment = stage.envRT.texture;
  scene.environmentIntensity = mood.envI;
  stage.sky.position.copy(cam.position);
  stage.skyMat.uniforms.c0.value.set(mood.skyStops[0]);
  stage.skyMat.uniforms.c1.value.set(mood.skyStops[1]);
  stage.skyMat.uniforms.c2.value.set(mood.skyStops[2]);
  stage.skyMat.uniforms.c3.value.set(mood.skyStops[3]);
  stage.skyMat.uniforms.c4.value.set(mood.skyStops[4]);
  stage.skyMat.uniforms.e.value.set(
    THREE.MathUtils.degToRad(mood.skyElevDeg[1]),
    THREE.MathUtils.degToRad(mood.skyElevDeg[2]),
    THREE.MathUtils.degToRad(mood.skyElevDeg[3]),
    THREE.MathUtils.degToRad(mood.skyElevDeg[4]),
  );
  stage.skyMat.uniforms.cCloud.value.set(mood.cloudColor);
  stage.skyMat.uniforms.uCloudAmt.value = shot.mood === "interior" || shot.mood === "underwater" ? 0.0 : shot.mood === "dusk" ? 0.28 : 0.62;
  stage.skyMat.uniforms.uTime.value = frame / 30;

  stage.clouds.group.visible = false;

  stage.fog.color.set(mood.fog);
  stage.fog.near = mood.fogNear;
  stage.fog.far = mood.fogFar;
  scene.fog = stage.fog;

  // Lights & Tight Shadow Frustum around look target
  stage.hemi.color.set(mood.sky);
  stage.hemi.groundColor.set(mood.ground);
  stage.hemi.intensity = mood.hemiI;

  _look.set(...camState.look);
  const sunDir = dirFrom(cam.position, _look, mood.az, mood.el);
  stage.key.position.copy(_look).addScaledVector(sunDir, 28);
  stage.key.target.position.copy(_look);
  stage.key.target.updateMatrixWorld();
  stage.key.color.set(mood.sunCol);
  stage.key.intensity = mood.sunI;
  const sc = stage.key.shadow.camera;
  const extent = 16;
  sc.left = -extent;
  sc.right = extent;
  sc.top = extent;
  sc.bottom = -extent;
  sc.near = 1;
  sc.far = 75;
  sc.updateProjectionMatrix();

  // Active world swap
  for (const [wid, w] of Object.entries(stage.worlds)) {
    const active = wid === shot.world;
    w.root.visible = active;
    if (active && w.update) {
      w.update(localFrame, shot.mood, shot.worldParams?.(localFrame, progress));
    }
  }

  // Actors & FX (cast omitted when worldOnly = true per SKILL.md)
  stage.castMgr.update(worldOnly ? [] : shot.actors(localFrame, progress));
  stage.fxMgr.update(localFrame, camState.pos, camState.look, shot.fx?.(localFrame, progress));

  // Post-processing parameters
  fx.whip.setVel(0, 0);
  fx.lens.focus = railCam?.dofFocusDist ?? shot.cam.dofFocusDist ?? Math.max(1.0, cam.position.distanceTo(_look));
  fx.lens.cInf = railCam?.cInf ?? shot.cam.cInf ?? 0;
  fx.grade.set(mood.grade);

  useFrame(() => {
    fx.composer.render();
  }, 1);

  return <primitive object={stage.root} />;
};

export const BlockyStoryComposition: React.FC<{ spec: BlockyStorySpec }> = ({ spec }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { shot } = findActiveShot(spec.shots, frame);
  const inputProps = (getInputProps() as { worldOnly?: boolean } | undefined) ?? {};
  const worldOnly = Boolean(spec.worldOnly ?? inputProps.worldOnly);

  return (
    <AbsoluteFill style={{ backgroundColor: "#141c24" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
        camera={{ fov: 42, near: 0.15, far: 1200, position: [0, 2, 6] }}
        shadows
      >
        <InnerBlockyScene spec={spec} worldOnly={worldOnly} />
      </ThreeCanvas>
      {!worldOnly && spec.audioSrc ? <Audio src={staticFile(spec.audioSrc)} /> : null}
      {!worldOnly && spec.showCaptions !== false && spec.words?.length ? (
        <BlockyCaptionsOverlay words={spec.words} zone={shot.captionZone ?? "mid"} />
      ) : null}
    </AbsoluteFill>
  );
};
