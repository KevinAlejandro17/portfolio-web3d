/**
 * Deterministic Phase 1.2 asset generator:
 * - Power-of-two PBR textures (512x512 / 1024x1024) in public/assets/textures/
 * - Quad-topology stylized models with double UV channels (TEXCOORD_0 PBR + TEXCOORD_1 non-overlapping Bake atlas)
 * - Analytical studio/contact lightmap baking into 1024x1024 baked-lightmap.png
 * - KHR_draco_mesh_compression via @gltf-transform/functions + draco3dgltf
 * - Updates public/assets/manifest.json
 *
 * Run: npm run assets:build
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { dedup, draco, prune } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { PNG } from "pngjs";

const ROOT = path.resolve("public/assets");
const MODELS_DIR = path.join(ROOT, "models");
const TEXTURES_DIR = path.join(ROOT, "textures");

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function srgbChannelToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToLinear(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    srgbChannelToLinear(r),
    srgbChannelToLinear(g),
    srgbChannelToLinear(b),
  ];
}

function encodePng(width, height, colorType, pixelAt) {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const [r, g, b] = pixelAt(x, y, u, v);
      const idx = (y * width + x) * 4;
      png.data[idx] = clamp(Math.round(r * 255), 0, 255);
      png.data[idx + 1] = clamp(Math.round(g * 255), 0, 255);
      png.data[idx + 2] = clamp(Math.round(b * 255), 0, 255);
      png.data[idx + 3] = 255;
    }
  }
  return PNG.sync.write(png, {
    colorType,
    inputColorType: 6,
    deflateLevel: 9,
    filterType: 4,
  });
}

function encodePngFromFloatRGBA(width, height, colorType, buffer) {
  const png = new PNG({ width, height });
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    png.data[idx] = clamp(Math.round(buffer[idx] * 255), 0, 255);
    png.data[idx + 1] = clamp(Math.round(buffer[idx + 1] * 255), 0, 255);
    png.data[idx + 2] = clamp(Math.round(buffer[idx + 2] * 255), 0, 255);
    png.data[idx + 3] = 255;
  }
  return PNG.sync.write(png, {
    colorType,
    inputColorType: 6,
    deflateLevel: 9,
    filterType: 4,
  });
}

// Periodic deterministic 2D noise for seamless tileable stone maps
function hash2(ix, iy, period) {
  const px = ((ix % period) + period) % period;
  const py = ((iy % period) + period) % period;
  let h = (px * 374761393 + py * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise(u, v, period) {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hash2(x0, y0, period);
  const n10 = hash2(x0 + 1, y0, period);
  const n01 = hash2(x0, y0 + 1, period);
  const n11 = hash2(x0 + 1, y0 + 1, period);
  return lerp(lerp(n00, n10, sx), lerp(n01, n11, sx), sy);
}

function fbmPeriodic(u, v) {
  return (
    0.5 * periodicNoise(u, v, 8) +
    0.28 * periodicNoise(u, v, 16) +
    0.14 * periodicNoise(u, v, 32) +
    0.08 * periodicNoise(u, v, 64)
  );
}

function generateStoneTextures() {
  const size = 512;
  const heightField = new Float32Array(size * size);
  const smoothRelief = new Float32Array(size * size);
  const mortarMask = new Float32Array(size * size);
  const tileTint = new Float32Array(size * size);

  const rows = 4;
  const cols = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rowF = v * rows;
    const rowIdx = Math.floor(rowF);
    const fv = rowF - rowIdx;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const stagger = (rowIdx % 2) * 0.5;
      const colF = (u * cols + stagger) % cols;
      const colIdx = Math.floor(colF);
      const fu = colF - colIdx;

      const edgeDist = Math.min(fu, 1 - fu, fv, 1 - fv);
      const isTile = smoothstep(0.022, 0.068, edgeDist);
      const tileRand = hash2(colIdx, rowIdx, 16);

      // Travertine horizontal sedimentary veining + multi-octave mineral grain
      const macroVein =
        0.5 +
        0.5 *
          Math.sin(
            (v * 4 + periodicNoise(u + tileRand, v, 8) * 0.6) * TAU,
          );
      const grain = fbmPeriodic(u + tileRand * 0.13, v + tileRand * 0.29);
      const slabHeight = 0.64 + 0.12 * tileRand + 0.14 * macroVein + 0.1 * grain;
      const mortarHeight = 0.18 + 0.06 * grain;

      const idx = y * size + x;
      mortarMask[idx] = isTile;
      tileTint[idx] = tileRand;
      heightField[idx] = lerp(mortarHeight, slabHeight, isTile);
      smoothRelief[idx] = lerp(
        0.2,
        0.7 + 0.12 * tileRand + 0.1 * macroVein,
        isTile,
      );
    }
  }

  const stoneColorBuf = encodePng(size, size, 2, (x, y, u, v) => {
    const idx = y * size + x;
    const isTile = mortarMask[idx];
    const h = heightField[idx];
    const rand = tileTint[idx];
    const grain = fbmPeriodic(u, v);

    // Warm alabaster & travertine matching DESIGN.md (#f3f0e8, #e7ebdf, #d9cfba)
    const slabR = 0.905 + 0.032 * (rand - 0.5) + 0.035 * (h - 0.72);
    const slabG = 0.885 + 0.025 * (rand - 0.5) + 0.03 * (h - 0.72) + 0.012 * grain;
    const slabB = 0.815 + 0.02 * (rand - 0.5) + 0.022 * (h - 0.72);

    const mortarR = 0.755 + 0.02 * grain;
    const mortarG = 0.742 + 0.02 * grain;
    const mortarB = 0.678 + 0.02 * grain;

    return [
      lerp(mortarR, slabR, isTile),
      lerp(mortarG, slabG, isTile),
      lerp(mortarB, slabB, isTile),
    ];
  });

  const stoneNormalBuf = encodePng(size, size, 2, (x, y) => {
    const sampleH = (sx, sy) => {
      const wx = ((sx % size) + size) % size;
      const wy = ((sy % size) + size) % size;
      return smoothRelief[wy * size + wx];
    };
    // Sobel 3x3 gradient on smooth architectural slab relief (clean bevels, compact PNG)
    const tl = sampleH(x - 1, y - 1);
    const t = sampleH(x, y - 1);
    const tr = sampleH(x + 1, y - 1);
    const l = sampleH(x - 1, y);
    const r = sampleH(x + 1, y);
    const bl = sampleH(x - 1, y + 1);
    const b = sampleH(x, y + 1);
    const br = sampleH(x + 1, y + 1);

    const dX = tr + 2 * r + br - (tl + 2 * l + bl);
    const dY = bl + 2 * b + br - (tl + 2 * t + tr);
    const strength = 2.4;
    const nx = -dX * strength;
    const ny = dY * strength;
    const nz = 1.0;
    const invLen = 1 / Math.hypot(nx, ny, nz);
    return [nx * invLen * 0.5 + 0.5, ny * invLen * 0.5 + 0.5, nz * invLen * 0.5 + 0.5];
  });

  const stoneRoughnessBuf = encodePng(size, size, 0, (x, y, u, v) => {
    const idx = y * size + x;
    const isTile = mortarMask[idx];
    const grain = fbmPeriodic(u, v);
    const val = lerp(0.91, 0.65 + 0.14 * grain, isTile);
    return [val, val, val];
  });

  const stoneMetallicBuf = encodePng(size, size, 0, (x, y, u, v) => {
    const idx = y * size + x;
    const isTile = mortarMask[idx];
    const mica = smoothstep(0.68, 0.9, periodicNoise(u, v, 32));
    const val = lerp(0.015, 0.03 + 0.045 * mica, isTile);
    return [val, val, val];
  });

  const stoneOcclusionBuf = encodePng(size, size, 0, (x, y) => {
    const idx = y * size + x;
    const isTile = mortarMask[idx];
    const h = heightField[idx];
    const val = lerp(0.73, 0.93 + 0.07 * clamp(h, 0, 1), isTile);
    return [val, val, val];
  });

  const stoneDisplacementBuf = encodePng(size, size, 0, (x, y) => {
    const val = clamp(heightField[y * size + x], 0, 1);
    return [val, val, val];
  });

  // Packed glTF metallicRoughnessTexture (R=occlusion, G=roughness, B=metallic)
  const stonePackedMrBuf = encodePng(size, size, 2, (x, y, u, v) => {
    const idx = y * size + x;
    const isTile = mortarMask[idx];
    const h = heightField[idx];
    const grain = fbmPeriodic(u, v);
    const mica = smoothstep(0.68, 0.9, periodicNoise(u, v, 32));

    const occ = lerp(0.73, 0.93 + 0.07 * clamp(h, 0, 1), isTile);
    const rough = lerp(0.91, 0.65 + 0.14 * grain, isTile);
    const metal = lerp(0.015, 0.03 + 0.045 * mica, isTile);
    return [occ, rough, metal];
  });

  const copperMatcapBuf = encodePng(size, size, 2, (_x, _y, u, v) => {
    let sx = (u - 0.5) * 2;
    let sy = (0.5 - v) * 2; // top is +Y in matcap sphere coordinates
    const r2 = sx * sx + sy * sy;
    if (r2 > 0.96) {
      const s = Math.sqrt(0.96 / r2);
      sx *= s;
      sy *= s;
    }
    const sz = Math.sqrt(Math.max(0, 1 - sx * sx - sy * sy));

    // Primary studio softbox key (upper-left-front) + warm secondary fill
    const kLen = Math.hypot(-0.38, 0.56, 0.73);
    const kx = -0.38 / kLen;
    const ky = 0.56 / kLen;
    const kz = 0.73 / kLen;

    const ndotl = clamp(sx * kx + sy * ky + sz * kz, 0, 1);

    // Blinn-Phong studio specular + broad copper sheen + warm rim bounce
    const hx = kx;
    const hy = ky;
    const hz = kz + 1;
    const hLen = Math.hypot(hx, hy, hz);
    const ndoth = clamp((sx * hx + sy * hy + sz * hz) / hLen, 0, 1);
    const specTight = Math.pow(ndoth, 38) * 0.64;
    const specBroad = Math.pow(ndoth, 6) * 0.34;
    const rim = Math.pow(1 - sz, 2.6) * clamp(sy * 0.5 + 0.7, 0, 1) * 0.24;
    const bounce = clamp(-sy * 0.5 + 0.5, 0, 1) * 0.2;

    // Warm brushed copper matching DESIGN.md (#b55e3d, #d89477, #fdfcf7)
    const r =
      0.26 + 0.48 * ndotl + 0.2 * bounce + specBroad * 0.9 + specTight * 1.0 + rim * 0.85;
    const g =
      0.11 + 0.26 * ndotl + 0.11 * bounce + specBroad * 0.58 + specTight * 0.88 + rim * 0.58;
    const b =
      0.07 + 0.16 * ndotl + 0.07 * bounce + specBroad * 0.38 + specTight * 0.76 + rim * 0.4;

    return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)];
  });

  return {
    size,
    stoneColorBuf,
    stoneNormalBuf,
    stoneRoughnessBuf,
    stoneMetallicBuf,
    stoneOcclusionBuf,
    stoneDisplacementBuf,
    stonePackedMrBuf,
    copperMatcapBuf,
    stoneOcclusionData: stoneOcclusionBuf,
  };
}

// --- Pure Quad Geometry Builders ---
const vec3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  norm: (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  },
};

function makeTransform(pos = [0, 0, 0], rot = [0, 0, 0]) {
  const [cx, sx] = [Math.cos(rot[0]), Math.sin(rot[0])];
  const [cy, sy] = [Math.cos(rot[1]), Math.sin(rot[1])];
  const [cz, sz] = [Math.cos(rot[2]), Math.sin(rot[2])];

  // Euler XYZ rotation
  const m00 = cy * cz;
  const m01 = -cy * sz;
  const m02 = sy;
  const m10 = cx * sz + sx * sy * cz;
  const m11 = cx * cz - sx * sy * sz;
  const m12 = -sx * cy;
  const m20 = sx * sz - cx * sy * cz;
  const m21 = sx * cz + cx * sy * sz;
  const m22 = cx * cy;

  return {
    point: (p) => [
      m00 * p[0] + m01 * p[1] + m02 * p[2] + pos[0],
      m10 * p[0] + m11 * p[1] + m12 * p[2] + pos[1],
      m20 * p[0] + m21 * p[1] + m22 * p[2] + pos[2],
    ],
    dir: (n) =>
      vec3.norm([
        m00 * n[0] + m01 * n[1] + m02 * n[2],
        m10 * n[0] + m11 * n[1] + m12 * n[2],
        m20 * n[0] + m21 * n[1] + m22 * n[2],
      ]),
  };
}

function finalizeChartsAndVerifyQuads(part) {
  for (const q of part.quads) {
    assert.equal(q.length, 4, `Non-quad polygon in ${part.name}`);
    const p0 = part.vertices[q[0]].pos;
    const p1 = part.vertices[q[1]].pos;
    const p2 = part.vertices[q[2]].pos;
    const faceN = vec3.cross(vec3.sub(p1, p0), vec3.sub(p2, p0));
    const avgN = part.vertices[q[0]].normal;
    if (vec3.dot(faceN, avgN) < -1e-4) {
      // Ensure consistent outward CCW winding
      q.reverse();
    }
  }
  return part;
}

/**
 * Pure-quad rounded box built from 6 subdivided cube faces projected onto a rounded-box SDF.
 * Every face, bevel edge and corner is a 4-vertex quad (0 triangles prior to glTF packing).
 */
