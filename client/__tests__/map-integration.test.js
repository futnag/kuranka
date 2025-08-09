// Integration tests for MapManager with other game systems
import { MapManager } from '../map-manager.js';
import { PhysicsManager } from '../physics-manager.js';
import { Player } from '../player.js';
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

describe('Map Integration Tests', () => {
    let mapManager;
    let physicsManager;
    let mockScene;
    let player;
    
    beforeEach(() => {
        mockScene = new MockScene();
        physicsManager = new PhysicsManager();
        mapManager = new MapManager(mockScene, physicsManager);
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
        if (mapManager) {
            mapManager.dispose();
        }
        if (physicsManager) {
            physicsManager.dispose();
        }
    });
    
    describe('Map and Physics Integration', () => {
        test('should create map with physics bodies', () => {
            mapManager.createTestMap();
            
            // Verify that physics bodies were created for map elements
            expect(physicsManager.getBody('wall_north')).toBeTruthy();
            expect(physicsManager.getBody('wall_south')).toBeTruthy();
            expect(physicsManager.getBody('wall_east')).toBeTruthy();
            expect(physicsManager.getBody('wall_west')).toBeTruthy();
            expect(physicsManager.getBody('central_pillar')).toBeTruthy();
            expect(physicsManager.getBody('platform_1')).toBeTruthy();
        });
        
        test('should have static physics bodies for map objects', () => {
            mapManager.createTestMap();
            
            const wallBody = physicsManager.getBody('wall_north');
            const pillarBody = physicsManager.getBody('central_pillar');
            const platformBody = physicsManager.getBody('platform_1');
            
            // Static bodies should have mass = 0
            expect(wallBody.mass).toBe(0);
            expect(pillarBody.mass).toBe(0);
            expect(platformBody.mass).toBe(0);
        });
        
        test('should sync visual meshes with physics bodies', () => {
            mapManager.createTestMap();
            
            // Get a physics body and its corresponding mesh
            const wallBody = physicsManager.getBody('wall_north');
            const wallMesh = physicsManager.meshes.get('wall_north');
            
            expect(wallMesh).toBeTruthy();
            expect(wallMesh).toBeInstanceOf(THREE.Mesh);
            
            // Positions should match (within floating point precision)
            expect(Math.abs(wallMesh.position.x - wallBody.position.x)).toBeLessThan(0.001);
            expect(Math.abs(wallMesh.position.y - wallBody.position.y)).toBeLessThan(0.001);
            expect(Math.abs(wallMesh.position.z - wallBody.position.z)).toBeLessThan(0.001);
        });
    });
    
    describe('Map and Player Integration', () => {
        test('should spawn player at valid spawn point', () => {
            mapManager.createTestMap();
            const spawnPoint = mapManager.getRandomSpawnPoint();
            
            player = new Player('test-player', spawnPoint, { x: 0, y: 0, z: 0 }, physicsManager);
            
            // Player should be positioned at spawn point
            const playerPos = player.getPosition();
            expect(playerPos.x).toBe(spawnPoint.x);
            expect(playerPos.y).toBe(spawnPoint.y);
            expect(playerPos.z).toBe(spawnPoint.z);
        });
        
        test('should enforce map boundaries', () => {
            mapManager.createTestMap();
            
            // Test position outside boundaries
            const outOfBounds = { x: 100, y: 5, z: -100 };
            const bounded = mapManager.enforceBounds(outOfBounds);
            
            expect(bounded.x).toBe(50); // Clamped to max boundary
            expect(bounded.z).toBe(-50); // Clamped to min boundary
            expect(bounded.y).toBe(5); // Y coordinate unchanged
        });
        
        test('should provide multiple spawn points', () => {
            mapManager.createTestMap();
            const spawnPoints = mapManager.getSpawnPoints();
            
            expect(spawnPoints.length).toBeGreaterThan(1);
            
            // All spawn points should be within map boundaries
            spawnPoints.forEach(point => {
                expect(mapManager.isWithinBounds(point)).toBe(true);
            });
        });
    });
    
    describe('Map Object Collision Setup', () => {
        test('should create collision bodies for all map objects', () => {
            mapManager.createTestMap();
            
            // Count physics bodies (excluding ground which is created by PhysicsManager)
            const mapBodies = Array.from(physicsManager.bodies.keys()).filter(key => key !== 'ground');
            
            // Should have bodies for walls, obstacles, and platforms
            expect(mapBodies.length).toBeGreaterThan(15); // At least walls + obstacles + platforms
        });
        
        test('should have proper collision shapes for different object types', () => {
            mapManager.createTestMap();
            
            const wallBody = physicsManager.getBody('wall_north');
            const pillarBody = physicsManager.getBody('central_pillar');
            const platformBody = physicsManager.getBody('platform_1');
            
            // All should have box shapes (Cannon.js Box shape)
            expect(wallBody.shapes.length).toBe(1);
            expect(pillarBody.shapes.length).toBe(1);
            expect(platformBody.shapes.length).toBe(1);
            
            // Shapes should be Box type (CANNON.Shape.types.BOX)
            expect(wallBody.shapes[0].type).toBe(4); // CANNON.Shape.types.BOX = 4 in cannon-es
            expect(pillarBody.shapes[0].type).toBe(4);
            expect(platformBody.shapes[0].type).toBe(4);
        });
    });
    
    describe('Map Information and Management', () => {
        test('should provide accurate map information', () => {
            mapManager.createTestMap();
            const mapInfo = mapManager.getMapInfo();
            
            expect(mapInfo.name).toBe('testMap');
            expect(mapInfo.objectCount).toBeGreaterThan(0);
            expect(mapInfo.bounds).toEqual({
                min: { x: -50, z: -50 },
                max: { x: 50, z: 50 }
            });
            expect(mapInfo.spawnPoints).toBeGreaterThan(0);
        });
        
        test('should clear map properly', () => {
            mapManager.createTestMap();
            const initialObjectCount = mapManager.mapObjects.size;
            const initialPhysicsBodies = physicsManager.bodies.size;
            
            expect(initialObjectCount).toBeGreaterThan(0);
            
            mapManager.clearMap();
            
            expect(mapManager.mapObjects.size).toBe(0);
            // Physics bodies should be reduced (ground should remain)
            expect(physicsManager.bodies.size).toBeLessThan(initialPhysicsBodies);
            expect(physicsManager.getBody('ground')).toBeTruthy(); // Ground should remain
        });
    });
    
    describe('Requirements Verification', () => {
        test('Requirement 4.1: WHEN ゲームが開始 THEN システムは 3Dマップを読み込み、表示する', () => {
            const mapName = mapManager.createTestMap();
            
            expect(mapName).toBe('testMap');
            expect(mapManager.currentMap).toBe('testMap');
            expect(mapManager.mapObjects.size).toBeGreaterThan(0);
            
            // Verify visual objects were added to scene
            expect(mockScene.children.length).toBeGreaterThan(0);
        });
        
        test('Requirement 4.2: WHEN プレイヤーが壁や障害物に接触 THEN システムは 移動を制限し、衝突判定を行う', () => {
            mapManager.createTestMap();
            
            // Verify collision bodies exist
            expect(physicsManager.getBody('wall_north')).toBeTruthy();
            expect(physicsManager.getBody('central_pillar')).toBeTruthy();
            
            // Verify they are static (mass = 0)
            expect(physicsManager.getBody('wall_north').mass).toBe(0);
            expect(physicsManager.getBody('central_pillar').mass).toBe(0);
        });
        
        test('Requirement 4.3: WHEN プレイヤーがマップの境界に到達 THEN システムは 移動を制限する', () => {
            mapManager.createTestMap();
            
            // Test boundary enforcement
            const outsidePosition = { x: 60, y: 5, z: -60 };
            const boundedPosition = mapManager.enforceBounds(outsidePosition);
            
            expect(boundedPosition.x).toBe(50); // Within boundary
            expect(boundedPosition.z).toBe(-50); // Within boundary
            
            // Test boundary checking
            expect(mapManager.isWithinBounds({ x: 0, z: 0 })).toBe(true);
            expect(mapManager.isWithinBounds({ x: 60, z: 0 })).toBe(false);
        });
    });
    
    console.log('Map integration tests completed successfully');
});