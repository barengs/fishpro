import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { STANDARD_CREW_SCALE } from "./isometricFigures";
import {
  buildCrewFigure,
  createGroundLabelTexture,
  createRoundedRectShape,
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import {
  createBasaltRockMaps,
  createCoastalConcreteMaps,
  createCorrugatedCladdingMaps,
  createLighthouseMasonryMaps,
  createTimberPlankMaps,
} from "./portPbrTextures";
import { buildNusantaraTraditionalBoat } from "./nusantaraBoatBuilder";
import { createWaterReflectionTexture } from "./oceanWaterEffects";

export interface LighthouseDioramaHandle {
  group: THREE.Group;
  setNightAmount: (nightAmt: number) => void;
  setLightingDirections: (sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
  update: (elapsed: number) => void;
}

export const LIGHTHOUSE_HUB_ORIGIN = new THREE.Vector3(-8, 0, -54);

export function buildLighthouseDiorama(reg: ThemeReactiveMaterials): LighthouseDioramaHandle {
  const root = new THREE.Group();
  root.position.copy(LIGHTHOUSE_HUB_ORIGIN);

  const rockTex = createBasaltRockMaps(reg, 2, 2);
  const concreteTex = createCoastalConcreteMaps(reg, 3, 3);
  const timberTex = createTimberPlankMaps(reg, 2, 2);
  const masonryWhiteTex = createLighthouseMasonryMaps(reg, "#dad6cb", 5, 6);
  const masonryRedTex = createLighthouseMasonryMaps(reg, "#992a22", 5, 1);
  const houseRoofTex = createCorrugatedCladdingMaps(reg, "#354656", 24, 2, 1);
  const houseWallTex = createLighthouseMasonryMaps(reg, "#d3cfc4", 3, 2);

  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.055,
    roughness: 0.94,
    metalness: 0.04,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.026,
    roughness: 0.9,
    metalness: 0.03,
  });

  const towerWhiteMat = new THREE.MeshStandardMaterial({
    map: masonryWhiteTex.map,
    bumpMap: masonryWhiteTex.bumpMap,
    bumpScale: 0.026,
    roughness: 0.86,
    metalness: 0.02,
  });

  const towerRedMat = new THREE.MeshStandardMaterial({
    map: masonryRedTex.map,
    bumpMap: masonryRedTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.8,
    metalness: 0.04,
  });

  const cottageWallMat = new THREE.MeshStandardMaterial({
    map: houseWallTex.map,
    bumpMap: houseWallTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.02,
  });

  const roofMetalMat = new THREE.MeshStandardMaterial({
    map: houseRoofTex.map,
    bumpMap: houseRoofTex.bumpMap,
    bumpScale: 0.026,
    roughness: 0.56,
    metalness: 0.44,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: "#152536",
    roughness: 0.08,
    metalness: 0.36,
    emissive: "#000000",
  });
  reg.windowMats.push(windowMat);

  const skylightMat = new THREE.MeshStandardMaterial({
    color: "#183956",
    roughness: 0.16,
    metalness: 0.28,
  });
  reg.skylightMats.push(skylightMat);

  const castIronMat = new THREE.MeshStandardMaterial({
    color: "#1e262f",
    roughness: 0.54,
    metalness: 0.58,
  });
  const galvMat = new THREE.MeshStandardMaterial({
    color: "#808b94",
    roughness: 0.44,
    metalness: 0.56,
  });
  const shrubMat = new THREE.MeshStandardMaterial({ color: "#3d5e24", roughness: 0.88 });
  const timberMat = new THREE.MeshStandardMaterial({
    map: timberTex.map,
    bumpMap: timberTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.88,
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#fde047",
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  reg.lampBulbMats.push(beaconMat);

  // 1. Rugged Basalt Coastal Headland & Concrete Seawall Terrace (Terrace top = y: 1.25)
  const TERRACE_TOP_Y = 1.25;

  const reefGeo = new THREE.CylinderGeometry(5.3, 6.4, 1.05, 18);
  const reef = new THREE.Mesh(reefGeo, rockMat);
  reef.position.set(0, 0.14, 0);
  reef.scale.set(1.08, 1, 0.94);
  reef.castShadow = true;
  reef.receiveShadow = true;
  root.add(reef);

  const terraceGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(8.2, 6.8, 2.2), {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 3,
  });
  terraceGeo.rotateX(-Math.PI / 2);
  const terrace = new THREE.Mesh(terraceGeo, concreteMat);
  terrace.position.set(0, 0.51, 0);
  terrace.castShadow = true;
  terrace.receiveShadow = true;
  root.add(terrace);

  // Rugged coastal basalt boulders along rocky shoreline
  const boulderGeo = new THREE.DodecahedronGeometry(1.1, 1);
  [
    [-1.7, 0.26, 4.1, 0.95, 0.4],
    [-3.7, 0.3, -3.3, 0.92, 1.1],
    [4.6, 0.34, 1.5, 1.05, 2.2],
    [4.0, 0.28, -3.1, 0.88, 0.7],
    [1.4, 0.22, -4.1, 0.78, 1.9],
  ].forEach(([x, y, z, s, rotY]) => {
    const b = new THREE.Mesh(boulderGeo, rockMat);
    b.position.set(x, y, z);
    b.rotation.set(0.15, rotY, 0.08);
    b.scale.set(s * 1.15, s * 0.58, s * 0.92);
    b.castShadow = true;
    b.receiveShadow = true;
    root.add(b);
  });

  // 2. Realistic Masonry Keeper Watch Station & Telemetry House (no pastel mint/orange)
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(2.05, TERRACE_TOP_Y, 0.65);
  root.add(cottageGroup);

  const cottageGeo = new THREE.BoxGeometry(2.95, 1.85, 2.3);
  const cottage = new THREE.Mesh(cottageGeo, cottageWallMat);
  cottage.position.y = 0.925;
  cottage.castShadow = true;
  cottage.receiveShadow = true;
  cottageGroup.add(cottage);

  // Pitched corrugated slate-metal gable roof over watch house
  const cGableShape = new THREE.Shape();
  cGableShape.moveTo(-1.32, 0);
  cGableShape.lineTo(0, 0.74);
  cGableShape.lineTo(1.32, 0);
  cGableShape.closePath();
  const cRoofGeo = new THREE.ExtrudeGeometry(cGableShape, {
    depth: 3.25,
    bevelEnabled: false,
  });
  cRoofGeo.rotateY(Math.PI / 2);
  cRoofGeo.translate(-1.625, 1.85, 0);
  const cottageRoof = new THREE.Mesh(cRoofGeo, roofMetalMat);
  cottageRoof.castShadow = true;
  cottageRoof.receiveShadow = true;
  cottageGroup.add(cottageRoof);

  // Framed coastal windows + heavy timber storm door
  const cottageWinGeo = new THREE.BoxGeometry(0.68, 0.44, 2.36);
  [-0.72, 0.72].forEach((wx) => {
    const win = new THREE.Mesh(cottageWinGeo, windowMat);
    win.position.set(wx, 1.05, 0);
    cottageGroup.add(win);
  });

  const doorGeo = new THREE.BoxGeometry(0.66, 1.42, 0.1);
  const door = new THREE.Mesh(doorGeo, timberMat);
  door.position.set(0, 0.72, 1.15);
  cottageGroup.add(door);

  const porchAwningGeo = new THREE.BoxGeometry(1.4, 0.09, 0.62);
  const porchAwning = new THREE.Mesh(porchAwningGeo, roofMetalMat);
  porchAwning.position.set(0, 1.56, 1.44);
  porchAwning.rotation.x = 0.22;
  porchAwning.castShadow = true;
  cottageGroup.add(porchAwning);

  // Tilted rooftop solar panel + galvanized steel rainwater tank
  const solarGeo = new THREE.BoxGeometry(1.15, 0.08, 0.85);
  const panel = new THREE.Mesh(solarGeo, skylightMat);
  panel.position.set(-0.55, 2.28, 0.48);
  panel.rotation.x = 0.5;
  cottageGroup.add(panel);

  const tankGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.92, 12);
  const tank = new THREE.Mesh(tankGeo, galvMat);
  tank.position.set(1.85, 0.46, -0.55);
  tank.castShadow = true;
  tank.receiveShadow = true;
  cottageGroup.add(tank);

  // Slender steel coastal AIS/VHF telemetry mast flanking house
  const vhfMastGeo = new THREE.CylinderGeometry(0.04, 0.08, 3.65, 8);
  const vhfMast = new THREE.Mesh(vhfMastGeo, galvMat);
  vhfMast.position.set(1.62, 1.82, -0.95);
  vhfMast.castShadow = true;
  cottageGroup.add(vhfMast);

  const crossBarGeo = new THREE.BoxGeometry(0.75, 0.05, 0.05);
  const crossBar = new THREE.Mesh(crossBarGeo, galvMat);
  crossBar.position.set(1.62, 3.25, -0.95);
  cottageGroup.add(crossBar);

  // 3. Monumental Coastal Masonry Lighthouse Tower (~9.3m above terrace -> ~10.6m apex)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-0.95, TERRACE_TOP_Y, -0.6);
  root.add(towerGroup);

  const plinthGeo = new THREE.CylinderGeometry(1.85, 2.05, 0.72, 24);
  const plinth = new THREE.Mesh(plinthGeo, concreteMat);
  plinth.position.y = 0.36;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  towerGroup.add(plinth);

  const shaftGeo = new THREE.CylinderGeometry(1.04, 1.62, 6.25, 28);
  const shaft = new THREE.Mesh(shaftGeo, towerWhiteMat);
  shaft.position.y = 3.82;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  towerGroup.add(shaft);

  // Two maritime crimson masonry bands matching taper slope
  const band1Geo = new THREE.CylinderGeometry(1.4, 1.5, 0.85, 28);
  const band1 = new THREE.Mesh(band1Geo, towerRedMat);
  band1.position.y = 2.65;
  band1.castShadow = true;
  towerGroup.add(band1);

  const band2Geo = new THREE.CylinderGeometry(1.16, 1.26, 0.85, 28);
  const band2 = new THREE.Mesh(band2Geo, towerRedMat);
  band2.position.y = 5.18;
  band2.castShadow = true;
  towerGroup.add(band2);

  // Recessed stone entrance vestibule with slate roof
  const entryGeo = new THREE.BoxGeometry(1.12, 1.48, 0.92);
  const entry = new THREE.Mesh(entryGeo, cottageWallMat);
  entry.position.set(0, 1.12, 1.58);
  entry.castShadow = true;
  towerGroup.add(entry);

  const entryDoorGeo = new THREE.BoxGeometry(0.58, 1.12, 0.08);
  const entryDoor = new THREE.Mesh(entryDoorGeo, castIronMat);
  entryDoor.position.set(0, 0.98, 2.04);
  towerGroup.add(entryDoor);

  const entryRoofGeo = new THREE.BoxGeometry(1.32, 0.14, 1.12);
  const entryRoof = new THREE.Mesh(entryRoofGeo, roofMetalMat);
  entryRoof.position.set(0, 1.9, 1.58);
  entryRoof.castShadow = true;
  towerGroup.add(entryRoof);

  // Narrow embrasure staircase slit windows up shaft
  const slitGeo = new THREE.BoxGeometry(0.24, 0.58, 0.22);
  [3.85, 6.0].forEach((wy) => {
    const s = new THREE.Mesh(slitGeo, windowMat);
    s.position.set(0, wy, 1.24);
    towerGroup.add(s);
  });

  // Cantilevered Cast-Iron Watch Gallery & Radial Support Corbels (y = 7.05 above terrace)
  const galleryGeo = new THREE.CylinderGeometry(1.42, 1.14, 0.26, 24);
  const gallery = new THREE.Mesh(galleryGeo, castIronMat);
  gallery.position.y = 7.04;
  gallery.castShadow = true;
  towerGroup.add(gallery);

  const railTopGeo = new THREE.TorusGeometry(1.36, 0.036, 8, 24);
  railTopGeo.rotateX(Math.PI / 2);
  const railTop = new THREE.Mesh(railTopGeo, castIronMat);
  railTop.position.y = 7.56;
  const railMid = new THREE.Mesh(railTopGeo, castIronMat);
  railMid.position.y = 7.34;
  towerGroup.add(railTop, railMid);

  const stanchionGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.44, 6);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const st = new THREE.Mesh(stanchionGeo, castIronMat);
    st.position.set(Math.cos(a) * 1.36, 7.36, Math.sin(a) * 1.36);
    towerGroup.add(st);
  }

  // Lantern Room Glass + Iron Mullions + Glowing Fresnel Core
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: "#cbe5f5",
    emissive: "#fde68a",
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.14,
    transparent: true,
    opacity: 0.78,
  });
  const lanternGeo = new THREE.CylinderGeometry(0.9, 0.9, 1.1, 20);
  const lantern = new THREE.Mesh(lanternGeo, lanternGlassMat);
  lantern.position.y = 7.72;
  towerGroup.add(lantern);

  const mullionGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.14, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bar = new THREE.Mesh(mullionGeo, castIronMat);
    bar.position.set(Math.cos(a) * 0.91, 7.72, Math.sin(a) * 0.91);
    towerGroup.add(bar);
  }

  const coreGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.62, 16);
  const core = new THREE.Mesh(coreGeo, beaconMat);
  core.position.y = 7.72;
  towerGroup.add(core);

  // Dark Copper/Crimson Ribbed Dome Cap & Lightning Finial
  const domeGeo = new THREE.SphereGeometry(0.98, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const dome = new THREE.Mesh(domeGeo, towerRedMat);
  dome.position.y = 8.22;
  dome.castShadow = true;
  towerGroup.add(dome);

  const rodGeo = new THREE.CylinderGeometry(0.025, 0.045, 0.75, 8);
  const rod = new THREE.Mesh(rodGeo, castIronMat);
  rod.position.y = 9.25;
  towerGroup.add(rod);

  // 4. Soft Volumetric Fresnel Lighthouse Beacon Beams + Glowing Lens Bloom
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 7.72;
  towerGroup.add(beamPivot);

  const beamMat = new THREE.ShaderMaterial({
    uniforms: {
      uStrength: { value: 0 },
      uColor: { value: new THREE.Color("#ffea9f") },
    },
    vertexShader: `
      varying vec3 vBeamWorldPos;
      varying vec3 vBeamNormal;
      varying vec2 vBeamUv;
      void main() {
        vBeamUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vBeamWorldPos = worldPos.xyz;
        vBeamNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uStrength;
      uniform vec3 uColor;
      varying vec3 vBeamWorldPos;
      varying vec3 vBeamNormal;
      varying vec2 vBeamUv;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vBeamWorldPos);
        float ndv = clamp(dot(normalize(vBeamNormal), viewDir), 0.0, 1.0);
        float edgeFade = pow(ndv, 2.6);
        float axialFade = smoothstep(0.0, 0.07, vBeamUv.y) * pow(clamp(1.0 - vBeamUv.y, 0.0, 1.0), 1.9);
        float alpha = uStrength * edgeFade * axialFade * 0.44;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor * (0.9 + 0.35 * (1.0 - vBeamUv.y)), alpha);
      }
    `,
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const beamConeGeo = new THREE.CylinderGeometry(2.85, 0.44, 24.0, 32, 1, true);
  beamConeGeo.translate(0, 12.0, 0);
  beamConeGeo.rotateZ(-Math.PI / 2);

  const beamRight = new THREE.Mesh(beamConeGeo, beamMat);
  beamRight.rotation.z = -0.055;
  beamPivot.add(beamRight);

  const beamLeft = new THREE.Mesh(beamConeGeo, beamMat);
  beamLeft.rotation.order = "ZYX";
  beamLeft.rotation.y = Math.PI;
  beamLeft.rotation.z = -0.055;
  beamPivot.add(beamLeft);

  const haloTex = createWaterReflectionTexture(reg);
  const lanternHaloMat = new THREE.SpriteMaterial({
    map: haloTex,
    color: "#ffd97d",
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.y = 7.72;
  lanternHalo.scale.set(4.6, 4.6, 1);
  towerGroup.add(lanternHalo);

  // 5. Weathered Timber Supply Pier & Realistic Coastal Patrol Launch Boat
  const miniPierGeo = new THREE.BoxGeometry(3.25, 0.24, 1.55);
  const miniPier = new THREE.Mesh(miniPierGeo, timberMat);
  miniPier.position.set(-5.25, 0.94, 0.85);
  miniPier.castShadow = true;
  miniPier.receiveShadow = true;
  root.add(miniPier);

  const pierPilingGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.35, 10);
  [
    [-5.55, 0.28],
    [-5.55, 1.42],
    [-6.6, 0.28],
    [-6.6, 1.42],
  ].forEach(([px, pz]) => {
    const piling = new THREE.Mesh(pierPilingGeo, castIronMat);
    piling.position.set(px, 0.34, pz);
    piling.castShadow = true;
    root.add(piling);
  });

  const pierBollardGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.26, 10);
  const bollardPosA = new THREE.Vector3(-6.55, 1.22, 0.32);
  const bollardPosB = new THREE.Vector3(-6.55, 1.22, 1.38);
  [bollardPosA, bollardPosB].forEach((pos) => {
    const bollard = new THREE.Mesh(pierBollardGeo, castIronMat);
    bollard.position.set(pos.x, 1.18, pos.z);
    bollard.castShadow = true;
    root.add(bollard);
  });

  const pierFenderGeo = new RoundedBoxGeometry(0.16, 0.24, 0.44, 2, 0.04);
  [0.48, 1.22].forEach((fz) => {
    const fender = new THREE.Mesh(pierFenderGeo, castIronMat);
    fender.position.set(-6.9, 0.84, fz);
    fender.castShadow = true;
    root.add(fender);
  });

  const boatPos = new THREE.Vector3(-9.1, 0, 0.85);
  const keeperBoat = buildNusantaraTraditionalBoat(reg, {
    position: [boatPos.x, 0, boatPos.z],
    headingRad: Math.PI * 0.5,
    scale: 0.82,
  });
  root.add(keeperBoat.group);

  const ropeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 6);
  const ropeA = new THREE.Mesh(ropeGeo, castIronMat);
  const ropeB = new THREE.Mesh(ropeGeo, castIronMat);
  root.add(ropeA, ropeB);

  const cleatLocalA = new THREE.Vector3(1.25, 0.96, -1.55);
  const cleatLocalB = new THREE.Vector3(1.25, 0.96, 1.55);
  const upAxis = new THREE.Vector3(0, 1, 0);
  const tmpCleatWorld = new THREE.Vector3();
  const tmpRopeDir = new THREE.Vector3();
  const syncMooringRope = (ropeMesh: THREE.Mesh, from: THREE.Vector3, cleatLocal: THREE.Vector3) => {
    const boatInner = keeperBoat.group.children[0];
    const rz = boatInner ? boatInner.rotation.z : 0;
    const by = boatInner ? boatInner.position.y : 0;
    const cosZ = Math.cos(rz);
    const sinZ = Math.sin(rz);
    tmpCleatWorld.set(
      boatPos.x + cleatLocal.x * cosZ - cleatLocal.y * sinZ,
      by + cleatLocal.x * sinZ + cleatLocal.y * cosZ,
      boatPos.z + cleatLocal.z,
    );
    tmpRopeDir.subVectors(tmpCleatWorld, from);
    const dist = tmpRopeDir.length();
    if (dist < 1e-4) return;
    ropeMesh.position.addVectors(from, tmpCleatWorld).multiplyScalar(0.5);
    ropeMesh.scale.set(1, dist, 1);
    ropeMesh.quaternion.setFromUnitVectors(upAxis, tmpRopeDir.divideScalar(dist));
  };
  syncMooringRope(ropeA, bollardPosA, cleatLocalA);
  syncMooringRope(ropeB, bollardPosB, cleatLocalB);

  // Lighthouse Keeper + Coastal Hardy Shrubs on Terrace
  const keeper = buildCrewFigure(reg, "#1c3554", "#e5e7eb");
  keeper.scale.setScalar(STANDARD_CREW_SCALE);
  keeper.position.set(0.25, TERRACE_TOP_Y, 2.25);
  root.add(keeper);

  const shrubGeo = new THREE.DodecahedronGeometry(0.38, 1);
  [
    [3.45, TERRACE_TOP_Y + 0.14, -1.75, 1.0],
    [3.82, TERRACE_TOP_Y + 0.12, -1.25, 0.78],
    [-2.75, TERRACE_TOP_Y + 0.14, -2.15, 0.96],
  ].forEach(([x, y, z, s]) => {
    const sh = new THREE.Mesh(shrubGeo, shrubMat);
    sh.position.set(x, y, z);
    sh.scale.set(s, s * 0.74, s);
    sh.castShadow = true;
    root.add(sh);
  });

  // Subtle Water Callout beside Coastal Reef
  const quoteDayTex = createGroundLabelTexture("Terawasi penuh.", "Siang dan malam.", "rgba(248, 250, 252, 0.86)");
  const quoteNightTex = createGroundLabelTexture("Terawasi penuh.", "Siang dan malam.", "rgba(186, 230, 253, 0.80)");
  const quoteMat = new THREE.MeshBasicMaterial({ map: quoteDayTex, transparent: true, depthWrite: false });
  const quoteGeo = new THREE.PlaneGeometry(4.0, 1.14);
  const quoteMesh = new THREE.Mesh(quoteGeo, quoteMat);
  quoteMesh.position.set(-1.6, 0.54, 5.55);
  quoteMesh.rotation.x = -Math.PI / 2;
  quoteMesh.rotation.z = 0.1;
  root.add(quoteMesh);
  reg.labelPlanes.push({ mesh: quoteMesh, dayTex: quoteDayTex, nightTex: quoteNightTex });

  reg.disposables.geometries.push(
    reefGeo,
    terraceGeo,
    boulderGeo,
    cottageGeo,
    cRoofGeo,
    cottageWinGeo,
    doorGeo,
    porchAwningGeo,
    solarGeo,
    tankGeo,
    vhfMastGeo,
    crossBarGeo,
    plinthGeo,
    shaftGeo,
    band1Geo,
    band2Geo,
    entryGeo,
    entryDoorGeo,
    entryRoofGeo,
    slitGeo,
    galleryGeo,
    railTopGeo,
    stanchionGeo,
    lanternGeo,
    mullionGeo,
    coreGeo,
    domeGeo,
    rodGeo,
    beamConeGeo,
    miniPierGeo,
    pierPilingGeo,
    pierBollardGeo,
    pierFenderGeo,
    ropeGeo,
    shrubGeo,
    quoteGeo,
  );
  reg.disposables.materials.push(
    rockMat,
    concreteMat,
    towerWhiteMat,
    towerRedMat,
    cottageWallMat,
    roofMetalMat,
    windowMat,
    skylightMat,
    castIronMat,
    galvMat,
    shrubMat,
    timberMat,
    beaconMat,
    lanternGlassMat,
    beamMat,
    lanternHaloMat,
    quoteMat,
  );
  reg.disposables.textures.push(quoteDayTex, quoteNightTex);

  return {
    group: root,
    setNightAmount(nightAmt: number) {
      const beamStrength = THREE.MathUtils.smoothstep(nightAmt, 0.2, 0.85);
      beamPivot.visible = beamStrength > 0.01;
      beamMat.uniforms.uStrength.value = beamStrength;
      lanternHaloMat.opacity = beamStrength * 0.58;
      lanternGlassMat.emissiveIntensity = 0.2 + beamStrength * 1.45;
      keeperBoat.setNightAmount(nightAmt);
    },
    setLightingDirections(sunDir: THREE.Vector3, moonDir: THREE.Vector3) {
      keeperBoat.setLightingDirections(sunDir, moonDir);
    },
    update(elapsed: number) {
      beamPivot.rotation.y = elapsed * 0.52;
      keeperBoat.update(
        elapsed,
        LIGHTHOUSE_HUB_ORIGIN.x + boatPos.x,
        LIGHTHOUSE_HUB_ORIGIN.z + boatPos.z,
        Math.PI * 0.5,
      );
      syncMooringRope(ropeA, bollardPosA, cleatLocalA);
      syncMooringRope(ropeB, bollardPosB, cleatLocalB);
      quoteMesh.position.y =
        0.54 +
        sampleOceanWaveHeight(
          LIGHTHOUSE_HUB_ORIGIN.x - 1.6,
          LIGHTHOUSE_HUB_ORIGIN.z + 5.55,
          elapsed,
        ) *
          0.42;
    },
  };
}
