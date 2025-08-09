// GameRoom - Manages individual game room state and logic
const AIBot = require('./ai-bot');

class GameRoom {
    constructor(id, maxPlayers = 16) {
        this.id = id;
        this.maxPlayers = maxPlayers;
        this.players = new Map(); // playerId -> player data
        this.bots = new Map(); // botId -> AI bot instance
        this.projectiles = new Map(); // projectileId -> projectile data
        this.gameMode = 'deathmatch';
        this.isActive = true;
        this.createdAt = Date.now();
        
        // Bot management
        this.maxBots = 8; // Maximum number of AI bots
        this.botSpawnDelay = 5000; // 5 seconds delay before spawning new bot
        this.lastBotSpawn = 0;
        
        // Difficulty management
        this.defaultDifficulty = 'medium';
        this.allowedDifficulties = ['easy', 'medium', 'hard', 'expert'];
        this.adaptiveDifficulty = true; // Whether to automatically adjust difficulty
        
        // Game state update interval
        this.updateInterval = setInterval(() => {
            this.update();
        }, 1000 / 60); // 60 FPS server tick rate
    }
    
    addPlayer(player) {
        if (this.players.size >= this.maxPlayers) {
            return false; // Room is full
        }
        
        // Set spawn position (basic implementation)
        player.position = this.getSpawnPosition();
        
        // Initialize player health and stats if not set
        if (player.health === undefined) player.health = 100;
        if (player.maxHealth === undefined) player.maxHealth = 100;
        if (player.isAlive === undefined) player.isAlive = true;
        if (player.kills === undefined) player.kills = 0;
        if (player.deaths === undefined) player.deaths = 0;
        if (player.score === undefined) player.score = 0;
        if (player.ammo === undefined) player.ammo = { primary: 30, secondary: 12, melee: 1 };
        if (player.currentWeapon === undefined) player.currentWeapon = 1;
        
        this.players.set(player.id, player);
        
        
        return true;
    }
    
    removePlayer(playerId) {
        const player = this.players.get(playerId);
        if (player) {
            this.players.delete(playerId);
            
            
            // If room is empty, we could clean it up (for now, keep it active)
            return true;
        }
        return false;
    }
    
    getPlayer(playerId) {
        return this.players.get(playerId);
    }
    
    getSpawnPosition() {
        // Basic spawn positions - can be enhanced later with proper spawn points
        const spawnPoints = [
            { x: 0, y: 1, z: 0 },
            { x: 10, y: 1, z: 0 },
            { x: -10, y: 1, z: 0 },
            { x: 0, y: 1, z: 10 },
            { x: 0, y: 1, z: -10 },
            { x: 10, y: 1, z: 10 },
            { x: -10, y: 1, z: -10 },
            { x: 10, y: 1, z: -10 },
            { x: -10, y: 1, z: 10 }
        ];
        
        return spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
    }
    
    handlePlayerShoot(playerId, shootData) {
        const player = this.players.get(playerId);
        if (!player || !player.isAlive) return;
        
        // Check ammo
        const weaponAmmoType = this.getWeaponAmmoType(player.currentWeapon);
        if (player.ammo[weaponAmmoType] <= 0) {
            return; // No ammo
        }
        
        // Consume ammo
        player.ammo[weaponAmmoType]--;
        
        // Create projectile
        const projectileId = `${playerId}_${Date.now()}_${Math.random()}`;
        const projectile = {
            id: projectileId,
            playerId: playerId,
            position: { ...shootData.origin },
            direction: { ...shootData.direction },
            weapon: player.currentWeapon,
            damage: this.getWeaponDamage(player.currentWeapon),
            speed: this.getWeaponProjectileSpeed(player.currentWeapon),
            createdAt: Date.now()
        };
        
        this.projectiles.set(projectileId, projectile);
        
        // Broadcast shoot event to all players in room
        this.broadcastToRoom('player-shoot', {
            playerId: playerId,
            projectile: projectile,
            ammo: player.ammo
        });
    }
    
    getWeaponAmmoType(weaponId) {
        const ammoTypes = {
            1: 'primary',   // Assault rifle
            2: 'secondary', // Pistol
            3: 'melee'      // Knife
        };
        return ammoTypes[weaponId] || 'primary';
    }
    
    getWeaponDamage(weaponId) {
        const damages = {
            1: 25,  // Assault rifle
            2: 35,  // Pistol
            3: 75   // Knife
        };
        return damages[weaponId] || 25;
    }
    
