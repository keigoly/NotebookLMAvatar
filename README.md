# NotebookLM Avatar

Google NotebookLMのノートブックアイコンをカスタマイズできるChrome拡張機能です。

## 機能

- 📷 任意の画像をノートブックのアイコンとして設定
- 💾 設定はローカルに保存され、リロード後も維持
- 🎯 Googleの頻繁なUI更新に強い堅牢なDOM特定ロジック
- 🚀 軽量設計（フレームワーク不使用）

## インストール方法

### 開発版

1. このリポジトリをクローン
   ```bash
   git clone [repository-url]
   cd notebooklm-customizer
   ```

2. 依存関係をインストール
   ```bash
   npm install
   ```

3. ビルド
   ```bash
   npm run build
   ```

4. Chromeに読み込み
   - `chrome://extensions` を開く
   - 「デベロッパーモード」をON
   - 「パッケージ化されていない拡張機能を読み込む」から `dist/` フォルダを選択

## 使い方

1. [NotebookLM](https://notebooklm.google.com) を開く
2. ノートブック一覧が表示された状態で、カスタマイズしたいノートブックにマウスを乗せる
3. 表示される📷ボタンをクリック
4. PC内の画像を選択
5. アイコンが即座に更新されます

## 技術スタック

- **Language:** TypeScript (Strict Mode)
- **Build:** Vite
- **UI:** Vanilla JS / DOM API
- **Storage:** chrome.storage.local
- **Platform:** Chrome Extension Manifest V3

## プライバシー

- 外部サーバーへの通信は一切行いません
- すべてのデータはローカルに保存されます

## ライセンス

MIT License
