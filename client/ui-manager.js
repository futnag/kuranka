// UI Manager for FPS Game
export class UIManager {
    constructor() {
        // Player stats
        this.playerStats = {
            health: 100,
            maxHealth: 100,
            score: 0,
            kills: 0,
            deaths: 0
        };
        
        // Weapon stats
        this.weaponStats = {
            currentWeapon: null,
            ammo: 0,
            maxAmmo: 0,
            isReloading: false
        };
        
        // UI elements
        this.hudElement = null;
        this.crosshairElement = null;
        this.menuElement = null;
        this.deathScreenElement = null;
        
        // Menu state
        this.isMenuOpen = false;
        this.isDeathScreenVisible = false;
        this.isScoreboardVisible = false;
        
        // Leaderboard data
        this.currentLeaderboard = [];
        
        this.initializeUI();
        this.setupEventHandlers();
    }
    
    initializeUI() {
        this.createHUD();
        this.createCrosshair();
        this.createMenuSystem();
        this.createDeathScreen();
        
        
    }
    
    // Update performance statistics display
    updatePerformanceStats(stats) {
        // Create performance stats element if it doesn't exist
        if (!this.performanceStatsElement) {
            this.createPerformanceStatsDisplay();
        }
        
        // Update FPS display
        const fpsElement = this.performanceStatsElement.querySelector('.fps-display');
        if (fpsElement) {
            fpsElement.textContent = `FPS: ${Math.round(stats.averageFPS)}`;
            
            // Color code based on performance
            if (stats.averageFPS >= 50) {
                fpsElement.style.color = '#00ff00'; // Green
            } else if (stats.averageFPS >= 30) {
                fpsElement.style.color = '#ffff00'; // Yellow
            } else {
                fpsElement.style.color = '#ff0000'; // Red
            }
        }
        
        // Update frame time
        const frameTimeElement = this.performanceStatsElement.querySelector('.frame-time-display');
        if (frameTimeElement) {
            frameTimeElement.textContent = `Frame: ${stats.frameTime.toFixed(1)}ms`;
        }
        
        // Update memory usage if available
        if (stats.memoryUsage > 0) {
            const memoryElement = this.performanceStatsElement.querySelector('.memory-display');
            if (memoryElement) {
                memoryElement.textContent = `Memory: ${stats.memoryUsage.toFixed(1)}MB`;
            }
        }
    }
    
