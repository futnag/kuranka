// Basic Network Communication Test
import { NetworkManager } from '../network-manager.js';

// Simple mock for socket.io-client
const mockSocket = {
    emit: jest.fn(),
    on: jest.fn(),
    disconnect: jest.fn(),
    connected: false
};

jest.mock('socket.io-client', () => ({
    io: jest.fn(() => mockSocket)
}));

// Mock window.location
Object.defineProperty(window, 'location', {
    value: { origin: 'http://localhost:8080' },
    writable: true
});

describe('Network Basic Functionality', () => {
    let networkManager;
    
    beforeEach(() => {
        jest.clearAllMocks();
        networkManager = new NetworkManager();
    });
    
    afterEach(() => {
        if (networkManager) {
            networkManager.dispose();
        }
    });
    
    test('should create NetworkManager instance', () => {
        expect(networkManager).toBeDefined();
        expect(networkManager.isConnected).toBe(false);
        expect(networkManager.socket).toBeNull();
    });
    
    test('should attempt connection when connect is called', () => {
        const { io } = require('socket.io-client');
        
        networkManager.connect('TestPlayer');
        
        expect(io).toHaveBeenCalled();
        expect(mockSocket.emit).toHaveBeenCalledWith('join-game', 
            expect.objectContaining({
                name: 'TestPlayer'
            })
        );
    });
    
    test('should return false when sending data while disconnected', () => {
        const playerData = {
            position: { x: 1, y: 2, z: 3 },
            rotation: { x: 0, y: 1.5, z: 0 }
        };
        
        const result = networkManager.sendPlayerUpdate(playerData);
        expect(result).toBe(false);
    });
    
    test('should clean up on dispose', () => {
        networkManager.connect('TestPlayer');
        networkManager.dispose();
        
        expect(networkManager.socket).toBeNull();
        expect(networkManager.isConnected).toBe(false);
    });
});