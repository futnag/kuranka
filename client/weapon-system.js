// Weapon System for FPS Game
import * as THREE from 'three';

// Individual Weapon Class
export class Weapon {
    constructor(id, name, config = {}) {
        this.id = id;
        this.name = name;
        
        // Weapon properties with defaults
        this.damage = config.damage || 25;
        this.fireRate = config.fireRate || 600; // rounds per minute
        this.range = config.range || 100; // maximum effective range
        this.accuracy = config.accuracy || 0.95; // accuracy factor (0-1)
        this.ammoCapacity = config.ammoCapacity || 30;
        this.reloadTime = config.reloadTime || 2000; // milliseconds
        
        // Current state
        this.currentAmmo = this.ammoCapacity;
        this.isReloading = false;
        this.lastShotTime = 0;
        
        // Calculate fire interval from fire rate
        this.fireInterval = 60000 / this.fireRate; // milliseconds between shots
    }
    
    // Check if weapon can shoot
    canShoot(currentTime) {
        return !this.isReloading && 
               this.currentAmmo > 0 && 
               (currentTime - this.lastShotTime) >= this.fireInterval;
    }
    
    // Shoot the weapon
    shoot(currentTime) {
        if (!this.canShoot(currentTime)) {
            return false;
        }
        
        this.currentAmmo--;
        this.lastShotTime = currentTime;
        return true;
    }
    
    // Start reload process
    startReload() {
        if (this.isReloading || this.currentAmmo === this.ammoCapacity) {
            return false;
        }
        
        this.isReloading = true;
        setTimeout(() => {
            this.currentAmmo = this.ammoCapacity;
            this.isReloading = false;
        }, this.reloadTime);
        
        return true;
    }
    
    // Get weapon status
    getStatus() {
        return {
            id: this.id,
            name: this.name,
            currentAmmo: this.currentAmmo,
            maxAmmo: this.ammoCapacity,
            isReloading: this.isReloading,
            canShoot: this.canShoot(Date.now())
        };
    }
}

// Projectile class for ballistic calculation
export class Projectile {
    constructor(origin, direction, weapon, shooter) {
        this.origin = origin.clone();
        this.direction = direction.clone().normalize();
        this.weapon = weapon;
        this.shooter = shooter;
        this.speed = 500; // units per second
        this.maxDistance = weapon.range;
        this.traveledDistance = 0;
        this.isActive = true;
        
        // Create visual representation (optional)
        this.createVisual();
    }
    
    createVisual() {
        // Create a small sphere to represent the projectile
        const geometry = new THREE.SphereGeometry(0.05, 8, 6);
        const material = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(this.origin);
    }
    
    // Update projectile position
    update(deltaTime) {
        if (!this.isActive) return;
        
        const distance = this.speed * deltaTime;
        const movement = this.direction.clone().multiplyScalar(distance);
        
        this.origin.add(movement);
        this.traveledDistance += distance;
        
        if (this.mesh) {
            this.mesh.position.copy(this.origin);
        }
        
        // Deactivate if traveled too far
        if (this.traveledDistance >= this.maxDistance) {
            this.isActive = false;
        }
    }
    
    // Get current position
    getPosition() {
        return this.origin.clone();
    }
    
    // Dispose of visual representation
    dispose() {
        if (this.mesh) {
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
        }
    }
}

// Main Weapon System Class
export class WeaponSystem {
    constructor(scene, physicsManager = null) {
        this.scene = scene;
        this.physicsManager = physicsManager;
        
        // Available weapons
        this.weapons = new Map();
        this.currentWeaponId = 1;
        
        // Active projectiles
        this.projectiles = [];
        
        // Input state
        this.isMouseDown = false;
        
        // Initialize default weapons
        this.initializeWeapons();
        
        // Setup input handlers
        this.setupInputHandlers();
        
        
    }
    
    initializeWeapons() {
        // Weapon 1: Assault Rifle
        const assaultRifle = new Weapon(1, 'Assault Rifle', {
            damage: 25,
            fireRate: 600, // 10 rounds per second
            range: 100,
            accuracy: 0.95,
            ammoCapacity: 30,
            reloadTime: 2000
        });
        
        // Weapon 2: Shotgun
        const shotgun = new Weapon(2, 'Shotgun', {
            damage: 80,
            fireRate: 120, // 2 rounds per second
            range: 30,
            accuracy: 0.7,
            ammoCapacity: 8,
            reloadTime: 3000
        });
        
        // Weapon 3: Sniper Rifle
        const sniperRifle = new Weapon(3, 'Sniper Rifle', {
            damage: 100,
            fireRate: 60, // 1 round per second
            range: 200,
            accuracy: 0.99,
            ammoCapacity: 5,
            reloadTime: 4000
        });
        
        this.weapons.set(1, assaultRifle);
        this.weapons.set(2, shotgun);
        this.weapons.set(3, sniperRifle);
    }
    
