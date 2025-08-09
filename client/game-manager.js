// GameManager - Integrates all game systems including HP/Death/Respawn
import { Player } from './player.js';
import { UIManager } from './ui-manager.js';
import { WeaponSystem } from './weapon-system.js';
import { NetworkManager } from './network-manager.js';
import { MultiplayerSync } from './multiplayer-sync.js';
import { AIBotClient } from './ai-bot-client.js';

// Performance optimization systems - use require for Node.js compatibility
let PerformanceManager, CullingSystem, LODSystem;
if (typeof window !== 'undefined') {
    // Browser environment
    PerformanceManager = window.PerformanceManager;
    CullingSystem = window.CullingSystem;
    LODSystem = window.LODSystem;
} else {
    // Node.js environment
    PerformanceManager = require('./performance-manager.js');
    CullingSystem = require('./culling-system.js');
    LODSystem = require('./lod-system.js');
}

export class GameManager {
    constructor(scene, camera, physicsManager = null) {
        this.scene = scene;
        this.camera = camera;
        this.physicsManager = physicsManager;
        
        // Game systems
        this.player = null;
        this.uiManager = null;
        this.weaponSystem = null;
        this.networkManager = null;
        this.multiplayerSync = null;
        
        // AI Bot management
        this.bots = new Map(); // botId -> AIBotClient instance
        
        // Performance optimization systems
        this.performanceManager = null;
        this.cullingSystem = null;
        this.lodSystem = null;
        
        // Game state
        this.isGameActive = false;
        this.gameMode = 'deathmatch';
        this.respawnTimer = null;
        this.sessionStartTime = Date.now();
        
        // Initialize systems
        this.initializeSystems();
        this.setupEventHandlers();
        
        
    }
    
    initializeSystems() {
        // Initialize UI Manager
        this.uiManager = new UIManager();
        
        // Initialize Player
        this.player = new Player('local-player', { x: 0, y: 2, z: 5 }, { x: 0, y: 0, z: 0 }, this.physicsManager);
        
        // Initialize Weapon System
        this.weaponSystem = new WeaponSystem(this.scene, this.physicsManager);
        this.weaponSystem.setCamera(this.camera);
        
        // Initialize Network Manager
        this.networkManager = new NetworkManager();
        
        // Initialize Multiplayer Sync
        this.multiplayerSync = new MultiplayerSync(this.networkManager, this.scene, this.physicsManager);
        this.multiplayerSync.setLocalPlayer(this.player, 'local-player');
        
        // Initialize Performance Optimization Systems
        this.initializePerformanceSystems();
        
        // Connect systems
        this.weaponSystem.setNetworkManager(this.networkManager);
        this.weaponSystem.setMultiplayerSync(this.multiplayerSync);
        
        // Set up difficulty-related network callbacks
        this.setupDifficultyCallbacks();
        
        // Add player mesh to scene
        this.scene.add(this.player.getMesh());
        
        this.isGameActive = true;
    }
    
    initializePerformanceSystems() {
        try {
            // Initialize Performance Manager if available
            if (PerformanceManager) {
                this.performanceManager = new PerformanceManager();
                this.performanceManager.startMonitoring();
                
                // Set up performance callback
                this.performanceManager.onPerformanceUpdate = (stats) => {
                    if (this.uiManager && this.uiManager.updatePerformanceStats) {
                        this.uiManager.updatePerformanceStats(stats);
                    }
                    
                    // Log performance warnings
                    if (stats.averageFPS < 30) {
                        console.warn('Low FPS detected:', stats.averageFPS.toFixed(1));
                    }
                };
            }
            
            // Initialize Culling System if available
            if (CullingSystem) {
                this.cullingSystem = new CullingSystem();
            }
            
            // Initialize LOD System if available
            if (LODSystem) {
                this.lodSystem = new LODSystem();
                
                // Set up automatic LOD registration for scene objects
                this.setupAutomaticLOD();
            }
            
            
        } catch (error) {
            console.warn('Performance optimization systems not available:', error.message);
            // Continue without performance systems
        }
    }
    
