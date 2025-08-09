// Browser FPS Game - Client Entry Point
import * as THREE from 'three';
import { test3DScene } from './test-3d-scene.js';
import { Player } from './player.js';
import { CameraController } from './camera-controller.js';
import { PhysicsManager } from './physics-manager.js';
import { MapManager } from './map-manager.js';
import { WeaponSystem } from './weapon-system.js';
import { UIManager } from './ui-manager.js';
import { NetworkManager } from './network-manager.js';



class GameEngine {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.testCube = null;
        this.animationId = null;
        this.player = null;
        this.cameraController = null;
        this.physicsManager = null;
        this.mapManager = null;
        this.weaponSystem = null;
        this.uiManager = null;
        this.networkManager = null;
        this.lastTime = 0;
        this.otherPlayers = new Map(); // Store other players in the game
    }

    init() {
        try {
            console.log('🎮 Starting game initialization...');
            
            console.log('📦 Step 1: Initializing scene...');
            this.initScene();
            
            console.log('📷 Step 2: Initializing camera...');
            this.initCamera();
            
            console.log('🖥️ Step 3: Initializing renderer...');
            this.initRenderer();
            
            console.log('💡 Step 4: Adding lighting...');
            this.initLighting();
            
            console.log('⚡ Step 5: Initializing physics...');
            this.initPhysics();
            
            console.log('🗺️ Step 6: Initializing map manager...');
            this.initMapManager();
            
            console.log('📦 Step 7: Creating test objects...');
            this.initTestObjects();
            
            console.log('👤 Step 8: Initializing player...');
            this.initPlayer();
            
            console.log('🎯 Step 9: Initializing camera controller...');
            this.initCameraController();
            
            console.log('🔫 Step 10: Initializing weapon system...');
            this.initWeaponSystem();
            
            console.log('🖼️ Step 11: Initializing UI manager...');
            this.initUIManager();
            
            console.log('🌐 Step 12: Initializing network manager...');
            this.initNetworkManager();
            
            console.log('🔄 Step 13: Starting render loop...');
            this.startRenderLoop();
            
            console.log('✅ Game initialization completed successfully!');
            
        } catch (error) {
            console.error('❌ Game initialization failed:', error);
            this.showInitializationError(error);
            throw error;
        }
    }

    initScene() {
        // Three.js シーンの初期化
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue background
    }

    initCamera() {
        // カメラ設定 - PerspectiveCamera for FPS view
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        this.camera.position.set(0, 2, 5); // Position camera slightly above ground and back
        this.camera.lookAt(0, 0, 0); // Look at origin
    }

    initRenderer() {
        try {
            // Check WebGL support
            const testCanvas = document.createElement('canvas');
            const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
            if (!gl) {
                throw new Error('WebGL is not supported in this browser. Please use a modern browser with WebGL support.');
            }
            console.log('✅ WebGL support confirmed');

            // レンダラーの設定
            this.renderer = new THREE.WebGLRenderer({ antialias: true });
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            
            console.log(`📐 Renderer size set: ${window.innerWidth}x${window.innerHeight}`);
            
            // Add renderer to DOM
            const gameContainer = document.getElementById('gameContainer');
            if (!gameContainer) {
                throw new Error('gameContainer element not found in DOM. Make sure the HTML contains <div id="gameContainer"></div>');
            }
            
            // Clear any existing content
            gameContainer.innerHTML = '';
            gameContainer.appendChild(this.renderer.domElement);
            
            console.log('🖥️ Renderer added to DOM');
            
            // Verify canvas is properly sized and visible
            const canvas = this.renderer.domElement;
            const computedStyle = window.getComputedStyle(canvas);
            console.log(`🎨 Canvas style - width: ${computedStyle.width}, height: ${computedStyle.height}, display: ${computedStyle.display}`);
            
            if (computedStyle.display === 'none') {
                console.warn('⚠️ Canvas display is set to none - this may cause rendering issues');
            }
            
        } catch (error) {
            console.error('❌ Renderer initialization failed:', error);
            throw error;
        }
    }

    initLighting() {
        // 基本的なライティング設定
        
        // Ambient light for general illumination
        const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
        this.scene.add(ambientLight);
        
        // Directional light (like sun) for shadows and main lighting
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 10, 5);
        directionalLight.castShadow = true;
        
        // Configure shadow properties
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 50;
        directionalLight.shadow.camera.left = -10;
        directionalLight.shadow.camera.right = 10;
        directionalLight.shadow.camera.top = 10;
        directionalLight.shadow.camera.bottom = -10;
        
        this.scene.add(directionalLight);
    }

    initPhysics() {
        // Initialize physics manager
        this.physicsManager = new PhysicsManager();
        
    }

    initMapManager() {
        // Initialize map manager and create test map
        this.mapManager = new MapManager(this.scene, this.physicsManager);
        this.mapManager.createTestMap();
        
    }

    initTestObjects() {
        // シンプルなテストオブジェクト（立方体）の表示
        
        // Create cube geometry and material
        const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
        const cubeMaterial = new THREE.MeshLambertMaterial({ color: 0x00ff00 });
        
        this.testCube = new THREE.Mesh(cubeGeometry, cubeMaterial);
        this.testCube.position.set(0, 8, 0); // Position cube higher to test physics with new map
        this.testCube.castShadow = true;
        this.testCube.receiveShadow = true;
        this.testCube.name = 'testCube';
        
        // Add health for weapon testing
        this.testCube.userData.health = 100;
        this.testCube.userData.maxHealth = 100;
        
        this.scene.add(this.testCube);
        
        // Add additional target cubes for weapon testing
        const targetPositions = [
            { x: -5, y: 1, z: -10 },
            { x: 5, y: 1, z: -10 },
            { x: 0, y: 1, z: -15 }
        ];
        
        targetPositions.forEach((pos, index) => {
            const targetGeometry = new THREE.BoxGeometry(1, 1, 1);
            const targetMaterial = new THREE.MeshLambertMaterial({ color: 0xff0000 });
            const target = new THREE.Mesh(targetGeometry, targetMaterial);
            
            target.position.set(pos.x, pos.y, pos.z);
            target.castShadow = true;
            target.receiveShadow = true;
            target.name = `target${index + 1}`;
            
            // Add health for weapon testing
            target.userData.health = 50;
            target.userData.maxHealth = 50;
            
            this.scene.add(target);
        });
        
        // Create physics body for the test cube
        if (this.physicsManager) {
            const cubeBody = this.physicsManager.createBoxBody(
                'testCube',
                { x: 1, y: 1, z: 1 }, // size
                { x: 0, y: 8, z: 0 }, // position
                1 // mass
            );
            
            // Link the mesh to physics body for synchronization
            this.physicsManager.meshes.set('testCube', this.testCube);
        }
        
        // Note: Ground plane and obstacles are now handled by MapManager
    }


    initPlayer() {
        // Initialize player character with physics at a spawn point
        const spawnPoint = this.mapManager ? this.mapManager.getRandomSpawnPoint() : { x: 0, y: 1, z: 3 };
        this.player = new Player('player1', spawnPoint, { x: 0, y: 0, z: 0 }, this.physicsManager);
        this.scene.add(this.player.getMesh());
        
        
    }

    initCameraController() {
        // Initialize camera controller for mouse look
        this.cameraController = new CameraController(this.camera, this.renderer.domElement);
        
        // Connect camera controller to player for camera-relative movement
        if (this.player) {
            this.player.setCameraController(this.cameraController);
        }
        
        // Update UI based on pointer lock status
        this.updateUI();
        
        
    }

    initWeaponSystem() {
        // Initialize weapon system
        this.weaponSystem = new WeaponSystem(this.scene, this.physicsManager);
        
        // Set camera reference for shooting calculations
        if (this.camera) {
            this.weaponSystem.setCamera(this.camera);
        }
        
        
    }

    initUIManager() {
        // Initialize UI manager
        this.uiManager = new UIManager();
        
        // Setup respawn event handler
        document.addEventListener('playerRespawn', () => {
            this.respawnPlayer();
        });
        
        
    }

    initNetworkManager() {
        try {
            // Initialize network manager
            this.networkManager = new NetworkManager();
            console.log('✅ NetworkManager initialized');
        
        // Set up network event handlers
        this.networkManager.onConnection(() => {
            console.log('🌐 Network connected, setting up multiplayer event handlers...');
            this.uiManager.showConnectionStatus('Connected', 'success');
            
            // Set up multiplayer event handlers after connection is established
            this.setupMultiplayerEventHandlers();
        });
        
        this.networkManager.onDisconnection((reason) => {
            
            this.uiManager.showConnectionStatus('Disconnected', 'error');
        });
        
        this.networkManager.onGameStateUpdate((gameState) => {
            this.handleGameStateUpdate(gameState);
        });
        
        this.networkManager.onPlayerUpdate((updateData) => {
            this.handleOtherPlayerUpdate(updateData);
        });
        
        this.networkManager.onPlayerJoined((playerData) => {
            this.handlePlayerJoined(playerData);
        });
        
        this.networkManager.onPlayerLeft((playerId) => {
            this.handlePlayerLeft(playerId);
        });
        
        this.networkManager.onPlayerShoot((shootData) => {
            this.handleOtherPlayerShoot(shootData);
        });
        
        // Connect to server
        const playerName = `Player_${Math.floor(Math.random() * 1000)}`;
        this.networkManager.connect(playerName);
        
            // Set network manager on weapon system
            if (this.weaponSystem) {
                this.weaponSystem.setNetworkManager(this.networkManager);
            }
            
        } catch (error) {
            console.warn('⚠️ NetworkManager initialization failed, running in offline mode:', error.message);
            this.networkManager = null;
            
            // Show offline mode notification
            if (this.uiManager) {
                this.uiManager.showConnectionStatus('Offline Mode', 'warning');
            }
        }
    }
    
    updateUI() {
        if (this.uiManager) {
            // Get player stats (mock data for now - will be real when player health system is implemented)
            const playerStats = {
                health: 100, // TODO: Get from player when health system is implemented
                maxHealth: 100,
                score: 0, // TODO: Implement scoring system
                kills: 0, // TODO: Implement kill tracking
                deaths: 0 // TODO: Implement death tracking
            };
            
            // Get weapon stats
            let weaponStats = null;
            if (this.weaponSystem) {
                const weaponStatus = this.weaponSystem.getStatus();
                if (weaponStatus.currentWeapon) {
                    weaponStats = {
                        currentWeapon: weaponStatus.currentWeapon,
                        ammo: weaponStatus.currentWeapon.currentAmmo,
                        maxAmmo: weaponStatus.currentWeapon.maxAmmo,
                        isReloading: weaponStatus.currentWeapon.isReloading
                    };
                }
            }
            
            this.uiManager.updateHUD(playerStats, weaponStats);
        }
    }

    respawnPlayer() {
        if (this.player && this.mapManager) {
            // Get a random spawn point
            const spawnPoint = this.mapManager.getRandomSpawnPoint();
            
            // Move player to spawn point
            this.player.moveTo(spawnPoint.x, spawnPoint.y, spawnPoint.z);
            
            // Reset player health (when health system is implemented)
            // this.player.health = this.player.maxHealth;
            
            
        }
    }

    startRenderLoop() {
        try {
            let frameCount = 0;
            const startTime = Date.now();
            
            // レンダリングループの実装
            const animate = (currentTime) => {
                try {
                    this.animationId = requestAnimationFrame(animate);
                    
                    // Calculate delta time in seconds
                    const deltaTime = this.lastTime ? (currentTime - this.lastTime) / 1000 : 0;
                    this.lastTime = currentTime;
                    
                    this.update(deltaTime);
                    this.render();
                    
                    frameCount++;
                    
                    // Log FPS every 300 frames (about every 5 seconds at 60fps)
                    if (frameCount % 300 === 0) {
                        const elapsed = Date.now() - startTime;
                        const fps = (frameCount / elapsed * 1000).toFixed(1);
                        console.log(`🎯 Rendering at ${fps} FPS (frame ${frameCount})`);
                    }
                    
                } catch (error) {
                    console.error('❌ Render loop error:', error);
                    // Don't stop the loop completely, but log the error
                }
            };
            
            animate();
            console.log('🔄 Render loop started successfully');
            
        } catch (error) {
            console.error('❌ Failed to start render loop:', error);
            throw error;
        }
    }

    update(deltaTime) {
        // Update physics simulation
        if (this.physicsManager) {
            this.physicsManager.update(deltaTime);
        }
        
        // Update player
        if (this.player) {
            this.player.update(deltaTime);
            
            // Update camera position to follow player (FPS style)
            if (this.cameraController) {
                const playerPos = this.player.getPosition();
                // Position camera at player's eye level
                this.cameraController.setPosition(playerPos.x, playerPos.y + 0.8, playerPos.z);
            }
            
            // Send player position updates to server
            this.sendPlayerUpdate();
        }
        
        // Update weapon system
        if (this.weaponSystem) {
            this.weaponSystem.update(deltaTime);
        }
        
        // Update other players
        this.updateOtherPlayers(deltaTime);
        
        // Update UI with current game state
        this.updateUI();
    }

    render() {
        try {
            // Render the scene
            if (this.renderer && this.scene && this.camera) {
                this.renderer.render(this.scene, this.camera);
            } else {
                console.warn('⚠️ Render called but renderer, scene, or camera is not initialized');
            }
        } catch (error) {
            console.error('❌ Render error:', error);
        }
    }

    handleResize() {
        // Handle window resize
        if (this.camera && this.renderer) {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            console.log(`🔄 Window resized: ${window.innerWidth}x${window.innerHeight}`);
        }
    }

    showInitializationError(error) {
        // Show error message on screen
        const errorDisplay = document.createElement('div');
        errorDisplay.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255, 0, 0, 0.9);
            color: white;
            padding: 20px;
            border-radius: 10px;
            font-family: Arial, sans-serif;
            text-align: center;
            z-index: 10000;
            max-width: 500px;
        `;
        errorDisplay.innerHTML = `
            <h2>🚨 Game Initialization Failed</h2>
            <p><strong>Error:</strong> ${error.message}</p>
            <p>Please check the browser console for more details.</p>
            <button onclick="location.reload()" style="
                background: #fff;
                color: #000;
                border: none;
                padding: 10px 20px;
                border-radius: 5px;
                cursor: pointer;
                margin-top: 10px;
            ">Reload Page</button>
        `;
        document.body.appendChild(errorDisplay);
    }

    dispose() {
        try {
            console.log('🧹 Disposing game resources...');
            
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
            
            if (this.networkManager) {
                this.networkManager.disconnect();
            }
            
            if (this.renderer) {
                this.renderer.dispose();
            }
            
            console.log('✅ Game resources disposed');
        } catch (error) {
            console.error('❌ Error disposing game resources:', error);
        }
    }

    // Network-related methods
    sendPlayerUpdate() {
        if (!this.networkManager || !this.networkManager.socket || !this.player) return;
        
        try {
            const playerPos = this.player.getPosition();
            const playerRot = this.player.getRotation();
            
            const updateData = {
                position: playerPos,
                rotation: playerRot
            };
            
            this.networkManager.sendPlayerUpdate(updateData);
        } catch (error) {
            console.warn('⚠️ Failed to send player update:', error.message);
        }
    }
    
    handleGameStateUpdate(gameState) {
        
        
        // Update other players based on game state
        if (gameState.players) {
            gameState.players.forEach(playerData => {
                if (playerData.id !== this.networkManager.playerId) {
                    this.updateOrCreateOtherPlayer(playerData);
                }
            });
        }
    }
    
    handleOtherPlayerUpdate(updateData) {
        const otherPlayer = this.otherPlayers.get(updateData.playerId);
        if (otherPlayer) {
            // Store target position for smooth interpolation
            if (updateData.position) {
                otherPlayer.targetPosition = new THREE.Vector3(
                    updateData.position.x,
                    updateData.position.y,
                    updateData.position.z
                );
                otherPlayer.lastUpdateTime = Date.now();
            }
            
            // Store target rotation for smooth interpolation
            if (updateData.rotation) {
                otherPlayer.targetRotation = new THREE.Euler(
                    updateData.rotation.x,
                    updateData.rotation.y,
                    updateData.rotation.z
                );
            }
            
            // Update player state
            if (updateData.health !== undefined) {
                otherPlayer.data.health = updateData.health;
                otherPlayer.data.isAlive = updateData.isAlive;
            }
            
            // Update weapon state
            if (updateData.currentWeapon !== undefined) {
                otherPlayer.data.currentWeapon = updateData.currentWeapon;
                this.updateOtherPlayerWeaponVisual(otherPlayer);
            }
        }
    }
    
    handlePlayerJoined(playerData) {
        
        this.createOtherPlayer(playerData);
    }
    
    handlePlayerLeft(playerId) {
        
        this.removeOtherPlayer(playerId);
    }
    
    handleOtherPlayerShoot(shootData) {
        
        
        const otherPlayer = this.otherPlayers.get(shootData.playerId);
        if (otherPlayer) {
            // Create muzzle flash effect
            this.createMuzzleFlash(otherPlayer.mesh.position);
            
            // Create bullet trail if projectile data is available
            if (shootData.projectile) {
                this.createBulletTrail(shootData.projectile);
            }
            
            // Play shooting sound effect
            this.playShootingSound(shootData.weapon || 1);
            
            // Update player's ammo display if available
            if (shootData.ammo) {
                otherPlayer.data.ammo = shootData.ammo;
            }
        }
    }
    
    createOtherPlayer(playerData) {
        // Create a simple representation of other players
        const geometry = new THREE.CapsuleGeometry(0.3, 1.5, 4, 8);
        const material = new THREE.MeshLambertMaterial({ color: 0xff6600 }); // Orange color to distinguish from local player
        const mesh = new THREE.Mesh(geometry, material);
        
        mesh.position.set(
            playerData.position.x,
            playerData.position.y,
            playerData.position.z
        );
        
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.name = `otherPlayer_${playerData.id}`;
        
        // Create name tag
        const nameTag = this.createPlayerNameTag(playerData.name);
        nameTag.position.set(0, 1.2, 0);
        mesh.add(nameTag);
        
        // Create weapon visual placeholder
        const weaponMesh = this.createWeaponVisual(playerData.currentWeapon || 1);
        weaponMesh.position.set(0.3, 0.5, -0.2);
        mesh.add(weaponMesh);
        
        this.scene.add(mesh);
        
        // Store player data with interpolation properties
        this.otherPlayers.set(playerData.id, {
            id: playerData.id,
            name: playerData.name,
            mesh: mesh,
            nameTag: nameTag,
            weaponMesh: weaponMesh,
            data: playerData,
            targetPosition: new THREE.Vector3().copy(mesh.position),
            targetRotation: new THREE.Euler().copy(mesh.rotation),
            lastUpdateTime: Date.now(),
            interpolationSpeed: 10.0 // Units per second for smooth movement
        });
    }
    
    updateOrCreateOtherPlayer(playerData) {
        if (this.otherPlayers.has(playerData.id)) {
            // Update existing player
            const otherPlayer = this.otherPlayers.get(playerData.id);
            otherPlayer.data = playerData;
            
            // Update position
            otherPlayer.mesh.position.set(
                playerData.position.x,
                playerData.position.y,
                playerData.position.z
            );
        } else {
            // Create new player
            this.createOtherPlayer(playerData);
        }
    }
    
    removeOtherPlayer(playerId) {
        const otherPlayer = this.otherPlayers.get(playerId);
        if (otherPlayer) {
            this.scene.remove(otherPlayer.mesh);
            otherPlayer.mesh.geometry.dispose();
            otherPlayer.mesh.material.dispose();
            this.otherPlayers.delete(playerId);
        }
    }
    
    updateOtherPlayers(deltaTime) {
        // Update other players with smooth interpolation
        this.otherPlayers.forEach(otherPlayer => {
            // Smooth position interpolation
            if (otherPlayer.targetPosition) {
                const currentPos = otherPlayer.mesh.position;
                const targetPos = otherPlayer.targetPosition;
                const distance = currentPos.distanceTo(targetPos);
                
                if (distance > 0.01) { // Only interpolate if there's meaningful distance
                    const interpolationSpeed = otherPlayer.interpolationSpeed * deltaTime;
                    const t = Math.min(interpolationSpeed / distance, 1.0);
                    
                    currentPos.lerp(targetPos, t);
                }
            }
            
            // Smooth rotation interpolation
            if (otherPlayer.targetRotation) {
                const currentRot = otherPlayer.mesh.rotation;
                const targetRot = otherPlayer.targetRotation;
                
                // Interpolate each axis separately
                const rotSpeed = 5.0 * deltaTime; // Rotation speed
                currentRot.x = THREE.MathUtils.lerp(currentRot.x, targetRot.x, rotSpeed);
                currentRot.y = THREE.MathUtils.lerp(currentRot.y, targetRot.y, rotSpeed);
                currentRot.z = THREE.MathUtils.lerp(currentRot.z, targetRot.z, rotSpeed);
            }
            
            // Update name tag to always face camera
            if (otherPlayer.nameTag && this.camera) {
                otherPlayer.nameTag.lookAt(this.camera.position);
            }
            
            // Handle death state visualization
            if (otherPlayer.data.health <= 0 && otherPlayer.data.isAlive === false) {
                otherPlayer.mesh.material.opacity = 0.3;
                otherPlayer.mesh.material.transparent = true;
            } else {
                otherPlayer.mesh.material.opacity = 1.0;
                otherPlayer.mesh.material.transparent = false;
            }
        });
    }

    // Helper methods for multiplayer synchronization
    createPlayerNameTag(playerName) {
        // Create a simple text sprite for player name
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 64;
        
        context.fillStyle = 'rgba(0, 0, 0, 0.8)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.fillStyle = 'white';
        context.font = '20px Arial';
        context.textAlign = 'center';
        context.fillText(playerName, canvas.width / 2, canvas.height / 2 + 7);
        
        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(material);
        sprite.scale.set(2, 0.5, 1);
        
        return sprite;
    }
    
    createWeaponVisual(weaponId) {
        // Create a simple weapon representation
        const weaponGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.5);
        const weaponMaterial = new THREE.MeshLambertMaterial({ color: 0x333333 });
        const weaponMesh = new THREE.Mesh(weaponGeometry, weaponMaterial);
        weaponMesh.name = 'weaponVisual';
        return weaponMesh;
    }
    
    updateOtherPlayerWeaponVisual(otherPlayer) {
        // Update weapon visual based on current weapon
        if (otherPlayer.weaponMesh) {
            const weaponColors = {
                1: 0x333333, // Assault rifle - dark gray
                2: 0x666666, // Pistol - medium gray
                3: 0x999999  // Knife - light gray
            };
            
            const color = weaponColors[otherPlayer.data.currentWeapon] || 0x333333;
            otherPlayer.weaponMesh.material.color.setHex(color);
        }
    }
    
    createMuzzleFlash(position) {
        // Create a temporary muzzle flash effect
        const flashGeometry = new THREE.SphereGeometry(0.2, 8, 6);
        const flashMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffff00,
            transparent: true,
            opacity: 0.8
        });
        const flash = new THREE.Mesh(flashGeometry, flashMaterial);
        
        flash.position.copy(position);
        flash.position.y += 0.5; // Adjust to weapon height
        this.scene.add(flash);
        
        // Remove flash after short duration
        setTimeout(() => {
            this.scene.remove(flash);
            flash.geometry.dispose();
            flash.material.dispose();
        }, 100);
    }
    
    createBulletTrail(projectile) {
        // Create a visual bullet trail
        const trailGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.5, 8);
        const trailMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffff00,
            transparent: true,
            opacity: 0.6
        });
        const trail = new THREE.Mesh(trailGeometry, trailMaterial);
        
        trail.position.set(
            projectile.position.x,
            projectile.position.y,
            projectile.position.z
        );
        
        // Orient trail in direction of movement
        const direction = new THREE.Vector3(
            projectile.direction.x,
            projectile.direction.y,
            projectile.direction.z
        );
        trail.lookAt(trail.position.clone().add(direction));
        trail.rotateX(Math.PI / 2); // Adjust for cylinder orientation
        
        this.scene.add(trail);
        
        // Remove trail after short duration
        setTimeout(() => {
            this.scene.remove(trail);
            trail.geometry.dispose();
            trail.material.dispose();
        }, 200);
    }
    
    playShootingSound(weaponId) {
        // Play weapon sound effect (placeholder - would use Web Audio API in full implementation)
        
        // TODO: Implement actual audio playback
    }
    
    setupMultiplayerEventHandlers() {
        // Set up additional network event handlers for multiplayer synchronization
        
        // Check if socket is available
        if (!this.networkManager || !this.networkManager.socket) {
            console.warn('⚠️ NetworkManager socket not available, deferring event handler setup');
            return;
        }
        
        console.log('🔗 Setting up multiplayer event handlers...');
        
        // Handle player damage events
        this.networkManager.socket.on('player-damaged', (damageData) => {
            this.handlePlayerDamaged(damageData);
        });
        
        // Handle player kill events
        this.networkManager.socket.on('player-killed', (killData) => {
            this.handlePlayerKilled(killData);
        });
        
        // Handle player respawn events
        this.networkManager.socket.on('player-respawned', (respawnData) => {
            this.handlePlayerRespawned(respawnData);
        });
        
        // Handle player shot events (with projectile data)
        this.networkManager.socket.on('player-shot', (shotData) => {
            this.handlePlayerShot(shotData);
        });
        
        console.log('✅ Multiplayer event handlers set up successfully');
    }
    
    handlePlayerDamaged(damageData) {
        
        
        if (damageData.playerId === this.networkManager.playerId) {
            // Local player was damaged
            this.showDamageEffect();
            this.uiManager.showDamageIndicator(damageData.damage);
            
            // Update local player health (when health system is implemented)
            // this.player.health = damageData.health;
        } else {
            // Other player was damaged
            const otherPlayer = this.otherPlayers.get(damageData.playerId);
            if (otherPlayer) {
                otherPlayer.data.health = damageData.health;
                this.createDamageNumber(otherPlayer.mesh.position, damageData.damage);
            }
        }
    }
    
    handlePlayerKilled(killData) {
        
        
        if (killData.victimId === this.networkManager.playerId) {
            // Local player was killed
            this.handleLocalPlayerDeath(killData);
        } else {
            // Other player was killed
            const victim = this.otherPlayers.get(killData.victimId);
            if (victim) {
                victim.data.isAlive = false;
                victim.data.health = 0;
                this.createDeathEffect(victim.mesh.position);
            }
        }
        
        // Update kill feed
        this.uiManager.addKillFeedEntry(killData);
    }
    
    handlePlayerRespawned(respawnData) {
        
        
        if (respawnData.playerId === this.networkManager.playerId) {
            // Local player respawned (handled elsewhere)
            return;
        }
        
        const otherPlayer = this.otherPlayers.get(respawnData.playerId);
        if (otherPlayer) {
            otherPlayer.data.isAlive = true;
            otherPlayer.data.health = respawnData.health;
            otherPlayer.data.ammo = respawnData.ammo;
            
            // Update position
            otherPlayer.mesh.position.set(
                respawnData.position.x,
                respawnData.position.y,
                respawnData.position.z
            );
            otherPlayer.targetPosition.copy(otherPlayer.mesh.position);
            
            // Reset visual state
            otherPlayer.mesh.material.opacity = 1.0;
            otherPlayer.mesh.material.transparent = false;
        }
    }
    
    handlePlayerShot(shotData) {
        
        
        // This is different from handleOtherPlayerShoot - this includes projectile data
        const otherPlayer = this.otherPlayers.get(shotData.playerId);
        if (otherPlayer) {
            // Create muzzle flash
            this.createMuzzleFlash(otherPlayer.mesh.position);
            
            // Update ammo display
            if (shotData.ammo) {
                otherPlayer.data.ammo = shotData.ammo;
            }
            
            // Create projectile visualization if needed
            if (shotData.projectile) {
                this.visualizeProjectile(shotData.projectile);
            }
        }
    }
    
    handleLocalPlayerDeath(killData) {
        // Handle local player death
        
        
        // Show death screen
        this.uiManager.showDeathScreen({
            killer: killData.killerId,
            weapon: killData.weapon,
            respawnTime: 3000
        });
        
        // Disable player controls temporarily
        if (this.player) {
            // TODO: Implement player control disabling
        }
        
        // Auto-respawn after delay
        setTimeout(() => {
            this.respawnPlayer();
        }, 3000);
    }
    
    showDamageEffect() {
        // Show red screen flash when taking damage
        const damageOverlay = document.createElement('div');
        damageOverlay.style.position = 'fixed';
        damageOverlay.style.top = '0';
        damageOverlay.style.left = '0';
        damageOverlay.style.width = '100%';
        damageOverlay.style.height = '100%';
        damageOverlay.style.backgroundColor = 'red';
        damageOverlay.style.opacity = '0.3';
        damageOverlay.style.pointerEvents = 'none';
        damageOverlay.style.zIndex = '1000';
        
        document.body.appendChild(damageOverlay);
        
        // Fade out the effect
        setTimeout(() => {
            damageOverlay.style.transition = 'opacity 0.5s';
            damageOverlay.style.opacity = '0';
            setTimeout(() => {
                document.body.removeChild(damageOverlay);
            }, 500);
        }, 100);
    }
    
    createDamageNumber(position, damage) {
        // Create floating damage number
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 128;
        canvas.height = 64;
        
        context.fillStyle = 'red';
        context.font = 'bold 24px Arial';
        context.textAlign = 'center';
        context.fillText(`-${damage}`, canvas.width / 2, canvas.height / 2 + 8);
        
        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(material);
        sprite.scale.set(1, 0.5, 1);
        sprite.position.copy(position);
        sprite.position.y += 1.5;
        
        this.scene.add(sprite);
        
        // Animate and remove
        const startY = sprite.position.y;
        const animationDuration = 1000;
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / animationDuration;
            
            if (progress < 1) {
                sprite.position.y = startY + progress * 2;
                sprite.material.opacity = 1 - progress;
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(sprite);
                sprite.material.map.dispose();
                sprite.material.dispose();
            }
        };
        animate();
    }
    
    createDeathEffect(position) {
        // Create death particle effect
        const particleCount = 10;
        const particles = [];
        
        for (let i = 0; i < particleCount; i++) {
            const particleGeometry = new THREE.SphereGeometry(0.05, 4, 4);
            const particleMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
            const particle = new THREE.Mesh(particleGeometry, particleMaterial);
            
            particle.position.copy(position);
            particle.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5,
                Math.random() * 3 + 1,
                (Math.random() - 0.5) * 5
            );
            
            this.scene.add(particle);
            particles.push(particle);
        }
        
        // Animate particles
        const animateParticles = () => {
            let activeParticles = 0;
            
            particles.forEach(particle => {
                if (particle.position.y > -5) {
                    particle.position.add(particle.velocity.clone().multiplyScalar(0.016));
                    particle.velocity.y -= 9.8 * 0.016; // Gravity
                    activeParticles++;
                } else {
                    this.scene.remove(particle);
                    particle.geometry.dispose();
                    particle.material.dispose();
                }
            });
            
            if (activeParticles > 0) {
                requestAnimationFrame(animateParticles);
            }
        };
        animateParticles();
    }
    
    visualizeProjectile(projectile) {
        // Create a visual representation of the projectile
        const projectileGeometry = new THREE.SphereGeometry(0.02, 4, 4);
        const projectileMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        const projectileMesh = new THREE.Mesh(projectileGeometry, projectileMaterial);
        
        projectileMesh.position.set(
            projectile.position.x,
            projectile.position.y,
            projectile.position.z
        );
        
        this.scene.add(projectileMesh);
        
        // Animate projectile movement
        const direction = new THREE.Vector3(
            projectile.direction.x,
            projectile.direction.y,
            projectile.direction.z
        );
        
        const speed = projectile.speed || 100;
        const startTime = Date.now();
        const maxDuration = 2000; // 2 seconds max
        
        const animateProjectile = () => {
            const elapsed = Date.now() - startTime;
            
            if (elapsed < maxDuration) {
                const deltaTime = 0.016; // Assume 60 FPS
                projectileMesh.position.add(direction.clone().multiplyScalar(speed * deltaTime));
                requestAnimationFrame(animateProjectile);
            } else {
                this.scene.remove(projectileMesh);
                projectileMesh.geometry.dispose();
                projectileMesh.material.dispose();
            }
        };
        animateProjectile();
    }

    dispose() {
        // Clean up resources
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        if (this.networkManager) {
            this.networkManager.dispose();
        }
        
        if (this.cameraController) {
            this.cameraController.dispose();
        }
        
        if (this.player) {
            this.player.dispose();
        }
        
        if (this.mapManager) {
            this.mapManager.dispose();
        }
        
        if (this.weaponSystem) {
            this.weaponSystem.dispose();
        }
        
        if (this.uiManager) {
            this.uiManager.dispose();
        }
        
        if (this.physicsManager) {
            this.physicsManager.dispose();
        }
        
        // Clean up other players
        this.otherPlayers.forEach(otherPlayer => {
            this.scene.remove(otherPlayer.mesh);
            otherPlayer.mesh.geometry.dispose();
            otherPlayer.mesh.material.dispose();
        });
        this.otherPlayers.clear();
        
        if (this.renderer) {
            this.renderer.dispose();
        }
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM loaded, starting game initialization...');
    
    try {
        // Run tests first
        console.log('🧪 Running 3D scene tests...');
        test3DScene();
        
        console.log('🎮 Creating game engine...');
        const game = new GameEngine();
        
        console.log('⚡ Initializing game...');
        game.init();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            game.handleResize();
        });
        
        // Handle page unload
        window.addEventListener('beforeunload', () => {
            if (game.dispose) {
                game.dispose();
            }
        });
        
        // Make game available globally for debugging
        window.game = game;
        console.log('✅ Game initialization completed and available as window.game');
        
    } catch (error) {
        console.error('💥 Failed to initialize game:', error);
        
        // Show error message on screen
        const errorDisplay = document.createElement('div');
        errorDisplay.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255, 0, 0, 0.9);
            color: white;
            padding: 20px;
            border-radius: 10px;
            font-family: Arial, sans-serif;
            text-align: center;
            z-index: 10000;
            max-width: 500px;
        `;
        errorDisplay.innerHTML = `
            <h2>🚨 Game Failed to Start</h2>
            <p><strong>Error:</strong> ${error.message}</p>
            <p>Please check the browser console for more details.</p>
            <button onclick="location.reload()" style="
                background: #fff;
                color: #000;
                border: none;
                padding: 10px 20px;
                border-radius: 5px;
                cursor: pointer;
                margin-top: 10px;
            ">Reload Page</button>
        `;
        document.body.appendChild(errorDisplay);
    }
});