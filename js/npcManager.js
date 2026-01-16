//js/npcManager.js
import * as THREE from 'three';
import { AABBox } from './aabbox.js';

const DEFAULT_FORWARD = new THREE.Vector3(0, 0, -1);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const DEFAULT_COLLIDER_SIZE = new THREE.Vector3(0.5, 0.3, 0.5);

function toVector3(value, fallback) {
	if (value instanceof THREE.Vector3) return value.clone();
	if (Array.isArray(value) && value.length >= 3) return new THREE.Vector3(value[0], value[1], value[2]);
	if (value && typeof value === 'object' && 'x' in value && 'y' in value && 'z' in value) {
		return new THREE.Vector3(value.x, value.y, value.z);
	}
	return fallback ? fallback.clone() : new THREE.Vector3();
}

function toVector3Array(values) {
	if (!Array.isArray(values)) return [];
	return values
		.map((entry) => toVector3(entry))
		.filter((vec) => vec && !Number.isNaN(vec.x) && !Number.isNaN(vec.y) && !Number.isNaN(vec.z));
}

function halfSizeVector(value) {
	const base = value ? toVector3(value, DEFAULT_COLLIDER_SIZE) : DEFAULT_COLLIDER_SIZE.clone();
	return base.multiplyScalar(0.5);
}

function applyScale(target, scale) {
	if (!scale) return;
	if (scale instanceof THREE.Vector3) {
		target.scale.copy(scale);
		return;
	}
	if (Array.isArray(scale) && scale.length >= 3) {
		target.scale.set(scale[0], scale[1], scale[2]);
		return;
	}
	if (typeof scale === 'number') {
		target.scale.set(scale, scale, scale);
	}
}

function cloneAndTintMaterial(material, colorOffset, emissiveHex) {
	if (!material) return material;
	const materials = Array.isArray(material) ? material.map((mat) => mat?.clone()) : [material.clone()];
	materials.forEach((mat) => {
		if (!mat) return;
		if (mat.color && colorOffset) {
			const h = colorOffset.h ?? 0;
			const s = colorOffset.s ?? 0;
			const l = colorOffset.l ?? 0;
			mat.color.offsetHSL(h, s, l);
		}
		if (mat.emissive && emissiveHex !== undefined) {
			mat.emissive.setHex(emissiveHex);
		}
	});
	return Array.isArray(material) ? materials : materials[0];
}

function applyRotationDeg(target, rotationDeg) {
	if (!rotationDeg) return;
	const rad = rotationDeg.map((degValue) => THREE.MathUtils.degToRad(degValue));
	target.rotation.set(rad[0] ?? 0, rad[1] ?? 0, rad[2] ?? 0);
}

export class NpcManager {
	constructor({ scene = null, debugVisible = false, onExplode = null } = {}) {
		this.scene = scene;
		this.debugVisible = debugVisible;
		this.npcs = [];
		this.onExplode = typeof onExplode === 'function' ? onExplode : null;
	}

	setScene(scene) {
		this.scene = scene;
	}

	setDebugVisible(flag) {
		this.debugVisible = flag;
		for (const npc of this.npcs) {
			if (npc.helper) npc.helper.visible = flag;
		}
	}

