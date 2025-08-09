// Map Manager for FPS Game - Handles map creation, loading, and collision detection
import * as THREE from 'three';

export class MapManager {
    constructor(scene, physicsManager) {
        this.scene = scene;
        this.physicsManager = physicsManager;
        this.mapObjects = new Map(); // Store all map objects
        this.mapBounds = { min: { x: -50, z: -50 }, max: { x: 50, z: 50 } };
        this.currentMap = null;
        
        
    }
    
    // Create a simple test map with floor, walls, and obstacles
    createTestMap() {
        
        
        this.currentMap = 'testMap';
        
        // Clear existing map objects
        this.clearMap();
        
        // Create floor
        this.createFloor();
        
        // Create boundary walls
        this.createBoundaryWalls();
        
        // Create obstacles
        this.createObstacles();
        
        // Create elevated platforms
        this.createPlatforms();
        
        
        return this.currentMap;
    }
    
    // Create the main floor of the map
    createFloor() {
        const floorSize = { width: 100, height: 100 };
        
        // Visual floor mesh
        const floorGeometry = new THREE.PlaneGeometry(floorSize.width, floorSize.height);
        const floorMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x404040,
            side: THREE.DoubleSide
        });
        
        const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
        floorMesh.rotation.x = -Math.PI / 2; // Make horizontal
        floorMesh.position.set(0, 0, 0);
        floorMesh.receiveShadow = true;
        
        this.scene.add(floorMesh);
        this.mapObjects.set('floor', floorMesh);
        
        // Physics floor (already created in PhysicsManager, but we'll ensure it exists)
        
    }
    
    // Create boundary walls around the map
    createBoundaryWalls() {
        const wallHeight = 5;
        const wallThickness = 1;
        const mapSize = 50; // Half the map size
        
        const walls = [
            // North wall
            { 
                position: { x: 0, y: wallHeight/2, z: -mapSize }, 
                size: { x: mapSize*2, y: wallHeight, z: wallThickness },
                name: 'wall_north'
            },
            // South wall
            { 
                position: { x: 0, y: wallHeight/2, z: mapSize }, 
                size: { x: mapSize*2, y: wallHeight, z: wallThickness },
                name: 'wall_south'
            },
            // East wall
            { 
                position: { x: mapSize, y: wallHeight/2, z: 0 }, 
                size: { x: wallThickness, y: wallHeight, z: mapSize*2 },
                name: 'wall_east'
            },
            // West wall
            { 
                position: { x: -mapSize, y: wallHeight/2, z: 0 }, 
                size: { x: wallThickness, y: wallHeight, z: mapSize*2 },
                name: 'wall_west'
            }
        ];
        
        walls.forEach(wall => {
            this.createWall(wall.name, wall.position, wall.size);
        });
        
        
    }
    
    // Create a single wall
    createWall(name, position, size, color = 0x8B4513) {
        // Visual mesh
        const wallGeometry = new THREE.BoxGeometry(size.x, size.y, size.z);
        const wallMaterial = new THREE.MeshLambertMaterial({ color: color });
        
        const wallMesh = new THREE.Mesh(wallGeometry, wallMaterial);
        wallMesh.position.set(position.x, position.y, position.z);
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        
        this.scene.add(wallMesh);
        this.mapObjects.set(name, wallMesh);
        
        // Physics body
        if (this.physicsManager) {
            const wallBody = this.physicsManager.createBoxBody(
                name,
                size,
                position,
                0 // Static mass
            );
            
            // Link mesh to physics body
            this.physicsManager.meshes.set(name, wallMesh);
        }
    }
    
    // Create various obstacles throughout the map
    createObstacles() {
        const obstacles = [
            // Central structure
            { 
                name: 'central_pillar',
                position: { x: 0, y: 2.5, z: 0 }, 
                size: { x: 2, y: 5, z: 2 },
                color: 0x654321
            },
            
            // Corner obstacles
            { 
                name: 'corner_box_1',
                position: { x: 20, y: 1, z: 20 }, 
                size: { x: 3, y: 2, z: 3 },
                color: 0x8B4513
            },
            { 
                name: 'corner_box_2',
                position: { x: -20, y: 1, z: -20 }, 
                size: { x: 3, y: 2, z: 3 },
                color: 0x8B4513
            },
            { 
                name: 'corner_box_3',
                position: { x: 20, y: 1, z: -20 }, 
                size: { x: 3, y: 2, z: 3 },
                color: 0x8B4513
            },
            { 
                name: 'corner_box_4',
                position: { x: -20, y: 1, z: 20 }, 
                size: { x: 3, y: 2, z: 3 },
                color: 0x8B4513
            },
            
            // Linear barriers
            { 
                name: 'barrier_1',
                position: { x: 10, y: 1, z: 0 }, 
                size: { x: 1, y: 2, z: 8 },
                color: 0x696969
            },
            { 
                name: 'barrier_2',
                position: { x: -10, y: 1, z: 0 }, 
                size: { x: 1, y: 2, z: 8 },
                color: 0x696969
            },
            { 
                name: 'barrier_3',
                position: { x: 0, y: 1, z: 15 }, 
                size: { x: 8, y: 2, z: 1 },
                color: 0x696969
            },
            { 
                name: 'barrier_4',
                position: { x: 0, y: 1, z: -15 }, 
                size: { x: 8, y: 2, z: 1 },
                color: 0x696969
            },
            
            // Small cover objects
            { 
                name: 'cover_1',
                position: { x: 5, y: 0.5, z: 8 }, 
                size: { x: 2, y: 1, z: 1 },
                color: 0x556B2F
            },
            { 
                name: 'cover_2',
                position: { x: -8, y: 0.5, z: -5 }, 
                size: { x: 1, y: 1, z: 2 },
                color: 0x556B2F
            },
            { 
                name: 'cover_3',
                position: { x: 12, y: 0.5, z: -8 }, 
                size: { x: 2, y: 1, z: 1 },
                color: 0x556B2F
            }
        ];
        
        obstacles.forEach(obstacle => {
            this.createObstacle(
                obstacle.name,
                obstacle.position,
                obstacle.size,
                obstacle.color
            );
        });
        
        
    }
    
    // Create a single obstacle
    createObstacle(name, position, size, color = 0x8B4513) {
        // Visual mesh
        const obstacleGeometry = new THREE.BoxGeometry(size.x, size.y, size.z);
        const obstacleMaterial = new THREE.MeshLambertMaterial({ color: color });
        
        const obstacleMesh = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
        obstacleMesh.position.set(position.x, position.y, position.z);
        obstacleMesh.castShadow = true;
        obstacleMesh.receiveShadow = true;
        
        this.scene.add(obstacleMesh);
        this.mapObjects.set(name, obstacleMesh);
        
        // Physics body
        if (this.physicsManager) {
            const obstacleBody = this.physicsManager.createBoxBody(
                name,
                size,
                position,
                0 // Static mass
            );
            
            // Link mesh to physics body
            this.physicsManager.meshes.set(name, obstacleMesh);
        }
    }
    
    // Create elevated platforms for vertical gameplay
    createPlatforms() {
        const platforms = [
            {
                name: 'platform_1',
                position: { x: 25, y: 2, z: 0 },
                size: { x: 8, y: 0.5, z: 8 },
                color: 0x2F4F4F
            },
            {
                name: 'platform_2',
                position: { x: -25, y: 3, z: 0 },
                size: { x: 6, y: 0.5, z: 6 },
                color: 0x2F4F4F
            },
            {
                name: 'platform_3',
                position: { x: 0, y: 4, z: 25 },
                size: { x: 10, y: 0.5, z: 6 },
                color: 0x2F4F4F
            }
        ];
        
        platforms.forEach(platform => {
            this.createPlatform(
                platform.name,
                platform.position,
                platform.size,
                platform.color
            );
        });
        
        
    }
    
    // Create a single platform
    createPlatform(name, position, size, color = 0x2F4F4F) {
        // Visual mesh
        const platformGeometry = new THREE.BoxGeometry(size.x, size.y, size.z);
        const platformMaterial = new THREE.MeshLambertMaterial({ color: color });
        
        const platformMesh = new THREE.Mesh(platformGeometry, platformMaterial);
        platformMesh.position.set(position.x, position.y, position.z);
        platformMesh.castShadow = true;
        platformMesh.receiveShadow = true;
        
        this.scene.add(platformMesh);
        this.mapObjects.set(name, platformMesh);
        
        // Physics body
        if (this.physicsManager) {
            const platformBody = this.physicsManager.createBoxBody(
                name,
                size,
                position,
                0 // Static mass
            );
            
            // Link mesh to physics body
            this.physicsManager.meshes.set(name, platformMesh);
        }
    }
    
    // Load a 3D model for the map (placeholder for future implementation)
    async loadMapModel(modelPath) {
        
        
        // This is a placeholder for 3D model loading functionality
        // In a full implementation, you would use THREE.GLTFLoader or similar
        // to load external 3D models
        
        try {
            // Placeholder implementation
            console.warn('3D model loading not yet implemented');
            return null;
        } catch (error) {
            console.error('Failed to load map model:', error);
            return null;
        }
    }
    
    // Generate physics mesh from visual geometry
    generatePhysicsMesh(visualMesh, name, mass = 0) {
        if (!this.physicsManager || !visualMesh.geometry) {
            return null;
        }
        
        // Get bounding box of the visual mesh
        const boundingBox = new THREE.Box3().setFromObject(visualMesh);
        const size = boundingBox.getSize(new THREE.Vector3());
        const center = boundingBox.getCenter(new THREE.Vector3());
        
        // Create physics body based on the visual mesh
        const physicsBody = this.physicsManager.createBoxBody(
            name,
            { x: size.x, y: size.y, z: size.z },
            { x: center.x, y: center.y, z: center.z },
            mass
        );
        
        // Link the visual mesh to the physics body
        this.physicsManager.meshes.set(name, visualMesh);
        
        return physicsBody;
    }
    
    // Check if a position is within map boundaries
    isWithinBounds(position) {
        return position.x >= this.mapBounds.min.x && 
               position.x <= this.mapBounds.max.x &&
               position.z >= this.mapBounds.min.z && 
               position.z <= this.mapBounds.max.z;
    }
    
    // Enforce map boundaries for a given position
    enforceBounds(position) {
        const bounded = { ...position };
        
        // Clamp X coordinate
        if (bounded.x < this.mapBounds.min.x) {
            bounded.x = this.mapBounds.min.x;
        } else if (bounded.x > this.mapBounds.max.x) {
            bounded.x = this.mapBounds.max.x;
        }
        
        // Clamp Z coordinate
        if (bounded.z < this.mapBounds.min.z) {
            bounded.z = this.mapBounds.min.z;
        } else if (bounded.z > this.mapBounds.max.z) {
            bounded.z = this.mapBounds.max.z;
        }
        
        return bounded;
    }
    
    // Get spawn points for players
    getSpawnPoints() {
        return [
            { x: 0, y: 1, z: 30 },
            { x: 30, y: 1, z: 0 },
            { x: 0, y: 1, z: -30 },
            { x: -30, y: 1, z: 0 },
            { x: 15, y: 1, z: 15 },
            { x: -15, y: 1, z: -15 },
            { x: 15, y: 1, z: -15 },
            { x: -15, y: 1, z: 15 }
        ];
    }
    
    // Get a random spawn point
    getRandomSpawnPoint() {
        const spawnPoints = this.getSpawnPoints();
        const randomIndex = Math.floor(Math.random() * spawnPoints.length);
        return spawnPoints[randomIndex];
    }
    
    // Clear all map objects
    clearMap() {
        
        
        // Remove visual objects from scene
        for (const [name, object] of this.mapObjects) {
            if (object.parent) {
                object.parent.remove(object);
            }
            
            // Dispose of geometry and material
            if (object.geometry) {
                object.geometry.dispose();
            }
            if (object.material) {
                if (Array.isArray(object.material)) {
                    object.material.forEach(material => material.dispose());
                } else {
                    object.material.dispose();
                }
            }
        }
        
        // Remove physics bodies (except ground)
        for (const [name] of this.mapObjects) {
            if (name !== 'ground' && this.physicsManager) {
                this.physicsManager.removeBody(name);
            }
        }
        
        this.mapObjects.clear();
        
    }
    
    // Get map information
    getMapInfo() {
        return {
            name: this.currentMap,
            objectCount: this.mapObjects.size,
            bounds: this.mapBounds,
            spawnPoints: this.getSpawnPoints().length
        };
    }
    
    // Dispose of the map manager
    dispose() {
        this.clearMap();
        
    }
}