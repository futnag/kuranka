# Browser FPS Game

Krunker.ioスタイルのブラウザベースFPSゲーム

## プロジェクト構造

```
browser-fps-game/
├── client/          # クライアント側コード
├── server/          # サーバー側コード
├── shared/          # 共有コード
├── dist/            # ビルド出力
└── node_modules/    # 依存関係
```

## 技術スタック

- **フロントエンド**: Three.js, Cannon.js
- **バックエンド**: Node.js, Express, Socket.io
- **ビルドツール**: Webpack, Babel
- **テスト**: Jest

## セットアップ

1. 依存関係のインストール:
```bash
npm install
```

2. 開発サーバーの起動:
```bash
npm run dev
```

3. プロダクションビルド:
```bash
npm run build
npm start
```

## 開発コマンド

- `npm run dev` - 開発サーバー起動（クライアント + サーバー）
- `npm run dev:client` - クライアント開発サーバーのみ
- `npm run dev:server` - サーバー開発サーバーのみ
- `npm run build` - プロダクションビルド
- `npm test` - テスト実行

## ポート

- クライアント開発サーバー: http://localhost:3000
- サーバー: http://localhost:8080