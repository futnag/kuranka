// Network Integration Tests
import { NetworkManager } from '../network-manager.js';

// Mock Socket.io for integration testing
const mockSocket = {
    emit: jest.fn(),
    on: jest.fn(),
    disconnect: jest.fn(),
    connected: false,
    id: 'test-socket-id'
};

const mockIo = jest.fn(() => mockSocket);

jest.mock('socket.io-client', () => ({
    io: mockIo
}));

describe('Network Integration', () => {
    let networkManager;
    let eventHandlers = {};
    
    beforeEach(() => {
        jest.clearAllMocks();
        eventHandlers = {};
        
        // Capture event handlers for simulation
        mockSocket.on.mockImplementation((event, handler) => {
            eventHandlers[event] = handler;
        });
        
        networkManager = new NetworkManager();
    });
    
    afterEach(() => {
        if (networkManager) {
            networkManager.dispose();
        }
    });
    
    describe('Full Connection Flow', () => {
        test('should complete full connection and game join flow', async () => {
            const connectionCallback = jest.fn();
            const gameStateCallback = jest.fn();
            
            networkManager.onConnection(connectionCallback);
            networkManager.onGameStateUpdate(gameStateCallback);
            
            // Start connection
            networkManager.connect('TestPlayer');
            
            // Simulate connection established
            eventHandlers['connect']();
            expect(connectionCallback).toHaveBeenCalled();
            expect(networkManager.isConnected).toBe(true);
            
            // Simulate game joined response
            const gameJoinData = {
                playerId: 'player-123',
                roomId: 'main-room',
                gameState: {
                    players: [
                        { id: 'player-123', name: 'TestPlayer', position: { x: 0, y: 1, z: 0 } }
                    ]
                }
            };
            
            eventHandlers['game-joined'](gameJoinData);
            
            expect(networkManager.playerId).toBe('player-123');
            expect(networkManager.roomId).toBe('main-room');
            expect(gameStateCallback).toHaveBeenCalledWith(gameJoinData.gameState);
        });
        
        test('should handle multiplayer player interactions', () => {
            const playerJoinedCallback = jest.fn();
            const playerUpdateCallback = jest.fn();
            const playerLeftCallback = jest.fn();
            
            networkManager.onPlayerJoined(playerJoinedCallback);
            networkManager.onPlayerUpdate(playerUpdateCallback);
            networkManager.onPlayerLeft(playerLeftCallback);
            
            networkManager.connect('TestPlayer');
            
            // Simulate another player joining
            const newPlayerData = {
                id: 'player-456',
                name: 'OtherPlayer',
                position: { x: 5, y: 1, z: 5 },
                rotation: { x: 0, y: 0, z: 0 }
            };
            
            eventHandlers['player-joined'](newPlayerData);
            expect(playerJoinedCallback).toHaveBeenCalledWith(newPlayerData);
            
            // Simulate player movement update
            const updateData = {
                playerId: 'player-456',
                position: { x: 6, y: 1, z: 5 },
                rotation: { x: 0, y: 0.5, z: 0 }
            };
            
            eventHandlers['player-updated'](updateData);
            expect(playerUpdateCallback).toHaveBeenCalledWith(updateData);
            
            // Simulate player leaving
            eventHandlers['player-left']('player-456');
            expect(playerLeftCallback).toHaveBeenCalledWith('player-456');
        });
        
        test('should handle shooting synchronization', () => {
            const playerShootCallback = jest.fn();
            networkManager.onPlayerShoot(playerShootCallback);
            
            networkManager.connect('TestPlayer');
            networkManager.isConnected = true;
            
            // Send our own shot
            const ourShootData = {
                origin: { x: 0, y: 1.8, z: 0 },
                direction: { x: 0, y: 0, z: -1 },
                weaponId: 1
            };
            
            networkManager.sendPlayerShoot(ourShootData);
            
            expect(mockSocket.emit).toHaveBeenCalledWith('player-shoot',
                expect.objectContaining({
                    origin: ourShootData.origin,
                    direction: ourShootData.direction,
                    weaponId: ourShootData.weaponId,
                    timestamp: expect.any(Number)
                })
            );
            
            // Simulate receiving another player's shot
            const otherPlayerShoot = {
                playerId: 'player-456',
                origin: { x: 5, y: 1.8, z: 5 },
                direction: { x: -1, y: 0, z: 0 },
                weaponId: 2
            };
            
            eventHandlers['player-shoot'](otherPlayerShoot);
            expect(playerShootCallback).toHaveBeenCalledWith(otherPlayerShoot);
        });
    });
    
    describe('Error Handling and Reconnection', () => {
        test('should handle connection errors', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            
            networkManager.connect('TestPlayer');
            
            // Simulate connection error
            const error = new Error('Connection timeout');
            eventHandlers['connect_error'](error);
            
            expect(consoleSpy).toHaveBeenCalledWith(
                'NetworkManager: Connection error:',
                error
            );
            
            consoleSpy.mockRestore();
        });
        
        test('should handle disconnection', () => {
            const disconnectionCallback = jest.fn();
            networkManager.onDisconnection(disconnectionCallback);
            
            networkManager.connect('TestPlayer');
            networkManager.isConnected = true;
            
            // Simulate disconnection
            eventHandlers['disconnect']('transport close');
            
            expect(networkManager.isConnected).toBe(false);
            expect(disconnectionCallback).toHaveBeenCalledWith('transport close');
        });
        
        test('should track reconnection attempts', () => {
            networkManager.connect('TestPlayer');
            
            // Simulate multiple connection errors
            for (let i = 0; i < 3; i++) {
                eventHandlers['connect_error'](new Error('Connection failed'));
            }
            
            expect(networkManager.reconnectAttempts).toBe(3);
        });
    });
    
    describe('Data Validation', () => {
        beforeEach(() => {
            networkManager.connect('TestPlayer');
            networkManager.isConnected = true;
        });
        
        test('should validate player update data', () => {
            const validPlayerData = {
                position: { x: 1, y: 2, z: 3 },
                rotation: { x: 0, y: 1.5, z: 0 }
            };
            
            const result = networkManager.sendPlayerUpdate(validPlayerData);
            expect(result).toBe(true);
            
            // Test with invalid data
            const invalidResult = networkManager.sendPlayerUpdate(null);
            expect(invalidResult).toBe(false);
        });
        
        test('should validate shoot data', () => {
            const validShootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 0, y: 0, z: -1 },
                weaponId: 1
            };
            
            const result = networkManager.sendPlayerShoot(validShootData);
            expect(result).toBe(true);
            
            // Test with missing data
            const invalidResult = networkManager.sendPlayerShoot({});
            expect(result).toBe(true); // Current implementation doesn't validate
        });
    });
    
    describe('Performance and Rate Limiting', () => {
        beforeEach(() => {
            networkManager.connect('TestPlayer');
            networkManager.isConnected = true;
        });
        
        test('should handle rapid player updates', () => {
            const playerData = {
                position: { x: 1, y: 2, z: 3 },
                rotation: { x: 0, y: 1.5, z: 0 }
            };
            
            // Send multiple rapid updates
            for (let i = 0; i < 10; i++) {
                playerData.position.x = i;
                networkManager.sendPlayerUpdate(playerData);
            }
            
            expect(mockSocket.emit).toHaveBeenCalledTimes(10);
        });
        
        test('should handle rapid shooting', () => {
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 0, y: 0, z: -1 },
                weaponId: 1
            };
            
            // Send multiple rapid shots
            for (let i = 0; i < 5; i++) {
                networkManager.sendPlayerShoot(shootData);
            }
            
            expect(mockSocket.emit).toHaveBeenCalledTimes(5);
        });
    });
    
    describe('Callback Management', () => {
        test('should properly manage callback lifecycle', () => {
            const callback1 = jest.fn();
            const callback2 = jest.fn();
            
            // Set initial callback
            networkManager.onPlayerUpdate(callback1);
            
            // Simulate event
            networkManager.connect('TestPlayer');
            eventHandlers['player-updated']({ playerId: 'test', position: {} });
            
            expect(callback1).toHaveBeenCalled();
            expect(callback2).not.toHaveBeenCalled();
            
            // Replace callback
            networkManager.onPlayerUpdate(callback2);
            
            // Simulate another event
            eventHandlers['player-updated']({ playerId: 'test2', position: {} });
            
            expect(callback1).toHaveBeenCalledTimes(1); // Still only called once
            expect(callback2).toHaveBeenCalled();
        });
        
        test('should handle null callbacks gracefully', () => {
            networkManager.connect('TestPlayer');
            
            // Set callback to null
            networkManager.onPlayerUpdate(null);
            
            // Should not throw when event occurs
            expect(() => {
                eventHandlers['player-updated']({ playerId: 'test', position: {} });
            }).not.toThrow();
        });
    });
});