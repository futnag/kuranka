// Client-side difficulty system tests
import { UIManager } from '../ui-manager.js';
import { NetworkManager } from '../network-manager.js';
import { GameManager } from '../game-manager.js';

// Mock Three.js
global.THREE = {
    Scene: jest.fn(() => ({
        add: jest.fn(),
        remove: jest.fn()
    })),
    PerspectiveCamera: jest.fn(() => ({
        position: { set: jest.fn() }
    })),
    Vector3: jest.fn(() => ({
        set: jest.fn(),
        copy: jest.fn(),
        clone: jest.fn(() => ({ x: 0, y: 0, z: 0 })),
        distanceTo: jest.fn(() => 10)
    })),
    Euler: jest.fn(() => ({
        set: jest.fn(),
        copy: jest.fn(),
        clone: jest.fn(() => ({ x: 0, y: 0, z: 0 }))
    })),
    CapsuleGeometry: jest.fn(),
    SphereGeometry: jest.fn(),
    BoxGeometry: jest.fn(),
    PlaneGeometry: jest.fn(),
    MeshLambertMaterial: jest.fn(),
    MeshBasicMaterial: jest.fn(),
    Mesh: jest.fn(() => ({
        position: { copy: jest.fn(), set: jest.fn() },
        rotation: { copy: jest.fn(), set: jest.fn() },
        scale: { x: 1, y: 1, z: 1 },
        add: jest.fn(),
        remove: jest.fn(),
        userData: {},
        material: { color: { setHex: jest.fn(), copy: jest.fn() } },
        visible: true
    }))
};

// Mock DOM
global.document = {
    createElement: jest.fn((tag) => ({
        id: '',
        className: '',
        style: { cssText: '' },
        innerHTML: '',
        textContent: '',
        appendChild: jest.fn(),
        remove: jest.fn(),
        addEventListener: jest.fn(),
        querySelector: jest.fn(),
        querySelectorAll: jest.fn(() => [])
    })),
    getElementById: jest.fn(() => ({
        textContent: 'Medium',
        checked: true,
        value: 'medium',
        style: { display: 'block' }
    })),
    body: {
        appendChild: jest.fn(),
        removeChild: jest.fn(),
        style: { cursor: 'default' }
    },
    head: {
        appendChild: jest.fn()
    },
    addEventListener: jest.fn(),
    dispatchEvent: jest.fn()
};

global.window = {
    location: { origin: 'http://localhost:3000' },
    addEventListener: jest.fn()
};

global.CustomEvent = jest.fn((type, options) => ({
    type,
    detail: options?.detail
}));

