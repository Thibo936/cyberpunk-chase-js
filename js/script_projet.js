//https://pixabay.com/sound-effects/police-siren-imitation-75271/

import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.js';
import { OrbitControls } from './OrbitControls.js';
import { AABBox } from './aabbox.js';
import { NpcManager } from './npcManager.js';
import * as audio from './audio.js';
import * as cinematic from './cinematique.js';
import * as npcs from './npcs.js';

const deg = THREE.MathUtils.degToRad;
const START_SHIP_Y = -1.5;
const START_CAMERA_Y = 5;
const MOVE_SPEED = 8;
const HEADING_STEP = deg(10);
const DETECTION_SIZE_SCALE = 0.8;
const SHIP_COLLIDER_HALF = new THREE.Vector3(0.25, 0.15, 0.25);
const CITY_SCALE = 6;
// const AUDIO_SAMPLE_PATHS = ['assets/loud-explosion-425457.mp3'];
// const SIREN_SAMPLE_PATH = 'assets/police-siren-imitation-75271.mp3';
const DEFAULT_FIRE_TRANSFORM = {
	position: [0.1, 1.6, 2.8],
	rotationDeg: [90, 180, 90],
	rotationOrder: 'YXZ',
	scale: [1, 1, 1]
};

const gltfCache = new Map();

const DEFAULT_FORWARD = new THREE.Vector3(0, 0, -1);
const YAW_AXIS = new THREE.Vector3(0, 1, 0);
const SHIP_ORIENTATION_OFFSET = new THREE.Quaternion().setFromAxisAngle(YAW_AXIS, deg(-90));

const DETECTION_ZONE_DATA = [
	{ size: [2.5, 20, 5.75], position: [18, 0, -4], rotation: [0, 60, 0] },
	{ size: [2.5, 20, 2.5], position: [9, 0, -3], rotation: [0, 60, 0] },
	{ size: [1.4, 20, 2.4], position: [30.15, -2, -5.15], rotation: [0, -30, 0] },
	{ size: [1.5, 20, 3], position: [19.35, -2, 8.5], rotation: [0, 15, 0] },
	{ size: [1.75, 20, 1.75], position: [15.5, -4, 19], rotation: [0, -30, 0] },
	{ size: [1, 20, 1.75], position: [12.8, -4, 24.5], rotation: [0, -30, 0] },
	{ size: [4, 20, 2.3], position: [11.3, -2, 3.5], rotation: [0, -30, 0] },
	{ size: [3.8, 20, 1.45], position: [9, -2, 7.5], rotation: [0, -30, 0] },
	{ size: [3, 20, 3], position: [2.77, -2, -4.4], rotation: [0, -30, 0] },
	{ size: [2.25, 20, 4.25], position: [-3.6, -2, 1.2], rotation: [0, 15, 0] },
	{ size: [2.25, 20, 5], position: [-11, -3, 12.25], rotation: [0, -30, 0] },
	{ size: [2.5, 20, 2.5], position: [9, 0, -3], rotation: [0, 60, 0] },
	{ size: [4, 20, 1], position: [1.1, 0, 2.1], rotation: [0, 15, 0] },
	{ size: [1.5, 20, 1.5], position: [0, 0, 1.8], rotation: [0, 15, 0], scalePosition: true },
	{ size: [3.75, 20, 2.5], position: [-3.8, 0, -6.8], rotation: [0, 60, 0] },
	{ size: [2.3, 20, 1.15], position: [-1.4, 0, -8.9], rotation: [0, 42, 0] },
	{ size: [2.25, 20, 2.25], position: [1.5, -3, -17.5], rotation: [0, 60, 0] },
	{ size: [0.75, 20, 0.75], position: [5.5, -3, -10.5], rotation: [0, 60, 0] },
	{ size: [1, 20, 1.5], position: [-0.75, -3, 25.25], rotation: [0, 60, 0] },
	{ size: [1.25, 20, 0.6], position: [0, -3, 28.15], rotation: [0, 60, 0] },
	{ size: [0.1, 20, 1.25], position: [13.8, -3, 12.575], rotation: [0, 60, 0] },
	{ size: [0.1, 20, 1.5], position: [-1.5, -3, 8.19], rotation: [0, 60, 0] },
	{ size: [2, 20, 4.5], position: [2.5, -3, 9.75], rotation: [0, 25, 0] },
	{ size: [2.9, 20, 1.9], position: [2.15, -3, 5.25], rotation: [0, 20, 0] },
	{ size: [1.5, 20, 6], position: [-3.85, -3, 12.25], rotation: [0, 60, 0] },
	{ size: [1, 20, 3], position: [-2.9, -3, 14.25], rotation: [0, 60, 0] },
	{ size: [0.2, 20, 0.2], position: [4.87, -3, 35.3], rotation: [0, 60, 0] },
	{ size: [0.2, 20, 0.2], position: [-9.9, -3, -25.8], rotation: [0, 60, 0] }
];

