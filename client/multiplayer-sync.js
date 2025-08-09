// MultiplayerSync - Handles synchronization of other players and game state
import * as THREE from 'three';

export class MultiplayerSync {
    constructor(networkManager, scene, physicsManager = null) {
        this.networkManager = networkManager;
        this.scene = scene;
        this.physicsManager = physicsManager;
        
        // Track other players
        this.otherPlayers = new Map(); // playerId -> player data
        this.playerMeshes = new Map(); // playerId -> THREE.Mesh
        this.playerInterpolation = new Map(); // playerId -> interpolation data
        
        // Track projectiles
        this.projectiles = new Map(); // projectileId -> projectile data
        this.projectileMeshes = new Map(); // projectileId -> THREE.Mesh
        
        // Synchronization settings
        this.interpolationDelay = 100; // ms - delay for smooth interpolation
        this.maxInterpolationTime = 500; // ms - max time to interpolate
        this.updateRate = 60; // Hz - client update rate
        
        // Local player reference (set externally)
        this.localPlayer = null;
        this.localPlayerId = null;
        
        // Game state
        this.gameState = {
            players: [],
            projectiles: [],
            gameMode: 'deathmatch',
            roomId: null
        };
        
        // Setup network event handlers
        this.setupNetworkHandlers();
        
        // Start update loop
        this.startUpdateLoop();
        
        
    }
    
    setupNetworkHandlers() {
        // Handle other players joining
        this.networkManager.onPlayerJoined((playerData) => {
            this.addOtherPlayer(playerData);
        });
        
        // Handle other players leaving
        this.networkManager.onPlayerLeft((playerId) => {
            this.removeOtherPlayer(playerId);
        });
        
        // Handle player position/rotation updates
        this.networkManager.onPlayerUpdate((updateData) => {
            this.updateOtherPlayer(updateData);
        });
        
        // Handle shooting events
        this.networkManager.onPlayerShoot((shootData) => {
            this.handleOtherPlayerShoot(shootData);
        });
        
        // Handle game state updates
        this.networkManager.onGameStateUpdate((gameState) => {
            this.updateGameState(gameState);
        });
        
        // Handle damage events
        this.networkManager.onPlayerDamaged((damageData) => {
            this.handlePlayerDamaged(damageData);
        });
        
        // Handle kill events
        this.networkManager.onPlayerKilled((killData) => {
            this.handlePlayerKilled(killData);
        });
        
        // Handle respawn events
        this.networkManager.onPlayerRespawned((respawnData) => {
            this.handlePlayerRespawned(respawnData);
        });
    }
    
    setLocalPlayer(player, playerId) {
        this.localPlayer = player;
        this.localPlayerId = playerId;
    }
    
    addOtherPlayer(playerData) {
        if (playerData.id === this.localPlayerId) {
            return; // Don't add local player
        }
        
        
        
        // Store player data
        this.otherPlayers.set(playerData.id, {
            id: playerData.id,
            name: playerData.name,
            position: new THREE.Vector3(
                playerData.position.x,
                playerData.position.y,
                playerData.position.z
            ),
            rotation: new THREE.Euler(
                playerData.rotation.x,
                playerData.rotation.y,
                playerData.rotation.z
            ),
            health: playerData.health || 100,
            isAlive: playerData.isAlive !== false,
            currentWeapon: playerData.currentWeapon || 1,
            lastUpdate: Date.now()
        });
        
        // Create visual representation
        this.createOtherPlayerMesh(playerData.id);
        
        // Initialize interpolation data
        this.playerInterpolation.set(playerData.id, {
            targetPosition: new THREE.Vector3(
                playerData.position.x,
                playerData.position.y,
                playerData.position.z
            ),
            targetRotation: new THREE.Euler(
                playerData.rotation.x,
                playerData.rotation.y,
                playerData.rotation.z
            ),
            lastUpdateTime: Date.now(),
            interpolationStartTime: Date.now()
        });
    }
    