    getWeaponProjectileSpeed(weaponId) {
        const speeds = {
            1: 100, // Assault rifle
            2: 120, // Pistol
            3: 0    // Knife (melee)
        };
        return speeds.hasOwnProperty(weaponId) ? speeds[weaponId] : 100;
    }
    
    update() {
        const currentTime = Date.now();
        const deltaTime = 0.016; // Assuming 60 FPS
        
        // Update AI bots
        this.updateBots(deltaTime);
        
        // Update projectiles
        const projectilesToRemove = [];
        
        for (const [projectileId, projectile] of this.projectiles) {
            // Remove old projectiles (after 2 seconds)
            if (currentTime - projectile.createdAt > 2000) {
                projectilesToRemove.push(projectileId);
                continue;
            }
            
            // Update projectile position
            projectile.position.x += projectile.direction.x * projectile.speed * deltaTime;
            projectile.position.y += projectile.direction.y * projectile.speed * deltaTime;
            projectile.position.z += projectile.direction.z * projectile.speed * deltaTime;
            
            // Check for hits (basic implementation)
            this.checkProjectileHits(projectile);
        }
        
        // Remove expired projectiles
        projectilesToRemove.forEach(id => {
            this.projectiles.delete(id);
        });
        
        // Manage bot spawning for single player mode
        this.manageBotSpawning(currentTime);
        
        // Broadcast game state update (less frequently than projectile updates)
        if (currentTime % 100 < 16) { // Every ~100ms
            this.broadcastGameState();
        }
    }
    
    checkProjectileHits(projectile) {
        const hitRadius = 0.5; // Basic hit detection radius
        
        // Check hits against players
        for (const [playerId, player] of this.players) {
            if (playerId === projectile.playerId || !player.isAlive) continue;
            
            // Simple distance check
            const distance = Math.sqrt(
                Math.pow(projectile.position.x - player.position.x, 2) +
                Math.pow(projectile.position.y - player.position.y, 2) +
                Math.pow(projectile.position.z - player.position.z, 2)
            );
            
            if (distance <= hitRadius) {
                this.handlePlayerHit(playerId, projectile);
                this.projectiles.delete(projectile.id);
                return;
            }
        }
        
        // Check hits against bots
        for (const [botId, bot] of this.bots) {
            if (botId === projectile.playerId || !bot.isAlive) continue;
            
            // Simple distance check
            const distance = Math.sqrt(
                Math.pow(projectile.position.x - bot.position.x, 2) +
                Math.pow(projectile.position.y - bot.position.y, 2) +
                Math.pow(projectile.position.z - bot.position.z, 2)
            );
            
            if (distance <= hitRadius) {
                this.handleBotHit(botId, projectile);
                this.projectiles.delete(projectile.id);
                return;
            }
        }
    }
    
    handlePlayerHit(playerId, projectile) {
        const player = this.players.get(playerId);
        const shooter = this.players.get(projectile.playerId);
        
        if (!player || !shooter || !player.isAlive) return;
        
        // Apply damage
        const previousHealth = player.health;
        player.health = Math.max(0, player.health - projectile.damage);
        
        // Track damage dealt for assist scoring
        if (!player.damageDealtBy) {
            player.damageDealtBy = new Map();
        }
        
        const currentDamage = player.damageDealtBy.get(projectile.playerId) || 0;
        player.damageDealtBy.set(projectile.playerId, currentDamage + projectile.damage);
        
        if (player.health <= 0) {
            // Player died
            player.isAlive = false;
            player.deaths++;
            
            // Calculate kill score and award to killer
            const killScore = this.calculateKillScore(projectile.weapon, false); // TODO: Add headshot detection
            shooter.kills++;
            shooter.score += killScore;
            
            // Award assist scores to other players who damaged the victim
            const assistData = this.calculateAssistScores(playerId, projectile.playerId);
            
            // Broadcast kill event with score information
            this.broadcastToRoom('player-killed', {
                victimId: playerId,
                killerId: projectile.playerId,
                weapon: projectile.weapon,
                killerName: shooter.name,
                victimName: player.name,
                killScore: killScore,
                killerTotalScore: shooter.score,
                assists: assistData
            });
            
            // Clear damage tracking for the dead player
            player.damageDealtBy = new Map();
            
            // Update player states in game state
            this.broadcastGameState();
            
            // Respawn after 3 seconds
            setTimeout(() => {
                this.respawnPlayer(playerId);
            }, 3000);
        } else {
            // Player took damage but survived
            this.broadcastToRoom('player-damaged', {
                playerId: playerId,
                damage: projectile.damage,
                health: player.health,
                previousHealth: previousHealth,
                shooterId: projectile.playerId,
                shooterName: shooter.name
            });
            
            // Update game state with new health
            this.broadcastGameState();
        }
    }
    
