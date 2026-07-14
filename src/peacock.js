import * as THREE from 'three';
import { palette } from './palette.js';

// The peacock perches on the pink wall; its tail is a flowing ribbon mesh
// that cascades down the wall, spreads across the floor, and fragments
// into mosaic shards — the painting's signature moment.

function rngFactory(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// ---------- tail texture: scalloped feathers with gold eyes, dissolving ----------
function tailTexture() {
  const W = 1024;
  const H = 2048;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const rand = rngFactory(4242);

  const rowH = 88;
  const scallopR = 60;
  const cols = Math.ceil(W / (scallopR * 1.6)) + 1;

  // feather scales, top (root) to bottom (tip); lower rows overlap upper
  for (let row = 0; row * rowH < H; row++) {
    const y = row * rowH + scallopR;
    const rowColor = row % 2 === 0 ? palette.tailTeal : palette.tailMint;
    for (let i = 0; i < cols; i++) {
      const x = i * scallopR * 1.6 + (row % 2 === 0 ? 0 : scallopR * 0.8);
      ctx.fillStyle = rowColor;
      ctx.beginPath();
      ctx.arc(x, y, scallopR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 90, 110, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, scallopR, 0, Math.PI, false);
      ctx.stroke();

      // gold eye spots, more frequent toward the tip
      const tipness = (row * rowH) / H;
      if (tipness > 0.18 && rand() < 0.16 + tipness * 0.3) {
        ctx.fillStyle = palette.tailGold;
        ctx.beginPath();
        ctx.arc(x, y - 8, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.doorTeal;
        ctx.beginPath();
        ctx.arc(x, y - 8, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.cobalt;
        ctx.beginPath();
        ctx.arc(x, y - 8, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // dissolve: punch out growing voids toward the tip
  ctx.globalCompositeOperation = 'destination-out';
  const dissolveStart = 0.6;
  for (let i = 0; i < 900; i++) {
    const v = dissolveStart + rand() * (1 - dissolveStart);
    const strength = (v - dissolveStart) / (1 - dissolveStart); // 0..1
    if (rand() > strength * 1.35) continue;
    const x = rand() * W;
    const y = v * H;
    const r = 14 + rand() * 60 * strength;
    ctx.beginPath();
    const sides = 3 + Math.floor(rand() * 3);
    const rot = rand() * Math.PI * 2;
    for (let k = 0; k < sides; k++) {
      const a = rot + (k / sides) * Math.PI * 2;
      const rr = r * (0.6 + rand() * 0.7);
      if (k === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }
  // hard ragged cut near the very end so the ribbon doesn't end in a straight line
  for (let x = 0; x < W; x += 30) {
    const yCut = H * (0.93 + rand() * 0.07);
    ctx.fillRect(x, yCut, 30, H - yCut);
  }
  ctx.globalCompositeOperation = 'source-over';

  // re-scatter isolated shards over the dissolved zone
  for (let i = 0; i < 260; i++) {
    const v = 0.68 + rand() * 0.32;
    const x = rand() * W;
    const y = v * H;
    const r = 8 + rand() * 22;
    ctx.fillStyle = rand() < 0.45 ? palette.tailGold : rand() < 0.75 ? palette.tailTeal : palette.tailMint;
    ctx.beginPath();
    const sides = 3 + Math.floor(rand() * 2);
    const rot = rand() * Math.PI * 2;
    for (let k = 0; k < sides; k++) {
      const a = rot + (k / sides) * Math.PI * 2;
      const rr = r * (0.6 + rand() * 0.7);
      if (k === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- tail ribbon geometry draped along a spine curve ----------
function buildTail() {
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(8.55, 5.35, -5.2),
    new THREE.Vector3(8.35, 4.0, -3.7),
    new THREE.Vector3(7.9, 2.5, -1.8),
    new THREE.Vector3(7.0, 1.1, 0.6),
    new THREE.Vector3(5.6, 0.3, 2.8),
    new THREE.Vector3(4.4, 0.08, 4.6),
    new THREE.Vector3(3.4, 0.06, 6.0),
  ]);

  const widthSegs = 16;
  const lengthSegs = 90;
  const geo = new THREE.PlaneGeometry(1, 1, widthSegs, lengthSegs);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  const up = new THREE.Vector3(0, 1, 0);
  const base = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i) - 0.5; // -0.5 .. 0.5 across
    const t = 1 - uv.getY(i); // 0 at root (top of texture), 1 at tip

    const p = spine.getPoint(t);
    const tangent = spine.getTangent(t);
    const side = new THREE.Vector3().crossVectors(tangent, up);
    if (side.lengthSq() < 0.01) side.set(0, 0, 1);
    side.normalize();

    const width = 0.7 + 6.2 * Math.pow(t, 1.35);
    const droop = 0.5 * Math.max(0, 1 - t * 1.6); // edges sag while airborne
    const x = p.x + side.x * u * width;
    const z = p.z + side.z * u * width;
    let y = p.y - droop * Math.pow(Math.abs(u) * 2, 2) * 0.6;
    y = Math.max(y, 0.045);

    pos.setXYZ(i, x, y, z);
    base[i * 3] = x;
    base[i * 3 + 1] = y;
    base[i * 3 + 2] = z;
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      map: tailTexture(),
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  mesh.renderOrder = 2;
  return { mesh, base, geo, uv };
}

// ---------- the bird itself ----------
function buildBird() {
  const bird = new THREE.Group();
  const bodyMat = new THREE.MeshBasicMaterial({ color: palette.peacockBody });
  const neckMat = new THREE.MeshBasicMaterial({ color: palette.peacockNeck });

  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bodyMat);
  body.scale.set(0.38, 0.44, 0.6);
  body.position.set(0, 0.44, 0);
  bird.add(body);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.55, -0.3),
    new THREE.Vector3(0, 1.05, -0.6),
    new THREE.Vector3(0, 1.55, -0.62),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.11, 8), neckMat);
  bird.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), neckMat);
  head.position.set(0, 1.62, -0.62);
  bird.add(head);

  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.24, 8),
    new THREE.MeshBasicMaterial({ color: palette.beak })
  );
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 1.58, -0.86);
  bird.add(beak);

  // crest: three fanned pins with dots
  const crestMat = new THREE.MeshBasicMaterial({ color: palette.tailGold });
  for (let i = -1; i <= 1; i++) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 4), neckMat);
    pin.position.set(i * 0.07, 1.86, -0.6);
    pin.rotation.z = -i * 0.35;
    bird.add(pin);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), crestMat);
    dot.position.set(i * 0.12, 2.0, -0.6);
    bird.add(dot);
  }

  // legs down to the wall top
  const legMat = new THREE.MeshBasicMaterial({ color: palette.trunkDark });
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), legMat);
    leg.position.set(side * 0.12, 0.1, 0.05);
    bird.add(leg);
  }

  return bird;
}

