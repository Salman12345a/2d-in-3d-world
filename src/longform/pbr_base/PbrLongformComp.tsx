/**
 * Unified Soft-PBR Long-Form Compositor (`src/longform/pbr_base/PbrLongformComp.tsx`).
 * Pass order: RenderPass (zero world InkPass!) -> WhipBlur -> LensBlur -> Bloom (0.84) + NEUTRAL + GradeEffect.
 * Includes RoomEnvironment PMREM reflections + 2048x2048 PCFSoftShadowMap + shadow-receiving 2D Canvas cast.
 */
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  BlendFunction, BloomEffect, EffectComposer as PPComposer,
  EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode,
} from "postprocessing";
import { LensBlur } from "./lensblur";
import { WhipBlur } from "./whip";
import { GradeEffect, GRADES, gradeBlend } from "./grade";
import { PBR_LIGHTS, lerpPbrPreset } from "./pbr_lights";
import { PbrCastManager, PBR_CHAR_AMBIENT } from "./pbr_actors";
import { SURFACES, hipHeightWorld, resolveAnchoredPosY } from "../../shared/surfaces";
import { evalWorldWhip } from "./world_transition";
import { LF_FPS, LF_WIDTH, LF_HEIGHT, PartSpec, WorldHandle, WorldId } from "./types";

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.68,
    luminanceThreshold: 0.84,
    luminanceSmoothing: 0.25,
    mipmapBlur: true,
    levels: 6,
    radius: 0.68,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => {
    if (w < h) {
      setSize(Math.round((1920 * Math.max(w, 1)) / Math.max(h, 1)), 1920);
    } else {
      setSize(1920, Math.round((1920 * Math.max(h, 1)) / Math.max(w, 1)));
    }
  };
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
const _ray = new THREE.Raycaster();
const _rayOrig = new THREE.Vector3();
const _down = new THREE.Vector3(0, -1, 0);

export type WorldBuilderMap = Record<string, () => WorldHandle>;

