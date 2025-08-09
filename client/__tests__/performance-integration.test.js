/**
 * Performance Integration Tests
 */

// Mock THREE.js
global.THREE = {
    Frustum: jest.fn().mockImplementation(() => ({
        setFromProjectionMatrix: jest.fn(),
        intersectsBox: jest.fn(() => true),
        intersectsObject: jest.fn(() => true)
    })),
    Matrix4: jest.fn().mockImplementation(() => ({
        multiplyMatrices: jest.fn()
    })),
    Vector3: jest.fn().mockImplementation(() => ({
        subVectors: jest.fn().mockReturnThis(),
        normalize: jest.fn().mockReturnThis(),
        length: jest.fn(() => 1)
    })),
    Raycaster: jest.fn().mockImplementation(() => ({
        set: jest.fn(),
        intersectObjects: jest.fn(() => [])
    })),
    BufferAttribute: jest.fn(),
    CanvasTexture: jest.fn().mockImplementation(() => ({
        wrapS: null,
        wrapT: null,
        minFilter: null,
        magFilter: null
    })),
    LinearFilter: 'LinearFilter'
};

// Mock performance API
global.performance = {
    now: jest.fn(() => Date.now()),
    memory: {
        usedJSHeapSize: 50 * 1024 * 1024 // 50MB
    }
};

// Mock document
global.document = {
    createElement: jest.fn(() => ({
        getContext: jest.fn(() => ({
            drawImage: jest.fn()
        })),
        width: 0,
        height: 0
    }))
};

const PerformanceManager = require('../performance-manager.js');
const CullingSystem = require('../culling-system.js');
const LODSystem = require('../lod-system.js');