// ---------- shards on the floor beyond the tail's end ----------
function buildFloorShards() {
  const group = new THREE.Group();
  const rand = rngFactory(999);
  const colors = [palette.tailGold, palette.tailTeal, palette.tailMint, palette.gold];
  const mats = colors.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 60; i++) {
    const shape = new THREE.Shape();
    const r = 0.06 + rand() * 0.16;
    const sides = 3 + Math.floor(rand() * 2);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const rr = r * (0.6 + rand() * 0.8);
      if (k === 0) shape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else shape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    shape.closePath();
    const shard = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats[Math.floor(rand() * mats.length)]);
    // fan outward from where the tail lands
    const spread = rand();
    const angle = -0.4 + rand() * 1.9;
    const dist = 1.5 + spread * 5.5;
    shard.position.set(
      4.2 - Math.cos(angle) * dist * 0.9,
      0.035,
      5.0 + Math.sin(angle) * dist * 0.7
    );
    shard.rotation.x = -Math.PI / 2;
    shard.rotation.z = rand() * Math.PI * 2;
    group.add(shard);
  }
  return group;
}

export function createPeacock() {
  const group = new THREE.Group();

  const bird = buildBird();
  bird.position.set(8.8, 5.2, -5.2); // atop the gate wall, by the arch
  bird.scale.setScalar(1.5);
  group.add(bird);

  const { mesh: tail, base, geo, uv } = buildTail();
  group.add(tail);
  group.add(buildFloorShards());

  const pos = geo.attributes.position;

  function animate(t) {
    // gentle shimmer: edges of the ribbon flutter, stronger toward the tip
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i) - 0.5;
      const v = 1 - uv.getY(i);
      const flutter =
        Math.sin(t * 1.6 + v * 9) * 0.04 * v * (0.3 + Math.abs(u) * 1.4);
      pos.setY(i, Math.max(base[i * 3 + 1] + flutter, 0.04));
    }
    pos.needsUpdate = true;

    // slow head turn
    bird.rotation.y = Math.sin(t * 0.3) * 0.3;
  }

  return { group, animate };
}
