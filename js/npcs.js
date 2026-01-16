// js/npcs.js
import * as THREE from 'three';
import { NpcManager } from './npcManager.js';

// Configuration des npc
export const NPC_CONFIGS = [
  {
    name: 'npc-patrol-1',
    waypoints: [
      [15.75, -1.5, 1.32],
      [-8, -1.5, -2.9],
      [-3.55, -1.5, 8.6],
      [6, -1.5, 15.3]
    ],
    speed: 4,
    arriveThreshold: 0.25,
    colliderSize: [0.5, 0.3, 0.5],
    orientationDeg: -90,
    shipScale: 0.22,
    fireTransform: { position: [0.1, 1.6, 2.8], rotationDeg: [90, 180, 90], rotationOrder: 'YXZ', scale: [1, 1, 1] },
    beacon: false
  },
  {
    name: 'npc-patrol-2',
    waypoints: [
      [15, -1.5, 8.8],
      [5.7, -1.5, 3],
      [6.5, -1.5, -6.5],
      [0.6, -1.5, -11.5],
      [-17.5, -1.5, -4.4],
      [-26.5, -1.5, 12],
      [-4, -1.5, 26.66],
      [5, -1.5, 11.75]
    ],
    speed: 4.2,
    arriveThreshold: 0.25,
    colliderSize: [0.5, 0.3, 0.5],
    orientationDeg: -90,
    shipScale: 0.22,
    fireTransform: { position: [0.1, 1.6, 2.8], rotationDeg: [90, 180, 90], rotationOrder: 'YXZ', scale: [1, 1, 1] },
    beacon: false
  },
  {
    name: 'npc-patrol-3',
    waypoints: [
      [4, -1.5, -0.69],
      [6.25, -1.5, -4.06],
      [5.76, -1.5, -6],
      [4.45, -1.5, -8.25],
      [0.75, -1.5, -7.7],
      [-0.65, -1.5, -5.62],
      [-0.61, -1.5, -1.64]
    ],
    speed: 2.2,
    arriveThreshold: 0.25,
    colliderSize: [0.5, 0.3, 0.5],
    orientationDeg: -90,
    shipScale: 0.22,
    fireTransform: { position: [0.1, 1.6, 2.8], rotationDeg: [90, 180, 90], rotationOrder: 'YXZ', scale: [1, 1, 1] },
    beacon: false
  },
  {
    name: 'npc-patrol-4',
    waypoints: [
      [-16.6, -1.5, 7.75],
      [-9.5, -1.5, -2],
      [-2.5, -1.5, -2.5],
      [17, -1.5, 1],
      [3.78, -1.5, 24.25],
      [-20, -1.5, 15.75]
    ],
    speed: 2.2,
    arriveThreshold: 0.25,
    colliderSize: [0.5, 0.3, 0.5],
    orientationDeg: -90,
    shipScale: 0.22,
    fireTransform: { position: [0.1, 1.6, 2.8], rotationDeg: [90, 180, 90], rotationOrder: 'YXZ', scale: [1, 1, 1] },
    beacon: false
  },
  {
    name: 'npc-police-1',
    modelPath: 'assets/scifipolicecar.glb',
    hasFire: false,
    waypoints: [
      [25, -1.5, 8],
      [20, -1.5, 25]
    ],
    speed: 5.9,
    arriveThreshold: 0.35,
    colliderSize: [0.7, 0.4, 1],
    orientationDeg: 180,
    shipScale: 0.05
  },
  {
    name: 'npc-police-2',
    modelPath: 'assets/scifipolicecar.glb',
    hasFire: false,
    waypoints: [
      [28, -1.5, 6],
      [22, -1.5, 23]
    ],
    speed: 5.9,
    arriveThreshold: 0.4,
    colliderSize: [0.7, 0.4, 1],
    orientationDeg: 180,
    shipScale: 0.05,
    pursuePlayer: true
  },
  {
    name: 'npc-police-3',
    modelPath: 'assets/scifipolicecar.glb',
    hasFire: false,
    waypoints: [
      [20, -1.5, -4],
      [19, -1.5, 18]
    ],
    speed: 5.9,
    arriveThreshold: 0.4,
    colliderSize: [0.7, 0.4, 1],
    orientationDeg: 180,
    shipScale: 0.05,
    pursuePlayer: true
  }
];

