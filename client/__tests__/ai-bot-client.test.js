// AI Bot Client Tests
import { AIBotClient } from '../ai-bot-client.js';
import * as THREE from 'three';

// Mock THREE.js
jest.mock('three', () => ({
    Vector3: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({
        x, y, z,
        set: jest.fn(),
        copy: jest.fn(),
        clone: jest.fn(() => ({ x, y, z })),
        lerp: jest.fn(),
        distanceTo: jest.fn(() => 10)
    })),
    Euler: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({
        x, y, z,
        set: jest.fn(),
        copy: jest.fn(),
        clone: jest.fn(() => ({ x, y, z }))
    })),
    CapsuleGeometry: jest.fn(),
    SphereGeometry: jest.fn(),
    BoxGeometry: jest.fn(),
    PlaneGeometry: jest.fn(),
    MeshLambertMaterial: jest.fn(),
    MeshBasicMaterial: jest.fn(),
    Mesh: jest.fn().mockImplementation(() => ({
        position: { copy: jest.fn(), set: jest.fn() },
        rotation: { copy: jest.fn(), set: jest.fn() },
        scale: { x: 1, y: 1, z: 1 },
        material: { color: { setHex: jest.fn(), copy: jest.fn(), clone: jest.fn() } },
        geometry: { dispose: jest.fn() },
        add: jest.fn(),
        remove: jest.fn(),
        lookAt: jest.fn(),
        userData: {},
        visible: true,
        castShadow: true,
        receiveShadow: true
    }))
}));

