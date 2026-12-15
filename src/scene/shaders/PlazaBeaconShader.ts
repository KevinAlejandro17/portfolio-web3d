import { Color, DoubleSide, ShaderMaterial, type IUniform } from "three";

export interface PlazaBeaconUniforms {
  [uniform: string]: IUniform;
  uTime: IUniform<number>;
  uColor: IUniform<Color>;
  uSecondaryColor: IUniform<Color>;
  uIntensity: IUniform<number>;
  uEvening: IUniform<number>;
  uLowQuality: IUniform<number>;
}

export const PLAZA_BEACON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const PLAZA_BEACON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uSecondaryColor;
  uniform float uIntensity;
  uniform float uEvening;
  uniform float uLowQuality;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float radial = length(centered);
    float band = clamp((radial - 0.58) / 0.42, 0.0, 1.0);

    float edgeFade =
      smoothstep(0.0, 0.16, band) * (1.0 - smoothstep(0.76, 1.0, band));

    vec3 normalDir = normalize(vNormalWorld);
    vec3 viewDir = normalize(vViewDir);
    float ndotv = abs(dot(normalDir, viewDir));
    float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), 1.45);

    float pattern;
    if (uLowQuality < 0.5) {
      float waveA = 0.5 + 0.5 * sin(band * 15.70796 - uTime * 1.45);
      float waveB = 0.5 + 0.5 * sin(band * 9.42478 + uTime * 0.72);
      float angle = atan(centered.y, centered.x);
      float compassTicks = 0.82 + 0.18 * cos(angle * 8.0);
      pattern = mix(0.42, 1.0, waveA * 0.65 + waveB * 0.35) * compassTicks;
    } else {
      float wave = 0.5 + 0.5 * sin(band * 12.56637 - uTime * 1.1);
      pattern = mix(0.55, 1.0, wave);
    }

    vec3 gradColor = mix(uColor, uSecondaryColor, smoothstep(0.08, 0.88, band));
    vec3 eveningTint = mix(
      gradColor,
      uColor * vec3(1.06, 0.97, 0.85),
      uEvening * 0.45
    );
    vec3 finalColor = mix(eveningTint, uColor * 1.08, fresnel * 0.35);

    float eveningBoost = mix(0.78, 1.18, uEvening);
    float alpha =
      edgeFade *
      pattern *
      mix(0.74, 1.05, fresnel) *
      uIntensity *
      eveningBoost;
    alpha = clamp(alpha, 0.0, 0.56);

    if (alpha < 0.005) discard;
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export interface PlazaBeaconMaterialOptions {
  color?: string;
  secondaryColor?: string;
  intensity?: number;
  evening?: number;
  lowQuality?: number;
}

export function createPlazaBeaconMaterial(
  options: PlazaBeaconMaterialOptions = {},
): ShaderMaterial {
  const uniforms: PlazaBeaconUniforms = {
    uTime: { value: 0 },
    uColor: { value: new Color(options.color ?? "#d9ba71") },
    uSecondaryColor: { value: new Color(options.secondaryColor ?? "#6a9e8d") },
    uIntensity: { value: options.intensity ?? 0.38 },
    uEvening: { value: options.evening ?? 0 },
    uLowQuality: { value: options.lowQuality ?? 0 },
  };

  return new ShaderMaterial({
    name: "PlazaBeaconShader",
    uniforms,
    vertexShader: PLAZA_BEACON_VERTEX_SHADER,
    fragmentShader: PLAZA_BEACON_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
}
