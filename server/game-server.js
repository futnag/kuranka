// GameServer - Manages Socket.io connections and game rooms
class GameServer {
    constructor(io) {
        this.io = io;
        this.players = new Map(); // playerId -> player data
        this.rooms = new Map(); // roomId -> GameRoom instance
        this.broadcastIntervals = new Map(); // roomId -> interval
        this.defaultRoomId = 'main-room';
        
        // Create default room
        this.createRoom(this.defaultRoomId, 16); // Max 16 players
        
        this.setupSocketHandlers();
    }
    
    setupSocketHandlers() {
        this.io.on('connection', (socket) => {
            
            
            // Handle player joining
            socket.on('join-game', (playerData) => {
                this.handlePlayerJoin(socket, playerData);
            });
            
            // Handle player movement updates
            socket.on('player-update', (updateData) => {
                this.handlePlayerUpdate(socket, updateData);
            });
            
            // Handle player shooting
            socket.on('player-shoot', (shootData) => {
                this.handlePlayerShoot(socket, shootData);
            });
            
            // Handle weapon switching
            socket.on('weapon-switch', (weaponId) => {
                this.handleWeaponSwitch(socket, weaponId);
            });
            
            // Handle player damage
            socket.on('player-damage', (damageData) => {
                this.handlePlayerDamage(socket, damageData);
            });
            
            // Handle single player mode request
            socket.on('start-singleplayer', (gameData) => {
                this.handleSinglePlayerStart(socket, gameData);
            });
            
            // Handle bot management
            socket.on('add-bot', (botData) => {
                this.handleAddBot(socket, botData);
            });
            
            socket.on('remove-bot', (botId) => {
                this.handleRemoveBot(socket, botId);
            });
            
            // Handle difficulty management
            socket.on('set-difficulty', (difficultyData) => {
                this.handleSetDifficulty(socket, difficultyData);
            });
            
            socket.on('update-bots-difficulty', (difficultyData) => {
                this.handleUpdateBotsDifficulty(socket, difficultyData);
            });
            
            socket.on('get-difficulty-stats', () => {
                this.handleGetDifficultyStats(socket);
            });
            
            // Handle player disconnect
            socket.on('disconnect', () => {
                this.handlePlayerDisconnect(socket);
            });
        });
    }
    
    handlePlayerJoin(socket, playerData) {
        const player = {
            id: socket.id,
            name: playerData.name || `Player_${socket.id.substring(0, 6)}`,
            position: { x: 0, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            health: 100,
            score: 0,
            kills: 0,
            deaths: 0,
            currentWeapon: 1,
            ammo: { primary: 30, secondary: 12, melee: 1 },
            isAlive: true,
            roomId: this.defaultRoomId
        };
        
        // Add player to server tracking
        this.players.set(socket.id, player);
        
        // Add player to room
        const room = this.rooms.get(this.defaultRoomId);
        if (room) {
            room.addPlayer(player);
            socket.join(this.defaultRoomId);
            
            // Send initial game state to new player
            socket.emit('game-joined', {
                playerId: socket.id,
                roomId: this.defaultRoomId,
                gameState: room.getGameState()
            });
            
            // Notify other players in room
            socket.to(this.defaultRoomId).emit('player-joined', player);
            
            
        }
    }
    
    handlePlayerUpdate(socket, updateData) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        // Update player data
        if (updateData.position) {
            player.position = updateData.position;
        }
        if (updateData.rotation) {
            player.rotation = updateData.rotation;
        }
        
        // Broadcast update to other players in the same room
        socket.to(player.roomId).emit('player-updated', {
            playerId: socket.id,
            position: player.position,
            rotation: player.rotation,
            health: player.health,
            isAlive: player.isAlive,
            currentWeapon: player.currentWeapon,
            timestamp: Date.now()
        });
    }
    
    handlePlayerShoot(socket, shootData) {
        const player = this.players.get(socket.id);
        if (!player || !player.isAlive) return;
        
        const room = this.rooms.get(player.roomId);
        if (room) {
            room.handlePlayerShoot(socket.id, shootData);
        }
    }
    
    handleWeaponSwitch(socket, weaponId) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        player.currentWeapon = weaponId;
        
