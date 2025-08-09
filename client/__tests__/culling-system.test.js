/**
 * Culling System Tests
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
    BufferAttribute: jest.fn()
};

const CullingSystem = require('../culling-system.js');

describe('CullingSystem', () => {
    let cullingSystem;
    let mockCamera, mockScene, mockObject;
    
    beforeEach(() => {
        cullingSystem = new CullingSystem();
        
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
        
        mockObject = {
            isMesh: true,
            position: { x: 0, y: 0, z: 0 },
            geometry: {
                boundingBox: {
                    clone: jest.fn().mockReturnValue({
                        applyMatrix4: jest.fn()
                    }),
                    getSize: jest.fn().mockReturnValue({ length: () => 2 })
                },
                computeBoundingBox: jest.fn()
            },
            matrixWorld: {},
            userData: {},
            visible: true
        };
    });
    
    describe('Initialization', () => {
        test('should initialize with default settings', () => {
            expect(cullingSystem.settings.enableFrustumCulling).toBe(true);
            expect(cullingSystem.settings.enableDistanceCulling).toBe(true);
            expect(cullingSystem.settings.enableOcclusionCulling).toBe(false);
            expect(cullingSystem.settings.maxRenderDistance).toBe(500);
        });
        
        test('should initialize with empty statistics', () => {
            expect(cullingSystem.stats.totalObjects).toBe(0);
            expect(cullingSystem.stats.visibleObjects).toBe(0);
            expect(cullingSystem.stats.culledObjects).toBe(0);
        });
    });
    
    describe('Frustum Culling', () => {
        test('should update frustum from camera', () => {
            const mockFrustum = cullingSystem.frustum;
            
            cullingSystem.updateFrustum(mockCamera);
            
            expect(cullingSystem.cameraMatrix.multiplyMatrices).toHaveBeenCalledWith(
                mockCamera.projectionMatrix,
                mockCamera.matrixWorldInverse
            );
            expect(mockFrustum.setFromProjectionMatrix).toHaveBeenCalled();
        });
        
        test('should cull objects outside frustum', () => {
            cullingSystem.frustum.intersectsBox.mockReturnValue(false);
            
            const isCulled = cullingSystem.isFrustumCulled(mockObject);
            expect(isCulled).toBe(true);
        });
        
        test('should not cull objects inside frustum', () => {
            cullingSystem.frustum.intersectsBox.mockReturnValue(true);
            
            const isCulled = cullingSystem.isFrustumCulled(mockObject);
            expect(isCulled).toBe(false);
        });
        
        test('should handle objects without bounding box', () => {
            mockObject.geometry.boundingBox = null;
            
            const isCulled = cullingSystem.isFrustumCulled(mockObject);
            expect(isCulled).toBe(false);
            expect(mockObject.geometry.computeBoundingBox).toHaveBeenCalled();
        });
        
        test('should handle objects without geometry', () => {
            mockObject.geometry = null;
            
            const isCulled = cullingSystem.isFrustumCulled(mockObject);
            expect(isCulled).toBe(false);
        });
    });
    
    describe('Distance Culling', () => {
        test('should cull objects too close', () => {
            cullingSystem.settings.nearCullDistance = 5;
            mockCamera.position.distanceTo.mockReturnValue(2);
            
            const isCulled = cullingSystem.isDistanceCulled(mockObject, mockCamera);
            expect(isCulled).toBe(true);
        });
        
        test('should cull objects too far', () => {
            cullingSystem.settings.farCullDistance = 100;
            mockCamera.position.distanceTo.mockReturnValue(150);
            
            const isCulled = cullingSystem.isDistanceCulled(mockObject, mockCamera);
            expect(isCulled).toBe(true);
        });
        
        test('should respect object-specific max render distance', () => {
            mockObject.userData.maxRenderDistance = 50;
            mockCamera.position.distanceTo.mockReturnValue(75);
            
            const isCulled = cullingSystem.isDistanceCulled(mockObject, mockCamera);
            expect(isCulled).toBe(true);
        });
        
        test('should not cull objects within range', () => {
            cullingSystem.settings.nearCullDistance = 1;
            cullingSystem.settings.farCullDistance = 1000;
            mockCamera.position.distanceTo.mockReturnValue(100);
            
            const isCulled = cullingSystem.isDistanceCulled(mockObject, mockCamera);
            expect(isCulled).toBe(false);
        });
    });
    
    describe('Occlusion Culling', () => {
        test('should not cull when occlusion culling is disabled', () => {
            cullingSystem.settings.enableOcclusionCulling = false;
            
            const isCulled = cullingSystem.isOcclusionCulled(mockObject, mockCamera);
            expect(isCulled).toBe(false);
        });
        
        test('should not cull objects without occlusion culling enabled', () => {
            cullingSystem.settings.enableOcclusionCulling = true;
            mockObject.userData.enableOcclusionCulling = false;
            
            const isCulled = cullingSystem.isOcclusionCulled(mockObject, mockCamera);
            expect(isCulled).toBe(false);
        });
        
        test('should handle occlusion culling with no intersections', () => {
            cullingSystem.settings.enableOcclusionCulling = true;
            mockObject.userData.enableOcclusionCulling = true;
            
            // Mock raycaster with no intersections
            const mockRaycaster = {
                set: jest.fn(),
                intersectObjects: jest.fn(() => [])
            };
            global.THREE.Raycaster.mockReturnValue(mockRaycaster);
            
            const isCulled = cullingSystem.isOcclusionCulled(mockObject, mockCamera);
            expect(isCulled).toBe(false);
        });
    });
    
    describe('Object Culling', () => {
        test('should cull object and update statistics', () => {
            cullingSystem.frustum.intersectsBox.mockReturnValue(false); // Outside frustum
            
            cullingSystem.cullObject(mockObject, mockCamera);
            
            expect(mockObject.visible).toBe(false);
            expect(mockObject.userData.isCulled).toBe(true);
            expect(mockObject.userData.cullReason).toBe('frustum');
            expect(cullingSystem.stats.totalObjects).toBe(1);
            expect(cullingSystem.stats.culledObjects).toBe(1);
            expect(cullingSystem.stats.frustumCulled).toBe(1);
        });
        
        test('should show object and update statistics', () => {
            cullingSystem.frustum.intersectsBox.mockReturnValue(true); // Inside frustum
            mockCamera.position.distanceTo.mockReturnValue(50); // Within range
            
            cullingSystem.cullObject(mockObject, mockCamera);
            
            expect(mockObject.visible).toBe(true);
            expect(mockObject.userData.isCulled).toBe(false);
            expect(mockObject.userData.cullReason).toBe(null);
            expect(cullingSystem.stats.totalObjects).toBe(1);
            expect(cullingSystem.stats.visibleObjects).toBe(1);
        });
        
        test('should prioritize frustum culling over distance culling', () => {
            cullingSystem.frustum.intersectsBox.mockReturnValue(false); // Outside frustum
            mockCamera.position.distanceTo.mockReturnValue(2000); // Also too far
            
            cullingSystem.cullObject(mockObject, mockCamera);
            
            expect(mockObject.userData.cullReason).toBe('frustum');
            expect(cullingSystem.stats.frustumCulled).toBe(1);
            expect(cullingSystem.stats.distanceCulled).toBe(0);
        });
    });
    
    describe('Scene Culling', () => {
        test('should traverse scene and cull objects', () => {
            const mockObjects = [
                { ...mockObject, isMesh: true },
                { ...mockObject, isSprite: true },
                { ...mockObject, isPoints: true },
                { ...mockObject, isMesh: false, isSprite: false, isPoints: false }
            ];
            
            mockScene.traverse.mockImplementation((callback) => {
                mockObjects.forEach(callback);
            });
            
            cullingSystem.cullScene(mockScene, mockCamera);
            
            expect(cullingSystem.stats.totalObjects).toBe(3); // Only mesh, sprite, and points
        });
    });
    
    describe('System Update', () => {
        test('should update and return results', () => {
            mockScene.traverse.mockImplementation((callback) => {
                callback(mockObject);
            });
            
            const result = cullingSystem.update(mockCamera, mockScene);
            
            expect(result).toHaveProperty('visible');
            expect(result).toHaveProperty('culled');
            expect(result).toHaveProperty('stats');
            expect(Array.isArray(result.visible)).toBe(true);
            expect(Array.isArray(result.culled)).toBe(true);
        });
    });
    
    describe('Object Setup', () => {
        test('should setup object for culling with default options', () => {
            cullingSystem.setupObjectForCulling(mockObject);
            
            expect(mockObject.userData.maxRenderDistance).toBe(cullingSystem.settings.maxRenderDistance);
            expect(mockObject.userData.enableOcclusionCulling).toBe(false);
            expect(mockObject.userData.canOcclude).toBe(false);
            expect(mockObject.userData.cullPriority).toBe(0);
        });
        
        test('should setup object for culling with custom options', () => {
            const options = {
                maxRenderDistance: 200,
                enableOcclusionCulling: true,
                canOcclude: true,
                cullPriority: 5
            };
            
            cullingSystem.setupObjectForCulling(mockObject, options);
            
            expect(mockObject.userData.maxRenderDistance).toBe(200);
            expect(mockObject.userData.enableOcclusionCulling).toBe(true);
            expect(mockObject.userData.canOcclude).toBe(true);
            expect(mockObject.userData.cullPriority).toBe(5);
        });
    });
    
    describe('Settings Management', () => {
        test('should update culling settings', () => {
            const newSettings = {
                enableFrustumCulling: false,
                enableDistanceCulling: false,
                maxRenderDistance: 1000
            };
            
            cullingSystem.updateSettings(newSettings);
            
            expect(cullingSystem.settings.enableFrustumCulling).toBe(false);
            expect(cullingSystem.settings.enableDistanceCulling).toBe(false);
            expect(cullingSystem.settings.maxRenderDistance).toBe(1000);
        });
    });
    
    describe('Statistics', () => {
        test('should return copy of statistics', () => {
            const stats = cullingSystem.getStats();
            
            expect(stats).toEqual(cullingSystem.stats);
            expect(stats).not.toBe(cullingSystem.stats);
        });
        
        test('should calculate culling efficiency', () => {
            cullingSystem.stats.totalObjects = 100;
            cullingSystem.stats.culledObjects = 30;
            
            const efficiency = cullingSystem.getCullingEfficiency();
            expect(efficiency).toBe(30);
        });
        
        test('should return 0 efficiency for no objects', () => {
            cullingSystem.stats.totalObjects = 0;
            cullingSystem.stats.culledObjects = 0;
            
            const efficiency = cullingSystem.getCullingEfficiency();
            expect(efficiency).toBe(0);
        });
    });
    
    describe('Edge Cases', () => {
        test('should handle disabled culling systems', () => {
            cullingSystem.settings.enableFrustumCulling = false;
            cullingSystem.settings.enableDistanceCulling = false;
            cullingSystem.settings.enableOcclusionCulling = false;
            
            cullingSystem.cullObject(mockObject, mockCamera);
            
            expect(mockObject.visible).toBe(true);
            expect(cullingSystem.stats.culledObjects).toBe(0);
        });
        
        test('should handle objects without geometry or bounding box', () => {
            mockObject.geometry = null;
            
            expect(() => cullingSystem.cullObject(mockObject, mockCamera)).not.toThrow();
        });
    });
});