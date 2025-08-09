// UI Manager Tests
import { UIManager } from '../ui-manager.js';

// Mock DOM environment
const createMockElement = () => ({
    style: {},
    appendChild: jest.fn(),
    addEventListener: jest.fn(),
    textContent: '',
    innerHTML: '',
    id: '',
    remove: jest.fn()
});

const mockDocument = {
    createElement: jest.fn(() => createMockElement()),
    getElementById: jest.fn(() => createMockElement()),
    addEventListener: jest.fn(),
    body: {
        appendChild: jest.fn(),
        removeChild: jest.fn(),
        style: {}
    },
    head: {
        appendChild: jest.fn()
    },
    dispatchEvent: jest.fn()
};

// Mock global document and CustomEvent
global.document = mockDocument;
global.CustomEvent = jest.fn((type, options) => ({ type, ...options }));

describe('UIManager', () => {
    let uiManager;
    
    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();
        
        // Create fresh UI manager instance
        uiManager = new UIManager();
    });
    
    afterEach(() => {
        if (uiManager) {
            uiManager.dispose();
        }
    });
    
    describe('Initialization', () => {
        test('should initialize with default player stats', () => {
            expect(uiManager.playerStats).toEqual({
                health: 100,
                maxHealth: 100,
                score: 0,
                kills: 0,
                deaths: 0
            });
        });
        
        test('should initialize with default weapon stats', () => {
            expect(uiManager.weaponStats).toEqual({
                currentWeapon: null,
                ammo: 0,
                maxAmmo: 0,
                isReloading: false
            });
        });
        
        test('should create all UI elements', () => {
            expect(uiManager.hudElement).toBeDefined();
            expect(uiManager.crosshairElement).toBeDefined();
            expect(uiManager.menuElement).toBeDefined();
            expect(uiManager.deathScreenElement).toBeDefined();
        });
        
        test('should start with menu and death screen hidden', () => {
            expect(uiManager.isMenuOpen).toBe(false);
            expect(uiManager.isDeathScreenVisible).toBe(false);
        });
    });
    
    describe('HUD Updates', () => {
        test('should update player health display', () => {
            const mockHealthBarFill = { style: { width: '', background: '' } };
            const mockHealthText = { textContent: '' };
            
            mockDocument.getElementById
                .mockReturnValueOnce(mockHealthBarFill)
                .mockReturnValueOnce(mockHealthText);
            
            const playerStats = {
                health: 75,
                maxHealth: 100
            };
            
            uiManager.updateHUD(playerStats);
            
            expect(uiManager.playerStats.health).toBe(75);
            expect(mockHealthBarFill.style.width).toBe('75%');
            expect(mockHealthText.textContent).toBe('75 / 100');
        });
        
        test('should change health bar color based on health percentage', () => {
            const mockHealthBarFill = { style: { width: '', background: '' } };
            const mockHealthText = { textContent: '' };
            
            mockDocument.getElementById
                .mockReturnValue(mockHealthBarFill)
                .mockReturnValueOnce(mockHealthText);
            
            // Test high health (green)
            uiManager.updateHUD({ health: 80, maxHealth: 100 });
            expect(mockHealthBarFill.style.background).toBe('#44ff44');
            
            // Test medium health (yellow)
            uiManager.updateHUD({ health: 45, maxHealth: 100 });
            expect(mockHealthBarFill.style.background).toBe('#ffaa44');
            
            // Test low health (red)
            uiManager.updateHUD({ health: 20, maxHealth: 100 });
            expect(mockHealthBarFill.style.background).toBe('#ff4444');
        });
        
        test('should update weapon information', () => {
            const mockWeaponName = { textContent: '' };
            const mockAmmoCount = { textContent: '', style: { color: '' } };
            const mockReloadIndicator = { style: { display: '' } };
            
            mockDocument.getElementById
                .mockReturnValueOnce(mockWeaponName)
                .mockReturnValueOnce(mockAmmoCount)
                .mockReturnValueOnce(mockReloadIndicator);
            
            const weaponStats = {
                currentWeapon: { name: 'Assault Rifle', id: 1 },
                ammo: 25,
                maxAmmo: 30,
                isReloading: false
            };
            
            uiManager.updateHUD(null, weaponStats);
            
            expect(mockWeaponName.textContent).toBe('ASSAULT RIFLE');
            expect(mockAmmoCount.textContent).toBe('25 / 30');
            expect(mockReloadIndicator.style.display).toBe('none');
        });
        
        test('should show reload indicator when reloading', () => {
            const mockReloadIndicator = { style: { display: '' } };
            
            mockDocument.getElementById
                .mockReturnValueOnce(null) // weaponName
                .mockReturnValueOnce(null) // ammoCount
                .mockReturnValueOnce(mockReloadIndicator);
            
            const weaponStats = {
                isReloading: true
            };
            
            uiManager.updateHUD(null, weaponStats);
            
            expect(mockReloadIndicator.style.display).toBe('block');
        });
        
        test('should update score display', () => {
            const mockScoreValue = { textContent: '' };
            const mockKillsValue = { textContent: '' };
            const mockDeathsValue = { textContent: '' };
            
            mockDocument.getElementById
                .mockReturnValueOnce(null) // healthBarFill
                .mockReturnValueOnce(null) // healthText
                .mockReturnValueOnce(null) // weaponName
                .mockReturnValueOnce(null) // ammoCount
                .mockReturnValueOnce(null) // reloadIndicator
                .mockReturnValueOnce(mockScoreValue)
                .mockReturnValueOnce(mockKillsValue)
                .mockReturnValueOnce(mockDeathsValue);
            
            const playerStats = {
                score: 1500,
                kills: 10,
                deaths: 3
            };
            
            uiManager.updateHUD(playerStats);
            
            expect(mockScoreValue.textContent).toBe('1500');
            expect(mockKillsValue.textContent).toBe('10');
            expect(mockDeathsValue.textContent).toBe('3');
        });
        
        test('should highlight current weapon slot', () => {
            const mockSlot1 = { style: { borderColor: '', background: '', color: '' } };
            const mockSlot2 = { style: { borderColor: '', background: '', color: '' } };
            const mockSlot3 = { style: { borderColor: '', background: '', color: '' } };
            
            mockDocument.getElementById
                .mockReturnValueOnce(null) // healthBarFill
                .mockReturnValueOnce(null) // healthText
                .mockReturnValueOnce(null) // weaponName
                .mockReturnValueOnce(null) // ammoCount
                .mockReturnValueOnce(null) // reloadIndicator
                .mockReturnValueOnce(null) // scoreValue
                .mockReturnValueOnce(null) // killsValue
                .mockReturnValueOnce(null) // deathsValue
                .mockReturnValueOnce(mockSlot1)
                .mockReturnValueOnce(mockSlot2)
                .mockReturnValueOnce(mockSlot3);
            
            const weaponStats = {
                currentWeapon: { id: 2 }
            };
            
            uiManager.updateHUD(null, weaponStats);
            
            // Slot 1 should be inactive
            expect(mockSlot1.style.borderColor).toBe('#666');
            expect(mockSlot1.style.background).toBe('rgba(0,0,0,0.7)');
            expect(mockSlot1.style.color).toBe('#ccc');
            
            // Slot 2 should be active
            expect(mockSlot2.style.borderColor).toBe('#44ff44');
            expect(mockSlot2.style.background).toBe('rgba(68,255,68,0.3)');
            expect(mockSlot2.style.color).toBe('#44ff44');
            
            // Slot 3 should be inactive
            expect(mockSlot3.style.borderColor).toBe('#666');
            expect(mockSlot3.style.background).toBe('rgba(0,0,0,0.7)');
            expect(mockSlot3.style.color).toBe('#ccc');
        });
    });
    
    describe('Menu System', () => {
        test('should show menu when showMenu is called', () => {
            const mockMenuElement = { style: { display: '' } };
            uiManager.menuElement = mockMenuElement;
            
            uiManager.showMenu();
            
            expect(mockMenuElement.style.display).toBe('block');
            expect(uiManager.isMenuOpen).toBe(true);
        });
        
        test('should hide menu when hideMenu is called', () => {
            const mockMenuElement = { style: { display: '' } };
            uiManager.menuElement = mockMenuElement;
            uiManager.isMenuOpen = true;
            
            uiManager.hideMenu();
            
            expect(mockMenuElement.style.display).toBe('none');
            expect(uiManager.isMenuOpen).toBe(false);
        });
        
        test('should toggle menu state', () => {
            const mockMenuElement = { style: { display: '' } };
            uiManager.menuElement = mockMenuElement;
            
            // Initially closed
            expect(uiManager.isMenuOpen).toBe(false);
            
            // Toggle to open
            uiManager.toggleMenu();
            expect(uiManager.isMenuOpen).toBe(true);
            expect(mockMenuElement.style.display).toBe('block');
            
            // Toggle to close
            uiManager.toggleMenu();
            expect(uiManager.isMenuOpen).toBe(false);
            expect(mockMenuElement.style.display).toBe('none');
        });
        
        test('should not show menu when death screen is visible', () => {
            const mockMenuElement = { style: { display: '' } };
            uiManager.menuElement = mockMenuElement;
            uiManager.isDeathScreenVisible = true;
            
            uiManager.showMenu();
            
            expect(mockMenuElement.style.display).not.toBe('block');
            expect(uiManager.isMenuOpen).toBe(false);
        });
    });
    
    describe('Death Screen', () => {
        test('should show death screen with stats', () => {
            const mockDeathStats = { innerHTML: '' };
            const mockDeathScreenElement = { style: { display: '' } };
            
            mockDocument.getElementById.mockReturnValue(mockDeathStats);
            uiManager.deathScreenElement = mockDeathScreenElement;
            
            const stats = {
                score: 2000,
                kills: 15,
                deaths: 5
            };
            
            uiManager.showDeathScreen(stats);
            
            expect(mockDeathScreenElement.style.display).toBe('block');
            expect(uiManager.isDeathScreenVisible).toBe(true);
            expect(mockDeathStats.innerHTML).toContain('Final Score: 2000');
            expect(mockDeathStats.innerHTML).toContain('Kills: 15');
            expect(mockDeathStats.innerHTML).toContain('Deaths: 5');
        });
        
        test('should hide death screen and dispatch respawn event', () => {
            const mockDeathScreenElement = { style: { display: '' } };
            uiManager.deathScreenElement = mockDeathScreenElement;
            uiManager.isDeathScreenVisible = true;
            
            uiManager.hideDeathScreen();
            
            expect(mockDeathScreenElement.style.display).toBe('none');
            expect(uiManager.isDeathScreenVisible).toBe(false);
            expect(mockDocument.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'playerRespawn'
                })
            );
        });
    });
    
    describe('Crosshair Animation', () => {
        test('should animate crosshair when animateCrosshair is called', (done) => {
            const mockCrosshairElement = {
                style: {
                    transform: '',
                    opacity: ''
                }
            };
            uiManager.crosshairElement = mockCrosshairElement;
            
            uiManager.animateCrosshair();
            
            // Check initial animation state
            expect(mockCrosshairElement.style.transform).toBe('translate(-50%, -50%) scale(1.2)');
            expect(mockCrosshairElement.style.opacity).toBe('0.6');
            
            // Check reset state after timeout
            setTimeout(() => {
                expect(mockCrosshairElement.style.transform).toBe('translate(-50%, -50%) scale(1)');
                expect(mockCrosshairElement.style.opacity).toBe('1');
                done();
            }, 150);
        });
    });
    
    describe('Scoreboard', () => {
        test('should create and display scoreboard with player data', () => {
            const players = [
                { name: 'Player1', score: 2500, kills: 20, deaths: 5 },
                { name: 'Player2', score: 1800, kills: 15, deaths: 8 },
                { name: 'Player3', score: 1200, kills: 10, deaths: 12 }
            ];
            
            uiManager.showScoreboard(players);
            
            expect(mockDocument.createElement).toHaveBeenCalledWith('div');
            expect(mockDocument.body.appendChild).toHaveBeenCalled();
        });
    });
    
    describe('State Management', () => {
        test('should return current UI state', () => {
            uiManager.isMenuOpen = true;
            uiManager.isDeathScreenVisible = false;
            uiManager.playerStats.score = 1000;
            uiManager.weaponStats.ammo = 15;
            
            const state = uiManager.getState();
            
            expect(state).toEqual({
                isMenuOpen: true,
                isDeathScreenVisible: false,
                playerStats: expect.objectContaining({
                    score: 1000
                }),
                weaponStats: expect.objectContaining({
                    ammo: 15
                })
            });
        });
    });
    
    describe('Disposal', () => {
        test('should clean up all UI elements on dispose', () => {
            const mockHudElement = {};
            const mockCrosshairElement = {};
            const mockMenuElement = {};
            const mockDeathScreenElement = {};
            
            uiManager.hudElement = mockHudElement;
            uiManager.crosshairElement = mockCrosshairElement;
            uiManager.menuElement = mockMenuElement;
            uiManager.deathScreenElement = mockDeathScreenElement;
            
            uiManager.dispose();
            
            expect(mockDocument.body.removeChild).toHaveBeenCalledWith(mockHudElement);
            expect(mockDocument.body.removeChild).toHaveBeenCalledWith(mockCrosshairElement);
            expect(mockDocument.body.removeChild).toHaveBeenCalledWith(mockMenuElement);
            expect(mockDocument.body.removeChild).toHaveBeenCalledWith(mockDeathScreenElement);
        });
    });
});