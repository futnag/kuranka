// AI Bot Class for FPS Game Server
class AIBot {
    constructor(id, difficulty = 'medium', spawnPosition = { x: 0, y: 1, z: 0 }) {
        this.id = id;
        this.name = `Bot_${id.substring(0, 6)}`;
        this.isBot = true;
        
        // Position and movement
        this.position = { ...spawnPosition };
        this.rotation = { x: 0, y: 0, z: 0 };
        this.velocity = { x: 0, y: 0, z: 0 };
        
        // Health and status
        this.health = 100;
        this.maxHealth = 100;
        this.isAlive = true;
        
        // Stats
        this.kills = 0;
        this.deaths = 0;
        this.score = 0;
        
        // Weapon system
        this.currentWeapon = 1;
        this.ammo = { primary: 30, secondary: 12, melee: 1 };
        this.lastShotTime = 0;
        
        // AI behavior properties
        this.difficulty = difficulty;
        this.target = null; // Current target player
        this.lastTargetUpdate = 0;
        
        // Get difficulty settings first
        const difficultySettings = AIBot.getDifficultySettings()[this.difficulty] || AIBot.getDifficultySettings().medium;
        this.targetUpdateInterval = difficultySettings.targetUpdateInterval;
        
        // Movement properties - use difficulty settings
        this.moveSpeed = difficultySettings.moveSpeed;
        this.runSpeed = difficultySettings.runSpeed;
        this.currentPath = [];
        this.pathIndex = 0;
        this.lastPathUpdate = 0;
        this.pathUpdateInterval = difficultySettings.pathUpdateInterval;
        
        // Combat properties - use new difficulty settings
        this.detectionRange = difficultySettings.detectionRange;
        this.shootingRange = difficultySettings.shootingRange;
        this.accuracy = difficultySettings.accuracy;
        this.reactionTime = difficultySettings.reactionTime;
        this.fireRate = difficultySettings.fireRate;
        
        // AI state
        this.state = 'patrol'; // patrol, chase, attack, search
        this.lastStateChange = Date.now();
        this.lastPlayerSeen = 0;
        this.searchDuration = difficultySettings.searchDuration;
        
        // Patrol behavior
        this.patrolPoints = this.generatePatrolPoints();
        this.currentPatrolIndex = 0;
        
        
    }
    
    // Get difficulty-based values with more granular settings
    getDifficultyValue(property, values) {
        return values[this.difficulty] || values.medium;
    }
    
    // Get comprehensive difficulty settings
    static getDifficultySettings() {
        return {
            easy: {
                detectionRange: 15,
                shootingRange: 12,
                accuracy: 0.6,
                reactionTime: 800,
                fireRate: 800,
                moveSpeed: 4.0,
                runSpeed: 6.0,
                targetUpdateInterval: 800,
                pathUpdateInterval: 1200,
                searchDuration: 2000,
                name: 'Easy',
                description: 'Slow reaction, poor accuracy, limited range'
            },
            medium: {
                detectionRange: 20,
                shootingRange: 18,
                accuracy: 0.75,
                reactionTime: 500,
                fireRate: 600,
                moveSpeed: 5.0,
                runSpeed: 8.0,
                targetUpdateInterval: 500,
                pathUpdateInterval: 1000,
                searchDuration: 3000,
                name: 'Medium',
                description: 'Balanced AI with moderate skills'
            },
            hard: {
                detectionRange: 25,
                shootingRange: 22,
                accuracy: 0.9,
                reactionTime: 200,
                fireRate: 400,
                moveSpeed: 6.0,
                runSpeed: 10.0,
                targetUpdateInterval: 300,
                pathUpdateInterval: 800,
                searchDuration: 4000,
                name: 'Hard',
                description: 'Fast reaction, high accuracy, aggressive behavior'
            },
            expert: {
                detectionRange: 30,
                shootingRange: 28,
                accuracy: 0.95,
                reactionTime: 100,
                fireRate: 300,
                moveSpeed: 7.0,
                runSpeed: 12.0,
                targetUpdateInterval: 200,
                pathUpdateInterval: 600,
                searchDuration: 5000,
                name: 'Expert',
                description: 'Elite AI with superior skills and tactics'
            }
        };
    }
    
