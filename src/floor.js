import * as THREE from 'three';
import { palette } from './palette.js';

// The mosaic carpet: the painting's signature element. Drawn once onto a
// canvas — a grid of zellige motifs in gold and sky blue over the cobalt
// void, fraying into scattered shards at the edges and tinged teal on the
// right-front where the peacock's tail dissolves into it.

// World footprint of the carpet (x: -16..12, z: -12..8)
export const FLOOR = { minX: -16, maxX: 12, minZ: -12, maxZ: 8 };

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRosette(ctx, cx, cy, s, color, rand) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const petals = 8;
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(s * 0.3, 0, s * 0.16, s * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
  // outer ring of dots
  const dots = 12;
  for (let i = 0; i < dots; i++) {
    const a = (i / dots) * Math.PI * 2 + rand() * 0.1;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s * 0.46, Math.sin(a) * s * 0.46, s * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFan(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy + s * 0.3);
  ctx.fillStyle = color;
  const blades = 7;
  for (let i = 0; i < blades; i++) {
    const a = Math.PI + (i / (blades - 1)) * Math.PI; // fan opens upward
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.09, -s * 0.3, 0, -s * 0.58);
    ctx.quadraticCurveTo(-s * 0.09, -s * 0.3, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpray(ctx, cx, cy, s, color) {
  // symmetrical damask leaf spray rising from a small base
  ctx.save();
  ctx.translate(cx, cy + s * 0.42);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.045;
  // base pot
  ctx.beginPath();
  ctx.moveTo(-s * 0.14, 0);
  ctx.lineTo(s * 0.14, 0);
  ctx.lineTo(s * 0.09, s * 0.12);
  ctx.lineTo(-s * 0.09, s * 0.12);
  ctx.closePath();
  ctx.fill();
  // stem
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -s * 0.62);
  ctx.stroke();
  // mirrored curved leaves
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y0 = -s * (0.12 + i * 0.2);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.quadraticCurveTo(side * s * 0.34, y0 - s * 0.06, side * s * 0.4, y0 - s * 0.26);
      ctx.quadraticCurveTo(side * s * 0.16, y0 - s * 0.16, 0, y0 - s * 0.06);
      ctx.fill();
    }
  }
  // crown bud
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.7, s * 0.07, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx, cx, cy, s, color, rand) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  const spikes = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? s * 0.42 : s * 0.18;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  // corner cross fragments
  for (const dx of [-1, 1]) {
    for (const dy of [-1, 1]) {
      if (rand() < 0.35) continue;
      ctx.save();
      ctx.translate(dx * s * 0.44, dy * s * 0.44);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-s * 0.05, -s * 0.11, s * 0.1, s * 0.22);
      ctx.fillRect(-s * 0.11, -s * 0.05, s * 0.22, s * 0.1);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawVineTree(ctx, cx, cy, s, color, rand) {
  ctx.save();
  ctx.translate(cx, cy + s * 0.42);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = s * 0.05;
  ctx.lineCap = 'round';
  // trunk
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(s * 0.04, -s * 0.3, 0, -s * 0.5);
  ctx.stroke();
  // branches with leaf dots
  const branches = 5;
  for (let i = 0; i < branches; i++) {
    const t = 0.25 + (i / branches) * 0.6;
    const side = i % 2 === 0 ? 1 : -1;
    const bx = side * s * (0.16 + rand() * 0.2);
    const by = -s * (t * 0.5 + 0.1);
    ctx.lineWidth = s * 0.03;
    ctx.beginPath();
    ctx.moveTo(0, -s * t * 0.5);
    ctx.quadraticCurveTo(bx * 0.6, by - s * 0.04, bx, by - s * 0.12);
    ctx.stroke();
    for (let d = 0; d < 4; d++) {
      ctx.beginPath();
      ctx.arc(bx + (rand() - 0.5) * s * 0.14, by - s * 0.12 - rand() * s * 0.12, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawShards(ctx, cx, cy, s, color, rand, density) {
  // broken mosaic fragments — the fraying
  const n = Math.floor(3 + density * 11);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const px = cx + (rand() - 0.5) * s * 1.15;
    const py = cy + (rand() - 0.5) * s * 1.15;
    const r = s * (0.05 + rand() * 0.1);
    const sides = 3 + Math.floor(rand() * 2);
    const rot = rand() * Math.PI * 2;
    ctx.beginPath();
    for (let k = 0; k < sides; k++) {
      const a = rot + (k / sides) * Math.PI * 2;
      const rr = r * (0.6 + rand() * 0.6);
      const x = px + Math.cos(a) * rr;
      const y = py + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
}

const MOTIFS = [drawRosette, drawFan, drawSpray, drawStar, drawVineTree];

function buildCarpetTexture() {
  const W = 2048;
  const H = Math.round((W * (FLOOR.maxZ - FLOOR.minZ)) / (FLOOR.maxX - FLOOR.minX)); // keep world aspect
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(20260714);

  const cols = 16;
  const rows = 12;
  const cw = W / cols;
  const ch = H / rows;

  // the carpet reads as big stitched panels, each with its own motif and
  // color scheme — pick per panel, not per cell
  const panelCols = 4;
  const panelRows = 2;
  const panels = [];
  for (let i = 0; i < panelCols * panelRows; i++) {
    panels.push({
      motif: MOTIFS[Math.floor(rand() * MOTIFS.length)],
      colors:
        rand() < 0.5
          ? [palette.gold, palette.tileBlue]
          : [palette.tileBlue, palette.goldPale],
    });
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5) * cw;
      const cy = (row + 0.5) * ch;
      const s = Math.min(cw, ch) * 1.0;

      const panel =
        panels[
          Math.min(panelRows - 1, Math.floor(row / (rows / panelRows))) * panelCols +
            Math.min(panelCols - 1, Math.floor(col / (cols / panelCols)))
        ];

      // distance (in cells) from the nearest carpet edge
      const edgeDist = Math.min(col, cols - 1 - col, row, rows - 1 - row);

      // right-front corner is where the tail dissolves — tint it teal
      const tailness =
        Math.max(0, (col - cols * 0.62) / (cols * 0.38)) *
        Math.max(0, (row - rows * 0.35) / (rows * 0.65));
      let color = panel.colors[(col + row) % 2];
      if (tailness > 0.12 && rand() < 0.35 + tailness) {
        color = rand() < 0.55 ? palette.tailTeal : palette.gold;
      }

      if (edgeDist === 0) {
        // outermost ring: mostly scatter, thinning outward
        if (rand() < 0.85) drawShards(ctx, cx, cy, s, color, rand, 0.5);
      } else if (edgeDist === 1 && rand() < 0.3) {
        // second ring: some cells already breaking apart
        drawShards(ctx, cx, cy, s, color, rand, 0.9);
      } else {
        panel.motif(ctx, cx, cy, s, color, rand);
        // small diamond accents at the cell corners knit the grid together
        if (edgeDist > 1) {
          ctx.fillStyle = color;
          ctx.save();
          ctx.translate(cx + cw / 2, cy + ch / 2);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-s * 0.045, -s * 0.045, s * 0.09, s * 0.09);
          ctx.restore();
        }
      }
    }
  }

  // thin tile-joint lines: the floor reads as big outlined tiles
  ctx.strokeStyle = palette.tileBlue;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  for (let col = 0; col <= cols; col += 2) {
    ctx.beginPath();
    ctx.moveTo(col * cw, 0);
    ctx.lineTo(col * cw, H);
    ctx.stroke();
  }
  for (let row = 0; row <= rows; row += 2) {
    ctx.beginPath();
    ctx.moveTo(0, row * ch);
    ctx.lineTo(W, row * ch);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// perspective grid lines continuing past the carpet into the plain blue,
// fading with distance — a signature detail of the artwork
function buildGridPlane() {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  // match the carpet's tile pitch on each axis (plane is 112m x 80m)
  const cellsV = 32; // vertical lines: 112m / 3.5m
  const cellsH = 24; // horizontal lines: 80m / 3.33m
  for (let i = 0; i <= Math.max(cellsV, cellsH); i++) {
    for (const dir of ['v', 'h']) {
      const cells = dir === 'v' ? cellsV : cellsH;
      if (i > cells) continue;
      const step = S / cells;
      const grad =
        dir === 'v'
          ? ctx.createLinearGradient(0, 0, 0, S)
          : ctx.createLinearGradient(0, 0, S, 0);
      grad.addColorStop(0, 'rgba(90, 167, 205, 0)');
      grad.addColorStop(0.5, 'rgba(90, 167, 205, 0.5)');
      grad.addColorStop(1, 'rgba(90, 167, 205, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (dir === 'v') {
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step, S);
      } else {
        ctx.moveTo(0, i * step);
        ctx.lineTo(S, i * step);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(112, 80),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((FLOOR.minX + FLOOR.maxX) / 2, 0.012, (FLOOR.minZ + FLOOR.maxZ) / 2);
  return mesh;
}

export function createFloor() {
  const group = new THREE.Group();

  const w = FLOOR.maxX - FLOOR.minX;
  const d = FLOOR.maxZ - FLOOR.minZ;

  const tex = buildCarpetTexture();
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set((FLOOR.minX + FLOOR.maxX) / 2, 0.02, (FLOOR.minZ + FLOOR.maxZ) / 2);
  group.add(carpet);

  group.add(buildGridPlane());

  // the cobalt ground itself — vast, same color as the sky, so the world
  // reads as one continuous ultramarine field
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600),
    new THREE.MeshBasicMaterial({ color: palette.cobalt })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  group.add(ground);

  return group;
}
