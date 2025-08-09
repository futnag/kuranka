// Player Character Class for FPS Game
import * as THREE from 'three';

export class Player {
    constructor(id = 'player1', position = { x: 0, y: 2, z: 5 }, rotation = { x: 0, y: 0, z: 0 }, physicsManager = null) {
        this.id = id;
        this.position = new THREE.Vector3(position.x, position.y, position.z);
        this.rotation = new THREE.Euler(rotation.x, rotation.y, rotation.z);
        
        // Physics integration
        this.physicsManager = physicsManager;
        this.physicsBody = null;
        
        // Movement properties
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.moveSpeed = 5.0; // units per second
        this.runSpeed = 8.0; // units per second when running
        this.dashSpeed = 12.0; // units per second when dashing
        this.isRunning = false;
        this.isDashing = false;
        
        // Jump and gravity properties
        this.jumpSpeed = 8.0; // initial upward velocity when jumping
        this.jumpForce = 300.0; // impulse force for physics-based jumping
        this.gravity = -20.0; // gravity acceleration (negative for downward)
        this.groundLevel = 2.0; // Y position of the ground
        this.isOnGround = true;
        this.canJump = true;
        
        // Input state
        this.keys = {
            forward: false,    // W key
            backward: false,   // S key
            left: false,       // A key
            right: false,      // D key
            run: false,        // Shift key
            jump: false        // Space key
        };
        
        // Health and death system
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.isAlive = true;
        this.lastDamageTime = 0;
        this.deathTime = 0;
        this.respawnDelay = 3000; // 3 seconds
        
        // Stats tracking
        this.kills = 0;
        this.deaths = 0;
        this.score = 0;
        
        // Camera controller reference (will be set externally)
        this.cameraController = null;
        
        // Create player representation (simple capsule for now)
        this.createPlayerMesh();
        
        // Create physics body if physics manager is provided
        this.createPhysicsBody();
        
        // Bind input handlers
        this.setupInputHandlers();
    }
    
    createPlayerMesh() {
        // Create a simple capsule to represent the player
        const capsuleGeometry = new THREE.CapsuleGeometry(0.3, 1.5, 4, 8);
        const capsuleMaterial = new THREE.MeshLambertMaterial({ color: 0x0066ff });
        
        this.mesh = new THREE.Mesh(capsuleGeometry, capsuleMaterial);
        this.mesh.position.copy(this.position);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        
        // Create a simple "head" indicator
        const headGeometry = new THREE.SphereGeometry(0.2, 8, 6);
        const headMaterial = new THREE.MeshLambertMaterial({ color: 0x004499 });
        this.headMesh = new THREE.Mesh(headGeometry, headMaterial);
        this.headMesh.position.set(0, 0.9, 0);
        this.mesh.add(this.headMesh);
    }
    
    createPhysicsBody() {
        if (this.physicsManager) {
            // Create a capsule-like physics body using cylinder
            this.physicsBody = this.physicsManager.createCapsuleBody(
                this.id,
                0.3, // radius
                1.5, // height
                this.position,
                70, // mass (kg) - typical human weight
                this.physicsManager.playerMaterial
            );
            
            // Link the mesh to the physics body for automatic synchronization
            this.physicsManager.meshes.set(this.id, this.mesh);
            
            
        }
    }
    
    setupInputHandlers() {
        // Bind event handlers to maintain 'this' context
        this.boundKeyDown = this.handleKeyDown.bind(this);
        this.boundKeyUp = this.handleKeyUp.bind(this);
        
        // Key down event handler
        document.addEventListener('keydown', this.boundKeyDown);
        
        // Key up event handler
        document.addEventListener('keyup', this.boundKeyUp);
    }
    
    handleKeyDown(event) {
        switch(event.code) {
            case 'KeyW':
                this.keys.forward = true;
                break;
            case 'KeyS':
                this.keys.backward = true;
                break;
            case 'KeyA':
                this.keys.left = true;
                break;
            case 'KeyD':
                this.keys.right = true;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.keys.run = true;
                this.isRunning = true;
                // Check if player is moving for dash functionality
                if (this.isMoving()) {
                    this.isDashing = true;
                }
                break;
            case 'Space':
                this.keys.jump = true;
                this.jump();
                break;
        }
    }
    
