/**
 * Full System Integration Test
 * Tests the complete game system including both client and server components
 */

const { GameServer } = require('../server/game-server');
const { GameRoom } = require('../server/game-room');
const { AIBot } = require('../server/ai-bot');

// Mock Socket.io for testing
const mockSocket = {
  id: 'test-socket-1',
  emit: jest.fn(),
  on: jest.fn(),
  join: jest.fn(),
  leave: jest.fn(),
  disconnect: jest.fn()
};

const mockIO = {
  to: jest.fn().mockReturnThis(),
  emit: jest.fn(),
  sockets: {
    sockets: new Map()
  }
};

describe('Full System Integration Tests', () => {
  let gameServer;
  let gameRoom;

  beforeEach(() => {
    jest.clearAllMocks();
    gameServer = new GameServer();
    gameRoom = new GameRoom('test-room', 8);
  });

  afterEach(() => {
    if (gameServer) {
      gameServer.stop();
    }
  });

  describe('Server Initialization and Basic Functionality', () => {
    test('should initialize game server successfully', () => {
      expect(gameServer).toBeDefined();
      expect(gameServer.rooms).toBeDefined();
      expect(gameServer.players).toBeDefined();
    });

    test('should create and manage game rooms', () => {
      const roomId = gameServer.createRoom('test-room', 4);
      expect(roomId).toBe('test-room');
      expect(gameServer.rooms.has('test-room')).toBe(true);
    });

    test('should handle player connections', () => {
      const playerId = gameServer.handlePlayerJoin(mockSocket, 'TestPlayer');
      expect(playerId).toBeDefined();
      expect(gameServer.players.has(playerId)).toBe(true);
    });
  });

  describe('Multiplayer Game Flow Integration', () => {
    test('should handle complete multiplayer game session', () => {
      // Create room
      const roomId = gameServer.createRoom('mp-test', 4);
      const room = gameServer.rooms.get(roomId);

      // Add players
      const player1Id = gameServer.handlePlayerJoin(mockSocket, 'Player1');
      const player2Id = gameServer.handlePlayerJoin({...mockSocket, id: 'test-socket-2'}, 'Player2');

      room.addPlayer(gameServer.players.get(player1Id));
      room.addPlayer(gameServer.players.get(player2Id));

      expect(room.players.size).toBe(2);

      // Simulate player actions
      room.handlePlayerAction(player1Id, {
        type: 'move',
        position: { x: 10, y: 0, z: 5 }
      });

      room.handlePlayerAction(player2Id, {
        type: 'shoot',
        origin: { x: 0, y: 0, z: 0 },
        direction: { x: 1, y: 0, z: 0 }
      });

      // Update game state
      room.update(16); // 60fps delta

      // Verify game state updates
      const player1 = room.players.get(player1Id);
      const player2 = room.players.get(player2Id);

      expect(player1.position.x).toBe(10);
      expect(player2.lastShotTime).toBeDefined();
    });

    test('should handle player damage and death correctly', () => {
      const roomId = gameServer.createRoom('damage-test', 2);
      const room = gameServer.rooms.get(roomId);

      const player1Id = gameServer.handlePlayerJoin(mockSocket, 'Player1');
      const player2Id = gameServer.handlePlayerJoin({...mockSocket, id: 'test-socket-2'}, 'Player2');

      room.addPlayer(gameServer.players.get(player1Id));
      room.addPlayer(gameServer.players.get(player2Id));

      const player1 = room.players.get(player1Id);
      const player2 = room.players.get(player2Id);

      // Player 2 shoots Player 1
      room.handlePlayerAction(player2Id, {
        type: 'shoot',
        origin: { x: 0, y: 0, z: 0 },
        direction: { x: 1, y: 0, z: 0 },
        targetId: player1Id
      });

      // Apply damage
      player1.takeDamage(100);

      expect(player1.health).toBe(0);
      expect(player1.isAlive).toBe(false);
      expect(player2.kills).toBe(1);
      expect(player1.deaths).toBe(1);
    });
  });

  describe('Single Player Mode Integration', () => {
    test('should handle complete single player game session', () => {
      const roomId = gameServer.createRoom('sp-test', 1);
      const room = gameServer.rooms.get(roomId);

      // Add player
      const playerId = gameServer.handlePlayerJoin(mockSocket, 'SinglePlayer');
      room.addPlayer(gameServer.players.get(playerId));

      // Add AI bots
      const bot1 = new AIBot('bot-1', 'medium');
      const bot2 = new AIBot('bot-2', 'easy');
      
      room.addBot(bot1);
      room.addBot(bot2);

      expect(room.bots.size).toBe(2);

      // Simulate game loop
      for (let i = 0; i < 10; i++) {
        room.update(16);
      }

      // Verify bots are active
      expect(bot1.isActive).toBe(true);
      expect(bot2.isActive).toBe(true);
    });

    test('should handle bot AI behavior correctly', () => {
      const bot = new AIBot('test-bot', 'hard');
      const player = {
        id: 'player-1',
        position: { x: 10, y: 0, z: 10 },
        isAlive: true
      };

      bot.setTarget(player);
      bot.update(16);

      expect(bot.target).toBe(player);
      expect(bot.state).toBe('pursuing');
    });
  });

  describe('Weapon System Integration', () => {
    test('should handle weapon switching and shooting', () => {
      const roomId = gameServer.createRoom('weapon-test', 2);
      const room = gameServer.rooms.get(roomId);

      const playerId = gameServer.handlePlayerJoin(mockSocket, 'WeaponTester');
      room.addPlayer(gameServer.players.get(playerId));

      const player = room.players.get(playerId);

      // Switch weapon
      room.handlePlayerAction(playerId, {
        type: 'switchWeapon',
        weaponId: 1
      });

      expect(player.currentWeapon).toBe(1);

      // Shoot
      room.handlePlayerAction(playerId, {
        type: 'shoot',
        origin: { x: 0, y: 0, z: 0 },
        direction: { x: 1, y: 0, z: 0 }
      });

      expect(player.ammo[player.currentWeapon]).toBeLessThan(30); // Assuming 30 is max ammo

      // Reload
      room.handlePlayerAction(playerId, {
        type: 'reload'
      });

      // After reload time passes
      setTimeout(() => {
        expect(player.ammo[player.currentWeapon]).toBe(30);
      }, player.weapons[player.currentWeapon].reloadTime);
    });
  });

  describe('Performance and Optimization Integration', () => {
    test('should handle multiple players without performance degradation', () => {
      const roomId = gameServer.createRoom('perf-test', 8);
      const room = gameServer.rooms.get(roomId);

      // Add 8 players
      const players = [];
      for (let i = 0; i < 8; i++) {
        const playerId = gameServer.handlePlayerJoin({...mockSocket, id: `socket-${i}`}, `Player${i}`);
        room.addPlayer(gameServer.players.get(playerId));
        players.push(playerId);
      }

      expect(room.players.size).toBe(8);

      // Simulate high activity
      const startTime = Date.now();
      
      for (let frame = 0; frame < 60; frame++) { // 1 second at 60fps
        players.forEach(playerId => {
          room.handlePlayerAction(playerId, {
            type: 'move',
            position: { x: Math.random() * 100, y: 0, z: Math.random() * 100 }
          });
        });
        room.update(16);
      }

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Should complete 60 frames in reasonable time (less than 2 seconds)
      expect(totalTime).toBeLessThan(2000);
    });

    test('should maintain stable frame rate under load', () => {
      const roomId = gameServer.createRoom('fps-test', 4);
      const room = gameServer.rooms.get(roomId);

      // Add players and bots
      for (let i = 0; i < 4; i++) {
        const playerId = gameServer.handlePlayerJoin({...mockSocket, id: `socket-${i}`}, `Player${i}`);
        room.addPlayer(gameServer.players.get(playerId));
        
        const bot = new AIBot(`bot-${i}`, 'medium');
        room.addBot(bot);
      }

      const frameTimes = [];
      
      for (let i = 0; i < 100; i++) {
        const frameStart = Date.now();
        room.update(16);
        const frameEnd = Date.now();
        frameTimes.push(frameEnd - frameStart);
      }

      const avgFrameTime = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
      
      // Average frame time should be reasonable (less than 10ms)
      expect(avgFrameTime).toBeLessThan(10);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle player disconnection gracefully', () => {
      const roomId = gameServer.createRoom('disconnect-test', 2);
      const room = gameServer.rooms.get(roomId);

      const player1Id = gameServer.handlePlayerJoin(mockSocket, 'Player1');
      const player2Id = gameServer.handlePlayerJoin({...mockSocket, id: 'socket-2'}, 'Player2');

      room.addPlayer(gameServer.players.get(player1Id));
      room.addPlayer(gameServer.players.get(player2Id));

      expect(room.players.size).toBe(2);

      // Simulate disconnection
      gameServer.handlePlayerLeave(player1Id);

      expect(room.players.size).toBe(1);
      expect(room.players.has(player1Id)).toBe(false);
    });

    test('should handle invalid player actions', () => {
      const roomId = gameServer.createRoom('invalid-test', 1);
      const room = gameServer.rooms.get(roomId);

      const playerId = gameServer.handlePlayerJoin(mockSocket, 'TestPlayer');
      room.addPlayer(gameServer.players.get(playerId));

      // Try invalid actions
      expect(() => {
        room.handlePlayerAction(playerId, {
          type: 'invalidAction',
          data: 'malicious'
        });
      }).not.toThrow();

      expect(() => {
        room.handlePlayerAction('nonexistent-player', {
          type: 'move',
          position: { x: 0, y: 0, z: 0 }
        });
      }).not.toThrow();
    });

    test('should handle room capacity limits', () => {
      const roomId = gameServer.createRoom('capacity-test', 2);
      const room = gameServer.rooms.get(roomId);

      // Add 2 players (at capacity)
      const player1Id = gameServer.handlePlayerJoin(mockSocket, 'Player1');
      const player2Id = gameServer.handlePlayerJoin({...mockSocket, id: 'socket-2'}, 'Player2');

      room.addPlayer(gameServer.players.get(player1Id));
      room.addPlayer(gameServer.players.get(player2Id));

      expect(room.players.size).toBe(2);

      // Try to add third player
      const player3Id = gameServer.handlePlayerJoin({...mockSocket, id: 'socket-3'}, 'Player3');
      const result = room.addPlayer(gameServer.players.get(player3Id));

      expect(result).toBe(false); // Should reject
      expect(room.players.size).toBe(2); // Should remain at capacity
    });
  });

  describe('Game State Consistency', () => {
    test('should maintain consistent game state across updates', () => {
      const roomId = gameServer.createRoom('consistency-test', 2);
      const room = gameServer.rooms.get(roomId);

      const player1Id = gameServer.handlePlayerJoin(mockSocket, 'Player1');
      const player2Id = gameServer.handlePlayerJoin({...mockSocket, id: 'socket-2'}, 'Player2');

      room.addPlayer(gameServer.players.get(player1Id));
      room.addPlayer(gameServer.players.get(player2Id));

      const initialState = room.getGameState();
      
      // Perform actions
      room.handlePlayerAction(player1Id, {
        type: 'move',
        position: { x: 5, y: 0, z: 5 }
      });

      room.update(16);
      
      const updatedState = room.getGameState();

      expect(updatedState.players[player1Id].position.x).toBe(5);
      expect(updatedState.timestamp).toBeGreaterThan(initialState.timestamp);
    });
  });
});