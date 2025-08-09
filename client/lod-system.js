/**
 * LOD System - Level of Detail システムの実装
 */
class LODSystem {
    constructor() {
        this.lodObjects = new Map(); // オブジェクトID -> LODデータ
        this.lodLevels = {
            high: { distance: 50, geometryScale: 1.0, textureScale: 1.0 },
            medium: { distance: 100, geometryScale: 0.7, textureScale: 0.7 },
            low: { distance: 200, geometryScale: 0.4, textureScale: 0.5 },
            veryLow: { distance: 300, geometryScale: 0.2, textureScale: 0.3 }
        };
        
        // LOD統計
        this.stats = {
            totalObjects: 0,
            highLOD: 0,
            mediumLOD: 0,
            lowLOD: 0,
            veryLowLOD: 0,
            lodSwitches: 0
        };
        
        this.settings = {
            enabled: true,
            hysteresis: 5, // LOD切り替えのヒステリシス（距離）
            updateFrequency: 10, // フレーム数（毎Nフレームで更新）
            enableGeometryLOD: true,
            enableTextureLOD: true,
            enableMaterialLOD: true
        };
        
        this.frameCount = 0;
        this.geometryCache = new Map(); // ジオメトリキャッシュ
        this.textureCache = new Map(); // テクスチャキャッシュ
    }

    /**
     * LODシステムを更新
     */
    update(camera) {
        if (!this.settings.enabled) return;
        
        this.frameCount++;
        
        // 指定されたフレーム間隔で更新
        if (this.frameCount % this.settings.updateFrequency !== 0) {
            return;
        }
        
        this.resetStats();
        
        // 全LODオブジェクトを更新
        for (const [objectId, lodData] of this.lodObjects) {
            this.updateObjectLOD(lodData, camera);
        }
    }

    /**
     * 統計をリセット
     */
    resetStats() {
        this.stats.totalObjects = this.lodObjects.size;
        this.stats.highLOD = 0;
        this.stats.mediumLOD = 0;
        this.stats.lowLOD = 0;
        this.stats.veryLowLOD = 0;
    }

    /**
     * オブジェクトをLODシステムに登録
     */
    registerObject(object, lodConfig = {}) {
        const objectId = object.uuid;
        
        // LODデータを作成
        const lodData = {
            object: object,
            currentLOD: 'high',
            previousLOD: 'high',
            lastDistance: 0,
            config: {
                distances: lodConfig.distances || this.lodLevels,
                geometries: lodConfig.geometries || {},
                textures: lodConfig.textures || {},
                materials: lodConfig.materials || {},
                enableGeometryLOD: lodConfig.enableGeometryLOD !== false,
                enableTextureLOD: lodConfig.enableTextureLOD !== false,
                enableMaterialLOD: lodConfig.enableMaterialLOD !== false
            }
        };
        
        // 元のリソースを保存
        this.storeOriginalResources(lodData);
        
        // LODバリエーションを生成
        this.generateLODVariations(lodData);
        
        this.lodObjects.set(objectId, lodData);
        
        return objectId;
    }

    /**
     * オブジェクトをLODシステムから削除
     */
    unregisterObject(object) {
        const objectId = object.uuid;
        
        if (this.lodObjects.has(objectId)) {
            const lodData = this.lodObjects.get(objectId);
            this.cleanupLODResources(lodData);
            this.lodObjects.delete(objectId);
        }
    }

    /**
     * 元のリソースを保存
     */
    storeOriginalResources(lodData) {
        const object = lodData.object;
        
        lodData.originalResources = {
            geometry: object.geometry,
            material: object.material,
            texture: object.material?.map
        };
    }

    /**
     * LODバリエーションを生成
     */
    generateLODVariations(lodData) {
        const object = lodData.object;
        const original = lodData.originalResources;
        
        lodData.lodVariations = {
            high: {
                geometry: original.geometry,
                material: original.material
            }
        };
        
        // 各LODレベルのバリエーションを生成
        for (const [level, config] of Object.entries(this.lodLevels)) {
            if (level === 'high') continue;
            
            const variation = {};
            
            // ジオメトリLOD
            if (lodData.config.enableGeometryLOD && original.geometry) {
                variation.geometry = this.createLODGeometry(original.geometry, config.geometryScale, level);
            } else {
                variation.geometry = original.geometry;
            }
            
            // マテリアルLOD
            if (lodData.config.enableMaterialLOD && original.material) {
                variation.material = this.createLODMaterial(original.material, config, level);
            } else {
                variation.material = original.material;
            }
            
            lodData.lodVariations[level] = variation;
        }
    }

