/**
 * Deterministic Phase 1.4 local IBL HDRI generator:
 * - Produces lightweight 256x128 Radiance RGBE (.hdr, FORMAT=32-bit_rle_rgbe) equirectangular maps
 *   in public/assets/env/daylight.hdr and public/assets/env/evening.hdr.
 * - Verified against Three.js HDRLoader (and three-stdlib RGBELoader used by @react-three/drei).
 *
 * Run: npm run env:build
 */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { RGBELoader } from "three-stdlib";

const ENV_DIR = path.resolve("public/assets/env");
const WIDTH = 256;
const HEIGHT = 128;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function mixRgb(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function addRgb(a, b, scale = 1) {
  return [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale];
}

function normalize(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Maps pixel (x, y) of a top-to-bottom (-Y +X) equirectangular image to a world unit ray,
 * matching Three.js equirectUv() + RGBELoader (flipY = true).
 */
function pixelDirection(x, y, width, height) {
  const u = (x + 0.5) / width;
  const v = 1 - (y + 0.5) / height;
  const phi = (u - 0.5) * Math.PI * 2;
  const theta = (v - 0.5) * Math.PI;
  const cosTheta = Math.cos(theta);
  return [
    cosTheta * Math.cos(phi),
    Math.sin(theta),
    cosTheta * Math.sin(phi),
  ];
}

/** Converts non-negative linear RGB to 4-byte Radiance RGBE matching RGBELoader decoding. */
function floatRgbToRgbe(r, g, b) {
  const maxVal = Math.max(r, g, b);
  if (maxVal < 1e-32) return [0, 0, 0, 0];
  let exp = Math.floor(Math.log2(maxVal)) + 1;
  let scale = Math.pow(2, exp) / 255;
  while (maxVal / scale > 255.49 && exp < 127) {
    exp += 1;
    scale *= 2;
  }
  const eByte = clamp(exp + 128, 1, 255);
  const actualScale = Math.pow(2, eByte - 128) / 255;
  return [
    clamp(Math.round(r / actualScale), 0, 255),
    clamp(Math.round(g / actualScale), 0, 255),
    clamp(Math.round(b / actualScale), 0, 255),
    eByte,
  ];
}

/** Compresses one scanline channel using Radiance 32-bit RLE rules. */
function encodeRleChannel(channel) {
  const out = [];
  let i = 0;
  const len = channel.length;
  while (i < len) {
    let runLen = 1;
    while (i + runLen < len && runLen < 127 && channel[i + runLen] === channel[i]) {
      runLen++;
    }
    if (runLen >= 4) {
      out.push(128 + runLen, channel[i]);
      i += runLen;
      continue;
    }
    let litEnd = i + 1;
    while (litEnd < len && litEnd - i < 128) {
      let nextRun = 1;
      while (
        litEnd + nextRun < len &&
        nextRun < 4 &&
        channel[litEnd + nextRun] === channel[litEnd]
      ) {
        nextRun++;
      }
      if (nextRun >= 4) break;
      litEnd++;
    }
    out.push(litEnd - i);
    for (let k = i; k < litEnd; k++) out.push(channel[k]);
    i = litEnd;
  }
  return out;
}

function buildHdrBuffer(width, height, comment, sampleRadiance) {
  const header = [
    "#?RADIANCE",
    `# ${comment}`,
    "FORMAT=32-bit_rle_rgbe",
    "EXPOSURE=1.0",
    "",
    `-Y ${height} +X ${width}`,
    "",
  ].join("\n");

  const headerBytes = Buffer.from(header, "ascii");
  const bodyChunks = [];
  const rRow = new Uint8Array(width);
  const gRow = new Uint8Array(width);
  const bRow = new Uint8Array(width);
  const eRow = new Uint8Array(width);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dir = pixelDirection(x, y, width, height);
      const [r, g, b] = sampleRadiance(dir);
      const [rb, gb, bb, eb] = floatRgbToRgbe(
        Math.max(0, r),
        Math.max(0, g),
        Math.max(0, b),
      );
      rRow[x] = rb;
      gRow[x] = gb;
      bRow[x] = bb;
      eRow[x] = eb;
    }
    bodyChunks.push(
      Buffer.from([2, 2, (width >> 8) & 0xff, width & 0xff]),
      Buffer.from(encodeRleChannel(rRow)),
      Buffer.from(encodeRleChannel(gRow)),
      Buffer.from(encodeRleChannel(bRow)),
      Buffer.from(encodeRleChannel(eRow)),
    );
  }

  return Buffer.concat([headerBytes, ...bodyChunks]);
}

const DAYLIGHT_SUN = normalize([12, 24, 15]);
const DAYLIGHT_FILL = normalize([-16, 10, -14]);