    handleKeyUp(event) {
        switch(event.code) {
            case 'KeyW':
                this.keys.forward = false;
                this.updateDashState();
                break;
            case 'KeyS':
                this.keys.backward = false;
                this.updateDashState();
                break;
            case 'KeyA':
                this.keys.left = false;
                this.updateDashState();
                break;
            case 'KeyD':
                this.keys.right = false;
                this.updateDashState();
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.keys.run = false;
                this.isRunning = false;
                this.isDashing = false;
                break;
            case 'Space':
                this.keys.jump = false;
                break;
        }
    }
    
    update(deltaTime) {
        if (this.physicsManager && this.physicsBody) {
            // Physics-based movement
            this.updatePhysicsMovement(deltaTime);
            
            // Update position from physics body
            this.position.copy(this.physicsBody.position);
            
            // Check ground status using physics
            this.isOnGround = this.physicsManager.isOnGround(this.id);
            this.canJump = this.isOnGround;
        } else {
            // Fallback to manual movement (legacy)
            this.updateManualMovement(deltaTime);
        }
    }
    
    updatePhysicsMovement(deltaTime) {
        // Calculate horizontal movement direction based on input
        const moveDirection = new THREE.Vector3(0, 0, 0);
        
        if (this.cameraController) {
            // Camera-relative movement
            const forward = this.cameraController.getForwardDirection();
            const right = this.cameraController.getRightDirection();
            
            // Remove Y component for ground-based movement
            forward.y = 0;
            right.y = 0;
            forward.normalize();
            right.normalize();
            
            // Forward/Backward movement
            if (this.keys.forward) {
                moveDirection.add(forward);
            }
            if (this.keys.backward) {
                moveDirection.sub(forward);
            }
            
            // Left/Right movement
            if (this.keys.left) {
                moveDirection.sub(right);
            }
            if (this.keys.right) {
                moveDirection.add(right);
            }
        } else {
            // Fallback to world-space movement if no camera controller
            // Forward/Backward movement (Z axis)
            if (this.keys.forward) {
                moveDirection.z -= 1;
            }
            if (this.keys.backward) {
                moveDirection.z += 1;
            }
            
            // Left/Right movement (X axis)
            if (this.keys.left) {
                moveDirection.x -= 1;
            }
            if (this.keys.right) {
                moveDirection.x += 1;
            }
        }
        
        // Apply movement force to physics body
        if (moveDirection.length() > 0) {
            moveDirection.normalize();
            
            // Apply movement speed (dash takes priority over run)
            let currentSpeed = this.moveSpeed;
            if (this.isDashing) {
                currentSpeed = this.dashSpeed;
            } else if (this.isRunning) {
                currentSpeed = this.runSpeed;
            }
            
            if (this.isOnGround) {
                // When on ground, set velocity directly for more responsive movement
                const currentVelocity = this.physicsManager.getVelocity(this.id);
                const targetVelocity = moveDirection.multiplyScalar(currentSpeed);
                
                this.physicsManager.setVelocity(this.id, {
                    x: targetVelocity.x,
                    y: currentVelocity.y, // Preserve vertical velocity
                    z: targetVelocity.z
                });
            } else {
                // When in air, use forces for more realistic physics
                const force = moveDirection.multiplyScalar(currentSpeed * 200);
                this.physicsManager.applyForce(this.id, {
                    x: force.x,
                    y: 0,
                    z: force.z
                });
            }
        } else if (this.isOnGround) {
            // Stop horizontal movement when no input and on ground
            const velocity = this.physicsManager.getVelocity(this.id);
            this.physicsManager.setVelocity(this.id, {
                x: 0,
                y: velocity.y,
                z: 0
            });
        }
    }
    
