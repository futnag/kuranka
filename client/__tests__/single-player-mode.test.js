// Single Player Mode Tests
import { GameManager } from '../game-manager.js';
import { NetworkManager } from '../network-manager.js';
import { UIManager } from '../ui-manager.js';
import * as THREE from 'three';

// Mock Three.js
jest.mock('three', () => ({
    Scene: jest.fn(() => ({
        add: jest.fn(),
        remove: jest.fn()
    })),
    PerspectiveCamera: jest.fn(),
    Vector3: jest.fn(() => ({
        x: 0, y: 0, z: 0,
        clone: jest.fn(() => ({ x: 0, y: 0, z: 0 })),
        copy: jest.fn(),
        lerp: jest.fn(),
        distanceTo: jest.fn(() => 5)
    })),
    Euler: jest.fn(() => ({
        x: 0, y: 0, z: 0,
        clone: jest.fn(() => ({ x: 0, y: 0, z: 0 }))
    })),
    CapsuleGeometry: jest.fn(),
    MeshLambertMaterial: jest.fn(),
    Mesh: jest.fn(() => ({
        position: { copy: jest.fn(), set: jest.fn() },
        rotation: { copy: jest.fn(), set: jest.fn() },
        userData: {},
        add: jest.fn(),
        remove: jest.fn(),
        visible: true,
        material: { color: { setHex: jest.fn(), copy: jest.fn() } },
        geometry: { dispose: jest.fn() },
        dispose: jest.fn()
    })),
    SphereGeometry: jest.fn(),
    BoxGeometry: jest.fn(),
    PlaneGeometry: jest.fn(),
    MeshBasicMaterial: jest.fn()
}));

// Mock DOM methods
Object.defineProperty(document, 'createElement', {
    value: jest.fn(() => ({
        style: {},
        appendChild: jest.fn(),
        remove: jest.fn(),
        addEventListener: jest.fn(),
        textContent: '',
        innerHTML: '',
        id: ''
    }))
});

Object.defineProperty(document, 'getElementById', {
    value: jest.fn(() => ({
        style: { display: 'none' },
        textContent: ''
    }))
});

Object.defineProperty(document.body, 'appendChild', {
    value: jest.fn()
});