    setupAutomaticLOD() {
        if (!this.lodSystem) return;
        
        // Register existing scene objects for LOD
        this.scene.traverse((object) => {
            if (object.isMesh && object.geometry && object.material) {
                // Skip UI elements and special objects
                if (!object.userData.skipLOD) {
                    this.lodSystem.registerObject(object);
                }
            }
        });
    }
    
    setupEventHandlers() {
        // Player damage event
        document.addEventListener('playerDamaged', (event) => {
            this.handlePlayerDamaged(event.detail);
        });
        
        // Player death event
        document.addEventListener('playerDied', (event) => {
            this.handlePlayerDied(event.detail);
        });
        
        // Player respawn request event
        document.addEventListener('playerRespawn', () => {
            this.handleRespawnRequest();
        });
        
        // Leaderboard request event
        document.addEventListener('requestLeaderboard', () => {
            this.handleLeaderboardRequest();
        });
        
        // Player kill event
        document.addEventListener('playerKill', (event) => {
            this.handlePlayerKill(event.detail);
        });
        
        // Player assist event
        document.addEventListener('playerAssist', (event) => {
            this.handlePlayerAssist(event.detail);
        });
        
        // Player bonus score event
        document.addEventListener('playerBonusScore', (event) => {
            this.handlePlayerBonusScore(event.detail);
        });
        
        // Difficulty management events
        document.addEventListener('setDifficulty', (event) => {
            this.handleSetDifficulty(event.detail);
        });
        
        document.addEventListener('setAdaptiveDifficulty', (event) => {
            this.handleSetAdaptiveDifficulty(event.detail);
        });
        
        document.addEventListener('applyDifficultyToExistingBots', (event) => {
            this.handleApplyDifficultyToExistingBots(event.detail);
        });
        
        document.addEventListener('requestDifficultyStats', () => {
            this.handleRequestDifficultyStats();
        });
        
        // Network damage events
        this.networkManager.onPlayerDamaged((damageData) => {
            this.handleNetworkDamage(damageData);
        });
        
        this.networkManager.onPlayerKilled((killData) => {
            this.handleNetworkKill(killData);
        });
        
        this.networkManager.onPlayerRespawned((respawnData) => {
            this.handleNetworkRespawn(respawnData);
        });
        
        // Network game state updates (includes leaderboard)
        this.networkManager.onGameStateUpdate((gameState) => {
            this.handleGameStateUpdate(gameState);
        });
        
        // Bot-related network events
        this.networkManager.onBotJoined((botData) => {
            this.handleBotJoined(botData);
        });
        
        this.networkManager.onBotLeft((botData) => {
            this.handleBotLeft(botData);
        });
        
        this.networkManager.onBotRespawned((respawnData) => {
            this.handleBotRespawned(respawnData);
        });
        
        // Single player mode events
        this.networkManager.onSinglePlayerStarted((data) => {
            this.handleSinglePlayerStarted(data);
        });
    }
    
    // Handle local player taking damage
    handlePlayerDamaged(damageData) {
        // Update UI with new health
        this.uiManager.updateHUD({
            health: damageData.health,
            maxHealth: this.player.maxHealth
        });
        
        
    }
    
    // Handle local player death
    handlePlayerDied(deathData) {
        
        
        // Disable player controls
        this.disablePlayerControls();
        
        // Show death screen
        this.uiManager.showDeathScreen(deathData.stats);
        
        // Start respawn countdown
        this.startRespawnCountdown();
        
        // Update UI stats
        this.uiManager.updateHUD({
            health: 0,
            deaths: deathData.stats.deaths,
            score: deathData.stats.score
        });
    }
    
    // Handle respawn request from UI
    handleRespawnRequest() {
        if (this.player.canRespawn()) {
            this.respawnPlayer();
        }
    }
    
