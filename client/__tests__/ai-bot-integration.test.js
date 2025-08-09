// AI Bot Integration Tests
import { GameManager } from '../game-manager.js';
import { AIBotClient } from '../ai-bot-client.js';
import { NetworkManager } from '../network-manager.js';

// Mock dependencies
jest.mock('../player.js');
jest.mock('../ui-manager.js');
jest.mock('../weapon-system.js');
jest.mock('../network-manager.js');
jest.mock('../multiplayer-sync.js');
jest.mock('../ai-bot-client.js');
jest.mock('three');

describe('AI Bot Integration', () => {
    let gameManager;
    let mockScene;
    let mockCamera;
    let mockPhysicsManager;
    
    beforeEach(() => {
        mockScene = {
            add: jest.fn(),
            remove: jest.fn()
        };
        
        mockCamera = {
            position: { x: 0, y: 5, z: 10 }
        };
        
        mockPhysicsManager = {
            createCapsuleBody: jest.fn(),
            meshes: new Map()
        };
        
        gameManager = new GameManager(mockScene, mockCamera, mockPhysicsManager);
    });
    
    afterEach(() => {
        if (gameManager) {
            gameManager.dispose();
        }
    });
    
    describe('Bot Management', () => {
        test('should add bot to game', () => {
            const botData = {
                id: 'test-bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                difficulty: 'medium',
                state: 'patrol'
            };
            
            const bot = gameManager.addBot(botData);
            
            expect(bot).toBeDefined();
            expect(gameManager.bots.has(botData.id)).toBe(true);
            expect(mockScene.add).toHaveBeenCalled();
        });
        
        test('should remove bot from game', () => {
            const botData = {
                id: 'test-bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                health: 100,
                isAlive: true
            };
            
            gameManager.addBot(botData);
            const removed = gameManager.removeBot(botData.id);
            
            expect(removed).toBe(true);
            expect(gameManager.bots.has(botData.id)).toBe(false);
            expect(mockScene.remove).toHaveBeenCalled();
        });
        
        test('should update existing bot when adding with same ID', () => {
            const botData = {
                id: 'test-bot-1',
                name: 'TestBot',
                position: { x: 0, y: 1, z: 0 },
                health: 100,
                isAlive: true
            };
            
            const bot1 = gameManager.addBot(botData);
            const bot2 = gameManager.addBot({ ...botData, health: 75 });
            
            expect(bot1).toBe(bot2);
            expect(gameManager.bots.size).toBe(1);
        });
        
        test('should update bots from game state', () => {
            const botsData = [
                {
                    id: 'bot-1',
                    name: 'Bot1',
                    position: { x: 0, y: 1, z: 0 },
                    health: 100,
                    isAlive: true
                },
                {
                    id: 'bot-2',
                    name: 'Bot2',
                    position: { x: 5, y: 1, z: 0 },
                    health: 80,
                    isAlive: true
                }
            ];
            
            gameManager.updateBotsFromGameState(botsData);
            
            expect(gameManager.bots.size).toBe(2);
            expect(gameManager.bots.has('bot-1')).toBe(true);
            expect(gameManager.bots.has('bot-2')).toBe(true);
        });
        
        test('should remove bots not in game state', () => {
            // Add initial bots
            gameManager.addBot({ id: 'bot-1', name: 'Bot1', health: 100, isAlive: true });
            gameManager.addBot({ id: 'bot-2', name: 'Bot2', health: 100, isAlive: true });
            
            // Update with only one bot
            const botsData = [
                { id: 'bot-1', name: 'Bot1', health: 100, isAlive: true }
            ];
            
            gameManager.updateBotsFromGameState(botsData);
            
            expect(gameManager.bots.size).toBe(1);
            expect(gameManager.bots.has('bot-1')).toBe(true);
            expect(gameManager.bots.has('bot-2')).toBe(false);
        });
    });
    
    describe('Network Integration', () => {
        test('should handle bot joined event', () => {
            const botData = {
                id: 'network-bot-1',
                name: 'NetworkBot',
                position: { x: 0, y: 1, z: 0 },
                health: 100,
                isAlive: true
            };
            
            gameManager.handleBotJoined(botData);
            
            expect(gameManager.bots.has(botData.id)).toBe(true);
        });
        
        test('should handle bot left event', () => {
            const botData = {
                id: 'leaving-bot',
                name: 'LeavingBot',
                position: { x: 0, y: 1, z: 0 },
                health: 100,
                isAlive: true
            };
            
            gameManager.addBot(botData);
            gameManager.handleBotLeft({ botId: botData.id });
            
            expect(gameManager.bots.has(botData.id)).toBe(false);
        });
        
        test('should handle bot respawned event', () => {
            const botData = {
                id: 'respawn-bot',
                name: 'RespawnBot',
                position: { x: 0, y: 1, z: 0 },
                health: 0,
                isAlive: false
            };
            
            const bot = gameManager.addBot(botData);
            const updateSpy = jest.spyOn(bot, 'updateFromServer');
            
            gameManager.handleBotRespawned({
                botId: botData.id,
                position: { x: 5, y: 1, z: 5 },
                health: 100
            });
            
            expect(updateSpy).toHaveBeenCalled();
        });
        
        test('should handle single player mode started', () => {
            gameManager.handleSinglePlayerStarted({ botCount: 4 });
            
            expect(gameManager.gameMode).toBe('singleplayer');
        });
    });
    
    describe('Single Player Mode', () => {
        test('should start single player mode when connected', () => {
            // Mock network manager as connected
            gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
                isConnected: true
            });
            gameManager.networkManager.startSinglePlayer = jest.fn();
            
            gameManager.startSinglePlayerMode();
            
            expect(gameManager.networkManager.startSinglePlayer).toHaveBeenCalled();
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
    });
    
    describe('Bot Management Commands', () => {
        test('should add bot manually when connected', () => {
            gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
                isConnected: true
            });
            gameManager.networkManager.addBot = jest.fn();
            
            gameManager.addBotManually('hard');
            
            expect(gameManager.networkManager.addBot).toHaveBeenCalledWith({
                difficulty: 'hard'
            });
        });
        
        test('should remove bot manually when connected', () => {
            gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
                isConnected: true
            });
            gameManager.networkManager.removeBot = jest.fn();
            
            gameManager.removeBotManually('bot-id-1');
            
            expect(gameManager.networkManager.removeBot).toHaveBeenCalledWith('bot-id-1');
        });
        
        test('should warn when managing bots while disconnected', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            gameManager.networkManager.getConnectionStatus = jest.fn().mockReturnValue({
                isConnected: false
            });
            
            gameManager.addBotManually();
            gameManager.removeBotManually('bot-id');
            
            expect(consoleSpy).toHaveBeenCalledTimes(2);
            
            consoleSpy.mockRestore();
        });
    });
    
    describe('Game Loop Integration', () => {
        test('should update all bots in game loop', () => {
            const bot1 = gameManager.addBot({
                id: 'update-bot-1',
                name: 'UpdateBot1',
                health: 100,
                isAlive: true
            });
            const bot2 = gameManager.addBot({
                id: 'update-bot-2',
                name: 'UpdateBot2',
                health: 100,
                isAlive: true
            });
            
            const updateSpy1 = jest.spyOn(bot1, 'update');
            const updateSpy2 = jest.spyOn(bot2, 'update');
            
            gameManager.update(0.016); // 60 FPS delta
            
            expect(updateSpy1).toHaveBeenCalledWith(0.016, mockCamera);
            expect(updateSpy2).toHaveBeenCalledWith(0.016, mockCamera);
        });
        
        test('should include bot count in game state', () => {
            gameManager.addBot({ id: 'state-bot-1', name: 'StateBot1', health: 100, isAlive: true });
            gameManager.addBot({ id: 'state-bot-2', name: 'StateBot2', health: 100, isAlive: true });
            
            const gameState = gameManager.getGameState();
            
            expect(gameState.botCount).toBe(2);
        });
    });
    
    describe('Game State Updates', () => {
        test('should update bots when handling game state update', () => {
            const gameState = {
                leaderboard: [],
                bots: [
                    {
                        id: 'state-update-bot',
                        name: 'StateUpdateBot',
                        position: { x: 0, y: 1, z: 0 },
                        health: 100,
                        isAlive: true
                    }
                ]
            };
            
            gameManager.handleGameStateUpdate(gameState);
            
            expect(gameManager.bots.has('state-update-bot')).toBe(true);
        });
        
        test('should not crash when game state has no bots', () => {
            const gameState = {
                leaderboard: []
                // No bots property
            };
            
            expect(() => {
                gameManager.handleGameStateUpdate(gameState);
            }).not.toThrow();
        });
    });
    
    describe('Resource Cleanup', () => {
        test('should dispose of all bots when game manager is disposed', () => {
            const bot1 = gameManager.addBot({
                id: 'cleanup-bot-1',
                name: 'CleanupBot1',
                health: 100,
                isAlive: true
            });
            const bot2 = gameManager.addBot({
                id: 'cleanup-bot-2',
                name: 'CleanupBot2',
                health: 100,
                isAlive: true
            });
            
            const disposeSpy1 = jest.spyOn(bot1, 'dispose');
            const disposeSpy2 = jest.spyOn(bot2, 'dispose');
            
            gameManager.dispose();
            
            expect(disposeSpy1).toHaveBeenCalled();
            expect(disposeSpy2).toHaveBeenCalled();
            expect(gameManager.bots.size).toBe(0);
        });
    });
});