// Client-side AI Bot representation for FPS Game
import * as THREE from 'three';

export class AIBotClient {
    constructor(botData) {
        this.id = botData.id;
        this.name = botData.name;
        this.isBot = true;
        
        // Position and movement
        this.position = new THREE.Vector3(botData.position.x, botData.position.y, botData.position.z);
        this.rotation = new THREE.Euler(botData.rotation.x, botData.rotation.y, botData.rotation.z);
        this.targetPosition = this.position.clone();
        this.targetRotation = this.rotation.clone();
        
        // Health and status
        this.health = botData.health || 100;
        this.maxHealth = botData.maxHealth || 100;
        this.isAlive = botData.isAlive !== undefined ? botData.isAlive : true;
        
        // Stats
        this.kills = botData.kills || 0;
        this.deaths = botData.deaths || 0;
        this.score = botData.score || 0;
        
        // Weapon system
        this.currentWeapon = botData.currentWeapon || 1;
        this.ammo = botData.ammo || { primary: 30, secondary: 12, melee: 1 };
        
        // AI properties
        this.difficulty = botData.difficulty || 'medium';
        this.state = botData.state || 'patrol';
        
        // Visual representation
        this.mesh = null;
        this.nameTag = null;
        this.healthBar = null;
        
        // Animation properties
        this.interpolationSpeed = 10.0; // How fast to interpolate to target position
        this.lastUpdateTime = Date.now();
        
        // Create visual representation
        this.createBotMesh();
        this.createNameTag();
        this.createHealthBar();
        
        `);
    }
    
    // Create the visual mesh for the bot
    createBotMesh() {
        // Create a simple capsule to represent the bot
        const capsuleGeometry = new THREE.CapsuleGeometry(0.3, 1.5, 4, 8);
        
        // Different colors based on difficulty
        const difficultyColors = {
            easy: 0x00ff00,    // Green
            medium: 0xffaa00,  // Orange
            hard: 0xff0000     // Red
        };
        
        const color = difficultyColors[this.difficulty] || 0xffaa00;
        const capsuleMaterial = new THREE.MeshLambertMaterial({ color: color });
        
        this.mesh = new THREE.Mesh(capsuleGeometry, capsuleMaterial);
        this.mesh.position.copy(this.position);
        this.mesh.rotation.copy(this.rotation);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        
        // Create a simple "head" indicator
        const headGeometry = new THREE.SphereGeometry(0.2, 8, 6);
        const headMaterial = new THREE.MeshLambertMaterial({ color: color * 0.8 });
        this.headMesh = new THREE.Mesh(headGeometry, headMaterial);
        this.headMesh.position.set(0, 0.9, 0);
        this.mesh.add(this.headMesh);
        
        // Add weapon indicator (simple box)
        this.createWeaponMesh();
        
        // Store reference to bot data on mesh for identification
        this.mesh.userData = { botId: this.id, isBot: true };
    }
    
    // Create weapon visual representation
    createWeaponMesh() {
        if (this.weaponMesh) {
            this.mesh.remove(this.weaponMesh);
        }
        
        // Simple weapon representation based on current weapon
        let weaponGeometry, weaponMaterial;
        
        switch (this.currentWeapon) {
            case 1: // Assault rifle
                weaponGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.8);
                weaponMaterial = new THREE.MeshLambertMaterial({ color: 0x333333 });
                break;
            case 2: // Pistol
                weaponGeometry = new THREE.BoxGeometry(0.08, 0.08, 0.3);
                weaponMaterial = new THREE.MeshLambertMaterial({ color: 0x444444 });
                break;
            case 3: // Knife
                weaponGeometry = new THREE.BoxGeometry(0.05, 0.05, 0.2);
                weaponMaterial = new THREE.MeshLambertMaterial({ color: 0x666666 });
                break;
            default:
                weaponGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.5);
                weaponMaterial = new THREE.MeshLambertMaterial({ color: 0x333333 });
        }
        
        this.weaponMesh = new THREE.Mesh(weaponGeometry, weaponMaterial);
        this.weaponMesh.position.set(0.3, 0.5, 0.3);
        this.weaponMesh.rotation.set(0, Math.PI / 4, 0);
        this.mesh.add(this.weaponMesh);
    }
    
    // Create name tag above bot
    createNameTag() {
        // This would typically use a text texture or HTML overlay
        // For now, we'll create a simple colored plane as placeholder
        const nameGeometry = new THREE.PlaneGeometry(1, 0.2);
        const nameMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffffff, 
            transparent: true, 
            opacity: 0.8 
        });
        
        this.nameTag = new THREE.Mesh(nameGeometry, nameMaterial);
        this.nameTag.position.set(0, 2.2, 0);
        this.nameTag.lookAt(0, 2.2, 1); // Face camera (simplified)
        this.mesh.add(this.nameTag);
    }
    
    // Create health bar above bot
    createHealthBar() {
        // Health bar background
        const bgGeometry = new THREE.PlaneGeometry(1, 0.1);
        const bgMaterial = new THREE.MeshBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.7 });
        this.healthBarBg = new THREE.Mesh(bgGeometry, bgMaterial);
        this.healthBarBg.position.set(0, 2.0, 0);
        this.mesh.add(this.healthBarBg);
        
        // Health bar foreground
        const fgGeometry = new THREE.PlaneGeometry(1, 0.1);
        const fgMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.8 });
        this.healthBar = new THREE.Mesh(fgGeometry, fgMaterial);
        this.healthBar.position.set(0, 2.0, 0.001); // Slightly in front
        this.mesh.add(this.healthBar);
        
        this.updateHealthBar();
    }
    
    // Update health bar visual
    updateHealthBar() {
        if (this.healthBar) {
            const healthPercent = this.health / this.maxHealth;
            this.healthBar.scale.x = healthPercent;
            
            // Change color based on health
            if (healthPercent > 0.6) {
                this.healthBar.material.color.setHex(0x00ff00); // Green
            } else if (healthPercent > 0.3) {
                this.healthBar.material.color.setHex(0xffff00); // Yellow
            } else {
                this.healthBar.material.color.setHex(0xff0000); // Red
            }
            
            // Hide health bar if bot is dead
            this.healthBar.visible = this.isAlive;
            this.healthBarBg.visible = this.isAlive;
        }
    }
    
    // Update bot data from server
    updateFromServer(botData) {
        // Update position (will be interpolated)
        this.targetPosition.set(botData.position.x, botData.position.y, botData.position.z);
        this.targetRotation.set(botData.rotation.x, botData.rotation.y, botData.rotation.z);
        
        // Update immediate properties
        const previousHealth = this.health;
        this.health = botData.health;
        this.maxHealth = botData.maxHealth || 100;
        this.isAlive = botData.isAlive;
        this.kills = botData.kills || 0;
        this.deaths = botData.deaths || 0;
        this.score = botData.score || 0;
        this.state = botData.state || 'patrol';
        
        // Update weapon if changed
        if (this.currentWeapon !== botData.currentWeapon) {
            this.currentWeapon = botData.currentWeapon;
            this.createWeaponMesh();
        }
        
        this.ammo = botData.ammo || this.ammo;
        
        // Update visual elements
        this.updateHealthBar();
        this.updateVisibility();
        
        // Show damage effect if health decreased
        if (this.health < previousHealth) {
            this.showDamageEffect();
        }
        
        this.lastUpdateTime = Date.now();
    }
    
    // Update bot position and rotation (called every frame)
    update(deltaTime, camera = null) {
        // Interpolate position
        this.position.lerp(this.targetPosition, this.interpolationSpeed * deltaTime);
        
        // Interpolate rotation
        this.rotation.x += (this.targetRotation.x - this.rotation.x) * this.interpolationSpeed * deltaTime;
        this.rotation.y += (this.targetRotation.y - this.rotation.y) * this.interpolationSpeed * deltaTime;
        this.rotation.z += (this.targetRotation.z - this.rotation.z) * this.interpolationSpeed * deltaTime;
        
        // Update mesh position and rotation
        if (this.mesh) {
            this.mesh.position.copy(this.position);
            this.mesh.rotation.copy(this.rotation);
        }
        
        // Update name tag and health bar to face camera
        if (camera && this.nameTag && this.healthBar) {
            this.nameTag.lookAt(camera.position);
            this.healthBar.lookAt(camera.position);
            this.healthBarBg.lookAt(camera.position);
        }
        
        // Update state-based animations
        this.updateStateAnimation(deltaTime);
    }
    
    // Update animations based on AI state
    updateStateAnimation(deltaTime) {
        if (!this.mesh) return;
        
        const time = Date.now() * 0.001;
        
        switch (this.state) {
            case 'patrol':
                // Gentle bobbing animation
                this.mesh.position.y = this.position.y + Math.sin(time * 2) * 0.05;
                break;
            case 'chase':
                // Faster movement animation
                this.mesh.position.y = this.position.y + Math.sin(time * 4) * 0.1;
                break;
            case 'attack':
                // Aggressive stance - slightly crouched
                this.mesh.position.y = this.position.y - 0.1 + Math.sin(time * 6) * 0.05;
                break;
            case 'search':
                // Looking around animation
                this.headMesh.rotation.y = Math.sin(time * 3) * 0.5;
                break;
        }
    }
    
    // Update visibility based on alive status
    updateVisibility() {
        if (this.mesh) {
            this.mesh.visible = this.isAlive;
        }
    }
    
    // Show damage effect
    showDamageEffect() {
        if (!this.mesh) return;
        
        // Flash red briefly
        const originalColor = this.mesh.material.color.clone();
        this.mesh.material.color.setHex(0xff0000);
        
        setTimeout(() => {
            if (this.mesh && this.mesh.material) {
                this.mesh.material.color.copy(originalColor);
            }
        }, 100);
    }
    
    // Show muzzle flash when bot shoots
    showMuzzleFlash() {
        if (!this.weaponMesh) return;
        
        // Create temporary muzzle flash
        const flashGeometry = new THREE.SphereGeometry(0.1, 6, 4);
        const flashMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffff00, 
            transparent: true, 
            opacity: 0.8 
        });
        
        const muzzleFlash = new THREE.Mesh(flashGeometry, flashMaterial);
        muzzleFlash.position.set(0, 0, 0.4); // At weapon tip
        this.weaponMesh.add(muzzleFlash);
        
        // Remove flash after short duration
        setTimeout(() => {
            if (this.weaponMesh) {
                this.weaponMesh.remove(muzzleFlash);
            }
            flashGeometry.dispose();
            flashMaterial.dispose();
        }, 50);
    }
    
    // Get mesh for adding to scene
    getMesh() {
        return this.mesh;
    }
    
    // Get bot position
    getPosition() {
        return this.position.clone();
    }
    
    // Get bot stats
    getStats() {
        return {
            kills: this.kills,
            deaths: this.deaths,
            score: this.score,
            health: this.health,
            maxHealth: this.maxHealth,
            isAlive: this.isAlive,
            difficulty: this.difficulty,
            state: this.state
        };
    }
    
    // Check if bot is within range of position
    isWithinRange(position, range) {
        return this.position.distanceTo(position) <= range;
    }
    
    // Dispose of resources
    dispose() {
        if (this.mesh) {
            // Dispose of geometries
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            
            if (this.headMesh) {
                this.headMesh.geometry.dispose();
                this.headMesh.material.dispose();
            }
            
            if (this.weaponMesh) {
                this.weaponMesh.geometry.dispose();
                this.weaponMesh.material.dispose();
            }
            
            if (this.nameTag) {
                this.nameTag.geometry.dispose();
                this.nameTag.material.dispose();
            }
            
            if (this.healthBar) {
                this.healthBar.geometry.dispose();
                this.healthBar.material.dispose();
                this.healthBarBg.geometry.dispose();
                this.healthBarBg.material.dispose();
            }
        }
    }
}