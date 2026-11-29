import * as THREE from "three";

export interface FishSchoolHandle {
  group: THREE.Group;
  setGeometryAndMaterial: (
    geometry: THREE.BufferGeometry,
    material: THREE.Material | THREE.Material[],
  ) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

interface FishAgent {
  centerX: number;
  centerY: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  scale: number;
  bobAmp: number;
}

function createProceduralFishPrototype(): {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
} {
  // Smooth anatomical fusiform fallback geometry until realistic .glb loads
  const geo = new THREE.SphereGeometry(0.16, 18, 12);
  geo.scale(2.8, 0.95, 0.52);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#7ba7cc"),
    metalness: 0.45,
    roughness: 0.28,
  });
  return { geometry: geo, material: mat };
}

function attachTailSwimShader(material: THREE.Material, timeUniform: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSwimTime = timeUniform;
    shader.vertexShader =
      `uniform float uSwimTime;\n` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         // Tail flex along X axis (tail toward -X, nose toward +X)
         float bodyFactor = clamp((-transformed.x + 0.15) * 1.4, 0.0, 1.0);
         float instancePhase = 0.0;
         #ifdef USE_INSTANCING
           instancePhase = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.5;
         #endif
         float wave = sin(uSwimTime * 5.2 + instancePhase - transformed.x * 4.5);
         transformed.z += wave * bodyFactor * bodyFactor * 0.11;
        `,
      );
  };
  material.customProgramCacheKey = () => "fish-tail-swim-v1";
  material.needsUpdate = true;
}

export function createFishSchool(fishCount: number): FishSchoolHandle {
  const group = new THREE.Group();
  const timeUniform = { value: 0 };
  const dummy = new THREE.Object3D();

  const agents: FishAgent[] = [];
  for (let i = 0; i < fishCount; i++) {
    const lane = i % 3;
    agents.push({
      centerX: (Math.random() - 0.5) * 16 + 1.5,
      centerY: -22.8 + Math.random() * 4.4 + lane * 0.35,
      centerZ: -28.0 - Math.random() * 14.0,
      radiusX: 3.2 + Math.random() * 5.5,
      radiusZ: 2.0 + Math.random() * 3.8,
      speed: 0.22 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      scale: 0.75 + Math.random() * 0.65,
      bobAmp: 0.18 + Math.random() * 0.22,
    });
  }

  let proto: {
    geometry: THREE.BufferGeometry;
    material: THREE.Material | THREE.Material[];
  } = createProceduralFishPrototype();
  attachTailSwimShader(proto.material as THREE.Material, timeUniform);

  let mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]> =
    new THREE.InstancedMesh(proto.geometry, proto.material, fishCount);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  let ownsGeometry = true;
  let ownsMaterial = true;

  const updateTransforms = (elapsed: number) => {
    timeUniform.value = elapsed;
    for (let i = 0; i < fishCount; i++) {
      const a = agents[i];
      const theta = elapsed * a.speed + a.phase;
      const x = a.centerX + Math.cos(theta) * a.radiusX;
      const z = a.centerZ + Math.sin(theta) * a.radiusZ;
      const y = a.centerY + Math.sin(theta * 2.1 + a.phase) * a.bobAmp;

      // Tangent direction so fish head (+X) always faces swimming direction
      const dx = -Math.sin(theta) * a.radiusX;
      const dz = Math.cos(theta) * a.radiusZ;
      const yaw = Math.atan2(-dz, dx);

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, yaw, Math.sin(theta * 2.1) * 0.04);
      dummy.scale.setScalar(a.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  updateTransforms(0);

  return {
    group,
    setGeometryAndMaterial(geometry, material) {
      group.remove(mesh);
      mesh.dispose();
      if (ownsGeometry) proto.geometry.dispose();
      if (ownsMaterial) {
        const mats = Array.isArray(proto.material) ? proto.material : [proto.material];
        mats.forEach((m) => m.dispose());
      }

      const nextMats = Array.isArray(material) ? material : [material];
      nextMats.forEach((m) => attachTailSwimShader(m, timeUniform));
      proto = { geometry, material };
      ownsGeometry = false;
      ownsMaterial = false;

      mesh = new THREE.InstancedMesh(geometry, material, fishCount);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      updateTransforms(timeUniform.value);
    },
    update: updateTransforms,
    dispose() {
      group.remove(mesh);
      mesh.dispose();
      if (ownsGeometry) proto.geometry.dispose();
      if (ownsMaterial) {
        const mats = Array.isArray(proto.material) ? proto.material : [proto.material];
        mats.forEach((m) => m.dispose());
      }
    },
  };
}
