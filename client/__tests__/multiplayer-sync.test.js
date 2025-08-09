// Tests for MultiplayerSync class
import { MultiplayerSync } from '../multiplayer-sync.js';
import { NetworkManager } from '../network-manager.js';
import * as THREE from 'three';

// Mock Three.js scene
const mockScene = {
    add: jest.fn(),
    remove: jest.fn()
};

// Mock NetworkManager
const mockNetworkManager = {
    onPlayerJoined: jest.fn(),
    onPlayerLeft: jest.fn(),
    onPlayerUpdate: jest.fn(),
    onPlayerShoot: jest.fn(),
    onGameStateUpdate: jest.fn(),
    onPlayerDamaged: jest.fn(),
    onPlayerKilled: jest.fn(),
    onPlayerRespawned: jest.fn(),
    sendPlayerUpdate: jest.fn(),
    sendPlayerShoot: jest.fn(),
    getConnectionStatus: jest.fn(() => ({ isConnected: true }))
};

// Mock Physics Manager
const mockPhysicsManager = {
    createCapsuleBody: jest.fn(),
    removeBody: jest.fn()
};

describe('MultiplayerSync', () => {
    let multiplayerSync;
    let mockPlayer;
    
    beforeEach(() => {
        // Reset all mocks
        jest.clearAllMocks();
        
        // Create mock player
        mockPlayer = {
            position: new THREE.Vector3(0, 1, 0),
            rotation: new THREE.Euler(0, 0, 0)
        };
        
        // Create MultiplayerSync instance
        multiplayerSync = new MultiplayerSync(mockNetworkManager, mockScene, mockPhysicsManager);
        multiplayerSync.setLocalPlayer(mockPlayer, 'local-player-id');
    });
    
    afterEach(() => {
        if (multiplayerSync) {
            multiplayerSync.dispose();
        }
    });
    
    describe('Initialization', () => {
        test('should initialize with correct default values', () => {
            expect(multiplayerSync.otherPlayers.size).toBe(0);
            expect(multiplayerSync.playerMeshes.size).toBe(0);
            expect(multiplayerSync.projectiles.size).toBe(0);
            expect(multiplayerSync.localPlayerId).toBe('local-player-id');
        });
        
        test('should setup network event handlers', () => {
            expect(mockNetworkManager.onPlayerJoined).toHaveBeenCalled();
            expect(mockNetworkManager.onPlayerLeft).toHaveBeenCalled();
            expect(mockNetworkManager.onPlayerUpdate).toHaveBeenCalled();
            expect(mockNetworkManager.onPlayerShoot).toHaveBeenCalled();
            expect(mockNetworkManager.onGameStateUpdate).toHaveBeenCalled();
            expect(mockNetworkManager.onPlayerDamaged).toHaveBeenCalled();
            expect(mockNetworkManager.onPlayerKilled).toHaveBeenCalled();
            expect(mockNetworkManager.onPlayerRespawned).toHaveBeenCalled();
        });
    });
    
    describe('Player Management', () => {
        test('should add other player correctly', () => {
            const playerData = {
                id: 'other-player-1',
                name: 'TestPlayer',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1
            };
            
            multiplayerSync.addOtherPlayer(playerData);
            
            expect(multiplayerSync.otherPlayers.has('other-player-1')).toBe(true);
            expect(multiplayerSync.playerMeshes.has('other-player-1')).toBe(true);
            expect(mockScene.add).toHaveBeenCalled();
            
            const storedPlayer = multiplayerSync.otherPlayers.get('other-player-1');
            expect(storedPlayer.name).toBe('TestPlayer');
            expect(storedPlayer.health).toBe(100);
            expect(storedPlayer.isAlive).toBe(true);
        });
        
        test('should not add local player as other player', () => {
            const playerData = {
                id: 'local-player-id',
                name: 'LocalPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            };
            
            multiplayerSync.addOtherPlayer(playerData);
            
            expect(multiplayerSync.otherPlayers.has('local-player-id')).toBe(false);
            expect(multiplayerSync.playerMeshes.has('local-player-id')).toBe(false);
        });
        
        test('should remove other player correctly', () => {
            // First add a player
            const playerData = {
                id: 'other-player-1',
                name: 'TestPlayer',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            };
            
            multiplayerSync.addOtherPlayer(playerData);
            expect(multiplayerSync.otherPlayers.has('other-player-1')).toBe(true);
            
            // Then remove the player
            multiplayerSync.removeOtherPlayer('other-player-1');
            
            expect(multiplayerSync.otherPlayers.has('other-player-1')).toBe(false);
            expect(multiplayerSync.playerMeshes.has('other-player-1')).toBe(false);
            expect(mockScene.remove).toHaveBeenCalled();
        });
        
        test('should update other player data correctly', () => {
            // Add a player first
            const playerData = {
                id: 'other-player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100
            };
            
            multiplayerSync.addOtherPlayer(playerData);
            
            // Update the player
            const updateData = {
                playerId: 'other-player-1',
                position: { x: 10, y: 1, z: 5 },
                rotation: { x: 0, y: Math.PI / 2, z: 0 },
                health: 75,
                isAlive: true,
                currentWeapon: 2
            };
            
            multiplayerSync.updateOtherPlayer(updateData);
            
            const updatedPlayer = multiplayerSync.otherPlayers.get('other-player-1');
            expect(updatedPlayer.position.x).toBe(10);
            expect(updatedPlayer.position.z).toBe(5);
            expect(updatedPlayer.health).toBe(75);
            expect(updatedPlayer.currentWeapon).toBe(2);
        });
        
        test('should not update local player', () => {
            const updateData = {
                playerId: 'local-player-id',
                position: { x: 10, y: 1, z: 5 },
                health: 50
            };
            
            multiplayerSync.updateOtherPlayer(updateData);
            
            // Should not create an entry for local player
            expect(multiplayerSync.otherPlayers.has('local-player-id')).toBe(false);
        });
    });
    
    describe('Projectile Management', () => {
        test('should create projectile correctly', () => {
            const projectileData = {
                id: 'projectile-1',
                playerId: 'other-player-1',
                position: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                speed: 100,
                weapon: 1
            };
            
            multiplayerSync.createProjectile(projectileData);
            
            expect(multiplayerSync.projectiles.has('projectile-1')).toBe(true);
            expect(multiplayerSync.projectileMeshes.has('projectile-1')).toBe(true);
            expect(mockScene.add).toHaveBeenCalled();
            
            const projectile = multiplayerSync.projectiles.get('projectile-1');
            expect(projectile.speed).toBe(100);
            expect(projectile.playerId).toBe('other-player-1');
        });
        
        test('should remove projectile correctly', () => {
            // Create projectile first
            const projectileData = {
                id: 'projectile-1',
                playerId: 'other-player-1',
                position: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                speed: 100
            };
            
            multiplayerSync.createProjectile(projectileData);
            expect(multiplayerSync.projectiles.has('projectile-1')).toBe(true);
            
            // Remove projectile
            multiplayerSync.removeProjectile('projectile-1');
            
            expect(multiplayerSync.projectiles.has('projectile-1')).toBe(false);
            expect(multiplayerSync.projectileMeshes.has('projectile-1')).toBe(false);
            expect(mockScene.remove).toHaveBeenCalled();
        });
        
        test('should update projectile position', () => {
            const projectileData = {
                id: 'projectile-1',
                playerId: 'other-player-1',
                position: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                speed: 100
            };
            
            multiplayerSync.createProjectile(projectileData);
            
            const updatedData = {
                id: 'projectile-1',
                position: { x: 5, y: 1, z: 0 }
            };
            
            multiplayerSync.updateProjectile(updatedData);
            
            const projectile = multiplayerSync.projectiles.get('projectile-1');
            expect(projectile.position.x).toBe(5);
        });
    });
    
    describe('Shooting Events', () => {
        test('should handle other player shoot correctly', () => {
            const shootData = {
                playerId: 'other-player-1',
                projectile: {
                    id: 'projectile-1',
                    playerId: 'other-player-1',
                    position: { x: 0, y: 1, z: 0 },
                    direction: { x: 1, y: 0, z: 0 },
                    speed: 100
                }
            };
            
            multiplayerSync.handleOtherPlayerShoot(shootData);
            
            expect(multiplayerSync.projectiles.has('projectile-1')).toBe(true);
        });
        
        test('should not handle local player shoot', () => {
            const shootData = {
                playerId: 'local-player-id',
                projectile: {
                    id: 'projectile-1',
                    playerId: 'local-player-id',
                    position: { x: 0, y: 1, z: 0 },
                    direction: { x: 1, y: 0, z: 0 },
                    speed: 100
                }
            };
            
            multiplayerSync.handleOtherPlayerShoot(shootData);
            
            expect(multiplayerSync.projectiles.has('projectile-1')).toBe(false);
        });
        
        test('should send local player shoot to network', () => {
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                weaponId: 1
            };
            
            multiplayerSync.handleLocalPlayerShoot(shootData);
            
            expect(mockNetworkManager.sendPlayerShoot).toHaveBeenCalledWith(shootData);
        });
    });
    
    describe('Damage Events', () => {
        test('should handle player damaged event', () => {
            const damageData = {
                playerId: 'other-player-1',
                damage: 25,
                health: 75,
                previousHealth: 100,
                shooterId: 'local-player-id',
                shooterName: 'LocalPlayer'
            };
            
            // Add the player first
            multiplayerSync.addOtherPlayer({
                id: 'other-player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            // Spy on console.log to verify damage handling
            const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
            
            multiplayerSync.handlePlayerDamaged(damageData);
            
            expect(consoleSpy).toHaveBeenCalledWith('Player damaged:', damageData);
            
            consoleSpy.mockRestore();
        });
        
        test('should handle player killed event', () => {
            const killData = {
                victimId: 'other-player-1',
                killerId: 'other-player-2',
                weapon: 1,
                killerName: 'Killer',
                victimName: 'Victim'
            };
            
            // Add the victim player first
            multiplayerSync.addOtherPlayer({
                id: 'other-player-1',
                name: 'Victim',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            multiplayerSync.handlePlayerKilled(killData);
            
            const playerMesh = multiplayerSync.playerMeshes.get('other-player-1');
            expect(playerMesh.visible).toBe(false);
        });
        
        test('should handle player respawned event', () => {
            const respawnData = {
                playerId: 'other-player-1',
                position: { x: 10, y: 1, z: 10 },
                health: 100,
                ammo: { primary: 30, secondary: 12, melee: 1 }
            };
            
            // Add the player first
            multiplayerSync.addOtherPlayer({
                id: 'other-player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            // Set player as dead first
            const playerMesh = multiplayerSync.playerMeshes.get('other-player-1');
            playerMesh.visible = false;
            
            multiplayerSync.handlePlayerRespawned(respawnData);
            
            expect(playerMesh.visible).toBe(true);
            expect(playerMesh.position.x).toBe(10);
            expect(playerMesh.position.z).toBe(10);
            
            const player = multiplayerSync.otherPlayers.get('other-player-1');
            expect(player.health).toBe(100);
            expect(player.isAlive).toBe(true);
        });
    });
    
    describe('Game State Updates', () => {
        test('should update game state correctly', () => {
            const gameState = {
                roomId: 'test-room',
                gameMode: 'deathmatch',
                players: [
                    {
                        id: 'other-player-1',
                        name: 'Player1',
                        position: { x: 5, y: 1, z: 0 },
                        rotation: { x: 0, y: 0, z: 0 },
                        health: 80,
                        isAlive: true,
                        currentWeapon: 2
                    }
                ],
                projectiles: [
                    {
                        id: 'projectile-1',
                        playerId: 'other-player-1',
                        position: { x: 3, y: 1, z: 0 },
                        direction: { x: 1, y: 0, z: 0 },
                        speed: 100
                    }
                ]
            };
            
            multiplayerSync.updateGameState(gameState);
            
            expect(multiplayerSync.gameState.roomId).toBe('test-room');
            expect(multiplayerSync.gameState.gameMode).toBe('deathmatch');
        });
        
        test('should not update local player from game state', () => {
            const gameState = {
                players: [
                    {
                        id: 'local-player-id',
                        position: { x: 100, y: 1, z: 100 },
                        health: 50
                    }
                ]
            };
            
            multiplayerSync.updateGameState(gameState);
            
            // Local player should not be added to other players
            expect(multiplayerSync.otherPlayers.has('local-player-id')).toBe(false);
        });
    });
    
    describe('Network Updates', () => {
        test('should send local player updates', () => {
            // Mock connected status
            mockNetworkManager.getConnectionStatus.mockReturnValue({ isConnected: true });
            
            multiplayerSync.sendLocalPlayerUpdate();
            
            expect(mockNetworkManager.sendPlayerUpdate).toHaveBeenCalledWith({
                position: {
                    x: mockPlayer.position.x,
                    y: mockPlayer.position.y,
                    z: mockPlayer.position.z
                },
                rotation: {
                    x: mockPlayer.rotation.x,
                    y: mockPlayer.rotation.y,
                    z: mockPlayer.rotation.z
                }
            });
        });
        
        test('should not send updates when disconnected', () => {
            // Mock disconnected status
            mockNetworkManager.getConnectionStatus.mockReturnValue({ isConnected: false });
            
            multiplayerSync.sendLocalPlayerUpdate();
            
            expect(mockNetworkManager.sendPlayerUpdate).not.toHaveBeenCalled();
        });
    });
    
    describe('Utility Methods', () => {
        test('should return other players array', () => {
            // Add some players
            multiplayerSync.addOtherPlayer({
                id: 'player-1',
                name: 'Player1',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            multiplayerSync.addOtherPlayer({
                id: 'player-2',
                name: 'Player2',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            const otherPlayers = multiplayerSync.getOtherPlayers();
            expect(otherPlayers).toHaveLength(2);
            expect(otherPlayers[0].name).toBe('Player1');
            expect(otherPlayers[1].name).toBe('Player2');
        });
        
        test('should return other player meshes array', () => {
            // Add some players
            multiplayerSync.addOtherPlayer({
                id: 'player-1',
                name: 'Player1',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            const meshes = multiplayerSync.getOtherPlayerMeshes();
            expect(meshes).toHaveLength(1);
            expect(meshes[0]).toBeInstanceOf(THREE.Mesh);
        });
    });
    
    describe('Cleanup', () => {
        test('should dispose resources correctly', () => {
            // Add some players and projectiles
            multiplayerSync.addOtherPlayer({
                id: 'player-1',
                name: 'Player1',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            multiplayerSync.createProjectile({
                id: 'projectile-1',
                playerId: 'player-1',
                position: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                speed: 100
            });
            
            expect(multiplayerSync.otherPlayers.size).toBe(1);
            expect(multiplayerSync.projectiles.size).toBe(1);
            
            multiplayerSync.dispose();
            
            expect(multiplayerSync.otherPlayers.size).toBe(0);
            expect(multiplayerSync.playerMeshes.size).toBe(0);
            expect(multiplayerSync.projectiles.size).toBe(0);
            expect(multiplayerSync.projectileMeshes.size).toBe(0);
        });
    });
});