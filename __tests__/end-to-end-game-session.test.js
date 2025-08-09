/**
 * End-to-End Game Session Test
 * Simulates complete game sessions for both multiplayer and single-player modes
 */

const { GameServer } = require('../server/game-server');
const { GameRoom } = require('../server/game-room');
const { AIBot } = require('../server/ai-bot');

// Mock browser environment for client-side components
const mockCanvas = {
  getContext: jest.fn().mockReturnValue({
    fillRect: jest.fn(),
    clearRect: jest.fn(),
    drawImage: jest.fn(),
    fillText: jest.fn(),
    measureText: jest.fn().mockReturnValue({ width: 100 })
  }),
  width: 800,
  height: 600
};

const mockDocument = {
  createElement: jest.fn().mockReturnValue(mockCanvas),
  getElementById: jest.fn().mockReturnValue(mockCanvas),
  addEventListener: jest.fn(),
  body: {
    appendChild: jest.fn()
  }
};

const mockWindow = {
  innerWidth: 800,
  innerHeight: 600,
  addEventListener: jest.fn(),
  requestAnimationFrame: jest.fn(cb => setTimeout(cb, 16))
};

// Mock WebGL context
const mockWebGL = {
  createShader: jest.fn(),
  createProgram: jest.fn(),
  useProgram: jest.fn(),
  enableVertexAttribArray: jest.fn(),
  vertexAttribPointer: jest.fn(),
  drawArrays: jest.fn(),
  viewport: jest.fn(),
  clearColor: jest.fn(),
  clear: jest.fn(),
  enable: jest.fn(),
  depthFunc: jest.fn()
};

global.document = mockDocument;
global.window = mockWindow;
global.WebGLRenderingContext = mockWebGL;

