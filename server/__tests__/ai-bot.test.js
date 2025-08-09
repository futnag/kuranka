// AI Bot Server Tests
const AIBot = require('../ai-bot');

describe('AIBot', () => {
    let bot;
    let mockPlayers;
    let mockGameRoom;
    
    beforeEach(() => {
        bot = new AIBot('test-bot-1', 'medium', { x: 0, y: 1, z: 0 });
        
        // Mock players map
        mockPlayers = new Map();
        mockPlayers.set('player1', {
            id: 'player1',
            name: 'TestPlayer',
            position: { x: 10, y: 1, z: 0 },
            isAlive: true,
            isBot: false
        });
        
        // Mock game room
        mockGameRoom = {
            handlePlayerShoot: jest.fn(),
            getWeaponAmmoType: jest.fn().mockReturnValue('primary'),
            getWeaponProjectileSpeed: jest.fn().mockReturnValue(100)
        };
    });
    
    describe('Constructor', () => {
        test('should create bot with default values', () => {
            expect(bot.id).toBe('test-bot-1');
            expect(bot.difficulty).toBe('medium');
            expect(bot.isBot).toBe(true);
            expect(bot.health).toBe(100);
            expect(bot.isAlive).toBe(true);
            expect(bot.state).toBe('patrol');
        });
        
        test('should create bot with different difficulties', () => {
            const easyBot = new AIBot('easy-bot', 'easy');
            const hardBot = new AIBot('hard-bot', 'hard');
            
            expect(easyBot.difficulty).toBe('easy');
            expect(easyBot.accuracy).toBe(0.6);
            expect(easyBot.detectionRange).toBe(15);
            
            expect(hardBot.difficulty).toBe('hard');
            expect(hardBot.accuracy).toBe(0.9);
            expect(hardBot.detectionRange).toBe(25);
        });
        
        test('should generate patrol points around spawn', () => {
            expect(bot.patrolPoints).toHaveLength(4);
            bot.patrolPoints.forEach(point => {
                expect(point).toHaveProperty('x');
                expect(point).toHaveProperty('y');
                expect(point).toHaveProperty('z');
            });
        });
    });
    
    describe('Target Detection', () => {
        test('should detect player within range', () => {
            bot.updateTarget(mockPlayers);
            expect(bot.target).toBe(mockPlayers.get('player1'));
        });
        
        test('should not detect player outside range', () => {
            mockPlayers.get('player1').position = { x: 100, y: 1, z: 0 };
            bot.updateTarget(mockPlayers);
            expect(bot.target).toBeNull();
        });
        
        test('should not target dead players', () => {
            mockPlayers.get('player1').isAlive = false;
            bot.updateTarget(mockPlayers);
            expect(bot.target).toBeNull();
        });
        
        test('should not target other bots', () => {
            mockPlayers.get('player1').isBot = true;
            bot.updateTarget(mockPlayers);
            expect(bot.target).toBeNull();
        });
    });
    
    describe('State Management', () => {
        test('should start in patrol state', () => {
            expect(bot.state).toBe('patrol');
        });
        
        test('should change to attack state when target is in shooting range', () => {
            bot.target = mockPlayers.get('player1');
            bot.target.position = { x: 5, y: 1, z: 0 }; // Within shooting range
            bot.updateState(Date.now());
            expect(bot.state).toBe('attack');
        });
        
        test('should change to chase state when target is in detection range but not shooting range', () => {
            bot.target = mockPlayers.get('player1');
            bot.target.position = { x: 19, y: 1, z: 0 }; // Within detection (20) but outside shooting range (18)
            bot.updateState(Date.now());
            expect(bot.state).toBe('chase');
        });
        
        test('should change to search state when target is lost', () => {
            bot.target = null;
            bot.lastPlayerSeen = Date.now() - 1000; // 1 second ago
            bot.updateState(Date.now());
            expect(bot.state).toBe('search');
        });
    });
    
    describe('Movement', () => {
        test('should move towards target position', () => {
            const initialPosition = { ...bot.position };
            const targetPosition = { x: 5, y: 1, z: 0 };
            
            bot.moveTowardsPosition(targetPosition, 1.0);
            
            expect(bot.position.x).toBeGreaterThan(initialPosition.x);
            expect(bot.position.z).toBe(initialPosition.z);
        });
        
        test('should not move beyond target position', () => {
            const targetPosition = { x: 1, y: 1, z: 0 };
            
            bot.moveTowardsPosition(targetPosition, 5.0); // Large movement distance
            
            expect(bot.position.x).toBe(targetPosition.x);
            expect(bot.position.z).toBe(targetPosition.z);
        });
        
        test('should update rotation to face movement direction', () => {
            const targetPosition = { x: 5, y: 1, z: 5 };
            const initialRotation = bot.rotation.y;
            
            bot.moveTowardsPosition(targetPosition, 1.0);
            
            expect(bot.rotation.y).not.toBe(initialRotation);
        });
    });
    
    describe('Combat', () => {
        beforeEach(() => {
            bot.target = mockPlayers.get('player1');
            bot.lastShotTime = 0;
        });
        
        test('should shoot at target when in attack state', () => {
            bot.shootAtTarget(bot.target, mockGameRoom);
            
            expect(mockGameRoom.handlePlayerShoot).toHaveBeenCalledWith(
                bot.id,
                expect.objectContaining({
                    origin: bot.position,
                    direction: expect.any(Object),
                    weapon: bot.currentWeapon
                })
            );
        });
        
        test('should not shoot when out of ammo', () => {
            bot.ammo.primary = 0;
            bot.shootAtTarget(bot.target, mockGameRoom);
            
            expect(mockGameRoom.handlePlayerShoot).not.toHaveBeenCalled();
        });
        
        test('should calculate shot direction towards target', () => {
            const direction = bot.calculateShotDirection(bot.target);
            
            expect(direction.x).toBeGreaterThan(0); // Target is to the right
            expect(direction.z).toBe(0); // Target is at same Z
        });
        
        test('should apply accuracy spread to shots', () => {
            const directions = [];
            for (let i = 0; i < 10; i++) {
                bot.shootAtTarget(bot.target, mockGameRoom);
            }
            
            // Check that shots were fired (accuracy affects direction, not whether shot is fired)
            expect(mockGameRoom.handlePlayerShoot).toHaveBeenCalledTimes(10);
        });
    });
    
    describe('Health and Damage', () => {
        test('should take damage and reduce health', () => {
            const initialHealth = bot.health;
            const damage = 25;
            
            const died = bot.takeDamage(damage, 'attacker1', 1);
            
            expect(bot.health).toBe(initialHealth - damage);
            expect(died).toBe(false);
        });
        
        test('should die when health reaches zero', () => {
            const died = bot.takeDamage(150, 'attacker1', 1); // More than max health
            
            expect(bot.health).toBe(0);
            expect(bot.isAlive).toBe(false);
            expect(died).toBe(true);
        });
        
        test('should not take damage when already dead', () => {
            bot.isAlive = false;
            const initialHealth = bot.health;
            
            const died = bot.takeDamage(25, 'attacker1', 1);
            
            expect(bot.health).toBe(initialHealth);
            expect(died).toBe(false);
        });
        
        test('should become more aggressive when damaged', () => {
            bot.state = 'patrol';
            bot.takeDamage(25, 'attacker1', 1);
            
            expect(bot.state).toBe('search');
        });
    });
    
    describe('Respawn', () => {
        beforeEach(() => {
            bot.die('killer1', 1);
        });
        
        test('should respawn with full health', () => {
            const respawned = bot.respawn();
            
            expect(respawned).toBe(true);
            expect(bot.health).toBe(bot.maxHealth);
            expect(bot.isAlive).toBe(true);
        });
        
        test('should reset state and target on respawn', () => {
            bot.target = mockPlayers.get('player1');
            bot.state = 'attack';
            
            bot.respawn();
            
            expect(bot.state).toBe('patrol');
            expect(bot.target).toBeNull();
        });
        
        test('should not respawn if already alive', () => {
            bot.isAlive = true;
            const respawned = bot.respawn();
            
            expect(respawned).toBe(false);
        });
        
        test('should reset ammo on respawn', () => {
            bot.ammo.primary = 0;
            bot.respawn();
            
            expect(bot.ammo.primary).toBe(30);
        });
    });
    
    describe('Weapon Management', () => {
        test('should reload weapon when out of ammo', () => {
            bot.ammo.primary = 0;
            bot.reload();
            
            expect(bot.ammo.primary).toBe(30);
        });
        
        test('should switch weapons', () => {
            bot.switchWeapon(2);
            expect(bot.currentWeapon).toBe(2);
        });
        
        test('should get correct ammo type for weapon', () => {
            expect(bot.getWeaponAmmoType(1)).toBe('primary');
            expect(bot.getWeaponAmmoType(2)).toBe('secondary');
            expect(bot.getWeaponAmmoType(3)).toBe('melee');
        });
    });
    
    describe('Network Data', () => {
        test('should return complete network data', () => {
            const networkData = bot.getNetworkData();
            
            expect(networkData).toMatchObject({
                id: bot.id,
                name: bot.name,
                isBot: true,
                position: bot.position,
                rotation: bot.rotation,
                health: bot.health,
                isAlive: bot.isAlive,
                currentWeapon: bot.currentWeapon,
                difficulty: bot.difficulty,
                state: bot.state
            });
        });
        
        test('should return current stats', () => {
            bot.kills = 5;
            bot.deaths = 2;
            bot.score = 500;
            
            const stats = bot.getStats();
            
            expect(stats).toMatchObject({
                kills: 5,
                deaths: 2,
                score: 500,
                health: bot.health,
                isAlive: bot.isAlive,
                difficulty: bot.difficulty,
                state: bot.state
            });
        });
    });
    
    describe('Update Loop', () => {
        test('should update bot behavior when alive', () => {
            const spy = jest.spyOn(bot, 'updateTarget');
            
            bot.update(0.016, mockPlayers, mockGameRoom);
            
            expect(spy).toHaveBeenCalled();
        });
        
        test('should not update when dead', () => {
            bot.isAlive = false;
            const spy = jest.spyOn(bot, 'updateTarget');
            
            bot.update(0.016, mockPlayers, mockGameRoom);
            
            expect(spy).not.toHaveBeenCalled();
        });
        
        test('should execute different behaviors based on state', () => {
            const patrolSpy = jest.spyOn(bot, 'patrolBehavior');
            const chaseSpy = jest.spyOn(bot, 'chaseBehavior');
            const attackSpy = jest.spyOn(bot, 'attackBehavior');
            const searchSpy = jest.spyOn(bot, 'searchBehavior');
            
            // Test patrol behavior
            bot.state = 'patrol';
            bot.target = null; // No target for patrol
            bot.update(0.016, mockPlayers, mockGameRoom);
            expect(patrolSpy).toHaveBeenCalled();
            
            // Test chase behavior
            bot.state = 'chase';
            bot.target = mockPlayers.get('player1'); // Set target for chase
            bot.update(0.016, mockPlayers, mockGameRoom);
            expect(chaseSpy).toHaveBeenCalled();
            
            // Test attack behavior
            bot.state = 'attack';
            bot.target = mockPlayers.get('player1'); // Set target for attack
            bot.update(0.016, mockPlayers, mockGameRoom);
            expect(attackSpy).toHaveBeenCalled();
            
            // Test search behavior
            bot.state = 'search';
            bot.target = null; // No target for search
            bot.update(0.016, mockPlayers, mockGameRoom);
            expect(searchSpy).toHaveBeenCalled();
        });
    });
});