	addNpc(options = {}) {
		if (!this.scene) {
			console.warn('[NpcManager] Scene non definie, impossible d ajouter un NPC');
			return null;
		}

		const {
			name = `npc-${this.npcs.length}`,
			waypoints = [],
			shipScene,
			shipAnimations = [],
			fireScene = null,
			fireAnimations = [],
			shipScale = 0.22,
			shipColorOffset = null,
			shipEmissiveHex,
			speed = 3,
			arriveThreshold = 0.25,
			colliderSize = null,
			orientationDeg = -90,
			defaultForward = DEFAULT_FORWARD,
			debugColor = 0x00ff88,
			fireTransform = {}
		} = options;

		if (!shipScene) {
			console.warn(`[NpcManager] Impossible d ajouter ${name}`);
			return null;
		}

		const waypointVectors = toVector3Array(waypoints);
		if (waypointVectors.length === 0) {
			console.warn(`[NpcManager] Impossible d ajouter ${name}`);
			return null;
		}

		const group = new THREE.Group();
		group.position.copy(waypointVectors[0]);
		this.scene.add(group);

		const shipModel = shipScene.clone(true);
		shipModel.position.set(0, 0, 0);
		applyScale(shipModel, shipScale);
		shipModel.traverse((node) => {
			if (!node.isMesh || !node.material) return;
			node.material = cloneAndTintMaterial(node.material, shipColorOffset, shipEmissiveHex);
		});
		group.add(shipModel);

		let shipMixer = null;
		if (shipAnimations.length > 0) {
			shipMixer = new THREE.AnimationMixer(shipModel);
			shipMixer.clipAction(shipAnimations[0]).play();
		}

		let fireMixer = null;
		if (fireScene) {
			const fireClone = fireScene.clone(true);
			const { position, rotationDeg, scale, rotationOrder = 'YXZ' } = fireTransform;
			if (position) {
				fireClone.position.copy(toVector3(position, new THREE.Vector3()));
			} else {
				fireClone.position.set(0.1, 1.6, 2.8);
			}
			fireClone.rotation.order = rotationOrder;
			applyRotationDeg(fireClone, rotationDeg ?? [0, 90, 90]);
			applyScale(fireClone, scale ?? [1, 1, 1]);
			group.add(fireClone);

			if (fireAnimations.length > 0) {
				fireMixer = new THREE.AnimationMixer(fireClone);
				fireMixer.clipAction(fireAnimations[0]).play();
			}
		}

		const colliderHalf = halfSizeVector(colliderSize);
		const aabb = new AABBox();
		const helper = new THREE.Box3Helper(aabb._box, debugColor);
		helper.visible = this.debugVisible;
		this.scene.add(helper);

		const npc = {
			name,
			group,
			waypoints: waypointVectors,
			targetIndex: waypointVectors.length > 1 ? 1 : 0,
			moveDir: new THREE.Vector3(),
			targetQuat: new THREE.Quaternion(),
			speed,
			arriveThreshold,
			colliderHalf,
			aabb,
			helper,
			shipMixer,
			fireMixer,
			defaultForward: defaultForward.clone(),
			orientationOffset: new THREE.Quaternion().setFromAxisAngle(Y_AXIS, THREE.MathUtils.degToRad(orientationDeg)),
		};

		this.npcs.push(npc);
		console.log('[NpcManager] NPC ajoute:', name, 'waypoints:', waypointVectors.length);
		return npc;
	}

	removeNpc(npc) {
		if (!npc) return;
		try {
			if (npc.helper && npc.helper.parent) {
				npc.helper.parent.remove(npc.helper);
			}
			// Retirer le groupe principal du NPC
			if (npc.group && npc.group.parent) {
				npc.group.parent.remove(npc.group);
			}
		} catch (e) {
			console.warn('[NpcManager] Erreur lors du retrait du NPC', npc?.name, e);
		}
		// Enlever npc de la liste
		this.npcs = this.npcs.filter((n) => n !== npc);
	}

	update(delta) {
		const toRemove = [];
		for (const npc of this.npcs) {
			if (npc.shipMixer) npc.shipMixer.update(delta);
			if (npc.fireMixer) npc.fireMixer.update(delta);

			if (npc.waypoints.length >= 2) {
				const target = npc.waypoints[npc.targetIndex];
				npc.moveDir.copy(target).sub(npc.group.position);
				npc.moveDir.y = 0;
				const distance = npc.moveDir.length();

				if (distance > 1e-4) {
					npc.moveDir.normalize();
					npc.group.position.addScaledVector(npc.moveDir, npc.speed * delta);

					npc.targetQuat.setFromUnitVectors(npc.defaultForward, npc.moveDir);
					npc.targetQuat.multiply(npc.orientationOffset);
					npc.group.quaternion.slerp(npc.targetQuat, 0.15);
				}

				if (distance <= npc.arriveThreshold) {
					// Si ce npc est une voiture de police et qu'il arrive au DERNIER waypoint -> explosion + suppression
					const isPolice = /^npc-police-/.test(npc.name);
					const isLastTarget = npc.targetIndex === (npc.waypoints.length - 1);
					if (isPolice && isLastTarget) {
						// Déclencher callback d'explosion à la position actuelle
						if (this.onExplode) {
							this.onExplode({ npc, position: npc.group.position.clone(), quaternion: npc.group.quaternion.clone() });
						}
						toRemove.push(npc);
						// Ne pas calculer de prochain index pour ce npc
					} else {
						npc.targetIndex = (npc.targetIndex + 1) % npc.waypoints.length;
					}
				}
			}

			npc.aabb.setFromCenterAndHalfSize(npc.group.position, npc.colliderHalf);
			npc.helper.box.copy(npc.aabb._box);
			npc.helper.updateMatrixWorld(true);
		}
		// Retirer les npc marqués
		if (toRemove.length) {
			for (const npc of toRemove) this.removeNpc(npc);
		}
	}

	getNpc(index) {
		return this.npcs[index] ?? null;
	}

	getNpcs() {
		return [...this.npcs];
	}
}