    // Calculate score for a kill based on weapon and shot type
    calculateKillScore(weaponId = null, isHeadshot = false) {
        let baseScore = 100; // Base kill score
        
        // Weapon-based score modifiers
        const weaponScores = {
            1: 100, // Assault rifle - standard
            2: 120, // Pistol - slightly higher for skill
            3: 150  // Knife - highest for melee kill
        };
        
        if (weaponId && weaponScores[weaponId]) {
            baseScore = weaponScores[weaponId];
        }
        
        // Headshot bonus
        if (isHeadshot) {
            baseScore += 50;
        }
        
        return baseScore;
    }
    
    // Calculate assist scores for players who damaged the victim
    calculateAssistScores(victimId, killerId) {
        const victim = this.players.get(victimId);
        const assistData = [];
        
        if (!victim || !victim.damageDealtBy) {
            return assistData;
        }
        
        // Award assist points to players who dealt damage (excluding the killer)
        victim.damageDealtBy.forEach((damageDealt, assisterId) => {
            if (assisterId !== killerId && damageDealt > 0) {
                const assister = this.players.get(assisterId);
                if (assister) {
                    const assistScore = Math.floor(damageDealt * 0.5); // 0.5 points per damage dealt
                    assister.score += assistScore;
                    
                    assistData.push({
                        assisterId: assisterId,
                        assisterName: assister.name,
                        damageDealt: damageDealt,
                        scoreGained: assistScore,
                        assisterTotalScore: assister.score
                    });
                    
                    
                }
            }
        });
        
        return assistData;
    }
    
    respawnPlayer(playerId) {
        const player = this.players.get(playerId);
        if (!player) return;
        
        player.health = 100;
        player.isAlive = true;
        player.position = this.getSpawnPosition();
        player.ammo = { primary: 30, secondary: 12, melee: 1 };
        
        this.broadcastToRoom('player-respawned', {
            playerId: playerId,
            position: player.position,
            health: player.health,
            ammo: player.ammo
        });
    }
    
    handlePlayerDamage(attackerId, damageData) {
        const attacker = this.players.get(attackerId);
        const victim = this.players.get(damageData.victimId);
        
        if (!attacker || !victim || !victim.isAlive || attackerId === damageData.victimId) {
            return; // Invalid damage attempt
        }
        
        // Validate damage data
        if (!damageData.damage || damageData.damage <= 0 || damageData.damage > 100) {
            return; // Invalid damage amount
        }
        
        // Track damage dealt for assist scoring
        if (!victim.damageDealtBy) {
            victim.damageDealtBy = new Map();
        }
        
        const currentDamage = victim.damageDealtBy.get(attackerId) || 0;
        victim.damageDealtBy.set(attackerId, currentDamage + damageData.damage);
        
        // Apply damage
        const previousHealth = victim.health;
        victim.health = Math.max(0, victim.health - damageData.damage);
        
        if (victim.health <= 0) {
            // Player died
            victim.isAlive = false;
            victim.deaths++;
            
            // Calculate kill score and award to killer
            const killScore = this.calculateKillScore(damageData.weapon || attacker.currentWeapon, damageData.isHeadshot || false);
            attacker.kills++;
            attacker.score += killScore;
            
            // Award assist scores to other players who damaged the victim
            const assistData = this.calculateAssistScores(damageData.victimId, attackerId);
            
            // Broadcast kill event with score information
            this.broadcastToRoom('player-killed', {
                victimId: damageData.victimId,
                killerId: attackerId,
                weapon: damageData.weapon || attacker.currentWeapon,
                killerName: attacker.name,
                victimName: victim.name,
                damage: damageData.damage,
                killScore: killScore,
                killerTotalScore: attacker.score,
                assists: assistData,
                isHeadshot: damageData.isHeadshot || false
            });
            
            // Clear damage tracking for the dead player
            victim.damageDealtBy = new Map();
            
            // Respawn after 3 seconds
            setTimeout(() => {
                this.respawnPlayer(damageData.victimId);
            }, 3000);
        } else {
            // Player took damage but survived
            this.broadcastToRoom('player-damaged', {
                playerId: damageData.victimId,
                damage: damageData.damage,
                health: victim.health,
                previousHealth: previousHealth,
                shooterId: attackerId,
                shooterName: attacker.name,
                weapon: damageData.weapon || attacker.currentWeapon
            });
        }
        
        // Update game state
        this.broadcastGameState();
    }
    
