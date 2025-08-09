// UI Integration Tests
import { UIManager } from '../ui-manager.js';

// Mock DOM environment for integration tests
const createMockElement = (tagName = 'div') => ({
    tagName: tagName.toUpperCase(),
    style: {},
    appendChild: jest.fn(),
    removeChild: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    textContent: '',
    innerHTML: '',
    id: '',
    className: '',
    children: [],
    parentNode: null,
    setAttribute: jest.fn(),
    getAttribute: jest.fn(),
    remove: jest.fn()
});

const mockDocument = {
    createElement: jest.fn((tagName) => createMockElement(tagName)),
    getElementById: jest.fn(() => createMockElement()),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    body: createMockElement('body'),
    head: createMockElement('head'),
    dispatchEvent: jest.fn()
};

global.document = mockDocument;
global.CustomEvent = jest.fn((type, options) => ({ type, ...options }));

describe('UI Integration Tests', () => {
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
    
    describe('Complete UI Workflow', () => {
        test('should handle complete game session workflow', () => {
            // 1. Game starts - UI should be initialized
            expect(uiManager.hudElement).toBeDefined();
            expect(uiManager.crosshairElement).toBeDefined();
            expect(uiManager.isMenuOpen).toBe(false);
            expect(uiManager.isDeathScreenVisible).toBe(false);
            
            // 2. Player takes damage - health should update
            const playerStats = {
                health: 75,
                maxHealth: 100,
                score: 100,
                kills: 1,
                deaths: 0
            };
            
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.health).toBe(75);
            expect(uiManager.playerStats.score).toBe(100);
            expect(uiManager.playerStats.kills).toBe(1);
            
            // 3. Player switches weapon - weapon UI should update
            const weaponStats = {
                currentWeapon: { name: 'Shotgun', id: 2 },
                ammo: 8,
                maxAmmo: 8,
                isReloading: false
            };
            
            uiManager.updateHUD(null, weaponStats);
            expect(uiManager.weaponStats.currentWeapon.name).toBe('Shotgun');
            expect(uiManager.weaponStats.ammo).toBe(8);
            
            // 4. Player shoots - crosshair should animate
            const weaponFiredEvent = new CustomEvent('weaponFired');
            document.dispatchEvent(weaponFiredEvent);
            
            // 5. Player opens menu - menu should show
            uiManager.showMenu();
            expect(uiManager.isMenuOpen).toBe(true);
            
            // 6. Player closes menu - menu should hide
            uiManager.hideMenu();
            expect(uiManager.isMenuOpen).toBe(false);
            
            // 7. Player dies - death screen should show
            uiManager.showDeathScreen({ score: 150, kills: 2, deaths: 1 });
            expect(uiManager.isDeathScreenVisible).toBe(true);
            
            // 8. Player respawns - death screen should hide and respawn event should fire
            uiManager.hideDeathScreen();
            expect(uiManager.isDeathScreenVisible).toBe(false);
            expect(mockDocument.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'playerRespawn' })
            );
        });
        
        test('should handle weapon switching and ammo management', () => {
            // Start with assault rifle
            let weaponStats = {
                currentWeapon: { name: 'Assault Rifle', id: 1 },
                ammo: 30,
                maxAmmo: 30,
                isReloading: false
            };
            
            uiManager.updateHUD(null, weaponStats);
            expect(uiManager.weaponStats.currentWeapon.id).toBe(1);
            expect(uiManager.weaponStats.ammo).toBe(30);
            
            // Fire some shots - ammo decreases
            weaponStats.ammo = 25;
            uiManager.updateHUD(null, weaponStats);
            expect(uiManager.weaponStats.ammo).toBe(25);
            
            // Start reloading
            weaponStats.isReloading = true;
            uiManager.updateHUD(null, weaponStats);
            expect(uiManager.weaponStats.isReloading).toBe(true);
            
            // Finish reloading
            weaponStats.isReloading = false;
            weaponStats.ammo = 30;
            uiManager.updateHUD(null, weaponStats);
            expect(uiManager.weaponStats.isReloading).toBe(false);
            expect(uiManager.weaponStats.ammo).toBe(30);
            
            // Switch to shotgun
            weaponStats = {
                currentWeapon: { name: 'Shotgun', id: 2 },
                ammo: 8,
                maxAmmo: 8,
                isReloading: false
            };
            
            uiManager.updateHUD(null, weaponStats);
            expect(uiManager.weaponStats.currentWeapon.id).toBe(2);
            expect(uiManager.weaponStats.ammo).toBe(8);
        });
        
        test('should handle health states and visual feedback', () => {
            // Full health - should be green
            let playerStats = { health: 100, maxHealth: 100 };
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.health).toBe(100);
            
            // Medium health - should be yellow
            playerStats.health = 50;
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.health).toBe(50);
            
            // Low health - should be red
            playerStats.health = 15;
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.health).toBe(15);
            
            // Critical health - should still be red
            playerStats.health = 5;
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.health).toBe(5);
        });
        
        test('should handle score progression and kill tracking', () => {
            let playerStats = {
                health: 100,
                maxHealth: 100,
                score: 0,
                kills: 0,
                deaths: 0
            };
            
            // Initial state
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.score).toBe(0);
            expect(uiManager.playerStats.kills).toBe(0);
            expect(uiManager.playerStats.deaths).toBe(0);
            
            // First kill
            playerStats.score = 100;
            playerStats.kills = 1;
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.score).toBe(100);
            expect(uiManager.playerStats.kills).toBe(1);
            
            // Multiple kills
            playerStats.score = 500;
            playerStats.kills = 5;
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.score).toBe(500);
            expect(uiManager.playerStats.kills).toBe(5);
            
            // Death occurs
            playerStats.deaths = 1;
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.deaths).toBe(1);
            
            // Continue playing after respawn
            playerStats.score = 750;
            playerStats.kills = 7;
            uiManager.updateHUD(playerStats);
            expect(uiManager.playerStats.score).toBe(750);
            expect(uiManager.playerStats.kills).toBe(7);
        });
    });
    
    describe('Event Handling Integration', () => {
        test('should handle ESC key for menu toggle', () => {
            // Simulate ESC key press
            const escKeyEvent = {
                code: 'Escape',
                preventDefault: jest.fn()
            };
            
            // Find the keydown event handler
            const keydownHandler = mockDocument.addEventListener.mock.calls
                .find(call => call[0] === 'keydown')[1];
            
            // Initially menu is closed
            expect(uiManager.isMenuOpen).toBe(false);
            
            // Press ESC - menu should open
            keydownHandler(escKeyEvent);
            expect(uiManager.isMenuOpen).toBe(true);
            
            // Press ESC again - menu should close
            keydownHandler(escKeyEvent);
            expect(uiManager.isMenuOpen).toBe(false);
        });
        
        test('should handle weapon fired event for crosshair animation', () => {
            const weaponFiredHandler = mockDocument.addEventListener.mock.calls
                .find(call => call[0] === 'weaponFired')[1];
            
            // Mock crosshair element
            const mockCrosshair = {
                style: {
                    transform: '',
                    opacity: ''
                }
            };
            uiManager.crosshairElement = mockCrosshair;
            
            // Trigger weapon fired event
            weaponFiredHandler();
            
            // Crosshair should be animated
            expect(mockCrosshair.style.transform).toBe('translate(-50%, -50%) scale(1.2)');
            expect(mockCrosshair.style.opacity).toBe('0.6');
        });
        
        test('should prevent menu opening when death screen is visible', () => {
            // Show death screen first
            uiManager.showDeathScreen();
            expect(uiManager.isDeathScreenVisible).toBe(true);
            
            // Try to open menu with ESC
            const escKeyEvent = { code: 'Escape' };
            const keydownHandler = mockDocument.addEventListener.mock.calls
                .find(call => call[0] === 'keydown')[1];
            
            keydownHandler(escKeyEvent);
            
            // Menu should not open
            expect(uiManager.isMenuOpen).toBe(false);
        });
    });
    
    describe('UI State Consistency', () => {
        test('should maintain consistent state across multiple updates', () => {
            // Initial state
            const initialPlayerStats = {
                health: 100,
                maxHealth: 100,
                score: 0,
                kills: 0,
                deaths: 0
            };
            
            const initialWeaponStats = {
                currentWeapon: { name: 'Assault Rifle', id: 1 },
                ammo: 30,
                maxAmmo: 30,
                isReloading: false
            };
            
            uiManager.updateHUD(initialPlayerStats, initialWeaponStats);
            
            // Verify initial state
            expect(uiManager.playerStats).toEqual(initialPlayerStats);
            expect(uiManager.weaponStats).toEqual(initialWeaponStats);
            
            // Partial update - only player stats
            const updatedPlayerStats = {
                health: 75,
                score: 150
            };
            
            uiManager.updateHUD(updatedPlayerStats);
            
            // Player stats should be updated, weapon stats should remain
            expect(uiManager.playerStats.health).toBe(75);
            expect(uiManager.playerStats.score).toBe(150);
            expect(uiManager.playerStats.kills).toBe(0); // unchanged
            expect(uiManager.weaponStats.currentWeapon.name).toBe('Assault Rifle'); // unchanged
            
            // Partial update - only weapon stats
            const updatedWeaponStats = {
                ammo: 20,
                isReloading: true
            };
            
            uiManager.updateHUD(null, updatedWeaponStats);
            
            // Weapon stats should be updated, player stats should remain
            expect(uiManager.weaponStats.ammo).toBe(20);
            expect(uiManager.weaponStats.isReloading).toBe(true);
            expect(uiManager.weaponStats.currentWeapon.name).toBe('Assault Rifle'); // unchanged
            expect(uiManager.playerStats.health).toBe(75); // unchanged
        });
        
        test('should handle rapid UI updates without state corruption', () => {
            // Simulate rapid updates like in a real game loop
            for (let i = 0; i < 100; i++) {
                const playerStats = {
                    health: Math.max(1, 100 - i),
                    score: i * 10,
                    kills: Math.floor(i / 10)
                };
                
                const weaponStats = {
                    ammo: Math.max(0, 30 - (i % 31)),
                    isReloading: (i % 31) === 30
                };
                
                uiManager.updateHUD(playerStats, weaponStats);
            }
            
            // Final state should be consistent
            expect(uiManager.playerStats.health).toBe(1);
            expect(uiManager.playerStats.score).toBe(990);
            expect(uiManager.playerStats.kills).toBe(9);
            expect(uiManager.weaponStats.ammo).toBe(0);
            expect(uiManager.weaponStats.isReloading).toBe(true);
        });
    });
    
    describe('Error Handling', () => {
        test('should handle missing DOM elements gracefully', () => {
            // Mock getElementById to return null for some elements
            mockDocument.getElementById.mockReturnValue(null);
            
            // Should not throw errors
            expect(() => {
                uiManager.updateHUD(
                    { health: 50, maxHealth: 100, score: 100 },
                    { currentWeapon: { name: 'Test', id: 1 }, ammo: 15, maxAmmo: 30 }
                );
            }).not.toThrow();
        });
        
        test('should handle invalid stats gracefully', () => {
            // Should not throw errors with invalid data
            expect(() => {
                uiManager.updateHUD(
                    { health: -10, maxHealth: 0, score: NaN },
                    { currentWeapon: null, ammo: undefined, maxAmmo: 'invalid' }
                );
            }).not.toThrow();
        });
    });
});