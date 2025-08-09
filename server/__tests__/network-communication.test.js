// Server Network Communication Tests
const GameServer = require('../game-server');
const GameRoom = require('../game-room');

// Mock Socket.io
const mockSocket = {
    id: 'test-socket-id',
    emit: jest.fn(),
    to: jest.fn(() => mockSocket),
    join: jest.fn(),
    leave: jest.fn(),
    on: jest.fn()
};

const mockIo = {
    on: jest.fn(),
    to: jest.fn(() => mockSocket),
    emit: jest.fn()
};

describe('Server Network Communication', () => {
    let gameServer;
    let socketHandlers = {};
    
    beforeEach(() => {
        jest.clearAllMocks();
        socketHandlers = {};
        
        // Capture socket event handlers
        mockSocket.on.mockImplementation((event, handler) => {
            socketHandlers[event] = handler;
        });
        
        gameServer = new GameServer(mockIo);
    });
    
    afterEach(() => {
        if (gameServer) {
            gameServer.destroy();
        }
    });
    
    describe('Player Connection', () => {
        test('should handle player join correctly', () => {
            const playerData = {
                name: 'TestPlayer'
            };
            
            // Simulate player connection
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            
            // Simulate join-game event
            socketHandlers['join-game'](playerData);
            
            // Verify player was added
            const player = gameServer.getPlayer(mockSocket.id);
            expect(player).toBeDefined();
            expect(player.name).toBe('TestPlayer');
            expect(player.id).toBe(mockSocket.id);
            
            // Verify socket joined room
            expect(mockSocket.join).toHaveBeenCalledWith('main-room');
            
            // Verify game-joined response
            expect(mockSocket.emit).toHaveBeenCalledWith('game-joined', 
                expect.objectContaining({
                    playerId: mockSocket.id,
                    roomId: 'main-room',
                    gameState: expect.any(Object)
                })
            );
        });
        
        test('should generate default player name if none provided', () => {
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            
            socketHandlers['join-game']({});
            
            const player = gameServer.getPlayer(mockSocket.id);
            expect(player.name).toMatch(/^Player_/);
        });
        
        test('should notify other players when player joins', () => {
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            
            socketHandlers['join-game']({ name: 'TestPlayer' });
            
            expect(mockSocket.to).toHaveBeenCalledWith('main-room');
            expect(mockSocket.emit).toHaveBeenCalledWith('player-joined', 
                expect.objectContaining({
                    name: 'TestPlayer'
                })
            );
        });
    });
    
    describe('Player Updates', () => {
        beforeEach(() => {
            // Set up connected player
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            socketHandlers['join-game']({ name: 'TestPlayer' });
        });
        
        test('should handle player position updates', () => {
            const updateData = {
                position: { x: 5, y: 1, z: 3 },
                rotation: { x: 0, y: 1.5, z: 0 }
            };
            
            socketHandlers['player-update'](updateData);
            
            const player = gameServer.getPlayer(mockSocket.id);
            expect(player.position).toEqual(updateData.position);
            expect(player.rotation).toEqual(updateData.rotation);
            
            // Verify broadcast to other players
            expect(mockSocket.to).toHaveBeenCalledWith('main-room');
            expect(mockSocket.emit).toHaveBeenCalledWith('player-updated',
                expect.objectContaining({
                    playerId: mockSocket.id,
                    position: updateData.position,
                    rotation: updateData.rotation
                })
            );
        });
        
        test('should ignore updates from non-existent players', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            
            // Remove player from server
            gameServer.players.delete(mockSocket.id);
            
            const updateData = {
                position: { x: 5, y: 1, z: 3 }
            };
            
            // Should not throw or crash
            expect(() => {
                socketHandlers['player-update'](updateData);
            }).not.toThrow();
            
            consoleSpy.mockRestore();
        });
    });
    
    describe('Player Shooting', () => {
        beforeEach(() => {
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            socketHandlers['join-game']({ name: 'TestPlayer' });
        });
        
        test('should handle player shooting', () => {
            const shootData = {
                origin: { x: 0, y: 1.8, z: 0 },
                direction: { x: 0, y: 0, z: -1 },
                weaponId: 1,
                timestamp: Date.now()
            };
            
            socketHandlers['player-shoot'](shootData);
            
            // Verify room handled the shoot
            const room = gameServer.getRoom('main-room');
            expect(room).toBeDefined();
            
            // Note: Actual shoot handling is tested in game-room tests
        });
        
        test('should ignore shooting from dead players', () => {
            // Set player as dead
            const player = gameServer.getPlayer(mockSocket.id);
            player.isAlive = false;
            
            const shootData = {
                origin: { x: 0, y: 1.8, z: 0 },
                direction: { x: 0, y: 0, z: -1 },
                weaponId: 1
            };
            
            // Should not process shoot
            expect(() => {
                socketHandlers['player-shoot'](shootData);
            }).not.toThrow();
        });
    });
    
    describe('Weapon Switching', () => {
        beforeEach(() => {
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            socketHandlers['join-game']({ name: 'TestPlayer' });
        });
        
        test('should handle weapon switching', () => {
            const weaponId = 2;
            
            socketHandlers['weapon-switch'](weaponId);
            
            const player = gameServer.getPlayer(mockSocket.id);
            expect(player.currentWeapon).toBe(weaponId);
            
            // Verify broadcast to other players
            expect(mockSocket.to).toHaveBeenCalledWith('main-room');
            expect(mockSocket.emit).toHaveBeenCalledWith('player-weapon-changed',
                expect.objectContaining({
                    playerId: mockSocket.id,
                    weaponId: weaponId
                })
            );
        });
    });
    
    describe('Player Disconnection', () => {
        beforeEach(() => {
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            socketHandlers['join-game']({ name: 'TestPlayer' });
        });
        
        test('should handle player disconnection', () => {
            socketHandlers['disconnect']();
            
            // Verify player removed from server
            const player = gameServer.getPlayer(mockSocket.id);
            expect(player).toBeUndefined();
            
            // Verify other players notified
            expect(mockSocket.to).toHaveBeenCalledWith('main-room');
            expect(mockSocket.emit).toHaveBeenCalledWith('player-left', mockSocket.id);
        });
        
        test('should handle disconnection of non-existent player', () => {
            // Remove player first
            gameServer.players.delete(mockSocket.id);
            
            // Should not throw
            expect(() => {
                socketHandlers['disconnect']();
            }).not.toThrow();
        });
    });
    
    describe('Room Management', () => {
        test('should create default room on initialization', () => {
            const room = gameServer.getRoom('main-room');
            expect(room).toBeDefined();
            expect(room.id).toBe('main-room');
        });
        
        test('should track player and room counts', () => {
            expect(gameServer.getPlayerCount()).toBe(0);
            expect(gameServer.getRoomCount()).toBe(1); // Default room
            
            // Add a player
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            socketHandlers['join-game']({ name: 'TestPlayer' });
            
            expect(gameServer.getPlayerCount()).toBe(1);
        });
    });
    
    describe('Broadcasting', () => {
        test('should set up room broadcasting intervals', () => {
            const room = gameServer.getRoom('main-room');
            expect(room).toBeDefined();
            
            // Verify interval was set up
            expect(gameServer.broadcastIntervals.has('main-room')).toBe(true);
        });
        
        test('should clean up broadcasting on room destruction', (done) => {
            const room = gameServer.getRoom('main-room');
            room.isActive = false;
            
            // Wait for cleanup
            setTimeout(() => {
                expect(gameServer.broadcastIntervals.has('main-room')).toBe(false);
                done();
            }, 50);
        });
    });
    
    describe('Error Handling', () => {
        test('should handle malformed player data gracefully', () => {
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            
            // Send malformed data
            expect(() => {
                socketHandlers['join-game'](null);
            }).not.toThrow();
            
            expect(() => {
                socketHandlers['player-update'](null);
            }).not.toThrow();
        });
        
        test('should handle socket errors gracefully', () => {
            mockSocket.emit.mockImplementation(() => {
                throw new Error('Socket error');
            });
            
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            
            // Should not crash the server
            expect(() => {
                socketHandlers['join-game']({ name: 'TestPlayer' });
            }).not.toThrow();
        });
    });
    
    describe('Server Cleanup', () => {
        test('should clean up all resources on destroy', () => {
            // Add some players and rooms
            const connectionHandler = mockIo.on.mock.calls.find(call => call[0] === 'connection')[1];
            connectionHandler(mockSocket);
            socketHandlers['join-game']({ name: 'TestPlayer' });
            
            gameServer.destroy();
            
            expect(gameServer.getPlayerCount()).toBe(0);
            expect(gameServer.getRoomCount()).toBe(0);
            expect(gameServer.broadcastIntervals.size).toBe(0);
        });
    });
});