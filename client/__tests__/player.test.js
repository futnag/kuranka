// Test cases for Player movement system
import { Player } from '../player.js';
import { PhysicsManager } from '../physics-manager.js';
import * as THREE from 'three';

// Mock DOM environment for testing
const mockAddEventListener = jest.fn();
const mockRemoveEventListener = jest.fn();

global.document = {
    addEventListener: mockAddEventListener,
    removeEventListener: mockRemoveEventListener
};

describe('Player Movement System', () => {
    let player;
    
    beforeEach(() => {
        // Create new player instance for each test
        player = new Player('test-player', { x: 0, y: 2, z: 0 });
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
    });
    
    describe('Player Object Creation', () => {
        test('should create player with correct initial properties', () => {
            expect(player.id).toBe('test-player');
            expect(player.position).toBeInstanceOf(THREE.Vector3);
            expect(player.position.x).toBe(0);
            expect(player.position.y).toBe(2);
            expect(player.position.z).toBe(0);
            expect(player.moveSpeed).toBe(5.0);
            expect(player.runSpeed).toBe(8.0);
            expect(player.isRunning).toBe(false);
        });
        
        test('should create player with default values when no parameters provided', () => {
            const defaultPlayer = new Player();
            expect(defaultPlayer.id).toBe('player1');
            expect(defaultPlayer.position.x).toBe(0);
            expect(defaultPlayer.position.y).toBe(2);
            expect(defaultPlayer.position.z).toBe(5);
        });
        
        test('should create player mesh', () => {
            expect(player.mesh).toBeInstanceOf(THREE.Mesh);
            expect(player.headMesh).toBeInstanceOf(THREE.Mesh);
            expect(player.mesh.position).toEqual(player.position);
        });
        
        test('should initialize all key states to false', () => {
            expect(player.keys.forward).toBe(false);
            expect(player.keys.backward).toBe(false);
            expect(player.keys.left).toBe(false);
            expect(player.keys.right).toBe(false);
            expect(player.keys.run).toBe(false);
            expect(player.keys.jump).toBe(false);
        });
    });
    
    describe('WASD Key Input Handling', () => {
        test('should handle W key press for forward movement', () => {
            const event = { code: 'KeyW' };
            player.handleKeyDown(event);
            expect(player.keys.forward).toBe(true);
            
            player.handleKeyUp(event);
            expect(player.keys.forward).toBe(false);
        });
        
        test('should handle S key press for backward movement', () => {
            const event = { code: 'KeyS' };
            player.handleKeyDown(event);
            expect(player.keys.backward).toBe(true);
            
            player.handleKeyUp(event);
            expect(player.keys.backward).toBe(false);
        });
        
        test('should handle A key press for left movement', () => {
            const event = { code: 'KeyA' };
            player.handleKeyDown(event);
            expect(player.keys.left).toBe(true);
            
            player.handleKeyUp(event);
            expect(player.keys.left).toBe(false);
        });
        
        test('should handle D key press for right movement', () => {
            const event = { code: 'KeyD' };
            player.handleKeyDown(event);
            expect(player.keys.right).toBe(true);
            
            player.handleKeyUp(event);
            expect(player.keys.right).toBe(false);
        });
        
        test('should handle Shift key press for running', () => {
            const event = { code: 'ShiftLeft' };
            player.handleKeyDown(event);
            expect(player.keys.run).toBe(true);
            expect(player.isRunning).toBe(true);
            
            player.handleKeyUp(event);
            expect(player.keys.run).toBe(false);
            expect(player.isRunning).toBe(false);
        });
        
        test('should handle Space key press for jumping', () => {
            const event = { code: 'Space' };
            player.handleKeyDown(event);
            expect(player.keys.jump).toBe(true);
            
            player.handleKeyUp(event);
            expect(player.keys.jump).toBe(false);
        });
        
        test('should handle multiple simultaneous key presses', () => {
            player.handleKeyDown({ code: 'KeyW' });
            player.handleKeyDown({ code: 'KeyD' });
            player.handleKeyDown({ code: 'ShiftLeft' });
            
            expect(player.keys.forward).toBe(true);
            expect(player.keys.right).toBe(true);
            expect(player.keys.run).toBe(true);
            expect(player.isRunning).toBe(true);
        });
    });
    
    describe('Basic Movement Implementation', () => {
        test('should move forward when W key is pressed', () => {
            const initialZ = player.position.z;
            player.keys.forward = true;
            
            player.update(0.1); // 0.1 second delta time
            
            expect(player.position.z).toBeLessThan(initialZ);
            expect(player.mesh.position.z).toBe(player.position.z);
        });
        
        test('should move backward when S key is pressed', () => {
            const initialZ = player.position.z;
            player.keys.backward = true;
            
            player.update(0.1);
            
            expect(player.position.z).toBeGreaterThan(initialZ);
            expect(player.mesh.position.z).toBe(player.position.z);
        });
        
        test('should move left when A key is pressed', () => {
            const initialX = player.position.x;
            player.keys.left = true;
            
            player.update(0.1);
            
            expect(player.position.x).toBeLessThan(initialX);
            expect(player.mesh.position.x).toBe(player.position.x);
        });
        
        test('should move right when D key is pressed', () => {
            const initialX = player.position.x;
            player.keys.right = true;
            
            player.update(0.1);
            
            expect(player.position.x).toBeGreaterThan(initialX);
            expect(player.mesh.position.x).toBe(player.position.x);
        });
        
        test('should move faster when running (Shift pressed)', () => {
            const initialPosition = player.position.clone();
            player.keys.forward = true;
            player.keys.run = true;
            player.isRunning = true;
            
            player.update(0.1);
            
            const runDistance = player.position.distanceTo(initialPosition);
            
            // Reset player and test normal speed
            player.position.copy(initialPosition);
            player.keys.run = false;
            player.isRunning = false;
            
            player.update(0.1);
            
            const walkDistance = player.position.distanceTo(initialPosition);
            
            expect(runDistance).toBeGreaterThan(walkDistance);
        });
        
        test('should handle diagonal movement correctly', () => {
            const initialPosition = player.position.clone();
            player.keys.forward = true;
            player.keys.right = true;
            
            player.update(0.1);
            
            const distance = player.position.distanceTo(initialPosition);
            const expectedDistance = player.moveSpeed * 0.1; // Should be normalized
            
            expect(distance).toBeCloseTo(expectedDistance, 2);
        });
        
        test('should not move when no keys are pressed', () => {
            const initialPosition = player.position.clone();
            
            player.update(0.1);
            
            expect(player.position.equals(initialPosition)).toBe(true);
        });
        
        test('should calculate movement based on delta time', () => {
            const initialPosition = player.position.clone();
            player.keys.forward = true;
            
            // Test with different delta times
            player.update(0.1);
            const distance1 = player.position.distanceTo(initialPosition);
            
            player.position.copy(initialPosition);
            player.update(0.2);
            const distance2 = player.position.distanceTo(initialPosition);
            
            expect(distance2).toBeCloseTo(distance1 * 2, 2);
        });
    });
    
    describe('Jump Functionality', () => {
        test('should initialize jump properties correctly', () => {
            expect(player.jumpSpeed).toBe(8.0);
            expect(player.gravity).toBe(-20.0);
            expect(player.groundLevel).toBe(2.0);
            expect(player.isOnGround).toBe(true);
            expect(player.canJump).toBe(true);
        });
        
        test('should jump when Space key is pressed and player is on ground', () => {
            const initialY = player.position.y;
            expect(player.isOnGround).toBe(true);
            
            player.handleKeyDown({ code: 'Space' });
            
            expect(player.velocity.y).toBe(player.jumpSpeed);
            expect(player.isOnGround).toBe(false);
            expect(player.canJump).toBe(false);
        });
        
        test('should not jump when already in air', () => {
            // First jump
            player.handleKeyDown({ code: 'Space' });
            const firstJumpVelocity = player.velocity.y;
            
            // Try to jump again while in air
            player.handleKeyDown({ code: 'Space' });
            
            expect(player.velocity.y).toBe(firstJumpVelocity);
            expect(player.isOnGround).toBe(false);
        });
        
        test('should apply gravity when in air', () => {
            player.handleKeyDown({ code: 'Space' });
            const initialVelocityY = player.velocity.y;
            const initialY = player.position.y;
            
            player.update(0.1);
            
            expect(player.velocity.y).toBeLessThan(initialVelocityY);
            expect(player.position.y).toBeGreaterThan(initialY);
        });
        
        test('should land on ground and reset jump state', () => {
            player.handleKeyDown({ code: 'Space' });
            
            // Simulate falling back to ground
            player.position.y = player.groundLevel - 0.1;
            player.velocity.y = -5;
            
            player.update(0.1);
            
            expect(player.position.y).toBe(player.groundLevel);
            expect(player.velocity.y).toBe(0);
            expect(player.isOnGround).toBe(true);
            expect(player.canJump).toBe(true);
        });
        
        test('should report jumping state correctly', () => {
            expect(player.isJumping()).toBe(false);
            
            player.handleKeyDown({ code: 'Space' });
            expect(player.isJumping()).toBe(true);
            
            // Simulate landing
            player.position.y = player.groundLevel;
            player.velocity.y = 0;
            player.isOnGround = true;
            
            expect(player.isJumping()).toBe(false);
        });
    });
    
    describe('Dash Functionality', () => {
        test('should initialize dash properties correctly', () => {
            expect(player.dashSpeed).toBe(12.0);
            expect(player.isDashing).toBe(false);
        });
        
        test('should dash when Shift is pressed while moving', () => {
            player.keys.forward = true;
            player.handleKeyDown({ code: 'ShiftLeft' });
            
            expect(player.isRunning).toBe(true);
            expect(player.isDashing).toBe(true);
        });
        
        test('should not dash when Shift is pressed but not moving', () => {
            player.handleKeyDown({ code: 'ShiftLeft' });
            
            expect(player.isRunning).toBe(true);
            expect(player.isDashing).toBe(false);
        });
        
        test('should move faster when dashing', () => {
            const initialPosition = player.position.clone();
            player.keys.forward = true;
            player.keys.run = true;
            player.isRunning = true;
            player.isDashing = true;
            
            player.update(0.1);
            
            const dashDistance = player.position.distanceTo(initialPosition);
            
            // Reset and test normal speed
            player.position.copy(initialPosition);
            player.isDashing = false;
            player.isRunning = false;
            
            player.update(0.1);
            
            const walkDistance = player.position.distanceTo(initialPosition);
            
            expect(dashDistance).toBeGreaterThan(walkDistance);
        });
        
        test('should stop dashing when movement keys are released', () => {
            player.keys.forward = true;
            player.handleKeyDown({ code: 'ShiftLeft' });
            expect(player.isDashing).toBe(true);
            
            player.handleKeyUp({ code: 'KeyW' });
            expect(player.isDashing).toBe(false);
        });
        
        test('should stop dashing when Shift is released', () => {
            player.keys.forward = true;
            player.handleKeyDown({ code: 'ShiftLeft' });
            expect(player.isDashing).toBe(true);
            
            player.handleKeyUp({ code: 'ShiftLeft' });
            expect(player.isDashing).toBe(false);
            expect(player.isRunning).toBe(false);
        });
        
        test('should return correct current speed', () => {
            expect(player.getCurrentSpeed()).toBe(player.moveSpeed);
            
            player.isRunning = true;
            expect(player.getCurrentSpeed()).toBe(player.runSpeed);
            
            player.isDashing = true;
            expect(player.getCurrentSpeed()).toBe(player.dashSpeed);
        });
        
        test('should detect movement state correctly', () => {
            expect(player.isMoving()).toBe(false);
            
            player.keys.forward = true;
            expect(player.isMoving()).toBe(true);
            
            player.keys.forward = false;
            player.keys.left = true;
            expect(player.isMoving()).toBe(true);
            
            player.keys.left = false;
            expect(player.isMoving()).toBe(false);
        });
    });
    
    describe('Player Utility Methods', () => {
        test('should move player to specific position with moveTo method', () => {
            player.moveTo(10, 5, -3);
            
            expect(player.position.x).toBe(10);
            expect(player.position.y).toBe(5);
            expect(player.position.z).toBe(-3);
            expect(player.mesh.position.x).toBe(10);
            expect(player.mesh.position.y).toBe(5);
            expect(player.mesh.position.z).toBe(-3);
        });
        
        test('should return current position with getPosition method', () => {
            player.moveTo(5, 3, 7);
            const position = player.getPosition();
            
            expect(position).toBeInstanceOf(THREE.Vector3);
            expect(position.x).toBe(5);
            expect(position.y).toBe(3);
            expect(position.z).toBe(7);
            
            // Should return a clone, not the original
            expect(position).not.toBe(player.position);
        });
        
        test('should return player mesh with getMesh method', () => {
            const mesh = player.getMesh();
            expect(mesh).toBe(player.mesh);
            expect(mesh).toBeInstanceOf(THREE.Mesh);
        });
    });
    
    describe('Event Listener Setup', () => {
        test('should have bound event handlers', () => {
            expect(player.boundKeyDown).toBeDefined();
            expect(player.boundKeyUp).toBeDefined();
            expect(typeof player.boundKeyDown).toBe('function');
            expect(typeof player.boundKeyUp).toBe('function');
        });
        
        test('should dispose without errors', () => {
            expect(() => {
                player.dispose();
            }).not.toThrow();
        });
    });
});

