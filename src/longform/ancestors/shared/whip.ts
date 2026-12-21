// 16-tap directional camera whip motion blur (motion.md 5.4), active during rapid spline transitions.
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { Uniform, Vector2 } from "three";

const whipFrag = /* glsl */ `
uniform vec2 vel;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (dot(vel, vel) < 1e-8) { outputColor = inputColor; return; }
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 16; i++) acc += texture2D(inputBuffer, uv + vel * (float(i) / 15.0 - 0.5));
  outputColor = acc / 16.0;
}`;

export class WhipBlur extends Effect {
  constructor() {
    super("WhipBlur", whipFrag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([["vel", new Uniform(new Vector2())]]),
    });
  }
  get vel() { return this.uniforms.get("vel")!.value as Vector2; }
  setVel(x: number, y: number) {
    const vx = Number.isFinite(x) ? x : 0;
    const vy = Number.isFinite(y) ? y : 0;
    const len = Math.hypot(vx, vy);
    const maxUv = 0.22;
    if (len > maxUv) {
      const s = maxUv / len;
      this.vel.set(vx * s, vy * s);
    } else {
      this.vel.set(vx, vy);
    }
  }
}
