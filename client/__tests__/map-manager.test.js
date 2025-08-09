// Tests for MapManager
import { MapManager } from '../map-manager.js';
import { PhysicsManager } from '../physics-manager.js';
import * as THREE from 'three';

// Mock Three.js scene for testing
class MockScene {
    constructor() {
        this.children = [];
    }
    
    add(object) {
        this.children.push(object);
    }
    
    remove(object) {
        const index = this.children.indexOf(object);
        if (index > -1) {
            this.children.splice(index, 1);
        }
    }
}

describe('MapManager', () => {
    let mapManager;
    let mockScene;
    let physicsManager;
    
    beforeEach(() => {
        // Create mock scene
        mockScene = new MockScene();
        
        // Create physics manager
        physicsManager = new PhysicsManager();
        
        // Create map manager
        mapManager = new MapManager(mockScene, physicsManager);
    });
    
    afterEach(() => {
        if (mapManager) {
            mapManager.dispose();
        }
        if (physicsManager) {
            physicsManager.dispose();
        }
    });
    
    describe('Initialization', () => {
        test('should initialize with correct properties', () => {
            expect(mapManager.scene).toBe(mockScene);
            expect(mapManager.physicsManager).toBe(physicsManager);
            expect(mapManager.mapObjects).toBeInstanceOf(Map);
            expect(mapManager.mapBounds).toEqual({
                min: { x: -50, z: -50 },
                max: { x: 50, z: 50 }
            });
            expect(mapManager.currentMap).toBeNull();
        });
    });
    
    describe('Test Map Creation', () => {
        test('should create test map successfully', () => {
            const mapName = mapManager.createTestMap();
            
            expect(mapName).toBe('testMap');
            expect(mapManager.currentMap).toBe('testMap');
            expect(mapManager.mapObjects.size).toBeGreaterThan(0);
        });
        
        test('should create floor object', () => {
            mapManager.createTestMap();
            
            expect(mapManager.mapObjects.has('floor')).toBe(true);
            const floor = mapManager.mapObjects.get('floor');
            expect(floor).toBeInstanceOf(THREE.Mesh);
        });
        
        test('should create boundary walls', () => {
            mapManager.createTestMap();
            
            expect(mapManager.mapObjects.has('wall_north')).toBe(true);
            expect(mapManager.mapObjects.has('wall_south')).toBe(true);
            expect(mapManager.mapObjects.has('wall_east')).toBe(true);
            expect(mapManager.mapObjects.has('wall_west')).toBe(true);
        });
        
        test('should create obstacles', () => {
            mapManager.createTestMap();
            
            expect(mapManager.mapObjects.has('central_pillar')).toBe(true);
            expect(mapManager.mapObjects.has('corner_box_1')).toBe(true);
            expect(mapManager.mapObjects.has('barrier_1')).toBe(true);
            expect(mapManager.mapObjects.has('cover_1')).toBe(true);
        });
        
        test('should create platforms', () => {
            mapManager.createTestMap();
            
            expect(mapManager.mapObjects.has('platform_1')).toBe(true);
            expect(mapManager.mapObjects.has('platform_2')).toBe(true);
            expect(mapManager.mapObjects.has('platform_3')).toBe(true);
        });
    });
    
    describe('Individual Object Creation', () => {
        test('should create wall with correct properties', () => {
            const name = 'test_wall';
            const position = { x: 0, y: 2.5, z: 0 };
            const size = { x: 10, y: 5, z: 1 };
            
            mapManager.createWall(name, position, size);
            
            expect(mapManager.mapObjects.has(name)).toBe(true);
            const wall = mapManager.mapObjects.get(name);
            expect(wall.position.x).toBe(position.x);
            expect(wall.position.y).toBe(position.y);
            expect(wall.position.z).toBe(position.z);
        });
        
        test('should create obstacle with correct properties', () => {
            const name = 'test_obstacle';
            const position = { x: 5, y: 1, z: 5 };
            const size = { x: 2, y: 2, z: 2 };
            const color = 0xFF0000;
            
            mapManager.createObstacle(name, position, size, color);
            
            expect(mapManager.mapObjects.has(name)).toBe(true);
            const obstacle = mapManager.mapObjects.get(name);
            expect(obstacle.position.x).toBe(position.x);
            expect(obstacle.position.y).toBe(position.y);
            expect(obstacle.position.z).toBe(position.z);
        });
        
        test('should create platform with correct properties', () => {
            const name = 'test_platform';
            const position = { x: 10, y: 3, z: 10 };
            const size = { x: 8, y: 0.5, z: 8 };
            
            mapManager.createPlatform(name, position, size);
            
            expect(mapManager.mapObjects.has(name)).toBe(true);
            const platform = mapManager.mapObjects.get(name);
            expect(platform.position.x).toBe(position.x);
            expect(platform.position.y).toBe(position.y);
            expect(platform.position.z).toBe(position.z);
        });
    });
    
    describe('Physics Integration', () => {
        test('should create physics bodies for map objects', () => {
            mapManager.createTestMap();
            
            // Check that physics bodies were created
            expect(physicsManager.getBody('wall_north')).toBeTruthy();
            expect(physicsManager.getBody('central_pillar')).toBeTruthy();
            expect(physicsManager.getBody('platform_1')).toBeTruthy();
        });
        
        test('should link meshes to physics bodies', () => {
            mapManager.createTestMap();
            
            // Check that meshes are linked to physics bodies
            expect(physicsManager.meshes.has('wall_north')).toBe(true);
            expect(physicsManager.meshes.has('central_pillar')).toBe(true);
            expect(physicsManager.meshes.has('platform_1')).toBe(true);
        });
    });
    
    describe('Boundary Management', () => {
        test('should check if position is within bounds', () => {
            expect(mapManager.isWithinBounds({ x: 0, z: 0 })).toBe(true);
            expect(mapManager.isWithinBounds({ x: 25, z: 25 })).toBe(true);
            expect(mapManager.isWithinBounds({ x: 60, z: 0 })).toBe(false);
            expect(mapManager.isWithinBounds({ x: 0, z: -60 })).toBe(false);
        });
        
        test('should enforce boundaries correctly', () => {
            const outOfBounds = { x: 60, y: 5, z: -60 };
            const bounded = mapManager.enforceBounds(outOfBounds);
            
            expect(bounded.x).toBe(50); // Clamped to max
            expect(bounded.y).toBe(5);  // Y unchanged
            expect(bounded.z).toBe(-50); // Clamped to min
        });
    });
    
    describe('Spawn Points', () => {
        test('should provide spawn points', () => {
            const spawnPoints = mapManager.getSpawnPoints();
            
            expect(Array.isArray(spawnPoints)).toBe(true);
            expect(spawnPoints.length).toBeGreaterThan(0);
            
            // Check that all spawn points have x, y, z coordinates
            spawnPoints.forEach(point => {
                expect(typeof point.x).toBe('number');
                expect(typeof point.y).toBe('number');
                expect(typeof point.z).toBe('number');
            });
        });
        
        test('should provide random spawn point', () => {
            const randomSpawn = mapManager.getRandomSpawnPoint();
            
            expect(typeof randomSpawn.x).toBe('number');
            expect(typeof randomSpawn.y).toBe('number');
            expect(typeof randomSpawn.z).toBe('number');
            
            // Should be one of the valid spawn points
            const spawnPoints = mapManager.getSpawnPoints();
            const isValidSpawn = spawnPoints.some(point => 
                point.x === randomSpawn.x && 
                point.y === randomSpawn.y && 
                point.z === randomSpawn.z
            );
            expect(isValidSpawn).toBe(true);
        });
    });
    
    describe('Map Information', () => {
        test('should provide map information', () => {
            mapManager.createTestMap();
            const mapInfo = mapManager.getMapInfo();
            
            expect(mapInfo.name).toBe('testMap');
            expect(typeof mapInfo.objectCount).toBe('number');
            expect(mapInfo.objectCount).toBeGreaterThan(0);
            expect(mapInfo.bounds).toEqual(mapManager.mapBounds);
            expect(typeof mapInfo.spawnPoints).toBe('number');
        });
    });
    
    describe('Map Clearing', () => {
        test('should clear map objects', () => {
            mapManager.createTestMap();
            const initialCount = mapManager.mapObjects.size;
            
            expect(initialCount).toBeGreaterThan(0);
            
            mapManager.clearMap();
            
            expect(mapManager.mapObjects.size).toBe(0);
        });
        
        test('should remove physics bodies when clearing', () => {
            mapManager.createTestMap();
            
            // Verify physics bodies exist
            expect(physicsManager.getBody('wall_north')).toBeTruthy();
            
            mapManager.clearMap();
            
            // Verify physics bodies are removed (except ground)
            expect(physicsManager.getBody('wall_north')).toBeFalsy();
            expect(physicsManager.getBody('ground')).toBeTruthy(); // Ground should remain
        });
    });
    
    describe('Disposal', () => {
        test('should dispose properly', () => {
            mapManager.createTestMap();
            const initialCount = mapManager.mapObjects.size;
            
            expect(initialCount).toBeGreaterThan(0);
            
            mapManager.dispose();
            
            expect(mapManager.mapObjects.size).toBe(0);
        });
    });
});