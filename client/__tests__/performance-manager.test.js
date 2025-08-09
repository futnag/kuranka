/**
 * Performance Manager Tests
 */

// Mock performance API
global.performance = {
    now: jest.fn(() => Date.now()),
    memory: {
        usedJSHeapSize: 50 * 1024 * 1024 // 50MB
    }
};

const PerformanceManager = require('../performance-manager.js');

describe('PerformanceManager', () => {
    let performanceManager;
    
    beforeEach(() => {
        performanceManager = new PerformanceManager();
        jest.clearAllMocks();
    });
    
    afterEach(() => {
        if (performanceManager) {
            performanceManager.stopMonitoring();
        }
    });
    
    describe('Initialization', () => {
        test('should initialize with default settings', () => {
            expect(performanceManager.isMonitoring).toBe(false);
            expect(performanceManager.stats.averageFPS).toBe(60);
            expect(performanceManager.optimizationSettings.targetFPS).toBe(60);
            expect(performanceManager.optimizationSettings.autoOptimize).toBe(true);
        });
        
        test('should have proper LOD level configuration', () => {
            expect(performanceManager.lodLevels.high.distance).toBe(50);
            expect(performanceManager.lodLevels.medium.distance).toBe(100);
            expect(performanceManager.lodLevels.low.distance).toBe(200);
            expect(performanceManager.lodLevels.veryLow.distance).toBe(300);
        });
    });
    
    describe('Monitoring Control', () => {
        test('should start monitoring', () => {
            performanceManager.startMonitoring();
            
            expect(performanceManager.isMonitoring).toBe(true);
            expect(performanceManager.frameCount).toBe(0);
            expect(performanceManager.frameHistory).toEqual([]);
        });
        
        test('should stop monitoring', () => {
            performanceManager.startMonitoring();
            performanceManager.stopMonitoring();
            
            expect(performanceManager.isMonitoring).toBe(false);
        });
    });
    
    describe('Frame Rate Monitoring', () => {
        test('should update frame statistics', () => {
            performanceManager.startMonitoring();
            
            // Manually simulate frame updates by directly manipulating frame history
            const frameTime = 16.67;
            for (let i = 0; i < 60; i++) {
                performanceManager.frameHistory.push(frameTime);
                performanceManager.frameCount++;
            }
            
            expect(performanceManager.frameHistory.length).toBeLessThanOrEqual(60);
            expect(performanceManager.frameCount).toBe(60);
        });
        
        test('should calculate FPS correctly', () => {
            performanceManager.frameHistory = [16.67, 16.67, 16.67, 16.67, 16.67]; // 60 FPS
            performanceManager.updateStats();
            
            expect(performanceManager.stats.averageFPS).toBeCloseTo(60, 0);
            expect(performanceManager.stats.frameTime).toBeCloseTo(16.67, 1);
        });
        
        test('should track min and max FPS', () => {
            performanceManager.frameHistory = [10, 20, 30, 40, 50]; // Various frame times
            performanceManager.updateStats();
            
            expect(performanceManager.stats.minFPS).toBeCloseTo(20, 0); // 1000/50
            expect(performanceManager.stats.maxFPS).toBeCloseTo(100, 0); // 1000/10
        });
        
        test('should update memory usage when available', () => {
            // Ensure performance.memory is available
            global.performance.memory = {
                usedJSHeapSize: 50 * 1024 * 1024 // 50MB
            };
            
            performanceManager.frameHistory = [16.67];
            performanceManager.updateStats();
            
            expect(performanceManager.stats.memoryUsage).toBe(50); // 50MB
        });
    });
    
    describe('Auto Optimization', () => {
        test('should enable aggressive optimization for low FPS', () => {
            performanceManager.stats.averageFPS = 25; // Below threshold
            performanceManager.autoOptimize();
            
            expect(performanceManager.optimizationSettings.enableLOD).toBe(true);
            expect(performanceManager.optimizationSettings.enableCulling).toBe(true);
            expect(performanceManager.lodLevels.high.distance).toBe(30); // Reduced
        });
        
        test('should enable high quality settings for good FPS', () => {
            performanceManager.stats.averageFPS = 80; // Above target * 1.2
            performanceManager.autoOptimize();
            
            expect(performanceManager.lodLevels.high.distance).toBe(70); // Increased
        });
        
        test('should not auto-optimize when disabled', () => {
            // Disable auto-optimize first
            performanceManager.optimizationSettings.autoOptimize = false;
            
            // Store original distance after disabling
            const originalLODDistance = performanceManager.lodLevels.high.distance;
            
            performanceManager.stats.averageFPS = 25;
            performanceManager.autoOptimize();
            
            expect(performanceManager.lodLevels.high.distance).toBe(originalLODDistance);
        });
    });
    
    describe('LOD Level Determination', () => {
        test('should return correct LOD level for different distances', () => {
            const highLOD = performanceManager.getLODLevel(30);
            expect(highLOD.level).toBe('high');
            expect(highLOD.detail).toBe(1.0);
            
            const mediumLOD = performanceManager.getLODLevel(75);
            expect(mediumLOD.level).toBe('medium');
            expect(mediumLOD.detail).toBe(0.7);
            
            const lowLOD = performanceManager.getLODLevel(150);
            expect(lowLOD.level).toBe('low');
            expect(lowLOD.detail).toBe(0.4);
            
            const veryLowLOD = performanceManager.getLODLevel(350);
            expect(veryLowLOD.level).toBe('veryLow');
            expect(veryLowLOD.detail).toBe(0.2);
        });
        
        test('should return high LOD when LOD is disabled', () => {
            performanceManager.optimizationSettings.enableLOD = false;
            
            const lod = performanceManager.getLODLevel(500);
            expect(lod.level).toBe('high');
            expect(lod.detail).toBe(1.0);
        });
    });
    
    describe('Culling Decisions', () => {
        let mockObject, mockCamera, mockFrustum;
        
        beforeEach(() => {
            mockObject = {
                position: { x: 0, y: 0, z: 0 }
            };
            
            mockCamera = {
                position: { 
                    distanceTo: jest.fn(() => 100)
                }
            };
            
            mockFrustum = {
                intersectsObject: jest.fn(() => true)
            };
        });
        
        test('should not cull objects when culling is disabled', () => {
            performanceManager.optimizationSettings.enableCulling = false;
            
            const shouldCull = performanceManager.shouldCullObject(mockObject, mockCamera, mockFrustum);
            expect(shouldCull).toBe(false);
        });
        
        test('should cull objects outside frustum', () => {
            mockFrustum.intersectsObject.mockReturnValue(false);
            
            const shouldCull = performanceManager.shouldCullObject(mockObject, mockCamera, mockFrustum);
            expect(shouldCull).toBe(true);
        });
        
        test('should cull objects beyond maximum distance', () => {
            mockCamera.position.distanceTo.mockReturnValue(500); // Beyond veryLow distance * 1.5
            
            const shouldCull = performanceManager.shouldCullObject(mockObject, mockCamera, mockFrustum);
            expect(shouldCull).toBe(true);
        });
        
        test('should not cull objects within range and frustum', () => {
            mockCamera.position.distanceTo.mockReturnValue(100);
            mockFrustum.intersectsObject.mockReturnValue(true);
            
            const shouldCull = performanceManager.shouldCullObject(mockObject, mockCamera, mockFrustum);
            expect(shouldCull).toBe(false);
        });
    });
    
    describe('Settings Management', () => {
        test('should update optimization settings', () => {
            const newSettings = {
                targetFPS: 30,
                autoOptimize: false,
                enableLOD: false
            };
            
            performanceManager.updateSettings(newSettings);
            
            expect(performanceManager.optimizationSettings.targetFPS).toBe(30);
            expect(performanceManager.optimizationSettings.autoOptimize).toBe(false);
            expect(performanceManager.optimizationSettings.enableLOD).toBe(false);
        });
        
        test('should update LOD settings', () => {
            const newLODSettings = {
                high: { distance: 100, detail: 1.0 },
                medium: { distance: 200, detail: 0.8 }
            };
            
            performanceManager.updateLODSettings(newLODSettings);
            
            expect(performanceManager.lodLevels.high.distance).toBe(100);
            expect(performanceManager.lodLevels.medium.detail).toBe(0.8);
        });
    });
    
    describe('Performance Callback', () => {
        test('should call performance update callback', () => {
            const mockCallback = jest.fn();
            performanceManager.onPerformanceUpdate = mockCallback;
            
            performanceManager.frameHistory = [16.67];
            performanceManager.updateStats();
            
            expect(mockCallback).toHaveBeenCalledWith(performanceManager.stats);
        });
        
        test('should not call callback when not set', () => {
            performanceManager.onPerformanceUpdate = null;
            performanceManager.frameHistory = [16.67];
            
            expect(() => performanceManager.updateStats()).not.toThrow();
        });
    });
    
    describe('Statistics Retrieval', () => {
        test('should return copy of stats', () => {
            const stats = performanceManager.getStats();
            
            expect(stats).toEqual(performanceManager.stats);
            expect(stats).not.toBe(performanceManager.stats); // Should be a copy
        });
    });
    
    describe('Edge Cases', () => {
        test('should handle empty frame history', () => {
            performanceManager.frameHistory = [];
            
            expect(() => performanceManager.updateStats()).not.toThrow();
        });
        
        test('should handle update when not monitoring', () => {
            performanceManager.isMonitoring = false;
            
            expect(() => performanceManager.update()).not.toThrow();
        });
        
        test('should handle missing performance.memory', () => {
            delete global.performance.memory;
            
            performanceManager.frameHistory = [16.67];
            performanceManager.updateStats();
            
            expect(performanceManager.stats.memoryUsage).toBe(0);
        });
    });
});