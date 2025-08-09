// Server-side Score System Tests
const GameRoom = require('../game-room.js');

describe('Server Score System', () => {
    let gameRoom;
    
    beforeEach(() => {
        gameRoom = new GameRoom('test-room', 8);
        
        // Add test players
        gameRoom.addPlayer({
            id: 'player1',
            name: 'Player 1',
            position: { x: 0, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0 }
        });
        
        gameRoom.addPlayer({
            id: 'player2',
            name: 'Player 2',
            position: { x: 10, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0 }
        });
        
        gameRoom.addPlayer({
            id: 'player3',
            name: 'Player 3',
            position: { x: -10, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0 }
        });
    });
    
    afterEach(() => {
        if (gameRoom) {
            gameRoom.destroy();
        }
    });
    
    describe('Kill Score Calculation', () => {
        test('should calculate assault rifle kill score correctly', () => {
            const score = gameRoom.calculateKillScore(1, false);
            expect(score).toBe(100);
        });
        
        test('should calculate pistol kill score correctly', () => {
            const score = gameRoom.calculateKillScore(2, false);
            expect(score).toBe(120);
        });
        
        test('should calculate knife kill score correctly', () => {
            const score = gameRoom.calculateKillScore(3, false);
            expect(score).toBe(150);
        });
        
        test('should add headshot bonus correctly', () => {
            const normalScore = gameRoom.calculateKillScore(1, false);
            const headshotScore = gameRoom.calculateKillScore(1, true);
            expect(headshotScore).toBe(normalScore + 50);
        });
        
        test('should handle unknown weapon ID', () => {
            const score = gameRoom.calculateKillScore(999, false);
            expect(score).toBe(100); // Should default to base score
        });
    });
    
    describe('Assist Score Calculation', () => {
        test('should calculate assist scores correctly', () => {
            const victim = gameRoom.getPlayer('player2');
            victim.damageDealtBy = new Map();
            victim.damageDealtBy.set('player1', 60); // Killer
            victim.damageDealtBy.set('player3', 40); // Assister
            
            const assistData = gameRoom.calculateAssistScores('player2', 'player1');
            
            expect(assistData).toHaveLength(1);
            expect(assistData[0]).toEqual({
                assisterId: 'player3',
                assisterName: 'Player 3',
                damageDealt: 40,
                scoreGained: 20, // 40 * 0.5
                assisterTotalScore: 20
            });
        });
        
        test('should not award assist to killer', () => {
            const victim = gameRoom.getPlayer('player2');
            victim.damageDealtBy = new Map();
            victim.damageDealtBy.set('player1', 100); // Killer only
            
            const assistData = gameRoom.calculateAssistScores('player2', 'player1');
            
            expect(assistData).toHaveLength(0);
        });
        
        test('should handle multiple assisters', () => {
            const victim = gameRoom.getPlayer('player2');
            victim.damageDealtBy = new Map();
            victim.damageDealtBy.set('player1', 30); // Killer
            victim.damageDealtBy.set('player3', 50); // Assister 1
            
            // Add another player for testing
            gameRoom.addPlayer({
                id: 'player4',
                name: 'Player 4',
                position: { x: 5, y: 1, z: 5 },
                rotation: { x: 0, y: 0, z: 0 }
            });
            
            victim.damageDealtBy.set('player4', 20); // Assister 2
            
            const assistData = gameRoom.calculateAssistScores('player2', 'player1');
            
            expect(assistData).toHaveLength(2);
            
            const assist1 = assistData.find(a => a.assisterId === 'player3');
            const assist2 = assistData.find(a => a.assisterId === 'player4');
            
            expect(assist1.scoreGained).toBe(25); // 50 * 0.5
            expect(assist2.scoreGained).toBe(10); // 20 * 0.5
        });
    });
    
    describe('Player Damage and Kill Handling', () => {
        test('should award kill score on player death', () => {
            const attacker = gameRoom.getPlayer('player1');
            const victim = gameRoom.getPlayer('player2');
            
            const initialScore = attacker.score;
            const initialKills = attacker.kills;
            
            // Simulate damage that kills the player
            gameRoom.handlePlayerDamage('player1', {
                victimId: 'player2',
                damage: 100,
                weapon: 1,
                isHeadshot: false
            });
            
            expect(attacker.score).toBe(initialScore + 100);
            expect(attacker.kills).toBe(initialKills + 1);
            expect(victim.isAlive).toBe(false);
            expect(victim.deaths).toBe(1);
        });
        
        test('should award headshot bonus', () => {
            const attacker = gameRoom.getPlayer('player1');
            const initialScore = attacker.score;
            
            gameRoom.handlePlayerDamage('player1', {
                victimId: 'player2',
                damage: 100,
                weapon: 1,
                isHeadshot: true
            });
            
            expect(attacker.score).toBe(initialScore + 150); // 100 base + 50 headshot
        });
        
        test('should award assist scores', () => {
            const killer = gameRoom.getPlayer('player1');
            const assister = gameRoom.getPlayer('player3');
            const victim = gameRoom.getPlayer('player2');
            
            // Assister damages victim first
            gameRoom.handlePlayerDamage('player3', {
                victimId: 'player2',
                damage: 60,
                weapon: 1
            });
            
            const assisterInitialScore = assister.score;
            
            // Killer finishes victim
            gameRoom.handlePlayerDamage('player1', {
                victimId: 'player2',
                damage: 40,
                weapon: 1
            });
            
            expect(assister.score).toBe(assisterInitialScore + 30); // 60 * 0.5
            expect(victim.isAlive).toBe(false);
        });
        
        test('should track damage dealt correctly', () => {
            const victim = gameRoom.getPlayer('player2');
            
            gameRoom.handlePlayerDamage('player1', {
                victimId: 'player2',
                damage: 30,
                weapon: 1
            });
            
            expect(victim.damageDealtBy).toBeDefined();
            expect(victim.damageDealtBy.get('player1')).toBe(30);
            
            // Additional damage from same player
            gameRoom.handlePlayerDamage('player1', {
                victimId: 'player2',
                damage: 20,
                weapon: 1
            });
            
            expect(victim.damageDealtBy.get('player1')).toBe(50);
        });
        
        test('should clear damage tracking on death', () => {
            const victim = gameRoom.getPlayer('player2');
            
            // Deal some damage first
            gameRoom.handlePlayerDamage('player1', {
                victimId: 'player2',
                damage: 50,
                weapon: 1
            });
            
            expect(victim.damageDealtBy.get('player1')).toBe(50);
            
            // Kill the player
            gameRoom.handlePlayerDamage('player1', {
                victimId: 'player2',
                damage: 50,
                weapon: 1
            });
            
            expect(victim.damageDealtBy.size).toBe(0);
        });
    });
    
    describe('Leaderboard System', () => {
        test('should generate leaderboard sorted by score', () => {
            // Set up player scores
            const player1 = gameRoom.getPlayer('player1');
            const player2 = gameRoom.getPlayer('player2');
            const player3 = gameRoom.getPlayer('player3');
            
            player1.score = 500;
            player1.kills = 5;
            player1.deaths = 1;
            
            player2.score = 300;
            player2.kills = 3;
            player2.deaths = 2;
            
            player3.score = 800;
            player3.kills = 8;
            player3.deaths = 0;
            
            const leaderboard = gameRoom.getLeaderboard();
            
            expect(leaderboard).toHaveLength(3);
            expect(leaderboard[0].id).toBe('player3'); // Highest score
            expect(leaderboard[0].rank).toBe(1);
            expect(leaderboard[0].score).toBe(800);
            expect(leaderboard[0].kdr).toBe('8.00');
            
            expect(leaderboard[1].id).toBe('player1');
            expect(leaderboard[1].rank).toBe(2);
            
            expect(leaderboard[2].id).toBe('player2');
            expect(leaderboard[2].rank).toBe(3);
        });
        
        test('should sort by kills when scores are equal', () => {
            const player1 = gameRoom.getPlayer('player1');
            const player2 = gameRoom.getPlayer('player2');
            
            player1.score = 500;
            player1.kills = 3;
            player1.deaths = 1;
            
            player2.score = 500; // Same score
            player2.kills = 5; // More kills
            player2.deaths = 2;
            
            const leaderboard = gameRoom.getLeaderboard();
            
            expect(leaderboard[0].id).toBe('player2'); // More kills
            expect(leaderboard[1].id).toBe('player1');
        });
        
        test('should sort by deaths when scores and kills are equal', () => {
            const player1 = gameRoom.getPlayer('player1');
            const player2 = gameRoom.getPlayer('player2');
            
            player1.score = 500;
            player1.kills = 5;
            player1.deaths = 3; // More deaths
            
            player2.score = 500; // Same score
            player2.kills = 5; // Same kills
            player2.deaths = 1; // Fewer deaths
            
            const leaderboard = gameRoom.getLeaderboard();
            
            expect(leaderboard[0].id).toBe('player2'); // Fewer deaths
            expect(leaderboard[1].id).toBe('player1');
        });
        
        test('should calculate K/D ratio correctly', () => {
            const player1 = gameRoom.getPlayer('player1');
            
            player1.kills = 10;
            player1.deaths = 2;
            
            const leaderboard = gameRoom.getLeaderboard();
            const playerEntry = leaderboard.find(p => p.id === 'player1');
            
            expect(playerEntry.kdr).toBe('5.00');
        });
        
        test('should handle zero deaths in K/D ratio', () => {
            const player1 = gameRoom.getPlayer('player1');
            
            player1.kills = 5;
            player1.deaths = 0;
            
            const leaderboard = gameRoom.getLeaderboard();
            const playerEntry = leaderboard.find(p => p.id === 'player1');
            
            expect(playerEntry.kdr).toBe('5.00');
        });
        
        test('should get top players correctly', () => {
            // Add more players to test limit (room max is 8 players)
            for (let i = 4; i <= 8; i++) {
                gameRoom.addPlayer({
                    id: `player${i}`,
                    name: `Player ${i}`,
                    position: { x: i, y: 1, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 }
                });
            }
            
            // Set scores for all players including the original 3
            for (let i = 1; i <= 8; i++) {
                const player = gameRoom.getPlayer(`player${i}`);
                if (player) {
                    player.score = i * 100;
                    player.kills = i;
                    player.deaths = 1;
                }
            }
            
            const topPlayers = gameRoom.getTopPlayers(3);
            
            expect(topPlayers).toHaveLength(3);
            expect(topPlayers[0].score).toBe(800); // player8
            expect(topPlayers[1].score).toBe(700); // player7
            expect(topPlayers[2].score).toBe(600); // player6
        });
    });
    
    describe('Game State with Leaderboard', () => {
        test('should include leaderboard in game state', () => {
            const player1 = gameRoom.getPlayer('player1');
            player1.score = 200;
            player1.kills = 2;
            player1.deaths = 1;
            
            const gameState = gameRoom.getGameState();
            
            expect(gameState.leaderboard).toBeDefined();
            expect(gameState.leaderboard).toHaveLength(3);
            expect(gameState.leaderboard[0]).toHaveProperty('rank');
            expect(gameState.leaderboard[0]).toHaveProperty('score');
            expect(gameState.leaderboard[0]).toHaveProperty('kills');
            expect(gameState.leaderboard[0]).toHaveProperty('deaths');
            expect(gameState.leaderboard[0]).toHaveProperty('kdr');
        });
    });
});