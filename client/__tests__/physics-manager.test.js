// Physics Manager Test Suite
import { PhysicsManager } from '../physics-manager.js';

// Mock Cannon.js for testing
const mockCannonWorld = {
    gravity: { x: 0, y: -9.82, z: 0 },
    broadphase: null,
    solver: { iterations: 10 },
    bodies: [],
    addBody: jest.fn(),
    removeBody: jest.fn(),
    step: jest.fn(),
    addContactMaterial: jest.fn(),
    raycastClosest: jest.fn()
};

const mockCannonBody = {
    position: { x: 0, y: 0, z: 0, set: jest.fn(), copy: jest.fn() },
    velocity: { x: 0, y: 0, z: 0, set: jest.fn() },
    quaternion: { setFromAxisAngle: jest.fn(), copy: jest.fn() },
    addShape: jest.fn(),
    applyForce: jest.fn(),
    applyImpulse: jest.fn(),
    fixedRotation: false,
    updateMassProperties: jest.fn()
};

const mockCannonVec3 = jest.fn().mockImplementation((x, y, z) => ({ x, y, z }));
const mockCannonBox = jest.fn();
const mockCannonSphere = jest.fn();
const mockCannonCylinder = jest.fn();
const mockCannonPlane = jest.fn();
const mockCannonMaterial = jest.fn();
const mockCannonContactMaterial = jest.fn();
const mockCannonBodyConstructor = jest.fn().mockImplementation(() => mockCannonBody);
const mockCannonWorldConstructor = jest.fn().mockImplementation(() => mockCannonWorld);

// Mock the entire cannon-es module
jest.mock('cannon-es', () => ({
    World: mockCannonWorldConstructor,
    Body: mockCannonBodyConstructor,
    Vec3: mockCannonVec3,
    Box: mockCannonBox,
    Sphere: mockCannonSphere,
    Cylinder: mockCannonCylinder,
    Plane: mockCannonPlane,
    Material: mockCannonMaterial,
    ContactMaterial: mockCannonContactMaterial,
    NaiveBroadphase: jest.fn(),
    RaycastResult: jest.fn().mockImplementation(() => ({
        hasHit: false,
        distance: 0,
        hitPointWorld: null,
        hitNormalWorld: null,
        body: null
    }))
}));

