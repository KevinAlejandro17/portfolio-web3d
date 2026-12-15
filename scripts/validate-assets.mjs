import { readFile, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco3d from "draco3dgltf";
import { PNG } from "pngjs";
import { Matrix4, Quaternion, Vector3, Box3 } from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

// Khronos gltf-validator: npm install --prefix work/validation-tools gltf-validator
let validator;
try {
  validator =
    await import("../work/validation-tools/node_modules/gltf-validator/index.js");
} catch {
  throw new Error(
    "Install gltf-validator in work/validation-tools before validation.",
  );
}

const isPowerOfTwo = (n) => n >= 512 && (n & (n - 1)) === 0;
const EXPECTED_AVATAR_JOINTS = [
  "Hips",
  "Spine",
  "Chest",
  "Head",
  "LeftUpperArm",
  "LeftLowerArm",
  "RightUpperArm",
  "RightLowerArm",
  "LeftUpperLeg",
  "LeftLowerLeg",
  "RightUpperLeg",
  "RightLowerLeg",
];
const EXPECTED_AVATAR_ANIMATIONS = ["Idle", "Walk", "Run", "Jump"];

// 1. Validate local Draco decoder artifacts
for (const file of [
  "draco_decoder.js",
  "draco_decoder.wasm",
  "draco_wasm_wrapper.js",
]) {
  const st = await stat(path.resolve("public/draco", file));
  assert.ok(st.size > 0, `Local Draco file empty or missing: public/draco/${file}`);
}

// 1b. Validate local Radiance RGBE (.hdr) IBL maps
const envReports = [];
for (const envName of ["daylight.hdr", "evening.hdr"]) {
  const envPath = path.resolve("public/assets/env", envName);
  const envBuf = await readFile(envPath);
  const headerText = envBuf.subarray(0, 512).toString("ascii");
  assert.ok(headerText.startsWith("#?RADIANCE"), `${envName}: missing #?RADIANCE header`);
  assert.ok(
    headerText.includes("FORMAT=32-bit_rle_rgbe"),
    `${envName}: missing FORMAT=32-bit_rle_rgbe`,
  );
  const arrayBuf = envBuf.buffer.slice(
    envBuf.byteOffset,
    envBuf.byteOffset + envBuf.byteLength,
  );
  const parsed = new HDRLoader().parse(arrayBuf);
  assert.ok(parsed.width >= 128 && parsed.height >= 64, `${envName}: invalid dimensions`);
  for (let i = 0; i < parsed.data.length; i++) {
    assert.ok(Number.isFinite(parsed.data[i]), `${envName}: non-finite HDR pixel`);
  }
  envReports.push({
    file: `env/${envName}`,
    width: parsed.width,
    height: parsed.height,
    bytes: envBuf.length,
  });
}

// 1c. Validate local 3D multimedia assets (WAV audio + WebM video)
const mediaReports = [];
{
  const wavPath = path.resolve("public/assets/media/plaza-chime.wav");
  const wavBuf = await readFile(wavPath);
  assert.ok(wavBuf.length > 44, "plaza-chime.wav: file too small");
  assert.equal(wavBuf.subarray(0, 4).toString("ascii"), "RIFF", "plaza-chime.wav: invalid RIFF header");
  assert.equal(wavBuf.subarray(8, 12).toString("ascii"), "WAVE", "plaza-chime.wav: invalid WAVE header");
  assert.equal(wavBuf.readUInt16LE(20), 1, "plaza-chime.wav: must be PCM");
  const sampleRate = wavBuf.readUInt32LE(24);
  const channels = wavBuf.readUInt16LE(22);
  const bitsPerSample = wavBuf.readUInt16LE(34);
  const dataBytes = wavBuf.readUInt32LE(40);
  const durationSec = dataBytes / (sampleRate * channels * (bitsPerSample / 8));
  assert.ok(durationSec >= 1.5 && durationSec <= 10, `plaza-chime.wav: unexpected duration ${durationSec}s`);
  mediaReports.push({
    file: "media/plaza-chime.wav",
    format: "pcm-wav",
    sampleRate,
    channels,
    durationSec: Number(durationSec.toFixed(2)),
    bytes: wavBuf.length,
  });

  const webmPath = path.resolve("public/assets/media/portfolio-demo.webm");
  const webmBuf = await readFile(webmPath);
  assert.ok(webmBuf.length > 1024 && webmBuf.length < 2 * 1024 * 1024, "portfolio-demo.webm: unexpected byte size");
  assert.equal(webmBuf[0], 0x1a, "portfolio-demo.webm: missing EBML magic");
  assert.equal(webmBuf[1], 0x45);
  assert.equal(webmBuf[2], 0xdf);
  assert.equal(webmBuf[3], 0xa3);
  assert.ok(webmBuf.subarray(0, 128).toString("ascii").includes("webm"), "portfolio-demo.webm: missing webm DocType");
  mediaReports.push({
    file: "media/portfolio-demo.webm",
    format: "webm-vp8",
    bytes: webmBuf.length,
  });
}

const manifest = JSON.parse(
  await readFile("public/assets/manifest.json", "utf8"),
);

// 2. Validate PBR, Matcap and Baked Lightmap textures (>= 512px, power of 2)
const REQUIRED_TEXTURES = [
  "stone-color",
  "stone-normal",
  "stone-roughness",
  "stone-metallic",
  "stone-occlusion",
  "stone-displacement",
  "copper-matcap",
  "baked-lightmap",
];
assert.ok(
  Array.isArray(manifest.textures),
  "manifest.json must list textures",
);
const textureReports = [];
for (const reqId of REQUIRED_TEXTURES) {
  const entry = manifest.textures.find((t) => t.id === reqId);
  assert.ok(entry, `Missing texture manifest entry: ${reqId}`);
  const texBuf = await readFile(path.join("public/assets", entry.file));
  assert.equal(texBuf.length, entry.bytes, `${reqId}: byte mismatch`);
  assert.equal(
    createHash("sha256").update(texBuf).digest("hex"),
    entry.sha256,
    `${reqId}: sha256 mismatch`,
  );
  const decoded = PNG.sync.read(texBuf);
  assert.equal(decoded.width, entry.width, `${reqId}: width mismatch`);
  assert.equal(decoded.height, entry.height, `${reqId}: height mismatch`);
  assert.ok(
    isPowerOfTwo(decoded.width) && isPowerOfTwo(decoded.height),
    `${reqId}: dimensions ${decoded.width}x${decoded.height} must be >= 512 power of 2`,
  );
  textureReports.push({
    id: entry.id,
    width: decoded.width,
    height: decoded.height,
    bytes: texBuf.length,
  });
}

// 3. Validate Draco GLBs (header, KHR_draco_mesh_compression, Double UV, decoded bounds, Khronos validator)
const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
  });

