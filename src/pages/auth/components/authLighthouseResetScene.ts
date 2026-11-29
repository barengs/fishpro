import * as THREE from "three";

export interface AuthLighthouseResetScene {
  group: THREE.Group;
  update: (elapsed: number, nightFactor: number) => void;
  dispose: () => void;
}

/**
 * Membangun scene 3D mercusuar di atas karang laut dengan sorot cahaya berputar
 * sebagai simbol mencari jalan / memulihkan akses untuk halaman Lupa Sandi.
 */
export function createAuthLighthouseResetScene(): AuthLighthouseResetScene {
  const group = new THREE.Group();
  group.position.set(-18.5, 0, -14.0);
  group.rotation.y = 0.28;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- Materials ---
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b4654,
      roughness: 0.92,
      metalness: 0.05,
    })
  );
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8c2cc,
      roughness: 0.85,
      metalness: 0.08,
    })
  );
  const whitePaintMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f7fb,
      roughness: 0.55,
      metalness: 0.08,
    })
  );
  const redPaintMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc93b3b,
      roughness: 0.55,
      metalness: 0.08,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.48,
      metalness: 0.45,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.42,
    })
  );
  const windowGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
      roughness: 0.3,
    })
  );
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfde68a,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    })
  );
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // --- Karang & Fondasi ---
  const mainRock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.4, 1.35, 9)), rockMat);
  mainRock.position.set(0, 0.25, 0);
  mainRock.rotation.y = 0.4;
  mainRock.castShadow = true;
  mainRock.receiveShadow = true;
  group.add(mainRock);

  const sideRocks: Array<[number, number, number, number, number]> = [
    [-2.1, 0.12, 1.3, 1.15, 0.7],
    [2.0, 0.1, 1.1, 1.05, 1.3],
    [1.4, 0.18, -1.8, 1.25, 2.1],
    [-1.7, 0.14, -1.6, 0.95, 0.9],
  ];
  for (const [rx, ry, rz, scale, rot] of sideRocks) {
    const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(scale, 0)), rockMat);
    rock.position.set(rx, ry, rz);
    rock.scale.set(1.2, 0.62, 1.05);
    rock.rotation.set(0.2, rot, 0.1);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  const basePad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.95, 0.45, 20)), concreteMat);
  basePad.position.set(0, 1.05, 0);
  basePad.castShadow = true;
  basePad.receiveShadow = true;
  group.add(basePad);

  // --- Menara Mercusuar (garis merah-putih klasik) ---
  const towerSegments: Array<{ rTop: number; rBot: number; h: number; y: number; mat: THREE.Material }> = [
    { rTop: 1.18, rBot: 1.32, h: 1.3, y: 1.9, mat: whitePaintMat },
    { rTop: 1.05, rBot: 1.18, h: 1.25, y: 3.175, mat: redPaintMat },
    { rTop: 0.93, rBot: 1.05, h: 1.25, y: 4.425, mat: whitePaintMat },
    { rTop: 0.82, rBot: 0.93, h: 1.2, y: 5.65, mat: redPaintMat },
    { rTop: 0.74, rBot: 0.82, h: 0.85, y: 6.675, mat: whitePaintMat },
  ];
  for (const seg of towerSegments) {
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(seg.rTop, seg.rBot, seg.h, 24)), seg.mat);
    mesh.position.set(0, seg.y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Pintu kecil di dasar menara
  const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.82, 0.18)), darkMetalMat);
  doorFrame.position.set(0, 1.68, 1.24);
  doorFrame.castShadow = true;
  group.add(doorFrame);

  // Jendela kecil menyala di menara
  const windowYPositions = [3.2, 4.45, 5.65];
  for (let i = 0; i < windowYPositions.length; i++) {
    const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.34, 0.14)), windowGlowMat);
    const zOffset = i === 0 ? 1.12 : i === 1 ? 0.99 : 0.87;
    win.position.set(0, windowYPositions[i], zOffset);
    group.add(win);
  }

  // --- Balkon / Galeri Pengamatan ---
  const galleryFloor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.12, 0.9, 0.24, 24)), darkMetalMat);
  galleryFloor.position.set(0, 7.2, 0);
  galleryFloor.castShadow = true;
  group.add(galleryFloor);

  const railRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.06, 0.032, 8, 28)), darkMetalMat);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.set(0, 7.66, 0);
  group.add(railRing);

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6));
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, darkMetalMat);
    post.position.set(Math.cos(angle) * 1.06, 7.46, Math.sin(angle) * 1.06);
    group.add(post);
  }

  // --- Ruang Lentera & Atap ---
  const lanternGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.95, 20)), glassMat);
  lanternGlass.position.set(0, 7.78, 0);
  group.add(lanternGlass);

  const roofCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.84, 0.72, 20)), redPaintMat);
  roofCone.position.set(0, 8.6, 0);
  roofCone.castShadow = true;
  group.add(roofCone);

  const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.05, 0.55, 8)), darkMetalMat);
  spire.position.set(0, 9.18, 0);
  group.add(spire);

  // Inti lampu suar
  const lanternBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 16, 12)), bulbMat);
  lanternBulb.position.set(0, 7.78, 0);
  group.add(lanternBulb);

  const beaconLight = new THREE.PointLight(0xfde68a, 2.5, 26, 1.6);
  beaconLight.position.set(0, 7.82, 0);
  group.add(beaconLight);

  // --- Sorot Cahaya Berputar (Dual Rotating Beams) ---
  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, 7.78, 0);
  group.add(beaconPivot);

  const beamLength = 15.5;
  const beamRadius = 2.6;
  const beamGeo = trackGeo(new THREE.ConeGeometry(beamRadius, beamLength, 24, 1, true));
  // Posisikan ujung lancip kerucut di pusat lentera, mengarah ke +Z dan -Z
  beamGeo.translate(0, -beamLength / 2, 0);
  beamGeo.rotateX(Math.PI / 2);

  const beamForward = new THREE.Mesh(beamGeo, beamMat);
  beamForward.rotation.x = 0.08;
  beaconPivot.add(beamForward);

  const beamBackward = new THREE.Mesh(beamGeo, beamMat);
  beamBackward.rotation.y = Math.PI;
  beamBackward.rotation.x = -0.08;
  beaconPivot.add(beamBackward);

  return {
    group,
    update: (elapsed: number, nightFactor: number) => {
      // Rotasi sorot cahaya mercusuar secara halus dan kontinu
      beaconPivot.rotation.y = elapsed * 1.15;

      // Denyut halus pada inti lampu & intensitas sesuai mode siang/malam
      const pulse = 0.92 + Math.sin(elapsed * 2.6) * 0.08;
      bulbMat.emissiveIntensity = (1.6 + nightFactor * 2.4) * pulse;
      windowGlowMat.emissiveIntensity = 0.35 + nightFactor * 1.35;
      beamMat.opacity = (0.14 + nightFactor * 0.24) * pulse;
      beaconLight.intensity = (1.2 + nightFactor * 4.8) * pulse;
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

