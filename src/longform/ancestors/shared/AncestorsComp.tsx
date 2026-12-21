/**
 * Unified 16:9 Long-Form Compositor & Multi-World Runner (`src/longform/ancestors/shared/AncestorsComp.tsx`).
 * Preserves exact Shorts pass order: RenderPass -> InkPass -> WhipBlur -> LensBlur -> Bloom + NEUTRAL + Grade.
 * Dual Camera Rule: WhipBlur = (0,0) inside same world; directional 6f streak only on evalWorldWhip().
 */
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BlendFunction, BloomEffect, EffectComposer as PPComposer,
  EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode,
} from "postprocessing";
import { InkPass, noInkFallback, NOINK } from "./ink";
import { LensBlur } from "./lensblur";
import { WhipBlur } from "./whip";
import { GradeEffect, GRADES, gradeBlend } from "./grade";
import { LIGHTS, LOOK, lerpPreset, GreedyLight } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { ctex, cloudHD } from "./paint";
import { CastManager } from "./actors";
import { evalWorldWhip } from "./world_transition";
import { LF_FPS, LF_WIDTH, LF_HEIGHT, PartSpec, WorldHandle, WorldId } from "./types";
import { buildModernWorld } from "../worlds/w1_modern";
import { buildCampWorld } from "../worlds/w2_camp";
import { buildHuntWorld } from "../worlds/w3_hunt";
import { buildStudyWorld } from "../worlds/w4_study";
import { buildAgtaWorld } from "../worlds/w5_agta";
import { buildCaveWorld } from "../worlds/w6_cave";

const WORLD_BUILDERS: Record<WorldId, () => WorldHandle> = {
  w1_modern: buildModernWorld,
  w2_camp: buildCampWorld,
  w3_hunt: buildHuntWorld,
  w4_study: buildStudyWorld,
  w5_agta: buildAgtaWorld,
  w6_cave: buildCaveWorld,
};

const discTex = () =>
  ctex("sunDiscLF", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const haloTex = () =>
  ctex("sunHaloLF", 256, 256, (g) => {
    const im = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = Math.hypot(x - 127.5, y - 127.5) / 128;
        const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2)))
          * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    }
    g.putImageData(im, 0, 0);
  });

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.56,
    luminanceThreshold: 0.98,
    luminanceSmoothing: 0.22,
    mipmapBlur: true,
    levels: 6,
    radius: 0.62,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(1920, Math.round((1920 * Math.max(h, 1)) / Math.max(w, 1)));
  return b;
};

const dirFrom = (camPos: THREE.Vector3, lookPos: THREE.Vector3, azDeg: number, elDeg: number) => {
  const fx = lookPos.x - camPos.x;
  const fz = lookPos.z - camPos.z;
  const n = Math.hypot(fx, fz) || 1;
  const ux = fx / n, uz = fz / n;
  const az = THREE.MathUtils.degToRad(azDeg);
  const el = THREE.MathUtils.degToRad(elDeg);
  const hx = ux * Math.cos(az) - uz * Math.sin(az);
  const hz = uz * Math.cos(az) + ux * Math.sin(az);
  return new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
};

const _fwd = new THREE.Vector3();
const _fpt = new THREE.Vector3();
const _look = new THREE.Vector3();
const _rel = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, "YXZ");

