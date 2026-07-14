import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

// Two camera modes sharing one camera:
//   orbit — inspect the diorama from outside (default; works on trackpads)
//   walk  — WASD + pointer-lock mouse look, standing inside the courtyard

const EYE = 1.65;
const ORBIT_POS = new THREE.Vector3(5, 7.5, 21);
const ORBIT_TARGET = new THREE.Vector3(-2.5, 2.4, -5);
const WALK_SPAWN = new THREE.Vector3(0, EYE, 5.5);

// walls the walker cannot pass through (except at their arch openings)
const FACADE = { xMin: -13.2, xMax: 3.2, zMin: -12.2, zMax: -11.3, arches: [-9.6, -5, -0.4], archHalf: 1.05, axis: 'x' };
const PINK = { xMin: 8.4, xMax: 9.2, zMin: -13.2, zMax: 3.2, arches: [-7], archHalf: 1.1, axis: 'z' };

// outer bounds of the wandering area
const BOUNDS = { xMin: -15.5, xMax: 12.5, zMin: -16.2, zMax: 7.6 };

function resolveWall(prev, next, wall) {
  const inX = next.x > wall.xMin && next.x < wall.xMax;
  const inZ = next.z > wall.zMin && next.z < wall.zMax;
  if (!inX || !inZ) return;
  // inside the wall slab — allowed if within an arch opening
  const along = wall.axis === 'x' ? next.x : next.z;
  for (const a of wall.arches) {
    if (Math.abs(along - a) < wall.archHalf) return;
  }
  // push back out along the slab's thin axis
  if (wall.axis === 'x') next.z = prev.z;
  else next.x = prev.x;
  // if still inside (entered along the other axis), restore fully
  const stillInX = next.x > wall.xMin && next.x < wall.xMax;
  const stillInZ = next.z > wall.zMin && next.z < wall.zMax;
  if (stillInX && stillInZ) {
    next.x = prev.x;
    next.z = prev.z;
  }
}

export function createModeControls(camera, renderer, onModeChange) {
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.06;
  orbit.minDistance = 6;
  orbit.maxDistance = 60;
  orbit.maxPolarAngle = Math.PI * 0.52; // don't dive below the floor
  orbit.target.copy(ORBIT_TARGET);
  camera.position.copy(ORBIT_POS);

  const lock = new PointerLockControls(camera, renderer.domElement);

  let mode = 'orbit';
  const keys = new Set();
  const velocity = new THREE.Vector3();
  const walkPos = WALK_SPAWN.clone();
  let tween = null; // { from, to, fromT, toT, t0, dur }

  document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyV') toggle();
    keys.add(e.code);
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));

  function setMode(next) {
    if (next === mode) return;
    if (next === 'walk') {
      orbit.enabled = false;
      camera.position.copy(walkPos);
      camera.lookAt(walkPos.x, EYE, walkPos.z - 10);
      mode = 'walk';
    } else {
      if (lock.isLocked) lock.unlock();
      walkPos.copy(camera.position);
      mode = 'orbit';
      // glide back out to the diorama framing
      tween = {
        from: camera.position.clone(),
        to: ORBIT_POS.clone(),
        fromT: new THREE.Vector3().copy(orbit.target),
        toT: ORBIT_TARGET.clone(),
        t0: performance.now(),
        dur: 900,
      };
      orbit.enabled = true;
    }
    onModeChange(mode);
  }

  function toggle() {
    setMode(mode === 'orbit' ? 'walk' : 'orbit');
  }

  function update(dt) {
    if (mode === 'orbit') {
      if (tween) {
        const k = Math.min(1, (performance.now() - tween.t0) / tween.dur);
        const e = 1 - Math.pow(1 - k, 3); // ease-out cubic
        camera.position.lerpVectors(tween.from, tween.to, e);
        orbit.target.lerpVectors(tween.fromT, tween.toT, e);
        if (k >= 1) tween = null;
      }
      orbit.update();
      return;
    }

    // walk mode
    const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7 : 3.6;
    const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

    const damp = Math.exp(-10 * dt);
    velocity.x = velocity.x * damp + strafe * speed * (1 - damp);
    velocity.z = velocity.z * damp + fwd * speed * (1 - damp);

    if (lock.isLocked || fwd || strafe) {
      const prev = camera.position.clone();
      lock.moveRight(velocity.x * dt);
      lock.moveForward(velocity.z * dt);
      const next = camera.position;

      resolveWall(prev, next, FACADE);
      resolveWall(prev, next, PINK);
      next.x = THREE.MathUtils.clamp(next.x, BOUNDS.xMin, BOUNDS.xMax);
      next.z = THREE.MathUtils.clamp(next.z, BOUNDS.zMin, BOUNDS.zMax);
      // inside the pavilion the room is shallower
      if (next.z < -12.2) {
        next.x = THREE.MathUtils.clamp(next.x, -12.6, 2.6);
      }
      next.y = EYE;
    }
  }

  return {
    get mode() {
      return mode;
    },
    setMode,
    toggle,
    update,
    lock,
    keys,
  };
}