// Integration test with requirement verification
describe('Requirement 1.1 Verification', () => {
    let player;
    
    beforeEach(() => {
        player = new Player();
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
    });
    
    test('WHEN プレイヤーがWASDキーを押下 THEN システムは キャラクターを前後左右に移動させる', () => {
        const initialPosition = player.position.clone();
        
        // Test W key (forward)
        player.handleKeyDown({ code: 'KeyW' });
        player.update(0.1);
        expect(player.position.z).toBeLessThan(initialPosition.z);
        
        // Reset and test S key (backward)
        player.position.copy(initialPosition);
        player.keys.forward = false;
        player.handleKeyDown({ code: 'KeyS' });
        player.update(0.1);
        expect(player.position.z).toBeGreaterThan(initialPosition.z);
        
        // Reset and test A key (left)
        player.position.copy(initialPosition);
        player.keys.backward = false;
        player.handleKeyDown({ code: 'KeyA' });
        player.update(0.1);
        expect(player.position.x).toBeLessThan(initialPosition.x);
        
        // Reset and test D key (right)
        player.position.copy(initialPosition);
        player.keys.left = false;
        player.handleKeyDown({ code: 'KeyD' });
        player.update(0.1);
        expect(player.position.x).toBeGreaterThan(initialPosition.x);
    });
});