const state = {
	canvas: document.querySelector('#myCanvas'),
	btnCinematic: document.getElementById('btnCinematic'),
	renderer: null,
	scene: null,
	camera: null,
	controls: null,
	loader: new GLTFLoader(),
	clock: new THREE.Clock(),
	detectionZones: [],
	debugCollidersVisible: false,
	shipGroup: null,
	shipBoxHelper: null,
	npcManager: null,
	cityMixer: null,
	shipMixer: null,
	fireMixer: null,
	cameraOffset: null,
	desiredCameraOffset: new THREE.Vector3(),
	desiredCameraPos: new THREE.Vector3(),
	movementDirection: new THREE.Vector3(),
	targetQuaternion: new THREE.Quaternion(),
	shipAABB: new AABBox(),
	collisionLatched: false,
	isForwardPressed: false,
	// Mode cinématique
	cinematic: {
		active: false,
		path: [], // Array<THREE.Vector3>
		currentIndex: 0,
		showPath: true,
		pathLine: null,
		followCamOffset: new THREE.Vector3(0, 5, 16), // caméra derrière le vaisseau
		// Timer + caméra simple
		elapsed: 0,
		useSimpleCues: true,
		cues: cinematic.CINEMATIC_CAMERA_CUES,
		_lastCueIndex: -1
	},
	explosion: {
		model: null,
		mixer: null,
		action: null,
		active: false,
		elapsed: 0,
		duration: 0
	},
	policePaths: {
		show: true,
		lines: [],
		data: {}
	}
};

async function init() {
	if (!state.canvas) {
		console.error('[Init] Canvas #myCanvas introuvable');
		return;
	}

	setupRenderer();
	setupCamera();
	setupControls();
	setupSceneGraph();
	setupLights();
	attachEventHandlers();
	attachUiHandlers();
	createDetectionZones();
	await audio.initAudio();

	const assets = await loadAssets();
	if (assets.city) addCityToScene(assets.city);
	if (assets.playerShip) initializePlayerShip(assets.playerShip);
	if (assets.fire) attachPlayerFire(assets.fire);
	if (assets.npcShip) await npcs.initializeNpcs(state, { shipGltf: assets.npcShip, fireGltf: assets.fire });
	if (assets.explosion) setupExplosion(assets.explosion);

	state.renderer.setAnimationLoop(animate);
	console.log("[Init] Démarrage de la boucle d'animation");
}

function setupRenderer() {
	state.renderer = new THREE.WebGLRenderer({ canvas: state.canvas, antialias: true });
	state.renderer.setSize(window.innerWidth, window.innerHeight);
}

function setupCamera() {
	state.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
	state.camera.position.set(40, START_CAMERA_Y, 0);
	state.camera.lookAt(0, 0, 0);
}

function setupControls() {
	state.controls = new OrbitControls(state.camera, state.canvas);
	state.controls.enableDamping = true;
	state.controls.dampingFactor = 0.05;
}

function setupSceneGraph() {
	state.scene = new THREE.Scene();

	state.shipGroup = new THREE.Group();
	state.scene.add(state.shipGroup);
	state.shipBoxHelper = new THREE.Box3Helper(state.shipAABB._box, 0xffaa00);
	state.scene.add(state.shipBoxHelper);

	npcs.initNpcManager(state, {
		onExplode: ({ position, quaternion }) => {
			triggerExplosionAt(position, quaternion);
			audio.playBoom();
		}
	});
}