    // Handle network damage events (other players taking damage)
    handleNetworkDamage(damageData) {
        // If it's damage to the local player from server
        if (damageData.playerId === this.networkManager.getConnectionStatus().playerId) {
            this.player.takeDamage(damageData.damage, damageData.shooterId, damageData.weapon);
        }
        
        
    }
    
    // Handle network kill events
    handleNetworkKill(killData) {
        const localPlayerId = this.networkManager.getConnectionStatus().playerId;
        
        // If local player was killed
        if (killData.victimId === localPlayerId) {
            this.player.die(killData.killerId, killData.weapon);
        }
        
        // If local player got a kill
        if (killData.killerId === localPlayerId) {
            this.player.addKill(killData.victimId, killData.weapon, killData.isHeadshot);
            
            // Show score popup
            this.uiManager.showScorePopup({
                scoreGained: killData.killScore,
                isHeadshot: killData.isHeadshot
            });
            
            this.uiManager.updateHUD({
                kills: this.player.kills,
                score: this.player.score
            });
        }
        
        // Check if local player got an assist
        if (killData.assists) {
            killData.assists.forEach(assist => {
                if (assist.assisterId === localPlayerId) {
                    this.player.addAssist(killData.victimId, assist.damageDealt);
                    
                    // Show assist message
                    this.uiManager.showAssistMessage({
                        scoreGained: assist.scoreGained
                    });
                    
                    this.uiManager.updateHUD({
                        score: this.player.score
                    });
                }
            });
        }
        
        // Show kill feed message for all kills
        this.uiManager.showKillFeedMessage({
            killerName: killData.killerName,
            victimName: killData.victimName,
            weapon: killData.weapon,
            isHeadshot: killData.isHeadshot,
            killScore: killData.killScore
        });
        
        
    }
    
    // Handle network respawn events
    handleNetworkRespawn(respawnData) {
        // If local player respawned
        if (respawnData.playerId === this.networkManager.getConnectionStatus().playerId) {
            this.player.respawn({
                x: respawnData.position.x,
                y: respawnData.position.y,
                z: respawnData.position.z
            });
            
            this.enablePlayerControls();
            this.uiManager.hideDeathScreen();
        }
        
        
    }
    
    // Handle leaderboard request from UI
    handleLeaderboardRequest() {
        // If connected to server, request current game state
        if (this.networkManager.getConnectionStatus().isConnected) {
            // The leaderboard will be updated via game state updates
            
        } else {
            // For offline mode, create a simple leaderboard with just the local player
            const localLeaderboard = [{
                rank: 1,
                id: this.player.id,
                name: 'You',
                score: this.player.score,
                kills: this.player.kills,
                deaths: this.player.deaths,
                kdr: this.player.deaths > 0 ? (this.player.kills / this.player.deaths).toFixed(2) : this.player.kills.toFixed(2),
                isAlive: this.player.isAlive
            }];
            
            this.uiManager.updateLeaderboard(localLeaderboard);
        }
    }
    
    // Handle local player kill events
    handlePlayerKill(killData) {
        
        
        // Show score popup
        this.uiManager.showScorePopup({
            scoreGained: killData.scoreGained,
            isHeadshot: killData.isHeadshot
        });
        
        // Update HUD with new stats
        this.uiManager.updateHUD({
            kills: killData.kills,
            score: killData.score
        });
    }
    
    // Handle local player assist events
    handlePlayerAssist(assistData) {
        
        
        // Show assist message
        this.uiManager.showAssistMessage(assistData);
        
        // Update HUD with new score
        this.uiManager.updateHUD({
            score: assistData.score
        });
    }
    
    // Handle local player bonus score events
    handlePlayerBonusScore(bonusData) {
        
        
        // Show score popup
        this.uiManager.showScorePopup({
            scoreGained: bonusData.scoreGained,
            bonusType: bonusData.bonusType
        });
        
        // Update HUD with new score
        this.uiManager.updateHUD({
            score: bonusData.score
        });
    }
    
