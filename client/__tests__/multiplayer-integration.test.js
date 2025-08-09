// Integration tests for multiplayer synchronization
import { MultiplayerSync } from '../multiplayer-sync.js';
import { NetworkManager } from '../network-manager.js';
import * as THREE from 'three';

// Mock Three.js scene
const mockScene = {
    add: jest.fn(),
    remove: jest.fn()
};

describe('Multiplayer Integration Tests', () => {
    let multiplayerSync;
    let networkManager;
    let mockPlayer;
    
    beforeEach(() => {
        jest.clearAllMocks();
        
        // Create real NetworkManager instance for integration testing
        networkManager = new NetworkManager();
        
        // Mock socket connection
        networkManager.socket = {
            emit: jest.fn(),
            on: jest.fn(),
            disconnect: jest.fn()
        };
        networkManager.isConnected = true;
        
        // Create mock player
        mockPlayer = {
            position: new THREE.Vector3(0, 1, 0),
            rotation: new THREE.Euler(0, 0, 0)
        };
        
        // Create MultiplayerSync instance
        multiplayerSync = new MultiplayerSync(networkManager, mockScene);
        multiplayerSync.setLocalPlayer(mockPlayer, 'local-player-id');
    });
    
    afterEach(() => {
        if (multiplayerSync) {
            multiplayerSync.dispose();
        }
        if (networkManager) {
            networkManager.dispose();
        }
    });
    
    describe('Complete Player Lifecycle', () => {
        test('should handle complete player join-update-leave cycle', () => {
            // Simulate player joining
            const playerData = {
                id: 'test-player',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1
            };
            
            multiplayerSync.addOtherPlayer(playerData);
            
            expect(multiplayerSync.otherPlayers.has('test-player')).toBe(true);
            expect(multiplayerSync.playerMeshes.has('test-player')).toBe(true);
            expect(mockScene.add).toHaveBeenCalled();
            
            // Simulate player updates
            const updateData = {
                playerId: 'test-player',
                position: { x: 10, y: 1, z: 5 },
                rotation: { x: 0, y: Math.PI / 2, z: 0 },
                health: 85
            };
            
            multiplayerSync.updateOtherPlayer(updateData);
            
            const updatedPlayer = multiplayerSync.otherPlayers.get('test-player');
            expect(updatedPlayer.position.x).toBe(10);
            expect(updatedPlayer.health).toBe(85);
            
            // Simulate player leaving
            multiplayerSync.removeOtherPlayer('test-player');
            
            expect(multiplayerSync.otherPlayers.has('test-player')).toBe(false);
            expect(multiplayerSync.playerMeshes.has('test-player')).toBe(false);
            expect(mockScene.remove).toHaveBeenCalled();
        });
    });
});