function setupLights() {
	const ambient = new THREE.AmbientLight(0xffffff);
	const directional = new THREE.DirectionalLight(0xffffff);
	directional.position.set(3, 10, 10);
	state.scene.add(ambient);
	state.scene.add(directional);
}

function createDetectionZones() {
	state.detectionZones = DETECTION_ZONE_DATA.map((entry) => {
		const size = new THREE.Vector3(...entry.size).multiplyScalar(DETECTION_SIZE_SCALE);
		const position = entry.scalePosition
			? new THREE.Vector3(...entry.position).multiplyScalar(DETECTION_SIZE_SCALE)
			: new THREE.Vector3(...entry.position);
		const rotation = entry.rotation
			? new THREE.Euler(deg(entry.rotation[0]), deg(entry.rotation[1]), deg(entry.rotation[2]))
			: null;
		return addDetectionZone(size, position, rotation);
	});

	setDebugCollidersVisible(state.debugCollidersVisible);
}

function addDetectionZone(size, position, rotation) {
	const material = new THREE.MeshStandardMaterial({
		color: 0x0088ff,
		transparent: true,
		opacity: 0.5,
		depthTest: false,
		depthWrite: false,
		side: THREE.DoubleSide
	});

	const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
	const mesh = new THREE.Mesh(geometry, material);
	mesh.position.copy(position);
	if (rotation) mesh.rotation.set(rotation.x, rotation.y, rotation.z);
	mesh.renderOrder = 999;
	mesh.visible = state.debugCollidersVisible;
	state.scene.add(mesh);

	return { mesh, material, aabb: new AABBox() };
}

function applyTransformToObject(object3d, transform = DEFAULT_FIRE_TRANSFORM) {
	if (!transform) return;
	const { position, rotationDeg, rotationOrder = 'YXZ', scale } = transform;

	if (position) {
		if (Array.isArray(position) && position.length >= 3) {
			object3d.position.set(position[0], position[1], position[2]);
		} else if (position instanceof THREE.Vector3) {
			object3d.position.copy(position);
		}
	}

	if (rotationOrder) object3d.rotation.order = rotationOrder;

	if (rotationDeg) {
		const rx = rotationDeg[0] !== undefined ? deg(rotationDeg[0]) : object3d.rotation.x;
		const ry = rotationDeg[1] !== undefined ? deg(rotationDeg[1]) : object3d.rotation.y;
		const rz = rotationDeg[2] !== undefined ? deg(rotationDeg[2]) : object3d.rotation.z;
		object3d.rotation.set(rx, ry, rz);
	}

	if (scale) {
		if (Array.isArray(scale) && scale.length >= 3) {
			object3d.scale.set(scale[0], scale[1], scale[2]);
		} else if (scale instanceof THREE.Vector3) {
			object3d.scale.copy(scale);
		} else if (typeof scale === 'number') {
			object3d.scale.set(scale, scale, scale);
		}
	}
}

function setDebugCollidersVisible(visible) {
	if (state.shipBoxHelper) state.shipBoxHelper.visible = visible;
	for (const zone of state.detectionZones) zone.mesh.visible = visible;
	if (state.npcManager) state.npcManager.setDebugVisible(visible);
}

function attachEventHandlers() {
	window.addEventListener('resize', handleResize);
	window.addEventListener('keydown', handleKeyDown);
	window.addEventListener('keyup', handleKeyUp);
}

function attachUiHandlers() {
	if (!state.btnCinematic) return;
	state.btnCinematic.addEventListener('click', () => {
		cinematic.startCinematic(state);
	});
}

function handleResize() {
	if (!state.camera || !state.renderer) return;
	state.camera.aspect = window.innerWidth / window.innerHeight;
	state.camera.updateProjectionMatrix();
	state.renderer.setSize(window.innerWidth, window.innerHeight);
}

function handleKeyDown(event) {
	audio.resumeAudioContext();

	switch (event.code) {
		case 'ArrowLeft':
			rotateCameraAroundShip(HEADING_STEP);
			break;
		case 'ArrowRight':
			rotateCameraAroundShip(-HEADING_STEP);
			break;
		case 'ArrowUp':
			state.isForwardPressed = true;
			break;
		case 'Digit1':
		case 'Numpad1':
			cinematic.startCinematic(state);
			break;
		case 'KeyC':
			state.debugCollidersVisible = !state.debugCollidersVisible;
			setDebugCollidersVisible(state.debugCollidersVisible);
			break;
		default:
			break;
	}
}