    updateManualMovement(deltaTime) {
        // Apply gravity
        this.applyGravity(deltaTime);
        
        // Calculate horizontal movement direction based on input
        const moveDirection = new THREE.Vector3(0, 0, 0);
        
        if (this.cameraController) {
            // Camera-relative movement
            const forward = this.cameraController.getForwardDirection();
            const right = this.cameraController.getRightDirection();
            
            // Remove Y component for ground-based movement
            forward.y = 0;
            right.y = 0;
            forward.normalize();
            right.normalize();
            
            // Forward/Backward movement
            if (this.keys.forward) {
                moveDirection.add(forward);
            }
            if (this.keys.backward) {
                moveDirection.sub(forward);
            }
            
            // Left/Right movement
            if (this.keys.left) {
                moveDirection.sub(right);
            }
            if (this.keys.right) {
                moveDirection.add(right);
            }
        } else {
            // Fallback to world-space movement if no camera controller
            // Forward/Backward movement (Z axis)
            if (this.keys.forward) {
                moveDirection.z -= 1;
            }
            if (this.keys.backward) {
                moveDirection.z += 1;
            }
            
            // Left/Right movement (X axis)
            if (this.keys.left) {
                moveDirection.x -= 1;
            }
            if (this.keys.right) {
                moveDirection.x += 1;
            }
        }
        
        // Normalize movement direction to prevent faster diagonal movement
        if (moveDirection.length() > 0) {
            moveDirection.normalize();
            
            // Apply movement speed (dash takes priority over run)
            let currentSpeed = this.moveSpeed;
            if (this.isDashing) {
                currentSpeed = this.dashSpeed;
            } else if (this.isRunning) {
                currentSpeed = this.runSpeed;
            }
            
            moveDirection.multiplyScalar(currentSpeed * deltaTime);
            
            // Update horizontal position
            this.position.x += moveDirection.x;
            this.position.z += moveDirection.z;
        }
        
        // Update mesh position
        if (this.mesh) {
            this.mesh.position.copy(this.position);
        }
    }
    
    // Method to move player to specific position
    moveTo(x, y, z) {
        this.position.set(x, y, z);
        
        if (this.physicsManager && this.physicsBody) {
            // Update physics body position
            this.physicsBody.position.set(x, y, z);
            this.physicsBody.velocity.set(0, 0, 0); // Reset velocity
        }
        
        if (this.mesh) {
            this.mesh.position.copy(this.position);
        }
    }
    
    // Method to get current position
    getPosition() {
        return this.position.clone();
    }

    // Method to get current rotation
    getRotation() {
        return this.rotation.clone();
    }
    
    // Method to get player mesh for adding to scene
    getMesh() {
        return this.mesh;
    }
    
    // Method to set camera controller reference
    setCameraController(cameraController) {
        this.cameraController = cameraController;
    }
    
    // Method to set physics manager reference
    setPhysicsManager(physicsManager) {
        this.physicsManager = physicsManager;
        this.createPhysicsBody();
    }
    
    // Jump functionality
    jump() {
        if (this.canJump && this.isOnGround) {
            if (this.physicsManager && this.physicsBody) {
                // Physics-based jumping using impulse
                this.physicsManager.applyImpulse(this.id, {
                    x: 0,
                    y: this.jumpForce,
                    z: 0
                });
            } else {
                // Fallback to manual jumping
                this.velocity.y = this.jumpSpeed;
                this.isOnGround = false;
            }
            this.canJump = false;
        }
    }
    
    // Apply gravity and handle ground collision
    applyGravity(deltaTime) {
        if (!this.isOnGround) {
            // Apply gravity to vertical velocity
            this.velocity.y += this.gravity * deltaTime;
            
            // Update vertical position
            this.position.y += this.velocity.y * deltaTime;
            
            // Check for ground collision
            if (this.position.y <= this.groundLevel) {
                this.position.y = this.groundLevel;
                this.velocity.y = 0;
                this.isOnGround = true;
                this.canJump = true;
            }
        }
    }
    
