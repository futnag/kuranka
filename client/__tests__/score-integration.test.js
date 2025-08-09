// Score System Integration Tests
import { GameManager } from '../game-manager.js';
import { Player } from '../player.js';
import { UIManager } from '../ui-manager.js';
import { NetworkManager } from '../network-manager.js';
import { MultiplayerSync } from '../multiplayer-sync.js';

// Mock Three.js
jest.mock('three', () => ({
    Vector3: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({ x, y, z, clone: jest.fn(() => ({ x, y, z })), copy: jest.fn(), set: jest.fn(), add: jest.fn(), sub: jest.fn(), normalize: jest.fn(), multiplyScalar: jest.fn(), length: jest.fn(() => 1) })),
    Euler: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({ x, y, z, copy: jest.fn(), set: jest.fn() })),
    CapsuleGeometry: jest.fn(),
    SphereGeometry: jest.fn(),
    MeshLambertMaterial: jest.fn(),
    MeshBasicMaterial: jest.fn(),
    Mesh: jest.fn().mockImplementation(() => ({
        position: { copy: jest.fn(), set: jest.fn() },
        rotation: { copy: jest.fn(), set: jest.fn() },
        add: jest.fn(),
        remove: jest.fn(),
        visible: true,
        geometry: { dispose: jest.fn() },
        material: { dispose: jest.fn() },
        children: []
    })),
    MathUtils: {
        lerp: jest.fn((a, b, t) => a + (b - a) * t)
    }
}));

// Mock DOM environment
global.document = {
    createElement: jest.fn(() => ({
        style: {},
        appendChild: jest.fn(),
        addEventListener: jest.fn(),
        remove: jest.fn(),
        innerHTML: '',
        textContent: '',
        id: '',
        className: '',
        parentNode: { removeChild: jest.fn() }
    })),
    body: {
        appendChild: jest.fn(),
        removeChild: jest.fn(),
        style: {}
    },
    head: {
        appendChild: jest.fn()
    },
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
    getElementById: jest.fn(() => null),
    querySelectorAll: jest.fn(() => [])
};

global.CustomEvent = jest.fn();
global.setInterval = jest.fn();
global.clearInterval = jest.fn();
global.setTimeout = jest.fn();
global.clearTimeout = jest.fn();