    // Handle game state updates from server
    handleGameStateUpdate(gameState) {
        
        
        // Update leaderboard if available
        if (gameState.leaderboard) {
            this.uiManager.updateLeaderboard(gameState.leaderboard);
        }
        
        // Update bots if available
        if (gameState.bots) {
            this.updateBotsFromGameState(gameState.bots);
        }
        
        // Update other game state as needed
        // This could include updating other players' positions, etc.
    }
    
    // Handle bot joined event
    handleBotJoined(botData) {
        
        this.addBot(botData);
    }
    
    // Handle bot left event
    handleBotLeft(botData) {
        
        this.removeBot(botData.botId);
    }
    
    // Handle bot respawned event
    handleBotRespawned(respawnData) {
        const bot = this.bots.get(respawnData.botId);
        if (bot) {
            bot.updateFromServer({
                ...bot.getStats(),
                position: respawnData.position,
                health: respawnData.health,
                isAlive: true
            });
            
        }
    }
    
    // Handle single player mode started
    handleSinglePlayerStarted(data) {
        
        this.gameMode = 'singleplayer';
        
        // Update UI to show single player mode
        if (this.uiManager) {
            this.uiManager.showSinglePlayerModeIndicator();
        }
        
        // Dispatch event for other systems
        document.dispatchEvent(new CustomEvent('singlePlayerModeStarted', {
            detail: {
                botCount: data.botCount,
                gameMode: this.gameMode
            }
        }));
    }
    
    // Add AI bot to the game
    addBot(botData) {
        if (this.bots.has(botData.id)) {
            // Bot already exists, update it
            const existingBot = this.bots.get(botData.id);
            existingBot.updateFromServer(botData);
            return existingBot;
        }
        
        // Create new bot
        const bot = new AIBotClient(botData);
        this.bots.set(botData.id, bot);
        
        // Add bot mesh to scene
        this.scene.add(bot.getMesh());
        
        
        return bot;
    }
    
    // Remove AI bot from the game
    removeBot(botId) {
        const bot = this.bots.get(botId);
        if (bot) {
            // Remove from scene
            this.scene.remove(bot.getMesh());
            
            // Dispose of resources
            bot.dispose();
            
            // Remove from map
            this.bots.delete(botId);
            
            
            return true;
        }
        return false;
    }
    
    // Update bots from game state
    updateBotsFromGameState(botsData) {
        // Update existing bots and add new ones
        botsData.forEach(botData => {
            if (this.bots.has(botData.id)) {
                // Update existing bot
                const bot = this.bots.get(botData.id);
                bot.updateFromServer(botData);
            } else {
                // Add new bot
                this.addBot(botData);
            }
        });
        
        // Remove bots that are no longer in the game state
        const currentBotIds = new Set(botsData.map(bot => bot.id));
        for (const [botId, bot] of this.bots) {
            if (!currentBotIds.has(botId)) {
                this.removeBot(botId);
            }
        }
        
        // Update UI bot count if in single player mode
        if (this.isSinglePlayerMode() && this.uiManager) {
            const aliveBots = Array.from(this.bots.values()).filter(bot => bot.isAlive).length;
            this.uiManager.updateBotCount(this.bots.size, aliveBots);
        }
    }
    
    // Start single player mode
    startSinglePlayerMode(options = {}) {
        if (this.networkManager.getConnectionStatus().isConnected) {
            const gameData = {
                difficulty: options.difficulty || 'medium',
                botCount: options.botCount || 4,
                gameMode: 'singleplayer'
            };
            
            this.networkManager.startSinglePlayer(gameData);
            
        } else {
            console.warn('Cannot start single player mode - not connected to server');
        }
    }
    
    // Add bot manually (for testing or custom games)
    addBotManually(difficulty = 'medium') {
        if (this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.addBot({ difficulty: difficulty });
        } else {
            console.warn('Cannot add bot - not connected to server');
        }
    }
    
