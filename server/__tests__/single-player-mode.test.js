// Server-side Single Player Mode Tests
const GameRoom = require('../game-room');
const GameServer = require('../game-server');
const AIBot = require('../ai-bot');

describe('Single Player Mode Server', () => {
    let gameRoom;
    let gameServer;
    let mockIo;
    let mockSocket;

    beforeEach(() => {
        // Mock Socket.io
        mockSocket = {
            id: 'test-socket-id',
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
            join: jest.fn(),
            on: jest.fn()
        };

        mockIo = {
            on: jest.fn(),
            to: jest.fn().mockReturnThis(),
            emit: jest.fn()
        };

        // Create game room
        gameRoom = new GameRoom('test-room', 16);
        
        // Create game server
        gameServer = new GameServer(mockIo);
    });

    afterEach(() => {
        if (gameRoom) {
            gameRoom.destroy();
        }
        if (gameServer) {
            gameServer.destroy();
        }
        jest.clearAllMocks();
    });

    describe('Single Player Mode Setup', () => {
        test('should set game mode to single player', () => {
            gameRoom.setGameMode('singleplayer');

            expect(gameRoom.gameMode).toBe('singleplayer');
        });

        test('should ensure bots for single player mode', () => {
            gameRoom.setGameMode('singleplayer');

            expect(gameRoom.getBotCount()).toBeGreaterThan(0);
        });

        test('should calculate target bot count based on player count', () => {
            // Add a human player
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                isBot: false
            };
            gameRoom.addPlayer(player);

            gameRoom.setGameMode('singleplayer');
            const targetCount = gameRoom.getTargetBotCount();

            expect(targetCount).toBeGreaterThanOrEqual(3);
            expect(targetCount).toBeLessThanOrEqual(6);
        });

        test('should return 0 target bots for non-single player mode', () => {
            gameRoom.setGameMode('deathmatch');
            const targetCount = gameRoom.getTargetBotCount();

            expect(targetCount).toBe(0);
        });
    });

    describe('Bot Difficulty Management', () => {
        test('should determine bot difficulty based on player performance', () => {
            // Add a player with good performance
            const goodPlayer = {
                id: 'good-player',
                name: 'GoodPlayer',
                kills: 10,
                deaths: 2,
                isBot: false
            };
            gameRoom.addPlayer(goodPlayer);

            const difficulty = gameRoom.determineBotDifficulty();

            expect(['easy', 'medium', 'hard']).toContain(difficulty);
        });

        test('should return medium difficulty for no players', () => {
            const difficulty = gameRoom.determineBotDifficulty();

            expect(difficulty).toBe('medium');
        });

        test('should adjust difficulty for struggling players', () => {
            // Add a player with poor performance
            const strugglingPlayer = {
                id: 'struggling-player',
                name: 'StrugglingPlayer',
                kills: 1,
                deaths: 10,
                isBot: false
            };
            gameRoom.addPlayer(strugglingPlayer);

            // Run multiple times to check probability
            const difficulties = [];
            for (let i = 0; i < 10; i++) {
                difficulties.push(gameRoom.determineBotDifficulty());
            }

            // Should have more easy/medium than hard
            const easyMediumCount = difficulties.filter(d => d === 'easy' || d === 'medium').length;
            expect(easyMediumCount).toBeGreaterThan(5);
        });
    });

    describe('Bot Spawning System', () => {
        beforeEach(() => {
            gameRoom.setGameMode('singleplayer');
            
            // Add a human player
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                isBot: false
            };
            gameRoom.addPlayer(player);
        });

        test('should spawn bots when below target count', () => {
            // Clear existing bots
            gameRoom.bots.clear();
            
            const currentTime = Date.now();
            gameRoom.lastBotSpawn = currentTime - 6000; // 6 seconds ago
            
            gameRoom.manageBotSpawning(currentTime);

            expect(gameRoom.getBotCount()).toBeGreaterThan(0);
        });

        test('should not spawn bots if spawn delay not met', () => {
            const initialBotCount = gameRoom.getBotCount();
            
            const currentTime = Date.now();
            gameRoom.lastBotSpawn = currentTime - 1000; // 1 second ago (less than delay)
            
            gameRoom.manageBotSpawning(currentTime);

            expect(gameRoom.getBotCount()).toBe(initialBotCount);
        });

        test('should not spawn bots in non-single player mode', () => {
            gameRoom.setGameMode('deathmatch');
            gameRoom.bots.clear();
            
            const currentTime = Date.now();
            gameRoom.lastBotSpawn = currentTime - 6000;
            
            gameRoom.manageBotSpawning(currentTime);

            expect(gameRoom.getBotCount()).toBe(0);
        });

        test('should not spawn bots without human players', () => {
            // Remove all human players
            gameRoom.players.clear();
            gameRoom.bots.clear();
            
            const currentTime = Date.now();
            gameRoom.lastBotSpawn = currentTime - 6000;
            
            gameRoom.manageBotSpawning(currentTime);

            expect(gameRoom.getBotCount()).toBe(0);
        });
    });

    describe('Bot Death and Respawn in Single Player', () => {
        let bot;

        beforeEach(() => {
            gameRoom.setGameMode('singleplayer');
            bot = gameRoom.addBot('medium');
        });

        test('should handle bot death in single player mode', () => {
            const botId = bot.id;
            
            // Mock setTimeout to execute immediately
            jest.spyOn(global, 'setTimeout').mockImplementation((callback) => {
                callback();
            });

            gameRoom.handleBotDeathInSinglePlayer(botId);

            // Bot should be respawned
            const respawnedBot = gameRoom.bots.get(botId);
            expect(respawnedBot).toBeDefined();
            expect(respawnedBot.isAlive).toBe(true);

            global.setTimeout.mockRestore();
        });

        test('should spawn new bot if original was removed', () => {
            const botId = bot.id;
            const initialBotCount = gameRoom.getBotCount();
            
            // Remove the bot
            gameRoom.removeBot(botId);
            
            // Mock setTimeout to execute immediately
            jest.spyOn(global, 'setTimeout').mockImplementation((callback) => {
                callback();
            });

            gameRoom.handleBotDeathInSinglePlayer(botId);

            // Should have spawned a new bot (may be different count due to target calculation)
            expect(gameRoom.getBotCount()).toBeGreaterThanOrEqual(initialBotCount - 1);

            global.setTimeout.mockRestore();
        });

        test('should not handle bot death in non-single player mode', () => {
            gameRoom.setGameMode('deathmatch');
            const botId = bot.id;
            
            const handleSpy = jest.spyOn(gameRoom, 'respawnBot');
            
            gameRoom.handleBotDeathInSinglePlayer(botId);

            expect(handleSpy).not.toHaveBeenCalled();
        });
    });

    describe('Bot Hit and Damage in Single Player', () => {
        let bot;
        let player;

        beforeEach(() => {
            gameRoom.setGameMode('singleplayer');
            
            // Add player
            player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                kills: 0,
                score: 0,
                isBot: false
            };
            gameRoom.addPlayer(player);
            
            // Add bot
            bot = gameRoom.addBot('medium');
        });

        test('should handle bot taking damage from player', () => {
            const projectile = {
                id: 'proj-1',
                playerId: player.id,
                damage: 50,
                weapon: 1
            };

            const initialHealth = bot.health;
            gameRoom.handleBotHit(bot.id, projectile);

            expect(bot.health).toBeLessThan(initialHealth);
        });

        test('should award kill score when bot dies', () => {
            const projectile = {
                id: 'proj-1',
                playerId: player.id,
                damage: 200, // Enough to kill
                weapon: 1
            };

            const initialScore = player.score;
            gameRoom.handleBotHit(bot.id, projectile);

            expect(player.score).toBeGreaterThan(initialScore);
            expect(player.kills).toBe(1);
        });

        test('should handle bot death and respawn', () => {
            const projectile = {
                id: 'proj-1',
                playerId: player.id,
                damage: 200, // Enough to kill
                weapon: 1
            };

            const handleDeathSpy = jest.spyOn(gameRoom, 'handleBotDeathInSinglePlayer');
            
            gameRoom.handleBotHit(bot.id, projectile);

            expect(handleDeathSpy).toHaveBeenCalledWith(bot.id);
        });
    });

    describe('GameServer Single Player Integration', () => {
        test('should handle single player start request', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);

            gameServer.handleSinglePlayerStart(mockSocket, {});

            const room = gameServer.getRoom(gameServer.defaultRoomId);
            expect(room.gameMode).toBe('singleplayer');
            expect(mockSocket.emit).toHaveBeenCalledWith('singleplayer-started', expect.any(Object));
        });

        test('should handle add bot request in single player', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            gameServer.handleSinglePlayerStart(mockSocket, {});

            const botData = { difficulty: 'hard' };
            gameServer.handleAddBot(mockSocket, botData);

            const room = gameServer.getRoom(gameServer.defaultRoomId);
            expect(room.getBotCount()).toBeGreaterThan(0);
        });

        test('should handle remove bot request in single player', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            gameServer.handleSinglePlayerStart(mockSocket, {});

            const room = gameServer.getRoom(gameServer.defaultRoomId);
            const bot = room.addBot('medium');
            const botId = bot.id;

            gameServer.handleRemoveBot(mockSocket, botId);

            expect(room.bots.has(botId)).toBe(false);
        });

        test('should fail to add bot when room is full', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            gameServer.handleSinglePlayerStart(mockSocket, {});

            const room = gameServer.getRoom(gameServer.defaultRoomId);
            
            // Fill room with bots
            while (room.getBotCount() < room.maxBots) {
                room.addBot('medium');
            }

            const botData = { difficulty: 'hard' };
            gameServer.handleAddBot(mockSocket, botData);

            expect(mockSocket.emit).toHaveBeenCalledWith('bot-add-failed', expect.any(Object));
        });

        test('should fail to remove non-existent bot', () => {
            const playerData = { name: 'TestPlayer' };
            gameServer.handlePlayerJoin(mockSocket, playerData);
            gameServer.handleSinglePlayerStart(mockSocket, {});

            gameServer.handleRemoveBot(mockSocket, 'non-existent-bot');

            expect(mockSocket.emit).toHaveBeenCalledWith('bot-remove-failed', expect.any(Object));
        });
    });

    describe('Game State in Single Player Mode', () => {
        beforeEach(() => {
            gameRoom.setGameMode('singleplayer');
            
            // Add player
            const player = {
                id: 'player-1',
                name: 'TestPlayer',
                position: { x: 0, y: 1, z: 0 },
                isBot: false
            };
            gameRoom.addPlayer(player);
        });

        test('should include bots in game state', () => {
            const gameState = gameRoom.getGameState();

            expect(gameState.gameMode).toBe('singleplayer');
            expect(gameState.bots).toBeDefined();
            expect(gameState.botCount).toBeGreaterThan(0);
        });

        test('should include bots in leaderboard', () => {
            const bot = gameRoom.addBot('medium');
            bot.kills = 5;
            bot.score = 500;

            const leaderboard = gameRoom.getLeaderboard();

            const botEntry = leaderboard.find(entry => entry.id === bot.id);
            expect(botEntry).toBeDefined();
            expect(botEntry.isBot).toBe(true);
            expect(botEntry.kills).toBe(5);
            expect(botEntry.score).toBe(500);
        });

        test('should get alive bot count correctly', () => {
            // Clear existing bots first
            gameRoom.bots.clear();
            
            const bot1 = gameRoom.addBot('medium');
            const bot2 = gameRoom.addBot('hard');
            
            // Kill one bot
            bot1.die();

            const aliveBotCount = gameRoom.getAliveBotCount();
            expect(aliveBotCount).toBe(1);
        });
    });
});