// Tests for GameRoom functionality
const GameRoom = require('../game-room');

describe('GameRoom', () => {
    let gameRoom;
    
    beforeEach(() => {
        gameRoom = new GameRoom('test-room', 4);
    });
    
    afterEach(() => {
        if (gameRoom && gameRoom.destroy) {
            gameRoom.destroy();
        }
    });
    
    test('should initialize with correct properties', () => {
        expect(gameRoom.id).toBe('test-room');
        expect(gameRoom.maxPlayers).toBe(4);
        expect(gameRoom.players.size).toBe(0);
        expect(gameRoom.isActive).toBe(true);
    });
    
    test('should add players correctly', () => {
        const player = {
            id: 'player-1',
            name: 'Test Player',
            position: { x: 0, y: 0, z: 0 }
        };
        
        const result = gameRoom.addPlayer(player);
        expect(result).toBe(true);
        expect(gameRoom.players.size).toBe(1);
        expect(gameRoom.getPlayer('player-1')).toBe(player);
    });
    
    test('should reject players when room is full', () => {
        // Fill the room
        for (let i = 0; i < 4; i++) {
            const player = {
                id: `player-${i}`,
                name: `Player ${i}`,
                position: { x: 0, y: 0, z: 0 }
            };
            gameRoom.addPlayer(player);
        }
        
        // Try to add one more
        const extraPlayer = {
            id: 'player-extra',
            name: 'Extra Player',
            position: { x: 0, y: 0, z: 0 }
        };
        
        const result = gameRoom.addPlayer(extraPlayer);
        expect(result).toBe(false);
        expect(gameRoom.players.size).toBe(4);
    });
    
    test('should remove players correctly', () => {
        const player = {
            id: 'player-1',
            name: 'Test Player',
            position: { x: 0, y: 0, z: 0 }
        };
        
        gameRoom.addPlayer(player);
        expect(gameRoom.players.size).toBe(1);
        
        const result = gameRoom.removePlayer('player-1');
        expect(result).toBe(true);
        expect(gameRoom.players.size).toBe(0);
    });
    
    test('should generate spawn positions', () => {
        const spawnPos = gameRoom.getSpawnPosition();
        expect(spawnPos).toHaveProperty('x');
        expect(spawnPos).toHaveProperty('y');
        expect(spawnPos).toHaveProperty('z');
        expect(typeof spawnPos.x).toBe('number');
        expect(typeof spawnPos.y).toBe('number');
        expect(typeof spawnPos.z).toBe('number');
    });
    
    test('should return correct game state', () => {
        const player = {
            id: 'player-1',
            name: 'Test Player',
            position: { x: 0, y: 1, z: 0 },
            health: 100,
            isAlive: true
        };
        
        gameRoom.addPlayer(player);
        const gameState = gameRoom.getGameState();
        
        expect(gameState.roomId).toBe('test-room');
        expect(gameState.players).toHaveLength(1);
        expect(gameState.playerCount).toBe(1);
        expect(gameState.maxPlayers).toBe(4);
    });
    
    test('should handle weapon damage correctly', () => {
        expect(gameRoom.getWeaponDamage(1)).toBe(25); // Assault rifle
        expect(gameRoom.getWeaponDamage(2)).toBe(35); // Pistol
        expect(gameRoom.getWeaponDamage(3)).toBe(75); // Knife
    });
    
    test('should handle ammo types correctly', () => {
        expect(gameRoom.getWeaponAmmoType(1)).toBe('primary');
        expect(gameRoom.getWeaponAmmoType(2)).toBe('secondary');
        expect(gameRoom.getWeaponAmmoType(3)).toBe('melee');
    });
});