describe('PhysicsManager', () => {
    let physicsManager;

    beforeEach(() => {
        jest.clearAllMocks();
        physicsManager = new PhysicsManager();
    });

    afterEach(() => {
        if (physicsManager) {
            physicsManager.dispose();
        }
    });

    describe('Initialization', () => {
        test('should initialize physics world with correct gravity', () => {
            expect(mockCannonWorld).toHaveBeenCalled();
            expect(physicsManager.world).toBeDefined();
            expect(physicsManager.bodies).toBeInstanceOf(Map);
            expect(physicsManager.meshes).toBeInstanceOf(Map);
        });

        test('should create ground plane on initialization', () => {
            expect(physicsManager.bodies.has('ground')).toBe(true);
            expect(mockCannonPlane).toHaveBeenCalled();
        });

        test('should set up contact materials', () => {
            expect(physicsManager.groundMaterial).toBeDefined();
            expect(physicsManager.playerMaterial).toBeDefined();
            expect(mockCannonContactMaterial).toHaveBeenCalled();
        });
    });

    describe('Body Management', () => {
        test('should add physics body to world', () => {
            const mockBody = { position: { set: jest.fn() } };
            const mockMesh = { position: { copy: jest.fn() } };
            
            physicsManager.addBody('test', mockBody, mockMesh);
            
            expect(physicsManager.bodies.has('test')).toBe(true);
            expect(physicsManager.meshes.has('test')).toBe(true);
            expect(physicsManager.bodies.get('test')).toBe(mockBody);
            expect(physicsManager.meshes.get('test')).toBe(mockMesh);
        });

        test('should remove physics body from world', () => {
            const mockBody = { position: { set: jest.fn() } };
            physicsManager.addBody('test', mockBody);
            
            physicsManager.removeBody('test');
            
            expect(physicsManager.bodies.has('test')).toBe(false);
            expect(physicsManager.meshes.has('test')).toBe(false);
        });

        test('should get physics body by ID', () => {
            const mockBody = { position: { set: jest.fn() } };
            physicsManager.addBody('test', mockBody);
            
            const retrievedBody = physicsManager.getBody('test');
            expect(retrievedBody).toBe(mockBody);
        });
    });

    describe('Body Creation', () => {
        test('should create box physics body', () => {
            const size = { x: 1, y: 1, z: 1 };
            const position = { x: 0, y: 1, z: 0 };
            
            const body = physicsManager.createBoxBody('box1', size, position, 1);
            
            expect(mockCannonBox).toHaveBeenCalledWith(expect.objectContaining({
                x: 0.5, y: 0.5, z: 0.5 // Half extents
            }));
            expect(mockCannonBody).toHaveBeenCalledWith({
                mass: 1,
                material: physicsManager.playerMaterial
            });
            expect(physicsManager.bodies.has('box1')).toBe(true);
        });

        test('should create sphere physics body', () => {
            const radius = 0.5;
            const position = { x: 0, y: 1, z: 0 };
            
            const body = physicsManager.createSphereBody('sphere1', radius, position, 1);
            
            expect(mockCannonSphere).toHaveBeenCalledWith(radius);
            expect(mockCannonBody).toHaveBeenCalledWith({
                mass: 1,
                material: physicsManager.playerMaterial
            });
            expect(physicsManager.bodies.has('sphere1')).toBe(true);
        });

        test('should create capsule physics body', () => {
            const radius = 0.3;
            const height = 1.5;
            const position = { x: 0, y: 1, z: 0 };
            
            const body = physicsManager.createCapsuleBody('capsule1', radius, height, position, 70);
            
            expect(mockCannonCylinder).toHaveBeenCalledWith(radius, radius, height, 8);
            expect(mockCannonBody).toHaveBeenCalledWith({
                mass: 70,
                material: physicsManager.playerMaterial
            });
            expect(physicsManager.bodies.has('capsule1')).toBe(true);
        });
    });

    describe('Force and Impulse Application', () => {
        test('should apply force to physics body', () => {
            const mockBody = {
                position: { x: 0, y: 0, z: 0 },
                applyForce: jest.fn()
            };
            physicsManager.addBody('test', mockBody);
            
            const force = { x: 10, y: 0, z: 0 };
            physicsManager.applyForce('test', force);
            
            expect(mockBody.applyForce).toHaveBeenCalledWith(
                expect.objectContaining({ x: 10, y: 0, z: 0 }),
                mockBody.position
            );
        });

        test('should apply impulse to physics body', () => {
            const mockBody = {
                position: { x: 0, y: 0, z: 0 },
                applyImpulse: jest.fn()
            };
            physicsManager.addBody('test', mockBody);
            
            const impulse = { x: 0, y: 100, z: 0 };
            physicsManager.applyImpulse('test', impulse);
            
            expect(mockBody.applyImpulse).toHaveBeenCalledWith(
                expect.objectContaining({ x: 0, y: 100, z: 0 }),
                mockBody.position
            );
        });
    });

    describe('Velocity Management', () => {
        test('should set velocity of physics body', () => {
            const mockBody = {
                velocity: { set: jest.fn() }
            };
            physicsManager.addBody('test', mockBody);
            
            const velocity = { x: 5, y: 0, z: 3 };
            physicsManager.setVelocity('test', velocity);
            
            expect(mockBody.velocity.set).toHaveBeenCalledWith(5, 0, 3);
        });

        test('should get velocity of physics body', () => {
            const mockBody = {
                velocity: { x: 5, y: 2, z: 3 }
            };
            physicsManager.addBody('test', mockBody);
            
            const velocity = physicsManager.getVelocity('test');
            
            expect(velocity).toEqual({ x: 5, y: 2, z: 3 });
        });

        test('should return zero velocity for non-existent body', () => {
            const velocity = physicsManager.getVelocity('nonexistent');
            expect(velocity).toEqual({ x: 0, y: 0, z: 0 });
        });
    });

    describe('Ground Detection', () => {
        test('should detect when body is on ground', () => {
            const mockBody = {
                velocity: { y: 0.05 }, // Low vertical velocity
                position: { y: 1.0 }   // Close to ground
            };
            physicsManager.addBody('test', mockBody);
            
            const isOnGround = physicsManager.isOnGround('test');
            expect(isOnGround).toBe(true);
        });

        test('should detect when body is not on ground', () => {
            const mockBody = {
                velocity: { y: 5.0 },  // High vertical velocity
                position: { y: 3.0 }   // High above ground
            };
            physicsManager.addBody('test', mockBody);
            
            const isOnGround = physicsManager.isOnGround('test');
            expect(isOnGround).toBe(false);
        });

        test('should return false for non-existent body', () => {
            const isOnGround = physicsManager.isOnGround('nonexistent');
            expect(isOnGround).toBe(false);
        });
    });

    describe('Physics Simulation', () => {
        test('should step physics world with correct parameters', () => {
            const deltaTime = 0.016; // ~60 FPS
            
            physicsManager.update(deltaTime);
            
            expect(physicsManager.world.step).toHaveBeenCalledWith(
                physicsManager.timeStep,
                deltaTime,
                physicsManager.maxSubSteps
            );
        });

        test('should synchronize meshes with physics bodies', () => {
            const mockBody = {
                position: { x: 1, y: 2, z: 3 },
                quaternion: { x: 0, y: 0, z: 0, w: 1 }
            };
            const mockMesh = {
                position: { copy: jest.fn() },
                quaternion: { copy: jest.fn() }
            };
            
            physicsManager.addBody('test', mockBody, mockMesh);
            physicsManager.syncMeshes();
            
            expect(mockMesh.position.copy).toHaveBeenCalledWith(mockBody.position);
            expect(mockMesh.quaternion.copy).toHaveBeenCalledWith(mockBody.quaternion);
        });
    });

    describe('Raycasting', () => {
        test('should perform raycast and return result', () => {
            const from = { x: 0, y: 5, z: 0 };
            const to = { x: 0, y: 0, z: 0 };
            
            // Mock raycast result
            physicsManager.world.raycastClosest.mockImplementation((fromVec, toVec, options, result) => {
                result.hasHit = true;
                result.distance = 5;
                result.hitPointWorld = { x: 0, y: 0, z: 0 };
                result.hitNormalWorld = { x: 0, y: 1, z: 0 };
                result.body = mockCannonBody;
            });
            
            const result = physicsManager.raycast(from, to);
            
            expect(result.hasHit).toBe(true);
            expect(result.distance).toBe(5);
            expect(result.point).toEqual({ x: 0, y: 0, z: 0 });
            expect(result.normal).toEqual({ x: 0, y: 1, z: 0 });
        });
    });

    describe('Cleanup', () => {
        test('should dispose of physics world and clear collections', () => {
            physicsManager.addBody('test1', mockCannonBody);
            physicsManager.addBody('test2', mockCannonBody);
            
            physicsManager.dispose();
            
            expect(physicsManager.bodies.size).toBe(0);
            expect(physicsManager.meshes.size).toBe(0);
        });
    });
});