    setupInputHandlers() {
        // Bind event handlers to maintain 'this' context
        this.boundMouseDown = this.handleMouseDown.bind(this);
        this.boundMouseUp = this.handleMouseUp.bind(this);
        this.boundKeyDown = this.handleKeyDown.bind(this);
        
        // Mouse event handlers
        document.addEventListener('mousedown', this.boundMouseDown);
        document.addEventListener('mouseup', this.boundMouseUp);
        
        // Keyboard event handlers
        document.addEventListener('keydown', this.boundKeyDown);
    }
    
    handleMouseDown(event) {
        if (event.button === 0) { // Left mouse button
            this.isMouseDown = true;
            this.shoot();
        }
    }
    
    handleMouseUp(event) {
        if (event.button === 0) { // Left mouse button
            this.isMouseDown = false;
        }
    }
    
    handleKeyDown(event) {
        switch(event.code) {
            case 'Digit1':
                this.switchWeapon(1);
                break;
            case 'Digit2':
                this.switchWeapon(2);
                break;
            case 'Digit3':
                this.switchWeapon(3);
                break;
            case 'KeyR':
                this.reload();
                break;
        }
    }
    
    // Switch to specified weapon
    switchWeapon(weaponId) {
        if (this.weapons.has(weaponId) && weaponId !== this.currentWeaponId) {
            this.currentWeaponId = weaponId;
            
            // Send weapon switch to server
            if (this.networkManager) {
                this.networkManager.sendWeaponSwitch(weaponId);
            }
            
            return true;
        }
        return false;
    }
    
    // Get current weapon
    getCurrentWeapon() {
        return this.weapons.get(this.currentWeaponId);
    }
    
    // Reload current weapon
    reload() {
        const weapon = this.getCurrentWeapon();
        if (weapon && weapon.startReload()) {
            
            return true;
        }
        return false;
    }
    
    // Shoot current weapon
    shoot(origin = null, direction = null) {
        const weapon = this.getCurrentWeapon();
        if (!weapon) return false;
        
        const currentTime = Date.now();
        
        // Check if weapon can shoot
        if (!weapon.canShoot(currentTime)) {
            if (weapon.currentAmmo === 0) {
                
            }
            return false;
        }
        
        // Perform the shot
        if (weapon.shoot(currentTime)) {
            // Calculate ballistics
            const ballistics = this.calculateBallistics(origin, direction, weapon);
            
            // Send shoot data to server
            if (this.networkManager) {
                const shootData = {
                    origin: {
                        x: ballistics.origin.x,
                        y: ballistics.origin.y,
                        z: ballistics.origin.z
                    },
                    direction: {
                        x: ballistics.direction.x,
                        y: ballistics.direction.y,
                        z: ballistics.direction.z
                    },
                    weaponId: weapon.id
                };
                this.networkManager.sendPlayerShoot(shootData);
            }
            
            // Create projectile
            const projectile = new Projectile(
                ballistics.origin,
                ballistics.direction,
                weapon,
                'player' // shooter ID
            );
            
            this.projectiles.push(projectile);
            
            // Add projectile visual to scene
            if (projectile.mesh) {
                this.scene.add(projectile.mesh);
            }
            
            // Perform hit detection
            this.performHitDetection(ballistics, weapon);
            
            
            
            // Trigger crosshair animation
            const crosshairEvent = new CustomEvent('weaponFired');
            document.dispatchEvent(crosshairEvent);
            
            return true;
        }
        
        return false;
    }
    
    // Calculate ballistics for shooting
    calculateBallistics(origin = null, direction = null, weapon) {
        // Default to camera position and direction if not provided
        let shootOrigin, shootDirection;
        
        if (origin && direction) {
            shootOrigin = origin.clone();
            shootDirection = direction.clone();
        } else {
            // Use camera for shooting origin and direction
            const camera = this.scene.getObjectByName('camera') || 
                          (this.scene.children.find(child => child.isCamera));
            
            if (camera) {
                shootOrigin = camera.position.clone();
                
                // Get camera forward direction
                const forward = new THREE.Vector3(0, 0, -1);
                forward.applyQuaternion(camera.quaternion);
                shootDirection = forward;
            } else {
                // Fallback to world origin
                shootOrigin = new THREE.Vector3(0, 2, 0);
                shootDirection = new THREE.Vector3(0, 0, -1);
            }
        }
        
        // Apply weapon accuracy
        if (weapon.accuracy < 1.0) {
            const spread = (1.0 - weapon.accuracy) * 0.1; // Convert to radians
            const randomX = (Math.random() - 0.5) * spread;
            const randomY = (Math.random() - 0.5) * spread;
            
            // Apply spread to direction
            const euler = new THREE.Euler(randomX, randomY, 0);
            shootDirection.applyEuler(euler);
        }
        
        shootDirection.normalize();
        
        return {
            origin: shootOrigin,
            direction: shootDirection
        };
    }
    