function createQuadRoundedBox({
  name,
  material,
  size,
  bevel = 0.04,
  segs = 2,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
  uvScale = 1.2,
}) {
  const hx = size[0] * 0.5;
  const hy = size[1] * 0.5;
  const hz = size[2] * 0.5;
  const r = Math.min(bevel, hx * 0.45, hy * 0.45, hz * 0.45);
  const ix = Math.max(0.001, hx - r);
  const iy = Math.max(0.001, hy - r);
  const iz = Math.max(0.001, hz - r);
  const n = segs * 2 + 2; // grid vertices per axis (>= 4 so flat interior + bevel ring exist)
  const xf = makeTransform(pos, rot);

  // Sample coordinates in [-1, 1] concentrating vertices smoothly near bevel rims
  const axisSample = (i) => {
    const t = i / (n - 1);
    const s = t * 2 - 1;
    // Slight edge weighting when n >= 4
    const innerRatio = 0.72;
    if (i === 0) return -1;
    if (i === n - 1) return 1;
    if (n === 4) return i === 1 ? -innerRatio : innerRatio;
    return Math.sign(s) * Math.pow(Math.abs(s), 0.85);
  };

  const projectRounded = (cx, cy, cz) => {
    const px = cx * hx;
    const py = cy * hy;
    const pz = cz * hz;
    const qx = clamp(px, -ix, ix);
    const qy = clamp(py, -iy, iy);
    const qz = clamp(pz, -iz, iz);
    let dx = px - qx;
    let dy = py - qy;
    let dz = pz - qz;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) {
      dx /= len;
      dy /= len;
      dz /= len;
    } else {
      // Fallback dominant axis normal for interior flat-face samples
      const ax = Math.abs(cx);
      const ay = Math.abs(cy);
      const az = Math.abs(cz);
      if (ax >= ay && ax >= az) [dx, dy, dz] = [Math.sign(cx) || 1, 0, 0];
      else if (ay >= ax && ay >= az) [dx, dy, dz] = [0, Math.sign(cy) || 1, 0];
      else [dx, dy, dz] = [0, 0, Math.sign(cz) || 1];
    }
    return {
      localPos: [qx + dx * r, qy + dy * r, qz + dz * r],
      localNorm: [dx, dy, dz],
    };
  };

  // 6 cube faces with outward CCW orientation
  const faces = [
    { axis: [1, 0, 0], uAxis: [0, 0, -1], vAxis: [0, 1, 0], cell: [0, 0] }, // +X
    { axis: [-1, 0, 0], uAxis: [0, 0, 1], vAxis: [0, 1, 0], cell: [1, 0] }, // -X
    { axis: [0, 1, 0], uAxis: [1, 0, 0], vAxis: [0, 0, -1], cell: [2, 0] }, // +Y
    { axis: [0, -1, 0], uAxis: [1, 0, 0], vAxis: [0, 0, 1], cell: [0, 1] }, // -Y
    { axis: [0, 0, 1], uAxis: [1, 0, 0], vAxis: [0, 1, 0], cell: [1, 1] }, // +Z
    { axis: [0, 0, -1], uAxis: [-1, 0, 0], vAxis: [0, 1, 0], cell: [2, 1] }, // -Z
  ];

  const vertices = [];
  const quads = [];

  for (const f of faces) {
    const baseIndex = vertices.length;
    const pad = 0.04;
    const cellW = 1 / 3;
    const cellH = 1 / 2;
    const cu0 = f.cell[0] * cellW + pad * cellW;
    const cv0 = f.cell[1] * cellH + pad * cellH;
    const cuSpan = cellW * (1 - 2 * pad);
    const cvSpan = cellH * (1 - 2 * pad);

    for (let j = 0; j < n; j++) {
      const sv = axisSample(j);
      const tv = j / (n - 1);
      for (let i = 0; i < n; i++) {
        const su = axisSample(i);
        const tu = i / (n - 1);

        const cx = f.axis[0] + f.uAxis[0] * su + f.vAxis[0] * sv;
        const cy = f.axis[1] + f.uAxis[1] * su + f.vAxis[1] * sv;
        const cz = f.axis[2] + f.uAxis[2] * su + f.vAxis[2] * sv;

        const { localPos, localNorm } = projectRounded(cx, cy, cz);
        const worldPos = xf.point(localPos);
        const worldNorm = xf.dir(localNorm);

        // World-metric triplanar UVs on TEXCOORD_0
        const u0 =
          (localPos[0] * f.uAxis[0] +
            localPos[1] * f.uAxis[1] +
            localPos[2] * f.uAxis[2]) /
            uvScale +
          0.5;
        const v0 =
          (localPos[0] * f.vAxis[0] +
            localPos[1] * f.vAxis[1] +
            localPos[2] * f.vAxis[2]) /
            uvScale +
          0.5;

        vertices.push({
          pos: worldPos,
          normal: worldNorm,
          uv0: [u0, v0],
          uv1: [cu0 + tu * cuSpan, cv0 + tv * cvSpan],
        });
      }
    }

    for (let j = 0; j < n - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const a = baseIndex + j * n + i;
        const b = baseIndex + j * n + (i + 1);
        const c = baseIndex + (j + 1) * n + (i + 1);
        const d = baseIndex + (j + 1) * n + i;
        quads.push([a, b, c, d]);
      }
    }
  }

  return finalizeChartsAndVerifyQuads({ name, material, vertices, quads });
}

/**
 * Pure-quad Cube-Sphere (zero pole triangles, uniform quad curvature).
 */
function createQuadSphere({
  name,
  material,
  scale = [0.5, 0.5, 0.5],
  subdivisions = 4,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
}) {
  const n = subdivisions + 1;
  const xf = makeTransform(pos, rot);
  const faces = [
    { axis: [1, 0, 0], uAxis: [0, 0, -1], vAxis: [0, 1, 0], cell: [0, 0] },
    { axis: [-1, 0, 0], uAxis: [0, 0, 1], vAxis: [0, 1, 0], cell: [1, 0] },
    { axis: [0, 1, 0], uAxis: [1, 0, 0], vAxis: [0, 0, -1], cell: [2, 0] },
    { axis: [0, -1, 0], uAxis: [1, 0, 0], vAxis: [0, 0, 1], cell: [0, 1] },
    { axis: [0, 0, 1], uAxis: [1, 0, 0], vAxis: [0, 1, 0], cell: [1, 1] },
    { axis: [0, 0, -1], uAxis: [-1, 0, 0], vAxis: [0, 1, 0], cell: [2, 1] },
  ];

  const vertices = [];
  const quads = [];

  for (const f of faces) {
    const baseIndex = vertices.length;
    const pad = 0.04;
    const cellW = 1 / 3;
    const cellH = 1 / 2;
    const cu0 = f.cell[0] * cellW + pad * cellW;
    const cv0 = f.cell[1] * cellH + pad * cellH;
    const cuSpan = cellW * (1 - 2 * pad);
    const cvSpan = cellH * (1 - 2 * pad);

    for (let j = 0; j < n; j++) {
      const tv = j / (n - 1);
      const sv = tv * 2 - 1;
      for (let i = 0; i < n; i++) {
        const tu = i / (n - 1);
        const su = tu * 2 - 1;
        const cx = f.axis[0] + f.uAxis[0] * su + f.vAxis[0] * sv;
        const cy = f.axis[1] + f.uAxis[1] * su + f.vAxis[1] * sv;
        const cz = f.axis[2] + f.uAxis[2] * su + f.vAxis[2] * sv;

        // Spherify cube onto unit sphere with uniform distribution
        const x2 = cx * cx;
        const y2 = cy * cy;
        const z2 = cz * cz;
        const sx = cx * Math.sqrt(Math.max(0, 1 - y2 / 2 - z2 / 2 + (y2 * z2) / 3));
        const sy = cy * Math.sqrt(Math.max(0, 1 - z2 / 2 - x2 / 2 + (z2 * x2) / 3));
        const sz = cz * Math.sqrt(Math.max(0, 1 - x2 / 2 - y2 / 2 + (x2 * y2) / 3));

        const localPos = [sx * scale[0], sy * scale[1], sz * scale[2]];
        const localNorm = vec3.norm([
          sx / (scale[0] || 1),
          sy / (scale[1] || 1),
          sz / (scale[2] || 1),
        ]);

        vertices.push({
          pos: xf.point(localPos),
          normal: xf.dir(localNorm),
          uv0: [tu, tv],
          uv1: [cu0 + tu * cuSpan, cv0 + tv * cvSpan],
        });
      }
    }

    for (let j = 0; j < n - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const a = baseIndex + j * n + i;
        const b = baseIndex + j * n + (i + 1);
        const c = baseIndex + (j + 1) * n + (i + 1);
        const d = baseIndex + (j + 1) * n + i;
        quads.push([a, b, c, d]);
      }
    }
  }

  return finalizeChartsAndVerifyQuads({ name, material, vertices, quads });
}

/**
 * Pure-quad Torus.
 */
