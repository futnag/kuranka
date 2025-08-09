/**
 * Culling System - 不要なオブジェクトのカリング実装
 */
class CullingSystem {
    constructor() {
        this.frustum = new THREE.Frustum();
        this.cameraMatrix = new THREE.Matrix4();
        
        // カリング統計
        this.stats = {
            totalObjects: 0,
            visibleObjects: 0,
            culledObjects: 0,
            frustumCulled: 0,
            distanceCulled: 0,
            occlusionCulled: 0
        };
        
        // カリング設定
        this.settings = {
            enableFrustumCulling: true,
            enableDistanceCulling: true,
            enableOcclusionCulling: false, // 簡易実装のため初期は無効
            maxRenderDistance: 500,
            nearCullDistance: 1,
            farCullDistance: 1000
        };
        
        this.culledObjects = new Set();
        this.visibleObjects = new Set();
    }

    /**
     * カリングシステムを更新
     */
    update(camera, scene) {
        // フラスタムを更新
        this.updateFrustum(camera);
        
        // 統計をリセット
        this.resetStats();
        
        // シーン内のオブジェクトをカリング
        this.cullScene(scene, camera);
        
        return {
            visible: Array.from(this.visibleObjects),
            culled: Array.from(this.culledObjects),
            stats: this.getStats()
        };
    }

