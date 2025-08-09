// Integration tests for difficulty system
import { GameManager } from '../game-manager.js';
import { UIManager } from '../ui-manager.js';
import { NetworkManager } from '../network-manager.js';

// Mock Three.js
global.THREE = {
    Scene: jest.fn(() => ({
        add: jest.fn(),
        remove: jest.fn(),
        background: null
    })),
    PerspectiveCamera: jest.fn(() => ({
        position: { set: jest.fn() },
        aspect: 1,
        updateProjectionMatrix: jest.fn()
    })),
    Color: jest.fn(),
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
        visible: true,
        geometry: { dispose: jest.fn() },
        dispose: jest.fn()
    }))
};

// Mock Socket.io
global.io = jest.fn(() => ({
    on: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn()
}));

// Mock DOM
const mockElement = {
    id: '',
    className: '',
    style: { cssText: '', display: 'block' },
    innerHTML: '',
    textContent: '',
    appendChild: jest.fn(),
    remove: jest.fn(),
    addEventListener: jest.fn(),
    querySelector: jest.fn(),
    querySelectorAll: jest.fn(() => []),
    checked: true,
    value: 'medium'
};

global.document = {
    createElement: jest.fn(() => ({ ...mockElement })),
    getElementById: jest.fn(() => ({ ...mockElement })),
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
    addEventListener: jest.fn(),
    innerWidth: 1920,
    innerHeight: 1080
};

global.CustomEvent = jest.fn((type, options) => ({
    type,
    detail: options?.detail
}));