function createQuadTorus({
  name,
  material,
  majorRadius = 0.78,
  minorRadius = 0.17,
  majorSegs = 40,
  minorSegs = 16,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
}) {
  const xf = makeTransform(pos, rot);
  const vertices = [];
  const quads = [];
  const pad = 0.03;

  for (let i = 0; i <= majorSegs; i++) {
    const u = i / majorSegs;
    const phi = u * TAU;
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);

    for (let j = 0; j <= minorSegs; j++) {
      const v = j / minorSegs;
      const theta = v * TAU;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const radial = majorRadius + minorRadius * cosT;
      const localPos = [radial * cosP, minorRadius * sinT, radial * sinP];
      const localNorm = [cosT * cosP, sinT, cosT * sinP];

      vertices.push({
        pos: xf.point(localPos),
        normal: xf.dir(localNorm),
        uv0: [u * 4, v],
        uv1: [pad + u * (1 - 2 * pad), pad + v * (1 - 2 * pad)],
      });
    }
  }

  const stride = minorSegs + 1;
  for (let i = 0; i < majorSegs; i++) {
    for (let j = 0; j < minorSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      quads.push([a, d, c, b]);
    }
  }

  return finalizeChartsAndVerifyQuads({ name, material, vertices, quads });
}

/**
 * Pure-quad Cylinder with beveled ends and Shirley-Chiu disk caps (no pole triangles).
 * Radial segments must be a multiple of 4 so the square-grid cap perimeter aligns 1:1.
 */
function createQuadCylinder({
  name,
  material,
  radiusBottom = 0.5,
  radiusTop = 0.5,
  height = 1.0,
  capGrid = 4, // perimeter = 4 * capGrid radial segments (e.g. 4 -> 16, 6 -> 24)
  bevel = 0.03,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
  uvScale = 1.2,
}) {
  const xf = makeTransform(pos, rot);
  const vertices = [];
  const quads = [];
  const halfH = height * 0.5;
  const bH = Math.min(bevel, height * 0.25);
  const bR = Math.min(bevel, Math.min(radiusBottom, radiusTop) * 0.35);
  const radialSegs = capGrid * 4;

  // Profile rings from bottom to top
  const rings = [
    { y: -halfH, r: Math.max(0.02, radiusBottom - bR), ny: -0.707, nr: 0.707 },
    { y: -halfH + bH, r: radiusBottom, ny: 0, nr: 1 },
    { y: 0, r: (radiusBottom + radiusTop) * 0.5, ny: 0, nr: 1 },
    { y: halfH - bH, r: radiusTop, ny: 0, nr: 1 },
    { y: halfH, r: Math.max(0.02, radiusTop - bR), ny: 0.707, nr: 0.707 },
  ];

  // Lateral wall occupies v in [0.46, 0.97] in UV1
  const wallBase = vertices.length;
  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const ring = rings[rIdx];
    const tv = rIdx / (rings.length - 1);
    for (let s = 0; s <= radialSegs; s++) {
      const tu = s / radialSegs;
      const angle = tu * TAU;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const localPos = [ring.r * ca, ring.y, ring.r * sa];
      const localNorm = vec3.norm([ring.nr * ca, ring.ny, ring.nr * sa]);
      vertices.push({
        pos: xf.point(localPos),
        normal: xf.dir(localNorm),
        uv0: [(tu * TAU * ring.r) / uvScale, (ring.y + halfH) / uvScale],
        uv1: [0.03 + tu * 0.94, 0.46 + tv * 0.51],
      });
    }
  }
  const ringStride = radialSegs + 1;
  for (let rIdx = 0; rIdx < rings.length - 1; rIdx++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = wallBase + rIdx * ringStride + s;
      const b = wallBase + rIdx * ringStride + s + 1;
      const c = wallBase + (rIdx + 1) * ringStride + s + 1;
      const d = wallBase + (rIdx + 1) * ringStride + s;
      quads.push([a, d, c, b]);
    }
  }

  // Elliptical square-to-disk quad grid caps (top & bottom)
  const addQuadCap = (isTop, radius, yPos, uvRect) => {
    const capBase = vertices.length;
    const ny = isTop ? 1 : -1;
    const n = capGrid + 1;
    for (let j = 0; j < n; j++) {
      const tv = j / capGrid;
      const sy = tv * 2 - 1;
      for (let i = 0; i < n; i++) {
        const tu = i / capGrid;
        const sx = tu * 2 - 1;
        const dx = sx * Math.sqrt(Math.max(0, 1 - (sy * sy) / 2));
        const dz = sy * Math.sqrt(Math.max(0, 1 - (sx * sx) / 2));
        const localPos = [dx * radius, yPos, dz * radius];
        vertices.push({
          pos: xf.point(localPos),
          normal: xf.dir([0, ny, 0]),
          uv0: [localPos[0] / uvScale + 0.5, localPos[2] / uvScale + 0.5],
          uv1: [
            uvRect[0] + tu * (uvRect[2] - uvRect[0]),
            uvRect[1] + tv * (uvRect[3] - uvRect[1]),
          ],
        });
      }
    }
    for (let j = 0; j < capGrid; j++) {
      for (let i = 0; i < capGrid; i++) {
        const a = capBase + j * n + i;
        const b = capBase + j * n + (i + 1);
        const c = capBase + (j + 1) * n + (i + 1);
        const d = capBase + (j + 1) * n + i;
        quads.push(isTop ? [a, d, c, b] : [a, b, c, d]);
      }
    }
  };

  addQuadCap(true, Math.max(0.02, radiusTop - bR), halfH, [0.03, 0.03, 0.47, 0.41]);
  addQuadCap(false, Math.max(0.02, radiusBottom - bR), -halfH, [0.53, 0.03, 0.97, 0.41]);

  return finalizeChartsAndVerifyQuads({ name, material, vertices, quads });
}