    /**
     * LODジオメトリを作成
     */
    createLODGeometry(originalGeometry, scale, level) {
        const cacheKey = `${originalGeometry.uuid}_${level}`;
        
        if (this.geometryCache.has(cacheKey)) {
            return this.geometryCache.get(cacheKey);
        }
        
        let lodGeometry;
        
        if (originalGeometry.isBufferGeometry) {
            // BufferGeometryの場合、頂点を間引く
            lodGeometry = this.simplifyBufferGeometry(originalGeometry, scale);
        } else {
            // 通常のGeometryの場合
            lodGeometry = originalGeometry.clone();
        }
        
        this.geometryCache.set(cacheKey, lodGeometry);
        return lodGeometry;
    }

    /**
     * BufferGeometryを簡略化
     */
    simplifyBufferGeometry(geometry, scale) {
        const simplified = geometry.clone();
        
        // 頂点数を削減（簡易実装）
        if (simplified.attributes.position) {
            const positions = simplified.attributes.position.array;
            const targetVertexCount = Math.floor(positions.length * scale / 3) * 3;
            
            if (targetVertexCount < positions.length) {
                const step = Math.floor(positions.length / targetVertexCount);
                const newPositions = new Float32Array(targetVertexCount);
                
                for (let i = 0, j = 0; i < positions.length && j < targetVertexCount; i += step * 3, j += 3) {
                    newPositions[j] = positions[i];
                    newPositions[j + 1] = positions[i + 1];
                    newPositions[j + 2] = positions[i + 2];
                }
                
                simplified.setAttribute('position', new THREE.BufferAttribute(newPositions, 3));
            }
        }
        
        return simplified;
    }

    /**
     * LODマテリアルを作成
     */
    createLODMaterial(originalMaterial, config, level) {
        const lodMaterial = originalMaterial.clone();
        
        // テクスチャLOD
        if (this.settings.enableTextureLOD && originalMaterial.map) {
            lodMaterial.map = this.createLODTexture(originalMaterial.map, config.textureScale, level);
        }
        
        // マテリアル品質の調整
        switch (level) {
            case 'medium':
                if (lodMaterial.normalMap) lodMaterial.normalMap = null;
                break;
            case 'low':
                if (lodMaterial.normalMap) lodMaterial.normalMap = null;
                if (lodMaterial.roughnessMap) lodMaterial.roughnessMap = null;
                break;
            case 'veryLow':
                if (lodMaterial.normalMap) lodMaterial.normalMap = null;
                if (lodMaterial.roughnessMap) lodMaterial.roughnessMap = null;
                if (lodMaterial.metalnessMap) lodMaterial.metalnessMap = null;
                lodMaterial.flatShading = true;
                break;
        }
        
        return lodMaterial;
    }

    /**
     * LODテクスチャを作成
     */
    createLODTexture(originalTexture, scale, level) {
        const cacheKey = `${originalTexture.uuid}_${level}`;
        
        if (this.textureCache.has(cacheKey)) {
            return this.textureCache.get(cacheKey);
        }
        
        try {
            // テクスチャサイズを縮小
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // Check if canvas context is available (for test environment)
            if (!ctx) {
                console.warn('Canvas 2D context not available, returning original texture');
                return originalTexture;
            }
            
            const originalSize = Math.max(originalTexture.image.width, originalTexture.image.height);
            const newSize = Math.max(32, Math.floor(originalSize * scale)); // 最小32px
            
            canvas.width = newSize;
            canvas.height = newSize;
            
            // 元のテクスチャを縮小して描画
            ctx.drawImage(originalTexture.image, 0, 0, newSize, newSize);
            
            const lodTexture = new THREE.CanvasTexture(canvas);
            lodTexture.wrapS = originalTexture.wrapS;
            lodTexture.wrapT = originalTexture.wrapT;
            lodTexture.minFilter = THREE.LinearFilter;
            lodTexture.magFilter = THREE.LinearFilter;
            
            this.textureCache.set(cacheKey, lodTexture);
            return lodTexture;
        } catch (error) {
            console.warn('Failed to create LOD texture, returning original:', error.message);
            return originalTexture;
        }
    }