    removeOtherPlayer(playerId) {
        
        
        // Remove mesh from scene
        const mesh = this.playerMeshes.get(playerId);
        if (mesh) {
            this.scene.remove(mesh);
            
            // Dispose of geometry and materials
            mesh.geometry.dispose();
            mesh.material.dispose();
            if (mesh.children.length > 0) {
                mesh.children.forEach(child => {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) child.material.dispose();
                });
            }
        }
        
        // Clean up data
        this.otherPlayers.delete(playerId);
        this.playerMeshes.delete(playerId);
        this.playerInterpolation.delete(playerId);
    }
    
    createOtherPlayerMesh(playerId) {
        // Create a capsule to represent other players (different color from local player)
        const capsuleGeometry = new THREE.CapsuleGeometry(0.3, 1.5, 4, 8);
        const capsuleMaterial = new THREE.MeshLambertMaterial({ color: 0xff6600 });
        
        const mesh = new THREE.Mesh(capsuleGeometry, capsuleMaterial);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // Create a simple "head" indicator
        const headGeometry = new THREE.SphereGeometry(0.2, 8, 6);
        const headMaterial = new THREE.MeshLambertMaterial({ color: 0xcc4400 });
        const headMesh = new THREE.Mesh(headGeometry, headMaterial);
        headMesh.position.set(0, 0.9, 0);
        mesh.add(headMesh);
        
        // Add name tag
        this.addNameTag(mesh, this.otherPlayers.get(playerId)?.name || 'Player');
        
        // Store mesh reference
        this.playerMeshes.set(playerId, mesh);
        this.scene.add(mesh);
        
        // Set initial position
        const playerData = this.otherPlayers.get(playerId);
        if (playerData) {
            mesh.position.copy(playerData.position);
            mesh.rotation.copy(playerData.rotation);
        }
    }
    
    addNameTag(playerMesh, playerName) {
        // Create a simple text sprite for the name tag
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        // Check if context is available (for test environment compatibility)
        if (!context) {
            console.warn('Canvas context not available, skipping name tag creation');
            return;
        }
        
        canvas.width = 256;
        canvas.height = 64;
        
        context.fillStyle = 'rgba(0, 0, 0, 0.8)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.fillStyle = 'white';
        context.font = '24px Arial';
        context.textAlign = 'center';
        context.fillText(playerName, canvas.width / 2, canvas.height / 2 + 8);
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        
        sprite.position.set(0, 2.5, 0);
        sprite.scale.set(2, 0.5, 1);
        
        playerMesh.add(sprite);
    }
    
    updateOtherPlayer(updateData) {
        if (updateData.playerId === this.localPlayerId) {
            return; // Don't update local player
        }
        
        const player = this.otherPlayers.get(updateData.playerId);
        if (!player) {
            return; // Player not found
        }
        
        // Update player data
        if (updateData.position) {
            player.position.set(
                updateData.position.x,
                updateData.position.y,
                updateData.position.z
            );
        }
        
        if (updateData.rotation) {
            player.rotation.set(
                updateData.rotation.x,
                updateData.rotation.y,
                updateData.rotation.z
            );
        }
        
        if (updateData.health !== undefined) {
            player.health = updateData.health;
        }
        
        if (updateData.isAlive !== undefined) {
            player.isAlive = updateData.isAlive;
        }
        
        if (updateData.currentWeapon !== undefined) {
            player.currentWeapon = updateData.currentWeapon;
        }
        
        player.lastUpdate = Date.now();
        
        // Update interpolation target
        const interpolationData = this.playerInterpolation.get(updateData.playerId);
        if (interpolationData) {
            interpolationData.targetPosition.copy(player.position);
            interpolationData.targetRotation.copy(player.rotation);
            interpolationData.lastUpdateTime = Date.now();
            interpolationData.interpolationStartTime = Date.now();
        }
        
        // Update mesh visibility based on alive status
        const mesh = this.playerMeshes.get(updateData.playerId);
        if (mesh) {
            mesh.visible = player.isAlive;
        }
    }
    
    handleOtherPlayerShoot(shootData) {
        if (shootData.playerId === this.localPlayerId) {
            return; // Don't handle local player's shots
        }
        
        
        
        // Create visual projectile
        if (shootData.projectile) {
            this.createProjectile(shootData.projectile);
        }
        
        // Create muzzle flash effect
        this.createMuzzleFlash(shootData.playerId);
        
        // Play shoot sound effect (if audio system exists)
        this.playShootSound(shootData.playerId);
    }
    
    createProjectile(projectileData) {
        // Create a small sphere to represent the projectile
        const geometry = new THREE.SphereGeometry(0.05, 8, 6);
        const material = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        const mesh = new THREE.Mesh(geometry, material);
        
        mesh.position.set(
            projectileData.position.x,
            projectileData.position.y,
            projectileData.position.z
        );
        
        // Store projectile data
        this.projectiles.set(projectileData.id, {
            id: projectileData.id,
            playerId: projectileData.playerId,
            position: new THREE.Vector3(
                projectileData.position.x,
                projectileData.position.y,
                projectileData.position.z
            ),
            direction: new THREE.Vector3(
                projectileData.direction.x,
                projectileData.direction.y,
                projectileData.direction.z
            ),
            speed: projectileData.speed,
            createdAt: Date.now()
        });
        
        this.projectileMeshes.set(projectileData.id, mesh);
        this.scene.add(mesh);
    }
    
    createMuzzleFlash(playerId) {
        const playerMesh = this.playerMeshes.get(playerId);
        if (!playerMesh) return;
        
        // Create a simple muzzle flash effect
        const flashGeometry = new THREE.SphereGeometry(0.2, 8, 6);
        const flashMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffaa00,
            transparent: true,
            opacity: 0.8
        });
        const flashMesh = new THREE.Mesh(flashGeometry, flashMaterial);
        
        // Position flash at weapon location (approximate)
        flashMesh.position.set(0.5, 0.5, -0.8);
        playerMesh.add(flashMesh);
        
        // Remove flash after short duration
        setTimeout(() => {
            playerMesh.remove(flashMesh);
            flashGeometry.dispose();
            flashMaterial.dispose();
        }, 100);
    }
    
    playShootSound(playerId) {
        // Placeholder for audio system integration
        
    }
    
    handlePlayerDamaged(damageData) {
        
        
        // Create damage indicator
        this.createDamageIndicator(damageData.playerId, damageData.damage);
        
        // Update health if it's the local player
        if (damageData.playerId === this.localPlayerId && this.localPlayer) {
            // Local player damage handling would be done by the main game loop
            
        }
    }
    
    handlePlayerKilled(killData) {
        
        
        // Hide killed player mesh
        const killedPlayerMesh = this.playerMeshes.get(killData.victimId);
        if (killedPlayerMesh) {
            killedPlayerMesh.visible = false;
        }
        
        // Create death effect
        this.createDeathEffect(killData.victimId);
        
        // Show kill feed message
        this.showKillFeedMessage(killData);
    }
    
    handlePlayerRespawned(respawnData) {
        
        
        // Show respawned player mesh
        const playerMesh = this.playerMeshes.get(respawnData.playerId);
        if (playerMesh) {
            playerMesh.visible = true;
            playerMesh.position.set(
                respawnData.position.x,
                respawnData.position.y,
                respawnData.position.z
            );
        }
        
        // Update player data
        const player = this.otherPlayers.get(respawnData.playerId);
        if (player) {
            player.health = respawnData.health;
            player.isAlive = true;
            player.position.set(
                respawnData.position.x,
                respawnData.position.y,
                respawnData.position.z
            );
        }
    }
    
    createDamageIndicator(playerId, damage) {
        const playerMesh = this.playerMeshes.get(playerId);
        if (!playerMesh) return;
        
        // Create floating damage text
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        // Check if context is available (for test environment compatibility)
        if (!context) {
            console.warn('Canvas context not available, skipping damage indicator creation');
            return;
        }
        
        canvas.width = 128;
        canvas.height = 64;
        
        context.fillStyle = 'red';
        context.font = 'bold 32px Arial';
        context.textAlign = 'center';
        context.fillText(`-${damage}`, canvas.width / 2, canvas.height / 2 + 8);
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        
        sprite.position.set(0, 3, 0);
        sprite.scale.set(1, 0.5, 1);
        
        playerMesh.add(sprite);
        
        // Animate and remove
        let opacity = 1;
        const fadeInterval = setInterval(() => {
            opacity -= 0.05;
            spriteMaterial.opacity = opacity;
            sprite.position.y += 0.05;
            
            if (opacity <= 0) {
                clearInterval(fadeInterval);
                playerMesh.remove(sprite);
                texture.dispose();
                spriteMaterial.dispose();
            }
        }, 50);
    }
    
    createDeathEffect(playerId) {
        const playerMesh = this.playerMeshes.get(playerId);
        if (!playerMesh) return;
        
        // Create simple particle effect for death
        const particleCount = 10;
        const particles = [];
        
        for (let i = 0; i < particleCount; i++) {
            const particleGeometry = new THREE.SphereGeometry(0.05, 4, 4);
            const particleMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
            const particle = new THREE.Mesh(particleGeometry, particleMaterial);
            
            particle.position.copy(playerMesh.position);
            particle.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 10,
                Math.random() * 5 + 2,
                (Math.random() - 0.5) * 10
            );
            
            particles.push(particle);
            this.scene.add(particle);
        }
        
        // Animate particles
        let time = 0;
        const animateParticles = () => {
            time += 0.016;
            
            particles.forEach(particle => {
                particle.position.add(particle.velocity.clone().multiplyScalar(0.016));
                particle.velocity.y -= 9.8 * 0.016; // Gravity
                particle.material.opacity = Math.max(0, 1 - time * 2);
            });
            
            if (time < 1) {
                requestAnimationFrame(animateParticles);
            } else {
                // Clean up particles
                particles.forEach(particle => {
                    this.scene.remove(particle);
                    particle.geometry.dispose();
                    particle.material.dispose();
                });
            }
        };
        
        animateParticles();
    }
    
    showKillFeedMessage(killData) {
        // This would integrate with a UI system to show kill feed
        
    }
    
    updateGameState(gameState) {
        this.gameState = gameState;
        
        // Update all players from game state
        if (gameState.players) {
            gameState.players.forEach(playerData => {
                if (playerData.id !== this.localPlayerId) {
                    this.updateOtherPlayer({
                        playerId: playerData.id,
                        position: playerData.position,
                        rotation: playerData.rotation,
                        health: playerData.health,
                        isAlive: playerData.isAlive,
                        currentWeapon: playerData.currentWeapon
                    });
                }
            });
        }
        
        // Update projectiles
        if (gameState.projectiles) {
            // Remove old projectiles
            this.projectiles.forEach((projectile, id) => {
                if (!gameState.projectiles.find(p => p.id === id)) {
                    this.removeProjectile(id);
                }
            });
            
            // Add/update current projectiles
            gameState.projectiles.forEach(projectileData => {
                if (!this.projectiles.has(projectileData.id)) {
                    this.createProjectile(projectileData);
                } else {
                    this.updateProjectile(projectileData);
                }
            });
        }
    }
    
    updateProjectile(projectileData) {
        const projectile = this.projectiles.get(projectileData.id);
        const mesh = this.projectileMeshes.get(projectileData.id);
        
        if (projectile && mesh) {
            projectile.position.set(
                projectileData.position.x,
                projectileData.position.y,
                projectileData.position.z
            );
            mesh.position.copy(projectile.position);
        }
    }
    
    removeProjectile(projectileId) {
        const mesh = this.projectileMeshes.get(projectileId);
        if (mesh) {
            this.scene.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
        
        this.projectiles.delete(projectileId);
        this.projectileMeshes.delete(projectileId);
    }
    
    startUpdateLoop() {
        const updateInterval = 1000 / this.updateRate; // ms
        
        setInterval(() => {
            this.update();
        }, updateInterval);
    }
    
    update() {
        const currentTime = Date.now();
        
        // Update player interpolation
        this.updatePlayerInterpolation(currentTime);
        
        // Update projectiles
        this.updateProjectiles();
        
        // Send local player updates to server
        this.sendLocalPlayerUpdate();
    }
    
    updatePlayerInterpolation(currentTime) {
        this.playerInterpolation.forEach((interpolationData, playerId) => {
            const mesh = this.playerMeshes.get(playerId);
            if (!mesh) return;
            
            const timeSinceUpdate = currentTime - interpolationData.lastUpdateTime;
            
            if (timeSinceUpdate < this.maxInterpolationTime) {
                // Interpolate position and rotation
                const interpolationFactor = Math.min(1, timeSinceUpdate / this.interpolationDelay);
                
                mesh.position.lerp(interpolationData.targetPosition, interpolationFactor * 0.1);
                mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, interpolationData.targetRotation.x, interpolationFactor * 0.1);
                mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, interpolationData.targetRotation.y, interpolationFactor * 0.1);
                mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, interpolationData.targetRotation.z, interpolationFactor * 0.1);
            } else {
                // Snap to target if too much time has passed
                mesh.position.copy(interpolationData.targetPosition);
                mesh.rotation.copy(interpolationData.targetRotation);
            }
        });
    }
    
    updateProjectiles() {
        const currentTime = Date.now();
        const projectilesToRemove = [];
        
        this.projectiles.forEach((projectile, id) => {
            // Remove old projectiles
            if (currentTime - projectile.createdAt > 2000) {
                projectilesToRemove.push(id);
                return;
            }
            
            // Update projectile position
            const deltaTime = 0.016; // Assuming 60 FPS
            const movement = projectile.direction.clone().multiplyScalar(projectile.speed * deltaTime);
            projectile.position.add(movement);
            
            // Update mesh position
            const mesh = this.projectileMeshes.get(id);
            if (mesh) {
                mesh.position.copy(projectile.position);
            }
        });
        
        // Remove expired projectiles
        projectilesToRemove.forEach(id => {
            this.removeProjectile(id);
        });
    }
    
    sendLocalPlayerUpdate() {
        if (!this.localPlayer || !this.networkManager.getConnectionStatus().isConnected) {
            return;
        }
        
        // Send player position and rotation to server
        this.networkManager.sendPlayerUpdate({
            position: {
                x: this.localPlayer.position.x,
                y: this.localPlayer.position.y,
                z: this.localPlayer.position.z
            },
            rotation: {
                x: this.localPlayer.rotation.x,
                y: this.localPlayer.rotation.y,
                z: this.localPlayer.rotation.z
            }
        });
    }
    
    // Method to handle local player shooting
    handleLocalPlayerShoot(shootData) {
        // Send shoot data to server
        this.networkManager.sendPlayerShoot(shootData);
    }
    
    // Method to handle local player dealing damage
    handleLocalPlayerDamage(damageData) {
        // Send damage data to server
        if (this.networkManager && this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.sendPlayerDamage(damageData);
        }
    }
    
    // Get other players for collision detection, etc.
    getOtherPlayers() {
        return Array.from(this.otherPlayers.values());
    }
    
    // Get other player meshes for raycasting, etc.
    getOtherPlayerMeshes() {
        return Array.from(this.playerMeshes.values());
    }
    
    // Clean up resources
    dispose() {
        // Remove all other players
        this.otherPlayers.forEach((_, playerId) => {
            this.removeOtherPlayer(playerId);
        });
        
        // Remove all projectiles
        this.projectiles.forEach((_, projectileId) => {
            this.removeProjectile(projectileId);
        });
        
        // Clear data structures
        this.otherPlayers.clear();
        this.playerMeshes.clear();
        this.playerInterpolation.clear();
        this.projectiles.clear();
        this.projectileMeshes.clear();
        
        
    }
}