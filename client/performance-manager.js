/**
 * Performance Manager - フレームレート監視とパフォーマンス最適化
 */
class PerformanceManager {
    constructor() {
        this.frameCount = 0;
        this.lastTime = performance.now();
        this.fps = 60;
        this.frameHistory = [];
        this.maxHistoryLength = 60; // 1秒分のフレーム履歴
        
        // パフォーマンス統計
        this.stats = {
            averageFPS: 60,
            minFPS: 60,
            maxFPS: 60,
            frameTime: 16.67, // ms
            memoryUsage: 0
        };
        
        // 最適化設定
        this.optimizationSettings = {
            targetFPS: 60,
            lowFPSThreshold: 30,
            enableLOD: true,
            enableCulling: true,
            autoOptimize: true
        };
        
        // LOD設定
        this.lodLevels = {
            high: { distance: 50, detail: 1.0 },
            medium: { distance: 100, detail: 0.7 },
            low: { distance: 200, detail: 0.4 },
            veryLow: { distance: 300, detail: 0.2 }
        };
        
        this.isMonitoring = false;
        this.onPerformanceUpdate = null;
    }

    /**
     * パフォーマンス監視を開始
     */
    startMonitoring() {
        this.isMonitoring = true;
        this.lastTime = performance.now();
        this.frameCount = 0;
        this.frameHistory = [];
    }

    /**
     * パフォーマンス監視を停止
     */
    stopMonitoring() {
        this.isMonitoring = false;
    }

    /**
     * フレーム更新時に呼び出される
     */
    update() {
        if (!this.isMonitoring) return;

        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastTime;
        
        this.frameCount++;
        this.frameHistory.push(deltaTime);
        
        // 履歴の長さを制限
        if (this.frameHistory.length > this.maxHistoryLength) {
            this.frameHistory.shift();
        }
        
        // 1秒ごとに統計を更新
        if (this.frameHistory.length >= this.maxHistoryLength) {
            this.updateStats();
            
            // 自動最適化が有効な場合
            if (this.optimizationSettings.autoOptimize) {
                this.autoOptimize();
            }
        }
        
        this.lastTime = currentTime;
    }

    /**
     * パフォーマンス統計を更新
     */
    updateStats() {
        if (this.frameHistory.length === 0) return;
        
        const frameTimes = this.frameHistory.slice();
        const totalTime = frameTimes.reduce((sum, time) => sum + time, 0);
        const averageFrameTime = totalTime / frameTimes.length;
        
        // FPS計算
        this.stats.averageFPS = 1000 / averageFrameTime;
        this.stats.frameTime = averageFrameTime;
        
        // 最小・最大FPS
        const fpsList = frameTimes.map(time => 1000 / time);
        this.stats.minFPS = Math.min(...fpsList);
        this.stats.maxFPS = Math.max(...fpsList);
        
        // メモリ使用量（利用可能な場合）
        if (performance.memory) {
            this.stats.memoryUsage = performance.memory.usedJSHeapSize / 1024 / 1024; // MB
        }
        
        // コールバック実行
        if (this.onPerformanceUpdate) {
            this.onPerformanceUpdate(this.stats);
        }
    }

    /**
     * 自動最適化
     */
    autoOptimize() {
        if (!this.optimizationSettings.autoOptimize) {
            return; // Auto-optimization is disabled
        }
        
        const currentFPS = this.stats.averageFPS;
        
        if (currentFPS < this.optimizationSettings.lowFPSThreshold) {
            // パフォーマンスが低い場合の最適化
            this.enableAggressiveOptimization();
        } else if (currentFPS > this.optimizationSettings.targetFPS * 1.2) {
            // パフォーマンスに余裕がある場合
            this.enableHighQualitySettings();
        }
    }

    /**
     * 積極的な最適化を有効化
     */
    enableAggressiveOptimization() {
        this.optimizationSettings.enableLOD = true;
        this.optimizationSettings.enableCulling = true;
        
        // LOD距離を短縮
        this.lodLevels.high.distance = 30;
        this.lodLevels.medium.distance = 60;
        this.lodLevels.low.distance = 120;
        this.lodLevels.veryLow.distance = 200;
    }

    /**
     * 高品質設定を有効化
     */
    enableHighQualitySettings() {
        // LOD距離を拡張
        this.lodLevels.high.distance = 70;
        this.lodLevels.medium.distance = 140;
        this.lodLevels.low.distance = 280;
        this.lodLevels.veryLow.distance = 400;
    }

    /**
     * オブジェクトのLODレベルを決定
     */
    getLODLevel(distance) {
        if (!this.optimizationSettings.enableLOD) {
            return { level: 'high', detail: 1.0 };
        }
        
        if (distance <= this.lodLevels.high.distance) {
            return { level: 'high', detail: this.lodLevels.high.detail };
        } else if (distance <= this.lodLevels.medium.distance) {
            return { level: 'medium', detail: this.lodLevels.medium.detail };
        } else if (distance <= this.lodLevels.low.distance) {
            return { level: 'low', detail: this.lodLevels.low.detail };
        } else {
            return { level: 'veryLow', detail: this.lodLevels.veryLow.detail };
        }
    }

    /**
     * オブジェクトがカリング対象かどうかを判定
     */
    shouldCullObject(object, camera, frustum) {
        if (!this.optimizationSettings.enableCulling) {
            return false;
        }
        
        // フラスタムカリング
        if (frustum && !frustum.intersectsObject(object)) {
            return true;
        }
        
        // 距離カリング
        const distance = camera.position.distanceTo(object.position);
        const maxDistance = this.lodLevels.veryLow.distance * 1.5;
        
        return distance > maxDistance;
    }

    /**
     * パフォーマンス統計を取得
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * 最適化設定を更新
     */
    updateSettings(newSettings) {
        this.optimizationSettings = { ...this.optimizationSettings, ...newSettings };
    }

    /**
     * LOD設定を更新
     */
    updateLODSettings(newLODSettings) {
        this.lodLevels = { ...this.lodLevels, ...newLODSettings };
    }
}

// エクスポート
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PerformanceManager;
} else if (typeof window !== 'undefined') {
    window.PerformanceManager = PerformanceManager;
}