// --- Asset Definitions (Upgraded Architectural & Character Silhouettes in Pure Quads) ---
function buildAssetSpecs() {
  return {
    avatar: {
      quadrant: [0, 0, 0.5, 0.5],
      parts: [
        // Stepped octagonal/beveled travertine plinth
        createQuadRoundedBox({
          name: "avatar_plinth",
          material: "Stone_PBR",
          size: [1.62, 0.2, 1.44],
          bevel: 0.045,
          segs: 2,
          pos: [0, 0.1, 0],
        }),
        createQuadRoundedBox({
          name: "avatar_plinth_riser",
          material: "Stone_PBR",
          size: [1.28, 0.09, 1.14],
          bevel: 0.03,
          segs: 2,
          pos: [0, 0.235, 0],
        }),
        // Boots & soles (+Z front)
        createQuadRoundedBox({
          name: "boot_left",
          material: "Screen_PBR",
          size: [0.34, 0.26, 0.58],
          bevel: 0.06,
          segs: 1,
          pos: [-0.26, 0.41, 0.06],
        }),
        createQuadRoundedBox({
          name: "boot_right",
          material: "Screen_PBR",
          size: [0.34, 0.26, 0.58],
          bevel: 0.06,
          segs: 1,
          pos: [0.26, 0.41, 0.06],
        }),
        // Legs
        createQuadCylinder({
          name: "leg_left",
          material: "Sage_PBR",
          radiusBottom: 0.17,
          radiusTop: 0.19,
          height: 0.48,
          capGrid: 3,
          bevel: 0.025,
          pos: [-0.26, 0.72, 0],
        }),
        createQuadCylinder({
          name: "leg_right",
          material: "Sage_PBR",
          radiusBottom: 0.17,
          radiusTop: 0.19,
          height: 0.48,
          capGrid: 3,
          bevel: 0.025,
          pos: [0.26, 0.72, 0],
        }),
        // Waist belt & brass buckle
        createQuadRoundedBox({
          name: "waist_belt",
          material: "Screen_PBR",
          size: [0.92, 0.14, 0.58],
          bevel: 0.04,
          segs: 1,
          pos: [0, 0.96, 0],
        }),
        createQuadRoundedBox({
          name: "belt_buckle",
          material: "Gold_PBR",
          size: [0.24, 0.14, 0.08],
          bevel: 0.02,
          segs: 1,
          pos: [0, 0.96, 0.29],
        }),
        // Sculpted explorer suit torso & chest plate (segs: 2 for smooth Spine/Chest bending)
        createQuadRoundedBox({
          name: "suit",
          material: "Stone_PBR",
          size: [0.96, 0.78, 0.6],
          bevel: 0.14,
          segs: 2,
          pos: [0, 1.36, 0],
        }),
        createQuadRoundedBox({
          name: "chest_plate",
          material: "Sage_PBR",
          size: [0.58, 0.42, 0.1],
          bevel: 0.035,
          segs: 1,
          pos: [0, 1.4, 0.29],
        }),
        createQuadRoundedBox({
          name: "chest_emblem",
          material: "Gold_PBR",
          size: [0.22, 0.22, 0.06],
          bevel: 0.02,
          segs: 1,
          pos: [0, 1.41, 0.345],
          rot: [0, 0, Math.PI / 4],
        }),
        // Backpack module (-Z back)
        createQuadRoundedBox({
          name: "backpack",
          material: "Sage_PBR",
          size: [0.64, 0.58, 0.28],
          bevel: 0.07,
          segs: 1,
          pos: [0, 1.38, -0.36],
        }),
        // Shoulders & articulated arms
        createQuadSphere({
          name: "shoulder_left",
          material: "Gold_PBR",
          scale: [0.19, 0.18, 0.19],
          subdivisions: 2,
          pos: [-0.62, 1.56, 0],
        }),
        createQuadSphere({
          name: "shoulder_right",
          material: "Gold_PBR",
          scale: [0.19, 0.18, 0.19],
          subdivisions: 2,
          pos: [0.62, 1.56, 0],
        }),
        createQuadRoundedBox({
          name: "arm_left",
          material: "Sage_PBR",
          size: [0.28, 0.64, 0.3],
          bevel: 0.1,
          segs: 2,
          pos: [-0.66, 1.24, 0.02],
          rot: [0, 0, -0.12],
        }),
        createQuadRoundedBox({
          name: "arm_right",
          material: "Sage_PBR",
          size: [0.28, 0.64, 0.3],
          bevel: 0.1,
          segs: 2,
          pos: [0.66, 1.24, 0.02],
          rot: [0, 0, 0.12],
        }),
        createQuadSphere({
          name: "hand_left",
          material: "Ivory_PBR",
          scale: [0.14, 0.14, 0.15],
          subdivisions: 2,
          pos: [-0.71, 0.88, 0.04],
        }),
        createQuadSphere({
          name: "hand_right",
          material: "Ivory_PBR",
          scale: [0.14, 0.14, 0.15],
          subdivisions: 2,
          pos: [0.71, 0.88, 0.04],
        }),
        // Collar, helmet, visor & communication pods
        createQuadCylinder({
          name: "collar",
          material: "Gold_PBR",
          radiusBottom: 0.36,
          radiusTop: 0.34,
          height: 0.12,
          capGrid: 3,
          bevel: 0.025,
          pos: [0, 1.77, 0],
        }),
        createQuadSphere({
          name: "helmet",
          material: "Sage_PBR",
          scale: [0.58, 0.54, 0.56],
          subdivisions: 3,
          pos: [0, 2.18, 0],
        }),
        createQuadSphere({
          name: "visor",
          material: "Screen_PBR",
          scale: [0.43, 0.28, 0.24],
          subdivisions: 3,
          pos: [0, 2.18, 0.41],
        }),
        createQuadCylinder({
          name: "ear_pod_left",
          material: "Gold_PBR",
          radiusBottom: 0.12,
          radiusTop: 0.1,
          height: 0.1,
          capGrid: 2,
          bevel: 0.02,
          pos: [-0.57, 2.18, 0],
          rot: [0, 0, Math.PI / 2],
        }),
        createQuadCylinder({
          name: "ear_pod_right",
          material: "Gold_PBR",
          radiusBottom: 0.12,
          radiusTop: 0.1,
          height: 0.1,
          capGrid: 2,
          bevel: 0.02,
          pos: [0.57, 2.18, 0],
          rot: [0, 0, -Math.PI / 2],
        }),
        createQuadCylinder({
          name: "antenna_mast",
          material: "Gold_PBR",
          radiusBottom: 0.035,
          radiusTop: 0.025,
          height: 0.24,
          capGrid: 2,
          bevel: 0.008,
          pos: [0.42, 2.48, -0.05],
        }),
        createQuadSphere({
          name: "antenna_tip",
          material: "Terracotta_PBR",
          scale: [0.065, 0.065, 0.065],
          subdivisions: 2,
          pos: [0.42, 2.63, -0.05],
        }),
      ],
    },

    gallery: {
      quadrant: [0.5, 0, 1.0, 0.5],
      parts: [
        createQuadRoundedBox({
          name: "gallery_plinth",
          material: "Stone_PBR",
          size: [3.15, 0.22, 1.96],
          bevel: 0.045,
          segs: 2,
          pos: [0, 0.11, 0],
        }),
        createQuadRoundedBox({
          name: "gallery_plinth_riser",
          material: "Stone_PBR",
          size: [2.75, 0.09, 1.56],
          bevel: 0.03,
          segs: 2,
          pos: [0, 0.255, 0],
        }),
        // Left exhibition wing
        createQuadCylinder({
          name: "display_post_left",
          material: "Gold_PBR",
          radiusBottom: 0.16,
          radiusTop: 0.12,
          height: 0.92,
          capGrid: 3,
          bevel: 0.025,
          pos: [-0.9, 0.74, 0.04],
        }),
        createQuadRoundedBox({
          name: "display_frame_left",
          material: "Blue_PBR",
          size: [1.34, 0.96, 0.18],
          bevel: 0.05,
          segs: 2,
          pos: [-0.9, 1.54, 0.06],
          rot: [-0.08, 0.14, 0],
        }),
        createQuadRoundedBox({
          name: "display_screen_left",
          material: "Screen_PBR",
          size: [1.14, 0.74, 0.06],
          bevel: 0.02,
          segs: 1,
          pos: [-0.89, 1.54, 0.15],
          rot: [-0.08, 0.14, 0],
        }),
        createQuadRoundedBox({
          name: "screen_bar_left_1",
          material: "Ivory_PBR",
          size: [0.16, 0.28, 0.04],
          bevel: 0.01,
          segs: 1,
          pos: [-1.14, 1.44, 0.21],
          rot: [-0.08, 0.14, 0],
        }),
        createQuadRoundedBox({
          name: "screen_bar_left_2",
          material: "Gold_PBR",
          size: [0.16, 0.42, 0.04],
          bevel: 0.01,
          segs: 1,
          pos: [-0.91, 1.51, 0.18],
          rot: [-0.08, 0.14, 0],
        }),
        createQuadRoundedBox({
          name: "screen_bar_left_3",
          material: "Ivory_PBR",
          size: [0.16, 0.34, 0.04],
          bevel: 0.01,
          segs: 1,
          pos: [-0.68, 1.47, 0.15],
          rot: [-0.08, 0.14, 0],
        }),
        // Right exhibition wing
        createQuadCylinder({
          name: "display_post_right",
          material: "Gold_PBR",
          radiusBottom: 0.16,
          radiusTop: 0.12,
          height: 0.82,
          capGrid: 3,
          bevel: 0.025,
          pos: [0.9, 0.69, 0.04],
        }),
        createQuadRoundedBox({
          name: "display_frame_right",
          material: "Blue_PBR",
          size: [1.34, 0.96, 0.18],
          bevel: 0.05,
          segs: 2,
          pos: [0.9, 1.38, 0.06],
          rot: [-0.08, -0.14, 0],
        }),
        createQuadRoundedBox({
          name: "display_screen_right",
          material: "Screen_PBR",
          size: [1.14, 0.74, 0.06],
          bevel: 0.02,
          segs: 1,
          pos: [0.89, 1.38, 0.15],
          rot: [-0.08, -0.14, 0],
        }),
        createQuadRoundedBox({
          name: "screen_card_right_top",
          material: "Ivory_PBR",
          size: [0.84, 0.2, 0.04],
          bevel: 0.01,
          segs: 1,
          pos: [0.89, 1.54, 0.18],
          rot: [-0.08, -0.14, 0],
        }),
        createQuadRoundedBox({
          name: "screen_card_right_bottom",
          material: "Gold_PBR",
          size: [0.58, 0.24, 0.04],
          bevel: 0.01,
          segs: 1,
          pos: [0.87, 1.24, 0.19],
          rot: [-0.08, -0.14, 0],
        }),
        // Connecting architectural bridge behind the panels
        createQuadRoundedBox({
          name: "gallery_connector_beam",
          material: "Gold_PBR",
          size: [1.9, 0.14, 0.14],
          bevel: 0.03,
          segs: 1,
          pos: [0, 1.46, -0.16],
        }),
        createQuadRoundedBox({
          name: "gallery_center_pillar",
          material: "Stone_PBR",
          size: [0.36, 1.15, 0.3],
          bevel: 0.04,
          segs: 1,
          pos: [0, 0.87, -0.18],
        }),
      ],
    },

    skills: {
      quadrant: [0, 0.5, 0.5, 1.0],
      parts: [
        createQuadRoundedBox({
          name: "skills_plinth",
          material: "Stone_PBR",
          size: [2.56, 0.22, 1.88],
          bevel: 0.045,
          segs: 2,
          pos: [0, 0.11, 0],
        }),
        createQuadCylinder({
          name: "skills_dais",
          material: "Stone_PBR",
          radiusBottom: 0.78,
          radiusTop: 0.7,
          height: 0.12,
          capGrid: 4,
          bevel: 0.025,
          pos: [0, 0.27, 0],
        }),
        createQuadCylinder({
          name: "ring_support",
          material: "Gold_PBR",
          radiusBottom: 0.36,
          radiusTop: 0.26,
          height: 0.44,
          capGrid: 4,
          bevel: 0.03,
          pos: [0, 0.54, 0],
        }),
        createQuadRoundedBox({
          name: "cradle_arm_left",
          material: "Gold_PBR",
          size: [0.14, 0.54, 0.2],
          bevel: 0.03,
          segs: 1,
          pos: [-0.88, 0.94, 0],
          rot: [0, 0, 0.34],
        }),
        createQuadRoundedBox({
          name: "cradle_arm_right",
          material: "Gold_PBR",
          size: [0.14, 0.54, 0.2],
          bevel: 0.03,
          segs: 1,
          pos: [0.88, 0.94, 0],
          rot: [0, 0, -0.34],
        }),
        // Kinetic assembly child node centered around [0, 1.48, 0]
        {
          parentNode: "kinetic_assembly",
          nodeTranslation: [0, 1.48, 0],
          ...createQuadTorus({
            name: "knowledge_ring",
            material: "Accent_Matcap",
            majorRadius: 0.78,
            minorRadius: 0.17,
            majorSegs: 40,
            minorSegs: 16,
            pos: [0, 0, 0],
            rot: [Math.PI / 2, 0, 0],
          }),
        },
        {
          parentNode: "kinetic_assembly",
          nodeTranslation: [0, 1.48, 0],
          ...createQuadTorus({
            name: "knowledge_inner_ring",
            material: "Gold_PBR",
            majorRadius: 0.5,
            minorRadius: 0.055,
            majorSegs: 32,
            minorSegs: 12,
            pos: [0, 0, 0],
            rot: [Math.PI / 3, 0.4, 0],
          }),
        },
        {
          parentNode: "kinetic_assembly",
          nodeTranslation: [0, 1.48, 0],
          ...createQuadSphere({
            name: "knowledge_core",
            material: "Blue_PBR",
            scale: [0.29, 0.29, 0.29],
            subdivisions: 3,
            pos: [0, 0, 0],
          }),
        },
      ],
    },

    contact: {
      quadrant: [0.5, 0.5, 1.0, 1.0],
      parts: [
        createQuadRoundedBox({
          name: "contact_plinth",
          material: "Stone_PBR",
          size: [2.6, 0.22, 1.96],
          bevel: 0.045,
          segs: 2,
          pos: [0, 0.11, 0],
        }),
        createQuadRoundedBox({
          name: "contact_plinth_riser",
          material: "Stone_PBR",
          size: [2.05, 0.09, 1.42],
          bevel: 0.03,
          segs: 2,
          pos: [0, 0.255, 0],
        }),
        createQuadCylinder({
          name: "mail_post_left",
          material: "Gold_PBR",
          radiusBottom: 0.14,
          radiusTop: 0.12,
          height: 0.62,
          capGrid: 3,
          bevel: 0.02,
          pos: [-0.52, 0.58, -0.06],
        }),
        createQuadCylinder({
          name: "mail_post_right",
          material: "Gold_PBR",
          radiusBottom: 0.14,
          radiusTop: 0.12,
          height: 0.62,
          capGrid: 3,
          bevel: 0.02,
          pos: [0.52, 0.58, -0.06],
        }),
        createQuadRoundedBox({
          name: "mail_box",
          material: "Gold_PBR",
          size: [1.88, 1.04, 0.9],
          bevel: 0.12,
          segs: 2,
          pos: [0, 1.36, 0],
        }),
        createQuadRoundedBox({
          name: "mail_roof_trim",
          material: "Stone_PBR",
          size: [1.96, 0.12, 0.96],
          bevel: 0.035,
          segs: 1,
          pos: [0, 1.88, 0],
        }),
        createQuadRoundedBox({
          name: "mail_slot",
          material: "Screen_PBR",
          size: [1.1, 0.1, 0.08],
          bevel: 0.02,
          segs: 1,
          pos: [0, 1.72, 0.44],
        }),
        createQuadRoundedBox({
          name: "envelope",
          material: "Ivory_PBR",
          size: [1.38, 0.72, 0.06],
          bevel: 0.02,
          segs: 1,
          pos: [0, 1.28, 0.47],
        }),
        createQuadRoundedBox({
          name: "envelope_fold_left",
          material: "Screen_PBR",
          size: [0.74, 0.045, 0.04],
          bevel: 0.01,
          segs: 1,
          pos: [-0.31, 1.42, 0.5],
          rot: [0, 0, -0.52],
        }),
        createQuadRoundedBox({
          name: "envelope_fold_right",
          material: "Screen_PBR",
          size: [0.74, 0.045, 0.04],
          bevel: 0.01,
          segs: 1,
          pos: [0.31, 1.42, 0.5],
          rot: [0, 0, 0.52],
        }),
        createQuadCylinder({
          name: "wax_seal",
          material: "Terracotta_PBR",
          radiusBottom: 0.12,
          radiusTop: 0.11,
          height: 0.045,
          capGrid: 3,
          bevel: 0.012,
          pos: [0, 1.24, 0.515],
          rot: [Math.PI / 2, 0, 0],
        }),
      ],
    },
  };
}

