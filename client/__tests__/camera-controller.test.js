// Test cases for Camera Controller system
import { CameraController } from '../camera-controller.js';
import * as THREE from 'three';

// Mock DOM environment for testing
const mockAddEventListener = jest.fn();
const mockRemoveEventListener = jest.fn();
const mockRequestPointerLock = jest.fn();
const mockExitPointerLock = jest.fn();

global.document = {
    addEventListener: mockAddEventListener,
    removeEventListener: mockRemoveEventListener,
    exitPointerLock: mockExitPointerLock,
    pointerLockElement: null
};

// Mock canvas element
const mockCanvas = {
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    requestPointerLock: mockRequestPointerLock,
    tabIndex: 0,
    focus: jest.fn()
};

describe('Camera Controller System', () => {
    let camera;
    let cameraController;
    
    beforeEach(() => {
        // Reset mocks before creating controller
        jest.clearAllMocks();
        
        // Create camera and controller for each test
        camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
        cameraController = new CameraController(camera, mockCanvas);
    });
    
    afterEach(() => {
        if (cameraController) {
            cameraController.dispose();
        }
    });
    
    describe('Camera Controller Creation', () => {
        test('should create camera controller with correct initial properties', () => {
            expect(cameraController.camera).toBe(camera);
            expect(cameraController.domElement).toBe(mockCanvas);
            expect(cameraController.mouseSensitivity).toBe(0.002);
            expect(cameraController.yaw).toBe(0);
            expect(cameraController.pitch).toBe(0);
            expect(cameraController.isPointerLocked).toBe(false);
        });
        
        test('should have correct pitch constraints', () => {
            const expectedMinPitch = -Math.PI / 2 + 0.1;
            const expectedMaxPitch = Math.PI / 2 - 0.1;
            
            expect(cameraController.minPitch).toBeCloseTo(expectedMinPitch, 3);
            expect(cameraController.maxPitch).toBeCloseTo(expectedMaxPitch, 3);
        });
        
        test('should setup event listeners on creation', () => {
            // Check that bound event handlers exist
            expect(cameraController.boundMouseMove).toBeDefined();
            expect(cameraController.boundPointerLockChange).toBeDefined();
            expect(cameraController.boundPointerLockError).toBeDefined();
            expect(cameraController.boundClick).toBeDefined();
            
            expect(mockCanvas.addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
        });
        
        test('should make canvas focusable', () => {
            expect(mockCanvas.tabIndex).toBe(1);
            expect(mockCanvas.focus).toHaveBeenCalled();
        });
    });
    
    describe('Pointer Lock Functionality', () => {
        test('should request pointer lock when canvas is clicked', () => {
            cameraController.handleClick();
            expect(mockRequestPointerLock).toHaveBeenCalled();
        });
        
        test('should not request pointer lock if already locked', () => {
            cameraController.isPointerLocked = true;
            cameraController.handleClick();
            expect(mockRequestPointerLock).not.toHaveBeenCalled();
        });
        
        test('should handle pointer lock change correctly', () => {
            // Simulate pointer lock activation
            global.document.pointerLockElement = mockCanvas;
            cameraController.handlePointerLockChange();
            expect(cameraController.isPointerLocked).toBe(true);
            
            // Simulate pointer lock deactivation
            global.document.pointerLockElement = null;
            cameraController.handlePointerLockChange();
            expect(cameraController.isPointerLocked).toBe(false);
        });
        
        test('should handle pointer lock error', () => {
            cameraController.isPointerLocked = true;
            cameraController.handlePointerLockError();
            expect(cameraController.isPointerLocked).toBe(false);
        });
        
        test('should exit pointer lock when requested', () => {
            // Test that the method exists and can be called without error
            expect(() => {
                cameraController.exitPointerLock();
            }).not.toThrow();
        });
    });
    
    describe('Mouse Movement and Camera Rotation', () => {
        beforeEach(() => {
            // Set pointer lock to true for mouse movement tests
            cameraController.isPointerLocked = true;
        });
        
        test('should not process mouse movement when pointer is not locked', () => {
            cameraController.isPointerLocked = false;
            const initialYaw = cameraController.yaw;
            const initialPitch = cameraController.pitch;
            
            const mockEvent = { movementX: 10, movementY: 5 };
            cameraController.handleMouseMove(mockEvent);
            
            expect(cameraController.yaw).toBe(initialYaw);
            expect(cameraController.pitch).toBe(initialPitch);
        });
        
        test('should update yaw based on horizontal mouse movement', () => {
            const initialYaw = cameraController.yaw;
            const movementX = 100;
            
            const mockEvent = { movementX, movementY: 0 };
            cameraController.handleMouseMove(mockEvent);
            
            const expectedYaw = initialYaw - (movementX * cameraController.mouseSensitivity);
            expect(cameraController.yaw).toBeCloseTo(expectedYaw, 5);
        });
        
        test('should update pitch based on vertical mouse movement', () => {
            const initialPitch = cameraController.pitch;
            const movementY = 50;
            
            const mockEvent = { movementX: 0, movementY };
            cameraController.handleMouseMove(mockEvent);
            
            const expectedPitch = initialPitch - (movementY * cameraController.mouseSensitivity);
            expect(cameraController.pitch).toBeCloseTo(expectedPitch, 5);
        });
        
        test('should constrain pitch to maximum limit', () => {
            const mockEvent = { movementX: 0, movementY: -1000 }; // Large upward movement
            cameraController.handleMouseMove(mockEvent);
            
            expect(cameraController.pitch).toBeCloseTo(cameraController.maxPitch, 3);
        });
        
        test('should constrain pitch to minimum limit', () => {
            const mockEvent = { movementX: 0, movementY: 1000 }; // Large downward movement
            cameraController.handleMouseMove(mockEvent);
            
            expect(cameraController.pitch).toBeCloseTo(cameraController.minPitch, 3);
        });
        
        test('should handle mouse movement with fallback properties', () => {
            const mockEvent = { 
                mozMovementX: 10, 
                mozMovementY: 5,
                movementX: undefined,
                movementY: undefined
            };
            
            const initialYaw = cameraController.yaw;
            const initialPitch = cameraController.pitch;
            
            cameraController.handleMouseMove(mockEvent);
            
            expect(cameraController.yaw).not.toBe(initialYaw);
            expect(cameraController.pitch).not.toBe(initialPitch);
        });
        
        test('should update camera rotation when mouse moves', () => {
            const initialQuaternion = camera.quaternion.clone();
            
            const mockEvent = { movementX: 50, movementY: 25 };
            cameraController.handleMouseMove(mockEvent);
            
            expect(camera.quaternion.equals(initialQuaternion)).toBe(false);
        });
    });
    
    describe('Camera Position and Direction Methods', () => {
        test('should set camera position correctly', () => {
            cameraController.setPosition(10, 5, -3);
            
            expect(camera.position.x).toBe(10);
            expect(camera.position.y).toBe(5);
            expect(camera.position.z).toBe(-3);
        });
        
        test('should get forward direction correctly', () => {
            const forward = cameraController.getForwardDirection();
            
            expect(forward).toBeInstanceOf(THREE.Vector3);
            expect(forward.length()).toBeCloseTo(1, 5); // Should be normalized
        });
        
        test('should get right direction correctly', () => {
            const right = cameraController.getRightDirection();
            
            expect(right).toBeInstanceOf(THREE.Vector3);
            expect(right.length()).toBeCloseTo(1, 5); // Should be normalized
        });
        
        test('should get different directions after rotation', () => {
            const initialForward = cameraController.getForwardDirection();
            
            // Rotate camera
            cameraController.setRotation(Math.PI / 4, 0);
            const rotatedForward = cameraController.getForwardDirection();
            
            expect(rotatedForward.equals(initialForward)).toBe(false);
        });
    });
    
    describe('Utility Methods', () => {
        test('should set mouse sensitivity within valid range', () => {
            cameraController.setMouseSensitivity(0.005);
            expect(cameraController.mouseSensitivity).toBe(0.005);
            
            // Test minimum constraint
            cameraController.setMouseSensitivity(0.00001);
            expect(cameraController.mouseSensitivity).toBe(0.0001);
            
            // Test maximum constraint
            cameraController.setMouseSensitivity(0.1);
            expect(cameraController.mouseSensitivity).toBe(0.01);
        });
        
        test('should get current rotation values', () => {
            cameraController.yaw = 1.5;
            cameraController.pitch = 0.5;
            
            const rotation = cameraController.getRotation();
            expect(rotation.yaw).toBe(1.5);
            expect(rotation.pitch).toBe(0.5);
        });
        
        test('should set rotation values with pitch constraints', () => {
            cameraController.setRotation(2.0, 1.0);
            expect(cameraController.yaw).toBe(2.0);
            expect(cameraController.pitch).toBe(1.0);
            
            // Test pitch constraint
            cameraController.setRotation(0, Math.PI);
            expect(cameraController.pitch).toBeCloseTo(cameraController.maxPitch, 3);
        });
        
        test('should return pointer lock status', () => {
            cameraController.isPointerLocked = true;
            expect(cameraController.isLocked()).toBe(true);
            
            cameraController.isPointerLocked = false;
            expect(cameraController.isLocked()).toBe(false);
        });
    });
    
    describe('Resource Disposal', () => {
        test('should remove event listeners on disposal', () => {
            expect(() => {
                cameraController.dispose();
            }).not.toThrow();
            
            expect(mockCanvas.removeEventListener).toHaveBeenCalledWith('click', expect.any(Function));
        });
        
        test('should exit pointer lock on disposal if active', () => {
            cameraController.isPointerLocked = true;
            
            expect(() => {
                cameraController.dispose();
            }).not.toThrow();
        });
    });
});

// Integration test with requirement verification
describe('Requirement 1.2 Verification', () => {
    let camera;
    let cameraController;
    
    beforeEach(() => {
        camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
        cameraController = new CameraController(camera, mockCanvas);
        cameraController.isPointerLocked = true; // Enable mouse processing
    });
    
    afterEach(() => {
        if (cameraController) {
            cameraController.dispose();
        }
    });
    
    test('WHEN プレイヤーがマウスを動かす THEN システムは カメラ視点を滑らかに回転させる', () => {
        const initialQuaternion = camera.quaternion.clone();
        
        // Simulate mouse movement
        const mockEvent = { movementX: 100, movementY: 50 };
        cameraController.handleMouseMove(mockEvent);
        
        // Camera should have rotated
        expect(camera.quaternion.equals(initialQuaternion)).toBe(false);
        
        // Test smooth rotation by checking that small movements produce small changes
        const afterFirstMove = camera.quaternion.clone();
        
        const smallMoveEvent = { movementX: 1, movementY: 1 };
        cameraController.handleMouseMove(smallMoveEvent);
        
        const afterSecondMove = camera.quaternion.clone();
        
        // The change should be proportional to the movement
        const firstChange = initialQuaternion.angleTo(afterFirstMove);
        const secondChange = afterFirstMove.angleTo(afterSecondMove);
        
        expect(secondChange).toBeLessThan(firstChange);
        expect(secondChange).toBeGreaterThan(0);
    });
    
    test('Camera rotation should be constrained vertically', () => {
        // Test upward constraint
        const upwardEvent = { movementX: 0, movementY: -10000 };
        cameraController.handleMouseMove(upwardEvent);
        expect(cameraController.pitch).toBeCloseTo(cameraController.maxPitch, 3);
        
        // Reset and test downward constraint
        cameraController.pitch = 0;
        const downwardEvent = { movementX: 0, movementY: 10000 };
        cameraController.handleMouseMove(downwardEvent);
        expect(cameraController.pitch).toBeCloseTo(cameraController.minPitch, 3);
    });
    
    test('Pointer lock should be activated when canvas is clicked', () => {
        expect(cameraController.isPointerLocked).toBe(true); // Set in beforeEach
        
        // Simulate click when not locked
        cameraController.isPointerLocked = false;
        cameraController.handleClick();
        
        expect(mockRequestPointerLock).toHaveBeenCalled();
    });
});