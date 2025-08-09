// AI Bot Server Integration Tests
const GameRoom = require('../game-room');
const GameServer = require('../game-server');
const AIBot = require('../ai-bot');

// Mock Socket.io
const mockSocket = {
    id: 'test-socket-1',
    join: jest.fn(),
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
    on: jest.fn()
};

const mockIo = {
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
    on: jest.fn()
};

describe('AI Bot Server Integration', () => {
    let gameRoom;
    let gameServer;
    
    beforeEach(() => {
        gameRoom = new GameRoom('test-room', 16);
        gameServer = new GameServer(mockIo);
        
        // Clear any existing intervals
        if (gameRoom.updateInterval) {
            clearInterval(gameRoom.updateInterval);
            gameRoom.updateInterval = null;
        }
    });
    
    afterEach(() => {
        if (gameRoom) {
            gameRoom.destroy();
        }
        if (gameServer) {
            gameServer.destroy();
        }
    });
    
    describe('GameRoom Bot Integration', () => {
        test('should add bot to room', () => {
            const bot = gameRoom.addBot('medium');
            
            expect(bot).toBeInstanceOf(AIBot);
            expect(gameRoom.bots.has(bot.id)).toBe(true);
            expect(gameRoom.getBotCount()).toBe(1);
        });
        
        test('should not add bot when room is at max capacity', () => {
            // Fill room with max bots
            for (let i = 0; i < gameRoom.maxBots; i++) {
                gameRoom.addBot('medium');
            }
            
            const extraBot = gameRoom.addBot('medium');
            
            expect(extraBot).toBeNull();
            expect(gameRoom.getBotCount()).toBe(gameRoom.maxBots);
        });
        
        test('should remove bot from room', () => {
            const bot = gameRoom.addBot('medium');
            const removed = gameRoom.removeBot(bot.id);
            
            expect(removed).toBe(true);
            expect(gameRoom.bots.has(bot.id)).toBe(false);
            expect(gameRoom.getBotCount()).toBe(0);
        });
        
        test('should update all bots in room', () => {
            const bot1 = gameRoom.addBot('easy');
            const bot2 = gameRoom.addBot('hard');
            
            const updateSpy1 = jest.spyOn(bot1, 'update');
            const updateSpy2 = jest.spyOn(bot2, 'update');
            
            gameRoom.updateBots(0.016);
            
            expect(updateSpy1).toHaveBeenCalledWith(0.016, gameRoom.players, gameRoom);
            expect(updateSpy2).toHaveBeenCalledWith(0.016, gameRoom.players, gameRoom);
        });
        
        test('should handle bot taking damage', () => {
            const bot = gameRoom.addBot('medium');
            const player = {
                id: 'test-player',
                name: 'TestPlayer',
                kills: 0,
                score: 0
            };
            gameRoom.players.set(player.id, player);
            
            const projectile = {
                playerId: player.id,
                damage: 25,
                weapon: 1
            };
            
            gameRoom.handleBotHit(bot.id, projectile);
            
            expect(bot.health).toBe(75);
        });
        
        test('should handle bot death and award kill to player', () => {
            const bot = gameRoom.addBot('medium');
            const player = {
                id: 'test-player',
                name: 'TestPlayer',
                kills: 0,
                score: 0
            };
            gameRoom.players.set(player.id, player);
            
            const projectile = {
                playerId: player.id,
                damage: 150, // Enough to kill
                weapon: 1
            };
            
            gameRoom.handleBotHit(bot.id, projectile);
            
            expect(bot.isAlive).toBe(false);
            expect(player.kills).toBe(1);
            expect(player.score).toBeGreaterThan(0);
        });
        
        test('should respawn bot after death', (done) => {
            const bot = gameRoom.addBot('medium');
            bot.die('killer', 1);
            
            expect(bot.isAlive).toBe(false);
            
            // Respawn should happen after 3 seconds (mocked with shorter timeout)
            setTimeout(() => {
                gameRoom.respawnBot(bot.id);
                expect(bot.isAlive).toBe(true);
                expect(bot.health).toBe(bot.maxHealth);
                done();
            }, 10);
        });
        
        test('should include bots in game state', () => {
            gameRoom.addBot('easy');
            gameRoom.addBot('hard');
            
            const gameState = gameRoom.getGameState();
            
            expect(gameState.bots).toHaveLength(2);
            expect(gameState.botCount).toBe(2);
        });
        
        test('should include bots in leaderboard', () => {
            const bot = gameRoom.addBot('medium');
            bot.kills = 5;
            bot.score = 500;
            
            const player = {
                id: 'test-player',
                name: 'TestPlayer',
                kills: 3,
                deaths: 1,
                score: 300,
                isAlive: true
            };
            gameRoom.players.set(player.id, player);
            
            const leaderboard = gameRoom.getLeaderboard();
            
            expect(leaderboard).toHaveLength(2);
            expect(leaderboard[0].name).toBe(bot.name); // Bot should be first with higher score
            expect(leaderboard[0].isBot).toBe(true);
        });
        
        test('should manage bot spawning for single player mode', () => {
            // Add a human player
            const player = {
                id: 'human-player',
                name: 'HumanPlayer',
                isBot: false
            };
            gameRoom.players.set(player.id, player);
            
            gameRoom.setGameMode('singleplayer');
            
            expect(gameRoom.gameMode).toBe('singleplayer');
            expect(gameRoom.getBotCount()).toBeGreaterThan(0);
        });
        
        test('should determine bot difficulty dynamically', () => {
            const difficulty = gameRoom.determineBotDifficulty();
            
            expect(['easy', 'medium', 'hard']).toContain(difficulty);
        });
    });
    
    describe('GameServer Bot Integration', () => {
        test('should handle single player start request', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            
            gameServer.handleSinglePlayerStart(mockSocket, {});
            
            const room = gameServer.getRoom(gameServer.defaultRoomId);
            expect(room.gameMode).toBe('singleplayer');
            expect(mockSocket.emit).toHaveBeenCalledWith('singleplayer-started', expect.any(Object));
        });
        
        test('should handle add bot request', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            
            gameServer.handleAddBot(mockSocket, { difficulty: 'hard' });
            
            const room = gameServer.getRoom(gameServer.defaultRoomId);
            expect(room.getBotCount()).toBe(1);
            expect(mockSocket.emit).toHaveBeenCalledWith('bot-added', expect.any(Object));
        });
        
        test('should handle remove bot request', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            
            const room = gameServer.getRoom(gameServer.defaultRoomId);
            const bot = room.addBot('medium');
            
            gameServer.handleRemoveBot(mockSocket, bot.id);
            
            expect(room.getBotCount()).toBe(0);
            expect(mockSocket.emit).toHaveBeenCalledWith('bot-removed', expect.any(Object));
        });
        
        test('should handle bot add failure when room is full', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            
            const room = gameServer.getRoom(gameServer.defaultRoomId);
            
            // Fill room with max bots
            for (let i = 0; i < room.maxBots; i++) {
                room.addBot('medium');
            }
            
            gameServer.handleAddBot(mockSocket, { difficulty: 'hard' });
            
            expect(mockSocket.emit).toHaveBeenCalledWith('bot-add-failed', expect.any(Object));
        });
        
        test('should handle bot remove failure when bot not found', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            
            gameServer.handleRemoveBot(mockSocket, 'non-existent-bot');
            
            expect(mockSocket.emit).toHaveBeenCalledWith('bot-remove-failed', expect.any(Object));
        });
    });
    
    describe('Bot Combat Integration', () => {
        test('should handle bot shooting at players', () => {
            const bot = gameRoom.addBot('medium');
            const player = {
                id: 'target-player',
                name: 'TargetPlayer',
                position: { x: 5, y: 1, z: 0 },
                isAlive: true,
                isBot: false
            };
            gameRoom.players.set(player.id, player);
            
            // Mock bot finding and shooting at player
            bot.target = player;
            bot.state = 'attack';
            
            const shootSpy = jest.spyOn(gameRoom, 'handlePlayerShoot');
            bot.shootAtTarget(player, gameRoom);
            
            expect(shootSpy).toHaveBeenCalledWith(
                bot.id,
                expect.objectContaining({
                    origin: bot.position,
                    direction: expect.any(Object),
                    weapon: bot.currentWeapon
                })
            );
        });
        
        test('should handle projectile hits on bots', () => {
            const bot = gameRoom.addBot('medium');
            const projectile = {
                id: 'test-projectile',
                playerId: 'shooter-player',
                position: bot.position, // Same position as bot
                damage: 25,
                weapon: 1
            };
            
            gameRoom.projectiles.set(projectile.id, projectile);
            
            const initialHealth = bot.health;
            gameRoom.checkProjectileHits(projectile);
            
            expect(bot.health).toBe(initialHealth - projectile.damage);
        });
        
        test('should handle bot vs bot combat', () => {
            const bot1 = gameRoom.addBot('medium');
            const bot2 = gameRoom.addBot('hard');
            
            // Position bots close to each other
            bot1.position = { x: 0, y: 1, z: 0 };
            bot2.position = { x: 5, y: 1, z: 0 };
            
            // Bot1 targets Bot2
            bot1.target = bot2;
            bot1.state = 'attack';
            
            const shootSpy = jest.spyOn(gameRoom, 'handlePlayerShoot');
            bot1.shootAtTarget(bot2, gameRoom);
            
            expect(shootSpy).toHaveBeenCalled();
        });
    });
    
    describe('Bot AI Behavior Integration', () => {
        test('should update bot AI states based on player presence', () => {
            const bot = gameRoom.addBot('medium');
            const player = {
                id: 'nearby-player',
                name: 'NearbyPlayer',
                position: { x: 10, y: 1, z: 0 }, // Within detection range
                isAlive: true,
                isBot: false
            };
            gameRoom.players.set(player.id, player);
            
            // Update bot with players present
            bot.update(0.016, gameRoom.players, gameRoom);
            
            expect(bot.target).toBe(player);
            expect(['chase', 'attack']).toContain(bot.state);
        });
        
        test('should handle multiple bots with different behaviors', () => {
            const easyBot = gameRoom.addBot('easy');
            const hardBot = gameRoom.addBot('hard');
            
            const player = {
                id: 'test-player',
                name: 'TestPlayer',
                position: { x: 15, y: 1, z: 0 },
                isAlive: true,
                isBot: false
            };
            gameRoom.players.set(player.id, player);
            
            // Update both bots
            easyBot.update(0.016, gameRoom.players, gameRoom);
            hardBot.update(0.016, gameRoom.players, gameRoom);
            
            // Hard bot should detect player from further away
            expect(hardBot.detectionRange).toBeGreaterThan(easyBot.detectionRange);
            expect(hardBot.accuracy).toBeGreaterThan(easyBot.accuracy);
        });
        
        test('should handle bot pathfinding and movement', () => {
            const bot = gameRoom.addBot('medium');
            const initialPosition = { ...bot.position };
            
            // Set bot to patrol state
            bot.state = 'patrol';
            bot.patrolBehavior(0.1); // 100ms update
            
            // Bot should move towards patrol point
            const moved = (
                bot.position.x !== initialPosition.x ||
                bot.position.z !== initialPosition.z
            );
            expect(moved).toBe(true);
        });
    });
    
    describe('Performance and Scalability', () => {
        test('should handle multiple bots efficiently', () => {
            const botCount = 8;
            const bots = [];
            
            // Add multiple bots
            for (let i = 0; i < botCount; i++) {
                bots.push(gameRoom.addBot('medium'));
            }
            
            expect(gameRoom.getBotCount()).toBe(botCount);
            
            // Update all bots
            const startTime = Date.now();
            gameRoom.updateBots(0.016);
            const endTime = Date.now();
            
            // Should complete quickly (less than 10ms for 8 bots)
            expect(endTime - startTime).toBeLessThan(10);
        });
        
        test('should limit bot count to prevent performance issues', () => {
            const maxBots = gameRoom.maxBots;
            
            // Try to add more than max bots
            for (let i = 0; i < maxBots + 5; i++) {
                gameRoom.addBot('medium');
            }
            
            expect(gameRoom.getBotCount()).toBe(maxBots);
        });
    });
    
    describe('Error Handling', () => {
        test('should handle bot update errors gracefully', () => {
            const bot = gameRoom.addBot('medium');
            
            // Mock an error in bot update
            const originalUpdate = bot.update;
            bot.update = jest.fn().mockImplementation(() => {
                throw new Error('Bot update error');
            });
            
            expect(() => {
                gameRoom.updateBots(0.016);
            }).not.toThrow();
            
            // Restore original method
            bot.update = originalUpdate;
        });
        
        test('should handle invalid bot operations', () => {
            // Try to remove non-existent bot
            const removed = gameRoom.removeBot('non-existent-bot');
            expect(removed).toBe(false);
            
            // Try to respawn non-existent bot
            expect(() => {
                gameRoom.respawnBot('non-existent-bot');
            }).not.toThrow();
        });
        
        test('should handle bot combat with invalid targets', () => {
            const bot = gameRoom.addBot('medium');
            
            // Try to shoot at null target
            expect(() => {
                bot.shootAtTarget(null, gameRoom);
            }).not.toThrow();
            
            // Try to shoot at dead target
            const deadPlayer = {
                id: 'dead-player',
                isAlive: false
            };
            
            expect(() => {
                bot.shootAtTarget(deadPlayer, gameRoom);
            }).not.toThrow();
        });
    });
});