const reports = [];
for (const asset of manifest.assets) {
  assert.equal(asset.compression, "draco", `${asset.id}: compression must be draco`);
  assert.ok(asset.uvChannels >= 2, `${asset.id}: uvChannels must be >= 2`);
  assert.ok(
    typeof asset.uncompressedBytes === "number" &&
      asset.bytes < asset.uncompressedBytes,
    `${asset.id}: Draco bytes (${asset.bytes}) must be smaller than uncompressed (${asset.uncompressedBytes})`,
  );

  const buffer = await readFile("public/assets/" + asset.file);
  assert.equal(buffer.readUInt32LE(0), 0x46546c67);
  assert.equal(buffer.readUInt32LE(4), 2);
  assert.equal(buffer.readUInt32LE(8), buffer.length);
  assert.equal(buffer.length, asset.bytes);
  assert.equal(createHash("sha256").update(buffer).digest("hex"), asset.sha256);

  const json = JSON.parse(
    buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString(),
  );
  assert.ok(
    json.extensionsUsed?.includes("KHR_draco_mesh_compression"),
    `${asset.id}: missing KHR_draco_mesh_compression in extensionsUsed`,
  );
  assert.ok(
    json.extensionsRequired?.includes("KHR_draco_mesh_compression"),
    `${asset.id}: missing KHR_draco_mesh_compression in extensionsRequired`,
  );
  assert.ok(
    json.images.every((image) => image.bufferView !== undefined && !image.uri),
    `${asset.id}: all images must be embedded`,
  );

  const material = json.materials.find((mat) => mat.name === "Stone_PBR");
  assert.ok(material, `${asset.id}: missing Stone_PBR`);
  assert.ok(material.pbrMetallicRoughness.baseColorTexture);
  assert.ok(material.pbrMetallicRoughness.metallicRoughnessTexture);
  assert.ok(material.normalTexture);
  assert.ok(material.occlusionTexture);
  assert.equal(
    material.occlusionTexture.texCoord,
    1,
    `${asset.id}: Stone_PBR occlusionTexture must use texCoord 1 (Bake UV)`,
  );

  for (const mesh of json.meshes) {
    for (const primitive of mesh.primitives) {
      assert.ok(
        primitive.extensions?.KHR_draco_mesh_compression,
        `${asset.id}/${mesh.name}: primitive missing KHR_draco_mesh_compression`,
      );
      assert.ok(
        primitive.attributes.TEXCOORD_0 !== undefined &&
          primitive.attributes.TEXCOORD_1 !== undefined,
        `${asset.id}/${mesh.name}: primitive must have TEXCOORD_0 and TEXCOORD_1`,
      );
      if (asset.id === "avatar" && mesh.name === "AvatarCharacter") {
        assert.ok(
          primitive.attributes.JOINTS_0 !== undefined &&
            primitive.attributes.WEIGHTS_0 !== undefined,
          `avatar/${mesh.name}: skinned primitive must have JOINTS_0 and WEIGHTS_0`,
        );
      }
    }
  }

  if (asset.id === "avatar") {
    assert.ok(
      Array.isArray(json.skins) && json.skins.length === 1,
      "avatar must contain exactly 1 glTF skin",
    );
    const skin = json.skins[0];
    assert.ok(
      skin.inverseBindMatrices !== undefined,
      "avatar skin must include inverseBindMatrices",
    );
    const jointNames = skin.joints.map((idx) => json.nodes[idx]?.name);
    for (const expectedJoint of EXPECTED_AVATAR_JOINTS) {
      assert.ok(
        jointNames.includes(expectedJoint),
        `avatar skin missing required joint: ${expectedJoint}`,
      );
    }
    const animNames = (json.animations || []).map((a) => a.name);
    for (const expectedAnim of EXPECTED_AVATAR_ANIMATIONS) {
      assert.ok(
        animNames.includes(expectedAnim),
        `avatar missing required animation clip: ${expectedAnim}`,
      );
    }
  }

  // Decode Draco geometry via glTF-Transform and check actual vertex bounds, triangles and UV1 range
  const decodedDoc = await io.readBinary(new Uint8Array(buffer));
  let decodedTriangles = 0;
  const decodedBounds = new Box3();

  const walkDecoded = (node, parentMat) => {
    const local = new Matrix4().compose(
      new Vector3().fromArray(node.getTranslation()),
      new Quaternion().fromArray(node.getRotation()),
      new Vector3().fromArray(node.getScale()),
    );
    const world = parentMat.clone().multiply(local);
    const mesh = node.getMesh();
    if (mesh) {
      for (const prim of mesh.listPrimitives()) {
        const idxAcc = prim.getIndices();
        const posAcc = prim.getAttribute("POSITION");
        const normAcc = prim.getAttribute("NORMAL");
        const uv0Acc = prim.getAttribute("TEXCOORD_0");
        const uv1Acc = prim.getAttribute("TEXCOORD_1");
        assert.ok(idxAcc && posAcc && normAcc && uv0Acc && uv1Acc);
        decodedTriangles += idxAcc.getCount() / 3;

        const posArr = posAcc.getArray();
        const pt = new Vector3();
        for (let i = 0; i < posArr.length; i += 3) {
          pt.set(posArr[i], posArr[i + 1], posArr[i + 2]).applyMatrix4(world);
          decodedBounds.expandByPoint(pt);
        }

        const uv1Arr = uv1Acc.getArray();
        for (let i = 0; i < uv1Arr.length; i++) {
          assert.ok(
            uv1Arr[i] >= -1e-3 && uv1Arr[i] <= 1 + 1e-3,
            `${asset.id}/${mesh.getName()}: TEXCOORD_1 outside [0,1]: ${uv1Arr[i]}`,
          );
        }

        if (asset.id === "avatar" && node.getSkin()) {
          const jAcc = prim.getAttribute("JOINTS_0");
          const wAcc = prim.getAttribute("WEIGHTS_0");
          assert.ok(jAcc && wAcc, "avatar skinned primitive missing decoded JOINTS_0/WEIGHTS_0");
          const jArr = jAcc.getArray();
          const wArr = wAcc.getArray();
          const jointCount = node.getSkin().listJoints().length;
          for (let i = 0; i < jArr.length; i += 4) {
            const wSum = wArr[i] + wArr[i + 1] + wArr[i + 2] + wArr[i + 3];
            assert.ok(
              Math.abs(wSum - 1) <= 0.02,
              `avatar decoded skin weights must sum to ~1.0 (got ${wSum})`,
            );
            for (let k = 0; k < 4; k++) {
              assert.ok(
                jArr[i + k] < jointCount,
                `avatar decoded joint index ${jArr[i + k]} out of range (${jointCount})`,
              );
            }
          }
        }
      }
    }
    for (const child of node.listChildren()) walkDecoded(child, world);
  };
  const defaultScene =
    decodedDoc.getRoot().getDefaultScene() || decodedDoc.getRoot().listScenes()[0];
  assert.ok(defaultScene, `${asset.id}: missing glTF scene`);
  for (const rootNode of defaultScene.listChildren()) {
    walkDecoded(rootNode, new Matrix4());
  }
  assert.equal(
    decodedTriangles,
    asset.triangles,
    `${asset.id}: decoded triangle count mismatch`,
  );

  // Also verify glTF accessor min/max bounds against decoded bounds
  const bounds = new Box3();
  const walkJson = (index, parent) => {
    const node = json.nodes[index];
    const local = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3().fromArray(node.translation || [0, 0, 0]),
          new Quaternion().fromArray(node.rotation || [0, 0, 0, 1]),
          new Vector3().fromArray(node.scale || [1, 1, 1]),
        );
    const world = parent.clone().multiply(local);
    if (node.mesh !== undefined)
      for (const primitive of json.meshes[node.mesh].primitives) {
        const accessor = json.accessors[primitive.attributes.POSITION];
        const box = new Box3(
          new Vector3().fromArray(accessor.min),
          new Vector3().fromArray(accessor.max),
        );
        bounds.union(box.applyMatrix4(world));
      }
    for (const child of node.children || []) walkJson(child, world);
  };
  json.scenes[json.scene || 0].nodes.forEach((index) =>
    walkJson(index, new Matrix4()),
  );

  const size = decodedBounds.getSize(new Vector3());
  assert.ok(
    size.x <= 3.6 && size.y <= 3 && size.z <= 3.4,
    `${asset.id}: ${size.toArray()}`,
  );
  assert.ok(decodedBounds.min.y >= -0.002, `${asset.id} below ground: ${decodedBounds.min.y}`);
  assert.ok(bounds.min.y >= -0.001, `${asset.id} accessor min.y below ground`);

  const result = await validator.validateBytes(new Uint8Array(buffer), {
    uri: asset.file,
  });
  assert.equal(result.issues.numErrors, 0, JSON.stringify(result.issues));
  assert.equal(result.issues.numWarnings, 0, JSON.stringify(result.issues));

  if (asset.id === "avatar") {
    const decodedSkins = decodedDoc.getRoot().listSkins();
    const decodedAnims = decodedDoc.getRoot().listAnimations().map((a) => a.getName());
    assert.equal(decodedSkins.length, 1, "decoded avatar must have 1 skin");
    assert.equal(decodedSkins[0].listJoints().length, EXPECTED_AVATAR_JOINTS.length);
    for (const animName of EXPECTED_AVATAR_ANIMATIONS) {
      assert.ok(decodedAnims.includes(animName), `decoded avatar missing animation: ${animName}`);
    }
  }

  reports.push({
    id: asset.id,
    bytes: buffer.length,
    uncompressedBytes: asset.uncompressedBytes,
    triangles: asset.triangles,
    quads: asset.quads,
    uvChannels: asset.uvChannels,
    ...(asset.skinJoints ? { skinJoints: asset.skinJoints } : {}),
    ...(asset.animations ? { animations: asset.animations } : {}),
    compression: asset.compression,
    bounds: {
      min: decodedBounds.min.toArray(),
      max: decodedBounds.max.toArray(),
    },
    validation: result.issues,
  });
}

await writeFile(
  "work/asset-validation.json",
  JSON.stringify({ environments: envReports, media: mediaReports, textures: textureReports, assets: reports }, null, 2),
);

console.log(
  JSON.stringify(
    {
      environments: envReports,
      media: mediaReports,
      textures: textureReports,
      assets: reports.map(
        ({ id, bytes, uncompressedBytes, triangles, quads, skinJoints, animations, bounds, validation }) => ({
          id,
          bytes,
          uncompressedBytes,
          triangles,
          quads,
          ...(skinJoints ? { skinJoints } : {}),
          ...(animations ? { animations } : {}),
          bounds,
          errors: validation.numErrors,
          warnings: validation.numWarnings,
        }),
      ),
    },
    null,
    2,
  ),
);