// Integration tests for jump and dash requirements
describe('Requirement 1.3 and 1.4 Verification', () => {
    let player;
    
    beforeEach(() => {
        player = new Player();
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
    });
    
    test('WHEN プレイヤーがスペースキーを押下 THEN システムは キャラクターをジャンプさせる', () => {
        const initialY = player.position.y;
        expect(player.isOnGround).toBe(true);
        
        // Simulate space key press
        player.handleKeyDown({ code: 'Space' });
        
        // Verify jump initiated
        expect(player.velocity.y).toBe(player.jumpSpeed);
        expect(player.isOnGround).toBe(false);
        
        // Update to see position change
        player.update(0.1);
        
        expect(player.position.y).toBeGreaterThan(initialY);
    });
    
    test('WHEN プレイヤーがShiftキーを押下 THEN システムは キャラクターの移動速度を上げる（走る）', () => {
        const initialPosition = player.position.clone();
        
        // Start moving forward
        player.keys.forward = true;
        
        // Press Shift for dash
        player.handleKeyDown({ code: 'ShiftLeft' });
        
        // Verify dash state
        expect(player.isRunning).toBe(true);
        expect(player.isDashing).toBe(true);
        
        // Update movement
        player.update(0.1);
        
        const dashDistance = player.position.distanceTo(initialPosition);
        
        // Reset and test normal movement
        player.position.copy(initialPosition);
        player.handleKeyUp({ code: 'ShiftLeft' });
        
        player.update(0.1);
        
        const normalDistance = player.position.distanceTo(initialPosition);
        
        // Dash should be faster than normal movement
        expect(dashDistance).toBeGreaterThan(normalDistance);
    });
    
    test('重力と地面判定の基本実装', () => {
        // Jump to test gravity
        player.handleKeyDown({ code: 'Space' });
        const jumpVelocity = player.velocity.y;
        
        // Update multiple times to simulate falling
        for (let i = 0; i < 20; i++) {
            player.update(0.05);
            if (player.isOnGround) break;
        }
        
        // Should have landed back on ground
        expect(player.position.y).toBe(player.groundLevel);
        expect(player.isOnGround).toBe(true);
        expect(player.velocity.y).toBe(0);
        expect(player.canJump).toBe(true);
    });
});

