import * as THREE from 'three';
import { createWorld } from './world.js';
import { createFloor } from './floor.js';
import { createArchitecture } from './architecture.js';
import { createTree } from './tree.js';
import { createPeacock } from './peacock.js';
import { createModeControls } from './controls.js';
import { createUI } from './ui.js';

const app = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = createWorld();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 400);

scene.add(createFloor());
scene.add(createArchitecture());

const tree = createTree();
scene.add(tree.group);

const peacock = createPeacock();
scene.add(peacock.group);

const controls = createModeControls(camera, renderer, (mode) => ui.refresh(mode));
const ui = createUI(controls);
ui.refresh(controls.mode);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.__scene = { camera, controls };

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  controls.update(dt);
  tree.animate(t);
  peacock.animate(t);
  renderer.render(scene, camera);
});