    // Update difficulty settings dynamically
    updateDifficulty(newDifficulty) {
        if (!AIBot.getDifficultySettings()[newDifficulty]) {
            console.warn(`Invalid difficulty: ${newDifficulty}`);
            return false;
        }
        
        const oldDifficulty = this.difficulty;
        this.difficulty = newDifficulty;
        
        // Update all difficulty-dependent properties
        const settings = AIBot.getDifficultySettings()[newDifficulty];
        this.detectionRange = settings.detectionRange;
        this.shootingRange = settings.shootingRange;
        this.accuracy = settings.accuracy;
        this.reactionTime = settings.reactionTime;
        this.fireRate = settings.fireRate;
        this.moveSpeed = settings.moveSpeed;
        this.runSpeed = settings.runSpeed;
        this.targetUpdateInterval = settings.targetUpdateInterval;
        this.pathUpdateInterval = settings.pathUpdateInterval;
        this.searchDuration = settings.searchDuration;
        
        
        return true;
    }
    
    // Generate random patrol points around spawn area
    generatePatrolPoints() {
        const points = [];
        const baseX = this.position.x;
        const baseZ = this.position.z;
        const radius = 10;
        
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            points.push({
                x: baseX + Math.cos(angle) * radius,
                y: this.position.y,
                z: baseZ + Math.sin(angle) * radius
            });
        }
        