    // Check if player is currently moving horizontally
    isMoving() {
        return this.keys.forward || this.keys.backward || this.keys.left || this.keys.right;
    }
    
    // Update dash state based on movement and run key
    updateDashState() {
        if (this.isRunning && this.isMoving()) {
            this.isDashing = true;
        } else {
            this.isDashing = false;
        }
    }
    
    // Get current movement speed for external reference
    getCurrentSpeed() {
        if (this.isDashing) {
            return this.dashSpeed;
        } else if (this.isRunning) {
            return this.runSpeed;
        } else {
            return this.moveSpeed;
        }
    }
    
    // Check if player is currently jumping/in air
    isJumping() {
        return !this.isOnGround;
    }
    
    // Take damage and handle death
    takeDamage(amount, attackerId = null, weaponId = null) {
        if (!this.isAlive || amount <= 0) {
            return false;
        }
        
        const previousHealth = this.health;
        this.health = Math.max(0, this.health - amount);
        this.lastDamageTime = Date.now();
        
        
        
        // Trigger damage event for UI updates
        const damageEvent = new CustomEvent('playerDamaged', {
            detail: {
                playerId: this.id,
                damage: amount,
                health: this.health,
                previousHealth: previousHealth,
                attackerId: attackerId,
                weaponId: weaponId
            }
        });
        document.dispatchEvent(damageEvent);
        
        // Check for death
        if (this.health <= 0) {
            this.die(attackerId, weaponId);
            return true; // Player died
        }
        
        return false; // Player survived
    }
    
    // Handle player death
    die(killerId = null, weaponId = null) {
        if (!this.isAlive) {
            return; // Already dead
        }
        
        this.isAlive = false;
        this.deathTime = Date.now();
        this.deaths++;
        
        
        
        // Hide player mesh
        if (this.mesh) {
            this.mesh.visible = false;
        }
        
        // Disable physics body
        if (this.physicsManager && this.physicsBody) {
            this.physicsBody.velocity.set(0, 0, 0);
            this.physicsBody.angularVelocity.set(0, 0, 0);
        }
        
        // Trigger death event for UI and game logic
        const deathEvent = new CustomEvent('playerDied', {
            detail: {
                playerId: this.id,
                killerId: killerId,
                weaponId: weaponId,
                position: this.position.clone(),
                stats: {
                    kills: this.kills,
                    deaths: this.deaths,
                    score: this.score
                }
            }
        });
        document.dispatchEvent(deathEvent);
    }
    
    // Respawn the player
    respawn(spawnPosition = null) {
        if (this.isAlive) {
            return false; // Already alive
        }
        
        // Reset health and status
        this.health = this.maxHealth;
        this.isAlive = true;
        this.deathTime = 0;
        
        // Set spawn position
        if (spawnPosition) {
            this.moveTo(spawnPosition.x, spawnPosition.y, spawnPosition.z);
        } else {
            // Default spawn position
            this.moveTo(0, 2, 5);
        }
        
        // Show player mesh
        if (this.mesh) {
            this.mesh.visible = true;
        }
        
        // Reset physics body
        if (this.physicsManager && this.physicsBody) {
            this.physicsBody.velocity.set(0, 0, 0);
            this.physicsBody.angularVelocity.set(0, 0, 0);
        }
        
        
        
        // Trigger respawn event
        const respawnEvent = new CustomEvent('playerRespawned', {
            detail: {
                playerId: this.id,
                position: this.position.clone(),
                health: this.health
            }
        });
        document.dispatchEvent(respawnEvent);
        
        return true;
    }
    
    // Heal the player
    heal(amount) {
        if (!this.isAlive || amount <= 0) {
            return false;
        }
        
        const previousHealth = this.health;
        this.health = Math.min(this.maxHealth, this.health + amount);
        
        
        
        // Trigger heal event
        const healEvent = new CustomEvent('playerHealed', {
            detail: {
                playerId: this.id,
                healAmount: amount,
                health: this.health,
                previousHealth: previousHealth
            }
        });
        document.dispatchEvent(healEvent);
        
        return true;
    }
    
