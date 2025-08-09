// Weapon System Tests
import * as THREE from 'three';
import { Weapon, WeaponSystem, Projectile } from '../weapon-system.js';

// Mock DOM methods
const mockAddEventListener = jest.fn();
const mockRemoveEventListener = jest.fn();

global.document = {
    addEventListener: mockAddEventListener,
    removeEventListener: mockRemoveEventListener
};

global.setTimeout = jest.fn((callback, delay) => {
    // For testing, don't execute callback immediately for reload tests
    return 1; // Return a fake timer ID
});
global.Date = {
    now: jest.fn(() => 1000)
};

describe('Weapon Class', () => {
    let weapon;
    
    beforeEach(() => {
        weapon = new Weapon(1, 'Test Rifle', {
            damage: 30,
            fireRate: 600,
            range: 100,
            accuracy: 0.9,
            ammoCapacity: 20,
            reloadTime: 2000
        });
    });
    
    test('should initialize with correct properties', () => {
        expect(weapon.id).toBe(1);
        expect(weapon.name).toBe('Test Rifle');
        expect(weapon.damage).toBe(30);
        expect(weapon.fireRate).toBe(600);
        expect(weapon.range).toBe(100);
        expect(weapon.accuracy).toBe(0.9);
        expect(weapon.ammoCapacity).toBe(20);
        expect(weapon.currentAmmo).toBe(20);
        expect(weapon.reloadTime).toBe(2000);
        expect(weapon.isReloading).toBe(false);
    });
    
    test('should calculate correct fire interval from fire rate', () => {
        // 600 RPM = 10 rounds per second = 100ms interval
        expect(weapon.fireInterval).toBe(100);
    });
    
    test('should allow shooting when conditions are met', () => {
        const currentTime = 1000;
        expect(weapon.canShoot(currentTime)).toBe(true);
    });
    
    test('should not allow shooting when out of ammo', () => {
        weapon.currentAmmo = 0;
        const currentTime = 1000;
        expect(weapon.canShoot(currentTime)).toBe(false);
    });
    
    test('should not allow shooting when reloading', () => {
        weapon.isReloading = true;
        const currentTime = 1000;
        expect(weapon.canShoot(currentTime)).toBe(false);
    });
    
    test('should not allow shooting too quickly (fire rate limit)', () => {
        const currentTime = 1000;
        weapon.lastShotTime = 950; // 50ms ago, but needs 100ms interval
        expect(weapon.canShoot(currentTime)).toBe(false);
    });
    
    test('should successfully shoot and decrease ammo', () => {
        const currentTime = 1000;
        const initialAmmo = weapon.currentAmmo;
        
        const result = weapon.shoot(currentTime);
        
        expect(result).toBe(true);
        expect(weapon.currentAmmo).toBe(initialAmmo - 1);
        expect(weapon.lastShotTime).toBe(currentTime);
    });
    
    test('should fail to shoot when conditions not met', () => {
        weapon.currentAmmo = 0;
        const currentTime = 1000;
        
        const result = weapon.shoot(currentTime);
        
        expect(result).toBe(false);
    });
    
    test('should start reload successfully', () => {
        weapon.currentAmmo = 10; // Partially empty
        
        const result = weapon.startReload();
        
        expect(result).toBe(true);
        expect(weapon.isReloading).toBe(true);
    });
    
    test('should not reload when already full', () => {
        weapon.currentAmmo = weapon.ammoCapacity;
        
        const result = weapon.startReload();
        
        expect(result).toBe(false);
        expect(weapon.isReloading).toBe(false);
    });
    
    test('should not reload when already reloading', () => {
        weapon.isReloading = true;
        
        const result = weapon.startReload();
        
        expect(result).toBe(false);
    });
    
    test('should return correct status', () => {
        const status = weapon.getStatus();
        
        expect(status).toEqual({
            id: 1,
            name: 'Test Rifle',
            currentAmmo: 20,
            maxAmmo: 20,
            isReloading: false,
            canShoot: true
        });
    });
});