        return points;
    }
    
    // Main update loop for AI behavior
    update(deltaTime, players, gameRoom) {
        if (!this.isAlive) {
            return;
        }
        
        const currentTime = Date.now();
        
        // Update target periodically
        if (currentTime - this.lastTargetUpdate > this.targetUpdateInterval) {
            this.updateTarget(players);
            this.lastTargetUpdate = currentTime;
        }
        
        // Update AI state based on target and situation
        this.updateState(currentTime);
        
        // Execute behavior based on current state
        switch (this.state) {
            case 'patrol':
                this.patrolBehavior(deltaTime);
                break;
            case 'chase':
                this.chaseBehavior(deltaTime);
                break;
            case 'attack':
                this.attackBehavior(deltaTime, gameRoom);
                break;
            case 'search':
                this.searchBehavior(deltaTime);
                break;
            default:
                this.patrolBehavior(deltaTime);
                break;
        }
        
        // Update movement
        this.updateMovement(deltaTime);
    }
    
    // Find and select the best target
    updateTarget(players) {
        let bestTarget = null;
        let closestDistance = this.detectionRange;
        
        for (const [playerId, player] of players) {
            if (!player.isAlive || player.isBot) {
                continue;
            }
            
            const distance = this.getDistanceToPlayer(player);
            
            // Check if player is within detection range
            if (distance <= this.detectionRange) {
                // Check line of sight (simplified - just distance for now)
                if (this.hasLineOfSight(player)) {
                    if (distance < closestDistance) {
                        bestTarget = player;
                        closestDistance = distance;
                    }
                }
            }
        }
        
        // Update target if changed
        if (bestTarget !== this.target) {
            this.target = bestTarget;
            if (bestTarget) {
                this.lastPlayerSeen = Date.now();
                
            }
        }
    }
    
    // Update AI state machine
    updateState(currentTime) {
        const timeSinceStateChange = currentTime - this.lastStateChange;
        
        if (this.target && this.target.isAlive) {
            const distanceToTarget = this.getDistanceToPlayer(this.target);
            
            if (distanceToTarget <= this.shootingRange && this.hasLineOfSight(this.target)) {
                this.changeState('attack');
            } else if (distanceToTarget <= this.detectionRange) {
                this.changeState('chase');
            } else {
                this.changeState('search');
            }
        } else {
            // No target or target is dead
            if (this.state === 'search' && timeSinceStateChange < this.searchDuration) {
                // Continue searching
                return;
            } else if (currentTime - this.lastPlayerSeen < this.searchDuration) {
                // Recently lost target, search for it
                this.changeState('search');
            } else {
                this.changeState('patrol');
            }
        }
    }
    
    // Change AI state
    changeState(newState) {
        if (this.state !== newState) {
            
            this.state = newState;
            this.lastStateChange = Date.now();
        }
    }
    
    // Patrol behavior - move between patrol points
    patrolBehavior(deltaTime) {
        const currentPatrolPoint = this.patrolPoints[this.currentPatrolIndex];
        const distanceToPoint = this.getDistanceToPosition(currentPatrolPoint);
        
        if (distanceToPoint < 2.0) {
            // Reached patrol point, move to next one
            this.currentPatrolIndex = (this.currentPatrolIndex + 1) % this.patrolPoints.length;
        } else {
            // Move towards current patrol point
            this.moveTowardsPosition(currentPatrolPoint, this.moveSpeed * deltaTime);
        }
    }
    
    // Chase behavior - pursue the target
    chaseBehavior(deltaTime) {
        if (this.target && this.target.isAlive) {
            this.moveTowardsPosition(this.target.position, this.runSpeed * deltaTime);
            
            // Look at target
            this.lookAtPosition(this.target.position);
        }
    }
    
    // Attack behavior - shoot at target
    attackBehavior(deltaTime, gameRoom) {
        if (!this.target || !this.target.isAlive) {
            return;
        }
        
        // Look at target
        this.lookAtPosition(this.target.position);
        
        // Try to shoot
        const currentTime = Date.now();
        if (currentTime - this.lastShotTime > this.fireRate) {
            this.shootAtTarget(this.target, gameRoom);
            this.lastShotTime = currentTime;
        }
        
        // Move slightly to avoid being a stationary target
        const sideStep = Math.sin(currentTime * 0.001) * 0.5;
        this.position.x += sideStep * deltaTime;
    }
    
    // Search behavior - look for lost target
    searchBehavior(deltaTime) {
        // Rotate to search for target
        this.rotation.y += Math.PI * deltaTime; // Rotate 180 degrees per second
        
        // Move slightly while searching
        const moveDistance = this.moveSpeed * 0.5 * deltaTime;
        this.position.x += Math.cos(this.rotation.y) * moveDistance;
        this.position.z += Math.sin(this.rotation.y) * moveDistance;
    }
    
    // Shoot at target with accuracy based on difficulty
    shootAtTarget(target, gameRoom) {
        if (!target || !gameRoom) {
            return;
        }
        
        // Check ammo
        const weaponAmmoType = this.getWeaponAmmoType(this.currentWeapon);
        if (this.ammo[weaponAmmoType] <= 0) {
            // Try to reload or switch weapon
            this.reload();
            return;
        }
        
        // Calculate shot direction with accuracy modifier
        const direction = this.calculateShotDirection(target);
        
        // Apply accuracy - add random spread based on difficulty
        const spread = (1.0 - this.accuracy) * 0.2; // Max spread of 0.2 radians
        direction.x += (Math.random() - 0.5) * spread;
        direction.y += (Math.random() - 0.5) * spread;
        direction.z += (Math.random() - 0.5) * spread;
        
        // Normalize direction
        const length = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);
        direction.x /= length;
        direction.y /= length;
        direction.z /= length;
        
        // Create shoot data
        const shootData = {
            origin: { ...this.position },
            direction: direction,
            weapon: this.currentWeapon
        };
        
        // Handle shooting through game room
        gameRoom.handlePlayerShoot(this.id, shootData);
        
        
    }
    
    // Calculate direction to shoot at target
    calculateShotDirection(target) {
        // Lead the target based on their movement (simplified)
        let targetPos = { ...target.position };
        
        // Simple target leading - predict where target will be
        if (target.velocity) {
            const distance = this.getDistanceToPlayer(target);
            const projectileSpeed = this.getWeaponProjectileSpeed(this.currentWeapon);
            const timeToHit = distance / projectileSpeed;
            
            targetPos.x += target.velocity.x * timeToHit;
            targetPos.y += target.velocity.y * timeToHit;
            targetPos.z += target.velocity.z * timeToHit;
        }
        
        // Calculate direction vector
        const direction = {
            x: targetPos.x - this.position.x,
            y: targetPos.y - this.position.y,
            z: targetPos.z - this.position.z
        };
        
        return direction;
    }
    
    // Move towards a position
    moveTowardsPosition(targetPos, maxDistance) {
        const direction = {
            x: targetPos.x - this.position.x,
            y: targetPos.y - this.position.y,
            z: targetPos.z - this.position.z
        };
        
        const distance = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);
        
        if (distance > 0) {
            const moveDistance = Math.min(maxDistance, distance);
            const normalizedDirection = {
                x: direction.x / distance,
                y: direction.y / distance,
                z: direction.z / distance
            };
            
            this.position.x += normalizedDirection.x * moveDistance;
            this.position.z += normalizedDirection.z * moveDistance; // Don't move in Y for ground-based movement
            
            // Update rotation to face movement direction
            this.rotation.y = Math.atan2(normalizedDirection.x, normalizedDirection.z);
        }
    }
    
    // Look at a position
    lookAtPosition(targetPos) {
        const direction = {
            x: targetPos.x - this.position.x,
            y: targetPos.y - this.position.y,
            z: targetPos.z - this.position.z
        };
        
        // Calculate yaw (Y rotation)
        this.rotation.y = Math.atan2(direction.x, direction.z);
        
        // Calculate pitch (X rotation) - simplified
        const horizontalDistance = Math.sqrt(direction.x * direction.x + direction.z * direction.z);
        this.rotation.x = -Math.atan2(direction.y, horizontalDistance);
    }
    
    // Update movement and physics
    updateMovement(deltaTime) {
        // Apply basic physics (gravity, etc.)
        // For now, keep bot on ground level
        this.position.y = 1.0;
        
        // Clamp position to reasonable bounds
        this.position.x = Math.max(-50, Math.min(50, this.position.x));
        this.position.z = Math.max(-50, Math.min(50, this.position.z));
    }
    
    // Calculate distance to a player
    getDistanceToPlayer(player) {
        return this.getDistanceToPosition(player.position);
    }
    
    // Calculate distance to a position
    getDistanceToPosition(position) {
        const dx = this.position.x - position.x;
        const dy = this.position.y - position.y;
        const dz = this.position.z - position.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    
    // Check if bot has line of sight to target (simplified)
    hasLineOfSight(target) {
        // For now, just return true if within range
        // In a full implementation, this would do raycasting
        const distance = this.getDistanceToPlayer(target);
        return distance <= this.detectionRange;
    }
    
    // Get weapon ammo type
    getWeaponAmmoType(weaponId) {
        const ammoTypes = {
            1: 'primary',   // Assault rifle
            2: 'secondary', // Pistol
            3: 'melee'      // Knife
        };
        return ammoTypes[weaponId] || 'primary';
    }
    
    // Get weapon projectile speed
    getWeaponProjectileSpeed(weaponId) {
        const speeds = {
            1: 100, // Assault rifle
            2: 120, // Pistol
            3: 0    // Knife (melee)
        };
        return speeds.hasOwnProperty(weaponId) ? speeds[weaponId] : 100;
    }
    
    // Reload current weapon
    reload() {
        const weaponAmmoType = this.getWeaponAmmoType(this.currentWeapon);
        const maxAmmo = this.getWeaponMaxAmmo(this.currentWeapon);
        
        this.ammo[weaponAmmoType] = maxAmmo;
        
    }
    
    // Get weapon max ammo
    getWeaponMaxAmmo(weaponId) {
        const maxAmmos = {
            1: 30, // Assault rifle
            2: 12, // Pistol
            3: 1   // Knife
        };
        return maxAmmos[weaponId] || 30;
    }
    
    // Switch weapon based on situation
    switchWeapon(preferredWeapon = null) {
        if (preferredWeapon && preferredWeapon !== this.currentWeapon) {
            this.currentWeapon = preferredWeapon;
            
        }
    }
    
    // Take damage
    takeDamage(amount, attackerId = null, weaponId = null) {
        if (!this.isAlive || amount <= 0) {
            return false;
        }
        
        const previousHealth = this.health;
        this.health = Math.max(0, this.health - amount);
        
        
        
        // If damaged, become more aggressive
        if (attackerId && this.state === 'patrol') {
            this.changeState('search');
        }
        
        // Check for death
        if (this.health <= 0) {
            this.die(attackerId, weaponId);
            return true; // Bot died
        }
        
        return false; // Bot survived
    }
    
    // Handle bot death
    die(killerId = null, weaponId = null) {
        if (!this.isAlive) {
            return;
        }
        
        this.isAlive = false;
        this.deaths++;
        
        
        
        // Reset state
        this.state = 'patrol';
        this.target = null;
    }
    
    // Respawn the bot
    respawn(spawnPosition = null) {
        if (this.isAlive) {
            return false;
        }
        
        // Reset health and status
        this.health = this.maxHealth;
        this.isAlive = true;
        
        // Set spawn position
        if (spawnPosition) {
            this.position = { ...spawnPosition };
        } else {
            // Use original spawn position
            this.position = { x: 0, y: 1, z: 0 };
        }
        
        // Reset ammo
        this.ammo = { primary: 30, secondary: 12, melee: 1 };
        this.currentWeapon = 1;
        
        // Reset AI state
        this.state = 'patrol';
        this.target = null;
        this.lastStateChange = Date.now();
        
        // Generate new patrol points around spawn
        this.patrolPoints = this.generatePatrolPoints();
        this.currentPatrolIndex = 0;
        
        
        
        return true;
    }
    
    // Get bot data for network synchronization
    getNetworkData() {
        return {
            id: this.id,
            name: this.name,
            isBot: true,
            position: this.position,
            rotation: this.rotation,
            health: this.health,
            maxHealth: this.maxHealth,
            isAlive: this.isAlive,
            currentWeapon: this.currentWeapon,
            ammo: this.ammo,
            kills: this.kills,
            deaths: this.deaths,
            score: this.score,
            state: this.state,
            difficulty: this.difficulty
        };
    }
    
    // Get bot stats
    getStats() {
        return {
            kills: this.kills,
            deaths: this.deaths,
            score: this.score,
            health: this.health,
            maxHealth: this.maxHealth,
            isAlive: this.isAlive,
            difficulty: this.difficulty,
            state: this.state
        };
    }
}

module.exports = AIBot;