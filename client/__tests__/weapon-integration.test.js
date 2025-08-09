// Weapon System Integration Tests
import * as THREE from 'three';
import { WeaponSystem } from '../weapon-system.js';

// Mock DOM methods
const mockAddEventListener = jest.fn();
const mockRemoveEventListener = jest.fn();

global.document = {
    addEventListener: mockAddEventListener,
    removeEventListener: mockRemoveEventListener
};

global.setTimeout = jest.fn((callback, delay) => {
    return 1; // Return a fake timer ID
});

global.Date = {
    now: jest.fn(() => 1000)
};

describe('Weapon System Integration', () => {
    let weaponSystem;
    let mockScene;
    
    beforeEach(() => {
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
    
    test('should initialize with three weapons', () => {
        expect(weaponSystem.weapons.size).toBe(3);
        
        const assaultRifle = weaponSystem.weapons.get(1);
        expect(assaultRifle.name).toBe('Assault Rifle');
        expect(assaultRifle.damage).toBe(25);
        expect(assaultRifle.fireRate).toBe(600);
        
        const shotgun = weaponSystem.weapons.get(2);
        expect(shotgun.name).toBe('Shotgun');
        expect(shotgun.damage).toBe(80);
        expect(shotgun.fireRate).toBe(120);
        
        const sniperRifle = weaponSystem.weapons.get(3);
        expect(sniperRifle.name).toBe('Sniper Rifle');
        expect(sniperRifle.damage).toBe(100);
        expect(sniperRifle.fireRate).toBe(60);
    });
    
    test('should start with assault rifle selected', () => {
        expect(weaponSystem.currentWeaponId).toBe(1);
        
        const currentWeapon = weaponSystem.getCurrentWeapon();
        expect(currentWeapon.name).toBe('Assault Rifle');
    });
    
    test('should switch weapons correctly', () => {
        // Switch to shotgun
        weaponSystem.switchWeapon(2);
        expect(weaponSystem.currentWeaponId).toBe(2);
        expect(weaponSystem.getCurrentWeapon().name).toBe('Shotgun');
        
        // Switch to sniper rifle
        weaponSystem.switchWeapon(3);
        expect(weaponSystem.currentWeaponId).toBe(3);
        expect(weaponSystem.getCurrentWeapon().name).toBe('Sniper Rifle');
        
        // Switch back to assault rifle
        weaponSystem.switchWeapon(1);
        expect(weaponSystem.currentWeaponId).toBe(1);
        expect(weaponSystem.getCurrentWeapon().name).toBe('Assault Rifle');
    });
    
    test('should handle shooting with different weapons', () => {
        // Test assault rifle shooting
        let weapon = weaponSystem.getCurrentWeapon();
        let initialAmmo = weapon.currentAmmo;
        
        // Mock successful shooting conditions
        global.Date.now = jest.fn(() => 2000); // Different time for fire rate
        
        const result = weaponSystem.shoot();
        expect(result).toBe(true);
        expect(weapon.currentAmmo).toBe(initialAmmo - 1);
        
        // Switch to shotgun and test
        weaponSystem.switchWeapon(2);
        weapon = weaponSystem.getCurrentWeapon();
        initialAmmo = weapon.currentAmmo;
        
        global.Date.now = jest.fn(() => 3000); // Different time for fire rate
        
        const result2 = weaponSystem.shoot();
        expect(result2).toBe(true);
        expect(weapon.currentAmmo).toBe(initialAmmo - 1);
    });
    
    test('should create projectiles when shooting', () => {
        const initialProjectileCount = weaponSystem.projectiles.length;
        
        global.Date.now = jest.fn(() => 2000);
        weaponSystem.shoot();
        
        expect(weaponSystem.projectiles.length).toBe(initialProjectileCount + 1);
        expect(mockScene.add).toHaveBeenCalled(); // Projectile mesh added to scene
    });
    
    test('should update projectiles over time', () => {
        // Create a projectile by shooting
        global.Date.now = jest.fn(() => 2000);
        weaponSystem.shoot();
        
        expect(weaponSystem.projectiles.length).toBe(1);
        
        const projectile = weaponSystem.projectiles[0];
        const initialDistance = projectile.traveledDistance;
        
        // Update the weapon system
        weaponSystem.update(0.1); // 100ms
        
        expect(projectile.traveledDistance).toBeGreaterThan(initialDistance);
    });
    
    test('should remove projectiles when they exceed range', () => {
        // Create a projectile by shooting
        global.Date.now = jest.fn(() => 2000);
        weaponSystem.shoot();
        
        expect(weaponSystem.projectiles.length).toBe(1);
        
        const projectile = weaponSystem.projectiles[0];
        
        // Simulate projectile traveling beyond its range
        projectile.traveledDistance = projectile.maxDistance + 1;
        projectile.isActive = false;
        
        // Update the weapon system
        weaponSystem.update(0.1);
        
        expect(weaponSystem.projectiles.length).toBe(0);
        expect(mockScene.remove).toHaveBeenCalled(); // Projectile mesh removed from scene
    });
    
    test('should provide correct status information', () => {
        const status = weaponSystem.getStatus();
        
        expect(status.currentWeapon).toBeDefined();
        expect(status.currentWeapon.name).toBe('Assault Rifle');
        expect(status.availableWeapons).toHaveLength(3);
        expect(status.activeProjectiles).toBe(0);
        
        // Shoot to create a projectile
        global.Date.now = jest.fn(() => 2000);
        weaponSystem.shoot();
        
        const updatedStatus = weaponSystem.getStatus();
        expect(updatedStatus.activeProjectiles).toBe(1);
    });
    
    test('should handle weapon requirements correctly', () => {
        // Test requirement 2.1: Mouse left click shooting
        const mouseEvent = { button: 0 }; // Left mouse button
        weaponSystem.handleMouseDown(mouseEvent);
        expect(weaponSystem.isMouseDown).toBe(true);
        
        // Test requirement 2.2: Ballistic calculation and hit detection
        const weapon = weaponSystem.getCurrentWeapon();
        const ballistics = weaponSystem.calculateBallistics(null, null, weapon);
        expect(ballistics.origin).toBeDefined();
        expect(ballistics.direction).toBeDefined();
        expect(ballistics.direction.length()).toBeCloseTo(1); // Normalized direction
        
        // Test weapon switching (requirements 2.3)
        const keyEvent1 = { code: 'Digit1' };
        const keyEvent2 = { code: 'Digit2' };
        const keyEvent3 = { code: 'Digit3' };
        
        weaponSystem.handleKeyDown(keyEvent2);
        expect(weaponSystem.currentWeaponId).toBe(2);
        
        weaponSystem.handleKeyDown(keyEvent3);
        expect(weaponSystem.currentWeaponId).toBe(3);
        
        weaponSystem.handleKeyDown(keyEvent1);
        expect(weaponSystem.currentWeaponId).toBe(1);
        
        // Test reload functionality (requirement 2.4)
        const reloadEvent = { code: 'KeyR' };
        const currentWeapon = weaponSystem.getCurrentWeapon();
        currentWeapon.currentAmmo = 10; // Partially empty
        
        weaponSystem.handleKeyDown(reloadEvent);
        expect(currentWeapon.isReloading).toBe(true);
        
        // Test ammo depletion (requirement 2.5)
        currentWeapon.currentAmmo = 0;
        currentWeapon.isReloading = false;
        
        global.Date.now = jest.fn(() => 5000);
        const shootResult = weaponSystem.shoot();
        expect(shootResult).toBe(false); // Should not shoot when out of ammo
    });
});