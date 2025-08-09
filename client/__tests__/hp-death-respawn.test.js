// Tests for HP, Death, and Respawn System
import { Player } from '../player.js';
import { UIManager } from '../ui-manager.js';
import { GameManager } from '../game-manager.js';

// Mock DOM environment
const mockDocument = {
    createElement: jest.fn(() => ({
        style: {},
        appendChild: jest.fn(),
        addEventListener: jest.fn(),
        remove: jest.fn(),
        setAttribute: jest.fn(),
        getAttribute: jest.fn(),
        textContent: '',
        innerHTML: '',
        children: [],
        parentNode: null
    })),
    getElementById: jest.fn(() => null),
    addEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
    body: {
        appendChild: jest.fn(),
        removeChild: jest.fn(),
        style: {}
    },
    head: {
        appendChild: jest.fn()
    }
};

const mockWindow = {
    location: { origin: 'http://localhost:3000' }
};

global.document = mockDocument;
global.window = mockWindow;
global.CustomEvent = jest.fn((type, options) => ({ type, detail: options?.detail }));

// Mock Three.js
const mockThree = {
    Vector3: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({
        x, y, z,
        clone: jest.fn().mockReturnThis(),
        copy: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        add: jest.fn().mockReturnThis(),
        sub: jest.fn().mockReturnThis(),
        multiplyScalar: jest.fn().mockReturnThis(),
        normalize: jest.fn().mockReturnThis(),
        length: jest.fn(() => 1)
    })),
    Euler: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({
        x, y, z,
        clone: jest.fn().mockReturnThis(),
        copy: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis()
    })),
    CapsuleGeometry: jest.fn(),
    MeshLambertMaterial: jest.fn(),
    Mesh: jest.fn().mockImplementation(() => ({
        position: { copy: jest.fn(), set: jest.fn() },
        rotation: { copy: jest.fn() },
        add: jest.fn(),
        visible: true,
        castShadow: true,
        receiveShadow: true,
        geometry: { dispose: jest.fn() },
        material: { dispose: jest.fn() }
    })),
    SphereGeometry: jest.fn(),
    MeshBasicMaterial: jest.fn()
};

jest.mock('three', () => mockThree);

// Mock Socket.io
jest.mock('socket.io-client', () => ({
    io: jest.fn(() => ({
        on: jest.fn(),
        emit: jest.fn(),
        disconnect: jest.fn()
    }))
}));