    // Handle set difficulty request
    handleSetDifficulty(data) {
        if (this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.sendSetDifficulty(data.difficulty);
            
        } else {
            console.warn('Cannot set difficulty - not connected to server');
        }
    }
    
    // Handle set adaptive difficulty request
    handleSetAdaptiveDifficulty(data) {
        if (this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.sendSetDifficulty(null, data.enabled);
            
        } else {
            console.warn('Cannot set adaptive difficulty - not connected to server');
        }
    }
    
    // Handle apply difficulty to existing bots request
    handleApplyDifficultyToExistingBots(data) {
        if (this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.sendUpdateBotsDifficulty(data.difficulty);
            
        } else {
            console.warn('Cannot update bots difficulty - not connected to server');
        }
    }
    
    // Handle request difficulty stats
    handleRequestDifficultyStats() {
        if (this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.requestDifficultyStats();
        } else {
            console.warn('Cannot request difficulty stats - not connected to server');
        }
    }
    
    // Set up difficulty-related network callbacks
    setupDifficultyCallbacks() {
        // Difficulty set callback
        this.networkManager.onDifficultySet((data) => {
            
            if (this.uiManager) {
                // Update UI to reflect new difficulty
                this.uiManager.showConnectionStatus(`Difficulty set to ${data.difficulty}`, 'success');
            }
        });
        
        // Difficulty set failed callback
        this.networkManager.onDifficultySetFailed((data) => {
            console.error('Failed to set difficulty:', data.reason);
            if (this.uiManager) {
                this.uiManager.showConnectionStatus(`Failed to set difficulty: ${data.reason}`, 'error');
            }
        });
        
        // Adaptive difficulty set callback
        this.networkManager.onAdaptiveDifficultySet((data) => {
            
            if (this.uiManager) {
                const status = data.enabled ? 'enabled' : 'disabled';
                this.uiManager.showConnectionStatus(`Adaptive difficulty ${status}`, 'success');
            }
        });
        
        // Bots difficulty updated callback
        this.networkManager.onBotsDifficultyUpdated((data) => {
            
            if (this.uiManager) {
                this.uiManager.showConnectionStatus(`Updated ${data.botCount} bots to ${data.difficulty} difficulty`, 'success');
            }
        });
        
        // Bots difficulty update failed callback
        this.networkManager.onBotsDifficultyUpdateFailed((data) => {
            console.error('Failed to update bots difficulty:', data.reason);
            if (this.uiManager) {
                this.uiManager.showConnectionStatus(`Failed to update bots difficulty: ${data.reason}`, 'error');
            }
        });
        
        // Difficulty stats callback
        this.networkManager.onDifficultyStats((stats) => {
            
            if (this.uiManager) {
                this.uiManager.updateDifficultyStats(stats);
            }
        });
    }
    
    // Remove bot manually
    removeBotManually(botId) {
        if (this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.removeBot(botId);
        } else {
            console.warn('Cannot remove bot - not connected to server');
        }
    }
    
    // Start respawn countdown
    startRespawnCountdown() {
        if (this.respawnTimer) {
            clearInterval(this.respawnTimer);
        }
        
        this.respawnTimer = setInterval(() => {
            const timeRemaining = this.player.getRespawnTimeRemaining();
            this.uiManager.updateDeathScreenCountdown(timeRemaining);
            
            if (timeRemaining <= 0) {
                clearInterval(this.respawnTimer);
                this.respawnTimer = null;
            }
        }, 100); // Update every 100ms for smooth countdown
    }
    
