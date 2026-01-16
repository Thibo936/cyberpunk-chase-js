// js/aabbox.js
import * as THREE from 'three';

export class AABBox {
	constructor() {
		this.min = new THREE.Vector3();
		this.max = new THREE.Vector3();
		this._box = new THREE.Box3();
	}

	updateFromObject(object3d) {
		this._box.setFromObject(object3d);
		this.min.copy(this._box.min);
		this.max.copy(this._box.max);
	}

	setFromCenterAndHalfSize(center, half) {
		this.min.copy(center).sub(half);
		this.max.copy(center).add(half);
		this._box.min.copy(this.min);
		this._box.max.copy(this.max);
	}

	collision(other) {
		if (this.max.x < other.min.x || this.min.x > other.max.x) return false;
		if (this.max.y < other.min.y || this.min.y > other.max.y) return false;
		if (this.max.z < other.min.z || this.min.z > other.max.z) return false;
		return true;
	}
}