describe('Single Player Mode', () => {
    let gameManager;
    let mockScene;
    let mockCamera;
    let mockPhysicsManager;

    beforeEach(() => {
        // Create mocks
        mockScene = new THREE.Scene();
        mockCamera = new THREE.PerspectiveCamera();
        mockPhysicsManager = {
            addBody: jest.fn(),
            removeBody: jest.fn(),
            update: jest.fn()
        };

        // Create game manager
        gameManager = new GameManager(mockScene, mockCamera, mockPhysicsManager);
        
        // Mock network manager methods
        gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
            isConnected: true,
            playerId: 'test-player'
        });
        gameManager.networkManager.startSinglePlayer = jest.fn();
        gameManager.networkManager.addBot = jest.fn();
        gameManager.networkManager.removeBot = jest.fn();
    });

    afterEach(() => {
        if (gameManager) {
            gameManager.dispose();
        }
        jest.clearAllMocks();
    });

    describe('Single Player Mode Initialization', () => {
        test('should start single player mode when connected', () => {
            const options = {
                difficulty: 'medium',
                botCount: 4
            };

            gameManager.startSinglePlayerMode(options);

            expect(gameManager.networkManager.startSinglePlayer).toHaveBeenCalledWith({
                difficulty: 'medium',
                botCount: 4,
                gameMode: 'singleplayer'
            });
        });

        test('should warn when starting single player mode while disconnected', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
                isConnected: false
            });

            gameManager.startSinglePlayerMode();

            expect(consoleSpy).toHaveBeenCalledWith(
                'Cannot start single player mode - not connected to server'
            );
            
            consoleSpy.mockRestore();
        });

        test('should handle single player mode started event', () => {
            const mockData = { botCount: 4 };
            
            gameManager.handleSinglePlayerStarted(mockData);

            expect(gameManager.gameMode).toBe('singleplayer');
            expect(gameManager.isSinglePlayerMode()).toBe(true);
        });

        test('should show single player mode indicator when started', () => {
            const mockData = { botCount: 4 };
            const showIndicatorSpy = jest.spyOn(gameManager.uiManager, 'showSinglePlayerModeIndicator');
            
            gameManager.handleSinglePlayerStarted(mockData);

            expect(showIndicatorSpy).toHaveBeenCalled();
        });
    });

    describe('Bot Management in Single Player', () => {
        beforeEach(() => {
            gameManager.gameMode = 'singleplayer';
        });

        test('should add bot to game', () => {
            const botData = {
                id: 'bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                difficulty: 'medium'
            };

            const bot = gameManager.addBot(botData);

            expect(bot).toBeDefined();
            expect(gameManager.bots.has('bot-1')).toBe(true);
            expect(mockScene.add).toHaveBeenCalled();
        });

        test('should remove bot from game', () => {
            const botData = {
                id: 'bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                difficulty: 'medium'
            };

            gameManager.addBot(botData);
            const removed = gameManager.removeBot('bot-1');

            expect(removed).toBe(true);
            expect(gameManager.bots.has('bot-1')).toBe(false);
            expect(mockScene.remove).toHaveBeenCalled();
        });

        test('should update bots from game state', () => {
            const botsData = [
                {
                    id: 'bot-1',
                    name: 'TestBot1',
                    position: { x: 0, y: 1, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 },
                    health: 100,
                    isAlive: true,
                    difficulty: 'medium'
                },
                {
                    id: 'bot-2',
                    name: 'TestBot2',
                    position: { x: 5, y: 1, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 },
                    health: 80,
                    isAlive: true,
                    difficulty: 'hard'
                }
            ];

            gameManager.updateBotsFromGameState(botsData);

            expect(gameManager.bots.size).toBe(2);
            expect(gameManager.bots.has('bot-1')).toBe(true);
            expect(gameManager.bots.has('bot-2')).toBe(true);
        });

        test('should update UI bot count when bots change', () => {
            const updateBotCountSpy = jest.spyOn(gameManager.uiManager, 'updateBotCount');
            
            const botsData = [
                {
                    id: 'bot-1',
                    name: 'TestBot1',
                    position: { x: 0, y: 1, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 },
                    health: 100,
                    isAlive: true,
                    difficulty: 'medium'
                }
            ];

            gameManager.updateBotsFromGameState(botsData);

            expect(updateBotCountSpy).toHaveBeenCalledWith(1, 1);
        });
    });

    describe('Single Player Game State', () => {
        test('should return correct single player game state', () => {
            gameManager.gameMode = 'singleplayer';
            
            const gameState = gameManager.getGameState();

            expect(gameState.gameMode).toBe('singleplayer');
            expect(gameState.isSinglePlayer).toBe(true);
        });

        test('should return single player statistics', () => {
            gameManager.gameMode = 'singleplayer';
            
            // Add some bots
            const botData = {
                id: 'bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                difficulty: 'medium'
            };
            gameManager.addBot(botData);

            const stats = gameManager.getSinglePlayerStats();

            expect(stats).toBeDefined();
            expect(stats.gameMode).toBe('singleplayer');
            expect(stats.totalBots).toBe(1);
            expect(stats.aliveBots).toBe(1);
            expect(stats.playerStats).toBeDefined();
        });

        test('should return null stats for non-single player mode', () => {
            gameManager.gameMode = 'deathmatch';
            
            const stats = gameManager.getSinglePlayerStats();

            expect(stats).toBeNull();
        });
    });

    describe('Bot Network Events', () => {
        beforeEach(() => {
            gameManager.gameMode = 'singleplayer';
        });

        test('should handle bot joined event', () => {
            const botData = {
                id: 'bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                difficulty: 'medium'
            };

            gameManager.handleBotJoined(botData);

            expect(gameManager.bots.has('bot-1')).toBe(true);
        });

        test('should handle bot left event', () => {
            const botData = {
                id: 'bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                difficulty: 'medium'
            };

            gameManager.addBot(botData);
            gameManager.handleBotLeft({ botId: 'bot-1' });

            expect(gameManager.bots.has('bot-1')).toBe(false);
        });

        test('should handle bot respawned event', () => {
            const botData = {
                id: 'bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 0,
                isAlive: false,
                difficulty: 'medium'
            };

            gameManager.addBot(botData);
            
            const respawnData = {
                botId: 'bot-1',
                position: { x: 5, y: 1, z: 5 },
                health: 100
            };

            gameManager.handleBotRespawned(respawnData);

            const bot = gameManager.bots.get('bot-1');
            expect(bot).toBeDefined();
        });
    });

    describe('Manual Bot Management', () => {
        test('should add bot manually when connected', () => {
            gameManager.addBotManually('hard');

            expect(gameManager.networkManager.addBot).toHaveBeenCalledWith({
                difficulty: 'hard'
            });
        });

        test('should warn when adding bot manually while disconnected', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
                isConnected: false
            });

            gameManager.addBotManually();

            expect(consoleSpy).toHaveBeenCalledWith(
                'Cannot add bot - not connected to server'
            );
            
            consoleSpy.mockRestore();
        });

        test('should remove bot manually when connected', () => {
            gameManager.removeBotManually('bot-1');

            expect(gameManager.networkManager.removeBot).toHaveBeenCalledWith('bot-1');
        });

        test('should warn when removing bot manually while disconnected', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
                isConnected: false
            });

            gameManager.removeBotManually('bot-1');

            expect(consoleSpy).toHaveBeenCalledWith(
                'Cannot remove bot - not connected to server'
            );
            
            consoleSpy.mockRestore();
        });
    });
});