//js/cinematique.js
import * as THREE from 'three';
import * as audio from './audio.js';

const deg = THREE.MathUtils.degToRad;

export const CINEMATIC_SPEED = 6;
export const CINEMATIC_ARRIVE = 0.35;

const DEFAULT_FORWARD = new THREE.Vector3(0, 0, -1);
const SHIP_ORIENTATION_OFFSET = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), deg(-90));
const SHIP_COLLIDER_HALF = new THREE.Vector3(0.25, 0.15, 0.25);

// position et orientation de la caméra selon le temps
export const CINEMATIC_CAMERA_CUES = [
  { t: 0, pos: [55, 6, 17.25], lookAt: [33.22, -1.5, 0.85] },
  { t: 5, pos: [25, 3, -5.75], lookAt: [7.2, -1.5, 15.25] },
  { t: 11, pos: [-6.5, 3, 27], lookAt: [-5, -1.5, 13.25] },
  { t: 13, pos: [-14, 3, -7.5], lookAt: [-10.5, -1.5, 6.5] },
  { t: 16.5, pos: [6, 2.5, -27.5], lookAt: 'ship' },
  { t: 22, pos: [5.33, 1.5, 5.68], lookAt: 'ship' },
  { t: 24, pos: [11, 1.5, 4.3], lookAt: [1.4, -1.5, 4.3] },
  { t: 28.5, pos: [20, 4, 15.9], lookAt: [2.9, -1.5, 13.4] },
  { t: 33, pos: [18.5, 5, 18.7], lookAt: 'ship' }
];

// Initialise l'objet state.cinematic si absent (peut être déjà créé côté principal)
export function ensureCinematicState(state) {
  if (!state.cinematic) {
    state.cinematic = {
      active: false,
      path: [],
      currentIndex: 0,
      showPath: true,
      pathLine: null,
      followCamOffset: new THREE.Vector3(0, 5, 16),
      elapsed: 0,
      useSimpleCues: true,
      cues: CINEMATIC_CAMERA_CUES,
      _lastCueIndex: -1
    };
  } else if (!state.cinematic.cues) {
    state.cinematic.cues = CINEMATIC_CAMERA_CUES;
  }
}

// Définit un chemin par défaut pour le vaisseau fugitif si aucun chemin n'existe.
export function ensureDefaultPath(state, startShipY) {
  ensureCinematicState(state);
  if (state.cinematic.path && state.cinematic.path.length > 0) return;
  if (!state.shipGroup) return;
  const p = state.shipGroup.position;
  const y = startShipY;
  const pts = [
    new THREE.Vector3(p.x, y, p.z),
    new THREE.Vector3(48, y, 12),
    new THREE.Vector3(24, y, -6),
    new THREE.Vector3(18, y, 4),
    new THREE.Vector3(10, y, 12),
    new THREE.Vector3(2, y, 20),
    new THREE.Vector3(-6, y, 18),
    new THREE.Vector3(-12, y, -4),
    new THREE.Vector3(-6, y, -14),
    new THREE.Vector3(0.25, y, -20),
    new THREE.Vector3(11.4, y, -14),
    new THREE.Vector3(12, y, -1),
    new THREE.Vector3(6.88, y, 2.14),
    new THREE.Vector3(-5, y, 5.3),
    new THREE.Vector3(-4.9, y, 7),
    new THREE.Vector3(5, y, 16.45),
    new THREE.Vector3(12, y, 17.5),
    new THREE.Vector3(15.36, y, 12.5),
    new THREE.Vector3(14.75, y, 4.25),
    new THREE.Vector3(5, y, -45)
  ];
  state.cinematic.path = pts;
}

export function startCinematic(state) {
  ensureCinematicState(state);
  if (state.cinematic.active) return;
  audio.resumeAudioContext();
  audio.playPoliceSirenOnce();
  state.cinematic.active = true;
  state.cinematic.currentIndex = 1;
  state.cinematic.elapsed = 0;
  state.cinematic._lastCueIndex = -1;
  if (!state.cinematic.useSimpleCues) {
    const off = state.cinematic.followCamOffset.clone();
    state.desiredCameraOffset.copy(off);
  }
  state.isForwardPressed = false;
  applyPoliceCinematicPaths(state);
  teleportAllNpcsToStart(state);
  if (state.btnCinematic) {
    state.btnCinematic.disabled = true;
    state.btnCinematic.textContent = 'Cinématique en cours';
  }
}

