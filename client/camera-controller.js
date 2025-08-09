// Camera Controller for FPS Game
import * as THREE from 'three';

export class CameraController {
    constructor(camera, domElement) {
        this.camera = camera;
        this.domElement = domElement;
        
        // Mouse sensitivity settings
        this.mouseSensitivity = 0.002;
        
        // Camera rotation state
        this.yaw = 0;   // Horizontal rotation (Y axis)
        this.pitch = 0; // Vertical rotation (X axis)
        
        // Pitch constraints (in radians)
        this.minPitch = -Math.PI / 2 + 0.1; // Slightly less than -90 degrees
        this.maxPitch = Math.PI / 2 - 0.1;  // Slightly less than 90 degrees
        
        // Pointer lock state
        this.isPointerLocked = false;
        
        // Bind event handlers
        this.boundMouseMove = this.handleMouseMove.bind(this);
        this.boundPointerLockChange = this.handlePointerLockChange.bind(this);
        this.boundPointerLockError = this.handlePointerLockError.bind(this);
        this.boundClick = this.handleClick.bind(this);
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        // Mouse move event for camera rotation
        document.addEventListener('mousemove', this.boundMouseMove);
        
        // Pointer lock events
        document.addEventListener('pointerlockchange', this.boundPointerLockChange);
        document.addEventListener('pointerlockerror', this.boundPointerLockError);
        
        // Click event to request pointer lock
        this.domElement.addEventListener('click', this.boundClick);
        
        // Make the canvas focusable and focused
        this.domElement.tabIndex = 1;
        this.domElement.focus();
    }
    
    handleClick() {
        // Request pointer lock when canvas is clicked
        if (!this.isPointerLocked) {
            this.requestPointerLock();
        }
    }
    
    requestPointerLock() {
        // Request pointer lock on the canvas element
        if (this.domElement.requestPointerLock) {
            this.domElement.requestPointerLock();
        } else if (this.domElement.mozRequestPointerLock) {
            this.domElement.mozRequestPointerLock();
        } else if (this.domElement.webkitRequestPointerLock) {
            this.domElement.webkitRequestPointerLock();
        }
    }
    
    exitPointerLock() {
        // Exit pointer lock
        if (document.exitPointerLock) {
            document.exitPointerLock();
        } else if (document.mozExitPointerLock) {
            document.mozExitPointerLock();
        } else if (document.webkitExitPointerLock) {
            document.webkitExitPointerLock();
        }
    }
    
    handlePointerLockChange() {
        // Check if pointer is locked
        const lockedElement = document.pointerLockElement || 
                             document.mozPointerLockElement || 
                             document.webkitPointerLockElement;
        
        this.isPointerLocked = lockedElement === this.domElement;
        
        if (this.isPointerLocked) {
            
        } else {
            
        }
    }
    
    handlePointerLockError() {
        console.error('Pointer lock error occurred');
        this.isPointerLocked = false;
    }
    
    handleMouseMove(event) {
        // Only process mouse movement when pointer is locked
        if (!this.isPointerLocked) {
            return;
        }
        
        // Get mouse movement deltas
        const movementX = event.movementX || event.mozMovementX || event.webkitMovementX || 0;
        const movementY = event.movementY || event.mozMovementY || event.webkitMovementY || 0;
        
        // Update yaw (horizontal rotation)
        this.yaw -= movementX * this.mouseSensitivity;
        
        // Update pitch (vertical rotation) with constraints
        this.pitch -= movementY * this.mouseSensitivity;
        this.pitch = Math.max(this.minPitch, Math.min(this.maxPitch, this.pitch));
        
        // Apply rotation to camera
        this.updateCameraRotation();
    }
    
    updateCameraRotation() {
        // Create rotation quaternion from yaw and pitch
        const yawQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
        const pitchQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.pitch);
        
        // Combine rotations (yaw first, then pitch)
        const combinedQuaternion = new THREE.Quaternion().multiplyQuaternions(yawQuaternion, pitchQuaternion);
        
        // Apply rotation to camera
        this.camera.quaternion.copy(combinedQuaternion);
    }
    
    // Method to set camera position (for following player)
    setPosition(x, y, z) {
        this.camera.position.set(x, y, z);
    }
    
    // Method to get camera forward direction
    getForwardDirection() {
        const direction = new THREE.Vector3(0, 0, -1);
        direction.applyQuaternion(this.camera.quaternion);
        return direction;
    }
    
    // Method to get camera right direction
    getRightDirection() {
        const direction = new THREE.Vector3(1, 0, 0);
        direction.applyQuaternion(this.camera.quaternion);
        return direction;
    }
    
    // Method to set mouse sensitivity
    setMouseSensitivity(sensitivity) {
        this.mouseSensitivity = Math.max(0.0001, Math.min(0.01, sensitivity));
    }
    
    // Method to get current rotation values
    getRotation() {
        return {
            yaw: this.yaw,
            pitch: this.pitch
        };
    }
    
    // Method to set rotation values
    setRotation(yaw, pitch) {
        this.yaw = yaw;
        this.pitch = Math.max(this.minPitch, Math.min(this.maxPitch, pitch));
        this.updateCameraRotation();
    }
    
    // Method to check if pointer is locked
    isLocked() {
        return this.isPointerLocked;
    }
    
    // Method to dispose of resources
    dispose() {
        // Remove event listeners
        document.removeEventListener('mousemove', this.boundMouseMove);
        document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
        document.removeEventListener('pointerlockerror', this.boundPointerLockError);
        
        if (this.domElement) {
            this.domElement.removeEventListener('click', this.boundClick);
        }
        
        // Exit pointer lock if active
        if (this.isPointerLocked) {
            this.exitPointerLock();
        }
    }
}