describe('Difficulty System Integration', () => {
    let gameManager;
    let mockScene, mockCamera;
    let eventListeners;
    
    beforeEach(() => {
        jest.clearAllMocks();
        
        // Track event listeners
        eventListeners = {};
        document.addEventListener = jest.fn((event, handler) => {
            eventListeners[event] = handler;
        });
        
        // Create mock scene and camera
        mockScene = new THREE.Scene();
        mockCamera = new THREE.PerspectiveCamera();
        
        // Initialize game manager
        gameManager = new GameManager(mockScene, mockCamera);
    });
    
    afterEach(() => {
        if (gameManager) {
            gameManager.dispose();
        }
    });
    
    describe('End-to-End Difficulty Flow', () => {
        test('should handle complete difficulty change workflow', async () => {
            // Mock network connection
            gameManager.networkManager.isConnected = true;
            gameManager.networkManager.socket = {
                emit: jest.fn()
            };
            
            // Simulate user selecting difficulty in UI
            const difficultyEvent = {
                type: 'setDifficulty',
                detail: { difficulty: 'hard' }
            };
            
            // Trigger the event handler
            if (eventListeners['setDifficulty']) {
                eventListeners['setDifficulty'](difficultyEvent);
            }
            
            // Verify network request was sent
            expect(gameManager.networkManager.socket.emit).toHaveBeenCalledWith(
                'set-difficulty',
                { difficulty: 'hard' }
            );
        });
        
        test('should handle adaptive difficulty toggle workflow', () => {
            // Mock network connection
            gameManager.networkManager.isConnected = true;
            gameManager.networkManager.socket = {
                emit: jest.fn()
            };
            
            // Simulate user toggling adaptive difficulty
            const adaptiveEvent = {
                type: 'setAdaptiveDifficulty',
                detail: { enabled: false }
            };
            
            // Trigger the event handler
            if (eventListeners['setAdaptiveDifficulty']) {
                eventListeners['setAdaptiveDifficulty'](adaptiveEvent);
            }
            
            // Verify network request was sent
            expect(gameManager.networkManager.socket.emit).toHaveBeenCalledWith(
                'set-difficulty',
                { adaptiveDifficulty: false }
            );
        });
        
        test('should handle apply difficulty to existing bots workflow', () => {
            // Mock network connection
            gameManager.networkManager.isConnected = true;
            gameManager.networkManager.socket = {
                emit: jest.fn()
            };
            
            // Simulate user applying difficulty to existing bots
            const applyEvent = {
                type: 'applyDifficultyToExistingBots',
                detail: { difficulty: 'expert' }
            };
            
            // Trigger the event handler
            if (eventListeners['applyDifficultyToExistingBots']) {
                eventListeners['applyDifficultyToExistingBots'](applyEvent);
            }
            
            // Verify network request was sent
            expect(gameManager.networkManager.socket.emit).toHaveBeenCalledWith(
                'update-bots-difficulty',
                { difficulty: 'expert' }
            );
        });
        
        test('should handle difficulty stats request workflow', () => {
            // Mock network connection
            gameManager.networkManager.isConnected = true;
            gameManager.networkManager.socket = {
                emit: jest.fn()
            };
            
            // Simulate user requesting difficulty stats
            const statsEvent = {
                type: 'requestDifficultyStats'
            };
            
            // Trigger the event handler
            if (eventListeners['requestDifficultyStats']) {
                eventListeners['requestDifficultyStats'](statsEvent);
            }
            
            // Verify network request was sent
            expect(gameManager.networkManager.socket.emit).toHaveBeenCalledWith(
                'get-difficulty-stats'
            );
        });
    });
    
    describe('Network Response Handling', () => {
        test('should handle successful difficulty set response', () => {
            const mockUIManager = {
                showConnectionStatus: jest.fn()
            };
            gameManager.uiManager = mockUIManager;
            
            // Simulate server response
            const responseData = {
                difficulty: 'hard',
                adaptiveDifficulty: true
            };
            
            // Trigger the callback
            if (gameManager.networkManager.difficultySetCallback) {
                gameManager.networkManager.difficultySetCallback(responseData);
            }
            
            expect(mockUIManager.showConnectionStatus).toHaveBeenCalledWith(
                'Difficulty set to hard',
                'success'
            );
        });
        
        test('should handle difficulty set failure response', () => {
            const mockUIManager = {
                showConnectionStatus: jest.fn()
            };
            gameManager.uiManager = mockUIManager;
            
            // Simulate server error response
            const errorData = {
                reason: 'Invalid difficulty level'
            };
            
            // Trigger the callback
            if (gameManager.networkManager.difficultySetFailedCallback) {
                gameManager.networkManager.difficultySetFailedCallback(errorData);
            }
            
            expect(mockUIManager.showConnectionStatus).toHaveBeenCalledWith(
                'Failed to set difficulty: Invalid difficulty level',
                'error'
            );
        });
        
        test('should handle bots difficulty updated response', () => {
            const mockUIManager = {
                showConnectionStatus: jest.fn()
            };
            gameManager.uiManager = mockUIManager;
            
            // Simulate server response
            const responseData = {
                difficulty: 'expert',
                botCount: 5
            };
            
            // Trigger the callback
            if (gameManager.networkManager.botsDifficultyUpdatedCallback) {
                gameManager.networkManager.botsDifficultyUpdatedCallback(responseData);
            }
            
            expect(mockUIManager.showConnectionStatus).toHaveBeenCalledWith(
                'Updated 5 bots to expert difficulty',
                'success'
            );
        });
        
        test('should handle difficulty stats response', () => {
            const mockUIManager = {
                updateDifficultyStats: jest.fn()
            };
            gameManager.uiManager = mockUIManager;
            
            // Simulate server response
            const statsData = {
                defaultDifficulty: 'hard',
                adaptiveDifficulty: false,
                botDifficulties: { hard: 3, medium: 2 },
                totalBots: 5
            };
            
            // Trigger the callback
            if (gameManager.networkManager.difficultyStatsCallback) {
                gameManager.networkManager.difficultyStatsCallback(statsData);
            }
            
            expect(mockUIManager.updateDifficultyStats).toHaveBeenCalledWith(statsData);
        });
    });
    
    describe('Error Scenarios', () => {
        test('should handle network disconnection gracefully', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            // Simulate disconnected state
            gameManager.networkManager.isConnected = false;
            
            // Try to set difficulty
            const difficultyEvent = {
                type: 'setDifficulty',
                detail: { difficulty: 'hard' }
            };
            
            if (eventListeners['setDifficulty']) {
                eventListeners['setDifficulty'](difficultyEvent);
            }
            
            expect(consoleSpy).toHaveBeenCalledWith(
                'Cannot set difficulty - not connected to server'
            );
            
            consoleSpy.mockRestore();
        });
        
        test('should handle UI manager not available', () => {
            // Remove UI manager
            gameManager.uiManager = null;
            
            // Should not throw error when trying to show status
            expect(() => {
                if (gameManager.networkManager.difficultySetCallback) {
                    gameManager.networkManager.difficultySetCallback({
                        difficulty: 'hard'
                    });
                }
            }).not.toThrow();
        });
        
        test('should handle invalid event data', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            // Mock network connection
            gameManager.networkManager.isConnected = true;
            gameManager.networkManager.socket = {
                emit: jest.fn()
            };
            
            // Simulate invalid event data
            const invalidEvent = {
                type: 'setDifficulty',
                detail: {} // Missing difficulty
            };
            
            if (eventListeners['setDifficulty']) {
                eventListeners['setDifficulty'](invalidEvent);
            }
            
            // Should still attempt to send (server will validate)
            expect(gameManager.networkManager.socket.emit).toHaveBeenCalledWith(
                'set-difficulty',
                { difficulty: undefined }
            );
            
            consoleSpy.mockRestore();
        });
    });
    
    describe('UI Integration', () => {
        test('should integrate with settings menu', () => {
            const uiManager = new UIManager();
            
            // Mock DOM elements for settings menu
            const mockContainer = document.createElement('div');
            
            // Should create difficulty settings without errors
            expect(() => {
                uiManager.createDifficultySettings(mockContainer);
            }).not.toThrow();
            
            expect(mockContainer.appendChild).toHaveBeenCalled();
            
            uiManager.dispose();
        });
        
        test('should handle difficulty selection in UI', () => {
            const uiManager = new UIManager();
            
            // Mock current difficulty display
            const mockCurrentDifficultyValue = {
                textContent: ''
            };
            document.getElementById = jest.fn(() => mockCurrentDifficultyValue);
            
            // Select difficulty
            uiManager.selectDifficulty('expert');
            
            expect(mockCurrentDifficultyValue.textContent).toBe('Expert');
            expect(document.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'setDifficulty'
                })
            );
            
            uiManager.dispose();
        });
        
        test('should handle color conversion for difficulty UI', () => {
            const uiManager = new UIManager();
            
            const redRgb = uiManager.hexToRgb('#ff0000');
            const greenRgb = uiManager.hexToRgb('#00ff00');
            const blueRgb = uiManager.hexToRgb('#0000ff');
            
            expect(redRgb).toBe('255, 0, 0');
            expect(greenRgb).toBe('0, 255, 0');
            expect(blueRgb).toBe('0, 0, 255');
            
            uiManager.dispose();
        });
    });
    
    describe('Performance Integration', () => {
        test('should handle multiple rapid difficulty changes', () => {
            // Mock network connection
            gameManager.networkManager.isConnected = true;
            gameManager.networkManager.socket = {
                emit: jest.fn()
            };
            
            const difficulties = ['easy', 'medium', 'hard', 'expert'];
            
            // Rapidly change difficulties
            difficulties.forEach(difficulty => {
                const event = {
                    type: 'setDifficulty',
                    detail: { difficulty }
                };
                
                if (eventListeners['setDifficulty']) {
                    eventListeners['setDifficulty'](event);
                }
            });
            
            // Should handle all requests
            expect(gameManager.networkManager.socket.emit).toHaveBeenCalledTimes(4);
        });
        
        test('should handle concurrent difficulty operations', () => {
            // Mock network connection
            gameManager.networkManager.isConnected = true;
            gameManager.networkManager.socket = {
                emit: jest.fn()
            };
            
            // Simulate concurrent operations
            const operations = [
                { type: 'setDifficulty', detail: { difficulty: 'hard' } },
                { type: 'setAdaptiveDifficulty', detail: { enabled: false } },
                { type: 'applyDifficultyToExistingBots', detail: { difficulty: 'expert' } },
                { type: 'requestDifficultyStats' }
            ];
            
            operations.forEach(operation => {
                if (eventListeners[operation.type]) {
                    eventListeners[operation.type](operation);
                }
            });
            
            // Should handle all operations
            expect(gameManager.networkManager.socket.emit).toHaveBeenCalledTimes(4);
        });
    });
    
    describe('State Consistency', () => {
        test('should maintain consistent state across components', () => {
            const mockUIManager = {
                updateDifficultyStats: jest.fn(),
                showConnectionStatus: jest.fn()
            };
            gameManager.uiManager = mockUIManager;
            
            // Simulate difficulty change
            const difficultyData = {
                difficulty: 'hard',
                adaptiveDifficulty: true
            };
            
            if (gameManager.networkManager.difficultySetCallback) {
                gameManager.networkManager.difficultySetCallback(difficultyData);
            }
            
            // Simulate stats update
            const statsData = {
                defaultDifficulty: 'hard',
                adaptiveDifficulty: true,
                botDifficulties: { hard: 2 },
                totalBots: 2
            };
            
            if (gameManager.networkManager.difficultyStatsCallback) {
                gameManager.networkManager.difficultyStatsCallback(statsData);
            }
            
            // Both UI updates should have been called
            expect(mockUIManager.showConnectionStatus).toHaveBeenCalled();
            expect(mockUIManager.updateDifficultyStats).toHaveBeenCalledWith(statsData);
        });
    });
});