function handleKeyUp(event) {
	if (event.code === 'ArrowUp') state.isForwardPressed = false;
}

function rotateCameraAroundShip(deltaAngle) {
	if (!state.cameraOffset || state.desiredCameraOffset.lengthSq() === 0) return;
	state.desiredCameraOffset.applyAxisAngle(YAW_AXIS, deltaAngle);
}

async function loadAssets() {
	return {
		city: await safeLoad('assets/cyberpunk_city.glb'),
		playerShip: await safeLoad('assets/low_poly_space_ship_s.glb'),
		fire: await safeLoad('assets/fire.glb'),
		explosion: await safeLoad('assets/timeframe_explosion.glb', { optional: true }),
		npcShip: await safeLoad('assets/low_poly_space_ship_s.glb')
	};
}

async function safeLoad(url, { optional = false } = {}) {
	try {
		return await state.loader.loadAsync(url);
	} catch (error) {
		if (optional) {
			console.warn('[loader] Ressource optionnelle manquante:', url);
		} else {
			console.error('[loader] Impossible de charger', url, error);
		}
		return null;
	}
}

async function loadCachedGltf(url, options) {
	if (gltfCache.has(url)) return gltfCache.get(url);
	const gltf = await safeLoad(url, options);
	if (gltf) gltfCache.set(url, gltf);
	return gltf;
}

function addCityToScene(gltf) {
	const city = gltf.scene;
	city.position.set(-15, -7, 8);
	city.scale.set(CITY_SCALE, CITY_SCALE, CITY_SCALE);
	city.rotation.y = Math.PI / 3;
	state.scene.add(city);

	if (gltf.animations && gltf.animations.length > 0) {
		state.cityMixer = new THREE.AnimationMixer(city);
		const action = state.cityMixer.clipAction(gltf.animations[0]);
		action.play();
	}
}

function initializePlayerShip(gltf) {
	const shipModel = gltf.scene;
	state.shipGroup.position.set(48, START_SHIP_Y, 12);
	shipModel.position.set(0, 0, 0);
	shipModel.scale.set(0.25, 0.25, 0.25);
	state.shipGroup.add(shipModel);

	if (!state.cameraOffset) {
		state.cameraOffset = state.camera.position.clone().sub(state.shipGroup.position);
		state.desiredCameraOffset.copy(state.cameraOffset);
		state.controls.target.copy(state.shipGroup.position);

		state.movementDirection.copy(state.cameraOffset).negate();
		state.movementDirection.y = 0;
		if (state.movementDirection.lengthSq() > 0.0001) {
			state.movementDirection.normalize();
			state.targetQuaternion.setFromUnitVectors(DEFAULT_FORWARD, state.movementDirection);
			state.targetQuaternion.multiply(SHIP_ORIENTATION_OFFSET);
			state.shipGroup.quaternion.copy(state.targetQuaternion);
		}
	}

	if (gltf.animations && gltf.animations.length > 0) {
		state.shipMixer = new THREE.AnimationMixer(shipModel);
		state.shipMixer.clipAction(gltf.animations[0]).play();
	}

	if (!state.cinematic.path || state.cinematic.path.length === 0) {
		cinematic.ensureDefaultPath(state, START_SHIP_Y);
	}
}

function attachPlayerFire(gltf, transform = DEFAULT_FIRE_TRANSFORM) {
	const fireModel = gltf.scene.clone(true);
	applyTransformToObject(fireModel, transform);
	state.shipGroup.add(fireModel);

	if (gltf.animations && gltf.animations.length > 0) {
		state.fireMixer = new THREE.AnimationMixer(fireModel);
		state.fireMixer.clipAction(gltf.animations[0]).play();
	}
}

function setupExplosion(gltf) {
	const model = gltf.scene;
	model.visible = false;
	state.scene.add(model);

	state.explosion.model = model;
	if (gltf.animations && gltf.animations.length > 0) {
		state.explosion.mixer = new THREE.AnimationMixer(model);
		state.explosion.action = state.explosion.mixer.clipAction(gltf.animations[0]);
		state.explosion.action.loop = THREE.LoopOnce;
		state.explosion.action.clampWhenFinished = true;
		state.explosion.duration = gltf.animations[0].duration;
	} else {
		state.explosion.duration = 1.5;
	}
}

