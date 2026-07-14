import * as THREE from 'three';
import { palette } from './palette.js';

// Stylized Moroccan architecture: everything flat-shaded, silhouette-first.
// The pavilion facade sits at the back (z = -12), the pink wall runs down
// the right side (x = 9), and the courtyard opens toward +z.

const ARCH = { halfOpen: 1.22, radius: 1.35, springY: 2.77, alpha: 0.4363 }; // 25° horseshoe

function addHorseshoeHole(shape, cx, scale = 1) {
  const a = ARCH.halfOpen * scale;
  const R = ARCH.radius * scale;
  const hc = ARCH.springY * scale;
  const al = ARCH.alpha;
  const hole = new THREE.Path();
  hole.moveTo(cx - a, 0);
  hole.lineTo(cx - a, hc - R * Math.sin(al));
  hole.absarc(cx, hc, R, Math.PI + al, -al, true);
  hole.lineTo(cx + a, hc - R * Math.sin(al));
  hole.lineTo(cx + a, 0);
  hole.closePath();
  shape.holes.push(hole);
}

function wallWithArches(width, height, thickness, archXs, faceColor, sideColor, archScale = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  for (const cx of archXs) addHorseshoeHole(shape, cx, archScale);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  const mats = [
    new THREE.MeshBasicMaterial({ color: faceColor }),
    new THREE.MeshBasicMaterial({ color: sideColor }),
  ];
  return new THREE.Mesh(geo, mats);
}

function dentilTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 16;
  const ctx = c.getContext('2d');
  ctx.fillStyle = palette.cornice;
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillStyle = palette.corniceDark;
  ctx.fillRect(8, 4, 16, 8);
  ctx.fillRect(40, 4, 16, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(24, 1);
  return tex;
}

function roofTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = palette.redRoof;
  ctx.fillRect(0, 0, 256, 256);
  // rows of scalloped tiles in a darker red
  ctx.fillStyle = palette.redRoofDark;
  const rowH = 24;
  for (let row = 0; row < 256 / rowH + 1; row++) {
    const off = row % 2 === 0 ? 0 : 14;
    for (let x = -1; x < 10; x++) {
      ctx.beginPath();
      ctx.arc(x * 28 + off, row * rowH + 18, 12, 0, Math.PI, false);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createMinaret() {
  const g = new THREE.Group();

  // striped shaft
  const stripeCanvas = document.createElement('canvas');
  stripeCanvas.width = 32;
  stripeCanvas.height = 128;
  const sctx = stripeCanvas.getContext('2d');
  sctx.fillStyle = palette.minaretShaft;
  sctx.fillRect(0, 0, 32, 128);
  sctx.fillStyle = palette.minaretStripe;
  for (const y of [18, 44, 70, 96]) sctx.fillRect(0, y, 32, 7);
  const stripeTex = new THREE.CanvasTexture(stripeCanvas);
  stripeTex.colorSpace = THREE.SRGBColorSpace;

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.8, 9, 18),
    new THREE.MeshBasicMaterial({ map: stripeTex })
  );
  shaft.position.y = 9.5;
  g.add(shaft);

  // gold dentil ring below the cap
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.45, 18),
    new THREE.MeshBasicMaterial({ map: dentilTexture() })
  );
  ring.position.y = 14.2;
  g.add(ring);

  // green drum cap with dark band and shallow dome
  const capMat = new THREE.MeshBasicMaterial({ color: palette.minaretCap });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.6, 18), capMat);
  cap.position.y = 15.2;
  g.add(cap);
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(1.07, 1.07, 0.3, 18),
    new THREE.MeshBasicMaterial({ color: palette.minaretCapDark })
  );
  band.position.y = 15.75;
  g.add(band);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 10), capMat);
  dome.scale.y = 0.5;
  dome.position.y = 16;
  g.add(dome);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshBasicMaterial({ color: palette.goldPale })
  );
  finial.position.y = 16.6;
  g.add(finial);

  // red spire with its little ball
  const spireMat = new THREE.MeshBasicMaterial({ color: palette.spireRed });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), spireMat);
  spire.position.y = 18;
  g.add(spire);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), spireMat);
  ball.position.y = 19.3;
  g.add(ball);

  // the crossing antenna lines — the painting's oddest, most charming detail
  const antennaMat = new THREE.MeshBasicMaterial({ color: palette.antennaBlue });
  const antennaDefs = [
    { len: 5.5, y: 18.6, rz: 1.35, ry: 0.2 },
    { len: 4.5, y: 19.1, rz: 1.2, ry: -0.3 },
    { len: 3.5, y: 19.5, rz: 1.45, ry: 0.6 },
  ];
  for (const def of antennaDefs) {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, def.len, 6), antennaMat);
    line.position.y = def.y;
    line.rotation.z = def.rz;
    line.rotation.y = def.ry;
    g.add(line);
  }

  return g;
}

function latticeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = palette.creamDark;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = palette.cream;
  const n = 8;
  const cell = 128 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      ctx.fillRect(i * cell + 2, j * cell + 2, cell - 4, cell - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function column(radius, height, shaftColor, capColor) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.08, height, 16),
    new THREE.MeshBasicMaterial({ color: shaftColor })
  );
  shaft.position.y = height / 2;
  g.add(shaft);
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3, radius * 1.6, radius * 3),
    new THREE.MeshBasicMaterial({ color: capColor })
  );
  cap.position.y = height + radius * 0.8;
  g.add(cap);
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.2, radius * 1.1, radius * 3.2),
    new THREE.MeshBasicMaterial({ color: capColor })
  );
  base.position.y = radius * 0.55;
  g.add(base);
  return g;
}

function vase(height, color) {
  const pts = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // belly curve with a narrow neck and flared lip
    const r =
      0.16 +
      0.2 * Math.sin(t * Math.PI) -
      0.12 * Math.max(0, t - 0.72) * 4 +
      0.1 * Math.max(0, t - 0.92) * 8;
    pts.push(new THREE.Vector2(Math.max(0.045, r), t * height));
  }
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 20),
    new THREE.MeshBasicMaterial({ color })
  );
  return mesh;
}

export function createArchitecture() {
  const group = new THREE.Group();

  // ---------- pavilion facade ----------
  const facadeW = 16;
  const facadeH = 7.2;
  const facade = wallWithArches(
    facadeW, facadeH, 0.5,
    [-4.6, 0, 4.6],
    palette.cream, palette.creamShadow
  );
  facade.position.set(-5, 0, -12);
  group.add(facade);

  // slender columns at the arch jambs, standing just proud of the wall
  for (const cx of [-4.6, 0, 4.6]) {
    for (const side of [-1, 1]) {
      const col = column(0.13, ARCH.springY - ARCH.radius * Math.sin(ARCH.alpha), palette.cream, palette.cornice);
      col.position.set(-5 + cx + side * (ARCH.halfOpen + 0.16), 0, -11.28);
      group.add(col);
    }
  }

  // pink-mauve band above the arches
  const bandMesh = new THREE.Mesh(
    new THREE.BoxGeometry(facadeW + 0.1, 0.9, 0.12),
    new THREE.MeshBasicMaterial({ color: palette.facadeBand })
  );
  bandMesh.position.set(-5, 4.7, -11.46);
  group.add(bandMesh);

  // orange cornice band with a thin gold trim
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(facadeW + 0.9, 0.55, 1.1),
    new THREE.MeshBasicMaterial({ color: palette.cornice })
  );
  cornice.position.set(-5, facadeH + 0.27, -11.7);
  group.add(cornice);
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(facadeW + 0.6, 0.14, 0.25),
    new THREE.MeshBasicMaterial({ color: palette.goldPale })
  );
  trim.position.set(-5, facadeH - 0.07, -11.38);
  group.add(trim);

  // dentil strip under the cornice
  const dentils = new THREE.Mesh(
    new THREE.PlaneGeometry(facadeW + 0.6, 0.3),
    new THREE.MeshBasicMaterial({ map: dentilTexture() })
  );
  dentils.position.set(-5, facadeH - 0.32, -11.42);
  group.add(dentils);

  // minaret rising behind the pavilion, right of center
  const minaret = createMinaret();
  minaret.position.set(-1.5, 0, -15);
  group.add(minaret);

  // upper-story lattice windows (mashrabiya screens)
  const lattice = latticeTexture();
  for (const cx of [-4.6, 0, 4.6]) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.3),
      new THREE.MeshBasicMaterial({ map: lattice })
    );
    win.position.set(-5 + cx, 5.9, -11.44);
    group.add(win);
  }

  // ---------- interior behind the arches ----------
  const interior = new THREE.Group();
  const roomD = 4.2;
  const backZ = -12.5 - roomD;

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(facadeW, facadeH),
    new THREE.MeshBasicMaterial({ color: palette.interiorShade })
  );
  backWall.position.set(-5, facadeH / 2, backZ);
  interior.add(backWall);

  const interiorFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(facadeW, roomD + 0.5),
    new THREE.MeshBasicMaterial({ color: palette.interiorFloor })
  );
  interiorFloor.rotation.x = -Math.PI / 2;
  interiorFloor.position.set(-5, 0.01, backZ + roomD / 2);
  interior.add(interiorFloor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(facadeW, roomD + 0.5),
    new THREE.MeshBasicMaterial({ color: palette.creamShadow, side: THREE.DoubleSide })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(-5, facadeH - 0.01, backZ + roomD / 2);
  interior.add(ceiling);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(
      new THREE.PlaneGeometry(roomD + 0.5, facadeH),
      new THREE.MeshBasicMaterial({ color: palette.creamDark, side: THREE.DoubleSide })
    );
    sideWall.rotation.y = -side * Math.PI / 2;
    sideWall.position.set(-5 + side * facadeW / 2, facadeH / 2, backZ + roomD / 2);
    interior.add(sideWall);
  }

  // colored doorways glimpsed through each arch (teal, blue, mustard)
  const doorColors = [palette.doorTeal, palette.doorBlue, palette.doorMustard];
  [-4.6, 0, 4.6].forEach((cx, i) => {
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 3.1),
      new THREE.MeshBasicMaterial({ color: doorColors[i] })
    );
    door.position.set(-5 + cx, 1.55, backZ + 0.03);
    interior.add(door);
    const frame = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 3.5),
      new THREE.MeshBasicMaterial({ color: palette.creamDark })
    );
    frame.position.set(-5 + cx, 1.75, backZ + 0.02);
    interior.add(frame);
  });
  group.add(interior);

  // ---------- layered arch silhouettes, left of the pavilion ----------
  // the painting stacks flat arch shapes in muted blues for depth
  const silhouetteColors = ['#5a63c9', '#7d86dd', '#3c46b3'];
  silhouetteColors.forEach((color, i) => {
    const s = wallWithArches(3.4, 5.4 - i * 0.5, 0.18, [0], color, color, 0.85);
    s.position.set(-14.5 - i * 1.3, 0, -11 + i * 1.7);
    s.rotation.y = 0.25 + i * 0.12;
    group.add(s);
  });

  // ---------- pink wall along the right side ----------
  const pinkLen = 16;
  const pinkH = 5.2;
  const pink = wallWithArches(pinkLen, pinkH, 0.4, [-2], palette.pinkWall, palette.pinkWallShade, 1.05);
  pink.rotation.y = -Math.PI / 2; // extrudes toward +x
  pink.position.set(9, 0, -13 + pinkLen / 2 - 8 + 8); // front face at x=9
  // after rotation, shape's local +x runs along -z; recenter so wall spans z in [-13, 3]
  pink.position.set(9, 0, -5);
  group.add(pink);

  // red-tiled shed roof over the gate wall, sloping down away from the courtyard
  const roofLen = 4.8; // covers only the stretch nearest the pavilion — the arch and the peacock stay in the open
  const roofW = 3.4;
  const roofTilt = 0.24;
  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(roofW, roofLen),
    new THREE.MeshBasicMaterial({ map: roofTileTexture(), side: THREE.DoubleSide })
  );
  roof.rotation.order = 'ZYX';
  roof.rotation.set(-Math.PI / 2, 0, -roofTilt); // lie flat, then tilt: courtyard edge high
  roof.position.set(9.15, 6.15, -10.8);
  group.add(roof);

  // gold fascia along the low eave and dark ridge along the high edge
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.3, roofLen + 0.3),
    new THREE.MeshBasicMaterial({ color: palette.cornice })
  );
  fascia.position.set(9.15 + Math.cos(roofTilt) * roofW / 2, 6.15 - Math.sin(roofTilt) * roofW / 2, -10.8);
  group.add(fascia);
  const ridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.24, roofLen + 0.3),
    new THREE.MeshBasicMaterial({ color: palette.redRoofDark })
  );
  ridge.position.set(9.15 - Math.cos(roofTilt) * roofW / 2, 6.15 + Math.sin(roofTilt) * roofW / 2, -10.8);
  group.add(ridge);

  // ---------- freestanding teal column, front-left ----------
  const teal = column(0.34, 3.7, palette.tealColumn, palette.tealColumnDark);
  teal.position.set(-11.5, 0, -3);
  group.add(teal);

  // gold ring near the column's base, as in the artwork
  const goldRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.18, 16),
    new THREE.MeshBasicMaterial({ color: palette.goldPale })
  );
  goldRing.position.set(-11.5, 0.85, -3);
  group.add(goldRing);

  // white slab atop the teal column (it carries nothing — pure sculpture)
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.22, 1.5),
    new THREE.MeshBasicMaterial({ color: palette.white })
  );
  slab.position.set(-11.5, 4.35, -3);
  group.add(slab);

  // ---------- white vases near the pavilion ----------
  const v1 = vase(1.35, palette.white);
  v1.position.set(-4.4, 0.02, -8.4);
  group.add(v1);
  const v2 = vase(0.9, palette.vaseShadow);
  v2.position.set(-3.3, 0.02, -8.0);
  group.add(v2);

  return group;
}