    // Create performance stats display
    createPerformanceStatsDisplay() {
        this.performanceStatsElement = document.createElement('div');
        this.performanceStatsElement.id = 'performance-stats';
        this.performanceStatsElement.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 10px;
            border-radius: 5px;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            z-index: 1000;
            display: none;
        `;
        
        this.performanceStatsElement.innerHTML = `
            <div class="fps-display">FPS: --</div>
            <div class="frame-time-display">Frame: --ms</div>
            <div class="memory-display">Memory: --MB</div>
        `;
        
        document.body.appendChild(this.performanceStatsElement);
        
        // Add toggle button to HUD
        this.addPerformanceToggleButton();
    }
    
    // Add performance stats toggle button
    addPerformanceToggleButton() {
        const toggleButton = document.createElement('button');
        toggleButton.textContent = 'Performance';
        toggleButton.style.cssText = `
            position: fixed;
            top: 10px;
            right: 150px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            border: 1px solid #666;
            padding: 5px 10px;
            border-radius: 3px;
            font-size: 11px;
            cursor: pointer;
            z-index: 1001;
        `;
        
        toggleButton.addEventListener('click', () => {
            this.togglePerformanceStats();
        });
        
        document.body.appendChild(toggleButton);
    }
    
    // Toggle performance stats visibility
    togglePerformanceStats() {
        if (this.performanceStatsElement) {
            const isVisible = this.performanceStatsElement.style.display !== 'none';
            this.performanceStatsElement.style.display = isVisible ? 'none' : 'block';
        }
    }
    
    createHUD() {
        // Create main HUD container
        this.hudElement = document.createElement('div');
        this.hudElement.id = 'gameHUD';
        this.hudElement.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 1000;
            font-family: 'Courier New', monospace;
            color: white;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
        `;
        
        // Health bar container
        const healthContainer = document.createElement('div');
        healthContainer.style.cssText = `
            position: absolute;
            bottom: 50px;
            left: 20px;
            background: rgba(0,0,0,0.7);
            padding: 10px;
            border-radius: 5px;
            border: 2px solid #333;
        `;
        
        // Health label
        const healthLabel = document.createElement('div');
        healthLabel.textContent = 'HEALTH';
        healthLabel.style.cssText = `
            font-size: 12px;
            margin-bottom: 5px;
            color: #ccc;
        `;
        
        // Health bar background
        const healthBarBg = document.createElement('div');
        healthBarBg.style.cssText = `
            width: 200px;
            height: 20px;
            background: #333;
            border: 1px solid #666;
            border-radius: 3px;
            overflow: hidden;
        `;
        
        // Health bar fill
        const healthBarFill = document.createElement('div');
        healthBarFill.id = 'healthBarFill';
        healthBarFill.style.cssText = `
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, #ff4444 0%, #ffaa44 50%, #44ff44 100%);
            transition: width 0.3s ease;
        `;
        
        // Health text
        const healthText = document.createElement('div');
        healthText.id = 'healthText';
        healthText.textContent = '100 / 100';
        healthText.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-size: 12px;
            font-weight: bold;
            color: white;
            text-shadow: 1px 1px 2px rgba(0,0,0,1);
        `;
        
        healthBarBg.appendChild(healthBarFill);
        healthBarBg.appendChild(healthText);
        healthContainer.appendChild(healthLabel);
        healthContainer.appendChild(healthBarBg);
        
        // Ammo container
        const ammoContainer = document.createElement('div');
        ammoContainer.style.cssText = `
            position: absolute;
            bottom: 50px;
            right: 20px;
            background: rgba(0,0,0,0.7);
            padding: 15px;
            border-radius: 5px;
            border: 2px solid #333;
            text-align: center;
        `;
        
        // Current weapon name
        const weaponName = document.createElement('div');
        weaponName.id = 'weaponName';
        weaponName.textContent = 'ASSAULT RIFLE';
        weaponName.style.cssText = `
            font-size: 14px;
            margin-bottom: 5px;
            color: #ffaa44;
            font-weight: bold;
        `;
        
        // Ammo count
        const ammoCount = document.createElement('div');
        ammoCount.id = 'ammoCount';
        ammoCount.textContent = '30 / 30';
        ammoCount.style.cssText = `
            font-size: 24px;
            font-weight: bold;
            color: white;
        `;
        
        // Reload indicator
        const reloadIndicator = document.createElement('div');
        reloadIndicator.id = 'reloadIndicator';
        reloadIndicator.textContent = 'RELOADING...';
        reloadIndicator.style.cssText = `
            font-size: 12px;
            color: #ff4444;
            margin-top: 5px;
            display: none;
        `;
        
        ammoContainer.appendChild(weaponName);
        ammoContainer.appendChild(ammoCount);
        ammoContainer.appendChild(reloadIndicator);
        
        // Score container
        const scoreContainer = document.createElement('div');
        scoreContainer.style.cssText = `
            position: absolute;
            top: 20px;
            right: 20px;
            background: rgba(0,0,0,0.7);
            padding: 15px;
            border-radius: 5px;
            border: 2px solid #333;
            text-align: right;
        `;
        
        // Score display
        const scoreDisplay = document.createElement('div');
        scoreDisplay.id = 'scoreDisplay';
        scoreDisplay.innerHTML = `
            <div style="font-size: 18px; color: #44ff44; font-weight: bold;">SCORE: <span id="scoreValue">0</span></div>
            <div style="font-size: 14px; color: #ccc; margin-top: 5px;">
                KILLS: <span id="killsValue" style="color: #ffaa44;">0</span> | 
                DEATHS: <span id="deathsValue" style="color: #ff4444;">0</span>
            </div>
        `;
        
        scoreContainer.appendChild(scoreDisplay);
        
        // Weapon switch indicators
        const weaponSwitchContainer = document.createElement('div');
        weaponSwitchContainer.style.cssText = `
            position: absolute;
            bottom: 120px;
            right: 20px;
            display: flex;
            gap: 10px;
        `;
        
        // Create weapon slots
        for (let i = 1; i <= 3; i++) {
            const weaponSlot = document.createElement('div');
            weaponSlot.id = `weaponSlot${i}`;
            weaponSlot.style.cssText = `
                width: 40px;
                height: 40px;
                background: rgba(0,0,0,0.7);
                border: 2px solid #666;
                border-radius: 5px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 16px;
                font-weight: bold;
                color: #ccc;
                transition: all 0.2s ease;
            `;
            weaponSlot.textContent = i.toString();
            weaponSwitchContainer.appendChild(weaponSlot);
        }
        
        // Single player mode indicator
        const singlePlayerIndicator = document.createElement('div');
        singlePlayerIndicator.id = 'singlePlayerIndicator';
        singlePlayerIndicator.style.cssText = `
            position: absolute;
            top: 20px;
            left: 20px;
            background: rgba(0,0,0,0.7);
            padding: 10px 15px;
            border-radius: 5px;
            border: 2px solid #44ff44;
            color: #44ff44;
            font-size: 14px;
            font-weight: bold;
            display: none;
        `;
        singlePlayerIndicator.innerHTML = `
            <div>SINGLE PLAYER MODE</div>
            <div id="botCountDisplay" style="font-size: 12px; color: #ccc; margin-top: 2px;">Bots: 0</div>
        `;
        
        // Add all containers to HUD
        this.hudElement.appendChild(healthContainer);
        this.hudElement.appendChild(ammoContainer);
        this.hudElement.appendChild(scoreContainer);
        this.hudElement.appendChild(weaponSwitchContainer);
        this.hudElement.appendChild(singlePlayerIndicator);
        
        // Add HUD to document
        document.body.appendChild(this.hudElement);
    }
    
    createCrosshair() {
        // Remove existing crosshair if it exists
        const existingCrosshair = document.getElementById('crosshair');
        if (existingCrosshair) {
            existingCrosshair.remove();
        }
        
        // Create improved crosshair
        this.crosshairElement = document.createElement('div');
        this.crosshairElement.id = 'crosshair';
        this.crosshairElement.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 30px;
            height: 30px;
            z-index: 1001;
            pointer-events: none;
        `;
        
        // Crosshair lines
        const horizontalLine = document.createElement('div');
        horizontalLine.style.cssText = `
            position: absolute;
            top: 50%;
            left: 20%;
            right: 20%;
            height: 2px;
            background: rgba(255,255,255,0.8);
            transform: translateY(-50%);
            box-shadow: 0 0 4px rgba(0,0,0,0.8);
        `;
        
        const verticalLine = document.createElement('div');
        verticalLine.style.cssText = `
            position: absolute;
            left: 50%;
            top: 20%;
            bottom: 20%;
            width: 2px;
            background: rgba(255,255,255,0.8);
            transform: translateX(-50%);
            box-shadow: 0 0 4px rgba(0,0,0,0.8);
        `;
        
        // Center dot
        const centerDot = document.createElement('div');
        centerDot.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            width: 4px;
            height: 4px;
            background: rgba(255,255,255,0.9);
            border-radius: 50%;
            transform: translate(-50%, -50%);
            box-shadow: 0 0 4px rgba(0,0,0,0.8);
        `;
        
        this.crosshairElement.appendChild(horizontalLine);
        this.crosshairElement.appendChild(verticalLine);
        this.crosshairElement.appendChild(centerDot);
        
        document.body.appendChild(this.crosshairElement);
    }
    
    createMenuSystem() {
        // Create menu overlay
        this.menuElement = document.createElement('div');
        this.menuElement.id = 'gameMenu';
        this.menuElement.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            z-index: 2000;
            display: none;
            font-family: 'Courier New', monospace;
            color: white;
        `;
        
        // Menu container
        const menuContainer = document.createElement('div');
        menuContainer.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(20,20,20,0.95);
            padding: 40px;
            border-radius: 10px;
            border: 2px solid #666;
            text-align: center;
            min-width: 300px;
        `;
        
        // Menu title
        const menuTitle = document.createElement('h1');
        menuTitle.textContent = 'GAME MENU';
        menuTitle.style.cssText = `
            margin: 0 0 30px 0;
            font-size: 28px;
            color: #ffaa44;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
        `;
        
        // Menu buttons
        const buttonStyle = `
            display: block;
            width: 100%;
            padding: 15px;
            margin: 10px 0;
            background: rgba(0,0,0,0.7);
            border: 2px solid #666;
            border-radius: 5px;
            color: white;
            font-size: 16px;
            font-family: 'Courier New', monospace;
            cursor: pointer;
            transition: all 0.2s ease;
            pointer-events: auto;
        `;
        
        const resumeButton = document.createElement('button');
        resumeButton.textContent = 'RESUME GAME';
        resumeButton.style.cssText = buttonStyle;
        resumeButton.addEventListener('click', () => this.hideMenu());
        resumeButton.addEventListener('mouseenter', (e) => {
            e.target.style.background = 'rgba(68,255,68,0.3)';
            e.target.style.borderColor = '#44ff44';
        });
        resumeButton.addEventListener('mouseleave', (e) => {
            e.target.style.background = 'rgba(0,0,0,0.7)';
            e.target.style.borderColor = '#666';
        });
        
        const settingsButton = document.createElement('button');
        settingsButton.textContent = 'SETTINGS';
        settingsButton.style.cssText = buttonStyle;
        settingsButton.addEventListener('click', () => this.showSettingsMenu());
        settingsButton.addEventListener('mouseenter', (e) => {
            e.target.style.background = 'rgba(255,170,68,0.3)';
            e.target.style.borderColor = '#ffaa44';
        });
        settingsButton.addEventListener('mouseleave', (e) => {
            e.target.style.background = 'rgba(0,0,0,0.7)';
            e.target.style.borderColor = '#666';
        });
        
        const quitButton = document.createElement('button');
        quitButton.textContent = 'QUIT GAME';
        quitButton.style.cssText = buttonStyle;
        quitButton.addEventListener('mouseenter', (e) => {
            e.target.style.background = 'rgba(255,68,68,0.3)';
            e.target.style.borderColor = '#ff4444';
        });
        quitButton.addEventListener('mouseleave', (e) => {
            e.target.style.background = 'rgba(0,0,0,0.7)';
            e.target.style.borderColor = '#666';
        });
        
        // Controls info
        const controlsInfo = document.createElement('div');
        controlsInfo.style.cssText = `
            margin-top: 30px;
            font-size: 12px;
            color: #ccc;
            text-align: left;
        `;
        controlsInfo.innerHTML = `
            <div style="margin-bottom: 10px; color: #ffaa44; font-weight: bold;">CONTROLS:</div>
            <div>WASD - Move</div>
            <div>Mouse - Look around</div>
            <div>Left Click - Shoot</div>
            <div>1,2,3 - Switch weapons</div>
            <div>R - Reload</div>
            <div>Shift - Run/Dash</div>
            <div>Space - Jump</div>
            <div>ESC - Menu</div>
        `;
        
        menuContainer.appendChild(menuTitle);
        menuContainer.appendChild(resumeButton);
        menuContainer.appendChild(settingsButton);
        menuContainer.appendChild(quitButton);
        menuContainer.appendChild(controlsInfo);
        
        this.menuElement.appendChild(menuContainer);
        document.body.appendChild(this.menuElement);
    }
    
    createDeathScreen() {
        // Create death screen overlay
        this.deathScreenElement = document.createElement('div');
        this.deathScreenElement.id = 'deathScreen';
        this.deathScreenElement.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255,0,0,0.3);
            z-index: 1500;
            display: none;
            font-family: 'Courier New', monospace;
            color: white;
        `;
        
        // Death message container
        const deathContainer = document.createElement('div');
        deathContainer.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            background: rgba(0,0,0,0.8);
            padding: 40px;
            border-radius: 10px;
            border: 3px solid #ff4444;
        `;
        
        // Death title
        const deathTitle = document.createElement('h1');
        deathTitle.textContent = 'YOU DIED';
        deathTitle.style.cssText = `
            margin: 0 0 20px 0;
            font-size: 48px;
            color: #ff4444;
            text-shadow: 3px 3px 6px rgba(0,0,0,0.8);
            animation: pulse 2s infinite;
        `;
        
        // Death stats
        const deathStats = document.createElement('div');
        deathStats.id = 'deathStats';
        deathStats.style.cssText = `
            margin: 20px 0;
            font-size: 16px;
            color: #ccc;
        `;
        
        // Respawn button
        const respawnButton = document.createElement('button');
        respawnButton.textContent = 'RESPAWN';
        respawnButton.style.cssText = `
            padding: 15px 30px;
            margin-top: 20px;
            background: rgba(68,255,68,0.7);
            border: 2px solid #44ff44;
            border-radius: 5px;
            color: white;
            font-size: 18px;
            font-family: 'Courier New', monospace;
            cursor: pointer;
            transition: all 0.2s ease;
            pointer-events: auto;
        `;
        respawnButton.addEventListener('click', () => this.hideDeathScreen());
        respawnButton.addEventListener('mouseenter', (e) => {
            e.target.style.background = 'rgba(68,255,68,1)';
            e.target.style.transform = 'scale(1.05)';
        });
        respawnButton.addEventListener('mouseleave', (e) => {
            e.target.style.background = 'rgba(68,255,68,0.7)';
            e.target.style.transform = 'scale(1)';
        });
        
        deathContainer.appendChild(deathTitle);
        deathContainer.appendChild(deathStats);
        deathContainer.appendChild(respawnButton);
        
        this.deathScreenElement.appendChild(deathContainer);
        document.body.appendChild(this.deathScreenElement);
        
        // Add animations
        const style = document.createElement('style');
        style.textContent = `
            @keyframes pulse {
                0% { opacity: 1; }
                50% { opacity: 0.5; }
                100% { opacity: 1; }
            }
            
            @keyframes slideInRight {
                0% { transform: translateX(100%); opacity: 0; }
                100% { transform: translateX(0); opacity: 1; }
            }
            
            @keyframes fadeOut {
                0% { opacity: 1; }
                100% { opacity: 0; }
            }
            
            @keyframes assistPop {
                0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0; }
                20% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
                100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
            }
            