    broadcastToRoom(event, data) {
        // This would be called by GameServer to broadcast to all players in room
        // For now, we'll store the events to be sent by the GameServer
        if (!this.pendingBroadcasts) {
            this.pendingBroadcasts = [];
        }
        this.pendingBroadcasts.push({ event, data });
    }
    
    broadcastGameState() {
        const gameState = this.getGameState();
        this.broadcastToRoom('game-state-update', gameState);
    }
    
    getGameState() {
        const players = Array.from(this.players.values());
        const bots = Array.from(this.bots.values()).map(bot => bot.getNetworkData());
        const projectiles = Array.from(this.projectiles.values());
        
        return {
            roomId: this.id,
            gameMode: this.gameMode,
            players: players,
            bots: bots,
            projectiles: projectiles,
            playerCount: this.players.size,
            botCount: this.bots.size,
            maxPlayers: this.maxPlayers,
            leaderboard: this.getLeaderboard()
        };
    }
    
    // Get current leaderboard sorted by score
    getLeaderboard() {
        const players = Array.from(this.players.values());
        const bots = Array.from(this.bots.values());
        
        // Combine players and bots
        const allEntities = [...players, ...bots];
        
        // Sort entities by score (descending), then by kills (descending), then by deaths (ascending)
        return allEntities
            .filter(entity => entity.score !== undefined && entity.kills !== undefined && entity.deaths !== undefined)
            .sort((a, b) => {
                // Primary sort: Score (descending)
                if (b.score !== a.score) {
                    return b.score - a.score;
                }
                
                // Secondary sort: Kills (descending)
                if (b.kills !== a.kills) {
                    return b.kills - a.kills;
                }
                
                // Tertiary sort: Deaths (ascending - fewer deaths is better)
                return a.deaths - b.deaths;
            })
            .map((entity, index) => ({
                rank: index + 1,
                id: entity.id,
                name: entity.name,
                score: entity.score,
                kills: entity.kills,
                deaths: entity.deaths,
                kdr: entity.deaths > 0 ? (entity.kills / entity.deaths).toFixed(2) : entity.kills.toFixed(2),
                isAlive: entity.isAlive,
                isBot: entity.isBot || false
            }));
    }
    
    // Get top players for end-game summary
    getTopPlayers(limit = 5) {
        return this.getLeaderboard().slice(0, limit);
    }
    
    getPlayerCount() {
        return this.players.size;
    }
    
    isFull() {
        return this.players.size >= this.maxPlayers;
    }
    
    isEmpty() {
        return this.players.size === 0;
    }
    
    // AI Bot Management Methods
    
    // Update all AI bots
    updateBots(deltaTime) {
        for (const [botId, bot] of this.bots) {
            if (bot.isAlive) {
                bot.update(deltaTime, this.players, this);
            }
        }
    }
    
    // Add AI bot to the room
    addBot(difficulty = 'medium', spawnPosition = null) {
        if (this.bots.size >= this.maxBots) {
            return null; // Too many bots
        }
        
        const botId = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const spawn = spawnPosition || this.getSpawnPosition();
        
        const bot = new AIBot(botId, difficulty, spawn);
        this.bots.set(botId, bot);
        
        
        
        // Broadcast bot joined event
        this.broadcastToRoom('bot-joined', bot.getNetworkData());
        
        return bot;
    }
    
    // Remove AI bot from the room
    removeBot(botId) {
        const bot = this.bots.get(botId);
        if (bot) {
            this.bots.delete(botId);
            
            
            // Broadcast bot left event
            this.broadcastToRoom('bot-left', { botId: botId });
            
            return true;
        }
        return false;
    }
    