    // Add kill to player stats with enhanced scoring
    addKill(victimId = null, weaponId = null, isHeadshot = false) {
        this.kills++;
        
        // Calculate score based on weapon and shot type
        let killScore = this.calculateKillScore(weaponId, isHeadshot);
        this.score += killScore;
        
        // Trigger kill event
        const killEvent = new CustomEvent('playerKill', {
            detail: {
                killerId: this.id,
                victimId: victimId,
                weaponId: weaponId,
                isHeadshot: isHeadshot,
                scoreGained: killScore,
                kills: this.kills,
                score: this.score
            }
        });
        document.dispatchEvent(killEvent);
    }
    
    // Calculate score for a kill based on weapon and shot type
    calculateKillScore(weaponId = null, isHeadshot = false) {
        let baseScore = 100; // Base kill score
        
        // Weapon-based score modifiers
        const weaponScores = {
            1: 100, // Assault rifle - standard
            2: 120, // Pistol - slightly higher for skill
            3: 150  // Knife - highest for melee kill
        };
        
        if (weaponId && weaponScores[weaponId]) {
            baseScore = weaponScores[weaponId];
        }
        
        // Headshot bonus
        if (isHeadshot) {
            baseScore += 50;
        }
        
        return baseScore;
    }
    
    // Add assist score (when player damages enemy but doesn't get kill)
    addAssist(victimId = null, damageDealt = 0) {
        const assistScore = Math.floor(damageDealt * 0.5); // 0.5 points per damage dealt
        this.score += assistScore;
        
        // Trigger assist event
        const assistEvent = new CustomEvent('playerAssist', {
            detail: {
                assisterId: this.id,
                victimId: victimId,
                damageDealt: damageDealt,
                scoreGained: assistScore,
                score: this.score
            }
        });
        document.dispatchEvent(assistEvent);
    }
    
    // Add bonus score for various achievements
    addBonusScore(bonusType, amount = 0) {
        this.score += amount;
        
        // Trigger bonus score event
        const bonusEvent = new CustomEvent('playerBonusScore', {
            detail: {
                playerId: this.id,
                bonusType: bonusType,
                scoreGained: amount,
                score: this.score
            }
        });
        document.dispatchEvent(bonusEvent);
    }
    
    // Get player health status
    getHealthStatus() {
        return {
            health: this.health,
            maxHealth: this.maxHealth,
            healthPercent: (this.health / this.maxHealth) * 100,
            isAlive: this.isAlive,
            lastDamageTime: this.lastDamageTime
        };
    }
    
    // Get player stats
    getStats() {
        return {
            kills: this.kills,
            deaths: this.deaths,
            score: this.score,
            health: this.health,
            maxHealth: this.maxHealth,
            isAlive: this.isAlive
        };
    }
    
    // Check if player can respawn
    canRespawn() {
        if (this.isAlive) {
            return false;
        }
        
        const timeSinceDeath = Date.now() - this.deathTime;
        return timeSinceDeath >= this.respawnDelay;
    }
    
    // Get time remaining until respawn
    getRespawnTimeRemaining() {
        if (this.isAlive) {
            return 0;
        }
        
        const timeSinceDeath = Date.now() - this.deathTime;
        const remaining = Math.max(0, this.respawnDelay - timeSinceDeath);
        return Math.ceil(remaining / 1000); // Return in seconds
    }
    
    // Method to dispose of resources
    dispose() {
        // Remove event listeners
        if (this.boundKeyDown) {
            document.removeEventListener('keydown', this.boundKeyDown);
        }
        if (this.boundKeyUp) {
            document.removeEventListener('keyup', this.boundKeyUp);
        }
        
        // Remove physics body
        if (this.physicsManager && this.physicsBody) {
            this.physicsManager.removeBody(this.id);
        }
        
        // Dispose of geometry and materials
        if (this.mesh) {
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            if (this.headMesh) {
                this.headMesh.geometry.dispose();
                this.headMesh.material.dispose();
            }
        }
    }
}