const InnerScene: React.FC<{ spec: PartSpec }> = ({ spec }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();

  const stage = useMemo(() => {
    const root = new THREE.Group();

    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){
          float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0);
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 28, 18), skyMat);
    sky.layers.set(NOINK);
    sky.frustumCulled = false;
    root.add(sky);

    const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), transparent: true, fog: false, depthWrite: false }));
    sunDisc.layers.set(NOINK);
    sunDisc.frustumCulled = false;
    const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    sunHalo.layers.set(NOINK);
    sunHalo.frustumCulled = false;
    root.add(sunDisc, sunHalo);

    const cloudMaps: Record<GreedyLight, THREE.Texture[]> = {
      day: [0, 1, 2, 3].map((v) => cloudHD(v, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((v) => cloudHD(v, LOOK.golden.cloud)),
      twilight: [0, 1, 2, 3].map((v) => cloudHD(v, LOOK.twilight.cloud)),
    };
    const clouds: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 230 + (i % 3) * 40;
      const cm = new THREE.Mesh(
        new THREE.PlaneGeometry(56 + (i % 3) * 14, 24 + (i % 2) * 8),
        new THREE.MeshBasicMaterial({ map: cloudMaps.day[i % 4], transparent: true, fog: false, depthWrite: false })
      );
      cm.position.set(Math.cos(a) * dist, 42 + (i % 3) * 12, Math.sin(a) * dist);
      cm.layers.set(NOINK);
      cm.frustumCulled = false;
      clouds.push(cm);
      root.add(cm);
    }

    const hemi = new THREE.HemisphereLight(LIGHTS.day.sky, LIGHTS.day.ground, LIGHTS.day.hemiI);
    const sun = new THREE.DirectionalLight(LIGHTS.day.sunCol, LIGHTS.day.sunI);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    root.add(hemi, sun, sun.target);

    // Mount ONLY worlds actually referenced by this part (`initialWorld` + any `whips`)
    const needed = new Set<WorldId>([spec.initialWorld]);
    for (const w of spec.whips) {
      needed.add(w.fromWorld as WorldId);
      needed.add(w.toWorld as WorldId);
    }
    const worlds = new Map<WorldId, WorldHandle>();
    for (const wid of needed) {
      const built = WORLD_BUILDERS[wid]();
      root.add(built.root);
      worlds.set(wid, built);
    }

    const castMgr = new CastManager();
    root.add(castMgr.root);

    return { root, sky, skyMat, sunDisc, sunHalo, clouds, cloudMaps, hemi, sun, worlds, castMgr, fog: new THREE.Fog("#c2d6ec", 36, 320) };
  }, [spec]);

  const fx = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const ink = new InkPass(scene, cam);
    const whip = new WhipBlur();
    const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
    const bloom = makeBloom();
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect(GRADES.day, 1);
    const composer = new PPComposer(gl, { multisampling: 0, frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, cam));
    composer.addPass(ink);
    composer.addPass(new EffectPass(cam, whip));
    composer.addPass(new EffectPass(cam, lens.pre));
    composer.addPass(new EffectPass(cam, lens.main));
    composer.addPass(new EffectPass(cam, bloom, tone, grade));
    return { ink, whip, lens, bloom, tone, grade, composer };
  }, [camera, scene, gl]);

  useEffect(() => {
    gl.toneMapping = THREE.NoToneMapping;
    return () => { fx.composer.dispose(); };
  }, [fx, gl]);

  useEffect(() => {
    fx.composer.setSize(size.width, size.height, false);
  }, [fx, size.width, size.height]);

  // Evaluate camera + dual-mode world transition (`continuous` vs 6f `whip_pan`)
  const cam = camera as THREE.PerspectiveCamera;
  const c = spec.camAt(f);
  const wEval = evalWorldWhip(f, spec.whips, spec.initialWorld);
  const activeWorld = wEval.activeWorld as WorldId;

  _look.set(...c.look);
  if (wEval.isWhipping) {
    _rel.set(...c.look).sub(new THREE.Vector3(...c.pos));
    _euler.set(wEval.pitchOffsetRad, wEval.yawOffsetRad, 0, "YXZ");
    _rel.applyEuler(_euler);
    _look.set(...c.pos).add(_rel);
  }

  cam.position.set(...c.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(_look);
  cam.rotateZ(c.roll);
  cam.fov = c.fov;
  cam.near = 0.2;
  cam.far = 1200;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  cam.layers.enable(NOINK);

  // Sync active world visibility & animations
  for (const [wid, handle] of stage.worlds) {
    handle.root.visible = wid === activeWorld;
    if (handle.root.visible && handle.update) handle.update(f, spec.totalFrames, spec.id);
  }

  // Lighting, sky, clouds & two-tone shader uniforms
  const mood = spec.moodAt(f);
  const { preset: L, look: K } = lerpPreset(mood);
  const sunDir = dirFrom(cam.position, _look, L.az, L.el);

  stage.hemi.color.set(L.sky);
  stage.hemi.groundColor.set(L.ground);
  stage.hemi.intensity = L.hemiI;
  stage.sun.color.set(L.sunCol);
  stage.sun.intensity = L.sunI;

  const dist = cam.position.distanceTo(_look);
  const Rr = THREE.MathUtils.clamp(dist * 1.45 + 12, 16, 74);
  stage.sun.position.copy(_look).addScaledVector(sunDir, 180);
  stage.sun.target.position.copy(_look);
  const sc = stage.sun.shadow.camera;
  sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 420;
  sc.updateProjectionMatrix();
  stage.sun.shadow.bias = L.bias;
  stage.sun.shadow.normalBias = L.normalBias * (Rr / 12);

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

  const su = stage.skyMat.uniforms;
  K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
  const eRad = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
  su.e.value.set(eRad[1], eRad[2], eRad[3], eRad[4]);
  stage.sky.position.copy(cam.position);
  untone(L.fog, stage.fog.color);
  stage.fog.near = L.fogNear;
  stage.fog.far = L.fogFar;
  scene.fog = stage.fog;
  scene.background = null;

  const sunVis = Math.max(0, Math.min(1, mood.golden * 1.25));
  stage.sunDisc.visible = stage.sunHalo.visible = sunVis > 0.03;
  if (stage.sunDisc.visible) {
    stage.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 760);
    stage.sunDisc.scale.setScalar(2 * 760 * Math.tan(THREE.MathUtils.degToRad(1.8)));
    (stage.sunDisc.material as THREE.SpriteMaterial).opacity = sunVis;
    stage.sunHalo.position.copy(stage.sunDisc.position);
    stage.sunHalo.scale.setScalar(2 * 760 * Math.tan(THREE.MathUtils.degToRad(22)));
    (stage.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.2 * sunVis);
  }

  const domMood: GreedyLight = mood.twilight >= mood.golden && mood.twilight >= mood.day ? "twilight" : mood.golden >= mood.day ? "golden" : "day";
  stage.clouds.forEach((cm, i) => {
    cm.lookAt(cam.position.x, cm.position.y, cam.position.z);
    (cm.material as THREE.MeshBasicMaterial).map = stage.cloudMaps[domMood][i % 4];
  });

  // Sync NOINK = 3 Actors + FX
  stage.castMgr.sync(
    spec.actorsAt(f),
    spec.fxAt ? spec.fxAt(f) : [],
    activeWorld,
    c.pos,
    stage.sun.position,
    size.height
  );
  noInkFallback(stage.root);

  // Ink concave softening (rooms / caverns) + LensBlur + Strict WhipBlur Gate + Grade
  fx.ink.set({ concaveGain: spec.concaveGainAt ? spec.concaveGainAt(c.pos, activeWorld) : 0.68 });
  const d = spec.dofAt(f);
  cam.getWorldDirection(_fwd);
  if (d.focus) _fpt.set(...d.focus); else _fpt.copy(_look);
  const rawDist = _fpt.sub(cam.position).dot(_fwd);
  fx.lens.focus = Number.isFinite(rawDist) ? Math.max(0.3, rawDist) : 4.0;
  fx.lens.cInf = Number.isFinite(d.cInf) ? Math.max(0, d.cInf) : 0;

  if (wEval.isWhipping) fx.whip.setVel(wEval.whipVel[0], wEval.whipVel[1]);
  else fx.whip.setVel(0, 0);

  gradeBlend(fx.grade, mood);

  useFrame((_, delta) => {
    fx.composer.setSize(size.width, size.height, false);
    gl.toneMapping = THREE.NoToneMapping;
    fx.composer.render(delta);
  }, 1);

  return <primitive object={stage.root} dispose={null} />;
};

export const AncestorsPart: React.FC<{ spec: PartSpec }> = ({ spec }) => (
  <AbsoluteFill style={{ background: "#cfe3f2" }}>
    <ThreeCanvas
      width={LF_WIDTH}
      height={LF_HEIGHT}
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
      <InnerScene spec={spec} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export { LF_FPS, LF_WIDTH, LF_HEIGHT };
