// Score System Tests
import { Player } from '../player.js';
import { UIManager } from '../ui-manager.js';

// Mock DOM environment
global.document = {
    createElement: jest.fn(() => ({
        style: {},
        appendChild: jest.fn(),
        addEventListener: jest.fn(),
        remove: jest.fn(),
        innerHTML: '',
        textContent: '',
        className: '',
        parentNode: { removeChild: jest.fn() }
    })),
    body: {
        appendChild: jest.fn(),
        removeChild: jest.fn()
    },
    head: {
        appendChild: jest.fn()
    },
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
    getElementById: jest.fn(() => null),
    querySelectorAll: jest.fn(() => [])
};

// Mock CustomEvent properly for JSDOM
global.CustomEvent = class CustomEvent {
    constructor(type, options = {}) {
        this.type = type;
        this.detail = options.detail;
        this.bubbles = options.bubbles || false;
        this.cancelable = options.cancelable || false;
    }
};

// Mock Three.js
jest.mock('three', () => ({
    Vector3: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({ 
        x, y, z, 
        clone: jest.fn(() => ({ x, y, z })), 
        copy: jest.fn(), 
        set: jest.fn(),
        add: jest.fn(),
        sub: jest.fn(),
        normalize: jest.fn(),
        multiplyScalar: jest.fn(),
        length: jest.fn(() => 1)
    })),
    Euler: jest.fn().mockImplementation((x = 0, y = 0, z = 0) => ({ 
        x, y, z, 
        copy: jest.fn(), 
        set: jest.fn() 
    })),
    CapsuleGeometry: jest.fn(),
    SphereGeometry: jest.fn(),
    MeshLambertMaterial: jest.fn(),
    Mesh: jest.fn().mockImplementation(() => ({
        position: { copy: jest.fn(), set: jest.fn() },
        rotation: { copy: jest.fn(), set: jest.fn() },
        add: jest.fn(),
        visible: true,
        geometry: { dispose: jest.fn() },
        material: { dispose: jest.fn() },
        children: []
    }))
}));

describe('Score System', () => {
    let player;
    let uiManager;
    
    beforeEach(() => {
        player = new Player('test-player', { x: 0, y: 2, z: 5 });
        uiManager = new UIManager();
        
        // Reset mocks
        jest.clearAllMocks();
    });
    
    afterEach(() => {
        if (player) {
            player.dispose();
        }
        if (uiManager) {
            uiManager.dispose();
        }
    });
    
    describe('Player Score Calculation', () => {
        test('should calculate basic kill score correctly', () => {
            const score = player.calculateKillScore(1, false); // Assault rifle, no headshot
            expect(score).toBe(100);
        });
        
        test('should calculate pistol kill score correctly', () => {
            const score = player.calculateKillScore(2, false); // Pistol, no headshot
            expect(score).toBe(120);
        });
        
        test('should calculate knife kill score correctly', () => {
            const score = player.calculateKillScore(3, false); // Knife, no headshot
            expect(score).toBe(150);
        });
        
        test('should add headshot bonus correctly', () => {
            const normalScore = player.calculateKillScore(1, false);
            const headshotScore = player.calculateKillScore(1, true);
            expect(headshotScore).toBe(normalScore + 50);
        });
        
        test('should handle unknown weapon ID', () => {
            const score = player.calculateKillScore(999, false);
            expect(score).toBe(100); // Should default to base score
        });
    });
    
    describe('Kill Tracking', () => {
        test('should increment kill count and score on kill', () => {
            const initialKills = player.kills;
            const initialScore = player.score;
            
            player.addKill('victim-1', 1, false);
            
            expect(player.kills).toBe(initialKills + 1);
            expect(player.score).toBe(initialScore + 100);
        });
        
        test('should dispatch kill event', () => {
            player.addKill('victim-1', 1, false);
            
            expect(global.CustomEvent).toHaveBeenCalledWith('playerKill', {
                detail: expect.objectContaining({
                    killerId: 'test-player',
                    victimId: 'victim-1',
                    weaponId: 1,
                    isHeadshot: false,
                    scoreGained: 100,
                    kills: 1,
                    score: 100
                })
            });
        });
        
        test('should handle headshot kills correctly', () => {
            player.addKill('victim-1', 1, true);
            
            expect(player.score).toBe(150); // 100 base + 50 headshot bonus
            expect(global.CustomEvent).toHaveBeenCalledWith('playerKill', {
                detail: expect.objectContaining({
                    isHeadshot: true,
                    scoreGained: 150
                })
            });
        });
    });
    
    describe('Assist System', () => {
        test('should calculate assist score correctly', () => {
            const initialScore = player.score;
            const damageDealt = 60;
            
            player.addAssist('victim-1', damageDealt);
            
            const expectedAssistScore = Math.floor(damageDealt * 0.5);
            expect(player.score).toBe(initialScore + expectedAssistScore);
        });
        
        test('should dispatch assist event', () => {
            player.addAssist('victim-1', 60);
            
            expect(global.CustomEvent).toHaveBeenCalledWith('playerAssist', {
                detail: expect.objectContaining({
                    assisterId: 'test-player',
                    victimId: 'victim-1',
                    damageDealt: 60,
                    scoreGained: 30,
                    score: 30
                })
            });
        });
        
        test('should handle zero damage assist', () => {
            const initialScore = player.score;
            
            player.addAssist('victim-1', 0);
            
            expect(player.score).toBe(initialScore); // No score change
        });
    });
    
    describe('Bonus Score System', () => {
        test('should add bonus score correctly', () => {
            const initialScore = player.score;
            const bonusAmount = 50;
            
            player.addBonusScore('multikill', bonusAmount);
            
            expect(player.score).toBe(initialScore + bonusAmount);
        });
        
        test('should dispatch bonus score event', () => {
            player.addBonusScore('multikill', 50);
            
            expect(global.CustomEvent).toHaveBeenCalledWith('playerBonusScore', {
                detail: expect.objectContaining({
                    playerId: 'test-player',
                    bonusType: 'multikill',
                    scoreGained: 50,
                    score: 50
                })
            });
        });
    });
    
    describe('Player Stats', () => {
        test('should return correct stats', () => {
            player.kills = 5;
            player.deaths = 2;
            player.score = 650;
            player.health = 75;
            
            const stats = player.getStats();
            
            expect(stats).toEqual({
                kills: 5,
                deaths: 2,
                score: 650,
                health: 75,
                maxHealth: 100,
                isAlive: true
            });
        });
        
        test('should track death count correctly', () => {
            const initialDeaths = player.deaths;
            
            player.die('killer-1', 1);
            
            expect(player.deaths).toBe(initialDeaths + 1);
            expect(player.isAlive).toBe(false);
        });
    });
});