function triggerExplosion() {
	const explosion = state.explosion;
	if (!explosion.model) return;

	explosion.model.visible = true;
	explosion.model.position.copy(state.shipGroup.position);
	explosion.model.quaternion.copy(state.shipGroup.quaternion);
	explosion.elapsed = 0;
	explosion.active = true;

	if (explosion.action) {
		explosion.action.reset();
		explosion.action.play();
	}
}

// Déclenche une explosion à une position arbitraires (pour les NPC police)
function triggerExplosionAt(position, quaternion) {
	const explosion = state.explosion;
	if (!explosion.model) return;
	explosion.model.visible = true;
	explosion.model.position.copy(position);
	if (quaternion) explosion.model.quaternion.copy(quaternion);
	explosion.elapsed = 0;
	explosion.active = true;
	if (explosion.action) {
		explosion.action.reset();
		explosion.action.play();
	}
}

function animate() {
	const delta = state.clock.getDelta();
	updateMixers(delta);
	if (state.cinematic.active) {
		cinematic.updatePlayerCinematic(state, delta);
		if (state.cinematic.useSimpleCues) cinematic.updateCinematicCameraSimple(state, delta);
	} else {
		updatePlayer(delta);
	}
	npcs.updateNpc(state, delta);
	updateExplosion(delta);

	state.controls.update();
	state.renderer.render(state.scene, state.camera);
}

function updateMixers(delta) {
	if (state.cityMixer) state.cityMixer.update(delta);
	if (state.shipMixer) state.shipMixer.update(delta);
	if (state.fireMixer) state.fireMixer.update(delta);
	if (state.explosion.mixer) state.explosion.mixer.update(delta);
}

function updatePlayer(delta) {
	if (!state.shipGroup || !state.cameraOffset) return;

	state.cameraOffset.lerp(state.desiredCameraOffset, 0.08);

	state.movementDirection.copy(state.cameraOffset).negate();
	state.movementDirection.y = 0;

	if (state.movementDirection.lengthSq() > 0.0001) {
		state.movementDirection.normalize();
		state.targetQuaternion.setFromUnitVectors(DEFAULT_FORWARD, state.movementDirection);
		state.targetQuaternion.multiply(SHIP_ORIENTATION_OFFSET);
		state.shipGroup.quaternion.slerp(state.targetQuaternion, 0.12);
		if (state.isForwardPressed) {
			state.shipGroup.position.addScaledVector(state.movementDirection, MOVE_SPEED * delta);
		}
	}

	state.desiredCameraPos.copy(state.shipGroup.position).add(state.cameraOffset);
	state.camera.position.lerp(state.desiredCameraPos, 0.12);
	state.controls.target.lerp(state.shipGroup.position, 0.2);

	updatePlayerCollisions();
}

function updatePlayerCollisions() {
	state.shipAABB.setFromCenterAndHalfSize(state.shipGroup.position, SHIP_COLLIDER_HALF);
	if (state.shipBoxHelper) {
		state.shipBoxHelper.box.copy(state.shipAABB._box);
		state.shipBoxHelper.updateMatrixWorld(true);
	}

	let collisionDetected = false;
	for (const zone of state.detectionZones) {
		zone.aabb.updateFromObject(zone.mesh);
		const hit = state.shipAABB.collision(zone.aabb);
		if (hit) collisionDetected = true;
		zone.material.color.setHex(hit ? 0xff5533 : 0x0088ff);
	}

	if (collisionDetected) {
		if (!state.collisionLatched) {
			state.collisionLatched = true;
			triggerExplosion();
			audio.playBoom();
		}
	} else {
		state.collisionLatched = false;
	}
}

function updateExplosion(delta) {
	const explosion = state.explosion;
	if (!explosion.active) return;

	explosion.elapsed += delta;
	if (explosion.elapsed >= explosion.duration) {
		explosion.active = false;
		if (explosion.model) explosion.model.visible = false;
	}
}

init().catch((error) => console.error('[Init] Échec de l\'initialisation', error));