    // Handle bot taking damage
    handleBotHit(botId, projectile) {
        const bot = this.bots.get(botId);
        const shooter = this.players.get(projectile.playerId) || this.bots.get(projectile.playerId);
        
        if (!bot || !shooter || !bot.isAlive) return;
        
        // Apply damage to bot
        const died = bot.takeDamage(projectile.damage, projectile.playerId, projectile.weapon);
        
        if (died) {
            // Bot died - award kill to shooter
            if (shooter.kills !== undefined) {
                shooter.kills++;
                const killScore = this.calculateKillScore(projectile.weapon, false);
                shooter.score += killScore;
                
                // Broadcast kill event
                this.broadcastToRoom('player-killed', {
                    victimId: botId,
                    killerId: projectile.playerId,
                    weapon: projectile.weapon,
                    killerName: shooter.name || shooter.id,
                    victimName: bot.name,
                    killScore: killScore,
                    killerTotalScore: shooter.score,
                    assists: []
                });
                
                // Handle bot death in single player mode
                this.handleBotDeathInSinglePlayer(botId);
            }
        } else {
            // Bot took damage but survived
            this.broadcastToRoom('player-damaged', {
                playerId: botId,
                damage: projectile.damage,
                health: bot.health,
                shooterId: projectile.playerId,
                shooterName: shooter.name || shooter.id
            });
        }
        
        // Update game state
        this.broadcastGameState();
    }
    
    // Respawn a bot
    respawnBot(botId) {
        const bot = this.bots.get(botId);
        if (bot && !bot.isAlive) {
            const spawnPosition = this.getSpawnPosition();
            bot.respawn(spawnPosition);
            
            // Broadcast bot respawn event
            this.broadcastToRoom('bot-respawned', {
                botId: botId,
                position: bot.position,
                health: bot.health
            });
            
            
        }
    }
    
    // Handle bot death in single player mode - respawn or replace with new bot
    handleBotDeathInSinglePlayer(botId) {
        if (this.gameMode !== 'singleplayer') {
            return;
        }
        
        const bot = this.bots.get(botId);
        if (!bot) {
            return;
        }
        
        // In single player mode, always respawn bots after a delay
        setTimeout(() => {
            if (this.bots.has(botId)) {
                this.respawnBot(botId);
            } else {
                // Bot was removed, spawn a new one to maintain count
                const difficulty = this.determineBotDifficulty();
                this.addBot(difficulty);
            }
        }, 3000); // 3 second respawn delay
    }
    
    // Manage bot spawning for single player mode
    manageBotSpawning(currentTime) {
        // Only manage bots in single player mode
        if (this.gameMode !== 'singleplayer') {
            return;
        }
        
        // Only spawn bots if there are human players
        const humanPlayerCount = Array.from(this.players.values()).filter(p => !p.isBot).length;
        
        if (humanPlayerCount > 0) {
            const aliveBotCount = this.getAliveBotCount();
            const targetBotCount = this.getTargetBotCount();
            
            // Spawn new bots if we're below target and enough time has passed
            if (aliveBotCount < targetBotCount && currentTime - this.lastBotSpawn > this.botSpawnDelay) {
                const difficulty = this.determineBotDifficulty();
                const newBot = this.addBot(difficulty);
                
                if (newBot) {
                    this.lastBotSpawn = currentTime;
                    console.log(`Bot spawned. Alive bots: ${aliveBotCount + 1}/${targetBotCount}`);
                }
            }
        }
    }
    
    // Determine bot difficulty based on room state
    determineBotDifficulty() {
        // If adaptive difficulty is disabled, use default
        if (!this.adaptiveDifficulty) {
            return this.defaultDifficulty;
        }
        
        const difficulties = this.allowedDifficulties;
        
        // Get average player performance to adjust difficulty
        const humanPlayers = Array.from(this.players.values()).filter(p => !p.isBot);
        
        if (humanPlayers.length === 0) {
            return this.defaultDifficulty;
        }
        
        // Calculate average K/D ratio of human players
        let totalKDR = 0;
        let validPlayers = 0;
        
        humanPlayers.forEach(player => {
            if (player.kills !== undefined && player.deaths !== undefined) {
                const kdr = player.deaths > 0 ? player.kills / player.deaths : player.kills;
                totalKDR += kdr;
                validPlayers++;
            }
        });
        
        if (validPlayers === 0) {
            return this.defaultDifficulty;
        }
        
        const avgKDR = totalKDR / validPlayers;
        
        // Adjust difficulty based on player performance
        if (avgKDR < 0.3) {
            // Player struggling significantly
            return Math.random() < 0.8 ? 'easy' : 'medium';
        } else if (avgKDR < 0.7) {
            // Player struggling
            return Math.random() < 0.6 ? 'easy' : 'medium';
        } else if (avgKDR > 2.0) {
            // Player dominating
            return Math.random() < 0.8 ? 'expert' : 'hard';
        } else if (avgKDR > 1.3) {
            // Player doing well
            return Math.random() < 0.6 ? 'hard' : 'medium';
        } else {
            // Balanced performance, use mixed difficulties
            const balancedDifficulties = ['easy', 'medium', 'hard'];
            return balancedDifficulties[Math.floor(Math.random() * balancedDifficulties.length)];
        }
    }
    