describe('Projectile Class', () => {
    let projectile;
    let mockWeapon;
    
    beforeEach(() => {
        mockWeapon = {
            range: 100,
            damage: 25
        };
        
        const origin = new THREE.Vector3(0, 0, 0);
        const direction = new THREE.Vector3(0, 0, -1);
        
        projectile = new Projectile(origin, direction, mockWeapon, 'testShooter');
    });
    
    test('should initialize with correct properties', () => {
        expect(projectile.origin).toEqual(new THREE.Vector3(0, 0, 0));
        expect(projectile.direction).toEqual(new THREE.Vector3(0, 0, -1));
        expect(projectile.weapon).toBe(mockWeapon);
        expect(projectile.shooter).toBe('testShooter');
        expect(projectile.speed).toBe(500);
        expect(projectile.maxDistance).toBe(100);
        expect(projectile.traveledDistance).toBe(0);
        expect(projectile.isActive).toBe(true);
    });
    
    test('should create visual mesh', () => {
        expect(projectile.mesh).toBeDefined();
        expect(projectile.mesh.geometry).toBeDefined();
        expect(projectile.mesh.material).toBeDefined();
    });
    
    test('should update position correctly', () => {
        const deltaTime = 0.1; // 100ms
        const expectedDistance = projectile.speed * deltaTime; // 50 units
        
        projectile.update(deltaTime);
        
        expect(projectile.origin.z).toBe(-expectedDistance);
        expect(projectile.traveledDistance).toBe(expectedDistance);
        expect(projectile.mesh.position.z).toBe(-expectedDistance);
    });
    
    test('should deactivate when max distance reached', () => {
        const deltaTime = 1.0; // 1 second
        // This will move 500 units, exceeding the 100 unit range
        
        projectile.update(deltaTime);
        
        expect(projectile.isActive).toBe(false);
    });
    
    test('should return current position', () => {
        const position = projectile.getPosition();
        expect(position).toEqual(new THREE.Vector3(0, 0, 0));
    });
    
    test('should dispose of resources', () => {
        const disposeSpy = jest.spyOn(projectile.mesh.geometry, 'dispose');
        const materialDisposeSpy = jest.spyOn(projectile.mesh.material, 'dispose');
        
        projectile.dispose();
        
        expect(disposeSpy).toHaveBeenCalled();
        expect(materialDisposeSpy).toHaveBeenCalled();
    });
});

