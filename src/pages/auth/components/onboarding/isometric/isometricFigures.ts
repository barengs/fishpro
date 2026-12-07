import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export type CrewPose = "idle" | "carry" | "inspect";

export function buildStylizedFish(
  reg: ThemeReactiveMaterials,
  bodyMat: THREE.Material,
  finMat: THREE.Material,
): THREE.Group {
  const fish = new THREE.Group();

  // True 3D sculpted fish profile (+X head, -X forked V-tail, +Y dorsal fin)
  const profile = new THREE.Shape();
  profile.moveTo(0.24, 0.0);
  profile.quadraticCurveTo(0.19, 0.11, 0.04, 0.115);
  // Swept dorsal fin
  profile.lineTo(-0.01, 0.2);
  profile.lineTo(-0.09, 0.1);
  // Taper to tail peduncle + crisp forked V-tail
  profile.quadraticCurveTo(-0.17, 0.055, -0.22, 0.032);
  profile.lineTo(-0.34, 0.13);
  profile.lineTo(-0.27, 0.0);
  profile.lineTo(-0.34, -0.13);
  profile.lineTo(-0.22, -0.032);
  // Curved fish belly
  profile.quadraticCurveTo(-0.05, -0.115, 0.14, -0.085);
  profile.quadraticCurveTo(0.21, -0.055, 0.24, 0.0);

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 16,
  });
  bodyGeo.translate(0, 0, -0.025);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  fish.add(bodyMesh);

  // Subtle dorsal crest & tail fin highlight for high contrast from above
  const finGeo = new THREE.ConeGeometry(0.055, 0.14, 4);
  finGeo.rotateZ(0.45);
  const dorsal = new THREE.Mesh(finGeo, finMat);
  dorsal.position.set(-0.03, 0.14, 0);
  fish.add(dorsal);

  // Distinct dark eyes on both flanks
  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 6);
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.3 });
  [-0.048, 0.048].forEach((zSide) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.155, 0.035, zSide);
    fish.add(eye);
  });

  reg.disposables.geometries.push(bodyGeo, finGeo, eyeGeo);
  reg.disposables.materials.push(eyeMat);
  return fish;
}

export function buildCrewFigure(
  reg: ThemeReactiveMaterials,
  torsoColor: string,
  hatColor: string,
  pantsColor = "#1e293b",
  pose: CrewPose = "idle",
): THREE.Group {
  const person = new THREE.Group();

  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.8 });
  const torsoMat = new THREE.MeshStandardMaterial({ color: torsoColor, roughness: 0.82 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.84 });
  const skinMat = new THREE.MeshStandardMaterial({ color: "#f5d0a9", roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: "#292524", roughness: 0.88 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.72 });

  // 1. Two articulated legs + forward shoes
  const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.34, 10);
  const shoeGeo = new THREE.BoxGeometry(0.095, 0.065, 0.16);

  const createLeg = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.38, 0);

    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.17;
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.345, 0.025);
    shoe.castShadow = true;
    pivot.add(shoe);

    return pivot;
  };

  const leftLeg = createLeg(-0.072);
  const rightLeg = createLeg(0.072);
  person.add(leftLeg, rightLeg);

  // 2. Pelvis + Broad Human Shoulders Torso + Collar + Neck
  const beltGeo = new THREE.BoxGeometry(0.25, 0.06, 0.16);
  const belt = new THREE.Mesh(beltGeo, shoeMat);
  belt.position.y = 0.4;
  person.add(belt);

  const torsoGeo = new THREE.BoxGeometry(0.28, 0.32, 0.165);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  person.add(torso);

  const collarGeo = new THREE.BoxGeometry(0.14, 0.06, 0.172);
  const collar = new THREE.Mesh(collarGeo, shirtMat);
  collar.position.set(0, 0.72, 0.005);
  person.add(collar);

  const neckGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.08, 10);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 0.77;
  person.add(neck);

  // 3. Two Distinct Arms + Hands with Pose Support
  const armGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.27, 8);
  const handGeo = new THREE.SphereGeometry(0.042, 8, 8);

  const createArm = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.71, 0);

    const arm = new THREE.Mesh(armGeo, torsoMat);
    arm.position.y = -0.135;
    arm.castShadow = true;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.285;
    pivot.add(hand);

    return pivot;
  };

  const leftArm = createArm(-0.185);
  const rightArm = createArm(0.185);

  if (pose === "carry") {
    leftArm.rotation.set(-Math.PI * 0.36, 0, -0.08);
    rightArm.rotation.set(-Math.PI * 0.36, 0, 0.08);
  } else if (pose === "inspect") {
    leftArm.rotation.set(-0.1, 0, 0.12);
    rightArm.rotation.set(-Math.PI * 0.32, 0, -0.12);
    // Tablet / clipboard held in officer hand
    const tabGeo = new THREE.BoxGeometry(0.14, 0.02, 0.19);
    const tabScreenGeo = new THREE.BoxGeometry(0.11, 0.024, 0.14);
    const tabMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#38bdf8",
      emissiveIntensity: 0.45,
    });
    const tab = new THREE.Mesh(tabGeo, shoeMat);
    tab.position.set(0, -0.29, 0.08);
    const tabScreen = new THREE.Mesh(tabScreenGeo, tabMat);
    tabScreen.position.set(0, -0.285, 0.08);
    rightArm.add(tab, tabScreen);
    reg.disposables.geometries.push(tabGeo, tabScreenGeo);
    reg.disposables.materials.push(tabMat);
  } else {
    leftArm.rotation.set(0.06, 0, 0.14);
    rightArm.rotation.set(-0.06, 0, -0.14);
  }
  person.add(leftArm, rightArm);

  // 4. Head + Hair + Cap with Distinct Front Visor Peak
  const headGeo = new THREE.SphereGeometry(0.115, 14, 12);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.89;
  head.castShadow = true;
  person.add(head);

  const hairGeo = new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 0.9, -0.025);
  hair.rotation.x = -0.35;
  person.add(hair);

  const capDomeGeo = new THREE.CylinderGeometry(0.112, 0.126, 0.075, 14);
  const capDome = new THREE.Mesh(capDomeGeo, hatMat);
  capDome.position.y = 0.975;
  capDome.castShadow = true;
  person.add(capDome);

  const visorGeo = new THREE.BoxGeometry(0.16, 0.024, 0.11);
  const visor = new THREE.Mesh(visorGeo, hatMat);
  visor.position.set(0, 0.945, 0.115);
  visor.castShadow = true;
  person.add(visor);

  person.userData.leftLeg = leftLeg;
  person.userData.rightLeg = rightLeg;

  reg.disposables.geometries.push(
    legGeo,
    shoeGeo,
    beltGeo,
    torsoGeo,
    collarGeo,
    neckGeo,
    armGeo,
    handGeo,
    headGeo,
    hairGeo,
    capDomeGeo,
    visorGeo,
  );
  reg.disposables.materials.push(
    pantsMat,
    shoeMat,
    torsoMat,
    shirtMat,
    skinMat,
    hairMat,
    hatMat,
  );
  return person;
}

export function animateCrewStride(person: THREE.Group, swingAngle: number) {
  const leftLeg = person.userData.leftLeg as THREE.Group | undefined;
  const rightLeg = person.userData.rightLeg as THREE.Group | undefined;
  if (leftLeg) leftLeg.rotation.x = swingAngle;
  if (rightLeg) rightLeg.rotation.x = -swingAngle;
}
