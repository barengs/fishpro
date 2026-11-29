import * as THREE from "three";

export interface HarborAndScaleHandle {
  group: THREE.Group;
  shipAnchor: THREE.Group;
  dockAnchor: THREE.Group;
  scaleScreenMesh: THREE.Mesh;
  update: (elapsed: number) => void;
  setShipModel: (model: THREE.Object3D) => void;
  setDockModel: (model: THREE.Object3D) => void;
  dispose: () => void;
}

function createScaleDisplayTexture(): THREE.CanvasTexture {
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

export function createHarborAndScale(): HarborAndScaleHandle {
  const group = new THREE.Group();
  const shipAnchor = new THREE.Group();
  const dockAnchor = new THREE.Group();

  shipAnchor.position.set(10.5, 0.0, -24.5);
  shipAnchor.rotation.y = -0.35;

  dockAnchor.position.set(9.5, 0.0, -5.0);
  dockAnchor.rotation.y = -0.22;

  group.add(shipAnchor);
  group.add(dockAnchor);

  // Stage 2 placeholder hull/deck primitives (replaced by realistic .glb in Stage 3)
  const tempObjects: THREE.Object3D[] = [];
  const tempGeos: THREE.BufferGeometry[] = [];
  const tempMats: THREE.Material[] = [];

  const shipGeo = new THREE.BoxGeometry(3.4, 1.4, 9.2);
  const shipMat = new THREE.MeshStandardMaterial({
    color: "#c8372d",
    metalness: 0.35,
    roughness: 0.45,
  });
  const shipPlaceholder = new THREE.Mesh(shipGeo, shipMat);
  shipPlaceholder.position.y = 0.45;
  shipPlaceholder.castShadow = true;
  shipAnchor.add(shipPlaceholder);
  tempObjects.push(shipPlaceholder);
  tempGeos.push(shipGeo);
  tempMats.push(shipMat);

  const dockGeo = new THREE.BoxGeometry(5.5, 0.35, 11.0);
  const dockMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.1,
    roughness: 0.85,
  });
  const dockPlaceholder = new THREE.Mesh(dockGeo, dockMat);
  dockPlaceholder.position.set(1.2, 0.9, 0);
  dockPlaceholder.castShadow = true;
  dockPlaceholder.receiveShadow = true;
  dockAnchor.add(dockPlaceholder);
  tempObjects.push(dockPlaceholder);
  tempGeos.push(dockGeo);
  tempMats.push(dockMat);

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

  let shipLoaded = false;
  let dockLoaded = false;

  return {
    group,
    shipAnchor,
    dockAnchor,
    scaleScreenMesh,
    update(elapsed) {
      // Gentle realistic ocean heave & roll for the fishing boat
      shipAnchor.position.y = Math.sin(elapsed * 1.05) * 0.14;
      shipAnchor.rotation.z = Math.sin(elapsed * 0.85 + 0.6) * 0.025;
      shipAnchor.rotation.x = Math.cos(elapsed * 0.7) * 0.014;
    },
    setShipModel(model) {
      if (!shipLoaded) {
        shipAnchor.remove(shipPlaceholder);
        shipLoaded = true;
      }
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      shipAnchor.add(model);
    },
    setDockModel(model) {
      if (!dockLoaded) {
        dockAnchor.remove(dockPlaceholder);
        dockLoaded = true;
      }
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      dockAnchor.add(model);
    },
    dispose() {
      tempGeos.forEach((g) => g.dispose());
      tempMats.forEach((m) => m.dispose());
      screenGeo.dispose();
      screenMat.dispose();
      screenTex.dispose();
    },
  };
}
