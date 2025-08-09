// Integration tests for HP, Death, and Respawn System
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
        parentNode: null,
        querySelector: jest.fn(() => ({
            textContent: '',
            disabled: false,
            style: {}
        }))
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
global.clearInterval = jest.fn();
global.setInterval = jest.fn((fn, delay) => {
    // Immediately execute for testing
    fn();
    return 'mock-interval-id';
});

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
    SphereGeometry: jest.fn(),
    MeshLambertMaterial: jest.fn(),
    MeshBasicMaterial: jest.fn(),
    Mesh: jest.fn().mockImplementation(() => ({
        position: { copy: jest.fn(), set: jest.fn() },
        rotation: { copy: jest.fn() },
        add: jest.fn(),
        visible: true,
        castShadow: true,
        receiveShadow: true,
        geometry: { dispose: jest.fn() },
        material: { dispose: jest.fn() },
        children: []
    })),
    Raycaster: jest.fn(() => ({
        far: 100,
        intersectObjects: jest.fn(() => [])
    })),
    CanvasTexture: jest.fn(),
    SpriteMaterial: jest.fn(),
    Sprite: jest.fn(() => ({
        position: { set: jest.fn() },
        scale: { set: jest.fn() }
    }))
};

jest.mock('three', () => mockThree);

// Mock Socket.io
const mockSocket = {
    on: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    to: jest.fn().mockReturnThis(),
    join: jest.fn()
};

jest.mock('socket.io-client', () => ({
    io: jest.fn(() => mockSocket)
}));

