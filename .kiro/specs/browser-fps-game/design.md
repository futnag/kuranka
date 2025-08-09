# 設計書

## 概要

Krunker.ioスタイルのブラウザベースFPSゲームを、Three.js（3Dレンダリング）、Socket.io（リアルタイム通信）、Cannon.js（物理エンジン）を使用して開発する。クライアント・サーバーアーキテクチャを採用し、マルチプレイヤーとシングルプレイヤーの両方をサポートする。

## アーキテクチャ

### システム構成

```
┌─────────────────┐    WebSocket    ┌─────────────────┐
│   クライアント    │ ←──────────────→ │    サーバー      │
│   (ブラウザ)     │                 │   (Node.js)     │
│                 │                 │                 │
│ ・Three.js      │                 │ ・Express       │
│ ・Cannon.js     │                 │ ・Socket.io     │
│ ・ゲームロジック │                 │ ・ゲーム状態管理 │
│ ・UI/UX         │                 │ ・AIボット      │
└─────────────────┘                 └─────────────────┘
```

### 技術スタック

**フロントエンド:**
- Three.js: 3Dレンダリング、シーン管理
- Cannon.js: クライアント側物理計算
- HTML5 Canvas: レンダリング表面
- Web Audio API: 音響効果

**バックエンド:**
- Node.js: サーバーランタイム
- Express: Webサーバーフレームワーク
- Socket.io: リアルタイム双方向通信
- 物理エンジン: サーバー側権威的物理計算

## コンポーネントと インターフェース

### クライアント側コンポーネント

#### 1. GameEngine
```javascript
class GameEngine {
  constructor()
  init()
  update(deltaTime)
  render()
  handleInput()
}
```

#### 2. Player
```javascript
class Player {
  constructor(id, position, rotation)
  update(deltaTime)
  move(direction)
  rotate(angles)
  shoot()
  takeDamage(amount)
}
```

#### 3. WeaponSystem
```javascript
class WeaponSystem {
  constructor()
  switchWeapon(weaponId)
  shoot(origin, direction)
  reload()
  getAmmoCount()
}
```

#### 4. NetworkManager
```javascript
class NetworkManager {
  constructor()
  connect()
  sendPlayerUpdate(playerData)
  handleServerUpdate(gameState)
  disconnect()
}
```

#### 5. UIManager
```javascript
class UIManager {
  constructor()
  updateHUD(playerStats)
  showDeathScreen()
  showScoreboard()
  handleMenus()
}
```

### サーバー側コンポーネント

#### 1. GameServer
```javascript
class GameServer {
  constructor()
  start()
  handlePlayerConnection(socket)
  updateGameState()
  broadcastGameState()
}
```

#### 2. GameRoom
```javascript
class GameRoom {
  constructor(id, maxPlayers)
  addPlayer(player)
  removePlayer(playerId)
  update(deltaTime)
  handlePlayerAction(playerId, action)
}
```

#### 3. AIBot
```javascript
class AIBot {
  constructor(id, difficulty)
  update(deltaTime)
  findTarget()
  moveToTarget()
  shoot()
}
```

## データモデル

### Player Data
```javascript
{
  id: string,
  name: string,
  position: { x: number, y: number, z: number },
  rotation: { x: number, y: number, z: number },
  health: number,
  score: number,
  kills: number,
  deaths: number,
  currentWeapon: number,
  ammo: { primary: number, secondary: number, melee: number },
  isAlive: boolean
}
```

### Game State
```javascript
{
  roomId: string,
  players: Player[],
  bots: AIBot[],
  projectiles: Projectile[],
  gameMode: string,
  timeRemaining: number,
  mapData: MapData
}
```

### Weapon Data
```javascript
{
  id: number,
  name: string,
  damage: number,
  fireRate: number,
  range: number,
  accuracy: number,
  ammoCapacity: number,
  reloadTime: number
}
```

## エラーハンドリング

### クライアント側エラー処理

1. **接続エラー**
   - 自動再接続機能
   - ユーザーへの状況通知
   - オフラインモードへの切り替え

2. **レンダリングエラー**
   - WebGL対応チェック
   - フォールバック表示
   - パフォーマンス自動調整

3. **入力エラー**
   - 無効な操作の無視
   - 入力バリデーション
   - デバウンス処理

### サーバー側エラー処理

1. **プレイヤー切断**
   - グレースフル切断処理
   - ゲーム状態の整合性維持
   - 他プレイヤーへの通知

2. **ゲーム状態エラー**
   - 状態検証とロールバック
   - チート検出と対策
   - データ整合性チェック

## テスト戦略

### 単体テスト
- 各コンポーネントの個別機能テスト
- 物理計算の精度テスト
- ネットワーク通信のモックテスト

### 統合テスト
- クライアント・サーバー間通信テスト
- マルチプレイヤー同期テスト
- AIボットの動作テスト

### パフォーマンステスト
- フレームレート測定
- メモリ使用量監視
- ネットワーク遅延テスト
- 同時接続数テスト

### ユーザビリティテスト
- 操作性の確認
- UI/UXの使いやすさ
- 異なるデバイスでの動作確認

## セキュリティ考慮事項

1. **チート対策**
   - サーバー側での権威的検証
   - 移動速度・射撃レートの制限
   - 異常な行動パターンの検出

2. **入力検証**
   - クライアント入力の サニタイゼーション
   - レート制限の実装
   - 不正なデータの拒否

3. **通信セキュリティ**
   - WebSocket接続の暗号化
   - セッション管理
   - CORS設定の適切な構成