describe('Performance Integration Tests', () => {
    let performanceManager, cullingSystem, lodSystem;
    let mockCamera, mockScene, mockObjects;
    
    beforeEach(() => {
        performanceManager = new PerformanceManager();
        cullingSystem = new CullingSystem();
        lodSystem = new LODSystem();
        
        mockCamera = {
            position: {
                distanceTo: jest.fn(() => 100)
            },
            projectionMatrix: {},
            matrixWorldInverse: {}
        };
        
        mockScene = {
            traverse: jest.fn()
        };
        
        // Create mock objects at various distances
        mockObjects = [
            createMockObject('close-object', 25),
            createMockObject('medium-object', 75),
            createMockObject('far-object', 150),
            createMockObject('very-far-object', 350)
        ];
        
        // Setup scene traversal
        mockScene.traverse.mockImplementation((callback) => {
            mockObjects.forEach(callback);
        });
    });
    
    afterEach(() => {
        if (performanceManager) {
            performanceManager.stopMonitoring();
        }
        
        // Cleanup LOD system
        if (lodSystem) {
            for (const [objectId, lodData] of lodSystem.lodObjects) {
                lodSystem.cleanupLODResources(lodData);
            }
        }
    });
    
    function createMockObject(id, distance) {
        mockCamera.position.distanceTo.mockImplementation((pos) => {
            if (pos === mockObjects.find(obj => obj.uuid === id)?.position) {
                return distance;
            }
            return 100; // Default distance
        });
        
        return {
            uuid: id,
            isMesh: true,
            position: { x: 0, y: 0, z: 0 },
            geometry: {
                isBufferGeometry: true,
                boundingBox: {
                    clone: jest.fn().mockReturnValue({
                        applyMatrix4: jest.fn()
                    }),
                    getSize: jest.fn().mockReturnValue({ length: () => 2 })
                },
                computeBoundingBox: jest.fn(),
                attributes: {
                    position: {
                        array: new Float32Array([0, 0, 0, 1, 1, 1, 2, 2, 2])
                    }
                },
                clone: jest.fn().mockReturnThis(),
                setAttribute: jest.fn()
            },
            material: {
                clone: jest.fn().mockReturnThis(),
                map: {
                    uuid: `texture-${id}`,
                    image: { width: 256, height: 256 },
                    wrapS: 'RepeatWrapping',
                    wrapT: 'RepeatWrapping'
                },
                normalMap: {},
                roughnessMap: {},
                metalnessMap: {}
            },
            matrixWorld: {},
            userData: {},
            visible: true
        };
    }
    
    describe('Integrated Performance Optimization', () => {
        test('should coordinate all performance systems', () => {
            // Start performance monitoring
            performanceManager.startMonitoring();
            
            // Register objects for LOD
            mockObjects.forEach(obj => {
                lodSystem.registerObject(obj);
            });
            
            // Simulate frame updates
            for (let i = 0; i < 10; i++) {
                performanceManager.update();
                cullingSystem.update(mockCamera, mockScene);
                lodSystem.update(mockCamera);
            }
            
            // Verify systems are working together
            const perfStats = performanceManager.getStats();
            const cullStats = cullingSystem.getStats();
            const lodStats = lodSystem.getStats();
            
            expect(perfStats.averageFPS).toBeGreaterThan(0);
            expect(cullStats.totalObjects).toBe(4);
            expect(lodStats.totalObjects).toBe(4);
        });
        
        test('should apply automatic optimizations based on performance', () => {
            performanceManager.startMonitoring();
            
            // Simulate low FPS scenario
            performanceManager.stats.averageFPS = 25; // Below threshold
            performanceManager.autoOptimize();
            
            // Check that aggressive optimizations are enabled
            expect(performanceManager.optimizationSettings.enableLOD).toBe(true);
            expect(performanceManager.optimizationSettings.enableCulling).toBe(true);
            expect(performanceManager.lodLevels.high.distance).toBe(30); // Reduced
        });
        
        test('should handle high performance scenarios', () => {
            performanceManager.startMonitoring();
            
            // Simulate high FPS scenario
            performanceManager.stats.averageFPS = 80; // Above target * 1.2
            performanceManager.autoOptimize();
            
            // Check that quality settings are increased
            expect(performanceManager.lodLevels.high.distance).toBe(70); // Increased
        });
    });
    
    describe('LOD and Culling Coordination', () => {
        test('should apply both LOD and culling optimizations', () => {
            // Register objects for LOD
            mockObjects.forEach(obj => {
                lodSystem.registerObject(obj);
                cullingSystem.setupObjectForCulling(obj);
            });
            
            // Update both systems
            const cullResult = cullingSystem.update(mockCamera, mockScene);
            lodSystem.update(mockCamera);
            
            // Verify both systems processed objects
            expect(cullResult.stats.totalObjects).toBe(4);
            expect(lodSystem.stats.totalObjects).toBe(4);
            
            // Check that objects have appropriate LOD levels based on distance
            const lodData = Array.from(lodSystem.lodObjects.values());
            const closeLOD = lodData.find(data => data.object.uuid === 'close-object');
            const farLOD = lodData.find(data => data.object.uuid === 'very-far-object');
            
            expect(closeLOD.currentLOD).toBe('high');
            expect(farLOD.currentLOD).toBe('veryLow');
        });
        
        test('should cull very distant objects while applying LOD to visible ones', () => {
            // Set up culling to cull very far objects
            cullingSystem.settings.farCullDistance = 300;
            
            // Register objects
            mockObjects.forEach(obj => {
                lodSystem.registerObject(obj);
                cullingSystem.setupObjectForCulling(obj);
            });
            
            const cullResult = cullingSystem.update(mockCamera, mockScene);
            lodSystem.update(mockCamera);
            
            // Very far object should be culled
            const veryFarObject = mockObjects.find(obj => obj.uuid === 'very-far-object');
            expect(veryFarObject.visible).toBe(false);
            
            // Other objects should have appropriate LOD
            const visibleObjects = mockObjects.filter(obj => obj.visible);
            expect(visibleObjects.length).toBe(3);
        });
    });
    
    describe('Performance Monitoring Integration', () => {
        test('should track performance impact of optimizations', () => {
            performanceManager.startMonitoring();
            
            // Simulate frame updates with optimizations
            const frameTime = 16.67; // 60 FPS
            performance.now
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(frameTime)
                .mockReturnValueOnce(frameTime * 2);
            
            // Update all systems
            performanceManager.update();
            cullingSystem.update(mockCamera, mockScene);
            lodSystem.update(mockCamera);
            
            // Verify performance is being tracked
            expect(performanceManager.frameCount).toBeGreaterThan(0);
        });
        
        test('should provide comprehensive performance statistics', () => {
            performanceManager.startMonitoring();
            
            // Register objects and run systems
            mockObjects.forEach(obj => {
                lodSystem.registerObject(obj);
            });
            
            // Simulate some frame updates
            for (let i = 0; i < 5; i++) {
                performanceManager.update();
                cullingSystem.update(mockCamera, mockScene);
                lodSystem.update(mockCamera);
            }
            
            // Get comprehensive stats
            const perfStats = performanceManager.getStats();
            const cullStats = cullingSystem.getStats();
            const lodStats = lodSystem.getStats();
            const memoryUsage = lodSystem.getMemoryUsage();
            
            expect(perfStats).toHaveProperty('averageFPS');
            expect(perfStats).toHaveProperty('frameTime');
            expect(cullStats).toHaveProperty('totalObjects');
            expect(cullStats).toHaveProperty('culledObjects');
            expect(lodStats).toHaveProperty('totalObjects');
            expect(lodStats).toHaveProperty('lodSwitches');
            expect(memoryUsage).toHaveProperty('lodObjects');
        });
    });
    
    describe('Dynamic Optimization Scenarios', () => {
        test('should adapt to changing performance conditions', () => {
            performanceManager.startMonitoring();
            
            // Start with good performance
            performanceManager.stats.averageFPS = 60;
            performanceManager.autoOptimize();
            const initialLODDistance = performanceManager.lodLevels.high.distance;
            
            // Simulate performance drop
            performanceManager.stats.averageFPS = 25;
            performanceManager.autoOptimize();
            const optimizedLODDistance = performanceManager.lodLevels.high.distance;
            
            // Should have reduced LOD distances for better performance
            expect(optimizedLODDistance).toBeLessThan(initialLODDistance);
        });
        
        test('should handle camera movement affecting LOD and culling', () => {
            // Register objects
            mockObjects.forEach(obj => {
                lodSystem.registerObject(obj);
            });
            
            // Initial update
            cullingSystem.update(mockCamera, mockScene);
            lodSystem.update(mockCamera);
            
            // Move camera closer to objects
            mockCamera.position.distanceTo.mockReturnValue(30);
            
            // Update systems with new camera position
            cullingSystem.update(mockCamera, mockScene);
            lodSystem.update(mockCamera);
            
            // All objects should now be at high LOD due to closer distance
            const lodData = Array.from(lodSystem.lodObjects.values());
            lodData.forEach(data => {
                expect(data.currentLOD).toBe('high');
            });
        });
    });
    
    describe('Resource Management', () => {
        test('should manage memory efficiently across all systems', () => {
            // Register many objects
            const manyObjects = [];
            for (let i = 0; i < 20; i++) {
                const obj = createMockObject(`object-${i}`, 50 + i * 10);
                manyObjects.push(obj);
                lodSystem.registerObject(obj);
            }
            
            // Update scene traversal for many objects
            mockScene.traverse.mockImplementation((callback) => {
                manyObjects.forEach(callback);
            });
            
            // Run systems
            cullingSystem.update(mockCamera, mockScene);
            lodSystem.update(mockCamera);
            
            // Check memory usage
            const memoryUsage = lodSystem.getMemoryUsage();
            expect(memoryUsage.lodObjects).toBe(20);
            
            // Cleanup half the objects
            for (let i = 0; i < 10; i++) {
                lodSystem.unregisterObject(manyObjects[i]);
            }
            
            // Memory usage should be reduced
            const reducedMemoryUsage = lodSystem.getMemoryUsage();
            expect(reducedMemoryUsage.lodObjects).toBe(10);
        });
        
        test('should handle system disposal properly', () => {
            // Register objects
            mockObjects.forEach(obj => {
                lodSystem.registerObject(obj);
            });
            
            performanceManager.startMonitoring();
            
            // Stop monitoring and cleanup
            performanceManager.stopMonitoring();
            
            // Cleanup LOD system
            for (const [objectId, lodData] of lodSystem.lodObjects) {
                lodSystem.cleanupLODResources(lodData);
            }
            
            expect(performanceManager.isMonitoring).toBe(false);
        });
    });
    
    describe('Edge Cases and Error Handling', () => {
        test('should handle disabled optimization systems gracefully', () => {
            // Disable all optimizations
            performanceManager.optimizationSettings.enableLOD = false;
            performanceManager.optimizationSettings.enableCulling = false;
            cullingSystem.settings.enableFrustumCulling = false;
            cullingSystem.settings.enableDistanceCulling = false;
            lodSystem.settings.enabled = false;
            
            // Should still work without errors
            expect(() => {
                performanceManager.update();
                cullingSystem.update(mockCamera, mockScene);
                lodSystem.update(mockCamera);
            }).not.toThrow();
        });
        
        test('should handle objects without proper geometry or materials', () => {
            const brokenObject = {
                uuid: 'broken-object',
                isMesh: true,
                position: { x: 0, y: 0, z: 0 },
                geometry: null,
                material: null,
                userData: {},
                visible: true
            };
            
            expect(() => {
                lodSystem.registerObject(brokenObject);
                cullingSystem.setupObjectForCulling(brokenObject);
            }).not.toThrow();
        });
        
        test('should handle rapid LOD switching without errors', () => {
            const obj = mockObjects[0];
            lodSystem.registerObject(obj);
            
            // Rapidly change distances to trigger LOD switches
            const distances = [25, 75, 150, 350, 25, 75];
            
            distances.forEach(distance => {
                mockCamera.position.distanceTo.mockReturnValue(distance);
                lodSystem.update(mockCamera);
            });
            
            expect(lodSystem.stats.lodSwitches).toBeGreaterThan(0);
        });
    });
});