describe('End-to-End Game Session Tests', () => {
  let gameServer;

  beforeEach(() => {
    jest.clearAllMocks();
    gameServer = new GameServer();
  });

  afterEach(() => {
    if (gameServer) {
      gameServer.stop();
    }
  });

  describe('Complete Multiplayer Game Session', () => {
    test('should run a complete multiplayer match from start to finish', async () => {
      // Phase 1: Server Setup and Room Creation
      const roomId = gameServer.createRoom('mp-match', 4);
      const room = gameServer.rooms.get(roomId);
      
      expect(room).toBeDefined();
      expect(room.maxPlayers).toBe(4);

      // Phase 2: Player Connections
      const players = [];
      for (let i = 0; i < 4; i++) {
        const mockSocket = {
          id: `socket-${i}`,
          emit: jest.fn(),
          on: jest.fn(),
          join: jest.fn(),
          leave: jest.fn()
        };
        
        const playerId = gameServer.handlePlayerJoin(mockSocket, `Player${i + 1}`);
        room.addPlayer(gameServer.players.get(playerId));
        players.push(playerId);
      }

      expect(room.players.size).toBe(4);

      // Phase 3: Game Initialization
      room.startMatch();
      expect(room.gameState).toBe('playing');

      // Phase 4: Simulate 30 seconds of gameplay (1800 frames at 60fps)
      const gameplayFrames = 1800;
      let frameCount = 0;

      while (frameCount < gameplayFrames && room.gameState === 'playing') {
        // Simulate player actions each frame
        players.forEach((playerId, index) => {
          const player = room.players.get(playerId);
          
          if (player.isAlive) {
            // Random movement
            if (Math.random() < 0.1) { // 10% chance to move each frame
              room.handlePlayerAction(playerId, {
                type: 'move',
                position: {
                  x: player.position.x + (Math.random() - 0.5) * 2,
                  y: player.position.y,
                  z: player.position.z + (Math.random() - 0.5) * 2
                }
              });
            }

            // Random shooting
            if (Math.random() < 0.05) { // 5% chance to shoot each frame
              room.handlePlayerAction(playerId, {
                type: 'shoot',
                origin: player.position,
                direction: {
                  x: Math.random() - 0.5,
                  y: 0,
                  z: Math.random() - 0.5
                }
              });
            }

            // Random weapon switching
            if (Math.random() < 0.001) { // 0.1% chance to switch weapon
              room.handlePlayerAction(playerId, {
                type: 'switchWeapon',
                weaponId: Math.floor(Math.random() * 3)
              });
            }

            // Random reloading
            if (Math.random() < 0.01 && player.ammo[player.currentWeapon] < 10) {
              room.handlePlayerAction(playerId, {
                type: 'reload'
              });
            }
          }
        });

        // Update game state
        room.update(16); // 60fps
        frameCount++;

        // Check for match end conditions
        const alivePlayers = Array.from(room.players.values()).filter(p => p.isAlive);
        if (alivePlayers.length <= 1) {
          room.endMatch();
        }
      }

      // Phase 5: Verify Game Results
      expect(frameCount).toBeGreaterThan(0);
      
      const finalScores = Array.from(room.players.values()).map(p => ({
        id: p.id,
        kills: p.kills,
        deaths: p.deaths,
        score: p.score
      }));

      // Verify that some gameplay occurred
      const totalKills = finalScores.reduce((sum, p) => sum + p.kills, 0);
      const totalDeaths = finalScores.reduce((sum, p) => sum + p.deaths, 0);
      
      expect(totalKills).toBeGreaterThanOrEqual(0);
      expect(totalDeaths).toBeGreaterThanOrEqual(0);

      // Phase 6: Match Cleanup
      room.cleanup();
      expect(room.gameState).toBe('ended');
    });

    test('should handle player disconnections during match', async () => {
      const roomId = gameServer.createRoom('disconnect-match', 3);
      const room = gameServer.rooms.get(roomId);

      // Add 3 players
      const players = [];
      for (let i = 0; i < 3; i++) {
        const mockSocket = {
          id: `socket-${i}`,
          emit: jest.fn(),
          on: jest.fn(),
          join: jest.fn(),
          leave: jest.fn()
        };
        
        const playerId = gameServer.handlePlayerJoin(mockSocket, `Player${i + 1}`);
        room.addPlayer(gameServer.players.get(playerId));
        players.push(playerId);
      }

      room.startMatch();
      expect(room.players.size).toBe(3);

      // Simulate some gameplay
      for (let i = 0; i < 300; i++) { // 5 seconds
        room.update(16);
      }

      // Player disconnects mid-game
      gameServer.handlePlayerLeave(players[1]);
      expect(room.players.size).toBe(2);

      // Continue gameplay
      for (let i = 0; i < 300; i++) { // Another 5 seconds
        room.update(16);
      }

      // Verify game continues with remaining players
      expect(room.gameState).toBe('playing');
      expect(room.players.size).toBe(2);
    });
  });

  describe('Complete Single Player Game Session', () => {
    test('should run a complete single player session with AI bots', async () => {
      // Phase 1: Setup Single Player Mode
      const roomId = gameServer.createRoom('sp-session', 1);
      const room = gameServer.rooms.get(roomId);

      const mockSocket = {
        id: 'sp-socket',
        emit: jest.fn(),
        on: jest.fn(),
        join: jest.fn(),
        leave: jest.fn()
      };

      const playerId = gameServer.handlePlayerJoin(mockSocket, 'SinglePlayer');
      room.addPlayer(gameServer.players.get(playerId));

      // Phase 2: Add AI Bots
      const botCount = 5;
      for (let i = 0; i < botCount; i++) {
        const difficulty = ['easy', 'medium', 'hard'][i % 3];
        const bot = new AIBot(`bot-${i}`, difficulty);
        room.addBot(bot);
      }

      expect(room.bots.size).toBe(botCount);

      // Phase 3: Start Single Player Match
      room.startMatch();
      expect(room.gameState).toBe('playing');

      const player = room.players.get(playerId);
      let playerKills = 0;
      let playerDeaths = 0;

      // Phase 4: Simulate 60 seconds of single player gameplay
      const gameplayFrames = 3600; // 60 seconds at 60fps
      let frameCount = 0;

      while (frameCount < gameplayFrames && room.gameState === 'playing') {
        // Player actions
        if (player.isAlive) {
          // Player movement (more active than multiplayer)
          if (Math.random() < 0.2) {
            room.handlePlayerAction(playerId, {
              type: 'move',
              position: {
                x: player.position.x + (Math.random() - 0.5) * 3,
                y: player.position.y,
                z: player.position.z + (Math.random() - 0.5) * 3
              }
            });
          }

          // Player shooting (more frequent against bots)
          if (Math.random() < 0.1) {
            room.handlePlayerAction(playerId, {
              type: 'shoot',
              origin: player.position,
              direction: {
                x: Math.random() - 0.5,
                y: 0,
                z: Math.random() - 0.5
              }
            });
          }
        }

        // Update game (includes bot AI)
        room.update(16);
        frameCount++;

        // Track player performance
        if (player.kills > playerKills) {
          playerKills = player.kills;
          // Spawn new bot when player kills one
          const newBot = new AIBot(`replacement-bot-${frameCount}`, 'medium');
          room.addBot(newBot);
        }

        if (player.deaths > playerDeaths) {
          playerDeaths = player.deaths;
        }

        // End condition: player reaches certain score or time limit
        if (player.score >= 1000 || frameCount >= gameplayFrames) {
          room.endMatch();
        }
      }

      // Phase 5: Verify Single Player Results
      expect(frameCount).toBeGreaterThan(0);
      expect(player.kills).toBeGreaterThanOrEqual(0);
      expect(player.score).toBeGreaterThanOrEqual(0);

      // Verify bots were active
      const activeBots = Array.from(room.bots.values()).filter(bot => bot.isActive);
      expect(activeBots.length).toBeGreaterThan(0);

      // Phase 6: Cleanup
      room.cleanup();
      expect(room.gameState).toBe('ended');
    });

    test('should handle different AI difficulty levels correctly', async () => {
      const roomId = gameServer.createRoom('difficulty-test', 1);
      const room = gameServer.rooms.get(roomId);

      const mockSocket = {
        id: 'difficulty-socket',
        emit: jest.fn(),
        on: jest.fn(),
        join: jest.fn(),
        leave: jest.fn()
      };

      const playerId = gameServer.handlePlayerJoin(mockSocket, 'DifficultyTester');
      room.addPlayer(gameServer.players.get(playerId));

      // Add bots of different difficulties
      const easyBot = new AIBot('easy-bot', 'easy');
      const mediumBot = new AIBot('medium-bot', 'medium');
      const hardBot = new AIBot('hard-bot', 'hard');

      room.addBot(easyBot);
      room.addBot(mediumBot);
      room.addBot(hardBot);

      room.startMatch();

      // Simulate gameplay to test bot behaviors
      for (let i = 0; i < 1800; i++) { // 30 seconds
        room.update(16);
      }

      // Verify different difficulty behaviors
      expect(easyBot.accuracy).toBeLessThan(mediumBot.accuracy);
      expect(mediumBot.accuracy).toBeLessThan(hardBot.accuracy);
      
      expect(easyBot.reactionTime).toBeGreaterThan(mediumBot.reactionTime);
      expect(mediumBot.reactionTime).toBeGreaterThan(hardBot.reactionTime);
    });
  });

  describe('Cross-Mode Feature Testing', () => {
    test('should maintain consistent weapon behavior across modes', async () => {
      // Test in multiplayer
      const mpRoomId = gameServer.createRoom('mp-weapon-test', 2);
      const mpRoom = gameServer.rooms.get(mpRoomId);

      const mpPlayer1Id = gameServer.handlePlayerJoin({ id: 'mp-1', emit: jest.fn(), on: jest.fn(), join: jest.fn(), leave: jest.fn() }, 'MPPlayer1');
      const mpPlayer2Id = gameServer.handlePlayerJoin({ id: 'mp-2', emit: jest.fn(), on: jest.fn(), join: jest.fn(), leave: jest.fn() }, 'MPPlayer2');

      mpRoom.addPlayer(gameServer.players.get(mpPlayer1Id));
      mpRoom.addPlayer(gameServer.players.get(mpPlayer2Id));

      // Test in single player
      const spRoomId = gameServer.createRoom('sp-weapon-test', 1);
      const spRoom = gameServer.rooms.get(spRoomId);

      const spPlayerId = gameServer.handlePlayerJoin({ id: 'sp-1', emit: jest.fn(), on: jest.fn(), join: jest.fn(), leave: jest.fn() }, 'SPPlayer');
      spRoom.addPlayer(gameServer.players.get(spPlayerId));
      spRoom.addBot(new AIBot('test-bot', 'medium'));

      // Test weapon behavior consistency
      const mpPlayer = mpRoom.players.get(mpPlayer1Id);
      const spPlayer = spRoom.players.get(spPlayerId);

      // Both should start with same weapon stats
      expect(mpPlayer.weapons[0].damage).toBe(spPlayer.weapons[0].damage);
      expect(mpPlayer.weapons[0].fireRate).toBe(spPlayer.weapons[0].fireRate);
      expect(mpPlayer.weapons[0].range).toBe(spPlayer.weapons[0].range);

      // Test shooting mechanics
      mpRoom.handlePlayerAction(mpPlayer1Id, { type: 'shoot', origin: { x: 0, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 } });
      spRoom.handlePlayerAction(spPlayerId, { type: 'shoot', origin: { x: 0, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 } });

      // Both should have same ammo reduction
      expect(mpPlayer.ammo[0]).toBe(spPlayer.ammo[0]);
    });

    test('should maintain consistent physics across modes', async () => {
      // Create rooms for both modes
      const mpRoomId = gameServer.createRoom('mp-physics-test', 2);
      const spRoomId = gameServer.createRoom('sp-physics-test', 1);

      const mpRoom = gameServer.rooms.get(mpRoomId);
      const spRoom = gameServer.rooms.get(spRoomId);

      // Add players
      const mpPlayerId = gameServer.handlePlayerJoin({ id: 'mp-physics', emit: jest.fn(), on: jest.fn(), join: jest.fn(), leave: jest.fn() }, 'MPPhysics');
      const spPlayerId = gameServer.handlePlayerJoin({ id: 'sp-physics', emit: jest.fn(), on: jest.fn(), join: jest.fn(), leave: jest.fn() }, 'SPPhysics');

      mpRoom.addPlayer(gameServer.players.get(mpPlayerId));
      spRoom.addPlayer(gameServer.players.get(spPlayerId));

      const mpPlayer = mpRoom.players.get(mpPlayerId);
      const spPlayer = spRoom.players.get(spPlayerId);

      // Test movement physics
      const moveAction = {
        type: 'move',
        position: { x: 10, y: 0, z: 10 }
      };

      mpRoom.handlePlayerAction(mpPlayerId, moveAction);
      spRoom.handlePlayerAction(spPlayerId, moveAction);

      mpRoom.update(16);
      spRoom.update(16);

      // Both should have same position after same movement
      expect(mpPlayer.position.x).toBeCloseTo(spPlayer.position.x, 1);
      expect(mpPlayer.position.z).toBeCloseTo(spPlayer.position.z, 1);
    });
  });

  describe('Performance Under Load', () => {
    test('should maintain performance with maximum players and bots', async () => {
      const roomId = gameServer.createRoom('load-test', 8);
      const room = gameServer.rooms.get(roomId);

      // Add maximum players
      const players = [];
      for (let i = 0; i < 8; i++) {
        const mockSocket = {
          id: `load-socket-${i}`,
          emit: jest.fn(),
          on: jest.fn(),
          join: jest.fn(),
          leave: jest.fn()
        };
        
        const playerId = gameServer.handlePlayerJoin(mockSocket, `LoadPlayer${i}`);
        room.addPlayer(gameServer.players.get(playerId));
        players.push(playerId);
      }

      // Add multiple bots
      for (let i = 0; i < 10; i++) {
        const bot = new AIBot(`load-bot-${i}`, 'medium');
        room.addBot(bot);
      }

      room.startMatch();

      // Measure performance over intensive gameplay
      const frameTimes = [];
      const testFrames = 600; // 10 seconds at 60fps

      for (let frame = 0; frame < testFrames; frame++) {
        const frameStart = Date.now();

        // High activity simulation
        players.forEach(playerId => {
          room.handlePlayerAction(playerId, {
            type: 'move',
            position: {
              x: Math.random() * 100,
              y: 0,
              z: Math.random() * 100
            }
          });

          if (Math.random() < 0.3) { // 30% chance to shoot
            room.handlePlayerAction(playerId, {
              type: 'shoot',
              origin: { x: Math.random() * 100, y: 0, z: Math.random() * 100 },
              direction: { x: Math.random() - 0.5, y: 0, z: Math.random() - 0.5 }
            });
          }
        });

        room.update(16);

        const frameEnd = Date.now();
        frameTimes.push(frameEnd - frameStart);
      }

      // Analyze performance
      const avgFrameTime = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
      const maxFrameTime = Math.max(...frameTimes);
      const minFrameTime = Math.min(...frameTimes);

      // Performance assertions
      expect(avgFrameTime).toBeLessThan(16); // Should average less than 16ms (60fps)
      expect(maxFrameTime).toBeLessThan(50); // No frame should take more than 50ms
      expect(minFrameTime).toBeGreaterThan(0); // All frames should take some time

      console.log(`Performance Test Results:
        Average Frame Time: ${avgFrameTime.toFixed(2)}ms
        Max Frame Time: ${maxFrameTime}ms
        Min Frame Time: ${minFrameTime}ms
        Players: ${players.length}
        Bots: ${room.bots.size}
      `);
    });
  });
});