function sampleDaylight(dir) {
  const dy = dir[1];
  const horizonBand = Math.exp(-Math.abs(dy) * 7.5);
  let color;
  if (dy >= 0) {
    const tSky = Math.pow(dy, 0.58);
    color = mixRgb([0.92, 0.88, 0.78], [0.52, 0.72, 0.74], tSky);
  } else {
    const tGround = Math.pow(-dy, 0.45);
    color = mixRgb([0.56, 0.6, 0.46], [0.22, 0.31, 0.2], tGround);
  }

  // Warm paper/sunlit atmospheric horizon haze
  color = addRgb(color, [0.34, 0.28, 0.17], horizonBand);

  // Soft solar studio bloom + specular sun core for crisp metallic glints
  const sunDot = Math.max(0, dot(dir, DAYLIGHT_SUN));
  color = addRgb(color, [0.95, 0.8, 0.54], Math.pow(sunDot, 10));
  color = addRgb(color, [6.2, 5.4, 4.1], Math.pow(sunDot, 96));

  // Cool atmospheric fill opposite the key light
  const fillDot = Math.max(0, dot(dir, DAYLIGHT_FILL));
  color = addRgb(color, [0.3, 0.44, 0.56], Math.pow(fillDot, 12));

  // Subtle architectural bounce upward from the stone plaza
  const plazaBounce = smoothstep(-0.7, -0.15, dy) * (1 - smoothstep(-0.15, 0.05, dy));
  color = addRgb(color, [0.28, 0.26, 0.21], plazaBounce);
  return color;
}

const EVENING_SUN = normalize([-14, 19, 10]);
const EVENING_HORIZON_GLOW = normalize([-14, 2.6, 10]);
const EVENING_MOON = normalize([14, 18, -12]);

function sampleEvening(dir) {
  const dy = dir[1];
  const horizonBand = Math.exp(-Math.abs(dy) * 6.5);
  let color;
  if (dy >= 0) {
    const tSky = Math.pow(dy, 0.48);
    color = mixRgb([0.24, 0.25, 0.32], [0.025, 0.065, 0.115], tSky);
  } else {
    const tGround = Math.pow(-dy, 0.42);
    color = mixRgb([0.16, 0.14, 0.13], [0.035, 0.065, 0.055], tGround);
  }

  // Warm golden-terracotta dusk horizon under deep pine-indigo sky
  const duskDot = Math.max(0, dot(dir, EVENING_HORIZON_GLOW));
  color = addRgb(color, [0.46, 0.22, 0.14], horizonBand);
  color = addRgb(color, [0.92, 0.42, 0.22], Math.pow(duskDot, 5) * (0.4 + 0.6 * horizonBand));
  color = addRgb(color, [2.8, 1.5, 0.72], Math.pow(duskDot, 26));

  // Warm key highlight + cool slate-blue moonlight fill for dramatic metallic contrast
  const sunDot = Math.max(0, dot(dir, EVENING_SUN));
  color = addRgb(color, [4.6, 2.6, 1.3], Math.pow(sunDot, 48));

  const moonDot = Math.max(0, dot(dir, EVENING_MOON));
  color = addRgb(color, [0.34, 0.52, 0.78], Math.pow(moonDot, 16));

  // Subtle warm lantern rim reflection from below-horizon
  const lanternBounce = smoothstep(-0.6, -0.1, dy) * (1 - smoothstep(-0.1, 0.08, dy));
  color = addRgb(color, [0.24, 0.16, 0.09], lanternBounce);
  return color;
}

function verifyHdr(fileName, buffer) {
  const arrayBuf = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  );
  const threeParsed = new HDRLoader().parse(arrayBuf);
  const stdlibParsed = new RGBELoader().parse(arrayBuf);

  for (const parsed of [threeParsed, stdlibParsed]) {
    assert.equal(parsed.width, WIDTH, `${fileName}: unexpected HDR width`);
    assert.equal(parsed.height, HEIGHT, `${fileName}: unexpected HDR height`);
    assert.equal(
      parsed.data.length,
      WIDTH * HEIGHT * 4,
      `${fileName}: unexpected HDR RGBA data length`,
    );
    for (let i = 0; i < parsed.data.length; i++) {
      assert.ok(Number.isFinite(parsed.data[i]), `${fileName}: non-finite pixel data`);
    }
  }
}

await mkdir(ENV_DIR, { recursive: true });

const specs = [
  {
    name: "daylight.hdr",
    comment: "Warm botanical daylight IBL dome for Kevin Abadia Portfolio 3D",
    sampler: sampleDaylight,
  },
  {
    name: "evening.hdr",
    comment: "Deep pine-indigo twilight with golden/terracotta horizon IBL for Kevin Abadia Portfolio 3D",
    sampler: sampleEvening,
  },
];

const report = [];
for (const spec of specs) {
  const buf = buildHdrBuffer(WIDTH, HEIGHT, spec.comment, spec.sampler);
  verifyHdr(spec.name, buf);
  const target = path.join(ENV_DIR, spec.name);
  await writeFile(target, buf);
  report.push({
    file: `public/assets/env/${spec.name}`,
    width: WIDTH,
    height: HEIGHT,
    bytes: buf.length,
  });
}

console.log(JSON.stringify({ environments: report }, null, 2));