/**
 * Assign non-overlapping TEXCOORD_1 atlas tiles inside each asset's 0.5 x 0.5 quadrant
 * of the 1024x1024 baked-lightmap.png atlas.
 */
function packAtlasUV1(assetSpecs) {
  for (const [assetId, spec] of Object.entries(assetSpecs)) {
    const [qx0, qy0, qx1, qy1] = spec.quadrant;
    const parts = spec.parts;
    const cols = Math.ceil(Math.sqrt(parts.length));
    const rows = Math.ceil(parts.length / cols);
    const cellW = (qx1 - qx0) / cols;
    const cellH = (qy1 - qy0) / rows;
    const padU = cellW * 0.06;
    const padV = cellH * 0.06;

    parts.forEach((part, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const u0 = qx0 + col * cellW + padU;
      const v0 = qy0 + row * cellH + padV;
      const spanU = cellW - 2 * padU;
      const spanV = cellH - 2 * padV;

      part.uv1Rect = [u0, v0, u0 + spanU, v0 + spanV];
      for (const v of part.vertices) {
        v.uv1 = [u0 + v.uv1[0] * spanU, v0 + v.uv1[1] * spanV];
        assert.ok(
          v.uv1[0] >= qx0 && v.uv1[0] <= qx1 && v.uv1[1] >= qy0 && v.uv1[1] <= qy1,
          `${assetId}:${part.name} UV1 out of quadrant bounds`,
        );
      }
    });
  }
}

/**
 * Compute world-space axis-aligned bounding boxes of each part (in asset coordinates)
 * and rasterize clean contact AO + studio lighting into the 1024x1024 baked-lightmap.png atlas.
 */
function bakeLightmapAtlas(assetSpecs, stoneOccPngBuf) {
  const size = 1024;
  const stoneOccPng = PNG.sync.read(stoneOccPngBuf);
  const atlas = new Float32Array(size * size * 4);
  const covered = new Uint8Array(size * size);

  // Neutral bright studio fill so non-island pixels never produce dark borders
  for (let i = 0; i < size * size; i++) {
    atlas[i * 4] = 0.97;
    atlas[i * 4 + 1] = 0.97;
    atlas[i * 4 + 2] = 0.97;
    atlas[i * 4 + 3] = 1.0;
  }

  const sampleStoneOcc = (u, v) => {
    const wu = ((u % 1) + 1) % 1;
    const wv = ((v % 1) + 1) % 1;
    const sx = Math.min(stoneOccPng.width - 1, Math.floor(wu * stoneOccPng.width));
    const sy = Math.min(stoneOccPng.height - 1, Math.floor(wv * stoneOccPng.height));
    return stoneOccPng.data[(sy * stoneOccPng.width + sx) * 4] / 255;
  };

  const partWorldAabbs = new Map();
  for (const [assetId, spec] of Object.entries(assetSpecs)) {
    const aabbs = spec.parts.map((part) => {
      const t = part.nodeTranslation || [0, 0, 0];
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (const v of part.vertices) {
        const wx = v.pos[0] + t[0];
        const wy = v.pos[1] + t[1];
        const wz = v.pos[2] + t[2];
        if (wx < minX) minX = wx;
        if (wy < minY) minY = wy;
        if (wz < minZ) minZ = wz;
        if (wx > maxX) maxX = wx;
        if (wy > maxY) maxY = wy;
        if (wz > maxZ) maxZ = wz;
      }
      return { part, min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
    });
    partWorldAabbs.set(assetId, aabbs);
  }

  const lightDir = vec3.norm([0.45, 0.82, 0.36]);

  for (const [assetId, spec] of Object.entries(assetSpecs)) {
    const aabbs = partWorldAabbs.get(assetId);
    for (let partIdx = 0; partIdx < spec.parts.length; partIdx++) {
      const part = spec.parts[partIdx];
      const tr = part.nodeTranslation || [0, 0, 0];

      for (const q of part.quads) {
        const tris = [
          [q[0], q[1], q[2]],
          [q[0], q[2], q[3]],
        ];
        for (const [i0, i1, i2] of tris) {
          const v0 = part.vertices[i0];
          const v1 = part.vertices[i1];
          const v2 = part.vertices[i2];

          const x0 = v0.uv1[0] * size;
          const y0 = v0.uv1[1] * size;
          const x1 = v1.uv1[0] * size;
          const y1 = v1.uv1[1] * size;
          const x2 = v2.uv1[0] * size;
          const y2 = v2.uv1[1] * size;

          const denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
          if (Math.abs(denom) < 1e-6) continue;

          const minPx = Math.max(0, Math.floor(Math.min(x0, x1, x2)) - 1);
          const maxPx = Math.min(size - 1, Math.ceil(Math.max(x0, x1, x2)) + 1);
          const minPy = Math.max(0, Math.floor(Math.min(y0, y1, y2)) - 1);
          const maxPy = Math.min(size - 1, Math.ceil(Math.max(y0, y1, y2)) + 1);

          for (let py = minPy; py <= maxPy; py++) {
            const cy = py + 0.5;
            for (let px = minPx; px <= maxPx; px++) {
              const cx = px + 0.5;
              const w0 = ((y1 - y2) * (cx - x2) + (x2 - x1) * (cy - y2)) / denom;
              const w1 = ((y2 - y0) * (cx - x2) + (x0 - x2) * (cy - y2)) / denom;
              const w2 = 1 - w0 - w1;
              if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;

              const wx = w0 * v0.pos[0] + w1 * v1.pos[0] + w2 * v2.pos[0] + tr[0];
              const wy = w0 * v0.pos[1] + w1 * v1.pos[1] + w2 * v2.pos[1] + tr[1];
              const wz = w0 * v0.pos[2] + w1 * v1.pos[2] + w2 * v2.pos[2] + tr[2];
              const n = vec3.norm([
                w0 * v0.normal[0] + w1 * v1.normal[0] + w2 * v2.normal[0],
                w0 * v0.normal[1] + w1 * v1.normal[1] + w2 * v2.normal[1],
                w0 * v0.normal[2] + w1 * v1.normal[2] + w2 * v2.normal[2],
              ]);

              // Soft studio hemisphere (bright open top faces, gentler undersides)
              const hemi = 0.88 + 0.12 * (n[1] * 0.5 + 0.5);
              const sun = 0.92 + 0.08 * clamp(vec3.dot(n, lightDir), 0, 1);

              // Ground & neighbor contact ambient occlusion (only when surface faces toward or touches neighbor)
              let occSum = 0;
              if (wy < 0.06 && n[1] < 0.2) {
                occSum += (1 - smoothstep(0.0, 0.06, wy)) * 0.14;
              }
              for (let j = 0; j < aabbs.length; j++) {
                if (j === partIdx) continue;
                const b = aabbs[j];
                // Sample slightly along the surface normal; open faces move away from occluders
                const ox = wx + n[0] * 0.07;
                const oy = wy + n[1] * 0.07;
                const oz = wz + n[2] * 0.07;
                const odx = Math.max(b.min[0] - ox, 0, ox - b.max[0]);
                const ody = Math.max(b.min[1] - oy, 0, oy - b.max[1]);
                const odz = Math.max(b.min[2] - oz, 0, oz - b.max[2]);
                const oDist = Math.hypot(odx, ody, odz);
                if (oDist < 0.22) {
                  const prox = 1 - smoothstep(0.0, 0.22, oDist);
                  occSum += prox * 0.24;
                }
              }
              const contactOcc = clamp(1 - Math.min(0.38, occSum), 0.62, 1.0);

              let stoneOcc = 1.0;
              if (part.material === "Stone_PBR") {
                const u0 = w0 * v0.uv0[0] + w1 * v1.uv0[0] + w2 * v2.uv0[0];
                const v0s = w0 * v0.uv0[1] + w1 * v1.uv0[1] + w2 * v2.uv0[1];
                stoneOcc = 0.86 + 0.14 * sampleStoneOcc(u0, v0s);
              }

              // Keep baked AO values in clean high-key studio range [0.58..1.0]
              const lum = clamp(hemi * sun * contactOcc * stoneOcc, 0.58, 1.0);
              const idx = (py * size + px) * 4;
              atlas[idx] = lum;
              atlas[idx + 1] = lum;
              atlas[idx + 2] = lum;
              atlas[idx + 3] = 1.0;
              covered[py * size + px] = 1;
            }
          }
        }
      }
    }
  }

  // 4-pixel island edge dilation to prevent seam bleeding on mipmaps
  let currentCovered = covered;
  for (let pass = 0; pass < 4; pass++) {
    const nextCovered = new Uint8Array(currentCovered);
    const additions = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p = y * size + x;
        if (currentCovered[p]) continue;
        let r = 0, g = 0, b = 0, count = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= size || ny < 0 || ny >= size) continue;
          const np = ny * size + nx;
          if (currentCovered[np]) {
            r += atlas[np * 4];
            g += atlas[np * 4 + 1];
            b += atlas[np * 4 + 2];
            count++;
          }
        }
        if (count > 0) {
          additions.push([p, r / count, g / count, b / count]);
          nextCovered[p] = 1;
        }
      }
    }
    for (const [p, r, g, b] of additions) {
      atlas[p * 4] = r;
      atlas[p * 4 + 1] = g;
      atlas[p * 4 + 2] = b;
    }
    currentCovered = nextCovered;
  }

  return encodePngFromFloatRGBA(size, size, 0, atlas);
}

/**
 * Compute per-vertex Lengyel tangents (VEC4) for primitives using normalTexture
 * so gltf-validator passes with zero tangent-space warnings.
 */