describe('WeaponSystem Class', () => {
    let weaponSystem;
    let mockScene;
    let mockPhysicsManager;
    
    beforeEach(() => {
        // Clear mock call history
        mockAddEventListener.mockClear();
        mockRemoveEventListener.mockClear();
        
        mockScene = {
            add: jest.fn(),
            remove: jest.fn(),
            children: [],
            getObjectByName: jest.fn()
        };
        
        mockPhysicsManager = {};
        
        weaponSystem = new WeaponSystem(mockScene, mockPhysicsManager);
    });
    
    afterEach(() => {
        weaponSystem.dispose();
    });
    
    test('should initialize with default weapons', () => {
        expect(weaponSystem.weapons.size).toBe(3);
        expect(weaponSystem.weapons.has(1)).toBe(true); // Assault Rifle
        expect(weaponSystem.weapons.has(2)).toBe(true); // Shotgun
        expect(weaponSystem.weapons.has(3)).toBe(true); // Sniper Rifle
        expect(weaponSystem.currentWeaponId).toBe(1);
    });
    
    test('should setup input handlers', () => {
        expect(mockAddEventListener).toHaveBeenCalledWith('mousedown', expect.any(Function));
        expect(mockAddEventListener).toHaveBeenCalledWith('mouseup', expect.any(Function));
        expect(mockAddEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    });
    
    test('should switch weapons correctly', () => {
        const result = weaponSystem.switchWeapon(2);
        
        expect(result).toBe(true);
        expect(weaponSystem.currentWeaponId).toBe(2);
    });
    
    test('should not switch to invalid weapon', () => {
        const result = weaponSystem.switchWeapon(99);
        
        expect(result).toBe(false);
        expect(weaponSystem.currentWeaponId).toBe(1); // Should remain unchanged
    });
    
    test('should not switch to same weapon', () => {
        const result = weaponSystem.switchWeapon(1);
        
        expect(result).toBe(false);
    });
    
    test('should get current weapon', () => {
        const weapon = weaponSystem.getCurrentWeapon();
        
        expect(weapon).toBeDefined();
        expect(weapon.id).toBe(1);
        expect(weapon.name).toBe('Assault Rifle');
    });
    
    test('should reload current weapon', () => {
        const weapon = weaponSystem.getCurrentWeapon();
        weapon.currentAmmo = 10; // Partially empty
        
        const result = weaponSystem.reload();
        
        expect(result).toBe(true);
        expect(weapon.isReloading).toBe(true);
    });
    
    test('should calculate ballistics with default camera', () => {
        const weapon = weaponSystem.getCurrentWeapon();
        const ballistics = weaponSystem.calculateBallistics(null, null, weapon);
        
        expect(ballistics.origin).toBeDefined();
        expect(ballistics.direction).toBeDefined();
        expect(ballistics.direction.length()).toBeCloseTo(1); // Should be normalized
    });
    
    test('should calculate ballistics with provided origin and direction', () => {
        const weapon = weaponSystem.getCurrentWeapon();
        weapon.accuracy = 1.0; // Perfect accuracy for predictable test
        const origin = new THREE.Vector3(1, 2, 3);
        const direction = new THREE.Vector3(0, 0, -1);
        
        const ballistics = weaponSystem.calculateBallistics(origin, direction, weapon);
        
        expect(ballistics.origin).toEqual(origin);
        expect(ballistics.direction).toEqual(direction);
    });
    
    test('should apply weapon accuracy to ballistics', () => {
        const weapon = weaponSystem.getCurrentWeapon();
        weapon.accuracy = 0.5; // Low accuracy for testing
        
        const origin = new THREE.Vector3(0, 0, 0);
        const direction = new THREE.Vector3(0, 0, -1);
        
        const ballistics = weaponSystem.calculateBallistics(origin, direction, weapon);
        
        // Direction should still be normalized but may be different due to spread
        expect(ballistics.direction.length()).toBeCloseTo(1);
    });
    
    test('should perform hit detection', () => {
        // Create mock target
        const mockTarget = {
            isMesh: true,
            userData: { health: 100 },
            visible: true,
            name: 'testTarget'
        };
        
        mockScene.children = [mockTarget];
        
        // Mock raycaster intersection
        const mockIntersection = {
            point: new THREE.Vector3(0, 0, -5),
            object: mockTarget,
            distance: 5
        };
        
        // Mock THREE.Raycaster
        const originalRaycaster = THREE.Raycaster;
        const mockIntersectObjects = jest.fn().mockReturnValue([mockIntersection]);
        THREE.Raycaster = jest.fn().mockImplementation(() => ({
            far: 100,
            intersectObjects: mockIntersectObjects
        }));
        
        const weapon = weaponSystem.getCurrentWeapon();
        const ballistics = {
            origin: new THREE.Vector3(0, 0, 0),
            direction: new THREE.Vector3(0, 0, -1)
        };
        
        const result = weaponSystem.performHitDetection(ballistics, weapon);
        
        expect(result.hit).toBe(true);
        expect(result.point).toEqual(mockIntersection.point);
        expect(result.object).toBe(mockTarget);
        expect(mockTarget.userData.health).toBe(75); // 100 - 25 damage
        
        // Restore original Raycaster
        THREE.Raycaster = originalRaycaster;
    });
    
    test('should handle no hit detection', () => {
        mockScene.children = [];
        
        // Mock THREE.Raycaster with no intersections
        const originalRaycaster = THREE.Raycaster;
        const mockIntersectObjects = jest.fn().mockReturnValue([]);
        THREE.Raycaster = jest.fn().mockImplementation(() => ({
            far: 100,
            intersectObjects: mockIntersectObjects
        }));
        
        const weapon = weaponSystem.getCurrentWeapon();
        const ballistics = {
            origin: new THREE.Vector3(0, 0, 0),
            direction: new THREE.Vector3(0, 0, -1)
        };
        
        const result = weaponSystem.performHitDetection(ballistics, weapon);
        
        expect(result.hit).toBe(false);
        
        // Restore original Raycaster
        THREE.Raycaster = originalRaycaster;
    });
    
    test('should update projectiles', () => {
        // Add a test projectile
        const mockWeapon = { range: 100 };
        const projectile = new Projectile(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, -1),
            mockWeapon,
            'test'
        );
        
        weaponSystem.projectiles.push(projectile);
        
        const deltaTime = 0.1;
        weaponSystem.update(deltaTime);
        
        // Projectile should have moved
        expect(projectile.traveledDistance).toBeGreaterThan(0);
    });
    
    test('should remove inactive projectiles', () => {
        // Add a test projectile and make it inactive
        const mockWeapon = { range: 100 };
        const projectile = new Projectile(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, -1),
            mockWeapon,
            'test'
        );
        projectile.isActive = false;
        
        weaponSystem.projectiles.push(projectile);
        
        const deltaTime = 0.1;
        weaponSystem.update(deltaTime);
        
        // Projectile should be removed
        expect(weaponSystem.projectiles.length).toBe(0);
    });
    
    test('should return correct status', () => {
        const status = weaponSystem.getStatus();
        
        expect(status.currentWeapon).toBeDefined();
        expect(status.availableWeapons).toHaveLength(3);
        expect(status.activeProjectiles).toBe(0);
    });
    
    test('should set camera reference', () => {
        const mockCamera = { name: '' };
        
        weaponSystem.setCamera(mockCamera);
        
        expect(weaponSystem.camera).toBe(mockCamera);
        expect(mockCamera.name).toBe('camera');
    });
    
    test('should dispose resources correctly', () => {
        // Add a test projectile
        const mockWeapon = { range: 100 };
        const projectile = new Projectile(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, -1),
            mockWeapon,
            'test'
        );
        
        weaponSystem.projectiles.push(projectile);
        
        weaponSystem.dispose();
        
        expect(mockRemoveEventListener).toHaveBeenCalledWith('mousedown', expect.any(Function));
        expect(mockRemoveEventListener).toHaveBeenCalledWith('mouseup', expect.any(Function));
        expect(mockRemoveEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
        expect(weaponSystem.projectiles.length).toBe(0);
    });
});

