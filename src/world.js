import * as THREE from 'three';
import { palette } from './palette.js';

// The world is a single ultramarine field — sky and ground the same cobalt,
// with a matching fog so distance melts into the color.

export function createWorld() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.cobalt);
  scene.fog = new THREE.Fog(palette.cobalt, 40, 140);
  return scene;
}