function computeVertexTangents(vertices, triIndices) {
  const vCount = vertices.length;
  const tan1 = new Float32Array(vCount * 3);
  const tan2 = new Float32Array(vCount * 3);

  for (let i = 0; i < triIndices.length; i += 3) {
    const i1 = triIndices[i];
    const i2 = triIndices[i + 1];
    const i3 = triIndices[i + 2];

    const v1 = vertices[i1].pos;
    const v2 = vertices[i2].pos;
    const v3 = vertices[i3].pos;
    const w1 = vertices[i1].uv0;
    const w2 = vertices[i2].uv0;
    const w3 = vertices[i3].uv0;

    const x1 = v2[0] - v1[0];
    const x2 = v3[0] - v1[0];
    const y1 = v2[1] - v1[1];
    const y2 = v3[1] - v1[1];
    const z1 = v2[2] - v1[2];
    const z2 = v3[2] - v1[2];

    const s1 = w2[0] - w1[0];
    const s2 = w3[0] - w1[0];
    const t1 = w2[1] - w1[1];
    const t2 = w3[1] - w1[1];

    const denom = s1 * t2 - s2 * t1;
    if (Math.abs(denom) < 1e-8) continue;
    const r = 1.0 / denom;

    const sx = (t2 * x1 - t1 * x2) * r;
    const sy = (t2 * y1 - t1 * y2) * r;
    const sz = (t2 * z1 - t1 * z2) * r;
    const tx = (s1 * x2 - s2 * x1) * r;
    const ty = (s1 * y2 - s2 * y1) * r;
    const tz = (s1 * z2 - s2 * z1) * r;

    for (const idx of [i1, i2, i3]) {
      tan1[idx * 3] += sx;
      tan1[idx * 3 + 1] += sy;
      tan1[idx * 3 + 2] += sz;
      tan2[idx * 3] += tx;
      tan2[idx * 3 + 1] += ty;
      tan2[idx * 3 + 2] += tz;
    }
  }

  const tangents = new Float32Array(vCount * 4);
  for (let a = 0; a < vCount; a++) {
    const n = vertices[a].normal;
    let tx = tan1[a * 3];
    let ty = tan1[a * 3 + 1];
    let tz = tan1[a * 3 + 2];

    const ndott = n[0] * tx + n[1] * ty + n[2] * tz;
    tx -= n[0] * ndott;
    ty -= n[1] * ndott;
    tz -= n[2] * ndott;

    let len = Math.hypot(tx, ty, tz);
    if (len < 1e-6) {
      // Fallback tangent perpendicular to normal
      const up = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const fallback = vec3.norm(vec3.cross(up, n));
      tx = fallback[0];
      ty = fallback[1];
      tz = fallback[2];
    } else {
      tx /= len;
      ty /= len;
      tz /= len;
    }

    const cx = n[1] * tz - n[2] * ty;
    const cy = n[2] * tx - n[0] * tz;
    const cz = n[0] * ty - n[1] * tx;
    const bDot = cx * tan2[a * 3] + cy * tan2[a * 3 + 1] + cz * tan2[a * 3 + 2];

    tangents[a * 4] = tx;
    tangents[a * 4 + 1] = ty;
    tangents[a * 4 + 2] = tz;
    tangents[a * 4 + 3] = bDot < 0 ? -1 : 1;
  }
  return tangents;
}

// --- Avatar Rig, Skinning & Animation Clips (Phase 1.3) ---
const AVATAR_JOINTS = [
  { name: "Hips", parent: null, world: [0, 0.96, 0] },
  { name: "Spine", parent: "Hips", world: [0, 1.18, 0] },
  { name: "Chest", parent: "Spine", world: [0, 1.42, 0] },
  { name: "Head", parent: "Chest", world: [0, 1.78, 0] },
  { name: "LeftUpperArm", parent: "Chest", world: [-0.62, 1.56, 0] },
  { name: "LeftLowerArm", parent: "LeftUpperArm", world: [-0.66, 1.22, 0] },
  { name: "RightUpperArm", parent: "Chest", world: [0.62, 1.56, 0] },
  { name: "RightLowerArm", parent: "RightUpperArm", world: [0.66, 1.22, 0] },
  { name: "LeftUpperLeg", parent: "Hips", world: [-0.26, 0.96, 0] },
  { name: "LeftLowerLeg", parent: "LeftUpperLeg", world: [-0.26, 0.64, 0] },
  { name: "RightUpperLeg", parent: "Hips", world: [0.26, 0.96, 0] },
  { name: "RightLowerLeg", parent: "RightUpperLeg", world: [0.26, 0.64, 0] },
];

const JOINT_INDEX = Object.fromEntries(AVATAR_JOINTS.map((j, i) => [j.name, i]));

function eulerXYZToQuat(rx, ry, rz) {
  const c1 = Math.cos(rx * 0.5);
  const s1 = Math.sin(rx * 0.5);
  const c2 = Math.cos(ry * 0.5);
  const s2 = Math.sin(ry * 0.5);
  const c3 = Math.cos(rz * 0.5);
  const s3 = Math.sin(rz * 0.5);
  const x = s1 * c2 * c3 + c1 * s2 * s3;
  const y = c1 * s2 * c3 - s1 * c2 * s3;
  const z = c1 * c2 * s3 + s1 * s2 * c3;
  const w = c1 * c2 * c3 - s1 * s2 * s3;
  const len = Math.hypot(x, y, z, w) || 1;
  return [x / len, y / len, z / len, w / len];
}

function normalizeSkinPair(jA, wA, jB = 0, wB = 0) {
  const sum = wA + wB || 1;
  const a = wA / sum;
  const b = wB / sum;
  if (b <= 1e-4) {
    return { joints: [jA, 0, 0, 0], weights: [1, 0, 0, 0] };
  }
  return { joints: [jA, jB, 0, 0], weights: [a, b, 0, 0] };
}

function avatarVertexSkinning(partName, pos) {
  const y = pos[1];
  switch (partName) {
    case "boot_left":
      return normalizeSkinPair(JOINT_INDEX.LeftLowerLeg, 1);
    case "boot_right":
      return normalizeSkinPair(JOINT_INDEX.RightLowerLeg, 1);
    case "leg_left": {
      const upper = smoothstep(0.58, 0.72, y);
      return normalizeSkinPair(JOINT_INDEX.LeftUpperLeg, upper, JOINT_INDEX.LeftLowerLeg, 1 - upper);
    }
    case "leg_right": {
      const upper = smoothstep(0.58, 0.72, y);
      return normalizeSkinPair(JOINT_INDEX.RightUpperLeg, upper, JOINT_INDEX.RightLowerLeg, 1 - upper);
    }
    case "waist_belt":
    case "belt_buckle":
      return normalizeSkinPair(JOINT_INDEX.Hips, 1);
    case "suit": {
      if (y <= 1.24) {
        const t = smoothstep(1.0, 1.24, y);
        return normalizeSkinPair(JOINT_INDEX.Spine, t, JOINT_INDEX.Hips, 1 - t);
      }
      const t = smoothstep(1.24, 1.5, y);
      return normalizeSkinPair(JOINT_INDEX.Chest, t, JOINT_INDEX.Spine, 1 - t);
    }
    case "chest_plate":
    case "chest_emblem":
    case "backpack":
      return normalizeSkinPair(JOINT_INDEX.Chest, 0.85, JOINT_INDEX.Spine, 0.15);
    case "collar":
      return normalizeSkinPair(JOINT_INDEX.Chest, 0.65, JOINT_INDEX.Head, 0.35);
    case "shoulder_left":
      return normalizeSkinPair(JOINT_INDEX.LeftUpperArm, 0.85, JOINT_INDEX.Chest, 0.15);
    case "shoulder_right":
      return normalizeSkinPair(JOINT_INDEX.RightUpperArm, 0.85, JOINT_INDEX.Chest, 0.15);
    case "arm_left": {
      const upper = smoothstep(1.14, 1.32, y);
      return normalizeSkinPair(JOINT_INDEX.LeftUpperArm, upper, JOINT_INDEX.LeftLowerArm, 1 - upper);
    }
    case "arm_right": {
      const upper = smoothstep(1.14, 1.32, y);
      return normalizeSkinPair(JOINT_INDEX.RightUpperArm, upper, JOINT_INDEX.RightLowerArm, 1 - upper);
    }
    case "hand_left":
      return normalizeSkinPair(JOINT_INDEX.LeftLowerArm, 1);
    case "hand_right":
      return normalizeSkinPair(JOINT_INDEX.RightLowerArm, 1);
    default:
      return normalizeSkinPair(JOINT_INDEX.Head, 1);
  }
}

