// 12-tap directional camera whip motion blur (motion.md 5.4), active only when screen speed crosses ~32 px/f @720p.
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { Uniform, Vector2 } from "three";

const whipFrag = /* glsl */ `
uniform vec2 vel;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (dot(vel, vel) < 1e-8) { outputColor = inputColor; return; }
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 12; i++) acc += texture2D(inputBuffer, uv + vel * (float(i) / 11.0 - 0.5));
  outputColor = acc / 12.0;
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
  setVel(x: number, y: number) { this.vel.set(x, y); }
}
