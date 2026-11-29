import fs from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, quantize, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

const rawDir = process.argv[2] || "/tmp/fishpro_raw_3d";
const outDir = path.resolve(import.meta.dirname, "..", "public", "models");
fs.mkdirSync(outDir, { recursive: true });

await MeshoptEncoder.ready;

const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({
    "meshopt.encoder": MeshoptEncoder,
  });

const jobs = [
  ["ship_raw.glb", "ship.glb"],
  ["dock_scale_raw.glb", "dock_scale.glb"],
  ["fish_raw.glb", "fish.glb"],
];

for (const [srcName, dstName] of jobs) {
  const srcPath = path.join(rawDir, srcName);
  const dstPath = path.join(outDir, dstName);
  const doc = await io.read(srcPath);
  await doc.transform(
    dedup(),
    weld({ tolerance: 0.0001 }),
    prune(),
    quantize(),
    meshopt({ encoder: MeshoptEncoder, level: "high" }),
  );
  await io.write(dstPath, doc);
  const rawKb = (fs.statSync(srcPath).size / 1024).toFixed(1);
  const outKb = (fs.statSync(dstPath).size / 1024).toFixed(1);
  console.log(`${dstName}: ${rawKb} KB -> ${outKb} KB (Meshopt compressed)`);
}