    /**
     * フラスタムを更新
     */
    updateFrustum(camera) {
        this.cameraMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.cameraMatrix);
    }

    /**
     * 統計をリセット
     */
    resetStats() {
        this.stats.totalObjects = 0;
        this.stats.visibleObjects = 0;
        this.stats.culledObjects = 0;
        this.stats.frustumCulled = 0;
        this.stats.distanceCulled = 0;
        this.stats.occlusionCulled = 0;
        
        this.culledObjects.clear();
        this.visibleObjects.clear();
    }

    /**
     * シーン全体をカリング
     */
    cullScene(scene, camera) {
        scene.traverse((object) => {
            if (object.isMesh || object.isSprite || object.isPoints) {
                this.cullObject(object, camera);
            }
        });
    }

    /**
     * 個別オブジェクトをカリング
     */
    cullObject(object, camera) {
        this.stats.totalObjects++;
        
        let shouldCull = false;
        let cullReason = '';
        
        // フラスタムカリング
        if (this.settings.enableFrustumCulling && this.isFrustumCulled(object)) {
            shouldCull = true;
            cullReason = 'frustum';
            this.stats.frustumCulled++;
        }
        
        // 距離カリング
        if (!shouldCull && this.settings.enableDistanceCulling && this.isDistanceCulled(object, camera)) {
            shouldCull = true;
            cullReason = 'distance';
            this.stats.distanceCulled++;
        }
        
        // オクルージョンカリング（簡易実装）
        if (!shouldCull && this.settings.enableOcclusionCulling && this.isOcclusionCulled(object, camera)) {
            shouldCull = true;
            cullReason = 'occlusion';
            this.stats.occlusionCulled++;
        }
        
        // カリング結果を適用
        if (shouldCull) {
            this.cullObjectFromRender(object, cullReason);
            this.culledObjects.add(object);
            this.stats.culledObjects++;
        } else {
            this.showObjectInRender(object);
            this.visibleObjects.add(object);
            this.stats.visibleObjects++;
        }
    }

    /**
     * フラスタムカリング判定
     */
    isFrustumCulled(object) {
        // バウンディングボックスを取得
        if (!object.geometry || !object.geometry.boundingBox) {
            object.geometry?.computeBoundingBox();
        }
        
        if (!object.geometry?.boundingBox) {
            return false; // バウンディングボックスがない場合はカリングしない
        }
        
        // ワールド座標でのバウンディングボックスを計算
        const box = object.geometry.boundingBox.clone();
        box.applyMatrix4(object.matrixWorld);
        
        // フラスタムとの交差判定
        return !this.frustum.intersectsBox(box);
    }

    /**
     * 距離カリング判定
     */
    isDistanceCulled(object, camera) {
        const distance = camera.position.distanceTo(object.position);
        
        // 近すぎる場合のカリング
        if (distance < this.settings.nearCullDistance) {
            return true;
        }
        
        // 遠すぎる場合のカリング
        if (distance > this.settings.farCullDistance) {
            return true;
        }
        
        // オブジェクト固有の最大描画距離
        if (object.userData.maxRenderDistance && distance > object.userData.maxRenderDistance) {
            return true;
        }
        
        return false;
    }

    /**
     * オクルージョンカリング判定（簡易実装）
     */
    isOcclusionCulled(object, camera) {
        // 簡易実装：大きなオブジェクトの後ろにある小さなオブジェクトをカリング
        // 実際のゲームではより高度な実装が必要
        
        if (!object.userData.enableOcclusionCulling) {
            return false;
        }
        
        // レイキャスティングによる簡易オクルージョン判定
        const raycaster = new THREE.Raycaster();
        const direction = new THREE.Vector3().subVectors(object.position, camera.position).normalize();
        raycaster.set(camera.position, direction);
        
        // オブジェクトまでの距離
        const targetDistance = camera.position.distanceTo(object.position);
        
        // レイキャストで遮蔽物を検出
        const intersects = raycaster.intersectObjects(this.visibleObjects, false);
        
        for (const intersect of intersects) {
            if (intersect.object !== object && intersect.distance < targetDistance) {
                // 遮蔽物が存在する場合
                const occluder = intersect.object;
                if (occluder.userData.canOcclude && this.isLargeEnoughToOcclude(occluder, object, camera)) {
                    return true;
                }
            }
        }
        
        return false;
    }

    /**
     * オブジェクトが遮蔽するのに十分な大きさかどうか判定
     */
    isLargeEnoughToOcclude(occluder, target, camera) {
        // 簡易実装：遮蔽物のサイズと距離から判定
        const occluderDistance = camera.position.distanceTo(occluder.position);
        const targetDistance = camera.position.distanceTo(target.position);
        
        if (occluderDistance >= targetDistance) {
            return false; // 遮蔽物がターゲットより遠い
        }
        
        // 遮蔽物の見かけのサイズを計算
        const occluderSize = this.getObjectSize(occluder);
        const targetSize = this.getObjectSize(target);
        
        const occluderApparentSize = occluderSize / occluderDistance;
        const targetApparentSize = targetSize / targetDistance;
        
        return occluderApparentSize > targetApparentSize * 1.2; // 20%のマージン
    }

    /**
     * オブジェクトのサイズを取得
     */
    getObjectSize(object) {
        if (!object.geometry?.boundingBox) {
            object.geometry?.computeBoundingBox();
        }
        
        if (object.geometry?.boundingBox) {
            return object.geometry.boundingBox.getSize(new THREE.Vector3()).length();
        }
        
        return 1; // デフォルトサイズ
    }

    /**
     * オブジェクトをレンダリングから除外
     */
    cullObjectFromRender(object, reason) {
        object.visible = false;
        object.userData.cullReason = reason;
        object.userData.isCulled = true;
    }

    /**
     * オブジェクトをレンダリングに含める
     */
    showObjectInRender(object) {
        object.visible = true;
        object.userData.cullReason = null;
        object.userData.isCulled = false;
    }

    /**
     * カリング統計を取得
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * カリング設定を更新
     */
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
    }

    /**
     * オブジェクトにカリング設定を追加
     */
    setupObjectForCulling(object, options = {}) {
        object.userData.maxRenderDistance = options.maxRenderDistance || this.settings.maxRenderDistance;
        object.userData.enableOcclusionCulling = options.enableOcclusionCulling || false;
        object.userData.canOcclude = options.canOcclude || false;
        object.userData.cullPriority = options.cullPriority || 0; // 高い値ほど優先的にカリング
    }

    /**
     * カリング効率を計算
     */
    getCullingEfficiency() {
        if (this.stats.totalObjects === 0) return 0;
        return (this.stats.culledObjects / this.stats.totalObjects) * 100;
    }
}

// エクスポート
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CullingSystem;
} else if (typeof window !== 'undefined') {
    window.CullingSystem = CullingSystem;
}