            @keyframes scorePop {
                0% { transform: translate(-50%, -50%) scale(0.3); opacity: 0; }
                15% { transform: translate(-50%, -50%) scale(1.3); opacity: 1; }
                30% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    setupEventHandlers() {
        // ESC key for menu toggle
        document.addEventListener('keydown', (event) => {
            if (event.code === 'Escape') {
                if (this.isDeathScreenVisible) {
                    return; // Don't allow menu when death screen is visible
                }
                this.toggleMenu();
            }
            
            // TAB key for scoreboard toggle
            if (event.code === 'Tab') {
                event.preventDefault(); // Prevent default tab behavior
                if (!this.isDeathScreenVisible && !this.isMenuOpen) {
                    this.toggleScoreboard();
                }
            }
        });
        
        // Weapon fired event for crosshair animation
        document.addEventListener('weaponFired', () => {
            this.animateCrosshair();
        });
        
        // Player damage event
        document.addEventListener('playerDamaged', (event) => {
            this.handlePlayerDamaged(event.detail);
        });
        
        // Player death event
        document.addEventListener('playerDied', (event) => {
            this.handlePlayerDied(event.detail);
        });
        
        // Player respawn event
        document.addEventListener('playerRespawned', (event) => {
            this.handlePlayerRespawned(event.detail);
        });
    }
    
    // Update HUD with current player stats
    updateHUD(playerStats, weaponStats) {
        if (playerStats) {
            this.playerStats = { ...this.playerStats, ...playerStats };
        }
        if (weaponStats) {
            this.weaponStats = { ...this.weaponStats, ...weaponStats };
        }
        
        // Update health bar
        const healthBarFill = document.getElementById('healthBarFill');
        const healthText = document.getElementById('healthText');
        if (healthBarFill && healthText) {
            const healthPercent = (this.playerStats.health / this.playerStats.maxHealth) * 100;
            healthBarFill.style.width = `${healthPercent}%`;
            healthText.textContent = `${this.playerStats.health} / ${this.playerStats.maxHealth}`;
            
            // Change color based on health
            if (healthPercent > 60) {
                healthBarFill.style.background = '#44ff44';
            } else if (healthPercent > 30) {
                healthBarFill.style.background = '#ffaa44';
            } else {
                healthBarFill.style.background = '#ff4444';
            }
        }
        
        // Update weapon info
        const weaponName = document.getElementById('weaponName');
        const ammoCount = document.getElementById('ammoCount');
        const reloadIndicator = document.getElementById('reloadIndicator');
        
        if (weaponName && this.weaponStats.currentWeapon) {
            weaponName.textContent = this.weaponStats.currentWeapon.name.toUpperCase();
        }
        
        if (ammoCount) {
            ammoCount.textContent = `${this.weaponStats.ammo} / ${this.weaponStats.maxAmmo}`;
            
            // Change color based on ammo
            if (this.weaponStats.ammo === 0) {
                ammoCount.style.color = '#ff4444';
            } else if (this.weaponStats.ammo < this.weaponStats.maxAmmo * 0.3) {
                ammoCount.style.color = '#ffaa44';
            } else {
                ammoCount.style.color = 'white';
            }
        }
        
        if (reloadIndicator) {
            reloadIndicator.style.display = this.weaponStats.isReloading ? 'block' : 'none';
        }
        
        // Update score
        const scoreValue = document.getElementById('scoreValue');
        const killsValue = document.getElementById('killsValue');
        const deathsValue = document.getElementById('deathsValue');
        
        if (scoreValue) scoreValue.textContent = this.playerStats.score.toString();
        if (killsValue) killsValue.textContent = this.playerStats.kills.toString();
        if (deathsValue) deathsValue.textContent = this.playerStats.deaths.toString();
        
        // Update weapon slots
        if (this.weaponStats.currentWeapon) {
            for (let i = 1; i <= 3; i++) {
                const slot = document.getElementById(`weaponSlot${i}`);
                if (slot) {
                    if (this.weaponStats.currentWeapon.id === i) {
                        slot.style.borderColor = '#44ff44';
                        slot.style.background = 'rgba(68,255,68,0.3)';
                        slot.style.color = '#44ff44';
                    } else {
                        slot.style.borderColor = '#666';
                        slot.style.background = 'rgba(0,0,0,0.7)';
                        slot.style.color = '#ccc';
                    }
                }
            }
        }
    }
    
    // Show/hide menu
    showMenu() {
        if (!this.isDeathScreenVisible) {
            this.menuElement.style.display = 'block';
            this.isMenuOpen = true;
            document.body.style.cursor = 'default';
        }
    }
    
    hideMenu() {
        this.menuElement.style.display = 'none';
        this.isMenuOpen = false;
        document.body.style.cursor = 'none';
    }
    
    toggleMenu() {
        if (this.isMenuOpen) {
            this.hideMenu();
        } else {
            this.showMenu();
        }
    }
    
    // Toggle scoreboard visibility
    toggleScoreboard() {
        if (this.isScoreboardVisible) {
            this.hideLiveScoreboard();
            this.isScoreboardVisible = false;
        } else {
            // Request current leaderboard from game manager
            const leaderboardEvent = new CustomEvent('requestLeaderboard');
            document.dispatchEvent(leaderboardEvent);
            
            this.showLiveScoreboard(this.currentLeaderboard, false);
            this.isScoreboardVisible = true;
        }
    }
    
    // Update leaderboard data
    updateLeaderboard(leaderboard) {
        this.currentLeaderboard = leaderboard;
        
        // If scoreboard is currently visible, update it
        if (this.isScoreboardVisible) {
            this.showLiveScoreboard(leaderboard, false);
        }
    }
    
    // Show death screen
    showDeathScreen(stats = {}) {
        const deathStats = document.getElementById('deathStats');
        if (deathStats) {
            deathStats.innerHTML = `
                <div>Final Score: ${stats.score || this.playerStats.score}</div>
                <div>Kills: ${stats.kills || this.playerStats.kills}</div>
                <div>Deaths: ${stats.deaths || this.playerStats.deaths}</div>
                <div style="margin-top: 15px; color: #ffaa44;">Press RESPAWN to continue</div>
            `;
        }
        
        this.deathScreenElement.style.display = 'block';
        this.isDeathScreenVisible = true;
        document.body.style.cursor = 'default';
    }
    
    hideDeathScreen() {
        this.deathScreenElement.style.display = 'none';
        this.isDeathScreenVisible = false;
        document.body.style.cursor = 'none';
        
        // Trigger respawn event
        try {
            const respawnEvent = new CustomEvent('playerRespawn');
            document.dispatchEvent(respawnEvent);
        } catch (e) {
            // Fallback for test environment
            if (document.dispatchEvent && typeof document.dispatchEvent === 'function') {
                document.dispatchEvent({ type: 'playerRespawn' });
            }
        }
    }
    
    // Show live scoreboard (can be toggled during game)
    showLiveScoreboard(leaderboard = [], isEndGame = false) {
        // Remove existing scoreboard if present
        const existingScoreboard = document.getElementById('liveScoreboard');
        if (existingScoreboard) {
            existingScoreboard.remove();
        }
        
        // Create scoreboard overlay
        const scoreboardElement = document.createElement('div');
        scoreboardElement.id = 'liveScoreboard';
        scoreboardElement.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            z-index: 2500;
            font-family: 'Courier New', monospace;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        const scoreboardContainer = document.createElement('div');
        scoreboardContainer.style.cssText = `
            background: rgba(20,20,20,0.95);
            padding: 40px;
            border-radius: 10px;
            border: 2px solid #666;
            text-align: center;
            min-width: 600px;
            max-width: 800px;
        `;
        
        const title = document.createElement('h1');
        title.textContent = isEndGame ? 'FINAL SCOREBOARD' : 'LEADERBOARD';
        title.style.cssText = `
            margin: 0 0 30px 0;
            font-size: 28px;
            color: #ffaa44;
        `;
        
        scoreboardContainer.appendChild(title);
        
        // Create table header
        const headerRow = document.createElement('div');
        headerRow.style.cssText = `
            display: grid;
            grid-template-columns: 60px 1fr 100px 80px 80px 80px;
            gap: 10px;
            padding: 10px;
            background: rgba(255,170,68,0.2);
            border-radius: 5px;
            margin-bottom: 10px;
            font-weight: bold;
            font-size: 14px;
            color: #ffaa44;
        `;
        
        headerRow.innerHTML = `
            <div>RANK</div>
            <div>PLAYER</div>
            <div>SCORE</div>
            <div>KILLS</div>
            <div>DEATHS</div>
            <div>K/D</div>
        `;
        
        scoreboardContainer.appendChild(headerRow);
        
        // Add player rows
        leaderboard.forEach((player, index) => {
            const playerRow = document.createElement('div');
            playerRow.style.cssText = `
                display: grid;
                grid-template-columns: 60px 1fr 100px 80px 80px 80px;
                gap: 10px;
                padding: 12px;
                margin: 5px 0;
                background: rgba(0,0,0,0.5);
                border-radius: 5px;
                align-items: center;
                ${index === 0 ? 'border: 2px solid #ffaa44; background: rgba(255,170,68,0.1);' : ''}
                ${index === 1 ? 'border: 2px solid #cccccc; background: rgba(204,204,204,0.1);' : ''}
                ${index === 2 ? 'border: 2px solid #cd7f32; background: rgba(205,127,50,0.1);' : ''}
                transition: background-color 0.2s ease;
            `;
            
            // Rank with medal icons for top 3
            let rankDisplay = player.rank.toString();
            if (player.rank === 1) rankDisplay = '🥇';
            else if (player.rank === 2) rankDisplay = '🥈';
            else if (player.rank === 3) rankDisplay = '🥉';
            
            // Player status indicator
            const statusIndicator = player.isAlive ? '🟢' : '🔴';
            
            playerRow.innerHTML = `
                <div style="text-align: center; font-size: 18px;">${rankDisplay}</div>
                <div style="text-align: left;">${statusIndicator} ${player.name}</div>
                <div style="text-align: center; font-weight: bold; color: #44ff44;">${player.score}</div>
                <div style="text-align: center; color: #ffaa44;">${player.kills}</div>
                <div style="text-align: center; color: #ff4444;">${player.deaths}</div>
                <div style="text-align: center; color: #ccc;">${player.kdr}</div>
            `;
            
            scoreboardContainer.appendChild(playerRow);
        });
        
        // Add instructions
        const instructions = document.createElement('div');
        instructions.style.cssText = `
            margin-top: 30px;
            font-size: 12px;
            color: #ccc;
            text-align: center;
        `;
        instructions.textContent = isEndGame ? 'Game Over - Press F5 to refresh' : 'Press TAB to close scoreboard';
        
        scoreboardContainer.appendChild(instructions);
        
        scoreboardElement.appendChild(scoreboardContainer);
        document.body.appendChild(scoreboardElement);
        
        // Auto-remove after time if end game
        if (isEndGame) {
            setTimeout(() => {
                if (scoreboardElement.parentNode) {
                    scoreboardElement.remove();
                }
            }, 15000);
        }
        
        return scoreboardElement;
    }
    
    // Hide live scoreboard
    hideLiveScoreboard() {
        const scoreboardElement = document.getElementById('liveScoreboard');
        if (scoreboardElement) {
            scoreboardElement.remove();
        }
    }
    
    // Show scoreboard (for end of game) - legacy method for compatibility
    showScoreboard(players = []) {
        // Convert old format to new leaderboard format
        const leaderboard = players.map((player, index) => ({
            rank: index + 1,
            id: player.id || `player_${index}`,
            name: player.name || `Player ${index + 1}`,
            score: player.score || 0,
            kills: player.kills || 0,
            deaths: player.deaths || 0,
            kdr: player.deaths > 0 ? (player.kills / player.deaths).toFixed(2) : (player.kills || 0).toFixed(2),
            isAlive: player.isAlive !== false
        }));
        
        this.showLiveScoreboard(leaderboard, true);
    }
    
    // Show kill feed message
    showKillFeedMessage(killData) {
        // Remove old kill feed messages (keep only last 5)
        const existingMessages = document.querySelectorAll('.kill-feed-message');
        if (existingMessages.length >= 5) {
            existingMessages[0].remove();
        }
        
        // Create kill feed message
        const killMessage = document.createElement('div');
        killMessage.className = 'kill-feed-message';
        killMessage.style.cssText = `
            position: fixed;
            top: ${100 + (existingMessages.length * 35)}px;
            right: 20px;
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 8px 15px;
            border-radius: 5px;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            z-index: 1500;
            border-left: 3px solid #ff4444;
            animation: slideInRight 0.3s ease, fadeOut 0.5s ease 4.5s;
        `;
        
        // Format kill message
        let messageText = '';
        if (killData.isHeadshot) {
            messageText = `💥 ${killData.killerName} headshot ${killData.victimName}`;
        } else {
            const weaponIcons = { 1: '🔫', 2: '🔫', 3: '🗡️' };
            const weaponIcon = weaponIcons[killData.weapon] || '🔫';
            messageText = `${weaponIcon} ${killData.killerName} killed ${killData.victimName}`;
        }
        
        if (killData.killScore) {
            messageText += ` (+${killData.killScore})`;
        }
        
        killMessage.textContent = messageText;
        
        document.body.appendChild(killMessage);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (killMessage.parentNode) {
                killMessage.remove();
            }
        }, 5000);
    }
    
    // Show assist message
    showAssistMessage(assistData) {
        const assistMessage = document.createElement('div');
        assistMessage.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255,170,68,0.9);
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            font-family: 'Courier New', monospace;
            font-size: 14px;
            font-weight: bold;
            z-index: 1600;
            animation: assistPop 2s ease;
        `;
        
        assistMessage.textContent = `ASSIST +${assistData.scoreGained}`;
        
        document.body.appendChild(assistMessage);
        
        // Auto-remove after 2 seconds
        setTimeout(() => {
            if (assistMessage.parentNode) {
                assistMessage.remove();
            }
        }, 2000);
    }
    
    // Show score popup for kills, bonuses, etc.
    showScorePopup(scoreData) {
        const scorePopup = document.createElement('div');
        scorePopup.style.cssText = `
            position: fixed;
            top: 40%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(68,255,68,0.9);
            color: white;
            padding: 15px 25px;
            border-radius: 5px;
            font-family: 'Courier New', monospace;
            font-size: 18px;
            font-weight: bold;
            z-index: 1600;
            animation: scorePop 2.5s ease;
            text-align: center;
        `;
        
        let popupText = '';
        if (scoreData.isHeadshot) {
            popupText = `HEADSHOT!\n+${scoreData.scoreGained}`;
        } else if (scoreData.bonusType) {
            popupText = `${scoreData.bonusType.toUpperCase()}\n+${scoreData.scoreGained}`;
        } else {
            popupText = `KILL\n+${scoreData.scoreGained}`;
        }
        
        scorePopup.innerHTML = popupText.replace('\n', '<br>');
        
        document.body.appendChild(scorePopup);
        
        // Auto-remove after 2.5 seconds
        setTimeout(() => {
            if (scorePopup.parentNode) {
                scorePopup.remove();
            }
        }, 2500);
    }
    
    // Crosshair animation for shooting feedback
    animateCrosshair() {
        if (this.crosshairElement) {
            this.crosshairElement.style.transform = 'translate(-50%, -50%) scale(1.2)';
            this.crosshairElement.style.opacity = '0.6';
            
            setTimeout(() => {
                this.crosshairElement.style.transform = 'translate(-50%, -50%) scale(1)';
                this.crosshairElement.style.opacity = '1';
            }, 100);
        }
    }
    
    // Show connection status
    showConnectionStatus(message, type = 'info') {
        // Remove existing connection status
        const existing = document.getElementById('connectionStatus');
        if (existing) {
            existing.remove();
        }
        
        // Create connection status element
        const statusElement = document.createElement('div');
        statusElement.id = 'connectionStatus';
        statusElement.textContent = message;
        
        let backgroundColor, borderColor;
        switch (type) {
            case 'success':
                backgroundColor = 'rgba(68,255,68,0.8)';
                borderColor = '#44ff44';
                break;
            case 'error':
                backgroundColor = 'rgba(255,68,68,0.8)';
                borderColor = '#ff4444';
                break;
            case 'warning':
                backgroundColor = 'rgba(255,170,68,0.8)';
                borderColor = '#ffaa44';
                break;
            default:
                backgroundColor = 'rgba(68,170,255,0.8)';
                borderColor = '#44aaff';
        }
        
        statusElement.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${backgroundColor};
            color: white;
            padding: 10px 20px;
            border: 2px solid ${borderColor};
            border-radius: 5px;
            font-family: 'Courier New', monospace;
            font-size: 14px;
            font-weight: bold;
            z-index: 3000;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
            animation: slideDown 0.3s ease;
        `;
        
        document.body.appendChild(statusElement);
        
        // Auto-remove after 3 seconds for success, 5 seconds for errors
        const timeout = type === 'error' ? 5000 : 3000;
        setTimeout(() => {
            if (statusElement && statusElement.parentNode) {
                statusElement.style.animation = 'slideUp 0.3s ease';
                setTimeout(() => {
                    if (statusElement.parentNode) {
                        statusElement.remove();
                    }
                }, 300);
            }
        }, timeout);
        
        // Add animations if not already added
        if (!document.getElementById('connectionStatusAnimations')) {
            const style = document.createElement('style');
            style.id = 'connectionStatusAnimations';
            style.textContent = `
                @keyframes slideDown {
                    from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
                    to { transform: translateX(-50%) translateY(0); opacity: 1; }
                }
                @keyframes slideUp {
                    from { transform: translateX(-50%) translateY(0); opacity: 1; }
                    to { transform: translateX(-50%) translateY(-100%); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
    }
    
    // Handle player damage event
    handlePlayerDamaged(damageData) {
        // Update health display
        this.updateHUD({
            health: damageData.health,
            maxHealth: this.playerStats.maxHealth || 100
        });
        
        // Create damage indicator effect
        this.createDamageIndicator(damageData.damage);
        
        // Flash screen red for damage feedback
        this.createDamageFlash();
    }
    
    // Handle player death event
    handlePlayerDied(deathData) {
        // Show death screen with stats
        this.showDeathScreen({
            score: deathData.stats.score,
            kills: deathData.stats.kills,
            deaths: deathData.stats.deaths,
            killerId: deathData.killerId,
            weaponId: deathData.weaponId
        });
        
        // Update player stats
        this.updateHUD({
            health: 0,
            deaths: deathData.stats.deaths,
            score: deathData.stats.score
        });
    }
    
    // Handle player respawn event
    handlePlayerRespawned(respawnData) {
        // Hide death screen
        this.hideDeathScreen();
        
        // Update health display
        this.updateHUD({
            health: respawnData.health,
            maxHealth: this.playerStats.maxHealth || 100
        });
    }
    
    // Create damage indicator on screen
    createDamageIndicator(damage) {
        const indicator = document.createElement('div');
        indicator.textContent = `-${damage}`;
        indicator.style.cssText = `
            position: fixed;
            top: 40%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #ff4444;
            font-family: 'Courier New', monospace;
            font-size: 32px;
            font-weight: bold;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
            z-index: 2000;
            pointer-events: none;
            animation: damageFloat 1s ease-out forwards;
        `;
        
        document.body.appendChild(indicator);
        
        // Add animation styles if not already added
        if (!document.getElementById('damageIndicatorStyles')) {
            const style = document.createElement('style');
            style.id = 'damageIndicatorStyles';
            style.textContent = `
                @keyframes damageFloat {
                    0% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                    50% { opacity: 1; transform: translate(-50%, -60%) scale(1.2); }
                    100% { opacity: 0; transform: translate(-50%, -80%) scale(0.8); }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Remove indicator after animation
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.remove();
            }
        }, 1000);
    }
    
    // Create damage flash effect
    createDamageFlash() {
        const flash = document.createElement('div');
        flash.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 0, 0, 0.3);
            z-index: 1500;
            pointer-events: none;
            animation: damageFlash 0.3s ease-out;
        `;
        
        document.body.appendChild(flash);
        
        // Add flash animation styles if not already added
        if (!document.getElementById('damageFlashStyles')) {
            const style = document.createElement('style');
            style.id = 'damageFlashStyles';
            style.textContent = `
                @keyframes damageFlash {
                    0% { opacity: 0.5; }
                    50% { opacity: 0.8; }
                    100% { opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Remove flash after animation
        setTimeout(() => {
            if (flash.parentNode) {
                flash.remove();
            }
        }, 300);
    }
    
    // Update death screen with respawn countdown
    updateDeathScreenCountdown(timeRemaining) {
        if (!this.isDeathScreenVisible) return;
        
        const respawnButton = this.deathScreenElement.querySelector('button');
        if (respawnButton) {
            if (timeRemaining > 0) {
                respawnButton.textContent = `RESPAWN (${timeRemaining}s)`;
                respawnButton.disabled = true;
                respawnButton.style.opacity = '0.5';
                respawnButton.style.cursor = 'not-allowed';
            } else {
                respawnButton.textContent = 'RESPAWN';
                respawnButton.disabled = false;
                respawnButton.style.opacity = '1';
                respawnButton.style.cursor = 'pointer';
            }
        }
    }
    
    // Get current UI state
    getState() {
        return {
            isMenuOpen: this.isMenuOpen,
            isDeathScreenVisible: this.isDeathScreenVisible,
            playerStats: this.playerStats,
            weaponStats: this.weaponStats
        };
    }
    
    // Show single player mode indicator
    showSinglePlayerModeIndicator() {
        const indicator = document.getElementById('singlePlayerIndicator');
        if (indicator) {
            indicator.style.display = 'block';
        }
    }
    
    // Hide single player mode indicator
    hideSinglePlayerModeIndicator() {
        const indicator = document.getElementById('singlePlayerIndicator');
        if (indicator) {
            indicator.style.display = 'none';
        }
    }
    
    // Update bot count display
    updateBotCount(botCount, aliveBots = null) {
        const botCountDisplay = document.getElementById('botCountDisplay');
        if (botCountDisplay) {
            if (aliveBots !== null) {
                botCountDisplay.textContent = `Bots: ${aliveBots}/${botCount}`;
            } else {
                botCountDisplay.textContent = `Bots: ${botCount}`;
            }
        }
    }
    
    // Show settings menu
    showSettingsMenu() {
        // Remove existing settings menu if present
        const existingSettings = document.getElementById('settingsMenu');
        if (existingSettings) {
            existingSettings.remove();
        }
        
        // Create settings menu overlay
        const settingsElement = document.createElement('div');
        settingsElement.id = 'settingsMenu';
        settingsElement.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.9);
            z-index: 2500;
            font-family: 'Courier New', monospace;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        const settingsContainer = document.createElement('div');
        settingsContainer.style.cssText = `
            background: rgba(20,20,20,0.95);
            padding: 40px;
            border-radius: 10px;
            border: 2px solid #666;
            text-align: center;
            min-width: 500px;
            max-width: 700px;
        `;
        
        const title = document.createElement('h1');
        title.textContent = 'GAME SETTINGS';
        title.style.cssText = `
            margin: 0 0 30px 0;
            font-size: 28px;
            color: #ffaa44;
        `;
        
        settingsContainer.appendChild(title);
        
        // Difficulty settings section
        this.createDifficultySettings(settingsContainer);
        
        // Close button
        const closeButton = document.createElement('button');
        closeButton.textContent = 'CLOSE';
        closeButton.style.cssText = `
            padding: 15px 30px;
            margin-top: 30px;
            background: rgba(68,68,68,0.7);
            border: 2px solid #666;
            border-radius: 5px;
            color: white;
            font-size: 16px;
            font-family: 'Courier New', monospace;
            cursor: pointer;
            transition: all 0.2s ease;
        `;
        closeButton.addEventListener('click', () => this.hideSettingsMenu());
        closeButton.addEventListener('mouseenter', (e) => {
            e.target.style.background = 'rgba(68,68,68,1)';
            e.target.style.borderColor = '#888';
        });
        closeButton.addEventListener('mouseleave', (e) => {
            e.target.style.background = 'rgba(68,68,68,0.7)';
            e.target.style.borderColor = '#666';
        });
        
        settingsContainer.appendChild(closeButton);
        settingsElement.appendChild(settingsContainer);
        document.body.appendChild(settingsElement);
    }
    
    // Hide settings menu
    hideSettingsMenu() {
        const settingsElement = document.getElementById('settingsMenu');
        if (settingsElement) {
            settingsElement.remove();
        }
    }
    
    // Create difficulty settings section
    createDifficultySettings(container) {
        const difficultySection = document.createElement('div');
        difficultySection.style.cssText = `
            margin-bottom: 30px;
            text-align: left;
        `;
        
        const sectionTitle = document.createElement('h2');
        sectionTitle.textContent = 'AI DIFFICULTY SETTINGS';
        sectionTitle.style.cssText = `
            margin: 0 0 20px 0;
            font-size: 20px;
            color: #44ff44;
            text-align: center;
        `;
        
        difficultySection.appendChild(sectionTitle);
        
        // Get available difficulties
        const difficulties = [
            { id: 'easy', name: 'Easy', description: 'Slow reaction, poor accuracy, limited range', color: '#44ff44' },
            { id: 'medium', name: 'Medium', description: 'Balanced AI with moderate skills', color: '#ffaa44' },
            { id: 'hard', name: 'Hard', description: 'Fast reaction, high accuracy, aggressive behavior', color: '#ff4444' },
            { id: 'expert', name: 'Expert', description: 'Elite AI with superior skills and tactics', color: '#ff44ff' }
        ];
        
        // Current difficulty display
        const currentDifficultyDisplay = document.createElement('div');
        currentDifficultyDisplay.id = 'currentDifficultyDisplay';
        currentDifficultyDisplay.style.cssText = `
            background: rgba(0,0,0,0.5);
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 20px;
            text-align: center;
        `;
        currentDifficultyDisplay.innerHTML = `
            <div style="font-size: 14px; color: #ccc; margin-bottom: 5px;">CURRENT DIFFICULTY</div>
            <div id="currentDifficultyValue" style="font-size: 18px; color: #ffaa44; font-weight: bold;">Medium</div>
        `;
        
        difficultySection.appendChild(currentDifficultyDisplay);
        
        // Difficulty selection buttons
        const difficultyButtonsContainer = document.createElement('div');
        difficultyButtonsContainer.style.cssText = `
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-bottom: 20px;
        `;
        
        difficulties.forEach(difficulty => {
            const difficultyButton = document.createElement('button');
            difficultyButton.id = `difficultyBtn_${difficulty.id}`;
            difficultyButton.style.cssText = `
                padding: 15px;
                background: rgba(0,0,0,0.7);
                border: 2px solid #666;
                border-radius: 5px;
                color: white;
                font-family: 'Courier New', monospace;
                cursor: pointer;
                transition: all 0.2s ease;
                text-align: left;
            `;
            
            difficultyButton.innerHTML = `
                <div style="font-size: 16px; font-weight: bold; color: ${difficulty.color}; margin-bottom: 5px;">${difficulty.name}</div>
                <div style="font-size: 12px; color: #ccc;">${difficulty.description}</div>
            `;
            
            difficultyButton.addEventListener('click', () => this.selectDifficulty(difficulty.id));
            difficultyButton.addEventListener('mouseenter', (e) => {
                e.target.style.background = `rgba(${this.hexToRgb(difficulty.color)}, 0.2)`;
                e.target.style.borderColor = difficulty.color;
            });
            difficultyButton.addEventListener('mouseleave', (e) => {
                e.target.style.background = 'rgba(0,0,0,0.7)';
                e.target.style.borderColor = '#666';
            });
            
            difficultyButtonsContainer.appendChild(difficultyButton);
        });
        
        difficultySection.appendChild(difficultyButtonsContainer);
        
        // Adaptive difficulty toggle
        const adaptiveToggleContainer = document.createElement('div');
        adaptiveToggleContainer.style.cssText = `
            background: rgba(0,0,0,0.5);
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 20px;
        `;
        
        const adaptiveLabel = document.createElement('label');
        adaptiveLabel.style.cssText = `
            display: flex;
            align-items: center;
            cursor: pointer;
            font-size: 14px;
        `;
        
        const adaptiveCheckbox = document.createElement('input');
        adaptiveCheckbox.type = 'checkbox';
        adaptiveCheckbox.id = 'adaptiveDifficultyCheckbox';
        adaptiveCheckbox.checked = true;
        adaptiveCheckbox.style.cssText = `
            margin-right: 10px;
            transform: scale(1.2);
        `;
        adaptiveCheckbox.addEventListener('change', (e) => this.toggleAdaptiveDifficulty(e.target.checked));
        
        const adaptiveText = document.createElement('div');
        adaptiveText.innerHTML = `
            <div style="color: #44aaff; font-weight: bold;">Adaptive Difficulty</div>
            <div style="color: #ccc; font-size: 12px; margin-top: 2px;">Automatically adjust bot difficulty based on your performance</div>
        `;
        
        adaptiveLabel.appendChild(adaptiveCheckbox);
        adaptiveLabel.appendChild(adaptiveText);
        adaptiveToggleContainer.appendChild(adaptiveLabel);
        
        difficultySection.appendChild(adaptiveToggleContainer);
        
        // Apply to existing bots button
        const applyToBotsButton = document.createElement('button');
        applyToBotsButton.textContent = 'APPLY TO EXISTING BOTS';
        applyToBotsButton.style.cssText = `
            width: 100%;
            padding: 12px;
            background: rgba(68,170,255,0.7);
            border: 2px solid #44aaff;
            border-radius: 5px;
            color: white;
            font-size: 14px;
            font-family: 'Courier New', monospace;
            cursor: pointer;
            transition: all 0.2s ease;
        `;
        applyToBotsButton.addEventListener('click', () => this.applyDifficultyToExistingBots());
        applyToBotsButton.addEventListener('mouseenter', (e) => {
            e.target.style.background = 'rgba(68,170,255,1)';
        });
        applyToBotsButton.addEventListener('mouseleave', (e) => {
            e.target.style.background = 'rgba(68,170,255,0.7)';
        });
        
        difficultySection.appendChild(applyToBotsButton);
        
        container.appendChild(difficultySection);
        
        // Request current difficulty stats
        this.requestDifficultyStats();
    }
    
    // Helper function to convert hex color to RGB
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (result) {
            return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`;
        }
        return '255, 255, 255';
    }
    
    // Select difficulty level
    selectDifficulty(difficulty) {
        // Update UI
        const currentDifficultyValue = document.getElementById('currentDifficultyValue');
        if (currentDifficultyValue) {
            currentDifficultyValue.textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
        }
        
        // Send to server
        const difficultyEvent = new CustomEvent('setDifficulty', {
            detail: { difficulty: difficulty }
        });
        document.dispatchEvent(difficultyEvent);
        
        
    }
    
    // Toggle adaptive difficulty
    toggleAdaptiveDifficulty(enabled) {
        const adaptiveDifficultyEvent = new CustomEvent('setAdaptiveDifficulty', {
            detail: { enabled: enabled }
        });
        document.dispatchEvent(adaptiveDifficultyEvent);
        
        
    }
    
    // Apply current difficulty to existing bots
    applyDifficultyToExistingBots() {
        const currentDifficultyValue = document.getElementById('currentDifficultyValue');
        if (currentDifficultyValue) {
            const difficulty = currentDifficultyValue.textContent.toLowerCase();
            
            const applyDifficultyEvent = new CustomEvent('applyDifficultyToExistingBots', {
                detail: { difficulty: difficulty }
            });
            document.dispatchEvent(applyDifficultyEvent);
            
            
        }
    }
    
    // Request difficulty stats from server
    requestDifficultyStats() {
        const statsEvent = new CustomEvent('requestDifficultyStats');
        document.dispatchEvent(statsEvent);
    }
    
    // Update difficulty stats display
    updateDifficultyStats(stats) {
        const currentDifficultyValue = document.getElementById('currentDifficultyValue');
        if (currentDifficultyValue && stats.defaultDifficulty) {
            currentDifficultyValue.textContent = stats.defaultDifficulty.charAt(0).toUpperCase() + stats.defaultDifficulty.slice(1);
        }
        
        const adaptiveCheckbox = document.getElementById('adaptiveDifficultyCheckbox');
        if (adaptiveCheckbox) {
            adaptiveCheckbox.checked = stats.adaptiveDifficulty;
        }
        
        
    }
    
    // Dispose of UI resources
    dispose() {
        // Remove all UI elements
        if (this.hudElement && this.hudElement.remove) {
            this.hudElement.remove();
        } else if (this.hudElement && document.body.removeChild) {
            try {
                document.body.removeChild(this.hudElement);
            } catch (e) {
                // Ignore removal errors in test environment
            }
        }
        
        if (this.crosshairElement && this.crosshairElement.remove) {
            this.crosshairElement.remove();
        } else if (this.crosshairElement && document.body.removeChild) {
            try {
                document.body.removeChild(this.crosshairElement);
            } catch (e) {
                // Ignore removal errors in test environment
            }
        }
        
        if (this.menuElement && this.menuElement.remove) {
            this.menuElement.remove();
        } else if (this.menuElement && document.body.removeChild) {
            try {
                document.body.removeChild(this.menuElement);
            } catch (e) {
                // Ignore removal errors in test environment
            }
        }
        
        if (this.deathScreenElement && this.deathScreenElement.remove) {
            this.deathScreenElement.remove();
        } else if (this.deathScreenElement && document.body.removeChild) {
            try {
                document.body.removeChild(this.deathScreenElement);
            } catch (e) {
                // Ignore removal errors in test environment
            }
        }
        
        
    }
}