const InnerPbrScene: React.FC<{ spec: PartSpec; worldBuilders: WorldBuilderMap }> = ({ spec, worldBuilders }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const warnedGrounding = useRef(new Set<string>());

  const stage = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();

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
    sky.frustumCulled = false;
    root.add(sky);

    const hemi = new THREE.HemisphereLight(PBR_LIGHTS.day.sky, PBR_LIGHTS.day.ground, PBR_LIGHTS.day.hemiI);
    const key = new THREE.DirectionalLight(PBR_LIGHTS.day.sunCol, PBR_LIGHTS.day.sunI);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    root.add(hemi, key, key.target);

    const needed = new Set<WorldId>([spec.initialWorld]);
    for (const w of spec.whips) {
      needed.add(w.fromWorld);
      needed.add(w.toWorld);
    }
    const worlds = new Map<WorldId, WorldHandle>();
    for (const wid of needed) {
      const builder = worldBuilders[wid];
      if (!builder) continue;
      const built = builder();
      root.add(built.root);
      worlds.set(wid, built);
    }

    const castMgr = new PbrCastManager();
    root.add(castMgr.root);

    return { root, envRT, sky, skyMat, hemi, key, worlds, castMgr, fog: new THREE.Fog("#bdd4ed", 28, 260) };
  }, [gl, spec, worldBuilders]);

  const fx = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const whip = new WhipBlur();
    const lens = new LensBlur({ maxCoC: 22, nearScale: 1.0 });
    const bloom = makeBloom();
    const tone = new ToneMappingEffect({
      mode: spec.toneMapping === "aces" ? ToneMappingMode.ACES_FILMIC : ToneMappingMode.NEUTRAL,
    });
    const grade = new GradeEffect(GRADES.day, 1);
    grade.grain = spec.grain ?? 0;
    const composer = new PPComposer(gl, { multisampling: 0, frameBufferType: THREE.HalfFloatType });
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

  const cam = camera as THREE.PerspectiveCamera;
  const c = spec.camAt(f);
  const wEval = evalWorldWhip(f, spec.whips, spec.initialWorld);
  const activeWorld = wEval.activeWorld;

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
  cam.aspect = size.width / Math.max(1, size.height);
  cam.near = 0.2;
  cam.far = 1200;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  for (const [wid, handle] of stage.worlds) {
    handle.root.visible = wid === activeWorld;
    if (handle.root.visible && handle.update) handle.update(f, spec.totalFrames, spec.id);
  }

  const mood = spec.moodAt(f);
  const P = lerpPbrPreset(mood);
  const ov = spec.keyOverrideAt ? spec.keyOverrideAt(f) : null;

  scene.environment = stage.envRT.texture;
  scene.environmentIntensity = ov?.envIntensity ?? P.envI;

  stage.hemi.color.set(P.sky);
  stage.hemi.groundColor.set(P.ground);
  stage.hemi.intensity = ov?.hemiIntensity ?? P.hemiI;

  stage.key.color.set(ov?.keyColor ?? P.sunCol);
  stage.key.intensity = ov?.keyIntensity ?? P.sunI;

  const dist = cam.position.distanceTo(_look);
  const Rr = ov?.shadowRadius ?? THREE.MathUtils.clamp(dist * 1.15 + 6, 6, 48);
  if (ov?.keyPos) {
    stage.key.position.set(...ov.keyPos);
  } else {
    const sunDir = dirFrom(cam.position, _look, P.az, P.el);
    stage.key.position.copy(_look).addScaledVector(sunDir, 64);
  }
  if (ov?.keyTarget) stage.key.target.position.set(...ov.keyTarget);
  else stage.key.target.position.copy(_look);

  const sc = stage.key.shadow.camera;
  sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 0.5; sc.far = 180;
  sc.updateProjectionMatrix();
  stage.key.shadow.bias = P.bias;
  stage.key.shadow.normalBias = P.normalBias;

  PBR_CHAR_AMBIENT.value.set(...(ov?.ambientLift ?? P.charAmbient));

  const su = stage.skyMat.uniforms;
  P.skyStops.forEach((hex, idx) => (su["c" + idx].value as THREE.Color).set(hex));
  const eRad = P.skyElevDeg.map((deg) => THREE.MathUtils.degToRad(deg));
  su.e.value.set(eRad[1], eRad[2], eRad[3], eRad[4]);
  stage.sky.position.copy(cam.position);
  stage.fog.color.set(P.fog);
  stage.fog.near = P.fogNear;
  stage.fog.far = P.fogFar;
  scene.fog = stage.fog;
  scene.background = null;

  const actors = spec.actorsAt(f);
  stage.castMgr.sync(
    actors,
    spec.fxAt ? spec.fxAt(f) : [],
    activeWorld,
    c.pos,
    stage.key.position,
    size.height,
    f,
  );

  // Dev-build raycast safety net: warn if any actor deviates > 5 cm off its supporting surface
  const activeRoot = stage.worlds.get(activeWorld)?.root;
  if (activeRoot && (typeof process === "undefined" || process.env.NODE_ENV !== "production")) {
    for (const a of actors) {
      if (a.world !== activeWorld) continue;
      const sc = a.scale ?? 1;
      const resolvedY = resolveAnchoredPosY(a.anchor, a.mode, a.outfit, sc, a.pos[1]);
      const expectedSurfY = a.anchor
        ? SURFACES[a.anchor]
        : (a.mode === "bedSit" || a.mode === "sofaSit" || a.mode === "rest" || a.mode === "sleep"
          ? resolvedY + hipHeightWorld(a.mode, a.outfit, sc)
          : resolvedY);
      const warnKey = `${spec.id}|${a.world}|${a.id}|${a.anchor ?? "raw"}|${expectedSurfY.toFixed(2)}`;
      if (warnedGrounding.current.has(warnKey)) continue;
      _rayOrig.set(a.pos[0], expectedSurfY + 0.45, a.pos[2]);
      _ray.set(_rayOrig, _down);
      _ray.far = 3.0;
      const hits = _ray.intersectObjects(activeRoot.children, true);
      if (hits.length > 0) {
        const hitY = hits[0].point.y;
        const delta = Math.abs(expectedSurfY - hitY);
        if (delta > 0.05) {
          warnedGrounding.current.add(warnKey);
          console.warn(
            `[Grounding] ${spec.id} ${a.id} (${a.world}, anchor=${a.anchor ?? "none"}): expected surface y=${expectedSurfY.toFixed(3)}, nearest mesh hit y=${hitY.toFixed(3)} (delta=${delta.toFixed(3)}m > 0.05m)`,
          );
        }
      }
    }
  }

  const d = spec.dofAt(f);
  cam.getWorldDirection(_fwd);
  if (d.focus) _fpt.set(...d.focus);
  else _fpt.copy(_look);
  const rawDist = _fpt.sub(cam.position).dot(_fwd);
  fx.lens.focus = Number.isFinite(rawDist) ? Math.max(0.3, rawDist) : 4.0;
  fx.lens.cInf = Number.isFinite(d.cInf) ? Math.max(0, d.cInf) : 0;

  if (wEval.isWhipping) fx.whip.setVel(wEval.whipVel[0], wEval.whipVel[1]);
  else fx.whip.setVel(0, 0);

  gradeBlend(fx.grade, mood);
  fx.grade.grain = spec.grain ?? 0;

  useFrame((_, delta) => {
    fx.composer.setSize(size.width, size.height, false);
    gl.toneMapping = THREE.NoToneMapping;
    fx.composer.render(delta);
  }, 1);

  return <primitive object={stage.root} dispose={null} />;
};

export const PbrLongformPart: React.FC<{ spec: PartSpec; worldBuilders: WorldBuilderMap }> = ({ spec, worldBuilders }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#232742" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{
          antialias: true,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <InnerPbrScene spec={spec} worldBuilders={worldBuilders} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const PbrPart = PbrLongformPart;

export { LF_FPS, LF_WIDTH, LF_HEIGHT };
