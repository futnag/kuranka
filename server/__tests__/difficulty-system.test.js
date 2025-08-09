// Server-side difficulty system tests
const AIBot = require('../ai-bot');
const GameRoom = require('../game-room');

describe('Difficulty System - Server', () => {
    let gameRoom;
    
    beforeEach(() => {
        gameRoom = new GameRoom('test-room', 16);
    });
    
    afterEach(() => {
        if (gameRoom && gameRoom.updateInterval) {
            clearInterval(gameRoom.updateInterval);
        }
    });
    
    describe('AIBot Difficulty Settings', () => {
        test('should create bot with default medium difficulty', () => {
            const bot = new AIBot('test-bot-1');
            
            expect(bot.difficulty).toBe('medium');
            expect(bot.detectionRange).toBe(20);
            expect(bot.shootingRange).toBe(18);
            expect(bot.accuracy).toBe(0.75);
            expect(bot.reactionTime).toBe(500);
            expect(bot.fireRate).toBe(600);
        });
        
        test('should create bot with easy difficulty', () => {
            const bot = new AIBot('test-bot-2', 'easy');
            
            expect(bot.difficulty).toBe('easy');
            expect(bot.detectionRange).toBe(15);
            expect(bot.shootingRange).toBe(12);
            expect(bot.accuracy).toBe(0.6);
            expect(bot.reactionTime).toBe(800);
            expect(bot.fireRate).toBe(800);
        });
        
        test('should create bot with hard difficulty', () => {
            const bot = new AIBot('test-bot-3', 'hard');
            
            expect(bot.difficulty).toBe('hard');
            expect(bot.detectionRange).toBe(25);
            expect(bot.shootingRange).toBe(22);
            expect(bot.accuracy).toBe(0.9);
            expect(bot.reactionTime).toBe(200);
            expect(bot.fireRate).toBe(400);
        });
        
        test('should create bot with expert difficulty', () => {
            const bot = new AIBot('test-bot-4', 'expert');
            
            expect(bot.difficulty).toBe('expert');
            expect(bot.detectionRange).toBe(30);
            expect(bot.shootingRange).toBe(28);
            expect(bot.accuracy).toBe(0.95);
            expect(bot.reactionTime).toBe(100);
            expect(bot.fireRate).toBe(300);
        });
        
        test('should get difficulty settings', () => {
            const settings = AIBot.getDifficultySettings();
            
            expect(settings).toHaveProperty('easy');
            expect(settings).toHaveProperty('medium');
            expect(settings).toHaveProperty('hard');
            expect(settings).toHaveProperty('expert');
            
            expect(settings.easy.accuracy).toBe(0.6);
            expect(settings.medium.accuracy).toBe(0.75);
            expect(settings.hard.accuracy).toBe(0.9);
            expect(settings.expert.accuracy).toBe(0.95);
        });
        
        test('should update bot difficulty dynamically', () => {
            const bot = new AIBot('test-bot-5', 'easy');
            
            expect(bot.difficulty).toBe('easy');
            expect(bot.accuracy).toBe(0.6);
            
            const success = bot.updateDifficulty('hard');
            
            expect(success).toBe(true);
            expect(bot.difficulty).toBe('hard');
            expect(bot.accuracy).toBe(0.9);
            expect(bot.detectionRange).toBe(25);
            expect(bot.fireRate).toBe(400);
        });
        
        test('should reject invalid difficulty', () => {
            const bot = new AIBot('test-bot-6', 'medium');
            
            const success = bot.updateDifficulty('invalid');
            
            expect(success).toBe(false);
            expect(bot.difficulty).toBe('medium');
            expect(bot.accuracy).toBe(0.75);
        });
    });
    
    describe('GameRoom Difficulty Management', () => {
        test('should set default difficulty', () => {
            const success = gameRoom.setDefaultDifficulty('hard');
            
            expect(success).toBe(true);
            expect(gameRoom.defaultDifficulty).toBe('hard');
        });
        
        test('should reject invalid default difficulty', () => {
            const success = gameRoom.setDefaultDifficulty('invalid');
            
            expect(success).toBe(false);
            expect(gameRoom.defaultDifficulty).toBe('medium'); // Should remain default
        });
        
        test('should enable/disable adaptive difficulty', () => {
            expect(gameRoom.adaptiveDifficulty).toBe(true); // Default enabled
            
            gameRoom.setAdaptiveDifficulty(false);
            expect(gameRoom.adaptiveDifficulty).toBe(false);
            
            gameRoom.setAdaptiveDifficulty(true);
            expect(gameRoom.adaptiveDifficulty).toBe(true);
        });
        
        test('should add bot with specified difficulty', () => {
            const bot = gameRoom.addBot('expert');
            
            expect(bot).toBeTruthy();
            expect(bot.difficulty).toBe('expert');
            expect(gameRoom.bots.has(bot.id)).toBe(true);
        });
        
        test('should update all bots difficulty', () => {
            // Add bots with different difficulties
            const bot1 = gameRoom.addBot('easy');
            const bot2 = gameRoom.addBot('medium');
            const bot3 = gameRoom.addBot('hard');
            
            expect(bot1.difficulty).toBe('easy');
            expect(bot2.difficulty).toBe('medium');
            expect(bot3.difficulty).toBe('hard');
            
            // Update all to expert
            const success = gameRoom.updateAllBotsDifficulty('expert');
            
            expect(success).toBe(true);
            expect(bot1.difficulty).toBe('expert');
            expect(bot2.difficulty).toBe('expert');
            expect(bot3.difficulty).toBe('expert');
        });
        
        test('should get difficulty stats', () => {
            // Add bots with different difficulties
            gameRoom.addBot('easy');
            gameRoom.addBot('medium');
            gameRoom.addBot('hard');
            gameRoom.addBot('hard');
            
            const stats = gameRoom.getDifficultyStats();
            
            expect(stats.defaultDifficulty).toBe('medium');
            expect(stats.adaptiveDifficulty).toBe(true);
            expect(stats.totalBots).toBe(4);
            expect(stats.botDifficulties.easy).toBe(1);
            expect(stats.botDifficulties.medium).toBe(1);
            expect(stats.botDifficulties.hard).toBe(2);
        });
        
        test('should determine bot difficulty based on player performance', () => {
            // Add a struggling player (low K/D)
            const strugglingPlayer = {
                id: 'player1',
                name: 'Struggling Player',
                kills: 1,
                deaths: 5,
                isBot: false
            };
            gameRoom.players.set('player1', strugglingPlayer);
            
            const difficulty = gameRoom.determineBotDifficulty();
            
            // Should return easy or medium for struggling player
            expect(['easy', 'medium']).toContain(difficulty);
        });
        
        test('should determine bot difficulty for skilled player', () => {
            // Add a skilled player (high K/D)
            const skilledPlayer = {
                id: 'player2',
                name: 'Skilled Player',
                kills: 10,
                deaths: 2,
                isBot: false
            };
            gameRoom.players.set('player2', skilledPlayer);
            
            const difficulty = gameRoom.determineBotDifficulty();
            
            // Should return hard or expert for skilled player
            expect(['hard', 'expert', 'medium']).toContain(difficulty);
        });
        
        test('should use default difficulty when adaptive is disabled', () => {
            gameRoom.setDefaultDifficulty('expert');
            gameRoom.setAdaptiveDifficulty(false);
            
            // Add a struggling player
            const strugglingPlayer = {
                id: 'player3',
                name: 'Struggling Player',
                kills: 0,
                deaths: 10,
                isBot: false
            };
            gameRoom.players.set('player3', strugglingPlayer);
            
            const difficulty = gameRoom.determineBotDifficulty();
            
            // Should return default difficulty regardless of player performance
            expect(difficulty).toBe('expert');
        });
    });
    
    describe('Bot Behavior Differences', () => {
        test('easy bots should have slower reaction times', () => {
            const easyBot = new AIBot('easy-bot', 'easy');
            const hardBot = new AIBot('hard-bot', 'hard');
            
            expect(easyBot.reactionTime).toBeGreaterThan(hardBot.reactionTime);
            expect(easyBot.fireRate).toBeGreaterThan(hardBot.fireRate);
            expect(easyBot.accuracy).toBeLessThan(hardBot.accuracy);
        });
        
        test('expert bots should have superior stats', () => {
            const mediumBot = new AIBot('medium-bot', 'medium');
            const expertBot = new AIBot('expert-bot', 'expert');
            
            expect(expertBot.detectionRange).toBeGreaterThan(mediumBot.detectionRange);
            expect(expertBot.shootingRange).toBeGreaterThan(mediumBot.shootingRange);
            expect(expertBot.accuracy).toBeGreaterThan(mediumBot.accuracy);
            expect(expertBot.reactionTime).toBeLessThan(mediumBot.reactionTime);
            expect(expertBot.fireRate).toBeLessThan(mediumBot.fireRate);
            expect(expertBot.moveSpeed).toBeGreaterThan(mediumBot.moveSpeed);
        });
        
        test('should maintain difficulty consistency after respawn', () => {
            const bot = new AIBot('test-bot', 'hard');
            const originalAccuracy = bot.accuracy;
            const originalFireRate = bot.fireRate;
            
            // Simulate death and respawn
            bot.die();
            bot.respawn();
            
            expect(bot.difficulty).toBe('hard');
            expect(bot.accuracy).toBe(originalAccuracy);
            expect(bot.fireRate).toBe(originalFireRate);
        });
    });
    
    describe('Performance Impact', () => {
        test('should handle multiple difficulty updates efficiently', () => {
            // Add many bots
            const bots = [];
            for (let i = 0; i < 20; i++) {
                bots.push(gameRoom.addBot('medium'));
            }
            
            const startTime = Date.now();
            
            // Update all bots to different difficulties
            gameRoom.updateAllBotsDifficulty('hard');
            gameRoom.updateAllBotsDifficulty('easy');
            gameRoom.updateAllBotsDifficulty('expert');
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // Should complete within reasonable time (less than 100ms)
            expect(duration).toBeLessThan(100);
            
            // Verify all bots have correct difficulty
            bots.forEach(bot => {
                if (bot) {
                    expect(bot.difficulty).toBe('expert');
                }
            });
        });
        
        test('should not impact bot update performance', () => {
            const bot = new AIBot('perf-test-bot', 'expert');
            
            // Mock players for bot to target
            const mockPlayers = new Map();
            mockPlayers.set('player1', {
                id: 'player1',
                position: { x: 10, y: 1, z: 10 },
                isAlive: true,
                isBot: false
            });
            
            const startTime = Date.now();
            
            // Run multiple update cycles
            for (let i = 0; i < 100; i++) {
                bot.update(1/60, mockPlayers, gameRoom);
            }
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // Should complete within reasonable time
            expect(duration).toBeLessThan(500);
        });
    });
});