    // Respawn the player
    respawnPlayer() {
        if (!this.player.canRespawn()) {
            return false;
        }
        
        // Get spawn position (could be from server or predefined)
        const spawnPosition = this.getSpawnPosition();
        
        // Respawn player
        this.player.respawn(spawnPosition);
        
        // Re-enable controls
        this.enablePlayerControls();
        
        // Hide death screen
        this.uiManager.hideDeathScreen();
        
        // Update UI
        this.uiManager.updateHUD({
            health: this.player.health,
            maxHealth: this.player.maxHealth
        });
        
        // Send respawn to server if connected
        if (this.networkManager.getConnectionStatus().isConnected) {
            this.networkManager.sendPlayerUpdate({
                position: this.player.position,
                rotation: this.player.rotation
            });
        }
        
        
        return true;
    }
    
    // Get spawn position
    getSpawnPosition() {
        // Basic spawn positions - could be enhanced with proper spawn point system
        const spawnPoints = [
            { x: 0, y: 2, z: 5 },
            { x: 10, y: 2, z: 0 },
            { x: -10, y: 2, z: 0 },
            { x: 0, y: 2, z: -10 },
            { x: 5, y: 2, z: 5 },
            { x: -5, y: 2, z: -5 }
        ];
        
        return spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
    }
    
    // Disable player controls during death
    disablePlayerControls() {
        // Disable movement by clearing input state
        if (this.player.keys) {
            Object.keys(this.player.keys).forEach(key => {
                this.player.keys[key] = false;
            });
        }
        
        // Disable weapon system
        if (this.weaponSystem) {
            this.weaponSystem.isMouseDown = false;
        }
    }
    
    // Re-enable player controls after respawn
    enablePlayerControls() {
        // Controls are automatically re-enabled through input handlers
        // This method exists for future enhancements
        
    }
    
    // Connect to multiplayer server
    connectToServer(playerName = null) {
        if (this.networkManager) {
            this.networkManager.connect(playerName);
        }
    }
    
    // Update game systems
    update(deltaTime) {
        if (!this.isGameActive) return;
        
        // Update performance monitoring
        if (this.performanceManager) {
            this.performanceManager.update();
        }
        
        // Update culling system
        if (this.cullingSystem && this.camera) {
            const cullingResult = this.cullingSystem.update(this.camera, this.scene);
            
            // Apply culling optimizations if needed
            if (cullingResult.stats.culledObjects > 0) {
                // Optionally log culling efficiency
                // 
            }
        }
        
        // Update LOD system
        if (this.lodSystem && this.camera) {
            this.lodSystem.update(this.camera);
        }
        
        // Update player (only if alive)
        if (this.player && this.player.isAlive) {
            this.player.update(deltaTime);
        }
        
        // Update AI bots
        this.updateBots(deltaTime);
        
        // Update weapon system
        if (this.weaponSystem) {
            this.weaponSystem.update(deltaTime);
        }
        
        // Update multiplayer sync
        if (this.multiplayerSync) {
            this.multiplayerSync.update();
        }
        
        // Update UI with current player stats
        if (this.uiManager && this.player) {
            const playerStats = this.player.getStats();
            const weaponStats = this.weaponSystem ? this.weaponSystem.getStatus() : null;
            
            this.uiManager.updateHUD(playerStats, weaponStats?.currentWeapon ? {
                currentWeapon: weaponStats.currentWeapon,
                ammo: weaponStats.currentWeapon.currentAmmo,
                maxAmmo: weaponStats.currentWeapon.maxAmmo,
                isReloading: weaponStats.currentWeapon.isReloading
            } : null);
        }
    }
    
    // Update all AI bots
    updateBots(deltaTime) {
        for (const [botId, bot] of this.bots) {
            bot.update(deltaTime, this.camera);
        }
    }
    
    // Handle weapon hit on other players
    handleWeaponHit(hitData) {
        // This would be called by the weapon system when hitting other players
        if (hitData.playerId && this.networkManager.getConnectionStatus().isConnected) {
            this.multiplayerSync.handleLocalPlayerDamage({
                victimId: hitData.playerId,
                damage: hitData.damage,
                weapon: hitData.weaponId,
                hitPoint: hitData.hitPoint
            });
        }
    }
    
