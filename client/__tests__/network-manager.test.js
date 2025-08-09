// NetworkManager Tests
import { NetworkManager } from '../network-manager.js';

// Mock Socket.io
const mockSocket = {
    emit: jest.fn(),
    on: jest.fn(),
    disconnect: jest.fn(),
    connected: false
};

const mockIo = jest.fn(() => mockSocket);

// Mock the socket.io-client module
jest.mock('socket.io-client', () => ({
    io: mockIo
}));

// Mock window.location for tests
delete window.location;
window.location = { origin: 'http://localhost' };

describe('NetworkManager', () => {
    let networkManager;
    
    beforeEach(() => {
        jest.clearAllMocks();
        networkManager = new NetworkManager();
        mockSocket.connected = false;
    });
    
    afterEach(() => {
        if (networkManager) {
            networkManager.dispose();
        }
    });
    
    describe('Initialization', () => {
        test('should initialize with default values', () => {
            expect(networkManager.socket).toBeNull();
            expect(networkManager.isConnected).toBe(false);
            expect(networkManager.playerId).toBeNull();
            expect(networkManager.roomId).toBeNull();
        });
        
        test('should have correct server URL', () => {
            const nm = new NetworkManager();
            expect(nm.serverUrl).toBe('http://localhost');
        });
    });
    
    describe('Connection', () => {
        test('should attempt to connect to server', () => {
            networkManager.connect('TestPlayer');
            
            expect(mockIo).toHaveBeenCalledWith(
                networkManager.serverUrl,
                expect.objectContaining({
                    transports: ['websocket', 'polling'],
                    timeout: 5000,
                    reconnection: true
                })
            );
        });
        
        test('should emit join-game event with player data', () => {
            networkManager.connect('TestPlayer');
            
            expect(mockSocket.emit).toHaveBeenCalledWith('join-game', {
                name: 'TestPlayer'
            });
        });
        
        test('should use default player name if none provided', () => {
            networkManager.connect();
            
            expect(mockSocket.emit).toHaveBeenCalledWith('join-game', 
                expect.objectContaining({
                    name: expect.stringMatching(/^Player_\d+$/)
                })
            );
        });
        
        test('should handle connection errors gracefully', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            
            // Simulate connection error
            mockIo.mockImplementation(() => {
                throw new Error('Connection failed');
            });
            
            networkManager.connect('TestPlayer');
            
            expect(consoleSpy).toHaveBeenCalledWith(
                'NetworkManager: Failed to initialize connection:',
                expect.any(Error)
            );
            
            consoleSpy.mockRestore();
        });
    });
    
    describe('Event Handlers', () => {
        beforeEach(() => {
            networkManager.connect('TestPlayer');
        });
        
        test('should set up all required event handlers', () => {
            const expectedEvents = [
                'connect',
                'disconnect', 
                'connect_error',
                'game-joined',
                'player-joined',
                'player-left',
                'player-updated',
                'player-shoot',
                'player-weapon-changed',
                'game-state-update'
            ];
            
            expectedEvents.forEach(event => {
                expect(mockSocket.on).toHaveBeenCalledWith(event, expect.any(Function));
            });
        });
        
        test('should handle connection event', () => {
            const connectionCallback = jest.fn();
            networkManager.onConnection(connectionCallback);
            
            // Simulate connection event
            const connectHandler = mockSocket.on.mock.calls.find(call => call[0] === 'connect')[1];
            connectHandler();
            
            expect(networkManager.isConnected).toBe(true);
            expect(connectionCallback).toHaveBeenCalled();
        });
        
        test('should handle game-joined event', () => {
            const gameStateCallback = jest.fn();
            networkManager.onGameStateUpdate(gameStateCallback);
            
            const gameData = {
                playerId: 'player123',
                roomId: 'room456',
                gameState: { players: [] }
            };
            
            // Simulate game-joined event
            const joinHandler = mockSocket.on.mock.calls.find(call => call[0] === 'game-joined')[1];
            joinHandler(gameData);
            
            expect(networkManager.playerId).toBe('player123');
            expect(networkManager.roomId).toBe('room456');
            expect(gameStateCallback).toHaveBeenCalledWith(gameData.gameState);
        });
        
        test('should handle player-updated event', () => {
            const playerUpdateCallback = jest.fn();
            networkManager.onPlayerUpdate(playerUpdateCallback);
            
            const updateData = {
                playerId: 'otherPlayer',
                position: { x: 1, y: 2, z: 3 },
                rotation: { x: 0, y: 1.5, z: 0 }
            };
            
            // Simulate player-updated event
            const updateHandler = mockSocket.on.mock.calls.find(call => call[0] === 'player-updated')[1];
            updateHandler(updateData);
            
            expect(playerUpdateCallback).toHaveBeenCalledWith(updateData);
        });
    });
    
    describe('Sending Data', () => {
        beforeEach(() => {
            networkManager.connect('TestPlayer');
            networkManager.isConnected = true;
        });
        
        test('should send player updates', () => {
            const playerData = {
                position: { x: 1, y: 2, z: 3 },
                rotation: { x: 0, y: 1.5, z: 0 }
            };
            
            const result = networkManager.sendPlayerUpdate(playerData);
            
            expect(result).toBe(true);
            expect(mockSocket.emit).toHaveBeenCalledWith('player-update', 
                expect.objectContaining({
                    position: playerData.position,
                    rotation: playerData.rotation,
                    timestamp: expect.any(Number)
                })
            );
        });
        
        test('should send shooting data', () => {
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 0, y: 0, z: -1 },
                weaponId: 1
            };
            
            const result = networkManager.sendPlayerShoot(shootData);
            
            expect(result).toBe(true);
            expect(mockSocket.emit).toHaveBeenCalledWith('player-shoot',
                expect.objectContaining({
                    origin: shootData.origin,
                    direction: shootData.direction,
                    weaponId: shootData.weaponId,
                    timestamp: expect.any(Number)
                })
            );
        });
        
        test('should send weapon switch', () => {
            const result = networkManager.sendWeaponSwitch(2);
            
            expect(result).toBe(true);
            expect(mockSocket.emit).toHaveBeenCalledWith('weapon-switch', 2);
        });
        
        test('should return false when not connected', () => {
            networkManager.isConnected = false;
            
            const playerResult = networkManager.sendPlayerUpdate({ position: {}, rotation: {} });
            const shootResult = networkManager.sendPlayerShoot({ origin: {}, direction: {}, weaponId: 1 });
            const weaponResult = networkManager.sendWeaponSwitch(2);
            
            expect(playerResult).toBe(false);
            expect(shootResult).toBe(false);
            expect(weaponResult).toBe(false);
        });
        
        test('should handle send errors gracefully', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            mockSocket.emit.mockImplementation(() => {
                throw new Error('Send failed');
            });
            
            const result = networkManager.sendPlayerUpdate({ position: {}, rotation: {} });
            
            expect(result).toBe(false);
            expect(consoleSpy).toHaveBeenCalledWith(
                'NetworkManager: Failed to send player update:',
                expect.any(Error)
            );
            
            consoleSpy.mockRestore();
        });
    });
    
    describe('Connection Status', () => {
        test('should return correct connection status', () => {
            networkManager.isConnected = true;
            networkManager.playerId = 'player123';
            networkManager.roomId = 'room456';
            networkManager.reconnectAttempts = 2;
            
            const status = networkManager.getConnectionStatus();
            
            expect(status).toEqual({
                isConnected: true,
                playerId: 'player123',
                roomId: 'room456',
                reconnectAttempts: 2
            });
        });
    });
    
    describe('Disconnection', () => {
        test('should disconnect properly', () => {
            networkManager.connect('TestPlayer');
            networkManager.isConnected = true;
            networkManager.playerId = 'player123';
            networkManager.roomId = 'room456';
            
            networkManager.disconnect();
            
            expect(mockSocket.disconnect).toHaveBeenCalled();
            expect(networkManager.isConnected).toBe(false);
            expect(networkManager.playerId).toBeNull();
            expect(networkManager.roomId).toBeNull();
        });
        
        test('should handle disconnect when socket is null', () => {
            networkManager.socket = null;
            
            expect(() => networkManager.disconnect()).not.toThrow();
        });
    });
    
    describe('Disposal', () => {
        test('should clean up all resources', () => {
            networkManager.connect('TestPlayer');
            
            // Set some callbacks
            networkManager.onConnection(jest.fn());
            networkManager.onPlayerUpdate(jest.fn());
            
            networkManager.dispose();
            
            expect(mockSocket.disconnect).toHaveBeenCalled();
            expect(networkManager.gameStateCallback).toBeNull();
            expect(networkManager.playerUpdateCallback).toBeNull();
            expect(networkManager.connectionCallback).toBeNull();
        });
    });
});