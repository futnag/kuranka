/**
 * LOD System Tests
 */

// Mock THREE.js
global.THREE = {
    BufferGeometry: jest.fn(),
    BufferAttribute: jest.fn(),
    CanvasTexture: jest.fn().mockImplementation(() => ({
        wrapS: null,
        wrapT: null,
        minFilter: null,
        magFilter: null
    })),
    LinearFilter: 'LinearFilter'
};

// Mock document for canvas creation
global.document = {
    createElement: jest.fn(() => ({
        getContext: jest.fn(() => ({
            drawImage: jest.fn()
        })),
        width: 0,
        height: 0
    }))
};

const LODSystem = require('../lod-system.js');

describe('LODSystem', () => {
    let lodSystem;
    let mockCamera, mockObject;
    
    beforeEach(() => {
        lodSystem = new LODSystem();
        
        mockCamera = {
            position: {
                distanceTo: jest.fn(() => 100)
            }
        };
        
        mockObject = {
            uuid: 'test-object-123',
            geometry: {
                isBufferGeometry: true,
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
                    uuid: 'test-texture-123',
                    image: {
                        width: 256,
                        height: 256
                    },
                    wrapS: 'RepeatWrapping',
                    wrapT: 'RepeatWrapping'
                },
                normalMap: {},
                roughnessMap: {},
                metalnessMap: {}
            }
        };
    });
    
    afterEach(() => {
        // Clean up LOD system
        if (lodSystem) {
            for (const [objectId, lodData] of lodSystem.lodObjects) {
                lodSystem.cleanupLODResources(lodData);
            }
        }
    });
    
    describe('Initialization', () => {
        test('should initialize with default settings', () => {
            expect(lodSystem.settings.enabled).toBe(true);
            expect(lodSystem.settings.hysteresis).toBe(5);
            expect(lodSystem.settings.updateFrequency).toBe(10);
            expect(lodSystem.settings.enableGeometryLOD).toBe(true);
            expect(lodSystem.settings.enableTextureLOD).toBe(true);
        });
        
        test('should initialize with default LOD levels', () => {
            expect(lodSystem.lodLevels.high.distance).toBe(50);
            expect(lodSystem.lodLevels.medium.distance).toBe(100);
            expect(lodSystem.lodLevels.low.distance).toBe(200);
            expect(lodSystem.lodLevels.veryLow.distance).toBe(300);
        });
        
        test('should initialize empty collections', () => {
            expect(lodSystem.lodObjects.size).toBe(0);
            expect(lodSystem.geometryCache.size).toBe(0);
            expect(lodSystem.textureCache.size).toBe(0);
        });
    });
    
    describe('Object Registration', () => {
        test('should register object with default configuration', () => {
            const objectId = lodSystem.registerObject(mockObject);
            
            expect(objectId).toBe(mockObject.uuid);
            expect(lodSystem.lodObjects.has(objectId)).toBe(true);
            
            const lodData = lodSystem.lodObjects.get(objectId);
            expect(lodData.object).toBe(mockObject);
            expect(lodData.currentLOD).toBe('high');
            expect(lodData.originalResources.geometry).toBe(mockObject.geometry);
            expect(lodData.originalResources.material).toBe(mockObject.material);
        });
        
        test('should register object with custom configuration', () => {
            const customConfig = {
                distances: {
                    high: { distance: 25 },
                    medium: { distance: 50 }
                },
                enableGeometryLOD: false
            };
            
            const objectId = lodSystem.registerObject(mockObject, customConfig);
            const lodData = lodSystem.lodObjects.get(objectId);
            
            expect(lodData.config.distances.high.distance).toBe(25);
            expect(lodData.config.enableGeometryLOD).toBe(false);
        });
        
        test('should generate LOD variations during registration', () => {
            const objectId = lodSystem.registerObject(mockObject);
            const lodData = lodSystem.lodObjects.get(objectId);
            
            expect(lodData.lodVariations).toBeDefined();
            expect(lodData.lodVariations.high).toBeDefined();
            expect(lodData.lodVariations.medium).toBeDefined();
            expect(lodData.lodVariations.low).toBeDefined();
            expect(lodData.lodVariations.veryLow).toBeDefined();
        });
    });
    
    describe('Object Unregistration', () => {
        test('should unregister object and cleanup resources', () => {
            const objectId = lodSystem.registerObject(mockObject);
            
            lodSystem.unregisterObject(mockObject);
            
            expect(lodSystem.lodObjects.has(objectId)).toBe(false);
        });
        
        test('should handle unregistering non-existent object', () => {
            const nonExistentObject = { uuid: 'non-existent' };
            
            expect(() => lodSystem.unregisterObject(nonExistentObject)).not.toThrow();
        });
    });
    
    describe('LOD Level Determination', () => {
        test('should determine correct LOD level based on distance', () => {
            const distances = lodSystem.lodLevels;
            
            expect(lodSystem.determineLODLevel(25, 'high', distances)).toBe('high');
            expect(lodSystem.determineLODLevel(75, 'high', distances)).toBe('medium');
            expect(lodSystem.determineLODLevel(150, 'high', distances)).toBe('low');
            expect(lodSystem.determineLODLevel(350, 'high', distances)).toBe('veryLow');
        });
        
        test('should apply hysteresis to prevent LOD thrashing', () => {
            const distances = lodSystem.lodLevels;
            const hysteresis = lodSystem.settings.hysteresis;
            
            // When switching from high to medium, need to go further
            const mediumToHigh = lodSystem.determineLODLevel(
                distances.high.distance + hysteresis - 1, 
                'medium', 
                distances
            );
            expect(mediumToHigh).toBe('medium'); // Should stay medium
            
            // When switching from medium to high, can switch closer
            const highToMedium = lodSystem.determineLODLevel(
                distances.high.distance + hysteresis + 1, 
                'high', 
                distances
            );
            expect(highToMedium).toBe('medium'); // Should switch to medium
        });
    });
    
    describe('Quality Level Comparison', () => {
        test('should correctly identify higher quality levels', () => {
            expect(lodSystem.isHigherQuality('high', 'medium')).toBe(true);
            expect(lodSystem.isHigherQuality('medium', 'low')).toBe(true);
            expect(lodSystem.isHigherQuality('low', 'veryLow')).toBe(true);
            expect(lodSystem.isHigherQuality('medium', 'high')).toBe(false);
        });
        
        test('should correctly identify lower quality levels', () => {
            expect(lodSystem.isLowerQuality('medium', 'high')).toBe(true);
            expect(lodSystem.isLowerQuality('low', 'medium')).toBe(true);
            expect(lodSystem.isLowerQuality('veryLow', 'low')).toBe(true);
            expect(lodSystem.isLowerQuality('high', 'medium')).toBe(false);
        });
    });
    
    describe('Geometry LOD Creation', () => {
        test('should create simplified geometry for lower LOD levels', () => {
            const originalGeometry = mockObject.geometry;
            const scale = 0.5;
            
            const lodGeometry = lodSystem.createLODGeometry(originalGeometry, scale, 'medium');
            
            expect(lodGeometry).toBeDefined();
            expect(originalGeometry.clone).toHaveBeenCalled();
        });
        
        test('should cache created geometries', () => {
            const originalGeometry = mockObject.geometry;
            const scale = 0.5;
            const level = 'medium';
            
            const lodGeometry1 = lodSystem.createLODGeometry(originalGeometry, scale, level);
            const lodGeometry2 = lodSystem.createLODGeometry(originalGeometry, scale, level);
            
            expect(lodGeometry1).toBe(lodGeometry2); // Should return cached version
        });
        
        test('should simplify buffer geometry', () => {
            const originalPositions = new Float32Array([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
            mockObject.geometry.attributes.position.array = originalPositions;
            
            const simplified = lodSystem.simplifyBufferGeometry(mockObject.geometry, 0.5);
            
            expect(simplified.setAttribute).toHaveBeenCalled();
        });
    });
    
    describe('Material LOD Creation', () => {
        test('should create LOD material with reduced features', () => {
            const originalMaterial = mockObject.material;
            const config = { textureScale: 0.5 };
            
            const lodMaterial = lodSystem.createLODMaterial(originalMaterial, config, 'low');
            
            expect(originalMaterial.clone).toHaveBeenCalled();
        });
        
        test('should remove features based on LOD level', () => {
            const originalMaterial = mockObject.material;
            originalMaterial.clone.mockReturnValue({
                normalMap: {},
                roughnessMap: {},
                metalnessMap: {},
                flatShading: false
            });
            
            const veryLowMaterial = lodSystem.createLODMaterial(originalMaterial, {}, 'veryLow');
            
            expect(veryLowMaterial.normalMap).toBe(null);
            expect(veryLowMaterial.roughnessMap).toBe(null);
            expect(veryLowMaterial.metalnessMap).toBe(null);
            expect(veryLowMaterial.flatShading).toBe(true);
        });
    });
    
    describe('Texture LOD Creation', () => {
        test('should create scaled down texture', () => {
            const originalTexture = mockObject.material.map;
            const scale = 0.5;
            
            const lodTexture = lodSystem.createLODTexture(originalTexture, scale, 'medium');
            
            expect(lodTexture).toBeDefined();
            expect(document.createElement).toHaveBeenCalledWith('canvas');
        });
        
        test('should cache created textures', () => {
            const originalTexture = mockObject.material.map;
            const scale = 0.5;
            const level = 'medium';
            
            const lodTexture1 = lodSystem.createLODTexture(originalTexture, scale, level);
            const lodTexture2 = lodSystem.createLODTexture(originalTexture, scale, level);
            
            expect(lodTexture1).toBe(lodTexture2); // Should return cached version
        });
        
        test('should enforce minimum texture size', () => {
            const originalTexture = {
                ...mockObject.material.map,
                image: { width: 16, height: 16 } // Very small texture
            };
            
            const lodTexture = lodSystem.createLODTexture(originalTexture, 0.1, 'veryLow');
            
            // Should enforce minimum 32px size
            expect(lodTexture).toBeDefined();
        });
    });
    
    describe('LOD Switching', () => {
        test('should switch object LOD when distance changes', () => {
            const objectId = lodSystem.registerObject(mockObject);
            const lodData = lodSystem.lodObjects.get(objectId);
            
            // Mock distance that should trigger medium LOD
            mockCamera.position.distanceTo.mockReturnValue(75);
            
            lodSystem.updateObjectLOD(lodData, mockCamera);
            
            expect(lodData.currentLOD).toBe('medium');
            expect(lodData.previousLOD).toBe('high');
        });
        
        test('should update statistics when switching LOD', () => {
            const objectId = lodSystem.registerObject(mockObject);
            
            mockCamera.position.distanceTo.mockReturnValue(75); // Medium LOD distance
            lodSystem.update(mockCamera);
            
            expect(lodSystem.stats.lodSwitches).toBeGreaterThan(0);
        });
        
        test('should not switch LOD unnecessarily due to hysteresis', () => {
            const objectId = lodSystem.registerObject(mockObject);
            const lodData = lodSystem.lodObjects.get(objectId);
            
            // Set current LOD to medium
            lodData.currentLOD = 'medium';
            
            // Distance that's close to boundary but within hysteresis
            mockCamera.position.distanceTo.mockReturnValue(52); // Just above high distance + hysteresis
            
            lodSystem.updateObjectLOD(lodData, mockCamera);
            
            expect(lodData.currentLOD).toBe('medium'); // Should stay medium
        });
    });
    
    describe('System Update', () => {
        test('should update all registered objects', () => {
            lodSystem.registerObject(mockObject);
            lodSystem.registerObject({ ...mockObject, uuid: 'object2' });
            
            lodSystem.update(mockCamera);
            
            expect(lodSystem.stats.totalObjects).toBe(2);
        });
        
        test('should respect update frequency', () => {
            lodSystem.settings.updateFrequency = 5;
            lodSystem.registerObject(mockObject);
            
            // First 4 updates should be skipped
            for (let i = 0; i < 4; i++) {
                lodSystem.update(mockCamera);
            }
            expect(lodSystem.stats.totalObjects).toBe(0); // Not updated yet
            
            // 5th update should process
            lodSystem.update(mockCamera);
            expect(lodSystem.stats.totalObjects).toBe(1); // Now updated
        });
        
        test('should not update when disabled', () => {
            lodSystem.settings.enabled = false;
            lodSystem.registerObject(mockObject);
            
            lodSystem.update(mockCamera);
            
            // Should not process any objects
            expect(lodSystem.stats.totalObjects).toBe(0);
        });
    });
    
    describe('Settings Management', () => {
        test('should update LOD settings', () => {
            const newSettings = {
                enabled: false,
                hysteresis: 10,
                updateFrequency: 20
            };
            
            lodSystem.updateSettings(newSettings);
            
            expect(lodSystem.settings.enabled).toBe(false);
            expect(lodSystem.settings.hysteresis).toBe(10);
            expect(lodSystem.settings.updateFrequency).toBe(20);
        });
        
        test('should update LOD levels', () => {
            const newLevels = {
                high: { distance: 100, geometryScale: 1.0 },
                medium: { distance: 200, geometryScale: 0.8 }
            };
            
            lodSystem.updateLODLevels(newLevels);
            
            expect(lodSystem.lodLevels.high.distance).toBe(100);
            expect(lodSystem.lodLevels.medium.geometryScale).toBe(0.8);
        });
    });
    
    describe('Statistics and Memory', () => {
        test('should return copy of statistics', () => {
            const stats = lodSystem.getStats();
            
            expect(stats).toEqual(lodSystem.stats);
            expect(stats).not.toBe(lodSystem.stats);
        });
        
        test('should return memory usage information', () => {
            lodSystem.registerObject(mockObject);
            
            const memoryUsage = lodSystem.getMemoryUsage();
            
            expect(memoryUsage).toHaveProperty('geometryCache');
            expect(memoryUsage).toHaveProperty('textureCache');
            expect(memoryUsage).toHaveProperty('lodObjects');
            expect(memoryUsage.lodObjects).toBe(1);
        });
    });
    
    describe('Resource Cleanup', () => {
        test('should cleanup LOD resources properly', () => {
            const objectId = lodSystem.registerObject(mockObject);
            const lodData = lodSystem.lodObjects.get(objectId);
            
            // Mock dispose methods
            const mockDispose = jest.fn();
            lodData.lodVariations.medium.geometry = { dispose: mockDispose };
            lodData.lodVariations.medium.material = { dispose: mockDispose };
            
            lodSystem.cleanupLODResources(lodData);
            
            expect(mockDispose).toHaveBeenCalledTimes(2);
        });
        
        test('should not dispose original resources', () => {
            const objectId = lodSystem.registerObject(mockObject);
            const lodData = lodSystem.lodObjects.get(objectId);
            
            // Mock dispose methods on original resources
            const mockDispose = jest.fn();
            lodData.originalResources.geometry.dispose = mockDispose;
            lodData.originalResources.material.dispose = mockDispose;
            
            lodSystem.cleanupLODResources(lodData);
            
            expect(mockDispose).not.toHaveBeenCalled();
        });
    });
    
    describe('Edge Cases', () => {
        test('should handle objects without geometry', () => {
            const objectWithoutGeometry = { ...mockObject, geometry: null };
            
            expect(() => lodSystem.registerObject(objectWithoutGeometry)).not.toThrow();
        });
        
        test('should handle objects without material', () => {
            const objectWithoutMaterial = { ...mockObject, material: null };
            
            expect(() => lodSystem.registerObject(objectWithoutMaterial)).not.toThrow();
        });
        
        test('should handle empty LOD objects map', () => {
            expect(() => lodSystem.update(mockCamera)).not.toThrow();
        });
    });
});