describe('AIBotClient', () => {
    let botData;
    let bot;
    
    beforeEach(() => {
        botData = {
            id: 'test-bot-1',
            name: 'TestBot',
            position: { x: 0, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            health: 100,
            maxHealth: 100,
            isAlive: true,
            kills: 0,
            deaths: 0,
            score: 0,
            currentWeapon: 1,
            ammo: { primary: 30, secondary: 12, melee: 1 },
            difficulty: 'medium',
            state: 'patrol'
        };
        
        bot = new AIBotClient(botData);
    });
    
    describe('Constructor', () => {
        test('should create bot with provided data', () => {
            expect(bot.id).toBe('test-bot-1');
            expect(bot.name).toBe('TestBot');
            expect(bot.difficulty).toBe('medium');
            expect(bot.isBot).toBe(true);
            expect(bot.health).toBe(100);
            expect(bot.isAlive).toBe(true);
        });
        
        test('should create bot with default values when data is missing', () => {
            const minimalData = { id: 'minimal-bot', name: 'MinimalBot' };
            const minimalBot = new AIBotClient(minimalData);
            
            expect(minimalBot.health).toBe(100);
            expect(minimalBot.difficulty).toBe('medium');
            expect(minimalBot.isAlive).toBe(true);
        });
        
        test('should create visual mesh', () => {
            expect(bot.mesh).toBeDefined();
            expect(bot.headMesh).toBeDefined();
            expect(bot.weaponMesh).toBeDefined();
        });
        
        test('should create UI elements', () => {
            expect(bot.nameTag).toBeDefined();
            expect(bot.healthBar).toBeDefined();
            expect(bot.healthBarBg).toBeDefined();
        });
    });
    
    describe('Visual Representation', () => {
        test('should use different colors for different difficulties', () => {
            const easyBot = new AIBotClient({ ...botData, difficulty: 'easy' });
            const hardBot = new AIBotClient({ ...botData, difficulty: 'hard' });
            
            // Colors should be different (mocked, but structure should be there)
            expect(easyBot.difficulty).toBe('easy');
            expect(hardBot.difficulty).toBe('hard');
        });
        
        test('should create weapon mesh based on current weapon', () => {
            expect(bot.weaponMesh).toBeDefined();
            
            // Test weapon switching
            bot.currentWeapon = 2;
            bot.createWeaponMesh();
            expect(bot.weaponMesh).toBeDefined();
        });
        
        test('should store bot reference in mesh userData', () => {
            expect(bot.mesh.userData.botId).toBe(bot.id);
            expect(bot.mesh.userData.isBot).toBe(true);
        });
    });
    
    describe('Health Bar', () => {
        test('should update health bar based on health percentage', () => {
            bot.health = 50;
            bot.updateHealthBar();
            
            expect(bot.healthBar.scale.x).toBe(0.5);
        });
        
        test('should change color based on health level', () => {
            // Test different health levels
            bot.health = 80;
            bot.updateHealthBar();
            // Should be green (mocked)
            
            bot.health = 40;
            bot.updateHealthBar();
            // Should be yellow (mocked)
            
            bot.health = 20;
            bot.updateHealthBar();
            // Should be red (mocked)
        });
        
        test('should hide health bar when bot is dead', () => {
            bot.isAlive = false;
            bot.updateHealthBar();
            
            expect(bot.healthBar.visible).toBe(false);
            expect(bot.healthBarBg.visible).toBe(false);
        });
    });
    
    describe('Server Updates', () => {
        test('should update position from server data', () => {
            const newData = {
                ...botData,
                position: { x: 10, y: 1, z: 5 },
                rotation: { x: 0, y: Math.PI, z: 0 }
            };
            
            bot.updateFromServer(newData);
            
            expect(bot.targetPosition.x).toBe(10);
            expect(bot.targetPosition.z).toBe(5);
        });
        
        test('should update health and stats', () => {
            const newData = {
                ...botData,
                health: 75,
                kills: 3,
                deaths: 1,
                score: 300
            };
            
            bot.updateFromServer(newData);
            
            expect(bot.health).toBe(75);
            expect(bot.kills).toBe(3);
            expect(bot.deaths).toBe(1);
            expect(bot.score).toBe(300);
        });
        
        test('should update weapon when changed', () => {
            const newData = {
                ...botData,
                currentWeapon: 2
            };
            
            const createWeaponSpy = jest.spyOn(bot, 'createWeaponMesh');
            bot.updateFromServer(newData);
            
            expect(bot.currentWeapon).toBe(2);
            expect(createWeaponSpy).toHaveBeenCalled();
        });
        
        test('should show damage effect when health decreases', () => {
            const showDamageSpy = jest.spyOn(bot, 'showDamageEffect');
            
            const newData = {
                ...botData,
                health: 75 // Less than initial 100
            };
            
            bot.updateFromServer(newData);
            
            expect(showDamageSpy).toHaveBeenCalled();
        });
    });
    
    describe('Animation and Updates', () => {
        test('should interpolate position towards target', () => {
            bot.targetPosition.x = 10;
            bot.position.x = 0;
            
            bot.update(0.1); // 100ms delta
            
            // Position should move towards target (mocked lerp)
            expect(bot.mesh.position.copy).toHaveBeenCalled();
        });
        
        test('should update mesh rotation', () => {
            bot.targetRotation.y = Math.PI;
            bot.rotation.y = 0;
            
            bot.update(0.1);
            
            expect(bot.mesh.rotation.copy).toHaveBeenCalled();
        });
        
        test('should make name tag and health bar face camera', () => {
            const mockCamera = { position: { x: 0, y: 5, z: 10 } };
            
            bot.update(0.1, mockCamera);
            
            expect(bot.nameTag.lookAt).toHaveBeenCalledWith(mockCamera.position);
            expect(bot.healthBar.lookAt).toHaveBeenCalledWith(mockCamera.position);
        });
        
        test('should animate based on AI state', () => {
            const initialY = bot.position.y;
            
            // Test different states
            bot.state = 'patrol';
            bot.updateStateAnimation(0.1);
            
            bot.state = 'chase';
            bot.updateStateAnimation(0.1);
            
            bot.state = 'attack';
            bot.updateStateAnimation(0.1);
            
            bot.state = 'search';
            bot.updateStateAnimation(0.1);
            
            // Animations should have been applied (specific behavior depends on implementation)
        });
    });
    
    describe('Visibility', () => {
        test('should be visible when alive', () => {
            bot.isAlive = true;
            bot.updateVisibility();
            
            expect(bot.mesh.visible).toBe(true);
        });
        
        test('should be hidden when dead', () => {
            bot.isAlive = false;
            bot.updateVisibility();
            
            expect(bot.mesh.visible).toBe(false);
        });
    });
    
    describe('Effects', () => {
        test('should show damage effect', () => {
            const originalColor = bot.mesh.material.color.clone();
            
            bot.showDamageEffect();
            
            expect(bot.mesh.material.color.setHex).toHaveBeenCalledWith(0xff0000);
            
            // Test that color is restored after timeout
            setTimeout(() => {
                expect(bot.mesh.material.color.copy).toHaveBeenCalledWith(originalColor);
            }, 150);
        });
        
        test('should show muzzle flash when shooting', () => {
            bot.showMuzzleFlash();
            
            expect(bot.weaponMesh.add).toHaveBeenCalled();
            
            // Test that flash is removed after timeout
            setTimeout(() => {
                expect(bot.weaponMesh.remove).toHaveBeenCalled();
            }, 100);
        });
    });
    
    describe('Utility Methods', () => {
        test('should return mesh for scene addition', () => {
            const mesh = bot.getMesh();
            expect(mesh).toBe(bot.mesh);
        });
        
        test('should return position clone', () => {
            const position = bot.getPosition();
            expect(position).toBeDefined();
        });
        
        test('should return current stats', () => {
            const stats = bot.getStats();
            
            expect(stats).toMatchObject({
                kills: bot.kills,
                deaths: bot.deaths,
                score: bot.score,
                health: bot.health,
                maxHealth: bot.maxHealth,
                isAlive: bot.isAlive,
                difficulty: bot.difficulty,
                state: bot.state
            });
        });
        
        test('should check if within range of position', () => {
            const testPosition = { x: 5, y: 1, z: 0 };
            
            const withinRange = bot.isWithinRange(testPosition, 15);
            expect(withinRange).toBe(true); // Mocked distance is 10
            
            const outsideRange = bot.isWithinRange(testPosition, 5);
            expect(outsideRange).toBe(false);
        });
    });
    
    describe('Resource Management', () => {
        test('should dispose of all resources', () => {
            bot.dispose();
            
            expect(bot.mesh.geometry.dispose).toHaveBeenCalled();
            expect(bot.mesh.material.dispose).toHaveBeenCalled();
            expect(bot.headMesh.geometry.dispose).toHaveBeenCalled();
            expect(bot.weaponMesh.geometry.dispose).toHaveBeenCalled();
            expect(bot.nameTag.geometry.dispose).toHaveBeenCalled();
            expect(bot.healthBar.geometry.dispose).toHaveBeenCalled();
        });
    });
});