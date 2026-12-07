import * as THREE from "three";

export interface HarborPierResult {
  scaleScreenMesh: THREE.Mesh;
  screenGeo: THREE.BufferGeometry;
  screenMat: THREE.Material;
  screenTex: THREE.CanvasTexture;
}

export function createScaleDisplayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#040d1a";
    ctx.fillRect(0, 0, 512, 256);

    // Subtle glass bezel inner border
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 488, 232);

    // Header label
    ctx.fillStyle = "#60a5fa";
    ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TIMBANGAN DERMAGA · IoT", 32, 58);

    // Status pill
    ctx.fillStyle = "rgba(16, 185, 129, 0.18)";
    ctx.fillRect(365, 34, 115, 32);
    ctx.fillStyle = "#34d399";
    ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TERCATAT", 378, 56);

    // Main digital weight reading: 38,2 kg
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 96px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText("38,2 kg", 44, 174);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 20px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("KM NUSANTARA 01 · PNBP OTOMATIS", 32, 218);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function buildHarborPierAndScale(
  dockAnchor: THREE.Group,
  tempGeos: THREE.BufferGeometry[],
  tempMats: THREE.Material[],
): HarborPierResult {
  // Digital scale housing + glowing 38,2 kg display mounted on the dock edge facing camera
  const screenTex = createScaleDisplayTexture();
  const screenGeo = new THREE.PlaneGeometry(1.15, 0.575);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: 0.88,
    roughness: 0.2,
    metalness: 0.1,
  });
  const scaleScreenMesh = new THREE.Mesh(screenGeo, screenMat);
  scaleScreenMesh.position.set(-0.35, 2.02, 0.36);
  scaleScreenMesh.rotation.y = -0.35;
  dockAnchor.add(scaleScreenMesh);

  // Warm dock work lamp
  const dockLamp = new THREE.PointLight("#ffbe78", 5.5, 16, 1.6);
  dockLamp.position.set(0.4, 3.6, 0.5);
  dockAnchor.add(dockLamp);

  // Realistic Harbor Pier Causeway & Shoreline Quay extending to the right (connects dock to land)
  const pierConcreteMat = new THREE.MeshStandardMaterial({
    color: "#4b5563",
    roughness: 0.9,
    metalness: 0.05,
  });
  const pierWallMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.92,
    metalness: 0.04,
  });
  const safetyStripeMat = new THREE.MeshStandardMaterial({
    color: "#d97706",
    roughness: 0.65,
    metalness: 0.05,
  });
  const bollardMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.5,
    metalness: 0.6,
  });
  const lampPostMat = new THREE.MeshStandardMaterial({
    color: "#94a3b8",
    roughness: 0.35,
    metalness: 0.75,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: "#ffe4b5",
    emissive: new THREE.Color("#ffb347"),
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const warehouseMat = new THREE.MeshStandardMaterial({
    color: "#3b495e",
    roughness: 0.8,
    metalness: 0.15,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: "#1e3a5f",
    roughness: 0.65,
    metalness: 0.3,
  });
  tempMats.push(
    pierConcreteMat,
    pierWallMat,
    safetyStripeMat,
    bollardMat,
    lampPostMat,
    lampGlowMat,
    warehouseMat,
    roofMat,
  );

  // Main pier causeway deck extending from dock (+4.5m) all the way to shoreline (+68m)
  const causewayGeo = new THREE.BoxGeometry(64, 0.45, 7.2);
  const causewayMesh = new THREE.Mesh(causewayGeo, pierConcreteMat);
  causewayMesh.position.set(36, 0.72, -1.2);
  causewayMesh.castShadow = true;
  causewayMesh.receiveShadow = true;
  dockAnchor.add(causewayMesh);
  tempGeos.push(causewayGeo);

  // Harbor safety curb along sea-facing edge
  const curbGeo = new THREE.BoxGeometry(64, 0.16, 0.28);
  const curbMesh = new THREE.Mesh(curbGeo, safetyStripeMat);
  curbMesh.position.set(36, 1.0, 2.26);
  curbMesh.receiveShadow = true;
  dockAnchor.add(curbMesh);
  tempGeos.push(curbGeo);

  // Pier support pilings into seabed
  const pilingGeo = new THREE.CylinderGeometry(0.28, 0.3, 9.0, 10);
  tempGeos.push(pilingGeo);
  for (let px = 8; px <= 56; px += 6) {
    for (const pz of [-4.2, 1.8]) {
      const piling = new THREE.Mesh(pilingGeo, pierWallMat);
      piling.position.set(px, -3.5, pz);
      piling.castShadow = true;
      piling.receiveShadow = true;
      dockAnchor.add(piling);
    }
  }

  // Harbor bollards & pier street lamps
  const bollardGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.42, 10);
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8);
  const fixtureGeo = new THREE.BoxGeometry(0.5, 0.12, 0.22);
  tempGeos.push(bollardGeo, poleGeo, fixtureGeo);

  for (const bx of [8, 16, 24, 32]) {
    const bollard = new THREE.Mesh(bollardGeo, bollardMat);
    bollard.position.set(bx, 1.15, 1.9);
    bollard.castShadow = true;
    dockAnchor.add(bollard);
  }

  for (const lx of [14, 28, 42]) {
    const pole = new THREE.Mesh(poleGeo, lampPostMat);
    pole.position.set(lx, 2.7, -4.3);
    pole.castShadow = true;
    dockAnchor.add(pole);

    const fixture = new THREE.Mesh(fixtureGeo, lampGlowMat);
    fixture.position.set(lx, 4.5, -4.05);
    dockAnchor.add(fixture);
  }

  // Mainland harbor quay / shoreline embankment on the far right (extends off-screen)
  const quayGeo = new THREE.BoxGeometry(68, 6.0, 64);
  const quayMesh = new THREE.Mesh(quayGeo, pierWallMat);
  quayMesh.position.set(62, -1.7, -14);
  quayMesh.receiveShadow = true;
  dockAnchor.add(quayMesh);
  tempGeos.push(quayGeo);

  const quayTopGeo = new THREE.BoxGeometry(68, 0.35, 64);
  const quayTopMesh = new THREE.Mesh(quayTopGeo, pierConcreteMat);
  quayTopMesh.position.set(62, 1.4, -14);
  quayTopMesh.receiveShadow = true;
  dockAnchor.add(quayTopMesh);
  tempGeos.push(quayTopGeo);

  // Port warehouse / TPI building on the shoreline apron
  const warehouseGeo = new THREE.BoxGeometry(14, 4.2, 10);
  const warehouseMesh = new THREE.Mesh(warehouseGeo, warehouseMat);
  warehouseMesh.position.set(39, 3.6, -12);
  warehouseMesh.castShadow = true;
  warehouseMesh.receiveShadow = true;
  dockAnchor.add(warehouseMesh);
  tempGeos.push(warehouseGeo);

  const roofGeo = new THREE.BoxGeometry(14.8, 0.5, 10.8);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.set(39, 5.9, -12);
  roofMesh.castShadow = true;
  dockAnchor.add(roofMesh);
  tempGeos.push(roofGeo);

  return {
    scaleScreenMesh,
    screenGeo,
    screenMat,
    screenTex,
  };
}
