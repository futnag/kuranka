// NetworkManager - Handles client-server communication via Socket.io
import { io } from 'socket.io-client';

export class NetworkManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.playerId = null;
        this.roomId = null;
        this.gameStateCallback = null;
        this.playerUpdateCallback = null;
        this.playerJoinedCallback = null;
        this.playerLeftCallback = null;
        this.playerShootCallback = null;
        this.connectionCallback = null;
        this.disconnectionCallback = null;
        this.playerDamagedCallback = null;
        this.playerKilledCallback = null;
        this.playerRespawnedCallback = null;
        
        // Bot-related callbacks
        this.botJoinedCallback = null;
        this.botLeftCallback = null;
        this.botRespawnedCallback = null;
        this.singlePlayerStartedCallback = null;
        
        // Difficulty-related callbacks
        this.difficultySetCallback = null;
        this.difficultySetFailedCallback = null;
        this.adaptiveDifficultySetCallback = null;
        this.botsDifficultyUpdatedCallback = null;
        this.botsDifficultyUpdateFailedCallback = null;
        this.difficultyStatsCallback = null;
        
        // Connection settings
        this.serverUrl = window.location.origin;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000; // 1 second
    }
    
    // Initialize connection to server
    connect(playerName = null) {
        try {
            this.socket = io(this.serverUrl, {
                transports: ['websocket', 'polling'],
                timeout: 5000,
                reconnection: true,
                reconnectionAttempts: this.maxReconnectAttempts,
                reconnectionDelay: this.reconnectDelay
            });
            
            this.setupEventHandlers();
            
            // Join game with player data
            const playerData = {
                name: playerName || `Player_${Date.now()}`
            };
            
            this.socket.emit('join-game', playerData);
            
            
            
        } catch (error) {
            console.error('NetworkManager: Failed to initialize connection:', error);
            this.handleConnectionError(error);
        }
    }
    
    // Set up Socket.io event handlers
    setupEventHandlers() {
        // Connection events
        this.socket.on('connect', () => {
            this.isConnected = true;
            this.reconnectAttempts = 0;
            
            
            if (this.connectionCallback) {
                this.connectionCallback();
            }
        });
        
        this.socket.on('disconnect', (reason) => {
            this.isConnected = false;
            
            
            if (this.disconnectionCallback) {
                this.disconnectionCallback(reason);
            }
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('NetworkManager: Connection error:', error);
            this.handleConnectionError(error);
        });
        
        // Game events
        this.socket.on('game-joined', (data) => {
            this.playerId = data.playerId;
            this.roomId = data.roomId;
            
            
            if (this.gameStateCallback) {
                this.gameStateCallback(data.gameState);
            }
        });
        
        this.socket.on('player-joined', (playerData) => {
            
            
            if (this.playerJoinedCallback) {
                this.playerJoinedCallback(playerData);
            }
        });
        
        this.socket.on('player-left', (playerId) => {
            
            
            if (this.playerLeftCallback) {
                this.playerLeftCallback(playerId);
            }
        });
        
        this.socket.on('player-updated', (updateData) => {
            if (this.playerUpdateCallback) {
                this.playerUpdateCallback(updateData);
            }
        });
        
        this.socket.on('player-shoot', (shootData) => {
            if (this.playerShootCallback) {
                this.playerShootCallback(shootData);
            }
        });
        
        this.socket.on('player-weapon-changed', (weaponData) => {
            
            // Handle weapon change visualization for other players
        });
        
        // Game state updates
        this.socket.on('game-state-update', (gameState) => {
            if (this.gameStateCallback) {
                this.gameStateCallback(gameState);
            }
        });
        
        // Damage and kill events
        this.socket.on('player-damaged', (damageData) => {
            if (this.playerDamagedCallback) {
                this.playerDamagedCallback(damageData);
            }
        });
        
        this.socket.on('player-killed', (killData) => {
            if (this.playerKilledCallback) {
                this.playerKilledCallback(killData);
            }
        });
        
        this.socket.on('player-respawned', (respawnData) => {
            if (this.playerRespawnedCallback) {
                this.playerRespawnedCallback(respawnData);
            }
        });
        
        // Bot events
        this.socket.on('bot-joined', (botData) => {
            
            if (this.botJoinedCallback) {
                this.botJoinedCallback(botData);
            }
        });
        
        this.socket.on('bot-left', (botData) => {
            
            if (this.botLeftCallback) {
                this.botLeftCallback(botData);
            }
        });
        
        this.socket.on('bot-respawned', (respawnData) => {
            
            if (this.botRespawnedCallback) {
                this.botRespawnedCallback(respawnData);
            }
        });
        
        // Single player mode events
        this.socket.on('singleplayer-started', (data) => {
            
            if (this.singlePlayerStartedCallback) {
                this.singlePlayerStartedCallback(data);
            }
        });
        
        // Difficulty management events
        this.socket.on('difficulty-set', (data) => {
            
            if (this.difficultySetCallback) {
                this.difficultySetCallback(data);
            }
        });
        
        this.socket.on('difficulty-set-failed', (data) => {
            console.error('NetworkManager: Failed to set difficulty:', data.reason);
            if (this.difficultySetFailedCallback) {
                this.difficultySetFailedCallback(data);
            }
        });
        
        this.socket.on('adaptive-difficulty-set', (data) => {
            
            if (this.adaptiveDifficultySetCallback) {
                this.adaptiveDifficultySetCallback(data);
            }
        });
        
        this.socket.on('bots-difficulty-updated', (data) => {
            
            if (this.botsDifficultyUpdatedCallback) {
                this.botsDifficultyUpdatedCallback(data);
            }
        });
        
        this.socket.on('bots-difficulty-update-failed', (data) => {
            console.error('NetworkManager: Failed to update bots difficulty:', data.reason);
            if (this.botsDifficultyUpdateFailedCallback) {
                this.botsDifficultyUpdateFailedCallback(data);
            }
        });
        
        this.socket.on('difficulty-stats', (stats) => {
            
            if (this.difficultyStatsCallback) {
                this.difficultyStatsCallback(stats);
            }
        });
    }
    
    // Send player position and rotation updates to server
    sendPlayerUpdate(playerData) {
        if (!this.isConnected || !this.socket) {
            return false;
        }
        
        try {
            const updateData = {
                position: playerData.position,
                rotation: playerData.rotation,
                timestamp: Date.now()
            };
            
            this.socket.emit('player-update', updateData);
            return true;
            
        } catch (error) {
            console.error('NetworkManager: Failed to send player update:', error);
            return false;
        }
    }
    
    // Send shooting action to server
    sendPlayerShoot(shootData) {
        if (!this.isConnected || !this.socket) {
            return false;
        }
        
        try {
            const shootPayload = {
                origin: shootData.origin,
                direction: shootData.direction,
                weaponId: shootData.weaponId,
                timestamp: Date.now()
            };
            
            this.socket.emit('player-shoot', shootPayload);
            return true;
            
        } catch (error) {
            console.error('NetworkManager: Failed to send shoot data:', error);
            return false;
        }
    }
    
    // Send weapon switch to server
    sendWeaponSwitch(weaponId) {
        if (!this.isConnected || !this.socket) {
            return false;
        }
        
        try {
            this.socket.emit('weapon-switch', weaponId);
            return true;
            
        } catch (error) {
            console.error('NetworkManager: Failed to send weapon switch:', error);
            return false;
        }
    }
    
    // Send difficulty setting to server
    sendSetDifficulty(difficulty, adaptiveDifficulty = null) {
        if (!this.isConnected || !this.socket) {
            return false;
        }
        
        try {
            const difficultyData = { difficulty };
            if (adaptiveDifficulty !== null) {
                difficultyData.adaptiveDifficulty = adaptiveDifficulty;
            }
            
            this.socket.emit('set-difficulty', difficultyData);
            return true;
            
        } catch (error) {
            console.error('NetworkManager: Failed to send difficulty setting:', error);
            return false;
        }
    }
    
    // Send update bots difficulty to server
    sendUpdateBotsDifficulty(difficulty) {
        if (!this.isConnected || !this.socket) {
            return false;
        }
        
        try {
            this.socket.emit('update-bots-difficulty', { difficulty });
            return true;
            
        } catch (error) {
            console.error('NetworkManager: Failed to send bots difficulty update:', error);
            return false;
        }
    }
    
    // Request difficulty stats from server
    requestDifficultyStats() {
        if (!this.isConnected || !this.socket) {
            return false;
        }
        
        try {
            this.socket.emit('get-difficulty-stats');
            return true;
            
        } catch (error) {
            console.error('NetworkManager: Failed to request difficulty stats:', error);
            return false;
        }
    }
    
    // Send damage data to server
    sendPlayerDamage(damageData) {
        if (!this.isConnected || !this.socket) {
            return false;
        }
        
        try {
            const damagePayload = {
                victimId: damageData.victimId,
                damage: damageData.damage,
                weapon: damageData.weapon,
                hitPosition: damageData.hitPosition,
                timestamp: Date.now()
            };
            
            this.socket.emit('player-damage', damagePayload);
            return true;
            
        } catch (error) {
            console.error('NetworkManager: Failed to send damage data:', error);
            return false;
        }
    }
    
    // Set callback for game state updates
    onGameStateUpdate(callback) {
        this.gameStateCallback = callback;
    }
    
    // Set callback for player updates
    onPlayerUpdate(callback) {
        this.playerUpdateCallback = callback;
    }
    
    // Set callback for player joined
    onPlayerJoined(callback) {
        this.playerJoinedCallback = callback;
    }
    
    // Set callback for player left
    onPlayerLeft(callback) {
        this.playerLeftCallback = callback;
    }
    
    // Set callback for player shoot
    onPlayerShoot(callback) {
        this.playerShootCallback = callback;
    }
    
    // Set callback for connection established
    onConnection(callback) {
        this.connectionCallback = callback;
    }
    
    // Set callback for disconnection
    onDisconnection(callback) {
        this.disconnectionCallback = callback;
    }
    
    // Set callback for player damaged
    onPlayerDamaged(callback) {
        this.playerDamagedCallback = callback;
    }
    
    // Set callback for player killed
    onPlayerKilled(callback) {
        this.playerKilledCallback = callback;
    }
    
    // Set callback for player respawned
    onPlayerRespawned(callback) {
        this.playerRespawnedCallback = callback;
    }
    
    // Handle connection errors
    handleConnectionError(error) {
        this.reconnectAttempts++;
        
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error('NetworkManager: Max reconnection attempts reached');
            // Could trigger offline mode or show error to user
        }
    }
    
    // Get connection status
    getConnectionStatus() {
        return {
            isConnected: this.isConnected,
            playerId: this.playerId,
            roomId: this.roomId,
            reconnectAttempts: this.reconnectAttempts
        };
    }
    
    // Disconnect from server
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        
        this.isConnected = false;
        this.playerId = null;
        this.roomId = null;
        
        
    }
    
    // Bot-related callback setters
    onBotJoined(callback) {
        this.botJoinedCallback = callback;
    }
    
    onBotLeft(callback) {
        this.botLeftCallback = callback;
    }
    
    onBotRespawned(callback) {
        this.botRespawnedCallback = callback;
    }
    
    onSinglePlayerStarted(callback) {
        this.singlePlayerStartedCallback = callback;
    }
    
    // Difficulty-related callback setters
    onDifficultySet(callback) {
        this.difficultySetCallback = callback;
    }
    
    onDifficultySetFailed(callback) {
        this.difficultySetFailedCallback = callback;
    }
    
    onAdaptiveDifficultySet(callback) {
        this.adaptiveDifficultySetCallback = callback;
    }
    
    onBotsDifficultyUpdated(callback) {
        this.botsDifficultyUpdatedCallback = callback;
    }
    
    onBotsDifficultyUpdateFailed(callback) {
        this.botsDifficultyUpdateFailedCallback = callback;
    }
    
    onDifficultyStats(callback) {
        this.difficultyStatsCallback = callback;
    }
    
    // Bot management methods
    startSinglePlayer(gameData = {}) {
        if (!this.isConnected || !this.socket) {
            console.warn('NetworkManager: Cannot start single player - not connected');
            return false;
        }
        
        try {
            this.socket.emit('start-singleplayer', gameData);
            return true;
        } catch (error) {
            console.error('NetworkManager: Failed to start single player:', error);
            return false;
        }
    }
    
    addBot(botData = {}) {
        if (!this.isConnected || !this.socket) {
            console.warn('NetworkManager: Cannot add bot - not connected');
            return false;
        }
        
        try {
            this.socket.emit('add-bot', botData);
            return true;
        } catch (error) {
            console.error('NetworkManager: Failed to add bot:', error);
            return false;
        }
    }
    
    removeBot(botId) {
        if (!this.isConnected || !this.socket) {
            console.warn('NetworkManager: Cannot remove bot - not connected');
            return false;
        }
        
        try {
            this.socket.emit('remove-bot', botId);
            return true;
        } catch (error) {
            console.error('NetworkManager: Failed to remove bot:', error);
            return false;
        }
    }
    
    // Clean up resources
    dispose() {
        this.disconnect();
        
        // Clear all callbacks
        this.gameStateCallback = null;
        this.playerUpdateCallback = null;
        this.playerJoinedCallback = null;
        this.playerLeftCallback = null;
        this.playerShootCallback = null;
        this.connectionCallback = null;
        this.disconnectionCallback = null;
        this.playerDamagedCallback = null;
        this.playerKilledCallback = null;
        this.playerRespawnedCallback = null;
        this.botJoinedCallback = null;
        this.botLeftCallback = null;
        this.botRespawnedCallback = null;
        this.singlePlayerStartedCallback = null;
    }
}