function applyPoliceCinematicPaths(state) {
  if (!state.npcManager) return;
  const npcs = state.npcManager.getNpcs();
  for (const npc of npcs) {
    if (!/^npc-police-/.test(npc.name)) continue;
    npc.targetIndex = 1;
    npc.speed = 5.9;
    npc.arriveThreshold = Math.max(0.35, (npc.arriveThreshold || 0.25));
  }
}

function teleportAllNpcsToStart(state) {
  if (!state.npcManager) return;
  const npcs = state.npcManager.getNpcs();
  for (const npc of npcs) {
    if (!npc.waypoints || npc.waypoints.length === 0) continue;
    npc.group.position.copy(npc.waypoints[0]);
    npc.targetIndex = npc.waypoints.length > 1 ? 1 : 0;
    if (npc.aabb && npc.colliderHalf) {
      npc.aabb.setFromCenterAndHalfSize(npc.group.position, npc.colliderHalf);
      if (npc.helper) {
        npc.helper.box.copy(npc.aabb._box);
        npc.helper.updateMatrixWorld(true);
      }
    }
  }
}

export function updatePlayerCinematic(state, delta) {
  if (!state.shipGroup || !state.cinematic.path || state.cinematic.path.length < 2) return;
  const idx = state.cinematic.currentIndex;
  const target = state.cinematic.path[idx];
  if (!target) return endCinematic(state);

  const dir = target.clone().sub(state.shipGroup.position);
  dir.y = 0;
  const dist = dir.length();
  if (dist > 0.0001) dir.normalize();

  state.shipGroup.position.addScaledVector(dir, CINEMATIC_SPEED * delta);

  if (dir.lengthSq() > 0.0) {
    state.movementDirection.copy(dir);
    state.targetQuaternion.setFromUnitVectors(DEFAULT_FORWARD, state.movementDirection);
    state.targetQuaternion.multiply(SHIP_ORIENTATION_OFFSET);
    state.shipGroup.quaternion.slerp(state.targetQuaternion, 0.15);
  }

  if (!state.cinematic.useSimpleCues) {
    state.cameraOffset.lerp(state.cinematic.followCamOffset, 0.08);
    state.desiredCameraPos.copy(state.shipGroup.position).add(state.cameraOffset);
    state.camera.position.lerp(state.desiredCameraPos, 0.14);
    state.controls.target.lerp(state.shipGroup.position, 0.18);
  }

  if (dist <= CINEMATIC_ARRIVE) {
    state.cinematic.currentIndex += 1;
    if (state.cinematic.currentIndex >= state.cinematic.path.length) {
      endCinematic(state);
    }
  }

  if (state.shipAABB && state.shipBoxHelper) {
    state.shipAABB.setFromCenterAndHalfSize(state.shipGroup.position, SHIP_COLLIDER_HALF);
    state.shipBoxHelper.box.copy(state.shipAABB._box);
    state.shipBoxHelper.updateMatrixWorld(true);
  }
}

export function updateCinematicCameraSimple(state, delta) {
  const c = state.cinematic;
  c.elapsed += delta;
  const cues = c.cues || [];
  if (cues.length === 0) return;
  let idx = c._lastCueIndex;
  while (idx + 1 < cues.length && c.elapsed >= cues[idx + 1].t) idx++;
  if (idx === c._lastCueIndex) return;
  c._lastCueIndex = idx;
  const cue = cues[idx];
  if (!cue) return;
  if (Array.isArray(cue.pos) && cue.pos.length >= 3) {
    state.camera.position.set(cue.pos[0], cue.pos[1], cue.pos[2]);
  }
  if (cue.lookAt === 'ship') {
    state.controls.target.copy(state.shipGroup.position);
  } else if (Array.isArray(cue.lookAt) && cue.lookAt.length >= 3) {
    state.controls.target.set(cue.lookAt[0], cue.lookAt[1], cue.lookAt[2]);
  }
  if (Array.isArray(cue.rotDeg) && cue.rotDeg.length >= 3) {
    const rx = deg(cue.rotDeg[0]);
    const ry = deg(cue.rotDeg[1]);
    const rz = deg(cue.rotDeg[2]);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const lookPoint = state.camera.position.clone().add(forward);
    state.controls.target.copy(lookPoint);
  }
  if (cue.fov !== undefined) {
    state.camera.fov = cue.fov;
    state.camera.updateProjectionMatrix();
  }
}

function endCinematic(state) {
  state.cinematic.active = false;
  audio.allowSirenAgain();
}
