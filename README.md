# NotebookLM Avatar

<p align="center">
  <img src="public/icons/icon128.png" alt="NotebookLM Avatar" width="128">
</p>

<p align="center">
  <strong>NotebookLMのノートブックアイコンを自由にカスタマイズ</strong>
</p>

<p align="center">
  <a href="README_EN.md">English</a> | 日本語
</p>

---

## 概要

NotebookLM Avatarは、Google NotebookLMのノートブックアイコンを好きな画像にカスタマイズできるChrome拡張機能です。

## 機能

- 🎨 **カスタムアイコン設定** - ノートブックに好きな画像をアイコンとして設定
- 🔄 **自動取得** - 開いているNotebookLMタブからノートブックを自動で取得
- 🌐 **マルチアカウント対応** - 複数のGoogleアカウントのノートブックを統合管理
- 🌙 **ダークモード対応** - システム設定に合わせた表示
- 🌍 **多言語対応** - 日本語・英語に対応

## インストール

### Chrome ウェブストアから（推奨）
*準備中*

### 開発版をインストール

1. このリポジトリをクローン
   ```bash
   git clone https://github.com/your-repo/notebooklm-customizer.git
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

4. Chromeで `chrome://extensions/` を開く

5. 「デベロッパーモード」を有効化

6. 「パッケージ化されていない拡張機能を読み込む」をクリック

7. `dist` フォルダを選択

## 使い方

### ノートブックを登録する

1. NotebookLMを開く（https://notebooklm.google.com/）
2. ツールバーのNotebookLM Avatarアイコンをクリック
3. 「ノートブックを自動取得」をクリック
4. ノートブック一覧が登録されます

### アイコンを設定する

1. 登録済みのノートブックの「⋮」メニューをクリック
2. 「アイコンを設定」を選択
3. 画像ファイルを選択
4. アイコンが適用されます

### 設定

- **言語設定**: 日本語 / English
- **背景**: デバイスの設定に合わせる / ライト / ダーク

## 開発

```bash
# 開発モード（ファイル変更を監視）
npm run dev

# ビルド
npm run build

# クリーン
npm run clean
```

## ライセンス

MIT License

## 開発者

- [KEIGOLY](https://keigoly.jp/)

## サポート

- [不具合の報告](https://docs.google.com/forms/d/e/1FAIpQLSeapAePqkgo6E8iA2uQGL04HhPGS-aqqlNoQfZj8319jIGqFg/viewform)
- [開発者を支援する（Amazon 欲しいものリスト）](https://www.amazon.co.jp/hz/wishlist/ls/EB28J89CZWVI)