describe('Score System Integration', () => {
    let gameManager;
    let mockScene;
    let mockCamera;
    
    beforeEach(() => {
        mockScene = {
            add: jest.fn(),
            remove: jest.fn()
        };
        
        mockCamera = {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0 }
        };
        
        gameManager = new GameManager(mockScene, mockCamera);
        
        // Reset mocks
        jest.clearAllMocks();
    });
    
    afterEach(() => {
        if (gameManager) {
            gameManager.dispose();
        }
    });
    
    describe('Local Player Score Events', () => {
        test('should handle player kill event and update UI', () => {
            const killData = {
                killerId: 'local-player',
                victimId: 'enemy-1',
                weaponId: 1,
                isHeadshot: false,
                scoreGained: 100,
                kills: 1,
                score: 100
            };
            
            // Spy on UI methods
            const showScorePopupSpy = jest.spyOn(gameManager.uiManager, 'showScorePopup');
            const updateHUDSpy = jest.spyOn(gameManager.uiManager, 'updateHUD');
            
            gameManager.handlePlayerKill(killData);
            
            expect(showScorePopupSpy).toHaveBeenCalledWith({
                scoreGained: 100,
                isHeadshot: false
            });
            
            expect(updateHUDSpy).toHaveBeenCalledWith({
                kills: 1,
                score: 100
            });
        });
        
        test('should handle player assist event and show assist message', () => {
            const assistData = {
                assisterId: 'local-player',
                victimId: 'enemy-1',
                damageDealt: 60,
                scoreGained: 30,
                score: 30
            };
            
            const showAssistMessageSpy = jest.spyOn(gameManager.uiManager, 'showAssistMessage');
            const updateHUDSpy = jest.spyOn(gameManager.uiManager, 'updateHUD');
            
            gameManager.handlePlayerAssist(assistData);
            
            expect(showAssistMessageSpy).toHaveBeenCalledWith(assistData);
            expect(updateHUDSpy).toHaveBeenCalledWith({
                score: 30
            });
        });
        
        test('should handle bonus score event', () => {
            const bonusData = {
                playerId: 'local-player',
                bonusType: 'multikill',
                scoreGained: 50,
                score: 150
            };
            
            const showScorePopupSpy = jest.spyOn(gameManager.uiManager, 'showScorePopup');
            const updateHUDSpy = jest.spyOn(gameManager.uiManager, 'updateHUD');
            
            gameManager.handlePlayerBonusScore(bonusData);
            
            expect(showScorePopupSpy).toHaveBeenCalledWith({
                scoreGained: 50,
                bonusType: 'multikill'
            });
            
            expect(updateHUDSpy).toHaveBeenCalledWith({
                score: 150
            });
        });
    });
    
    describe('Network Kill Events', () => {
        test('should handle network kill with local player as killer', () => {
            // Mock network manager to return local player ID
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                isConnected: true,
                playerId: 'local-player'
            }));
            
            const killData = {
                victimId: 'enemy-1',
                killerId: 'local-player',
                killerName: 'You',
                victimName: 'Enemy',
                weapon: 1,
                isHeadshot: true,
                killScore: 150,
                assists: []
            };
            
            const addKillSpy = jest.spyOn(gameManager.player, 'addKill');
            const showScorePopupSpy = jest.spyOn(gameManager.uiManager, 'showScorePopup');
            const showKillFeedSpy = jest.spyOn(gameManager.uiManager, 'showKillFeedMessage');
            
            gameManager.handleNetworkKill(killData);
            
            expect(addKillSpy).toHaveBeenCalledWith('enemy-1', 1, true);
            expect(showScorePopupSpy).toHaveBeenCalledWith({
                scoreGained: 150,
                isHeadshot: true
            });
            expect(showKillFeedSpy).toHaveBeenCalledWith({
                killerName: 'You',
                victimName: 'Enemy',
                weapon: 1,
                isHeadshot: true,
                killScore: 150
            });
        });
        
        test('should handle network kill with local player as victim', () => {
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                isConnected: true,
                playerId: 'local-player'
            }));
            
            const killData = {
                victimId: 'local-player',
                killerId: 'enemy-1',
                killerName: 'Enemy',
                victimName: 'You',
                weapon: 2,
                isHeadshot: false,
                killScore: 120,
                assists: []
            };
            
            const dieSpy = jest.spyOn(gameManager.player, 'die');
            const showKillFeedSpy = jest.spyOn(gameManager.uiManager, 'showKillFeedMessage');
            
            gameManager.handleNetworkKill(killData);
            
            expect(dieSpy).toHaveBeenCalledWith('enemy-1', 2);
            expect(showKillFeedSpy).toHaveBeenCalledWith({
                killerName: 'Enemy',
                victimName: 'You',
                weapon: 2,
                isHeadshot: false,
                killScore: 120
            });
        });
        
        test('should handle network kill with local player as assister', () => {
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                isConnected: true,
                playerId: 'local-player'
            }));
            
            const killData = {
                victimId: 'enemy-1',
                killerId: 'teammate-1',
                killerName: 'Teammate',
                victimName: 'Enemy',
                weapon: 1,
                isHeadshot: false,
                killScore: 100,
                assists: [
                    {
                        assisterId: 'local-player',
                        assisterName: 'You',
                        damageDealt: 40,
                        scoreGained: 20,
                        assisterTotalScore: 20
                    }
                ]
            };
            
            const addAssistSpy = jest.spyOn(gameManager.player, 'addAssist');
            const showAssistMessageSpy = jest.spyOn(gameManager.uiManager, 'showAssistMessage');
            
            gameManager.handleNetworkKill(killData);
            
            expect(addAssistSpy).toHaveBeenCalledWith('enemy-1', 40);
            expect(showAssistMessageSpy).toHaveBeenCalledWith({
                scoreGained: 20
            });
        });
    });
    
    describe('Leaderboard System', () => {
        test('should handle leaderboard request for offline mode', () => {
            gameManager.networkManager.getConnectionStatus = jest.fn(() => ({
                isConnected: false,
                playerId: 'local-player'
            }));
            
            // Set up player stats
            gameManager.player.score = 500;
            gameManager.player.kills = 5;
            gameManager.player.deaths = 2;
            gameManager.player.isAlive = true;
            
            const updateLeaderboardSpy = jest.spyOn(gameManager.uiManager, 'updateLeaderboard');
            
            gameManager.handleLeaderboardRequest();
            
            expect(updateLeaderboardSpy).toHaveBeenCalledWith([{
                rank: 1,
                id: 'local-player',
                name: 'You',
                score: 500,
                kills: 5,
                deaths: 2,
                kdr: '2.50',
                isAlive: true
            }]);
        });
        
        test('should handle game state update with leaderboard', () => {
            const gameState = {
                roomId: 'test-room',
                players: [],
                leaderboard: [
                    {
                        rank: 1,
                        id: 'player1',
                        name: 'Player 1',
                        score: 800,
                        kills: 8,
                        deaths: 1,
                        kdr: '8.00',
                        isAlive: true
                    },
                    {
                        rank: 2,
                        id: 'local-player',
                        name: 'You',
                        score: 500,
                        kills: 5,
                        deaths: 2,
                        kdr: '2.50',
                        isAlive: true
                    }
                ]
            };
            
            const updateLeaderboardSpy = jest.spyOn(gameManager.uiManager, 'updateLeaderboard');
            
            gameManager.handleGameStateUpdate(gameState);
            
            expect(updateLeaderboardSpy).toHaveBeenCalledWith(gameState.leaderboard);
        });
    });
    
    describe('UI Scoreboard Integration', () => {
        test('should toggle scoreboard and request leaderboard', () => {
            const toggleScoreboardSpy = jest.spyOn(gameManager.uiManager, 'toggleScoreboard');
            
            // Simulate TAB key press
            const tabEvent = {
                code: 'Tab',
                preventDefault: jest.fn()
            };
            
            // Trigger the event handler directly
            gameManager.uiManager.setupEventHandlers();
            
            // Find the keydown handler and call it
            const keydownHandler = global.document.addEventListener.mock.calls
                .find(call => call[0] === 'keydown')[1];
            
            keydownHandler(tabEvent);
            
            expect(tabEvent.preventDefault).toHaveBeenCalled();
        });
        
        test('should update HUD with current player stats', () => {
            gameManager.player.score = 350;
            gameManager.player.kills = 3;
            gameManager.player.deaths = 1;
            gameManager.player.health = 75;
            
            const updateHUDSpy = jest.spyOn(gameManager.uiManager, 'updateHUD');
            
            // Simulate game update
            gameManager.update(0.016);
            
            expect(updateHUDSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    score: 350,
                    kills: 3,
                    deaths: 1,
                    health: 75
                }),
                expect.any(Object)
            );
        });
    });
    
    describe('Score Persistence', () => {
        test('should maintain score through respawn', () => {
            gameManager.player.score = 200;
            gameManager.player.kills = 2;
            gameManager.player.deaths = 0;
            
            // Kill the player
            gameManager.player.die('enemy-1', 1);
            
            expect(gameManager.player.deaths).toBe(1);
            expect(gameManager.player.score).toBe(200); // Score should persist
            expect(gameManager.player.kills).toBe(2); // Kills should persist
            
            // Respawn the player
            gameManager.player.respawn({ x: 0, y: 2, z: 5 });
            
            expect(gameManager.player.isAlive).toBe(true);
            expect(gameManager.player.score).toBe(200); // Score still persists
            expect(gameManager.player.kills).toBe(2); // Kills still persist
            expect(gameManager.player.deaths).toBe(1); // Deaths still persist
        });
    });
});