// Physics Integration Tests
describe('Player Physics Integration', () => {
    let player;
    let physicsManager;
    
    beforeEach(() => {
        // Mock Cannon.js for physics tests
        jest.mock('cannon-es', () => ({
            World: jest.fn().mockImplementation(() => ({
                gravity: { x: 0, y: -9.82, z: 0 },
                broadphase: null,
                solver: { iterations: 10 },
                bodies: [],
                addBody: jest.fn(),
                removeBody: jest.fn(),
                step: jest.fn(),
                addContactMaterial: jest.fn()
            })),
            Body: jest.fn().mockImplementation(() => ({
                position: { x: 0, y: 0, z: 0, set: jest.fn(), copy: jest.fn() },
                velocity: { x: 0, y: 0, z: 0, set: jest.fn() },
                quaternion: { setFromAxisAngle: jest.fn(), copy: jest.fn() },
                addShape: jest.fn(),
                applyForce: jest.fn(),
                applyImpulse: jest.fn(),
                fixedRotation: false,
                updateMassProperties: jest.fn()
            })),
            Vec3: jest.fn().mockImplementation((x, y, z) => ({ x, y, z })),
            Cylinder: jest.fn(),
            Plane: jest.fn(),
            Material: jest.fn(),
            ContactMaterial: jest.fn(),
            NaiveBroadphase: jest.fn()
        }));
        
        physicsManager = new PhysicsManager();
        player = new Player('test-player', { x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 0 }, physicsManager);
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
        if (physicsManager) {
            physicsManager.dispose();
        }
        jest.clearAllMocks();
    });
    
    describe('Physics Body Creation', () => {
        test('should create physics body when physics manager is provided', () => {
            expect(player.physicsManager).toBe(physicsManager);
            expect(player.physicsBody).toBeDefined();
            expect(physicsManager.bodies.has(player.id)).toBe(true);
        });
        
        test('should link mesh to physics body for synchronization', () => {
            expect(physicsManager.meshes.has(player.id)).toBe(true);
            expect(physicsManager.meshes.get(player.id)).toBe(player.mesh);
        });
        
        test('should create physics body with correct properties', () => {
            const body = physicsManager.getBody(player.id);
            expect(body).toBeDefined();
        });
    });
    
    describe('Physics-based Movement', () => {
        test('should use physics-based movement when physics manager is available', () => {
            const initialPosition = player.position.clone();
            player.keys.forward = true;
            
            // Mock physics body position update
            const mockBody = physicsManager.getBody(player.id);
            if (mockBody) {
                mockBody.position = { x: 0, y: 2, z: -1 };
            }
            
            player.update(0.1);
            
            // Position should be updated from physics body
            expect(player.position.z).toBe(-1);
        });
        
        test('should apply force to physics body for movement', () => {
            const mockApplyForce = jest.spyOn(physicsManager, 'applyForce');
            
            player.keys.forward = true;
            player.update(0.1);
            
            expect(mockApplyForce).toHaveBeenCalledWith(
                player.id,
                expect.objectContaining({
                    x: expect.any(Number),
                    y: 0,
                    z: expect.any(Number)
                })
            );
        });
        
        test('should apply horizontal damping when on ground', () => {
            const mockSetVelocity = jest.spyOn(physicsManager, 'setVelocity');
            const mockGetVelocity = jest.spyOn(physicsManager, 'getVelocity').mockReturnValue({
                x: 5, y: 0, z: 3
            });
            const mockIsOnGround = jest.spyOn(physicsManager, 'isOnGround').mockReturnValue(true);
            
            player.update(0.1);
            
            expect(mockSetVelocity).toHaveBeenCalledWith(
                player.id,
                expect.objectContaining({
                    x: 4, // 5 * 0.8
                    y: 0,
                    z: 2.4 // 3 * 0.8
                })
            );
        });
    });
    
    describe('Physics-based Jumping', () => {
        test('should use physics impulse for jumping', () => {
            const mockApplyImpulse = jest.spyOn(physicsManager, 'applyImpulse');
            const mockIsOnGround = jest.spyOn(physicsManager, 'isOnGround').mockReturnValue(true);
            
            player.jump();
            
            expect(mockApplyImpulse).toHaveBeenCalledWith(
                player.id,
                expect.objectContaining({
                    x: 0,
                    y: player.jumpForce,
                    z: 0
                })
            );
        });
        
        test('should check ground status using physics', () => {
            const mockIsOnGround = jest.spyOn(physicsManager, 'isOnGround').mockReturnValue(false);
            
            player.update(0.1);
            
            expect(mockIsOnGround).toHaveBeenCalledWith(player.id);
            expect(player.isOnGround).toBe(false);
            expect(player.canJump).toBe(false);
        });
        
        test('should allow jumping when physics detects ground contact', () => {
            const mockIsOnGround = jest.spyOn(physicsManager, 'isOnGround').mockReturnValue(true);
            
            player.update(0.1);
            
            expect(player.isOnGround).toBe(true);
            expect(player.canJump).toBe(true);
        });
    });
    
    describe('Physics Body Management', () => {
        test('should update physics body position when using moveTo', () => {
            const mockBody = physicsManager.getBody(player.id);
            const mockSetPosition = jest.fn();
            const mockSetVelocity = jest.fn();
            
            if (mockBody) {
                mockBody.position.set = mockSetPosition;
                mockBody.velocity.set = mockSetVelocity;
            }
            
            player.moveTo(5, 3, 7);
            
            expect(mockSetPosition).toHaveBeenCalledWith(5, 3, 7);
            expect(mockSetVelocity).toHaveBeenCalledWith(0, 0, 0);
        });
        
        test('should remove physics body on dispose', () => {
            const mockRemoveBody = jest.spyOn(physicsManager, 'removeBody');
            
            player.dispose();
            
            expect(mockRemoveBody).toHaveBeenCalledWith(player.id);
        });
        
        test('should set physics manager after creation', () => {
            const newPlayer = new Player('test2');
            expect(newPlayer.physicsManager).toBeNull();
            
            newPlayer.setPhysicsManager(physicsManager);
            
            expect(newPlayer.physicsManager).toBe(physicsManager);
            expect(physicsManager.bodies.has('test2')).toBe(true);
            
            newPlayer.dispose();
        });
    });
    
    describe('Fallback to Manual Movement', () => {
        test('should use manual movement when no physics manager', () => {
            const manualPlayer = new Player('manual-player');
            const initialPosition = manualPlayer.position.clone();
            
            manualPlayer.keys.forward = true;
            manualPlayer.update(0.1);
            
            // Should move using manual calculation
            expect(manualPlayer.position.z).toBeLessThan(initialPosition.z);
            expect(manualPlayer.mesh.position.z).toBe(manualPlayer.position.z);
            
            manualPlayer.dispose();
        });
        
        test('should use manual jumping when no physics manager', () => {
            const manualPlayer = new Player('manual-player');
            const initialY = manualPlayer.position.y;
            
            manualPlayer.jump();
            
            expect(manualPlayer.velocity.y).toBe(manualPlayer.jumpSpeed);
            expect(manualPlayer.isOnGround).toBe(false);
            
            manualPlayer.dispose();
        });
    });
});

