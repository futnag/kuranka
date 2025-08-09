// Basic UI Tests - Simplified for core functionality
import { UIManager } from '../ui-manager.js';

// Simple DOM mock
const mockElement = () => ({
    style: {},
    appendChild: jest.fn(),
    addEventListener: jest.fn(),
    textContent: '',
    innerHTML: '',
    id: '',
    remove: jest.fn()
});

global.document = {
    createElement: jest.fn(() => mockElement()),
    getElementById: jest.fn(() => mockElement()),
    addEventListener: jest.fn(),
    body: mockElement(),
    head: mockElement(),
    dispatchEvent: jest.fn()
};

global.CustomEvent = jest.fn((type) => ({ type }));

describe('UI Manager Basic Tests', () => {
    let uiManager;
    
    beforeEach(() => {
        jest.clearAllMocks();
        uiManager = new UIManager();
    });
    
    afterEach(() => {
        if (uiManager) {
            uiManager.dispose();
        }
    });
    
    test('should initialize successfully', () => {
        expect(uiManager).toBeDefined();
        expect(uiManager.playerStats).toBeDefined();
        expect(uiManager.weaponStats).toBeDefined();
    });
    
    test('should have default player stats', () => {
        expect(uiManager.playerStats.health).toBe(100);
        expect(uiManager.playerStats.maxHealth).toBe(100);
        expect(uiManager.playerStats.score).toBe(0);
        expect(uiManager.playerStats.kills).toBe(0);
        expect(uiManager.playerStats.deaths).toBe(0);
    });
    
    test('should update player stats', () => {
        const newStats = {
            health: 75,
            score: 150,
            kills: 2
        };
        
        uiManager.updateHUD(newStats);
        
        expect(uiManager.playerStats.health).toBe(75);
        expect(uiManager.playerStats.score).toBe(150);
        expect(uiManager.playerStats.kills).toBe(2);
        expect(uiManager.playerStats.maxHealth).toBe(100); // Should remain unchanged
    });
    
    test('should update weapon stats', () => {
        const weaponStats = {
            currentWeapon: { name: 'Shotgun', id: 2 },
            ammo: 8,
            maxAmmo: 8,
            isReloading: false
        };
        
        uiManager.updateHUD(null, weaponStats);
        
        expect(uiManager.weaponStats.currentWeapon.name).toBe('Shotgun');
        expect(uiManager.weaponStats.ammo).toBe(8);
        expect(uiManager.weaponStats.maxAmmo).toBe(8);
        expect(uiManager.weaponStats.isReloading).toBe(false);
    });
    
    test('should handle menu state', () => {
        expect(uiManager.isMenuOpen).toBe(false);
        
        uiManager.showMenu();
        expect(uiManager.isMenuOpen).toBe(true);
        
        uiManager.hideMenu();
        expect(uiManager.isMenuOpen).toBe(false);
    });
    
    test('should handle death screen state', () => {
        expect(uiManager.isDeathScreenVisible).toBe(false);
        
        uiManager.showDeathScreen();
        expect(uiManager.isDeathScreenVisible).toBe(true);
        
        uiManager.hideDeathScreen();
        expect(uiManager.isDeathScreenVisible).toBe(false);
    });
    
    test('should return current state', () => {
        const state = uiManager.getState();
        
        expect(state).toHaveProperty('isMenuOpen');
        expect(state).toHaveProperty('isDeathScreenVisible');
        expect(state).toHaveProperty('playerStats');
        expect(state).toHaveProperty('weaponStats');
    });
    
    test('should dispose without errors', () => {
        expect(() => {
            uiManager.dispose();
        }).not.toThrow();
    });
});