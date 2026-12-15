import { Color, DoubleSide, ShaderMaterial, type IUniform } from "three";

export interface ZoneRingUniforms {
  [uniform: string]: IUniform;
  uTime: IUniform<number>;
  uColor: IUniform<Color>;
  uActive: IUniform<number>;
  uHover: IUniform<number>;
  uLowQuality: IUniform<number>;
}

export const ZONE_RING_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const ZONE_RING_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uActive;
  uniform float uHover;
  uniform float uLowQuality;

  varying vec2 vUv;

  void main() {
    // PlaneGeometry(9.0, 8.0) framing a 7.48 x 6.48 rounded pavilion deck.
    vec2 p = (vUv - 0.5) * vec2(9.0, 8.0);
    vec2 halfSize = vec2(3.74, 3.24);
    float radius = 0.22;
    vec2 q = abs(p) - (halfSize - vec2(radius));
    float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;

    if (dist < -0.02 || dist > 0.76) discard;

    float hairline = exp(-pow((dist - 0.08) / 0.032, 2.0));
    float outerLine = exp(-pow((dist - 0.34) / 0.045, 2.0));
    float glow =
      smoothstep(-0.02, 0.04, dist) * (1.0 - smoothstep(0.08, 0.72, dist));

    float focusBoost = max(uActive, uHover * 0.72);
    float ringSignal;
    float haloSignal;

    if (uLowQuality < 0.5) {
      float angle = atan(p.y, p.x);
      float travel =
        0.5 + 0.5 * sin(angle * 4.0 - uTime * (1.4 + uActive * 1.4 + uHover * 0.9));
      float ripple = 0.5 + 0.5 * sin(dist * 14.0 - uTime * 2.2);
      ringSignal =
        hairline * (0.55 + 0.45 * focusBoost) +
        outerLine * (0.18 + 0.82 * focusBoost) * mix(0.65, 1.0, travel);
      haloSignal =
        glow *
        (0.14 + 0.36 * uHover + 0.52 * uActive) *
        mix(0.84, 1.0, ripple);
    } else {
      ringSignal = hairline * (0.5 + 0.4 * focusBoost);
      haloSignal = glow * (0.12 + 0.28 * uHover + 0.42 * uActive);
    }

    vec3 highlightTint = mix(uColor, vec3(0.98, 0.97, 0.94), 0.32);
    vec3 finalColor = mix(uColor, highlightTint, max(uActive, uHover * 0.6));

    float alpha = clamp(ringSignal * 0.64 + haloSignal * 0.56, 0.0, 0.72);
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export interface ZoneRingMaterialOptions {
  lowQuality?: number;
}

export function createZoneRingMaterial(
  color: string,
  options: ZoneRingMaterialOptions = {},
): ShaderMaterial {
  const uniforms: ZoneRingUniforms = {
    uTime: { value: 0 },
    uColor: { value: new Color(color) },
    uActive: { value: 0 },
    uHover: { value: 0 },
    uLowQuality: { value: options.lowQuality ?? 0 },
  };

  return new ShaderMaterial({
    name: "ZoneRingShader",
    uniforms,
    vertexShader: ZONE_RING_VERTEX_SHADER,
    fragmentShader: ZONE_RING_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
}