function createAvatarRigAndAnimations(doc, buffer, scene) {
  const jointNodes = new Map();
  const jointList = [];
  const worldByName = Object.fromEntries(AVATAR_JOINTS.map((j) => [j.name, j.world]));

  for (const j of AVATAR_JOINTS) {
    const parentWorld = j.parent ? worldByName[j.parent] : [0, 0, 0];
    const localPos = [
      j.world[0] - parentWorld[0],
      j.world[1] - parentWorld[1],
      j.world[2] - parentWorld[2],
    ];
    const node = doc.createNode(j.name).setTranslation(localPos).setRotation([0, 0, 0, 1]);
    jointNodes.set(j.name, node);
    jointList.push(node);
    if (j.parent) {
      jointNodes.get(j.parent).addChild(node);
    } else {
      scene.addChild(node);
    }
  }

  const ibmArray = new Float32Array(AVATAR_JOINTS.length * 16);
  AVATAR_JOINTS.forEach((j, idx) => {
    const base = idx * 16;
    ibmArray[base] = 1;
    ibmArray[base + 5] = 1;
    ibmArray[base + 10] = 1;
    ibmArray[base + 15] = 1;
    ibmArray[base + 12] = -j.world[0];
    ibmArray[base + 13] = -j.world[1];
    ibmArray[base + 14] = -j.world[2];
  });

  const skin = doc
    .createSkin("AvatarSkin")
    .setSkeleton(jointNodes.get("Hips"))
    .setInverseBindMatrices(
      doc.createAccessor("avatar_ibm").setType("MAT4").setArray(ibmArray).setBuffer(buffer),
    );
  for (const jNode of jointList) skin.addJoint(jNode);

  const addClip = (name, duration, sampleTimes, poseAt) => {
    const anim = doc.createAnimation(name);
    const times = new Float32Array(sampleTimes);
    const inputAcc = doc
      .createAccessor(`${name}_time`)
      .setType("SCALAR")
      .setArray(times)
      .setBuffer(buffer);

    const hipsPos = new Float32Array(times.length * 3);
    const rotTracks = Object.fromEntries(
      AVATAR_JOINTS.map((j) => [j.name, new Float32Array(times.length * 4)]),
    );

    times.forEach((t, step) => {
      const p = poseAt(t / duration, t);
      const dy = p.hipsOffsetY ?? 0;
      hipsPos[step * 3] = 0;
      hipsPos[step * 3 + 1] = 0.96 + dy;
      hipsPos[step * 3 + 2] = 0;
      for (const j of AVATAR_JOINTS) {
        const [rx, ry, rz] = p[j.name] ?? [0, 0, 0];
        const q = eulerXYZToQuat(rx, ry, rz);
        rotTracks[j.name].set(q, step * 4);
      }
    });

    const hipsTransAcc = doc
      .createAccessor(`${name}_Hips_trans`)
      .setType("VEC3")
      .setArray(hipsPos)
      .setBuffer(buffer);
    const hipsSampler = doc
      .createAnimationSampler()
      .setInterpolation("LINEAR")
      .setInput(inputAcc)
      .setOutput(hipsTransAcc);
    anim.addSampler(hipsSampler);
    anim.addChannel(
      doc
        .createAnimationChannel()
        .setTargetNode(jointNodes.get("Hips"))
        .setTargetPath("translation")
        .setSampler(hipsSampler),
    );

    for (const j of AVATAR_JOINTS) {
      const rotAcc = doc
        .createAccessor(`${name}_${j.name}_rot`)
        .setType("VEC4")
        .setArray(rotTracks[j.name])
        .setBuffer(buffer);
      const sampler = doc
        .createAnimationSampler()
        .setInterpolation("LINEAR")
        .setInput(inputAcc)
        .setOutput(rotAcc);
      anim.addSampler(sampler);
      anim.addChannel(
        doc
          .createAnimationChannel()
          .setTargetNode(jointNodes.get(j.name))
          .setTargetPath("rotation")
          .setSampler(sampler),
      );
    }
  };

  // 1. Idle: gentle breathing + subtle curious head glance
  const idleTimes = [0, 0.6, 1.2, 1.8, 2.4];
  addClip("Idle", 2.4, idleTimes, (u) => {
    const ph = u * TAU;
    const breath = Math.sin(ph);
    const sway = Math.sin(ph * 0.5);
    return {
      hipsOffsetY: breath * 0.012,
      Hips: [0, sway * 0.025, 0],
      Spine: [breath * 0.02, 0, 0],
      Chest: [breath * 0.035, -sway * 0.03, 0],
      Head: [-0.02 + Math.cos(ph) * 0.025, Math.sin(ph) * 0.085, 0],
      LeftUpperArm: [0.04 + breath * 0.02, 0, 0.05 + breath * 0.02],
      LeftLowerArm: [-0.14 - breath * 0.03, 0, 0],
      RightUpperArm: [0.04 + breath * 0.02, 0, -0.05 - breath * 0.02],
      RightLowerArm: [-0.14 - breath * 0.03, 0, 0],
      LeftUpperLeg: [-0.02, 0, 0],
      LeftLowerLeg: [0.04, 0, 0],
      RightUpperLeg: [-0.02, 0, 0],
      RightLowerLeg: [0.04, 0, 0],
    };
  });

  // 2. Walk: natural rhythmic opposite-arm / opposite-leg gait (right-hand rule: -X swings limb forward +Z)
  const walkTimes = Array.from({ length: 9 }, (_, i) => (i * 0.8) / 8);
  addClip("Walk", 0.8, walkTimes, (u) => {
    const ph = u * TAU;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const leftSwing = -0.48 * s;
    const rightSwing = 0.48 * s;
    const leftKnee = Math.max(0.06, 0.56 * Math.max(0, c) + 0.14 * Math.max(0, s));
    const rightKnee = Math.max(0.06, 0.56 * Math.max(0, -c) + 0.14 * Math.max(0, -s));
    return {
      hipsOffsetY: Math.abs(c) * 0.028 - 0.014,
      Hips: [0.04, 0.07 * s, 0.02 * c],
      Spine: [0.05, -0.04 * s, 0],
      Chest: [0.04, -0.09 * s, 0],
      Head: [-0.05, 0.03 * s, 0],
      LeftUpperLeg: [leftSwing, 0, 0],
      LeftLowerLeg: [leftKnee, 0, 0],
      RightUpperLeg: [rightSwing, 0, 0],
      RightLowerLeg: [rightKnee, 0, 0],
      LeftUpperArm: [0.38 * s, 0, 0.06],
      LeftLowerArm: [-0.28 - 0.14 * Math.max(0, -s), 0, 0],
      RightUpperArm: [-0.38 * s, 0, -0.06],
      RightLowerArm: [-0.28 - 0.14 * Math.max(0, s), 0, 0],
    };
  });

  // 3. Run: forward lean, deep stride, pumped bent elbows, athletic bounce
  const runTimes = Array.from({ length: 9 }, (_, i) => (i * 0.52) / 8);
  addClip("Run", 0.52, runTimes, (u) => {
    const ph = u * TAU;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const leftSwing = -0.82 * s - 0.08;
    const rightSwing = 0.82 * s - 0.08;
    const leftKnee = 0.16 + 0.92 * Math.max(0, c + 0.25);
    const rightKnee = 0.16 + 0.92 * Math.max(0, -c + 0.25);
    return {
      hipsOffsetY: Math.abs(c) * 0.055 - 0.025,
      Hips: [0.1, 0.11 * s, 0.03 * c],
      Spine: [0.14, -0.06 * s, 0],
      Chest: [0.14, -0.14 * s, 0],
      Head: [-0.18, 0.05 * s, 0],
      LeftUpperLeg: [leftSwing, 0, 0],
      LeftLowerLeg: [leftKnee, 0, 0],
      RightUpperLeg: [rightSwing, 0, 0],
      RightLowerLeg: [rightKnee, 0, 0],
      LeftUpperArm: [0.76 * s - 0.08, 0, 0.1],
      LeftLowerArm: [-0.95 - 0.2 * Math.max(0, -s), 0, 0],
      RightUpperArm: [-0.76 * s - 0.08, 0, -0.1],
      RightLowerArm: [-0.95 - 0.2 * Math.max(0, s), 0, 0],
    };
  });

  // 4. Jump: anticipation crouch -> upward launch -> tucked flight -> landing prep
  const jumpFrames = [
    {
      t: 0.0,
      hipsOffsetY: -0.04,
      Hips: [0.06, 0, 0],
      Spine: [0.12, 0, 0],
      Chest: [0.1, 0, 0],
      Head: [-0.12, 0, 0],
      LeftUpperLeg: [-0.36, 0, 0],
      LeftLowerLeg: [0.62, 0, 0],
      RightUpperLeg: [-0.36, 0, 0],
      RightLowerLeg: [0.62, 0, 0],
      LeftUpperArm: [0.35, 0, 0.12],
      LeftLowerArm: [-0.35, 0, 0],
      RightUpperArm: [0.35, 0, -0.12],
      RightLowerArm: [-0.35, 0, 0],
    },
    {
      t: 0.14,
      hipsOffsetY: 0.08,
      Hips: [-0.04, 0, 0],
      Spine: [-0.06, 0, 0],
      Chest: [-0.06, 0, 0],
      Head: [0.06, 0, 0],
      LeftUpperLeg: [-0.18, 0, 0],
      LeftLowerLeg: [0.22, 0, 0],
      RightUpperLeg: [0.14, 0, 0],
      RightLowerLeg: [0.28, 0, 0],
      LeftUpperArm: [-0.95, 0, 0.35],
      LeftLowerArm: [-0.55, 0, 0],
      RightUpperArm: [-0.85, 0, -0.35],
      RightLowerArm: [-0.55, 0, 0],
    },
    {
      t: 0.38,
      hipsOffsetY: 0.14,
      Hips: [0.04, 0, 0],
      Spine: [0.08, 0, 0],
      Chest: [0.06, 0, 0],
      Head: [-0.08, 0, 0],
      LeftUpperLeg: [-0.66, 0, 0],
      LeftLowerLeg: [1.02, 0, 0],
      RightUpperLeg: [-0.4, 0, 0],
      RightLowerLeg: [0.76, 0, 0],
      LeftUpperArm: [-1.15, 0, 0.42],
      LeftLowerArm: [-0.65, 0, 0],
      RightUpperArm: [-1.02, 0, -0.42],
      RightLowerArm: [-0.65, 0, 0],
    },
    {
      t: 0.65,
      hipsOffsetY: 0.02,
      Hips: [0.06, 0, 0],
      Spine: [0.08, 0, 0],
      Chest: [0.06, 0, 0],
      Head: [-0.06, 0, 0],
      LeftUpperLeg: [-0.28, 0, 0],
      LeftLowerLeg: [0.46, 0, 0],
      RightUpperLeg: [-0.24, 0, 0],
      RightLowerLeg: [0.42, 0, 0],
      LeftUpperArm: [-0.36, 0, 0.22],
      LeftLowerArm: [-0.38, 0, 0],
      RightUpperArm: [-0.36, 0, -0.22],
      RightLowerArm: [-0.38, 0, 0],
    },
  ];
  addClip(
    "Jump",
    0.65,
    jumpFrames.map((f) => f.t),
    (_u, t) => jumpFrames.find((f) => Math.abs(f.t - t) < 1e-4) ?? jumpFrames[0],
  );

  return skin;
}

// --- glTF Document Builder + Draco Export ---
function createMaterials(doc, textures) {
  const stoneColorTex = doc
    .createTexture("stone-color")
    .setMimeType("image/png")
    .setImage(textures.stoneColorBuf);
  const stoneNormalTex = doc
    .createTexture("stone-normal")
    .setMimeType("image/png")
    .setImage(textures.stoneNormalBuf);
  const stoneMrTex = doc
    .createTexture("stone-metallic-roughness")
    .setMimeType("image/png")
    .setImage(textures.stonePackedMrBuf);
  const bakedLightmapTex = doc
    .createTexture("baked-lightmap")
    .setMimeType("image/png")
    .setImage(textures.bakedLightmapBuf);

  const stone = doc
    .createMaterial("Stone_PBR")
    .setBaseColorFactor([1, 1, 1, 1])
    .setBaseColorTexture(stoneColorTex)
    .setMetallicFactor(1)
    .setRoughnessFactor(1)
    .setMetallicRoughnessTexture(stoneMrTex)
    .setNormalTexture(stoneNormalTex)
    .setNormalScale(0.35)
    .setOcclusionTexture(bakedLightmapTex)
    .setOcclusionStrength(0.62);
  stone.getOcclusionTextureInfo().setTexCoord(1);

  const solidPbr = (name, linearRgb, metallic, roughness) => {
    const mat = doc
      .createMaterial(name)
      .setBaseColorFactor([...linearRgb, 1])
      .setMetallicFactor(metallic)
      .setRoughnessFactor(roughness)
      .setOcclusionTexture(bakedLightmapTex)
      .setOcclusionStrength(0.55);
    mat.getOcclusionTextureInfo().setTexCoord(1);
    return mat;
  };

  return {
    Stone_PBR: stone,
    Sage_PBR: solidPbr("Sage_PBR", [0.23, 0.48, 0.37], 0.14, 0.44),
    Blue_PBR: solidPbr("Blue_PBR", [0.27, 0.44, 0.68], 0.24, 0.36),
    Gold_PBR: solidPbr("Gold_PBR", [0.76, 0.55, 0.18], 0.55, 0.32),
    Screen_PBR: solidPbr("Screen_PBR", [0.035, 0.1, 0.13], 0.32, 0.24),
    Ivory_PBR: solidPbr("Ivory_PBR", [0.9, 0.91, 0.8], 0.0, 0.72),
    Terracotta_PBR: solidPbr("Terracotta_PBR", hexToLinear("#b55e3d"), 0.1, 0.48),
    Accent_Matcap: solidPbr("Accent_Matcap", [0.7, 0.37, 0.2], 0.25, 0.4),
  };
}

