import * as THREE from 'three';
import { palette } from './palette.js';

// The tree grows from behind the pink wall and leans over the courtyard,
// scattering flat two-tone leaves. A few leaves drift down perpetually.

function leafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.16, 0.12, 0, 0.42);
  shape.quadraticCurveTo(-0.16, 0.12, 0, 0);
  return new THREE.ShapeGeometry(shape);
}

const LEAF_COLORS = [
  palette.leafSage,
  palette.leafCream,
  palette.leafGold,
  palette.leafSage,
  palette.leafBlue,
];

export function createTree() {
  const group = new THREE.Group();
  const rng = (() => {
    let s = 77;
    return () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  })();

  // trunk: rises in front of the gate wall, leaning over the courtyard
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(7.6, 0, -7.6),
    new THREE.Vector3(7.5, 2.4, -7.3),
    new THREE.Vector3(7.0, 4.6, -6.8),
    new THREE.Vector3(5.9, 6.4, -6.0),
    new THREE.Vector3(4.4, 7.4, -5.0),
  ]);
  const trunkMat = new THREE.MeshBasicMaterial({ color: palette.trunk });
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 24, 0.26, 8), trunkMat);
  group.add(trunk);

  // root flare
  const root = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.5, 0.7, 8),
    new THREE.MeshBasicMaterial({ color: palette.trunkDark })
  );
  root.position.set(7.6, 0.35, -7.6);
  group.add(root);

  // branches forking off the upper trunk — one reaches back across the gate
  const branchDefs = [
    { from: 0.55, to: new THREE.Vector3(9.4, 7.2, -8.8), mid: new THREE.Vector3(8.2, 6.2, -7.6) },
    { from: 0.7, to: new THREE.Vector3(4.8, 8.9, -6.6), mid: new THREE.Vector3(5.6, 7.8, -6.2) },
    { from: 0.85, to: new THREE.Vector3(2.6, 8.0, -4.4), mid: new THREE.Vector3(3.6, 7.8, -4.8) },
    { from: 0.95, to: new THREE.Vector3(3.2, 6.2, -3.8), mid: new THREE.Vector3(3.8, 7.0, -4.4) },
  ];
  const branchTips = [];
  for (const def of branchDefs) {
    const start = trunkCurve.getPoint(def.from);
    const curve = new THREE.CatmullRomCurve3([start, def.mid, def.to]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.09, 6), trunkMat);
    group.add(branch);
    branchTips.push(def.to);
    // an extra leaf point midway along each branch
    branchTips.push(curve.getPoint(0.6));
  }
  branchTips.push(trunkCurve.getPoint(1.0));

  // leaf clusters at branch tips — the canopy sways as one group
  const canopy = new THREE.Group();
  const leafGeo = leafGeometry();
  const leafMats = LEAF_COLORS.map(
    (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
  );
  for (const tip of branchTips) {
    const n = 12 + Math.floor(rng() * 7);
    for (let i = 0; i < n; i++) {
      const leaf = new THREE.Mesh(leafGeo, leafMats[Math.floor(rng() * leafMats.length)]);
      const spread = 1.1;
      leaf.position.set(
        tip.x + (rng() - 0.5) * spread * 2,
        tip.y + (rng() - 0.5) * spread,
        tip.z + (rng() - 0.5) * spread * 2
      );
      leaf.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      const s = 1.1 + rng() * 1.3;
      leaf.scale.set(s, s, s);
      canopy.add(leaf);
    }
  }
  // pale star flowers scattered through the canopy (the tree blooms)
  const flowerShape = new THREE.Shape();
  const pts = 5;
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? 0.16 : 0.065;
    const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) flowerShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else flowerShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  flowerShape.closePath();
  const flowerGeo = new THREE.ShapeGeometry(flowerShape);
  const flowerMats = [
    new THREE.MeshBasicMaterial({ color: palette.leafCream, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: palette.white, side: THREE.DoubleSide }),
  ];
  for (const tip of branchTips) {
    const n = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const flower = new THREE.Mesh(flowerGeo, flowerMats[Math.floor(rng() * 2)]);
      flower.position.set(
        tip.x + (rng() - 0.5) * 1.8,
        tip.y + (rng() - 0.5) * 0.9,
        tip.z + (rng() - 0.5) * 1.8
      );
      flower.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      const s = 1 + rng() * 0.9;
      flower.scale.set(s, s, s);
      canopy.add(flower);
    }
  }

  group.add(canopy);

  // falling leaves: drifting down near the wall and the peacock's tail
  const falling = [];
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMats[Math.floor(rng() * leafMats.length)]);
    const s = 0.9 + rng() * 0.8;
    leaf.scale.set(s, s, s);
    leaf.userData = {
      x0: 5.2 + rng() * 3.6,
      z0: -5.5 + rng() * 5.5,
      phase: rng() * Math.PI * 2,
      speed: 0.16 + rng() * 0.14,
      top: 6.8 + rng() * 1.6,
    };
    falling.push(leaf);
    group.add(leaf);
  }

  function animate(t) {
    canopy.rotation.z = Math.sin(t * 0.5) * 0.015;
    canopy.rotation.x = Math.cos(t * 0.35) * 0.012;
    for (const leaf of falling) {
      const u = leaf.userData;
      const cycle = (t * u.speed + u.phase) % 1.4;
      const fall = cycle / 1.4; // 0 at top, 1 at ground
      leaf.position.set(
        u.x0 + Math.sin(t * 1.3 + u.phase) * 0.5,
        u.top * (1 - fall) + 0.15,
        u.z0 + Math.cos(t * 0.9 + u.phase) * 0.4
      );
      leaf.rotation.x = t * 1.7 + u.phase;
      leaf.rotation.y = t * 1.1 + u.phase * 2;
      // fade near the ground so the loop restart isn't a pop
      const mat = leaf.material;
      void mat; // shared materials — keep opaque; smallness hides the loop
    }
  }

  return { group, animate };
}
