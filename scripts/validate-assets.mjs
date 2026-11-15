import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { Matrix4, Quaternion, Vector3, Box3 } from "three";

// Optional Khronos validator: npm install --prefix work/validation-tools gltf-validator
let validator;
try {
  validator =
    await import("../work/validation-tools/node_modules/gltf-validator/index.js");
} catch {
  throw new Error(
    "Install gltf-validator in work/validation-tools before validation.",
  );
}
const manifest = JSON.parse(
  await readFile("public/assets/manifest.json", "utf8"),
);
const reports = [];
for (const asset of manifest.assets) {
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
    json.images.every((image) => image.bufferView !== undefined && !image.uri),
  );
  const material = json.materials.find((mat) => mat.name === "Stone_PBR");
  assert.ok(material.pbrMetallicRoughness.baseColorTexture);
  assert.ok(material.pbrMetallicRoughness.metallicRoughnessTexture);
  assert.ok(material.normalTexture);
  assert.ok(material.occlusionTexture);
  const bounds = new Box3();
  const walk = (index, parent) => {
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
    for (const child of node.children || []) walk(child, world);
  };
  json.scenes[json.scene || 0].nodes.forEach((index) =>
    walk(index, new Matrix4()),
  );
  const size = bounds.getSize(new Vector3());
  assert.ok(
    size.x <= 3.6 && size.y <= 3 && size.z <= 3.4,
    `${asset.id}: ${size.toArray()}`,
  );
  assert.ok(bounds.min.y >= -0.001, `${asset.id} below ground`);
  const result = await validator.validateBytes(new Uint8Array(buffer), {
    uri: asset.file,
  });
  assert.equal(result.issues.numErrors, 0, JSON.stringify(result.issues));
  reports.push({
    id: asset.id,
    bytes: buffer.length,
    triangles: asset.triangles,
    bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() },
    validation: result.issues,
  });
}
await writeFile("work/asset-validation.json", JSON.stringify(reports, null, 2));
console.log(
  JSON.stringify(
    reports.map(({ id, bytes, bounds, validation }) => ({
      id,
      bytes,
      bounds,
      errors: validation.numErrors,
      warnings: validation.numWarnings,
    })),
    null,
    2,
  ),
);