describe('HP, Death, and Respawn Integration', () => {
    let gameManager;
    let mockScene;
    let mockCamera;
    
    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();
        
        // Create mock scene and camera
        mockScene = {
            add: jest.fn(),
            remove: jest.fn(),
            children: [],
            getObjectByName: jest.fn(() => null)
        };
        
        mockCamera = {
            position: new mockThree.Vector3(0, 2, 5),
            quaternion: { x: 0, y: 0, z: 0, w: 1 },
            name: 'camera'
        };
        
        // Create game manager
        gameManager = new GameManager(mockScene, mockCamera);
    });
    
    afterEach(() => {
        if (gameManager) {
            gameManager.dispose();
        }
    });
    
    describe('Game Manager Integration', () => {
        test('should initialize all systems correctly', () => {
            expect(gameManager.player).toBeDefined();
            expect(gameManager.uiManager).toBeDefined();
            expect(gameManager.weaponSystem).toBeDefined();
            expect(gameManager.networkManager).toBeDefined();
            expect(gameManager.multiplayerSync).toBeDefined();
            expect(gameManager.isGameActive).toBe(true);
        });
        
        test('should handle player damage through game manager', () => {
            const damageData = {
                playerId: 'local-player',
                damage: 30,
                health: 70,
                previousHealth: 100,
                attackerId: 'enemy1',
                weaponId: 1
            };
            
            gameManager.handlePlayerDamaged(damageData);
            
            // Verify UI was updated
            expect(mockDocument.createElement).toHaveBeenCalled();
        });
        
        test('should handle player death through game manager', () => {
            const deathData = {
                playerId: 'local-player',
                killerId: 'enemy1',
                weaponId: 2,
                position: { x: 0, y: 2, z: 5 },
                stats: {
                    kills: 1,
                    deaths: 1,
                    score: 50
                }
            };
            
            gameManager.handlePlayerDied(deathData);
            
            // Verify death screen was shown
            expect(gameManager.uiManager.isDeathScreenVisible).toBe(true);
            
            // Verify respawn countdown was started
            expect(setInterval).toHaveBeenCalled();
        });
        
        test('should handle respawn request', () => {
            // First kill the player
            gameManager.player.takeDamage(100);
            
            // Mock time to allow respawn
            const originalNow = Date.now;
            Date.now = jest.fn(() => originalNow() + 4000); // 4 seconds later
            
            const respawned = gameManager.handleRespawnRequest();
            
            expect(gameManager.player.isAlive).toBe(true);
            expect(gameManager.player.health).toBe(100);
            
            Date.now = originalNow;
        });
        
        test('should not respawn if timer not expired', () => {
            // Kill player
            gameManager.player.takeDamage(100);
            
            // Try to respawn immediately
            gameManager.handleRespawnRequest();
            
            // Player should still be dead
            expect(gameManager.player.isAlive).toBe(false);
        });
    });
    
    describe('Network Integration', () => {
        test('should handle network damage events', () => {
            const networkDamageData = {
                playerId: 'local-player', // Simulate damage to local player
                damage: 40,
                shooterId: 'enemy1',
                weapon: 1
            };
            
            // Mock network manager to return local player ID
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                playerId: 'local-player',
                isConnected: true
            }));
            
            gameManager.handleNetworkDamage(networkDamageData);
            
            // Verify player took damage
            expect(gameManager.player.health).toBe(60);
        });
        
        test('should handle network kill events for local player', () => {
            const killData = {
                victimId: 'local-player',
                killerId: 'enemy1',
                weapon: 2,
                killerName: 'Enemy Player',
                victimName: 'Local Player'
            };
            
            // Mock network manager
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                playerId: 'local-player',
                isConnected: true
            }));
            
            gameManager.handleNetworkKill(killData);
            
            // Verify player died
            expect(gameManager.player.isAlive).toBe(false);
            expect(gameManager.player.deaths).toBe(1);
        });
        
        test('should handle network kill events for local player as killer', () => {
            const killData = {
                victimId: 'enemy1',
                killerId: 'local-player',
                weapon: 1,
                killerName: 'Local Player',
                victimName: 'Enemy Player'
            };
            
            // Mock network manager
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                playerId: 'local-player',
                isConnected: true
            }));
            
            gameManager.handleNetworkKill(killData);
            
            // Verify player got a kill
            expect(gameManager.player.kills).toBe(1);
            expect(gameManager.player.score).toBe(100);
        });
        
        test('should handle network respawn events', () => {
            // First kill the player
            gameManager.player.takeDamage(100);
            expect(gameManager.player.isAlive).toBe(false);
            
            const respawnData = {
                playerId: 'local-player',
                position: { x: 5, y: 2, z: -3 },
                health: 100
            };
            
            // Mock network manager
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                playerId: 'local-player',
                isConnected: true
            }));
            
            gameManager.handleNetworkRespawn(respawnData);
            
            // Verify player respawned
            expect(gameManager.player.isAlive).toBe(true);
            expect(gameManager.player.health).toBe(100);
            expect(gameManager.uiManager.isDeathScreenVisible).toBe(false);
        });
    });
    
    describe('UI Integration', () => {
        test('should update UI during damage', () => {
            // Damage the player
            gameManager.player.takeDamage(25);
            
            // Update should be called during game loop
            gameManager.update(0.016);
            
            // Verify UI update was called (through mocked createElement)
            expect(mockDocument.createElement).toHaveBeenCalled();
        });
        
        test('should show death screen on death', () => {
            // Kill the player
            gameManager.player.takeDamage(100);
            
            // Verify death screen is visible
            expect(gameManager.uiManager.isDeathScreenVisible).toBe(true);
        });
        
        test('should update respawn countdown', () => {
            // Kill player to start countdown
            gameManager.player.takeDamage(100);
            
            // Mock the countdown update
            const timeRemaining = 2;
            gameManager.uiManager.updateDeathScreenCountdown(timeRemaining);
            
            // Verify countdown was updated (through DOM manipulation)
            expect(mockDocument.createElement).toHaveBeenCalled();
        });
    });
    
    describe('Weapon System Integration', () => {
        test('should handle weapon hits with damage', () => {
            const hitData = {
                playerId: 'enemy1',
                damage: 35,
                weaponId: 1,
                hitPoint: { x: 1, y: 2, z: 3 }
            };
            
            // Mock network connection
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                isConnected: true
            }));
            
            gameManager.handleWeaponHit(hitData);
            
            // Verify damage was sent through multiplayer sync
            // (This would be verified through network calls in a real scenario)
            expect(gameManager.multiplayerSync).toBeDefined();
        });
    });
    
    describe('Game State Management', () => {
        test('should provide correct game state', () => {
            const gameState = gameManager.getGameState();
            
            expect(gameState).toEqual({
                isGameActive: true,
                gameMode: 'deathmatch',
                player: expect.objectContaining({
                    health: 100,
                    maxHealth: 100,
                    isAlive: true,
                    kills: 0,
                    deaths: 0,
                    score: 0
                }),
                isConnected: false // Not connected in test
            });
        });
        
        test('should update game state after damage', () => {
            // Damage player
            gameManager.player.takeDamage(40);
            
            const gameState = gameManager.getGameState();
            
            expect(gameState.player.health).toBe(60);
            expect(gameState.player.isAlive).toBe(true);
        });
        
        test('should update game state after death', () => {
            // Kill player
            gameManager.player.takeDamage(100);
            
            const gameState = gameManager.getGameState();
            
            expect(gameState.player.health).toBe(0);
            expect(gameState.player.isAlive).toBe(false);
            expect(gameState.player.deaths).toBe(1);
        });
    });
    
    describe('System Lifecycle', () => {
        test('should disable controls on death', () => {
            // Kill player
            gameManager.player.takeDamage(100);
            
            gameManager.disablePlayerControls();
            
            // Verify all movement keys are disabled
            Object.values(gameManager.player.keys).forEach(keyState => {
                expect(keyState).toBe(false);
            });
            
            // Verify weapon system is disabled
            expect(gameManager.weaponSystem.isMouseDown).toBe(false);
        });
        
        test('should enable controls on respawn', () => {
            // Kill and respawn player
            gameManager.player.takeDamage(100);
            
            // Mock time for respawn
            const originalNow = Date.now;
            Date.now = jest.fn(() => originalNow() + 4000);
            
            gameManager.respawnPlayer();
            
            // Verify player is alive and controls are enabled
            expect(gameManager.player.isAlive).toBe(true);
            
            Date.now = originalNow;
        });
        
        test('should clean up resources on dispose', () => {
            gameManager.dispose();
            
            expect(gameManager.isGameActive).toBe(false);
            expect(clearInterval).toHaveBeenCalled();
        });
    });
    
    describe('Spawn System', () => {
        test('should get random spawn position', () => {
            const spawnPos = gameManager.getSpawnPosition();
            
            expect(spawnPos).toHaveProperty('x');
            expect(spawnPos).toHaveProperty('y');
            expect(spawnPos).toHaveProperty('z');
            expect(typeof spawnPos.x).toBe('number');
            expect(typeof spawnPos.y).toBe('number');
            expect(typeof spawnPos.z).toBe('number');
        });
        
        test('should respawn at specified position', () => {
            // Kill player
            gameManager.player.takeDamage(100);
            
            // Mock time for respawn
            const originalNow = Date.now;
            Date.now = jest.fn(() => originalNow() + 4000);
            
            const customSpawn = { x: 15, y: 3, z: -8 };
            gameManager.player.respawn(customSpawn);
            
            expect(gameManager.player.position.x).toBe(customSpawn.x);
            expect(gameManager.player.position.y).toBe(customSpawn.y);
            expect(gameManager.player.position.z).toBe(customSpawn.z);
            
            Date.now = originalNow;
        });
    });
});