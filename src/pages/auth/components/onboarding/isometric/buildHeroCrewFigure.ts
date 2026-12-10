import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export type HeroCrewPose = "stand-watch" | "sit-rest" | "bow-spotter";

export interface HeroCrewSpec {
  x: number;
  y: number;
  z: number;
  ry: number;
  shirtColor: number;
  pantsColor?: number;
  skinColor?: number;
  vestColor?: number;
  hatType: "caping" | "sailor-cap";
  hatColor?: number;
  pose: HeroCrewPose;
  mustache?: boolean;
  phase?: number;
}

export interface HeroCrewHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

/**
 * Builds lifelike stylized-anatomical 3D fishing crew figures facing +X
 * (with tapered chest/waist, shoulders, two-segment articulated arms & legs,
 * rubber deck boots, neck, facial features, hair, and caping / visored cap).
 * Shares geometries across all figures to preserve lightweight draw overhead.
 */
export function createHeroCrewBuilder(reg: ThemeReactiveMaterials) {
  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    reg.disposables.geometries.push(geo);
    return geo;
  };
  const makeMat = (color: number, roughness = 0.82, metalness = 0) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    reg.disposables.materials.push(mat);
    return mat;
  };

  // Shared anatomical geometries
  const pelvisGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.135, 0.14, 12));
  const beltGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.042, 12));
  const buckleGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.036, 0.05));

  // Tapered chest-to-waist torso (wider at shoulders along Z via scale)
  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.138, 0.44, 14));
  const vestPanelGeo = trackGeo(new THREE.CylinderGeometry(0.178, 0.145, 0.38, 14, 1, false, 0.28, Math.PI * 2 - 0.56));
  const collarGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.115, 0.065, 12));
  const placketGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.36, 0.045));
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.066, 0.11, 12));

  // Head & facial features (facing +X)
  const headGeo = trackGeo(new THREE.SphereGeometry(0.128, 16, 14));
  const earGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 8));
  const hairBackGeo = trackGeo(
    new THREE.SphereGeometry(0.134, 14, 12, Math.PI * 0.48, Math.PI * 1.04, 0.15, Math.PI * 0.62),
  );
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.014, 8, 8));
  const browGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.01, 0.036));
  const noseGeo = trackGeo(new THREE.ConeGeometry(0.017, 0.038, 8));
  const mustacheGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.015, 0.068));
  const mouthGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.01, 0.042));

  // Two-segment limbs & joints
  const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.045, 0.25, 10));
  const elbowGeo = trackGeo(new THREE.SphereGeometry(0.044, 8, 8));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.034, 0.24, 10));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.044, 10, 8));

  const hipJointGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.058, 0.38, 10));
  const kneeGeo = trackGeo(new THREE.SphereGeometry(0.056, 10, 8));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.048, 0.36, 10));
  const bootCuffGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.054, 0.17, 10));
  const bootFootGeo = trackGeo(new THREE.BoxGeometry(0.19, 0.075, 0.098));
  const bootToeGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 8));
  const bootSoleGeo = trackGeo(new THREE.BoxGeometry(0.205, 0.024, 0.104));

  // Hats: curved woven caping (Lathe) & visored sailor cap
  const capingPoints = [
    new THREE.Vector2(0.005, 0.165),
    new THREE.Vector2(0.09, 0.13),
    new THREE.Vector2(0.21, 0.06),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.305, -0.014),
    new THREE.Vector2(0.15, 0.055),
    new THREE.Vector2(0.01, 0.12),
  ];
  const capingGeo = trackGeo(new THREE.LatheGeometry(capingPoints, 20));
  const capingRimGeo = trackGeo(new THREE.TorusGeometry(0.312, 0.011, 6, 20));
  const capingStrapGeo = trackGeo(new THREE.TorusGeometry(0.115, 0.006, 6, 14, Math.PI));

  const capCrownGeo = trackGeo(new THREE.CylinderGeometry(0.138, 0.128, 0.082, 16));
  const capBandGeo = trackGeo(new THREE.CylinderGeometry(0.132, 0.132, 0.028, 16));
  const capVisorGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.145, 0.016, 12, 1, false, -Math.PI * 0.38, Math.PI * 0.76));

  // Shared common materials
  const matHair = makeMat(0x231f20, 0.9);
  const matEye = makeMat(0x18181b, 0.35);
  const matMouth = makeMat(0x7c4a38, 0.85);
  const matBelt = makeMat(0x2b211b, 0.85);
  const matBuckle = makeMat(0xd4a64a, 0.4, 0.55);
  const matBoot = makeMat(0x1b2430, 0.65);
  const matBootSole = makeMat(0x475569, 0.85);
  const matCaping = makeMat(0xd9c282, 0.88);
  const matCapingRim = makeMat(0x7c5a2c, 0.9);
  const matCapBand = makeMat(0x0f172a, 0.7);
  const matCollarWhite = makeMat(0xf1efe7, 0.85);

  const buildFigure = (spec: HeroCrewSpec): HeroCrewHandle => {
    const root = new THREE.Group();
    const skinMat = makeMat(spec.skinColor ?? 0xc68b63, 0.78);
    const shirtMat = makeMat(spec.shirtColor, 0.84);
    const pantsMat = makeMat(spec.pantsColor ?? 0x263241, 0.88);
    const vestMat = spec.vestColor ? makeMat(spec.vestColor, 0.82) : null;
    const hatMat = makeMat(spec.hatColor ?? 0x1e3a5f, 0.78);

    // Helper: create an articulated 2-segment leg anchored at hip (facing +X)
    const buildLeg = (
      sideZ: number,
      thighRotZ: number,
      kneeRotZ: number,
    ) => {
      const hip = new THREE.Group();
      hip.position.set(0, 0.78, sideZ);

      const hipCap = new THREE.Mesh(hipJointGeo, pantsMat);
      hip.add(hipCap);

      const thighPivot = new THREE.Group();
      thighPivot.rotation.z = thighRotZ;
      hip.add(thighPivot);

      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.y = -0.19;
      thighPivot.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.38;
      knee.rotation.z = kneeRotZ;
      thighPivot.add(knee);

      const kneeCap = new THREE.Mesh(kneeGeo, pantsMat);
      knee.add(kneeCap);

      const shin = new THREE.Mesh(shinGeo, pantsMat);
      shin.position.y = -0.18;
      knee.add(shin);

      // Rubber fishing deck boot
      const bootCuff = new THREE.Mesh(bootCuffGeo, matBoot);
      bootCuff.position.y = -0.28;
      knee.add(bootCuff);

      const bootFoot = new THREE.Mesh(bootFootGeo, matBoot);
      bootFoot.position.set(0.038, -0.365, 0);
      knee.add(bootFoot);

      const bootToe = new THREE.Mesh(bootToeGeo, matBoot);
      bootToe.scale.set(1.15, 0.75, 1.0);
      bootToe.position.set(0.125, -0.37, 0);
      knee.add(bootToe);

      const bootSole = new THREE.Mesh(bootSoleGeo, matBootSole);
      bootSole.position.set(0.042, -0.405, 0);
      knee.add(bootSole);

      return hip;
    };

    // Helper: create an articulated 2-segment arm anchored at shoulder
    const buildArm = (
      sideZ: number,
      upperRot: [number, number, number],
      elbowRotZ: number,
      shortSleeve: boolean,
    ) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(0, 0.44, sideZ);

      const cap = new THREE.Mesh(shoulderGeo, shirtMat);
      shoulder.add(cap);

      const upperPivot = new THREE.Group();
      upperPivot.rotation.set(upperRot[0], upperRot[1], upperRot[2]);
      shoulder.add(upperPivot);

      const upper = new THREE.Mesh(upperArmGeo, shirtMat);
      upper.position.y = -0.125;
      upperPivot.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.25;
      elbow.rotation.z = elbowRotZ;
      upperPivot.add(elbow);

      const elbowMat = shortSleeve ? skinMat : shirtMat;
      const elbowCap = new THREE.Mesh(elbowGeo, elbowMat);
      elbow.add(elbowCap);

      const forearm = new THREE.Mesh(forearmGeo, shortSleeve ? skinMat : shirtMat);
      forearm.position.y = -0.12;
      elbow.add(forearm);

      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.scale.set(1.05, 1.15, 0.85);
      hand.position.y = -0.255;
      elbow.add(hand);

      return { shoulder, upperPivot, elbow };
    };

    // 1. Lower Body (Legs + Pelvis)
    const isSeated = spec.pose === "sit-rest";
    const bodyBaseY = isSeated ? 0.14 : 0.82;

    if (isSeated) {
      // Seated thighs extend forward (+X), knees bent ~84 deg downward onto deck
      const leftLeg = buildLeg(-0.105, Math.PI * 0.44, -Math.PI * 0.46);
      const rightLeg = buildLeg(0.105, Math.PI * 0.48, -Math.PI * 0.49);
      leftLeg.position.y = 0.08;
      rightLeg.position.y = 0.08;
      root.add(leftLeg, rightLeg);
    } else {
      // Natural slightly relaxed standing stance
      const leftLeg = buildLeg(-0.105, 0.05, -0.05);
      const rightLeg = buildLeg(0.105, -0.06, 0.04);
      root.add(leftLeg, rightLeg);
    }

    // 2. Upper Body Group (for subtle breathing / swaying animation)
    const upperBody = new THREE.Group();
    upperBody.position.y = bodyBaseY;
    if (isSeated) {
      upperBody.rotation.z = -0.07; // slight natural forward lean while sitting
    }
    root.add(upperBody);

    const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
    pelvis.scale.set(0.88, 1, 1.12);
    pelvis.position.y = 0.02;
    upperBody.add(pelvis);

    const belt = new THREE.Mesh(beltGeo, matBelt);
    belt.scale.set(0.9, 1, 1.14);
    belt.position.y = 0.095;
    upperBody.add(belt);

    const buckle = new THREE.Mesh(buckleGeo, matBuckle);
    buckle.position.set(0.136, 0.095, 0);
    upperBody.add(buckle);

    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.scale.set(0.84, 1, 1.18);
    torso.position.y = 0.31;
    upperBody.add(torso);

    if (vestMat) {
      const vest = new THREE.Mesh(vestPanelGeo, vestMat);
      vest.scale.set(0.86, 1, 1.2);
      vest.position.y = 0.305;
      upperBody.add(vest);
    } else {
      // Subtle buttoned shirt placket on front (+X)
      const placket = new THREE.Mesh(placketGeo, matCollarWhite);
      placket.position.set(0.135, 0.31, 0);
      upperBody.add(placket);
    }

    const collar = new THREE.Mesh(collarGeo, vestMat ? shirtMat : matCollarWhite);
    collar.scale.set(0.92, 1, 1.08);
    collar.position.y = 0.535;
    upperBody.add(collar);

    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.585;
    upperBody.add(neck);

    // 3. Articulated Arms per Pose
    let animatedArm: THREE.Group | null = null;
    if (spec.pose === "bow-spotter") {
      // Left arm relaxed at side; right arm raised pointing ahead (+X) toward harbor
      const leftArm = buildArm(-0.225, [0.14, 0, -0.08], 0.28, true);
      const rightArm = buildArm(0.225, [-0.18, 0.12, 1.72], 0.34, true);
      upperBody.add(leftArm.shoulder, rightArm.shoulder);
      animatedArm = rightArm.upperPivot;
    } else if (spec.pose === "sit-rest") {
      // Both forearms resting naturally toward knees
      const leftArm = buildArm(-0.22, [0.18, 0, 0.52], 0.55, false);
      const rightArm = buildArm(0.22, [-0.18, 0, 0.46], 0.62, false);
      upperBody.add(leftArm.shoulder, rightArm.shoulder);
    } else {
      // Standing watch: relaxed asymmetric crew posture
      const leftArm = buildArm(-0.225, [0.12, 0, -0.05], 0.25, true);
      const rightArm = buildArm(0.225, [-0.12, 0, 0.28], 0.65, true);
      upperBody.add(leftArm.shoulder, rightArm.shoulder);
      animatedArm = rightArm.upperPivot;
    }

    // 4. Head, Face, Hair & Hat (facing +X)
    const headGroup = new THREE.Group();
    headGroup.position.set(0.01, 0.72, 0);
    upperBody.add(headGroup);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.scale.set(0.96, 1.08, 0.92);
    headGroup.add(head);

    // Ears
    [-0.115, 0.115].forEach((ez) => {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.65, 1.1, 0.7);
      ear.position.set(-0.01, -0.005, ez);
      headGroup.add(ear);
    });

    // Hair around back & sides
    const hair = new THREE.Mesh(hairBackGeo, matHair);
    hair.scale.set(0.98, 1.06, 0.95);
    hair.position.set(-0.015, 0.015, 0);
    headGroup.add(hair);

    // Eyes & eyebrows on +X face
    [-0.042, 0.042].forEach((ez) => {
      const eye = new THREE.Mesh(eyeGeo, matEye);
      eye.position.set(0.112, 0.018, ez);
      headGroup.add(eye);

      const brow = new THREE.Mesh(browGeo, matHair);
      brow.position.set(0.114, 0.044, ez);
      headGroup.add(brow);
    });

    // Nose
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.rotation.z = -Math.PI * 0.45;
    nose.position.set(0.128, -0.006, 0);
    headGroup.add(nose);

    // Mustache or warm mouth
    if (spec.mustache) {
      const stache = new THREE.Mesh(mustacheGeo, matHair);
      stache.position.set(0.116, -0.036, 0);
      headGroup.add(stache);
    } else {
      const mouth = new THREE.Mesh(mouthGeo, matMouth);
      mouth.position.set(0.112, -0.042, 0);
      headGroup.add(mouth);
    }

    // Hat
    if (spec.hatType === "caping") {
      const caping = new THREE.Mesh(capingGeo, matCaping);
      caping.position.set(-0.005, 0.075, 0);
      caping.rotation.z = 0.06;
      headGroup.add(caping);

      const rim = new THREE.Mesh(capingRimGeo, matCapingRim);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.y = -0.06;
      rim.position.set(-0.005, 0.075, 0);
      headGroup.add(rim);

      // Chin strap under jaw
      const strap = new THREE.Mesh(capingStrapGeo, matCapingRim);
      strap.rotation.y = Math.PI / 2;
      strap.rotation.z = Math.PI;
      strap.position.set(0.015, 0.01, 0);
      headGroup.add(strap);
    } else {
      const crown = new THREE.Mesh(capCrownGeo, hatMat);
      crown.position.set(-0.005, 0.115, 0);
      crown.rotation.z = 0.08;
      headGroup.add(crown);

      const band = new THREE.Mesh(capBandGeo, matCapBand);
      band.position.set(-0.002, 0.08, 0);
      band.rotation.z = 0.08;
      headGroup.add(band);

      // Visor jutting forward (+X)
      const visor = new THREE.Mesh(capVisorGeo, matCapBand);
      visor.rotation.y = -Math.PI / 2;
      visor.position.set(0.078, 0.068, 0);
      visor.rotation.z = -0.14;
      headGroup.add(visor);
    }

    root.position.set(spec.x, spec.y, spec.z);
    root.rotation.y = spec.ry;
    root.scale.setScalar(0.95);

    const phase = spec.phase ?? 0;
    const baseArmZ = animatedArm ? animatedArm.rotation.z : 0;

    return {
      group: root,
      update(elapsed: number) {
        // Subtle natural breathing & lookout head motion
        headGroup.rotation.y = Math.sin(elapsed * 0.75 + phase) * 0.14;
        headGroup.rotation.z = Math.sin(elapsed * 0.55 + phase) * 0.03;
        if (animatedArm) {
          animatedArm.rotation.z =
            baseArmZ + Math.sin(elapsed * 1.1 + phase) * 0.045;
        }
      },
    };
  };

  return { buildFigure };
}