describe('HP, Death, and Respawn System', () => {
    let player;
    let uiManager;
    let mockScene;
    let mockCamera;
    
    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();
        
        // Create mock scene and camera
        mockScene = {
            add: jest.fn(),
            remove: jest.fn(),
            children: []
        };
        
        mockCamera = {
            position: new mockThree.Vector3(0, 2, 5),
            quaternion: { x: 0, y: 0, z: 0, w: 1 }
        };
        
        // Create player instance
        player = new Player('test-player', { x: 0, y: 2, z: 5 });
        
        // Create UI manager
        uiManager = new UIManager();
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
        if (uiManager) {
            uiManager.dispose();
        }
    });
    
    describe('Player HP Management', () => {
        test('should initialize with full health', () => {
            expect(player.health).toBe(100);
            expect(player.maxHealth).toBe(100);
            expect(player.isAlive).toBe(true);
        });
        
        test('should take damage correctly', () => {
            const initialHealth = player.health;
            const damage = 25;
            
            const died = player.takeDamage(damage);
            
            expect(player.health).toBe(initialHealth - damage);
            expect(died).toBe(false); // Should not die from 25 damage
            expect(player.isAlive).toBe(true);
        });
        
        test('should not take damage when dead', () => {
            // Kill player first
            player.takeDamage(100);
            expect(player.isAlive).toBe(false);
            
            const healthAfterDeath = player.health;
            const additionalDamage = player.takeDamage(50);
            
            expect(player.health).toBe(healthAfterDeath);
            expect(additionalDamage).toBe(false);
        });
        
        test('should not take negative damage', () => {
            const initialHealth = player.health;
            
            const result = player.takeDamage(-10);
            
            expect(player.health).toBe(initialHealth);
            expect(result).toBe(false);
        });
        
        test('should dispatch damage event', () => {
            const damage = 30;
            
            player.takeDamage(damage, 'attacker1', 2);
            
            expect(mockDocument.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'playerDamaged',
                    detail: expect.objectContaining({
                        playerId: 'test-player',
                        damage: damage,
                        health: 70,
                        previousHealth: 100,
                        attackerId: 'attacker1',
                        weaponId: 2
                    })
                })
            );
        });
    });
    
    describe('Player Death System', () => {
        test('should die when health reaches zero', () => {
            const died = player.takeDamage(100);
            
            expect(died).toBe(true);
            expect(player.health).toBe(0);
            expect(player.isAlive).toBe(false);
            expect(player.deaths).toBe(1);
        });
        
        test('should die when health goes below zero', () => {
            const died = player.takeDamage(150);
            
            expect(died).toBe(true);
            expect(player.health).toBe(0); // Should not go below 0
            expect(player.isAlive).toBe(false);
        });
        
        test('should hide mesh when dying', () => {
            player.takeDamage(100);
            
            expect(player.mesh.visible).toBe(false);
        });
        
        test('should dispatch death event', () => {
            player.takeDamage(100, 'killer1', 3);
            
            expect(mockDocument.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'playerDied',
                    detail: expect.objectContaining({
                        playerId: 'test-player',
                        killerId: 'killer1',
                        weaponId: 3,
                        stats: expect.objectContaining({
                            kills: 0,
                            deaths: 1,
                            score: 0
                        })
                    })
                })
            );
        });
        
        test('should not die twice', () => {
            // First death
            player.takeDamage(100);
            const deathTime1 = player.deathTime;
            const deaths1 = player.deaths;
            
            // Try to die again
            player.die('another-killer');
            
            expect(player.deathTime).toBe(deathTime1);
            expect(player.deaths).toBe(deaths1);
        });
    });
    
    describe('Player Respawn System', () => {
        beforeEach(() => {
            // Kill player for respawn tests
            player.takeDamage(100);
        });
        
        test('should not respawn immediately after death', () => {
            expect(player.canRespawn()).toBe(false);
        });
        
        test('should be able to respawn after delay', (done) => {
            // Mock Date.now to simulate time passing
            const originalNow = Date.now;
            let mockTime = originalNow();
            Date.now = jest.fn(() => mockTime);
            
            // Simulate time passing beyond respawn delay
            mockTime += player.respawnDelay + 100;
            
            expect(player.canRespawn()).toBe(true);
            
            // Restore Date.now
            Date.now = originalNow;
            done();
        });
        
        test('should respawn with full health', () => {
            // Force respawn by mocking time
            const originalNow = Date.now;
            let mockTime = originalNow();
            Date.now = jest.fn(() => mockTime);
            mockTime += player.respawnDelay + 100;
            
            const respawned = player.respawn({ x: 5, y: 2, z: 5 });
            
            expect(respawned).toBe(true);
            expect(player.health).toBe(player.maxHealth);
            expect(player.isAlive).toBe(true);
            expect(player.deathTime).toBe(0);
            
            Date.now = originalNow;
        });
        
        test('should move to spawn position on respawn', () => {
            const spawnPos = { x: 10, y: 3, z: -5 };
            
            // Force respawn
            const originalNow = Date.now;
            Date.now = jest.fn(() => originalNow() + player.respawnDelay + 100);
            
            player.respawn(spawnPos);
            
            expect(player.position.x).toBe(spawnPos.x);
            expect(player.position.y).toBe(spawnPos.y);
            expect(player.position.z).toBe(spawnPos.z);
            
            Date.now = originalNow;
        });
        
        test('should show mesh on respawn', () => {
            // Force respawn
            const originalNow = Date.now;
            Date.now = jest.fn(() => originalNow() + player.respawnDelay + 100);
            
            player.respawn();
            
            expect(player.mesh.visible).toBe(true);
            
            Date.now = originalNow;
        });
        
        test('should dispatch respawn event', () => {
            // Force respawn
            const originalNow = Date.now;
            Date.now = jest.fn(() => originalNow() + player.respawnDelay + 100);
            
            player.respawn({ x: 0, y: 2, z: 0 });
            
            expect(mockDocument.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'playerRespawned',
                    detail: expect.objectContaining({
                        playerId: 'test-player',
                        health: 100
                    })
                })
            );
            
            Date.now = originalNow;
        });
        
        test('should not respawn if already alive', () => {
            // Respawn first
            const originalNow = Date.now;
            Date.now = jest.fn(() => originalNow() + player.respawnDelay + 100);
            player.respawn();
            
            // Try to respawn again
            const result = player.respawn();
            
            expect(result).toBe(false);
            
            Date.now = originalNow;
        });
    });
    
    describe('Player Stats and Scoring', () => {
        test('should track kills correctly', () => {
            player.addKill('victim1');
            
            expect(player.kills).toBe(1);
            expect(player.score).toBe(100); // Base score for kill
        });
        
        test('should dispatch kill event', () => {
            player.addKill('victim1');
            
            expect(mockDocument.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'playerKill',
                    detail: expect.objectContaining({
                        killerId: 'test-player',
                        victimId: 'victim1',
                        kills: 1,
                        score: 100
                    })
                })
            );
        });
        
        test('should provide correct health status', () => {
            player.takeDamage(30);
            
            const status = player.getHealthStatus();
            
            expect(status).toEqual({
                health: 70,
                maxHealth: 100,
                healthPercent: 70,
                isAlive: true,
                lastDamageTime: expect.any(Number)
            });
        });
        
        test('should provide correct stats', () => {
            player.takeDamage(25);
            player.addKill('victim1');
            
            const stats = player.getStats();
            
            expect(stats).toEqual({
                kills: 1,
                deaths: 0,
                score: 100,
                health: 75,
                maxHealth: 100,
                isAlive: true
            });
        });
    });
    
    describe('Respawn Timer', () => {
        test('should calculate respawn time remaining correctly', () => {
            const originalNow = Date.now;
            let mockTime = originalNow();
            Date.now = jest.fn(() => mockTime);
            
            // Kill player
            player.takeDamage(100);
            const deathTime = mockTime;
            
            // Check time remaining at different intervals
            mockTime = deathTime + 1000; // 1 second after death
            expect(player.getRespawnTimeRemaining()).toBe(2); // 2 seconds remaining
            
            mockTime = deathTime + 2500; // 2.5 seconds after death
            expect(player.getRespawnTimeRemaining()).toBe(1); // 1 second remaining (rounded up)
            
            mockTime = deathTime + 3500; // 3.5 seconds after death
            expect(player.getRespawnTimeRemaining()).toBe(0); // Can respawn
            
            Date.now = originalNow;
        });
        
        test('should return 0 respawn time when alive', () => {
            expect(player.getRespawnTimeRemaining()).toBe(0);
        });
    });
    
    describe('Healing System', () => {
        test('should heal correctly', () => {
            player.takeDamage(50); // Health becomes 50
            
            const healed = player.heal(25);
            
            expect(healed).toBe(true);
            expect(player.health).toBe(75);
        });
        
        test('should not heal above max health', () => {
            player.takeDamage(10); // Health becomes 90
            
            player.heal(50); // Try to heal 50
            
            expect(player.health).toBe(100); // Should cap at max health
        });
        
        test('should not heal when dead', () => {
            player.takeDamage(100); // Kill player
            
            const healed = player.heal(50);
            
            expect(healed).toBe(false);
            expect(player.health).toBe(0);
        });
        
        test('should not heal with negative amount', () => {
            const initialHealth = player.health;
            
            const healed = player.heal(-10);
            
            expect(healed).toBe(false);
            expect(player.health).toBe(initialHealth);
        });
        
        test('should dispatch heal event', () => {
            player.takeDamage(30);
            
            player.heal(20);
            
            expect(mockDocument.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'playerHealed',
                    detail: expect.objectContaining({
                        playerId: 'test-player',
                        healAmount: 20,
                        health: 90,
                        previousHealth: 70
                    })
                })
            );
        });
    });
    
    describe('UI Integration', () => {
        test('should handle damage events in UI', () => {
            const damageData = {
                playerId: 'test-player',
                damage: 25,
                health: 75,
                previousHealth: 100
            };
            
            // Simulate damage event
            uiManager.handlePlayerDamaged(damageData);
            
            // Verify UI was updated (mocked functions should be called)
            expect(mockDocument.createElement).toHaveBeenCalled();
        });
        
        test('should handle death events in UI', () => {
            const deathData = {
                stats: {
                    score: 150,
                    kills: 1,
                    deaths: 1
                },
                killerId: 'killer1',
                weaponId: 2
            };
            
            // Simulate death event
            uiManager.handlePlayerDied(deathData);
            
            // Verify death screen was shown
            expect(uiManager.isDeathScreenVisible).toBe(true);
        });
        
        test('should handle respawn events in UI', () => {
            // First show death screen
            uiManager.showDeathScreen();
            expect(uiManager.isDeathScreenVisible).toBe(true);
            
            const respawnData = {
                playerId: 'test-player',
                health: 100
            };
            
            // Simulate respawn event
            uiManager.handlePlayerRespawned(respawnData);
            
            // Verify death screen was hidden
            expect(uiManager.isDeathScreenVisible).toBe(false);
        });
    });
});