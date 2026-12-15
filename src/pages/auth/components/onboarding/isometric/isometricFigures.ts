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

/** Shared height scale so port, registration desk, and lighthouse figures match ship doors and containers (~1.23u). */
export const STANDARD_CREW_SCALE = 1.14;

export function buildCrewFigure(
  reg: ThemeReactiveMaterials,
  torsoColor: string,
  hatColor: string,
  pantsColor = "#1e293b",
  pose: CrewPose = "idle",
): THREE.Group {
  const person = new THREE.Group();

  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86 });
  const bootMat = new THREE.MeshStandardMaterial({ color: "#141d29", roughness: 0.68 });
  const bootSoleMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.85 });
  const beltMat = new THREE.MeshStandardMaterial({ color: "#2b211b", roughness: 0.85 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: "#d4a64a", roughness: 0.4, metalness: 0.5 });
  const torsoMat = new THREE.MeshStandardMaterial({ color: torsoColor, roughness: 0.82 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.84 });
  const skinMat = new THREE.MeshStandardMaterial({ color: "#d8a47f", roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: "#231f20", roughness: 0.88 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.35 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: "#7c4a38", roughness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.74 });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.7 });

  // 1. Two articulated 2-segment legs + rubber deck boots (facing +Z)
  const hipGeo = new THREE.SphereGeometry(0.044, 8, 8);
  const thighGeo = new THREE.CylinderGeometry(0.046, 0.038, 0.22, 10);
  const kneeGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const shinGeo = new THREE.CylinderGeometry(0.036, 0.032, 0.21, 10);
  const bootCuffGeo = new THREE.CylinderGeometry(0.038, 0.036, 0.1, 10);
  const shoeGeo = new THREE.BoxGeometry(0.068, 0.048, 0.125);
  const shoeToeGeo = new THREE.SphereGeometry(0.033, 8, 8);
  const soleGeo = new THREE.BoxGeometry(0.072, 0.016, 0.135);

  const createLeg = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.48, 0);

    const hip = new THREE.Mesh(hipGeo, pantsMat);
    pivot.add(hip);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.11;
    thigh.castShadow = true;
    pivot.add(thigh);

    const knee = new THREE.Mesh(kneeGeo, pantsMat);
    knee.position.y = -0.22;
    pivot.add(knee);

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.y = -0.325;
    shin.castShadow = true;
    pivot.add(shin);

    const bootCuff = new THREE.Mesh(bootCuffGeo, bootMat);
    bootCuff.position.y = -0.385;
    pivot.add(bootCuff);

    const shoe = new THREE.Mesh(shoeGeo, bootMat);
    shoe.position.set(0, -0.445, 0.025);
    shoe.castShadow = true;
    pivot.add(shoe);

    const toe = new THREE.Mesh(shoeToeGeo, bootMat);
    toe.scale.set(1, 0.72, 1.15);
    toe.position.set(0, -0.448, 0.082);
    pivot.add(toe);

    const sole = new THREE.Mesh(soleGeo, bootSoleMat);
    sole.position.set(0, -0.472, 0.028);
    pivot.add(sole);

    return pivot;
  };

  const leftLeg = createLeg(-0.068);
  const rightLeg = createLeg(0.068);
  person.add(leftLeg, rightLeg);

  // 2. Pelvis + Belt + Tapered Human Torso + Collar + Neck
  const pelvisGeo = new THREE.CylinderGeometry(0.095, 0.088, 0.09, 12);
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.scale.set(1.12, 1, 0.86);
  pelvis.position.y = 0.505;
  person.add(pelvis);

  const beltGeo = new THREE.CylinderGeometry(0.098, 0.098, 0.028, 12);
  const belt = new THREE.Mesh(beltGeo, beltMat);
  belt.scale.set(1.14, 1, 0.88);
  belt.position.y = 0.55;
  person.add(belt);

  const buckleGeo = new THREE.BoxGeometry(0.036, 0.026, 0.018);
  const buckle = new THREE.Mesh(buckleGeo, buckleMat);
  buckle.position.set(0, 0.55, 0.088);
  person.add(buckle);

  const torsoGeo = new THREE.CylinderGeometry(0.112, 0.092, 0.285, 14);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.scale.set(1.18, 1, 0.82);
  torso.position.y = 0.695;
  torso.castShadow = true;
  person.add(torso);

  const placketGeo = new THREE.BoxGeometry(0.032, 0.24, 0.016);
  const placket = new THREE.Mesh(placketGeo, shirtMat);
  placket.position.set(0, 0.695, 0.088);
  person.add(placket);

  const collarGeo = new THREE.CylinderGeometry(0.058, 0.076, 0.045, 12);
  const collar = new THREE.Mesh(collarGeo, shirtMat);
  collar.scale.set(1.08, 1, 0.9);
  collar.position.set(0, 0.835, 0.004);
  person.add(collar);

  const neckGeo = new THREE.CylinderGeometry(0.038, 0.044, 0.075, 10);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 0.875;
  person.add(neck);

  // 3. Articulated 2-Segment Arms + Shoulders + Hands
  const shoulderGeo = new THREE.SphereGeometry(0.045, 10, 8);
  const upperArmGeo = new THREE.CylinderGeometry(0.035, 0.03, 0.165, 10);
  const elbowGeo = new THREE.SphereGeometry(0.029, 8, 8);
  const forearmGeo = new THREE.CylinderGeometry(0.028, 0.023, 0.155, 10);
  const handGeo = new THREE.SphereGeometry(0.03, 8, 8);

  const createArm = (xPos: number, elbowBendX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.805, 0);

    const shoulder = new THREE.Mesh(shoulderGeo, torsoMat);
    pivot.add(shoulder);

    const upper = new THREE.Mesh(upperArmGeo, torsoMat);
    upper.position.y = -0.082;
    upper.castShadow = true;
    pivot.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.165;
    elbowPivot.rotation.x = elbowBendX;
    pivot.add(elbowPivot);

    const elbow = new THREE.Mesh(elbowGeo, skinMat);
    elbowPivot.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.y = -0.078;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.scale.set(0.88, 1.12, 1.05);
    hand.position.y = -0.165;
    elbowPivot.add(hand);

    return { pivot, elbowPivot };
  };

  const leftArmObj = createArm(
    -0.148,
    pose === "carry" ? -0.58 : -0.22,
  );
  const rightArmObj = createArm(
    0.148,
    pose === "carry" ? -0.58 : pose === "inspect" ? -0.75 : -0.22,
  );
  const leftArm = leftArmObj.pivot;
  const rightArm = rightArmObj.pivot;

  if (pose === "carry") {
    leftArm.rotation.set(-Math.PI * 0.28, 0, -0.08);
    rightArm.rotation.set(-Math.PI * 0.28, 0, 0.08);
  } else if (pose === "inspect") {
    leftArm.rotation.set(-0.08, 0, 0.1);
    rightArm.rotation.set(-Math.PI * 0.16, 0, -0.1);
    // Tablet / clipboard held in officer hand
    const tabGeo = new THREE.BoxGeometry(0.14, 0.02, 0.19);
    const tabScreenGeo = new THREE.BoxGeometry(0.11, 0.024, 0.14);
    const tabMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#38bdf8",
      emissiveIntensity: 0.45,
    });
    const tab = new THREE.Mesh(tabGeo, bootMat);
    tab.position.set(0, -0.17, 0.06);
    const tabScreen = new THREE.Mesh(tabScreenGeo, tabMat);
    tabScreen.position.set(0, -0.166, 0.06);
    rightArmObj.elbowPivot.add(tab, tabScreen);
    reg.disposables.geometries.push(tabGeo, tabScreenGeo);
    reg.disposables.materials.push(tabMat);
  } else {
    leftArm.rotation.set(0.05, 0, 0.12);
    rightArm.rotation.set(-0.05, 0, -0.12);
  }
  person.add(leftArm, rightArm);

  // 4. Oval Head + Ears + Hair + Facial Features + Visored Cap (facing +Z)
  const headGeo = new THREE.SphereGeometry(0.086, 14, 12);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.position.y = 0.97;
  head.castShadow = true;
  person.add(head);

  const earGeo = new THREE.SphereGeometry(0.018, 8, 8);
  [-0.078, 0.078].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.7, 1.1, 0.65);
    ear.position.set(ex, 0.968, -0.006);
    person.add(ear);
  });

  const hairGeo = new THREE.SphereGeometry(0.09, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 0.98, -0.016);
  hair.rotation.x = -0.38;
  person.add(hair);

  const eyeGeo = new THREE.SphereGeometry(0.01, 6, 6);
  const browGeo = new THREE.BoxGeometry(0.025, 0.007, 0.008);
  [-0.028, 0.028].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 0.982, 0.078);
    person.add(eye);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(ex, 0.999, 0.079);
    person.add(brow);
  });

  const noseGeo = new THREE.ConeGeometry(0.011, 0.026, 6);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, 0.965, 0.088);
  person.add(nose);

  const mouthGeo = new THREE.BoxGeometry(0.028, 0.007, 0.008);
  const mouth = new THREE.Mesh(mouthGeo, mouthMat);
  mouth.position.set(0, 0.94, 0.078);
  person.add(mouth);

  const capDomeGeo = new THREE.CylinderGeometry(0.092, 0.086, 0.056, 14);
  const capDome = new THREE.Mesh(capDomeGeo, hatMat);
  capDome.position.set(0, 1.045, -0.004);
  capDome.rotation.x = -0.08;
  capDome.castShadow = true;
  person.add(capDome);

  const capBandGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.018, 14);
  const capBand = new THREE.Mesh(capBandGeo, hatBandMat);
  capBand.position.set(0, 1.02, -0.002);
  capBand.rotation.x = -0.08;
  person.add(capBand);

  const visorGeo = new THREE.CylinderGeometry(0.09, 0.098, 0.012, 12, 1, false, -Math.PI * 0.38, Math.PI * 0.76);
  const visor = new THREE.Mesh(visorGeo, hatBandMat);
  visor.position.set(0, 1.012, 0.052);
  visor.rotation.x = 0.14;
  visor.castShadow = true;
  person.add(visor);

  person.userData.leftLeg = leftLeg;
  person.userData.rightLeg = rightLeg;

  reg.disposables.geometries.push(
    hipGeo,
    thighGeo,
    kneeGeo,
    shinGeo,
    bootCuffGeo,
    shoeGeo,
    shoeToeGeo,
    soleGeo,
    pelvisGeo,
    beltGeo,
    buckleGeo,
    torsoGeo,
    placketGeo,
    collarGeo,
    neckGeo,
    shoulderGeo,
    upperArmGeo,
    elbowGeo,
    forearmGeo,
    handGeo,
    headGeo,
    earGeo,
    hairGeo,
    eyeGeo,
    browGeo,
    noseGeo,
    mouthGeo,
    capDomeGeo,
    capBandGeo,
    visorGeo,
  );
  reg.disposables.materials.push(
    pantsMat,
    bootMat,
    bootSoleMat,
    beltMat,
    buckleMat,
    torsoMat,
    shirtMat,
    skinMat,
    hairMat,
    eyeMat,
    mouthMat,
    hatMat,
    hatBandMat,
  );
  return person;
}

export function animateCrewStride(person: THREE.Group, swingAngle: number) {
  const leftLeg = person.userData.leftLeg as THREE.Group | undefined;
  const rightLeg = person.userData.rightLeg as THREE.Group | undefined;
  if (leftLeg) leftLeg.rotation.x = swingAngle;
  if (rightLeg) rightLeg.rotation.x = -swingAngle;
}
