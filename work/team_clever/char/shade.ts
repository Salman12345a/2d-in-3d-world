// Stylised two-tone lighting for every world material: albedo x mix(shadeCol, litCol, sunTerm) + local PointLights,
// where sunTerm = real shadow-map visibility x a soft N.L terminator. The sun visibility is captured inside three's
// own light loop (LFB), so nothing is computed twice. Includes subtle uFloor headroom so interior barn rafters
// and dark iron/cleaver surfaces stay >= L* 18 under ToneMappingMode.NEUTRAL + GradeEffect.
import * as THREE from "three";

export const TONE = {
  uLitCol: { value: new THREE.Vector3(1.64, 1.56, 1.40) },
  uShadeCol: { value: new THREE.Vector3(0.35, 0.35, 0.44) },
  uShadeLift: { value: new THREE.Vector3(0.06, 0.065, 0.11) },
  uFloor: { value: new THREE.Vector3(0.062, 0.058, 0.078) },
  uLambert: { value: 0.35 },
  uSideK: { value: 0.85 },
  uTerm: { value: 0.2 },
  uBounce: { value: new THREE.Vector3(0.012, 0.012, 0.016) },
  uSat: { value: 0.96 },
};

/** character-card uniforms (cardshade.ts); world.ts keeps them in sync with LIGHTS / lerpPreset every frame */
export const CHAR = {
  uCharTint: { value: new THREE.Vector3(1, 0.95, 0.93) },
  uCharShade: { value: 0.87 },
  uGrad: { value: 0.07 },
  uBodyGrad: { value: 0.2 },
  uSideTint: { value: new THREE.Vector3(0.92, 0.9, 0.96) },
};

// directional light 0 = the sun = the only shadow caster (three sorts shadow-casting lights first). Only the
// UNROLLED index 0 compiles the shadow block, so sunVis is written once.
export const LFB = THREE.ShaderChunk.lights_fragment_begin
  .replace("directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
    "sunVis = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]")
  .replace("vDirectionalShadowCoord[ i ] ) : 1.0;", "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= sunVis;");
if (!LFB.includes("directLight.color *= sunVis")) throw new Error("shade.ts: three lights_fragment_begin changed");

const TWO_TONE = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;                               // view space, towards the sun
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = max( dot( geometryNormal, sunV ), 0.0 );
  float sunTerm = sunVis * smoothstep( 0.0, uTerm, ndl );                     // 0 = cast/form shadow, 1 = lit
  float skyK = mix( uSideK, 1.0, 0.5 + 0.5 * dot( geometryNormal, upV ) );    // up-facing a bit brighter
  vec3 lit = uLitCol * mix( 1.0, ndl, uLambert );                             // keep some cosine modelling
  float facing = max( dot( geometryNormal, geometryViewDir ), 0.0 );        // 1 = faces the lens
  vec3 alb = max( mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, uSat ), 0.0 );
  vec3 ptGlow = vec3( 0.0 );
  #if NUM_POINT_LIGHTS > 0
  {
    IncidentLight ptLight;
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      getPointLightInfo( pointLights[ i ], geometryPosition, ptLight );
      float wrapNL = clamp( 0.45 + 0.55 * dot( geometryNormal, ptLight.direction ), 0.0, 1.0 );
      ptGlow += ptLight.color * wrapNL * RECIPROCAL_PI;
    }
  }
  #endif
  vec3 shadeTerm = uShadeCol * skyK + uBounce * facing * clamp( 1.0 - dot( geometryNormal, upV ), 0.0, 1.0 );
  vec3 baseDiff = alb * ( mix( shadeTerm, lit * skyK, sunTerm ) + ptGlow ) + uShadeLift * max( LIFT_K, 0.45 ) * ( 1.0 - sunTerm );
  reflectedLight.directDiffuse = max( baseDiff, uFloor * mix( 0.92, 1.06, skyK ) + alb * ptGlow );
  reflectedLight.indirectDiffuse = vec3( 0.0 );                               // hemisphere/fill replaced by two-tone + ptGlow
}
#endif
`;
const DECL = "#include <common>\nuniform vec3 uLitCol; uniform vec3 uShadeCol; uniform vec3 uShadeLift; uniform vec3 uFloor; uniform float uLambert; uniform float uSideK; uniform float uTerm; uniform vec3 uBounce; uniform float uSat;";

/** Lambert (or Phong: its specular term is kept, masked by the shadow) -> two-tone. Call once per material. */
export function twoTone<T extends THREE.MeshLambertMaterial | THREE.MeshPhongMaterial>(m: T, liftK = 1): T {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TONE);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", DECL + `\n#define LIFT_K ${liftK.toFixed(3)}`)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TWO_TONE);
  };
  m.customProgramCacheKey = () => "twoTone6_" + liftK.toFixed(3);
  return m;
}

// ---------------- tone-map inversion ----------------
// The composer ends in PBR-Neutral tone mapping, so a colour written to the scene buffer is NOT what lands on screen
// (toe: -0.04 linear offset, shoulder above 0.76). Self-lit things whose on-screen colour is a measured target (sky,
// fog, river) are written as untone(target): the linear value that the Neutral curve maps onto the target.
const neutral = (c: number[]) => {
  const x = Math.min(c[0], c[1], c[2]), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const v = c.map((k) => k - off), peak = Math.max(v[0], v[1], v[2]), S = 0.76;
  if (peak < S) return v;
  const d = 1 - S, np = 1 - (d * d) / (peak + d - S), g = 1 - 1 / (0.15 * (peak - np) + 1);
  return v.map((k) => (k * np) / peak * (1 - g) + np * g);
};
/** linear input that the Neutral tone map turns into the given on-screen colour (hex or THREE.Color, sRGB target) */
export const untone = (target: THREE.ColorRepresentation, out = new THREE.Color()) => {
  const t = new THREE.Color(target); // linear working space
  const tt = [t.r, t.g, t.b].map((k) => Math.min(k, 0.985));
  let c = tt.slice();
  for (let i = 0; i < 60; i++) { const y = neutral(c); c = c.map((k, j) => Math.max(0, k + (tt[j] - y[j]))); }
  return out.setRGB(c[0], c[1], c[2]);
};