        // Notify other players in room
        socket.to(player.roomId).emit('player-weapon-changed', {
            playerId: socket.id,
            weaponId: weaponId
        });
    }
    
    handlePlayerDamage(socket, damageData) {
        const room = this.rooms.get(this.defaultRoomId);
        if (room) {
            room.handlePlayerDamage(socket.id, damageData);
        }
    }
    
    handlePlayerDisconnect(socket) {
        const player = this.players.get(socket.id);
        if (player) {
            const room = this.rooms.get(player.roomId);
            if (room) {
                room.removePlayer(socket.id);
                
                // Notify other players
                socket.to(player.roomId).emit('player-left', socket.id);
            }
            
            this.players.delete(socket.id);
            
        }
    }
    
    createRoom(roomId, maxPlayers = 16) {
        const GameRoom = require('./game-room');
        const room = new GameRoom(roomId, maxPlayers);
        this.rooms.set(roomId, room);
        
        // Set up room broadcasting
        this.setupRoomBroadcasting(room);
        
        return room;
    }
    
    setupRoomBroadcasting(room) {
        // Handle room broadcasts by checking for pending broadcasts periodically
        const broadcastInterval = setInterval(() => {
            if (room.pendingBroadcasts && room.pendingBroadcasts.length > 0) {
                room.pendingBroadcasts.forEach(broadcast => {
                    this.io.to(room.id).emit(broadcast.event, broadcast.data);
                });
                room.pendingBroadcasts = [];
            }
            
            // Clean up if room is destroyed
            if (!room.isActive) {
                clearInterval(broadcastInterval);
                this.broadcastIntervals.delete(room.id);
            }
        }, 16); // ~60 FPS broadcast rate
        
        // Store interval reference for cleanup
        this.broadcastIntervals.set(room.id, broadcastInterval);
    }
    
    getPlayerCount() {
        return this.players.size;
    }
    
    getRoomCount() {
        return this.rooms.size;
    }
    
    getPlayer(playerId) {
        return this.players.get(playerId);
    }
    
    getRoom(roomId) {
        return this.rooms.get(roomId);
    }
    
    // Handle single player mode start
    handleSinglePlayerStart(socket, gameData) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        const room = this.rooms.get(player.roomId);
        if (room) {
            // Set game mode to single player
            room.setGameMode('singleplayer');
            
            // Notify client that single player mode started
            socket.emit('singleplayer-started', {
                roomId: room.id,
                botCount: room.getBotCount()
            });
            
            
        }
    }
    
    // Handle add bot request
    handleAddBot(socket, botData) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        const room = this.rooms.get(player.roomId);
        if (room) {
            const difficulty = botData.difficulty || 'medium';
            const bot = room.addBot(difficulty);
            
            if (bot) {
                socket.emit('bot-added', {
                    botId: bot.id,
                    botData: bot.getNetworkData()
                });
                
                
            } else {
                socket.emit('bot-add-failed', { reason: 'Room full or max bots reached' });
            }
        }
    }
    
    // Handle remove bot request
    handleRemoveBot(socket, botId) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        const room = this.rooms.get(player.roomId);
        if (room) {
            const removed = room.removeBot(botId);
            
            if (removed) {
                socket.emit('bot-removed', { botId: botId });
                
            } else {
                socket.emit('bot-remove-failed', { reason: 'Bot not found' });
            }
        }
    }
    
    // Handle set difficulty request
    handleSetDifficulty(socket, difficultyData) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        const room = this.rooms.get(player.roomId);
        if (room) {
            const { difficulty, adaptiveDifficulty } = difficultyData;
            
            if (difficulty) {
                const success = room.setDefaultDifficulty(difficulty);
                if (success) {
                    socket.emit('difficulty-set', {
                        difficulty: difficulty,
                        adaptiveDifficulty: room.adaptiveDifficulty
                    });
                } else {
                    socket.emit('difficulty-set-failed', { reason: 'Invalid difficulty level' });
                }
            }
            
            if (adaptiveDifficulty !== undefined) {
                room.setAdaptiveDifficulty(adaptiveDifficulty);
                socket.emit('adaptive-difficulty-set', { enabled: adaptiveDifficulty });
            }
        }
    }
    
    // Handle update all bots difficulty request
    handleUpdateBotsDifficulty(socket, difficultyData) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        const room = this.rooms.get(player.roomId);
        if (room) {
            const { difficulty } = difficultyData;
            const success = room.updateAllBotsDifficulty(difficulty);
            
            if (success) {
                socket.emit('bots-difficulty-updated', {
                    difficulty: difficulty,
                    botCount: room.getBotCount()
                });
            } else {
                socket.emit('bots-difficulty-update-failed', { reason: 'Invalid difficulty level' });
            }
        }
    }
    
    // Handle get difficulty stats request
    handleGetDifficultyStats(socket) {
        const player = this.players.get(socket.id);
        if (!player) return;
        
        const room = this.rooms.get(player.roomId);
        if (room) {
            const stats = room.getDifficultyStats();
            socket.emit('difficulty-stats', stats);
        }
    }
    
    destroy() {
        // Clean up all rooms
        this.rooms.forEach(room => {
            room.destroy();
        });
        this.rooms.clear();
        
        // Clean up all broadcast intervals
        this.broadcastIntervals.forEach(interval => {
            clearInterval(interval);
        });
        this.broadcastIntervals.clear();
        
        // Clear players
        this.players.clear();
        
        
    }
}

module.exports = GameServer;