    // Get game state
    getGameState() {
        return {
            isGameActive: this.isGameActive,
            gameMode: this.gameMode,
            player: this.player ? this.player.getStats() : null,
            botCount: this.bots.size,
            isConnected: this.networkManager ? this.networkManager.getConnectionStatus().isConnected : false,
            isSinglePlayer: this.gameMode === 'singleplayer'
        };
    }
    
    // Check if currently in single player mode
    isSinglePlayerMode() {
        return this.gameMode === 'singleplayer';
    }
    
    // Get single player mode statistics
    getSinglePlayerStats() {
        if (!this.isSinglePlayerMode()) {
            return null;
        }
        
        const aliveBots = Array.from(this.bots.values()).filter(bot => bot.isAlive).length;
        const totalBots = this.bots.size;
        
        return {
            gameMode: this.gameMode,
            totalBots: totalBots,
            aliveBots: aliveBots,
            playerStats: this.player ? this.player.getStats() : null,
            sessionTime: Date.now() - (this.sessionStartTime || Date.now())
        };
    }
    
    // Get performance statistics
    getPerformanceStats() {
        const stats = {
            performance: this.performanceManager ? this.performanceManager.getStats() : null,
            culling: this.cullingSystem ? this.cullingSystem.getStats() : null,
            lod: this.lodSystem ? this.lodSystem.getStats() : null
        };
        
        return stats;
    }
    
    // Register object for performance optimization
    registerObjectForOptimization(object, options = {}) {
        // Register for LOD if enabled
        if (this.lodSystem && options.enableLOD !== false) {
            this.lodSystem.registerObject(object, options.lodConfig);
        }
        
        // Set up culling properties
        if (this.cullingSystem) {
            this.cullingSystem.setupObjectForCulling(object, options.cullingConfig);
        }
    }
    
    // Update performance settings
    updatePerformanceSettings(settings) {
        if (this.performanceManager && settings.performance) {
            this.performanceManager.updateSettings(settings.performance);
        }
        
        if (this.cullingSystem && settings.culling) {
            this.cullingSystem.updateSettings(settings.culling);
        }
        
        if (this.lodSystem && settings.lod) {
            this.lodSystem.updateSettings(settings.lod);
        }
    }
    
    // Enable/disable performance optimizations
    setPerformanceOptimization(enabled) {
        if (this.performanceManager) {
            if (enabled) {
                this.performanceManager.startMonitoring();
            } else {
                this.performanceManager.stopMonitoring();
            }
        }
        
        if (this.cullingSystem) {
            this.cullingSystem.updateSettings({ 
                enableFrustumCulling: enabled,
                enableDistanceCulling: enabled 
            });
        }
        
        if (this.lodSystem) {
            this.lodSystem.updateSettings({ enabled: enabled });
        }
    }
    
    // Dispose of all systems
    dispose() {
        // Clear respawn timer
        if (this.respawnTimer) {
            clearInterval(this.respawnTimer);
            this.respawnTimer = null;
        }
        
        // Dispose of systems
        if (this.player) {
            this.player.dispose();
        }
        
        // Dispose of all bots
        for (const [botId, bot] of this.bots) {
            this.scene.remove(bot.getMesh());
            bot.dispose();
        }
        this.bots.clear();
        
        if (this.weaponSystem) {
            this.weaponSystem.dispose();
        }
        
        if (this.uiManager) {
            this.uiManager.dispose();
        }
        
        if (this.multiplayerSync) {
            this.multiplayerSync.dispose();
        }
        
        if (this.networkManager) {
            this.networkManager.dispose();
        }
        
        // Dispose of performance systems
        if (this.performanceManager) {
            this.performanceManager.stopMonitoring();
        }
        
        // Clear performance system references
        this.performanceManager = null;
        this.cullingSystem = null;
        this.lodSystem = null;
        
        this.isGameActive = false;
        
        
    }
}