describe('UI Score Display', () => {
    let uiManager;
    
    beforeEach(() => {
        // Reset document.createElement to be a proper jest mock
        global.document.createElement = jest.fn(() => ({
            style: {},
            appendChild: jest.fn(),
            addEventListener: jest.fn(),
            remove: jest.fn(),
            innerHTML: '',
            textContent: '',
            className: '',
            id: '',
            parentNode: { removeChild: jest.fn() }
        }));
        
        uiManager = new UIManager();
        jest.clearAllMocks();
    });
    
    afterEach(() => {
        if (uiManager) {
            uiManager.dispose();
        }
    });
    
    describe('Leaderboard Display', () => {
        test('should create leaderboard with correct structure', () => {
            const mockLeaderboard = [
                {
                    rank: 1,
                    id: 'player1',
                    name: 'Player 1',
                    score: 500,
                    kills: 5,
                    deaths: 1,
                    kdr: '5.00',
                    isAlive: true
                },
                {
                    rank: 2,
                    id: 'player2',
                    name: 'Player 2',
                    score: 300,
                    kills: 3,
                    deaths: 2,
                    kdr: '1.50',
                    isAlive: false
                }
            ];
            
            const scoreboardElement = uiManager.showLiveScoreboard(mockLeaderboard, false);
            
            expect(scoreboardElement).toBeDefined();
            expect(scoreboardElement.id).toBe('liveScoreboard');
        });
        
        test('should update leaderboard data', () => {
            const mockLeaderboard = [
                {
                    rank: 1,
                    id: 'player1',
                    name: 'Player 1',
                    score: 500,
                    kills: 5,
                    deaths: 1,
                    kdr: '5.00',
                    isAlive: true
                }
            ];
            
            uiManager.updateLeaderboard(mockLeaderboard);
            
            expect(uiManager.currentLeaderboard).toEqual(mockLeaderboard);
        });
        
        test('should toggle scoreboard visibility', () => {
            expect(uiManager.isScoreboardVisible).toBe(false);
            
            uiManager.toggleScoreboard();
            
            expect(global.document.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'requestLeaderboard' })
            );
        });
    });
    
    describe('Kill Feed', () => {
        test('should show kill feed message', () => {
            const killData = {
                killerName: 'Player1',
                victimName: 'Player2',
                weapon: 1,
                isHeadshot: false,
                killScore: 100
            };
            
            uiManager.showKillFeedMessage(killData);
            
            expect(global.document.createElement).toHaveBeenCalledWith('div');
        });
        
        test('should show headshot kill feed message', () => {
            const killData = {
                killerName: 'Player1',
                victimName: 'Player2',
                weapon: 1,
                isHeadshot: true,
                killScore: 150
            };
            
            uiManager.showKillFeedMessage(killData);
            
            expect(global.document.createElement).toHaveBeenCalledWith('div');
        });
    });
    
    describe('Score Popups', () => {
        test('should show kill score popup', () => {
            const scoreData = {
                scoreGained: 100,
                isHeadshot: false
            };
            
            uiManager.showScorePopup(scoreData);
            
            expect(global.document.createElement).toHaveBeenCalledWith('div');
        });
        
        test('should show headshot score popup', () => {
            const scoreData = {
                scoreGained: 150,
                isHeadshot: true
            };
            
            uiManager.showScorePopup(scoreData);
            
            expect(global.document.createElement).toHaveBeenCalledWith('div');
        });
        
        test('should show assist message', () => {
            const assistData = {
                scoreGained: 30
            };
            
            uiManager.showAssistMessage(assistData);
            
            expect(global.document.createElement).toHaveBeenCalledWith('div');
        });
    });
});