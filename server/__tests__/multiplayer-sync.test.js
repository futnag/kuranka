// Tests for server-side multiplayer synchronization
const GameServer = require('../game-server');
const GameRoom = require('../game-room');

// Mock Socket.io
const mockSocket = {
    id: 'test-socket-id',
    join: jest.fn(),
    to: jest.fn(() => mockSocket),
    emit: jest.fn(),
    on: jest.fn()
};

const mockIo = {
    on: jest.fn(),
    to: jest.fn(() => mockIo),
    emit: jest.fn()
};

describe('Server Multiplayer Synchronization', () => {
    let gameServer;
    let gameRoom;
    
    beforeEach(() => {
        jest.clearAllMocks();
        gameServer = new GameServer(mockIo);
        gameRoom = new GameRoom('test-room', 8);
    });
    
    afterEach(() => {
        if (gameServer) {
            gameServer.destroy();
        }
        if (gameRoom) {
            gameRoom.destroy();
        }
    });
    
    describe('GameServer Player Management', () => {
        test('should handle player join correctly', () => {
            const playerData = {
                name: 'TestPlayer'
            };
            
            gameServer.handlePlayerJoin(mockSocket, playerData);
            
            expect(gameServer.players.has('test-socket-id')).toBe(true);
            
            const player = gameServer.players.get('test-socket-id');
            expect(player.name).toBe('TestPlayer');
            expect(player.health).toBe(100);
            expect(player.isAlive).toBe(true);
            expect(player.score).toBe(0);
            expect(player.kills).toBe(0);
            expect(player.deaths).toBe(0);
        });
        
        test('should handle player update correctly', () => {
            // Add player first
            gameServer.handlePlayerJoin(mockSocket, { name: 'TestPlayer' });
            
            const updateData = {
                position: { x: 10, y: 2, z: 5 },
                rotation: { x: 0, y: Math.PI / 2, z: 0 }
            };
            
            gameServer.handlePlayerUpdate(mockSocket, updateData);
            
            const player = gameServer.players.get('test-socket-id');
            expect(player.position.x).toBe(10);
            expect(player.position.y).toBe(2);
            expect(player.position.z).toBe(5);
            expect(player.rotation.y).toBe(Math.PI / 2);
        });
        
        test('should handle player shoot correctly', () => {
            // Add player first
            gameServer.handlePlayerJoin(mockSocket, { name: 'TestPlayer' });
            
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                weaponId: 1
            };
            
            gameServer.handlePlayerShoot(mockSocket, shootData);
            
            // Should delegate to room
            const room = gameServer.rooms.get('main-room');
            expect(room).toBeDefined();
        });
        
        test('should handle weapon switch correctly', () => {
            // Add player first
            gameServer.handlePlayerJoin(mockSocket, { name: 'TestPlayer' });
            
            gameServer.handleWeaponSwitch(mockSocket, 2);
            
            const player = gameServer.players.get('test-socket-id');
            expect(player.currentWeapon).toBe(2);
        });
        
        test('should handle player damage correctly', () => {
            // Add player first
            gameServer.handlePlayerJoin(mockSocket, { name: 'TestPlayer' });
            
            const damageData = {
                victimId: 'other-player-id',
                damage: 25,
                weapon: 1
            };
            
            gameServer.handlePlayerDamage(mockSocket, damageData);
            
            // Should delegate to room
            const room = gameServer.rooms.get('main-room');
            expect(room).toBeDefined();
        });
        
        test('should handle player disconnect correctly', () => {
            // Add player first
            gameServer.handlePlayerJoin(mockSocket, { name: 'TestPlayer' });
            expect(gameServer.players.has('test-socket-id')).toBe(true);
            
            gameServer.handlePlayerDisconnect(mockSocket);
            
            expect(gameServer.players.has('test-socket-id')).toBe(false);
        });
    });
    
    describe('GameRoom Player Management', () => {
        test('should add player to room correctly', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true
            };
            
            const result = gameRoom.addPlayer(player);
            
            expect(result).toBe(true);
            expect(gameRoom.players.has('player-1')).toBe(true);
            expect(gameRoom.getPlayerCount()).toBe(1);
        });
        
        test('should not add player when room is full', () => {
            // Fill the room to capacity
            for (let i = 0; i < 8; i++) {
                gameRoom.addPlayer({
                    id: `player-${i}`,
                    name: `Player${i}`,
                    position: { x: 0, y: 1, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 },
                    health: 100,
                    isAlive: true
                });
            }
            
            expect(gameRoom.isFull()).toBe(true);
            
            // Try to add one more player
            const result = gameRoom.addPlayer({
                id: 'player-overflow',
                name: 'OverflowPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true
            });
            
            expect(result).toBe(false);
            expect(gameRoom.players.has('player-overflow')).toBe(false);
        });
        
        test('should remove player from room correctly', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true
            };
            
            gameRoom.addPlayer(player);
            expect(gameRoom.players.has('player-1')).toBe(true);
            
            const result = gameRoom.removePlayer('player-1');
            
            expect(result).toBe(true);
            expect(gameRoom.players.has('player-1')).toBe(false);
            expect(gameRoom.getPlayerCount()).toBe(0);
        });
    });
    
    describe('GameRoom Shooting System', () => {
        test('should handle player shoot correctly', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1,
                ammo: { primary: 30, secondary: 12, melee: 1 }
            };
            
            gameRoom.addPlayer(player);
            
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                weaponId: 1
            };
            
            gameRoom.handlePlayerShoot('player-1', shootData);
            
            // Check that ammo was consumed
            const updatedPlayer = gameRoom.getPlayer('player-1');
            expect(updatedPlayer.ammo.primary).toBe(29);
            
            // Check that projectile was created
            expect(gameRoom.projectiles.size).toBe(1);
        });
        
        test('should not shoot when out of ammo', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1,
                ammo: { primary: 0, secondary: 12, melee: 1 }
            };
            
            gameRoom.addPlayer(player);
            
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                weaponId: 1
            };
            
            gameRoom.handlePlayerShoot('player-1', shootData);
            
            // Should not create projectile
            expect(gameRoom.projectiles.size).toBe(0);
        });
        
        test('should not shoot when player is dead', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 0,
                isAlive: false,
                currentWeapon: 1,
                ammo: { primary: 30, secondary: 12, melee: 1 }
            };
            
            gameRoom.addPlayer(player);
            
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                weaponId: 1
            };
            
            gameRoom.handlePlayerShoot('player-1', shootData);
            
            // Should not create projectile
            expect(gameRoom.projectiles.size).toBe(0);
        });
    });
    
    describe('GameRoom Damage System', () => {
        test('should handle player damage correctly', () => {
            const attacker = {
                id: 'attacker',
                name: 'Attacker',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1,
                kills: 0,
                score: 0
            };
            
            const victim = {
                id: 'victim',
                name: 'Victim',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1,
                deaths: 0
            };
            
            gameRoom.addPlayer(attacker);
            gameRoom.addPlayer(victim);
            
            const damageData = {
                victimId: 'victim',
                damage: 25,
                weapon: 1
            };
            
            gameRoom.handlePlayerDamage('attacker', damageData);
            
            const updatedVictim = gameRoom.getPlayer('victim');
            expect(updatedVictim.health).toBe(75);
            expect(updatedVictim.isAlive).toBe(true);
        });
        
        test('should handle player kill correctly', () => {
            const attacker = {
                id: 'attacker',
                name: 'Attacker',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1,
                kills: 0,
                score: 0
            };
            
            const victim = {
                id: 'victim',
                name: 'Victim',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 25, // Low health
                isAlive: true,
                currentWeapon: 1,
                deaths: 0
            };
            
            gameRoom.addPlayer(attacker);
            gameRoom.addPlayer(victim);
            
            const damageData = {
                victimId: 'victim',
                damage: 30, // Enough to kill
                weapon: 1
            };
            
            gameRoom.handlePlayerDamage('attacker', damageData);
            
            const updatedVictim = gameRoom.getPlayer('victim');
            const updatedAttacker = gameRoom.getPlayer('attacker');
            
            expect(updatedVictim.health).toBe(0);
            expect(updatedVictim.isAlive).toBe(false);
            expect(updatedVictim.deaths).toBe(1);
            expect(updatedAttacker.kills).toBe(1);
            expect(updatedAttacker.score).toBe(100);
        });
        
        test('should not allow self-damage', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1
            };
            
            gameRoom.addPlayer(player);
            
            const damageData = {
                victimId: 'player-1',
                damage: 25,
                weapon: 1
            };
            
            gameRoom.handlePlayerDamage('player-1', damageData);
            
            const updatedPlayer = gameRoom.getPlayer('player-1');
            expect(updatedPlayer.health).toBe(100); // No damage
        });
        
        test('should not damage dead players', () => {
            const attacker = {
                id: 'attacker',
                name: 'Attacker',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1
            };
            
            const victim = {
                id: 'victim',
                name: 'Victim',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 0,
                isAlive: false, // Already dead
                currentWeapon: 1
            };
            
            gameRoom.addPlayer(attacker);
            gameRoom.addPlayer(victim);
            
            const damageData = {
                victimId: 'victim',
                damage: 25,
                weapon: 1
            };
            
            gameRoom.handlePlayerDamage('attacker', damageData);
            
            const updatedVictim = gameRoom.getPlayer('victim');
            expect(updatedVictim.health).toBe(0); // No change
        });
        
        test('should validate damage amount', () => {
            const attacker = {
                id: 'attacker',
                name: 'Attacker',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1
            };
            
            const victim = {
                id: 'victim',
                name: 'Victim',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1
            };
            
            gameRoom.addPlayer(attacker);
            gameRoom.addPlayer(victim);
            
            // Test invalid damage amounts
            const invalidDamageData = [
                { victimId: 'victim', damage: 0, weapon: 1 },
                { victimId: 'victim', damage: -10, weapon: 1 },
                { victimId: 'victim', damage: 150, weapon: 1 },
                { victimId: 'victim', weapon: 1 } // No damage property
            ];
            
            invalidDamageData.forEach(damageData => {
                gameRoom.handlePlayerDamage('attacker', damageData);
                
                const updatedVictim = gameRoom.getPlayer('victim');
                expect(updatedVictim.health).toBe(100); // No damage applied
            });
        });
    });
    
    describe('GameRoom Respawn System', () => {
        test('should respawn player correctly', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 0,
                isAlive: false,
                currentWeapon: 1,
                ammo: { primary: 0, secondary: 0, melee: 1 }
            };
            
            gameRoom.addPlayer(player);
            
            gameRoom.respawnPlayer('player-1');
            
            const respawnedPlayer = gameRoom.getPlayer('player-1');
            expect(respawnedPlayer.health).toBe(100);
            expect(respawnedPlayer.isAlive).toBe(true);
            expect(respawnedPlayer.ammo.primary).toBe(30);
            expect(respawnedPlayer.ammo.secondary).toBe(12);
            expect(respawnedPlayer.ammo.melee).toBe(1);
        });
        
        test('should assign new spawn position on respawn', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 100, y: 1, z: 100 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 0,
                isAlive: false,
                currentWeapon: 1
            };
            
            gameRoom.addPlayer(player);
            
            const originalPosition = { ...player.position };
            
            gameRoom.respawnPlayer('player-1');
            
            const respawnedPlayer = gameRoom.getPlayer('player-1');
            // Position should be different (spawn point)
            expect(respawnedPlayer.position).not.toEqual(originalPosition);
        });
    });
    
    describe('GameRoom Game State', () => {
        test('should return correct game state', () => {
            const player1 = {
                id: 'player-1',
                name: 'Player1',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true
            };
            
            const player2 = {
                id: 'player-2',
                name: 'Player2',
                position: { x: 5, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 75,
                isAlive: true
            };
            
            gameRoom.addPlayer(player1);
            gameRoom.addPlayer(player2);
            
            const gameState = gameRoom.getGameState();
            
            expect(gameState.roomId).toBe('test-room');
            expect(gameState.gameMode).toBe('deathmatch');
            expect(gameState.players).toHaveLength(2);
            expect(gameState.playerCount).toBe(2);
            expect(gameState.maxPlayers).toBe(8);
            
            expect(gameState.players[0].name).toBe('Player1');
            expect(gameState.players[1].name).toBe('Player2');
        });
        
        test('should include projectiles in game state', () => {
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                health: 100,
                isAlive: true,
                currentWeapon: 1,
                ammo: { primary: 30, secondary: 12, melee: 1 }
            };
            
            gameRoom.addPlayer(player);
            
            // Create a projectile
            const shootData = {
                origin: { x: 0, y: 1, z: 0 },
                direction: { x: 1, y: 0, z: 0 },
                weaponId: 1
            };
            
            gameRoom.handlePlayerShoot('player-1', shootData);
            
            const gameState = gameRoom.getGameState();
            
            expect(gameState.projectiles).toHaveLength(1);
            expect(gameState.projectiles[0].playerId).toBe('player-1');
        });
    });
    
    describe('GameRoom Utility Methods', () => {
        test('should check if room is full correctly', () => {
            expect(gameRoom.isFull()).toBe(false);
            expect(gameRoom.isEmpty()).toBe(true);
            
            // Add players to fill the room
            for (let i = 0; i < 8; i++) {
                gameRoom.addPlayer({
                    id: `player-${i}`,
                    name: `Player${i}`,
                    position: { x: 0, y: 1, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 },
                    health: 100,
                    isAlive: true
                });
            }
            
            expect(gameRoom.isFull()).toBe(true);
            expect(gameRoom.isEmpty()).toBe(false);
            expect(gameRoom.getPlayerCount()).toBe(8);
        });
        
        test('should get spawn position correctly', () => {
            const spawnPosition = gameRoom.getSpawnPosition();
            
            expect(spawnPosition).toHaveProperty('x');
            expect(spawnPosition).toHaveProperty('y');
            expect(spawnPosition).toHaveProperty('z');
            expect(spawnPosition.y).toBe(1); // Should be at ground level
        });
        
        test('should get weapon properties correctly', () => {
            expect(gameRoom.getWeaponDamage(1)).toBe(25); // Assault rifle
            expect(gameRoom.getWeaponDamage(2)).toBe(35); // Pistol
            expect(gameRoom.getWeaponDamage(3)).toBe(75); // Knife
            
            expect(gameRoom.getWeaponAmmoType(1)).toBe('primary');
            expect(gameRoom.getWeaponAmmoType(2)).toBe('secondary');
            expect(gameRoom.getWeaponAmmoType(3)).toBe('melee');
            
            expect(gameRoom.getWeaponProjectileSpeed(1)).toBe(100);
            expect(gameRoom.getWeaponProjectileSpeed(2)).toBe(120);
            expect(gameRoom.getWeaponProjectileSpeed(3)).toBe(0); // Melee
        });
    });
});