    // Set default difficulty for new bots
    setDefaultDifficulty(difficulty) {
        if (!this.allowedDifficulties.includes(difficulty)) {
            console.warn(`Invalid difficulty: ${difficulty}. Allowed: ${this.allowedDifficulties.join(', ')}`);
            return false;
        }
        
        this.defaultDifficulty = difficulty;
        
        return true;
    }
    
    // Enable/disable adaptive difficulty
    setAdaptiveDifficulty(enabled) {
        this.adaptiveDifficulty = enabled;
        
    }
    
    // Update difficulty for all existing bots
    updateAllBotsDifficulty(difficulty) {
        if (!this.allowedDifficulties.includes(difficulty)) {
            console.warn(`Invalid difficulty: ${difficulty}`);
            return false;
        }
        
        let updatedCount = 0;
        for (const [botId, bot] of this.bots) {
            if (bot.updateDifficulty(difficulty)) {
                updatedCount++;
            }
        }
        
        
        
        // Broadcast difficulty change to clients
        this.broadcastToRoom('bots-difficulty-updated', {
            difficulty: difficulty,
            botCount: updatedCount
        });
        
        return true;
    }
    
    // Get difficulty statistics for the room
    getDifficultyStats() {
        const stats = {
            defaultDifficulty: this.defaultDifficulty,
            adaptiveDifficulty: this.adaptiveDifficulty,
            allowedDifficulties: this.allowedDifficulties,
            botDifficulties: {},
            totalBots: this.bots.size
        };
        
        // Count bots by difficulty
        for (const [botId, bot] of this.bots) {
            const difficulty = bot.difficulty;
            stats.botDifficulties[difficulty] = (stats.botDifficulties[difficulty] || 0) + 1;
        }
        
        return stats;
    }
    
    // Set game mode (affects bot behavior)
    setGameMode(mode) {
        this.gameMode = mode;
        
        // Adjust bot behavior based on game mode
        if (mode === 'singleplayer') {
            // Ensure we have bots for single player
            this.ensureBotsForSinglePlayer();
        }
    }
    
    // Ensure adequate bots for single player mode
    ensureBotsForSinglePlayer() {
        const targetBotCount = this.getTargetBotCount();
        
        while (this.bots.size < targetBotCount) {
            const difficulty = this.determineBotDifficulty();
            const bot = this.addBot(difficulty);
            if (!bot) {
                break; // Failed to add bot, stop trying
            }
        }
        
        
    }
    
    // Get target bot count based on player count and game mode
    getTargetBotCount() {
        const humanPlayerCount = Array.from(this.players.values()).filter(p => !p.isBot).length;
        
        if (this.gameMode === 'singleplayer') {
            // In single player, maintain 3-6 bots depending on player count
            return Math.min(Math.max(3, humanPlayerCount * 2), 6);
        }
        
        return 0; // No bots in multiplayer mode by default
    }
    
    // Get all entities (players + bots) for AI targeting
    getAllEntities() {
        const entities = new Map();
        
        // Add players
        for (const [id, player] of this.players) {
            entities.set(id, player);
        }
        
        // Add bots
        for (const [id, bot] of this.bots) {
            entities.set(id, bot);
        }
        
        return entities;
    }
    
    // Get bot count
    getBotCount() {
        return this.bots.size;
    }
    
    // Get alive bot count
    getAliveBotCount() {
        return Array.from(this.bots.values()).filter(bot => bot.isAlive).length;
    }
    
    destroy() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
        this.players.clear();
        this.bots.clear();
        this.projectiles.clear();
        this.isActive = false;
        
    }
}

module.exports = GameRoom;