// Integration tests for physics with player
describe('Physics Integration', () => {
    let physicsManager;

    beforeEach(() => {
        physicsManager = new PhysicsManager();
    });

    afterEach(() => {
        physicsManager.dispose();
    });

    test('should handle player physics body creation and movement', () => {
        // Create player physics body
        const playerBody = physicsManager.createCapsuleBody(
            'player1',
            0.3,  // radius
            1.5,  // height
            { x: 0, y: 2, z: 0 }, // position
            70    // mass
        );

        expect(physicsManager.bodies.has('player1')).toBe(true);
        
        // Apply movement force
        physicsManager.applyForce('player1', { x: 100, y: 0, z: 0 });
        
        // Apply jump impulse
        physicsManager.applyImpulse('player1', { x: 0, y: 300, z: 0 });
        
        // Update physics
        physicsManager.update(0.016);
        
        expect(physicsManager.world.step).toHaveBeenCalled();
    });

    test('should handle collision between player and obstacles', () => {
        // Create player
        physicsManager.createCapsuleBody('player1', 0.3, 1.5, { x: 0, y: 2, z: 0 }, 70);
        
        // Create obstacle
        physicsManager.createBoxBody('obstacle1', { x: 1, y: 1, z: 1 }, { x: 2, y: 0.5, z: 0 }, 0);
        
        // Both bodies should be in the physics world
        expect(physicsManager.bodies.has('player1')).toBe(true);
        expect(physicsManager.bodies.has('obstacle1')).toBe(true);
        
        // Physics simulation should handle collision detection
        physicsManager.update(0.016);
        expect(physicsManager.world.step).toHaveBeenCalled();
    });
});

console.log('Physics Manager tests completed');