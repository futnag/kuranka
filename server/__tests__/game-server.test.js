// Tests for GameServer functionality
const GameServer = require('../game-server');
const GameRoom = require('../game-room');

// Mock Socket.io
const mockIo = {
    on: jest.fn(),
    to: jest.fn(() => ({ emit: jest.fn() })),
    emit: jest.fn()
};

describe('GameServer', () => {
    let gameServer;
    
    beforeEach(() => {
        gameServer = new GameServer(mockIo);
    });
    
    afterEach(() => {
        // Clean up gameServer and all its resources
        if (gameServer && gameServer.destroy) {
            gameServer.destroy();
        }
    });
    
    test('should initialize with default room', () => {
        expect(gameServer.rooms.size).toBe(1);
        expect(gameServer.rooms.has('main-room')).toBe(true);
    });
    
    test('should track player count correctly', () => {
        expect(gameServer.getPlayerCount()).toBe(0);
        
        // Simulate adding a player
        gameServer.players.set('test-player-1', { id: 'test-player-1', name: 'Test Player' });
        expect(gameServer.getPlayerCount()).toBe(1);
    });
    
    test('should create new rooms', () => {
        const newRoom = gameServer.createRoom('test-room', 8);
        expect(newRoom).toBeInstanceOf(GameRoom);
        expect(gameServer.rooms.size).toBe(2);
        expect(gameServer.rooms.has('test-room')).toBe(true);
    });
    
    test('should handle player join correctly', () => {
        const mockSocket = {
            id: 'test-socket-id',
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn(() => ({ emit: jest.fn() }))
        };
        
        const playerData = { name: 'Test Player' };
        gameServer.handlePlayerJoin(mockSocket, playerData);
        
        expect(gameServer.players.has('test-socket-id')).toBe(true);
        expect(mockSocket.join).toHaveBeenCalledWith('main-room');
        expect(mockSocket.emit).toHaveBeenCalledWith('game-joined', expect.any(Object));
    });
    
    test('should handle player disconnect correctly', () => {
        const mockSocket = {
            id: 'test-socket-id',
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn(() => ({ emit: jest.fn() }))
        };
        
        // First join a player
        gameServer.handlePlayerJoin(mockSocket, { name: 'Test Player' });
        expect(gameServer.players.has('test-socket-id')).toBe(true);
        
        // Then disconnect
        gameServer.handlePlayerDisconnect(mockSocket);
        expect(gameServer.players.has('test-socket-id')).toBe(false);
    });
});