    /**
     * オブジェクトのLODを更新
     */
    updateObjectLOD(lodData, camera) {
        const object = lodData.object;
        const distance = camera.position.distanceTo(object.position);
        
        // ヒステリシスを考慮したLODレベル決定
        const newLOD = this.determineLODLevel(distance, lodData.currentLOD, lodData.config.distances);
        
        if (newLOD !== lodData.currentLOD) {
            this.switchObjectLOD(lodData, newLOD);
            this.stats.lodSwitches++;
        }
        
        // 統計を更新
        this.stats[newLOD + 'LOD']++;
        
        lodData.lastDistance = distance;
    }

    /**
     * LODレベルを決定
     */
    determineLODLevel(distance, currentLOD, distances) {
        const hysteresis = this.settings.hysteresis;
        
        // 現在のLODレベルに応じてヒステリシスを適用
        const adjustedDistances = {};
        for (const [level, config] of Object.entries(distances)) {
            adjustedDistances[level] = config.distance;
            
            // 現在のレベルより高品質への切り替えは少し近づく必要がある
            if (this.isHigherQuality(level, currentLOD)) {
                adjustedDistances[level] -= hysteresis;
            }
            // 現在のレベルより低品質への切り替えは少し遠ざかる必要がある
            else if (this.isLowerQuality(level, currentLOD)) {
                adjustedDistances[level] += hysteresis;
            }
        }
        
        // 距離に基づいてLODレベルを決定
        if (distance <= adjustedDistances.high) return 'high';
        if (distance <= adjustedDistances.medium) return 'medium';
        if (distance <= adjustedDistances.low) return 'low';
        return 'veryLow';
    }

    /**
     * LODレベルの品質比較
     */
    isHigherQuality(level1, level2) {
        const qualityOrder = ['veryLow', 'low', 'medium', 'high'];
        return qualityOrder.indexOf(level1) > qualityOrder.indexOf(level2);
    }

    /**
     * LODレベルの品質比較
     */
    isLowerQuality(level1, level2) {
        const qualityOrder = ['veryLow', 'low', 'medium', 'high'];
        return qualityOrder.indexOf(level1) < qualityOrder.indexOf(level2);
    }

    /**
     * オブジェクトのLODを切り替え
     */
    switchObjectLOD(lodData, newLOD) {
        const object = lodData.object;
        const variation = lodData.lodVariations[newLOD];
        
        if (variation) {
            // ジオメトリを切り替え
            if (variation.geometry && object.geometry !== variation.geometry) {
                object.geometry = variation.geometry;
            }
            
            // マテリアルを切り替え
            if (variation.material && object.material !== variation.material) {
                object.material = variation.material;
            }
            
            lodData.previousLOD = lodData.currentLOD;
            lodData.currentLOD = newLOD;
        }
    }

    /**
     * LODリソースをクリーンアップ
     */
    cleanupLODResources(lodData) {
        // 生成されたLODリソースを破棄
        for (const [level, variation] of Object.entries(lodData.lodVariations)) {
            if (level !== 'high') { // オリジナルは保持
                if (variation.geometry && variation.geometry !== lodData.originalResources.geometry) {
                    variation.geometry.dispose();
                }
                if (variation.material && variation.material !== lodData.originalResources.material) {
                    variation.material.dispose();
                }
            }
        }
    }

    /**
     * LOD統計を取得
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * LOD設定を更新
     */
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
    }

    /**
     * LODレベル設定を更新
     */
    updateLODLevels(newLevels) {
        this.lodLevels = { ...this.lodLevels, ...newLevels };
    }

    /**
     * メモリ使用量を取得
     */
    getMemoryUsage() {
        return {
            geometryCache: this.geometryCache.size,
            textureCache: this.textureCache.size,
            lodObjects: this.lodObjects.size
        };
    }
}

// エクスポート
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LODSystem;
} else if (typeof window !== 'undefined') {
    window.LODSystem = LODSystem;
}