describe('WeaponSystem Integration', () => {
    let weaponSystem;
    let mockScene;
    
    beforeEach(() => {
        // Clear mock call history
        mockAddEventListener.mockClear();
        mockRemoveEventListener.mockClear();
        
        mockScene = {
            add: jest.fn(),
            remove: jest.fn(),
            children: [],
            getObjectByName: jest.fn()
        };
        
        weaponSystem = new WeaponSystem(mockScene);
    });
    
    afterEach(() => {
        weaponSystem.dispose();
    });
    
    test('should handle mouse down event for shooting', () => {
        const mockEvent = { button: 0 }; // Left mouse button
        
        weaponSystem.handleMouseDown(mockEvent);
        
        expect(weaponSystem.isMouseDown).toBe(true);
    });
    
    test('should handle mouse up event', () => {
        weaponSystem.isMouseDown = true;
        const mockEvent = { button: 0 }; // Left mouse button
        
        weaponSystem.handleMouseUp(mockEvent);
        
        expect(weaponSystem.isMouseDown).toBe(false);
    });
    
    test('should handle weapon switching key events', () => {
        const mockEvent1 = { code: 'Digit2' };
        const mockEvent2 = { code: 'Digit3' };
        
        weaponSystem.handleKeyDown(mockEvent1);
        expect(weaponSystem.currentWeaponId).toBe(2);
        
        weaponSystem.handleKeyDown(mockEvent2);
        expect(weaponSystem.currentWeaponId).toBe(3);
    });
    
    test('should handle reload key event', () => {
        const weapon = weaponSystem.getCurrentWeapon();
        weapon.currentAmmo = 10; // Partially empty
        
        const mockEvent = { code: 'KeyR' };
        
        weaponSystem.handleKeyDown(mockEvent);
        
        expect(weapon.isReloading).toBe(true);
    });
});