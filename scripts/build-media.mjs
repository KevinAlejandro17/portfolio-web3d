/**
 * Deterministic Phase 2 local 3D media generator:
 * - public/assets/media/plaza-chime.wav (16-bit PCM mono 22050 Hz seamless 3.0s harmonic chime loop)
 * - public/assets/media/portfolio-demo.webm (512x320 VP8 WebM 3.0s cartographic preview clip via Playwright ffmpeg)
 *
 * Run: npm run media:build
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const MEDIA_DIR = path.resolve("public/assets/media");
const WAV_PATH = path.join(MEDIA_DIR, "plaza-chime.wav");
const WEBM_PATH = path.join(MEDIA_DIR, "portfolio-demo.webm");
const FFMPEG_CANDIDATES = [
  process.env.FFMPEG_PATH,
  "C:\\Users\\Kevin\\AppData\\Local\\ms-playwright\\ffmpeg-1011\\ffmpeg-win64.exe",
].filter(Boolean);

const TAU = Math.PI * 2;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildPlazaChimeWav() {
  const sampleRate = 22050;
  const durationSec = 3.0;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);

  // RIFF / WAVE header (PCM 16-bit mono)
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataBytes, 40);

  // Harmonic botanical chimes aligned to 3.0s seamless loop (frequencies in integer cycles / 3s)
  const padFreqs = [220, 277.333333, 330, 440]; // A3, ~C#4, E4, A4
  const bells = [
    { start: 0.06, freq: 523.25, overtone: 1046.5, amp: 0.16, decay: 2.9 },
    { start: 0.96, freq: 659.25, overtone: 1318.5, amp: 0.14, decay: 3.1 },
    { start: 1.88, freq: 783.99, overtone: 1567.98, amp: 0.12, decay: 3.6 },
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const loopEnv = Math.sin((t / durationSec) * Math.PI);
    const padEnv = 0.25 + 0.75 * Math.pow(loopEnv, 0.45);

    let pad = 0;
    for (let k = 0; k < padFreqs.length; k++) {
      pad += Math.sin(TAU * padFreqs[k] * t + k * 0.4) * (0.042 / (1 + k * 0.3));
    }
    pad *= padEnv;

    let chime = 0;
    for (const bell of bells) {
      const dt = t - bell.start;
      if (dt >= 0) {
        const attack = Math.min(1, dt / 0.012);
        const env = attack * Math.exp(-dt * bell.decay);
        const tailFade = t > durationSec - 0.18 ? (durationSec - t) / 0.18 : 1;
        chime +=
          bell.amp *
          env *
          tailFade *
          (0.75 * Math.sin(TAU * bell.freq * dt) +
            0.25 * Math.sin(TAU * bell.overtone * dt));
      }
    }

    const sample = clamp(pad + chime, -0.88, 0.88);
    buf.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }

  return buf;
}

// --- Minimal Self-Contained Baseline JPEG Encoder (for Playwright ffmpeg image2pipe mjpeg) ---
const STD_Y_LUMINANCE_QT = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
];
const STD_UV_CHROMINANCE_QT = [
  17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99,
  24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
];
const ZIGZAG = [
  0, 1, 5, 6, 14, 15, 27, 28, 2, 4, 7, 13, 16, 26, 29, 42,
  3, 8, 12, 17, 25, 30, 41, 43, 9, 11, 18, 24, 31, 40, 44, 53,
  10, 19, 23, 32, 39, 45, 52, 54, 20, 22, 33, 38, 46, 51, 55, 60,
  21, 34, 37, 47, 50, 56, 59, 61, 35, 36, 48, 49, 57, 58, 62, 63,
];
const STD_DC_LUM_NRCODES = [0, 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const STD_DC_LUM_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const STD_AC_LUM_NRCODES = [0, 0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d];
const STD_AC_LUM_VALUES = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07,
  0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0,
  0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28,
  0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49,
  0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69,
  0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7,
  0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5,
  0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
];
const STD_DC_CHROM_NRCODES = [0, 0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0];
const STD_DC_CHROM_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const STD_AC_CHROM_NRCODES = [0, 0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77];
const STD_AC_CHROM_VALUES = [
  0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07, 0x61, 0x71,
  0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42, 0x91, 0xa1, 0xb1, 0xc1, 0x09, 0x23, 0x33, 0x52, 0xf0,
  0x15, 0x62, 0x72, 0xd1, 0x0a, 0x16, 0x24, 0x34, 0xe1, 0x25, 0xf1, 0x17, 0x18, 0x19, 0x1a, 0x26,
  0x27, 0x28, 0x29, 0x2a, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48,
  0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68,
  0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87,
  0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5,
  0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3,
  0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda,
  0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
];

function computeHuffmanTable(nrcodes, stdValues) {
  let codeValue = 0;
  let pos = 0;
  const ht = new Array(256);
  for (let k = 1; k <= 16; k++) {
    for (let j = 1; j <= nrcodes[k]; j++) {
      ht[stdValues[pos]] = [codeValue, k];
      pos++;
      codeValue++;
    }
    codeValue *= 2;
  }
  return ht;
}

function createJpegEncoder(quality = 88) {
  const sf = quality < 50 ? Math.floor(5000 / quality) : 200 - quality * 2;
  const yQt = new Uint8Array(64);
  const uvQt = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const yv = clamp(Math.floor((STD_Y_LUMINANCE_QT[i] * sf + 50) / 100), 1, 255);
    const uv = clamp(Math.floor((STD_UV_CHROMINANCE_QT[i] * sf + 50) / 100), 1, 255);
    yQt[ZIGZAG[i]] = yv;
    uvQt[ZIGZAG[i]] = uv;
  }

  const aasf = [
    1.0, 1.387039845, 1.306562965, 1.175875602,
    1.0, 0.785694958, 0.5411961, 0.275899379,
  ];
  const fdtblY = new Float32Array(64);
  const fdtblUV = new Float32Array(64);
  for (let row = 0, k = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++, k++) {
      fdtblY[k] = 1 / (yQt[ZIGZAG[k]] * aasf[row] * aasf[col] * 8);
      fdtblUV[k] = 1 / (uvQt[ZIGZAG[k]] * aasf[row] * aasf[col] * 8);
    }
  }

  const yDcHt = computeHuffmanTable(STD_DC_LUM_NRCODES, STD_DC_LUM_VALUES);
  const yAcHt = computeHuffmanTable(STD_AC_LUM_NRCODES, STD_AC_LUM_VALUES);
  const uvDcHt = computeHuffmanTable(STD_DC_CHROM_NRCODES, STD_DC_CHROM_VALUES);
  const uvAcHt = computeHuffmanTable(STD_AC_CHROM_NRCODES, STD_AC_CHROM_VALUES);

  const bitcode = new Array(65535);
  const category = new Int32Array(65535);
  let nrlower = 1;
  let nrupper = 2;
  for (let cat = 1; cat <= 15; cat++) {
    for (let nr = nrlower; nr < nrupper; nr++) {
      category[32767 + nr] = cat;
      bitcode[32767 + nr] = [nr, cat];
    }
    for (let nr = -(nrupper - 1); nr <= -nrlower; nr++) {
      category[32767 + nr] = cat;
      bitcode[32767 + nr] = [nrupper - 1 + nr, cat];
    }
    nrlower <<= 1;
    nrupper <<= 1;
  }

  const fDCTQuant = (data, fdtbl, du) => {
    for (let i = 0; i < 64; i += 8) {
      const tmp0 = data[i] + data[i + 7];
      const tmp7 = data[i] - data[i + 7];
      const tmp1 = data[i + 1] + data[i + 6];
      const tmp6 = data[i + 1] - data[i + 6];
      const tmp2 = data[i + 2] + data[i + 5];
      const tmp5 = data[i + 2] - data[i + 5];
      const tmp3 = data[i + 3] + data[i + 4];
      const tmp4 = data[i + 3] - data[i + 4];
      const tmp10 = tmp0 + tmp3;
      const tmp13 = tmp0 - tmp3;
      const tmp11 = tmp1 + tmp2;
      const tmp12 = tmp1 - tmp2;
      data[i] = tmp10 + tmp11;
      data[i + 4] = tmp10 - tmp11;
      const z1 = (tmp12 + tmp13) * 0.707106781;
      data[i + 2] = tmp13 + z1;
      data[i + 6] = tmp13 - z1;
      const t10 = tmp4 + tmp5;
      const t11 = tmp5 + tmp6;
      const t12 = tmp6 + tmp7;
      const z5 = (t10 - t12) * 0.382683433;
      const z2 = 0.5411961 * t10 + z5;
      const z4 = 1.306562965 * t12 + z5;
      const z3 = t11 * 0.707106781;
      const z11 = tmp7 + z3;
      const z13 = tmp7 - z3;
      data[i + 5] = z13 + z2;
      data[i + 3] = z13 - z2;
      data[i + 1] = z11 + z4;
      data[i + 7] = z11 - z4;
    }
    for (let i = 0; i < 8; i++) {
      const tmp0 = data[i] + data[i + 56];
      const tmp7 = data[i] - data[i + 56];
      const tmp1 = data[i + 8] + data[i + 48];
      const tmp6 = data[i + 8] - data[i + 48];
      const tmp2 = data[i + 16] + data[i + 40];
      const tmp5 = data[i + 16] - data[i + 40];
      const tmp3 = data[i + 24] + data[i + 32];
      const tmp4 = data[i + 24] - data[i + 32];
      const tmp10 = tmp0 + tmp3;
      const tmp13 = tmp0 - tmp3;
      const tmp11 = tmp1 + tmp2;
      const tmp12 = tmp1 - tmp2;
      data[i] = tmp10 + tmp11;
      data[i + 32] = tmp10 - tmp11;
      const z1 = (tmp12 + tmp13) * 0.707106781;
      data[i + 16] = tmp13 + z1;
      data[i + 48] = tmp13 - z1;
      const t10 = tmp4 + tmp5;
      const t11 = tmp5 + tmp6;
      const t12 = tmp6 + tmp7;
      const z5 = (t10 - t12) * 0.382683433;
      const z2 = 0.5411961 * t10 + z5;
      const z4 = 1.306562965 * t12 + z5;
      const z3 = t11 * 0.707106781;
      const z11 = tmp7 + z3;
      const z13 = tmp7 - z3;
      data[i + 40] = z13 + z2;
      data[i + 24] = z13 - z2;
      data[i + 8] = z11 + z4;
      data[i + 56] = z11 - z4;
    }
    for (let i = 0; i < 64; i++) {
      const f = data[i] * fdtbl[i];
      du[ZIGZAG[i]] = f > 0 ? Math.floor(f + 0.5) : Math.ceil(f - 0.5);
    }
  };

  return function encodeRgbJpeg(rgb, width, height) {
    const out = [];
    const writeByte = (b) => out.push(b);
    const writeWord = (w) => {
      out.push((w >> 8) & 0xff, w & 0xff);
    };

    let bytenew = 0;
    let bytepos = 7;
    const writeBits = (bs) => {
      let posval = bs[1] - 1;
      while (posval >= 0) {
        if (bs[0] & (1 << posval)) bytenew |= 1 << bytepos;
        posval--;
        bytepos--;
        if (bytepos < 0) {
          if (bytenew === 0xff) {
            writeByte(0xff);
            writeByte(0x00);
          } else {
            writeByte(bytenew);
          }
          bytepos = 7;
          bytenew = 0;
        }
      }
    };

    // SOI + APP0 (JFIF)
    writeWord(0xffd8);
    writeWord(0xffe0);
    writeWord(16);
    out.push(0x4a, 0x46, 0x49, 0x46, 0x00, 1, 1, 0, 0, 1, 0, 1, 0, 0);

    // DQT
    writeWord(0xffdb);
    writeWord(132);
    writeByte(0);
    for (let i = 0; i < 64; i++) writeByte(yQt[i]);
    writeByte(1);
    for (let i = 0; i < 64; i++) writeByte(uvQt[i]);

    // SOF0
    writeWord(0xffc0);
    writeWord(17);
    writeByte(8);
    writeWord(height);
    writeWord(width);
    writeByte(3);
    writeByte(1);
    writeByte(0x11);
    writeByte(0);
    writeByte(2);
    writeByte(0x11);
    writeByte(1);
    writeByte(3);
    writeByte(0x11);
    writeByte(1);

    // DHT
    const writeHt = (clsAndId, nr, vals) => {
      writeByte(clsAndId);
      for (let i = 1; i <= 16; i++) writeByte(nr[i]);
      for (let i = 0; i < vals.length; i++) writeByte(vals[i]);
    };
    writeWord(0xffc4);
    writeWord(
      2 +
        (17 + STD_DC_LUM_VALUES.length) +
        (17 + STD_AC_LUM_VALUES.length) +
        (17 + STD_DC_CHROM_VALUES.length) +
        (17 + STD_AC_CHROM_VALUES.length),
    );
    writeHt(0x00, STD_DC_LUM_NRCODES, STD_DC_LUM_VALUES);
    writeHt(0x10, STD_AC_LUM_NRCODES, STD_AC_LUM_VALUES);
    writeHt(0x01, STD_DC_CHROM_NRCODES, STD_DC_CHROM_VALUES);
    writeHt(0x11, STD_AC_CHROM_NRCODES, STD_AC_CHROM_VALUES);

    // SOS
    writeWord(0xffda);
    writeWord(12);
    writeByte(3);
    writeByte(1);
    writeByte(0x00);
    writeByte(2);
    writeByte(0x11);
    writeByte(3);
    writeByte(0x11);
    writeByte(0);
    writeByte(63);
    writeByte(0);

    const ydu = new Float32Array(64);
    const udu = new Float32Array(64);
    const vdu = new Float32Array(64);
    const du = new Int32Array(64);
    const processDU = (cdu, fdtbl, dc, dcHt, acHt) => {
      fDCTQuant(cdu, fdtbl, du);
      const diff = du[0] - dc;
      dc = du[0];
      if (diff === 0) writeBits(dcHt[0]);
      else {
        writeBits(dcHt[category[32767 + diff]]);
        writeBits(bitcode[32767 + diff]);
      }
      let end0 = 63;
      while (end0 > 0 && du[end0] === 0) end0--;
      if (end0 === 0) {
        writeBits(acHt[0x00]);
        return dc;
      }
      let i = 1;
      while (i <= end0) {
        const start = i;
        while (du[i] === 0 && i <= end0) i++;
        let nrzeroes = i - start;
        while (nrzeroes >= 16) {
          writeBits(acHt[0xf0]);
          nrzeroes -= 16;
        }
        const pos = 32767 + du[i];
        writeBits(acHt[(nrzeroes << 4) + category[pos]]);
        writeBits(bitcode[pos]);
        i++;
      }
      if (end0 !== 63) writeBits(acHt[0x00]);
      return dc;
    };

    let dcY = 0;
    let dcU = 0;
    let dcV = 0;
    for (let ypos = 0; ypos < height; ypos += 8) {
      for (let xpos = 0; xpos < width; xpos += 8) {
        let p = 0;
        for (let dy = 0; dy < 8; dy++) {
          const sy = Math.min(height - 1, ypos + dy);
          for (let dx = 0; dx < 8; dx++) {
            const sx = Math.min(width - 1, xpos + dx);
            const idx = (sy * width + sx) * 3;
            const r = rgb[idx];
            const g = rgb[idx + 1];
            const b = rgb[idx + 2];
            ydu[p] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
            udu[p] = -0.16874 * r - 0.33126 * g + 0.5 * b;
            vdu[p] = 0.5 * r - 0.41869 * g - 0.08131 * b;
            p++;
          }
        }
        dcY = processDU(ydu, fdtblY, dcY, yDcHt, yAcHt);
        dcU = processDU(udu, fdtblUV, dcU, uvDcHt, uvAcHt);
        dcV = processDU(vdu, fdtblUV, dcV, uvDcHt, uvAcHt);
      }
    }

    if (bytepos >= 0) writeBits([(1 << (bytepos + 1)) - 1, bytepos + 1]);
    writeWord(0xffd9);
    return Buffer.from(out);
  };
}

// Crisp 5x7 pixel font glyphs for cartographic preview banner
const GLYPHS = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31],
  "3": [14, 17, 1, 6, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "A": [14, 17, 17, 31, 17, 17, 17],
  "C": [14, 17, 16, 16, 16, 17, 14],
  "D": [30, 17, 17, 17, 17, 17, 30],
  "E": [31, 16, 16, 30, 16, 16, 31],
  "F": [31, 16, 16, 30, 16, 16, 16],
  "I": [14, 4, 4, 4, 4, 4, 14],
  "L": [16, 16, 16, 16, 16, 16, 31],
  "O": [14, 17, 17, 17, 17, 17, 14],
  "P": [30, 17, 17, 30, 16, 16, 16],
  "R": [30, 17, 17, 30, 20, 18, 17],
  "S": [15, 16, 16, 14, 1, 1, 30],
  "T": [31, 4, 4, 4, 4, 4, 4],
  "Y": [17, 17, 10, 4, 4, 4, 4],
  ".": [0, 0, 0, 0, 0, 12, 12],
};

function hexRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function renderPortfolioDemoFrame(rgb, width, height, phase) {
  const bg = hexRgb("#f3f0e8");
  const card = hexRgb("#fdfcf7");
  const ink = hexRgb("#193b36");
  const line = hexRgb("#c7cfc2");
  const accent = hexRgb("#b55e3d");
  const zones = [
    hexRgb("#6a9e8d"),
    hexRgb("#738fba"),
    hexRgb("#d89477"),
    hexRgb("#d9ba71"),
  ];

  // Fill alabaster background + subtle cartographic grid
  for (let y = 0; y < height; y++) {
    const isMajorY = y % 40 === 0;
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      const isGrid = isMajorY || x % 40 === 0;
      const c = isGrid ? line : bg;
      rgb[idx] = c[0];
      rgb[idx + 1] = c[1];
      rgb[idx + 2] = c[2];
    }
  }

  const fillRect = (x0, y0, w, h, color) => {
    const minX = Math.max(0, Math.floor(x0));
    const maxX = Math.min(width - 1, Math.ceil(x0 + w));
    const minY = Math.max(0, Math.floor(y0));
    const maxY = Math.min(height - 1, Math.ceil(y0 + h));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = (y * width + x) * 3;
        rgb[idx] = color[0];
        rgb[idx + 1] = color[1];
        rgb[idx + 2] = color[2];
      }
    }
  };

  const fillCircle = (cx, cy, r, color) => {
    const minX = Math.max(0, Math.floor(cx - r));
    const maxX = Math.min(width - 1, Math.ceil(cx + r));
    const minY = Math.max(0, Math.floor(cy - r));
    const maxY = Math.min(height - 1, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = minY; y <= maxY; y++) {
      const dy = y - cy;
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) {
          const idx = (y * width + x) * 3;
          rgb[idx] = color[0];
          rgb[idx + 1] = color[1];
          rgb[idx + 2] = color[2];
        }
      }
    }
  };

  const drawRing = (cx, cy, r, thickness, color) => {
    const rOut2 = (r + thickness) * (r + thickness);
    const rIn2 = Math.max(0, r - thickness) * Math.max(0, r - thickness);
    const minX = Math.max(0, Math.floor(cx - r - thickness));
    const maxX = Math.min(width - 1, Math.ceil(cx + r + thickness));
    const minY = Math.max(0, Math.floor(cy - r - thickness));
    const maxY = Math.min(height - 1, Math.ceil(cy + r + thickness));
    for (let y = minY; y <= maxY; y++) {
      const dy = y - cy;
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rIn2 && d2 <= rOut2) {
          const idx = (y * width + x) * 3;
          rgb[idx] = color[0];
          rgb[idx + 1] = color[1];
          rgb[idx + 2] = color[2];
        }
      }
    }
  };

  const drawText = (text, x0, y0, scale, color) => {
    let cursor = x0;
    for (const ch of text) {
      const rows = GLYPHS[ch];
      if (rows) {
        for (let ry = 0; ry < 7; ry++) {
          for (let rx = 0; rx < 5; rx++) {
            if (rows[ry] & (1 << (4 - rx))) {
              fillRect(cursor + rx * scale, y0 + ry * scale, scale, scale, color);
            }
          }
        }
      }
      cursor += 6 * scale;
    }
  };

  // Editorial card inset & top deep forest header bar
  const s = width / 512;
  fillRect(22 * s, 20 * s, width - 44 * s, height - 40 * s, card);
  fillRect(22 * s, 20 * s, width - 44 * s, 48 * s, ink);
  fillRect(22 * s, 68 * s, width - 44 * s, 4 * s, accent);
  drawText("ATLAS 3D . PORTAFOLIO ESPACIAL", Math.round(38 * s), Math.round(34 * s), 2.4 * s, card);

  // Subtle animated scan bar at bottom
  const progressW = (width - 96 * s) * phase;
  fillRect(48 * s, height - 42 * s, width - 96 * s, 6 * s, line);
  fillRect(48 * s, height - 42 * s, progressW, 6 * s, ink);

  // Rotating architectural compass plaza + 4 orbiting zone nodes
  const cx = width * 0.5;
  const cy = height * 0.56;
  drawRing(cx, cy, 86 * s, 1.5 * s, line);
  drawRing(cx, cy, 56 * s, 1.5 * s, ink);
  const pulseR = (12 + Math.sin(phase * TAU * 2) * 2.5) * s;
  fillCircle(cx, cy, pulseR, zones[3]);
  fillCircle(cx, cy, 6 * s, ink);

  for (let i = 0; i < 4; i++) {
    const angle = phase * TAU + (i * Math.PI) / 2;
    const zx = cx + Math.cos(angle) * 86 * s;
    const zy = cy + Math.sin(angle) * 62 * s;
    fillCircle(zx, zy, 15 * s, card);
    drawRing(zx, zy, 15 * s, 2 * s, ink);
    fillCircle(zx, zy, 9 * s, zones[i]);
  }

  // Left static index markers
  drawText("01 SOBRE", Math.round(42 * s), Math.round(92 * s), 2 * s, zones[0]);
  drawText("02 PROYECTOS", Math.round(42 * s), Math.round(118 * s), 2 * s, zones[1]);
  drawText("03 SKILLS", Math.round(42 * s), Math.round(144 * s), 2 * s, zones[2]);
  drawText("04 CONTACTO", Math.round(42 * s), Math.round(170 * s), 2 * s, zones[3]);
}

async function resolveFfmpeg() {
  for (const candidate of FFMPEG_CANDIDATES) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

async function generateWebmWithFfmpeg(ffmpegExe) {
  const width = 384;
  const height = 240;
  const fps = 15;
  const durationSec = 3.0;
  const frameCount = Math.round(fps * durationSec);
  const encodeJpeg = createJpegEncoder(86);
  const rgb = new Uint8Array(width * height * 3);

  await new Promise((resolve, reject) => {
    const proc = spawn(
      ffmpegExe,
      [
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-framerate",
        String(fps),
        "-i",
        "pipe:0",
        "-c:v",
        "libvpx",
        "-b:v",
        "320k",
        "-pix_fmt",
        "yuv420p",
        "-auto-alt-ref",
        "0",
        "-an",
        WEBM_PATH,
      ],
      { stdio: ["pipe", "pipe", "pipe"] },
    );

    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}: ${stderr}`));
    });

    (async () => {
      for (let i = 0; i < frameCount; i++) {
        renderPortfolioDemoFrame(rgb, width, height, i / frameCount);
        const jpg = encodeJpeg(rgb, width, height);
        if (!proc.stdin.write(jpg)) {
          await new Promise((r) => proc.stdin.once("drain", r));
        }
      }
      proc.stdin.end();
    })().catch(reject);
  });
}

async function main() {
  await mkdir(MEDIA_DIR, { recursive: true });

  const wav = buildPlazaChimeWav();
  await writeFile(WAV_PATH, wav);

  const ffmpegExe = await resolveFfmpeg();
  let webmStatus = "preserved";
  if (ffmpegExe) {
    await generateWebmWithFfmpeg(ffmpegExe);
    webmStatus = "generated";
  } else {
    await stat(WEBM_PATH);
  }

  const wavStat = await stat(WAV_PATH);
  const webmBuf = await readFile(WEBM_PATH);
  assert.equal(wav.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(wav.subarray(8, 12).toString("ascii"), "WAVE");
  assert.equal(webmBuf[0], 0x1a);
  assert.equal(webmBuf[1], 0x45);
  assert.equal(webmBuf[2], 0xdf);
  assert.equal(webmBuf[3], 0xa3);

  console.log(
    JSON.stringify(
      {
        audio: { file: "public/assets/media/plaza-chime.wav", bytes: wavStat.size },
        video: {
          file: "public/assets/media/portfolio-demo.webm",
          bytes: webmBuf.length,
          status: webmStatus,
        },
      },
      null,
      2,
    ),
  );
}

main();