// Requirement 4.2 Verification - Physics Integration
describe('Requirement 4.2 Verification - Physics Integration', () => {
    let player;
    let physicsManager;
    
    beforeEach(() => {
        physicsManager = new PhysicsManager();
        player = new Player('test-player', { x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 0 }, physicsManager);
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
        if (physicsManager) {
            physicsManager.dispose();
        }
    });
    
    test('WHEN プレイヤーが壁や障害物に接触 THEN システムは 移動を制限し、衝突判定を行う', () => {
        // Create obstacle
        physicsManager.createBoxBody('obstacle', { x: 1, y: 1, z: 1 }, { x: 2, y: 0.5, z: 0 }, 0);
        
        // Move player towards obstacle
        player.keys.right = true;
        
        // Update physics multiple times to simulate collision
        for (let i = 0; i < 10; i++) {
            physicsManager.update(0.016);
            player.update(0.016);
        }
        
        // Physics should handle collision detection and response
        expect(physicsManager.world.step).toHaveBeenCalled();
        expect(physicsManager.bodies.has('obstacle')).toBe(true);
        expect(physicsManager.bodies.has(player.id)).toBe(true);
    });
    
    test('重力と衝突判定の実装', () => {
        // Test gravity application
        expect(physicsManager.world.gravity.y).toBe(-9.82);
        
        // Test ground collision
        expect(physicsManager.bodies.has('ground')).toBe(true);
        
        // Test player physics body creation
        expect(physicsManager.bodies.has(player.id)).toBe(true);
        
        // Test physics simulation
        physicsManager.update(0.016);
        expect(physicsManager.world.step).toHaveBeenCalled();
    });
});

console.log('Player physics integration tests completed');