    // Perform hit detection using raycasting
    performHitDetection(ballistics, weapon) {
        const raycaster = new THREE.Raycaster(ballistics.origin, ballistics.direction);
        raycaster.far = weapon.range;
        
        // Get all objects in scene that can be hit (excluding projectiles)
        const targets = this.scene.children.filter(child => 
            child.isMesh && 
            !child.userData.isProjectile &&
            child.visible
        );
        
        const intersections = raycaster.intersectObjects(targets, true);
        
        if (intersections.length > 0) {
            const hit = intersections[0];
            const hitPoint = hit.point;
            const hitObject = hit.object;
            
            
            
            
            // Apply damage if target has health
            if (hitObject.userData.health !== undefined) {
                hitObject.userData.health -= weapon.damage;
                
                
                if (hitObject.userData.health <= 0) {
                    
                    // Handle target destruction
                }
            }
            
            // Check if hit object is a player (for multiplayer)
            if (hitObject.userData.playerId && this.multiplayerSync) {
                // Send damage to multiplayer system
                this.multiplayerSync.handleLocalPlayerDamage({
                    victimId: hitObject.userData.playerId,
                    damage: weapon.damage,
                    weapon: weapon.id,
                    hitPoint: hitPoint
                });
            }
            
            // Create hit effect (visual feedback)
            this.createHitEffect(hitPoint);
            
            return {
                hit: true,
                point: hitPoint,
                object: hitObject,
                distance: hit.distance
            };
        }
        
        return { hit: false };
    }
    
    // Create visual effect at hit point
    createHitEffect(position) {
        const geometry = new THREE.SphereGeometry(0.1, 8, 6);
        const material = new THREE.MeshBasicMaterial({ 
            color: 0xff4444,
            transparent: true,
            opacity: 0.8
        });
        
        const hitEffect = new THREE.Mesh(geometry, material);
        hitEffect.position.copy(position);
        hitEffect.userData.isEffect = true;
        
        this.scene.add(hitEffect);
        
        // Remove effect after short duration
        setTimeout(() => {
            this.scene.remove(hitEffect);
            hitEffect.geometry.dispose();
            hitEffect.material.dispose();
        }, 200);
    }
    
    // Update weapon system
    update(deltaTime) {
        // Update projectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            projectile.update(deltaTime);
            
            // Remove inactive projectiles
            if (!projectile.isActive) {
                if (projectile.mesh) {
                    this.scene.remove(projectile.mesh);
                }
                projectile.dispose();
                this.projectiles.splice(i, 1);
            }
        }
        
        // Handle continuous shooting for automatic weapons
        if (this.isMouseDown) {
            const weapon = this.getCurrentWeapon();
            if (weapon && weapon.fireRate > 300) { // Only for high fire rate weapons
                this.shoot();
            }
        }
    }
    
    // Get weapon system status
    getStatus() {
        const weapon = this.getCurrentWeapon();
        return {
            currentWeapon: weapon ? weapon.getStatus() : null,
            availableWeapons: Array.from(this.weapons.values()).map(w => w.getStatus()),
            activeProjectiles: this.projectiles.length
        };
    }
    
    // Set camera reference for shooting calculations
    setCamera(camera) {
        this.camera = camera;
        // Add camera name for easier identification
        if (camera) {
            camera.name = 'camera';
        }
    }
    
    // Set network manager for multiplayer communication
    setNetworkManager(networkManager) {
        this.networkManager = networkManager;
    }
    
    // Set multiplayer sync for damage handling
    setMultiplayerSync(multiplayerSync) {
        this.multiplayerSync = multiplayerSync;
    }
    
    // Dispose of weapon system resources
    dispose() {
        // Remove event listeners
        if (this.boundMouseDown) {
            document.removeEventListener('mousedown', this.boundMouseDown);
        }
        if (this.boundMouseUp) {
            document.removeEventListener('mouseup', this.boundMouseUp);
        }
        if (this.boundKeyDown) {
            document.removeEventListener('keydown', this.boundKeyDown);
        }
        
        // Clean up projectiles
        this.projectiles.forEach(projectile => {
            if (projectile.mesh) {
                this.scene.remove(projectile.mesh);
            }
            projectile.dispose();
        });
        this.projectiles = [];
        
        
    }
}