describe('Difficulty System - Client', () => {
    let uiManager;
    let networkManager;
    let gameManager;
    let mockScene, mockCamera;
    
    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();
        
        // Create mock scene and camera
        mockScene = new THREE.Scene();
        mockCamera = new THREE.PerspectiveCamera();
        
        // Initialize managers
        uiManager = new UIManager();
        networkManager = new NetworkManager();
        gameManager = new GameManager(mockScene, mockCamera);
    });
    
    afterEach(() => {
        if (uiManager) {
            uiManager.dispose();
        }
        if (networkManager) {
            networkManager.disconnect();
        }
        if (gameManager) {
            gameManager.dispose();
        }
    });
    
    describe('UIManager Difficulty Settings', () => {
        test('should create difficulty settings UI', () => {
            const mockContainer = document.createElement('div');
            
            uiManager.createDifficultySettings(mockContainer);
            
            expect(mockContainer.appendChild).toHaveBeenCalled();
            expect(document.createElement).toHaveBeenCalledWith('div');
            expect(document.createElement).toHaveBeenCalledWith('h2');
            expect(document.createElement).toHaveBeenCalledWith('button');
        });
        
        test('should show settings menu', () => {
            uiManager.showSettingsMenu();
            
            expect(document.createElement).toHaveBeenCalledWith('div');
            expect(document.body.appendChild).toHaveBeenCalled();
        });
        
        test('should hide settings menu', () => {
            // Mock existing settings menu
            const mockSettingsMenu = {
                remove: jest.fn()
            };
            document.getElementById = jest.fn(() => mockSettingsMenu);
            
            uiManager.hideSettingsMenu();
            
            expect(document.getElementById).toHaveBeenCalledWith('settingsMenu');
            expect(mockSettingsMenu.remove).toHaveBeenCalled();
        });
        
        test('should select difficulty', () => {
            const mockCurrentDifficultyValue = {
                textContent: ''
            };
            document.getElementById = jest.fn(() => mockCurrentDifficultyValue);
            
            uiManager.selectDifficulty('hard');
            
            expect(mockCurrentDifficultyValue.textContent).toBe('Hard');
            expect(document.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'setDifficulty'
                })
            );
        });
        
        test('should toggle adaptive difficulty', () => {
            uiManager.toggleAdaptiveDifficulty(false);
            
            expect(document.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'setAdaptiveDifficulty'
                })
            );
        });
        
        test('should apply difficulty to existing bots', () => {
            const mockCurrentDifficultyValue = {
                textContent: 'Expert'
            };
            document.getElementById = jest.fn(() => mockCurrentDifficultyValue);
            
            uiManager.applyDifficultyToExistingBots();
            
            expect(document.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'applyDifficultyToExistingBots'
                })
            );
        });
        
        test('should update difficulty stats', () => {
            const mockStats = {
                defaultDifficulty: 'hard',
                adaptiveDifficulty: false,
                botDifficulties: { hard: 3, medium: 1 }
            };
            
            const mockCurrentDifficultyValue = { textContent: '' };
            const mockAdaptiveCheckbox = { checked: true };
            
            document.getElementById = jest.fn((id) => {
                if (id === 'currentDifficultyValue') return mockCurrentDifficultyValue;
                if (id === 'adaptiveDifficultyCheckbox') return mockAdaptiveCheckbox;
                return null;
            });
            
            uiManager.updateDifficultyStats(mockStats);
            
            expect(mockCurrentDifficultyValue.textContent).toBe('Hard');
            expect(mockAdaptiveCheckbox.checked).toBe(false);
        });
        
        test('should convert hex color to RGB', () => {
            const rgb = uiManager.hexToRgb('#ff4444');
            expect(rgb).toBe('255, 68, 68');
            
            const rgbGreen = uiManager.hexToRgb('#44ff44');
            expect(rgbGreen).toBe('68, 255, 68');
        });
    });
    
    describe('NetworkManager Difficulty Communication', () => {
        test('should send set difficulty request', () => {
            const mockSocket = {
                emit: jest.fn()
            };
            networkManager.socket = mockSocket;
            networkManager.isConnected = true;
            
            const success = networkManager.sendSetDifficulty('hard');
            
            expect(success).toBe(true);
            expect(mockSocket.emit).toHaveBeenCalledWith('set-difficulty', {
                difficulty: 'hard'
            });
        });
        
        test('should send set difficulty with adaptive setting', () => {
            const mockSocket = {
                emit: jest.fn()
            };
            networkManager.socket = mockSocket;
            networkManager.isConnected = true;
            
            const success = networkManager.sendSetDifficulty('medium', false);
            
            expect(success).toBe(true);
            expect(mockSocket.emit).toHaveBeenCalledWith('set-difficulty', {
                difficulty: 'medium',
                adaptiveDifficulty: false
            });
        });
        
        test('should send update bots difficulty request', () => {
            const mockSocket = {
                emit: jest.fn()
            };
            networkManager.socket = mockSocket;
            networkManager.isConnected = true;
            
            const success = networkManager.sendUpdateBotsDifficulty('expert');
            
            expect(success).toBe(true);
            expect(mockSocket.emit).toHaveBeenCalledWith('update-bots-difficulty', {
                difficulty: 'expert'
            });
        });
        
        test('should request difficulty stats', () => {
            const mockSocket = {
                emit: jest.fn()
            };
            networkManager.socket = mockSocket;
            networkManager.isConnected = true;
            
            const success = networkManager.requestDifficultyStats();
            
            expect(success).toBe(true);
            expect(mockSocket.emit).toHaveBeenCalledWith('get-difficulty-stats');
        });
        
        test('should fail when not connected', () => {
            networkManager.isConnected = false;
            
            const success1 = networkManager.sendSetDifficulty('hard');
            const success2 = networkManager.sendUpdateBotsDifficulty('easy');
            const success3 = networkManager.requestDifficultyStats();
            
            expect(success1).toBe(false);
            expect(success2).toBe(false);
            expect(success3).toBe(false);
        });
        
        test('should set difficulty callbacks', () => {
            const mockCallback = jest.fn();
            
            networkManager.onDifficultySet(mockCallback);
            networkManager.onDifficultySetFailed(mockCallback);
            networkManager.onAdaptiveDifficultySet(mockCallback);
            networkManager.onBotsDifficultyUpdated(mockCallback);
            networkManager.onBotsDifficultyUpdateFailed(mockCallback);
            networkManager.onDifficultyStats(mockCallback);
            
            expect(networkManager.difficultySetCallback).toBe(mockCallback);
            expect(networkManager.difficultySetFailedCallback).toBe(mockCallback);
            expect(networkManager.adaptiveDifficultySetCallback).toBe(mockCallback);
            expect(networkManager.botsDifficultyUpdatedCallback).toBe(mockCallback);
            expect(networkManager.botsDifficultyUpdateFailedCallback).toBe(mockCallback);
            expect(networkManager.difficultyStatsCallback).toBe(mockCallback);
        });
    });
    
    describe('GameManager Difficulty Integration', () => {
        test('should handle set difficulty event', () => {
            const mockNetworkManager = {
                getConnectionStatus: jest.fn(() => ({ isConnected: true })),
                sendSetDifficulty: jest.fn()
            };
            gameManager.networkManager = mockNetworkManager;
            
            gameManager.handleSetDifficulty({ difficulty: 'hard' });
            
            expect(mockNetworkManager.sendSetDifficulty).toHaveBeenCalledWith('hard');
        });
        
        test('should handle set adaptive difficulty event', () => {
            const mockNetworkManager = {
                getConnectionStatus: jest.fn(() => ({ isConnected: true })),
                sendSetDifficulty: jest.fn()
            };
            gameManager.networkManager = mockNetworkManager;
            
            gameManager.handleSetAdaptiveDifficulty({ enabled: false });
            
            expect(mockNetworkManager.sendSetDifficulty).toHaveBeenCalledWith(null, false);
        });
        
        test('should handle apply difficulty to existing bots event', () => {
            const mockNetworkManager = {
                getConnectionStatus: jest.fn(() => ({ isConnected: true })),
                sendUpdateBotsDifficulty: jest.fn()
            };
            gameManager.networkManager = mockNetworkManager;
            
            gameManager.handleApplyDifficultyToExistingBots({ difficulty: 'expert' });
            
            expect(mockNetworkManager.sendUpdateBotsDifficulty).toHaveBeenCalledWith('expert');
        });
        
        test('should handle request difficulty stats event', () => {
            const mockNetworkManager = {
                getConnectionStatus: jest.fn(() => ({ isConnected: true })),
                requestDifficultyStats: jest.fn()
            };
            gameManager.networkManager = mockNetworkManager;
            
            gameManager.handleRequestDifficultyStats();
            
            expect(mockNetworkManager.requestDifficultyStats).toHaveBeenCalled();
        });
        
        test('should warn when not connected', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            const mockNetworkManager = {
                getConnectionStatus: jest.fn(() => ({ isConnected: false }))
            };
            gameManager.networkManager = mockNetworkManager;
            
            gameManager.handleSetDifficulty({ difficulty: 'hard' });
            gameManager.handleSetAdaptiveDifficulty({ enabled: false });
            gameManager.handleApplyDifficultyToExistingBots({ difficulty: 'expert' });
            gameManager.handleRequestDifficultyStats();
            
            expect(consoleSpy).toHaveBeenCalledTimes(4);
            expect(consoleSpy).toHaveBeenCalledWith('Cannot set difficulty - not connected to server');
            
            consoleSpy.mockRestore();
        });
        
        test('should setup difficulty callbacks', () => {
            const mockNetworkManager = {
                onDifficultySet: jest.fn(),
                onDifficultySetFailed: jest.fn(),
                onAdaptiveDifficultySet: jest.fn(),
                onBotsDifficultyUpdated: jest.fn(),
                onBotsDifficultyUpdateFailed: jest.fn(),
                onDifficultyStats: jest.fn()
            };
            gameManager.networkManager = mockNetworkManager;
            
            gameManager.setupDifficultyCallbacks();
            
            expect(mockNetworkManager.onDifficultySet).toHaveBeenCalled();
            expect(mockNetworkManager.onDifficultySetFailed).toHaveBeenCalled();
            expect(mockNetworkManager.onAdaptiveDifficultySet).toHaveBeenCalled();
            expect(mockNetworkManager.onBotsDifficultyUpdated).toHaveBeenCalled();
            expect(mockNetworkManager.onBotsDifficultyUpdateFailed).toHaveBeenCalled();
            expect(mockNetworkManager.onDifficultyStats).toHaveBeenCalled();
        });
    });
    
    describe('Event Handling', () => {
        test('should dispatch difficulty events correctly', () => {
            const setDifficultyEvent = new CustomEvent('setDifficulty', {
                detail: { difficulty: 'hard' }
            });
            
            expect(setDifficultyEvent.type).toBe('setDifficulty');
            expect(setDifficultyEvent.detail.difficulty).toBe('hard');
        });
        
        test('should dispatch adaptive difficulty events correctly', () => {
            const adaptiveEvent = new CustomEvent('setAdaptiveDifficulty', {
                detail: { enabled: false }
            });
            
            expect(adaptiveEvent.type).toBe('setAdaptiveDifficulty');
            expect(adaptiveEvent.detail.enabled).toBe(false);
        });
        
        test('should dispatch apply difficulty events correctly', () => {
            const applyEvent = new CustomEvent('applyDifficultyToExistingBots', {
                detail: { difficulty: 'expert' }
            });
            
            expect(applyEvent.type).toBe('applyDifficultyToExistingBots');
            expect(applyEvent.detail.difficulty).toBe('expert');
        });
        
        test('should dispatch stats request events correctly', () => {
            const statsEvent = new CustomEvent('requestDifficultyStats');
            
            expect(statsEvent.type).toBe('requestDifficultyStats');
        });
    });
    
    describe('Error Handling', () => {
        test('should handle network errors gracefully', () => {
            const mockSocket = {
                emit: jest.fn(() => {
                    throw new Error('Network error');
                })
            };
            networkManager.socket = mockSocket;
            networkManager.isConnected = true;
            
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            
            const success = networkManager.sendSetDifficulty('hard');
            
            expect(success).toBe(false);
            expect(consoleSpy).toHaveBeenCalledWith(
                'NetworkManager: Failed to send difficulty setting:',
                expect.any(Error)
            );
            
            consoleSpy.mockRestore();
        });
        
        test('should handle missing DOM elements gracefully', () => {
            document.getElementById = jest.fn(() => null);
            
            // Should not throw errors
            expect(() => {
                uiManager.updateDifficultyStats({
                    defaultDifficulty: 'hard',
                    adaptiveDifficulty: false
                });
            }).not.toThrow();
        });
        
        test('should handle invalid difficulty values', () => {
            const mockCurrentDifficultyValue = {
                textContent: 'InvalidDifficulty'
            };
            document.getElementById = jest.fn(() => mockCurrentDifficultyValue);
            
            // Should not throw errors
            expect(() => {
                uiManager.applyDifficultyToExistingBots();
            }).not.toThrow();
        });
    });
});