// Chemins cinématiques police
export const POLICE_CINEMATIC_PATHS = {
  'npc-police-1': [
    [60, -1.5, 22], 
    [24.25, -1.5, -1.85], 
    [14, -1.5, 8.25], 
    [-1.6, -1.5, 19.5], 
    [-4.75, -1.5, 19.5], 
    [-10.5, -1.5, 11.4]
  ],
  'npc-police-2': [
    [65, -1.5, 18], 
    [23.8, -1.5, -5.25], 
    [15.5, -1.5, 6], 
    [6.5, -1.5, 13.7], 
    [4.75, -1.5, 17.5], 
    [-13, -1.5, -2.75], 
    [-4.97, -1.5, -13.75], 
    [1.6, -1.5, -17.55]
  ],
  'npc-police-3': [
    [47.25, -1.5, -47], 
    [42.75, -1.5, -39], 
    [18.3, -1.5, 3], 
    [3.85, -1.5, 15.25], 
    [-11, -1.5, 5.85], 
    [-12, -1.5, 2.57], 
    [-13.75, -1.5, -5], 
    [-3.44, -1.5, -18.25], 
    [3.58, -1.5, -20.85], 
    [10.16, -1.5, -13.83], 
    [13, -1.5, -1.1], 
    [6.15, -1.5, 2.65], 
    [-4.61, -1.5, 5.65], 
    [-4.95, -1.5, 7.55], 
    [3.5, -1.5, 14.4], 
    [10.10, -1.5, 15.35], 
    [14, -1.5, 12.8]
  ]
};

export function initNpcManager(state, { onExplode } = {}) {
  state.npcManager = new NpcManager({
    scene: state.scene,
    debugVisible: state.debugCollidersVisible,
    onExplode: onExplode
  });
}

export async function initializeNpcs(state, { shipGltf, fireGltf }) {
  if (!state.npcManager || !shipGltf) return;

  const defaultFireScene = fireGltf ? fireGltf.scene : null;
  const defaultFireAnimations = fireGltf?.animations || [];

  for (let index = 0; index < NPC_CONFIGS.length; index += 1) {
    const config = NPC_CONFIGS[index];
    let baseGltf = shipGltf;

    if (config.modelPath) {
      const customGltf = await loadCachedGltf(state, config.modelPath);
      if (!customGltf) {
        console.warn('[NPC] Modèle personnalisé introuvable pour', config.name, '->', config.modelPath);
        continue;
      }
      baseGltf = customGltf;
    }

    const includeFire = defaultFireScene && config.hasFire !== false;
    const npcOptions = {
      name: config.name ?? `npc-${index}`,
      waypoints: config.waypoints,
      shipScene: baseGltf.scene,
      shipAnimations: baseGltf.animations || [],
      fireScene: includeFire ? defaultFireScene : null,
      fireAnimations: includeFire ? defaultFireAnimations : [],
      speed: config.speed,
      arriveThreshold: config.arriveThreshold,
      colliderSize: config.colliderSize,
      orientationDeg: config.orientationDeg,
      shipScale: config.shipScale,
      shipColorOffset: config.shipColorOffset,
      shipEmissiveHex: config.shipEmissiveHex,
      beacon: config.beacon,
      debugColor: config.debugColor
    };

    if (includeFire) {
      npcOptions.fireTransform = config.fireTransform;
    }

    state.npcManager.addNpc(npcOptions);
  }

  defineDefaultPolicePaths(state);
}

export function defineDefaultPolicePaths(state) {
  if (!state.npcManager) return;
  for (const [name, pts] of Object.entries(POLICE_CINEMATIC_PATHS)) {
    state.policePaths.data[name] = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  }
  const npcs = state.npcManager.getNpcs();
  for (const npc of npcs) {
    if (!/^npc-police-/.test(npc.name)) continue;
    const path = state.policePaths.data[npc.name];
    if (!path || path.length < 2) continue;
    npc.waypoints = path;
    npc.targetIndex = 1;
    if (npc.waypointBeacons && npc.waypointBeacons.length) {
      for (const marker of npc.waypointBeacons) {
        if (marker && marker.parent) marker.parent.remove(marker);
      }
      npc.waypointBeacons.length = 0;
    }
  }
}

export function updateNpc(state, delta) {
  if (state.npcManager) state.npcManager.update(delta);
}

// Cache GLTF dupliqué
const localGltfCache = new Map();
async function loadCachedGltf(state, url) {
  if (localGltfCache.has(url)) return localGltfCache.get(url);
  if (!state.loader) return null;
  try {
    const gltf = await state.loader.loadAsync(url);
    if (gltf) localGltfCache.set(url, gltf);
    return gltf;
  } catch (e) {
    console.warn('[npcs] échec chargement GLTF', url, e);
    return null;
  }
}