async function buildAssetGlb(assetId, spec, textures, io) {
  const doc = new Document();
  const buffer = doc.createBuffer(assetId);
  const scene = doc.createScene(assetId);
  doc.getRoot().setDefaultScene(scene);
  const mats = createMaterials(doc, textures);
  const parentGroups = new Map();

  let totalQuads = 0;
  let totalTriangles = 0;

  const isRiggedAvatar = assetId === "avatar";
  const avatarSkin = isRiggedAvatar ? createAvatarRigAndAnimations(doc, buffer, scene) : null;
  const skinnedBuckets = new Map();

  const buildTriIndices = (quads, baseVertex = 0) => {
    const triIndices = new Uint16Array(quads.length * 6);
    for (let qIdx = 0; qIdx < quads.length; qIdx++) {
      const [a, b, c, d] = quads[qIdx];
      const base = qIdx * 6;
      triIndices[base] = baseVertex + a;
      triIndices[base + 1] = baseVertex + b;
      triIndices[base + 2] = baseVertex + c;
      triIndices[base + 3] = baseVertex + a;
      triIndices[base + 4] = baseVertex + c;
      triIndices[base + 5] = baseVertex + d;
    }
    return triIndices;
  };

  for (const part of spec.parts) {
    totalQuads += part.quads.length;
    totalTriangles += part.quads.length * 2;

    if (isRiggedAvatar && !part.name.startsWith("avatar_plinth")) {
      let bucket = skinnedBuckets.get(part.material);
      if (!bucket) {
        bucket = {
          material: part.material,
          vertices: [],
          joints: [],
          weights: [],
          triIndices: [],
        };
        skinnedBuckets.set(part.material, bucket);
      }
      const baseVertex = bucket.vertices.length;
      for (const v of part.vertices) {
        bucket.vertices.push(v);
        const { joints, weights } = avatarVertexSkinning(part.name, v.pos);
        bucket.joints.push(...joints);
        bucket.weights.push(...weights);
      }
      const partTris = buildTriIndices(part.quads, baseVertex);
      for (let i = 0; i < partTris.length; i++) bucket.triIndices.push(partTris[i]);
      continue;
    }

    const vCount = part.vertices.length;
    const positions = new Float32Array(vCount * 3);
    const normals = new Float32Array(vCount * 3);
    const uv0s = new Float32Array(vCount * 2);
    const uv1s = new Float32Array(vCount * 2);

    for (let i = 0; i < vCount; i++) {
      const v = part.vertices[i];
      positions.set(v.pos, i * 3);
      normals.set(v.normal, i * 3);
      uv0s.set(v.uv0, i * 2);
      uv1s.set(v.uv1, i * 2);
    }

    // Triangulate quads strictly at export time: (a, b, c, d) -> (a, b, c), (a, c, d)
    const triIndices = buildTriIndices(part.quads);

    const prim = doc
      .createPrimitive()
      .setMaterial(mats[part.material])
      .setIndices(
        doc.createAccessor(`${part.name}_idx`).setType("SCALAR").setArray(triIndices).setBuffer(buffer),
      )
      .setAttribute(
        "POSITION",
        doc.createAccessor(`${part.name}_pos`).setType("VEC3").setArray(positions).setBuffer(buffer),
      )
      .setAttribute(
        "NORMAL",
        doc.createAccessor(`${part.name}_norm`).setType("VEC3").setArray(normals).setBuffer(buffer),
      )
      .setAttribute(
        "TEXCOORD_0",
        doc.createAccessor(`${part.name}_uv0`).setType("VEC2").setArray(uv0s).setBuffer(buffer),
      )
      .setAttribute(
        "TEXCOORD_1",
        doc.createAccessor(`${part.name}_uv1`).setType("VEC2").setArray(uv1s).setBuffer(buffer),
      );

    if (part.material === "Stone_PBR") {
      prim.setAttribute(
        "TANGENT",
        doc
          .createAccessor(`${part.name}_tan`)
          .setType("VEC4")
          .setArray(computeVertexTangents(part.vertices, triIndices))
          .setBuffer(buffer),
      );
    }

    const mesh = doc.createMesh(part.name).addPrimitive(prim);
    const node = doc.createNode(part.name).setMesh(mesh);

    if (part.parentNode) {
      let group = parentGroups.get(part.parentNode);
      if (!group) {
        group = doc.createNode(part.parentNode);
        if (part.nodeTranslation) group.setTranslation(part.nodeTranslation);
        scene.addChild(group);
        parentGroups.set(part.parentNode, group);
      }
      group.addChild(node);
    } else {
      scene.addChild(node);
    }
  }

  if (isRiggedAvatar && skinnedBuckets.size > 0) {
    const charMesh = doc.createMesh("AvatarCharacter");
    for (const [matName, bucket] of skinnedBuckets.entries()) {
      const vCount = bucket.vertices.length;
      const positions = new Float32Array(vCount * 3);
      const normals = new Float32Array(vCount * 3);
      const uv0s = new Float32Array(vCount * 2);
      const uv1s = new Float32Array(vCount * 2);
      for (let i = 0; i < vCount; i++) {
        const v = bucket.vertices[i];
        positions.set(v.pos, i * 3);
        normals.set(v.normal, i * 3);
        uv0s.set(v.uv0, i * 2);
        uv1s.set(v.uv1, i * 2);
      }
      const triIndices = new Uint16Array(bucket.triIndices);
      const prim = doc
        .createPrimitive()
        .setMaterial(mats[matName])
        .setIndices(
          doc.createAccessor(`avatar_${matName}_idx`).setType("SCALAR").setArray(triIndices).setBuffer(buffer),
        )
        .setAttribute(
          "POSITION",
          doc.createAccessor(`avatar_${matName}_pos`).setType("VEC3").setArray(positions).setBuffer(buffer),
        )
        .setAttribute(
          "NORMAL",
          doc.createAccessor(`avatar_${matName}_norm`).setType("VEC3").setArray(normals).setBuffer(buffer),
        )
        .setAttribute(
          "TEXCOORD_0",
          doc.createAccessor(`avatar_${matName}_uv0`).setType("VEC2").setArray(uv0s).setBuffer(buffer),
        )
        .setAttribute(
          "TEXCOORD_1",
          doc.createAccessor(`avatar_${matName}_uv1`).setType("VEC2").setArray(uv1s).setBuffer(buffer),
        )
        .setAttribute(
          "JOINTS_0",
          doc
            .createAccessor(`avatar_${matName}_joints`)
            .setType("VEC4")
            .setArray(new Uint8Array(bucket.joints))
            .setBuffer(buffer),
        )
        .setAttribute(
          "WEIGHTS_0",
          doc
            .createAccessor(`avatar_${matName}_weights`)
            .setType("VEC4")
            .setArray(new Float32Array(bucket.weights))
            .setBuffer(buffer),
        );
      if (matName === "Stone_PBR") {
        prim.setAttribute(
          "TANGENT",
          doc
            .createAccessor(`avatar_${matName}_tan`)
            .setType("VEC4")
            .setArray(computeVertexTangents(bucket.vertices, triIndices))
            .setBuffer(buffer),
        );
      }
      charMesh.addPrimitive(prim);
    }
    const charNode = doc.createNode("avatar_character").setMesh(charMesh).setSkin(avatarSkin);
    scene.addChild(charNode);
  }

  await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true }));

  // Measure uncompressed GLB size before applying Draco
  const uncompressedGlb = await io.writeBinary(doc);

  await doc.transform(
    draco({
      method: "edgebreaker",
      encodeSpeed: 5,
      decodeSpeed: 5,
      quantizePosition: 14,
      quantizeNormal: 10,
      quantizeTexcoord: 12,
      quantizeGeneric: 12,
    }),
  );

  const compressedGlb = await io.writeBinary(doc);
  return {
    compressedGlb,
    uncompressedBytes: uncompressedGlb.byteLength,
    quads: totalQuads,
    triangles: totalTriangles,
    skinJoints: avatarSkin ? avatarSkin.listJoints().length : 0,
    animations: doc.getRoot().listAnimations().map((a) => a.getName()),
  };
}

async function main() {
  await mkdir(MODELS_DIR, { recursive: true });
  await mkdir(TEXTURES_DIR, { recursive: true });

  const tex = generateStoneTextures();
  const assetSpecs = buildAssetSpecs();
  packAtlasUV1(assetSpecs);

  const bakedLightmapBuf = bakeLightmapAtlas(assetSpecs, tex.stoneOcclusionBuf);

  const textureOutputs = [
    { id: "stone-color", file: "textures/stone-color.png", width: tex.size, height: tex.size, colorSpace: "sRGB", buf: tex.stoneColorBuf },
    { id: "stone-normal", file: "textures/stone-normal.png", width: tex.size, height: tex.size, colorSpace: "Non-Color", buf: tex.stoneNormalBuf },
    { id: "stone-roughness", file: "textures/stone-roughness.png", width: tex.size, height: tex.size, colorSpace: "Non-Color", buf: tex.stoneRoughnessBuf },
    { id: "stone-metallic", file: "textures/stone-metallic.png", width: tex.size, height: tex.size, colorSpace: "Non-Color", buf: tex.stoneMetallicBuf },
    { id: "stone-occlusion", file: "textures/stone-occlusion.png", width: tex.size, height: tex.size, colorSpace: "Non-Color", buf: tex.stoneOcclusionBuf },
    { id: "stone-displacement", file: "textures/stone-displacement.png", width: tex.size, height: tex.size, colorSpace: "Non-Color", buf: tex.stoneDisplacementBuf },
    { id: "copper-matcap", file: "textures/copper-matcap.png", width: tex.size, height: tex.size, colorSpace: "sRGB", buf: tex.copperMatcapBuf },
    { id: "baked-lightmap", file: "textures/baked-lightmap.png", width: 1024, height: 1024, colorSpace: "sRGB", buf: bakedLightmapBuf },
  ];

  const textureManifest = [];
  for (const item of textureOutputs) {
    const outPath = path.join(ROOT, item.file);
    await writeFile(outPath, item.buf);
    textureManifest.push({
      id: item.id,
      file: item.file,
      width: item.width,
      height: item.height,
      colorSpace: item.colorSpace,
      bytes: item.buf.length,
      sha256: createHash("sha256").update(item.buf).digest("hex"),
    });
  }

  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      "draco3d.encoder": await draco3d.createEncoderModule(),
      "draco3d.decoder": await draco3d.createDecoderModule(),
    });

  const glbTextures = {
    stoneColorBuf: tex.stoneColorBuf,
    stoneNormalBuf: tex.stoneNormalBuf,
    stonePackedMrBuf: tex.stonePackedMrBuf,
    bakedLightmapBuf,
  };

  const assetManifest = [];
  for (const [id, spec] of Object.entries(assetSpecs)) {
    const { compressedGlb, uncompressedBytes, quads, triangles, skinJoints, animations } =
      await buildAssetGlb(id, spec, glbTextures, io);
    const outFile = `models/${id}.glb`;
    await writeFile(path.join(ROOT, outFile), compressedGlb);
    assetManifest.push({
      id,
      file: outFile,
      bytes: compressedGlb.byteLength,
      uncompressedBytes,
      triangles,
      quads,
      uvChannels: 2,
      ...(skinJoints > 0 ? { skinJoints } : {}),
      ...(animations.length > 0 ? { animations } : {}),
      sha256: createHash("sha256").update(compressedGlb).digest("hex"),
      compression: "draco",
      units: "metres",
      up: "+Y",
      front: "+Z",
    });
  }

  const manifest = {
    generator: "scripts/build-assets.mjs (Quad Topology + glTF-Transform + draco3dgltf)",
    blenderWorkflow: "scripts/export-assets.py",
    license: "Original project assets; see LICENSE.txt",
    textures: textureManifest,
    assets: assetManifest,
  };

  await writeFile(
    path.join(ROOT, "manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
    "utf8",
  );

  // Verify local Draco decoder bundle exists
  for (const file of ["draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"]) {
    const st = await stat(path.resolve("public/draco", file));
    assert.ok(st.size > 0, `Missing public/draco/${file}`);
  }

  console.log(
    JSON.stringify(
      {
        textures: textureManifest.map(({ id, width, height, bytes }) => ({
          id,
          size: `${width}x${height}`,
          bytes,
        })),
        assets: assetManifest.map(({ id, bytes, uncompressedBytes, quads, triangles }) => ({
          id,
          bytes,
          uncompressedBytes,
          savedBytes: uncompressedBytes - bytes,
          quads,
          triangles,
        })),
      },
      null,
      2,
    ),
  );
}

await main();
