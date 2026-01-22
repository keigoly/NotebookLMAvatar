# NotebookLM Avatar

<p align="center">
  <img src="public/icons/icon128.png" alt="NotebookLM Avatar" width="128">
</p>

<p align="center">
  <strong>Customize your NotebookLM notebook icons freely</strong>
</p>

<p align="center">
  English | <a href="README.md">日本語</a>
</p>

---

## Overview

NotebookLM Avatar is a Chrome extension that allows you to customize Google NotebookLM notebook icons with your own images.

## Features

- 🎨 **Custom Icons** - Set your favorite images as notebook icons
- 🔄 **Auto-fetch** - Automatically fetch notebooks from open NotebookLM tabs
- 🌐 **Multi-account Support** - Manage notebooks across multiple Google accounts
- 🌙 **Dark Mode** - Matches your system theme settings
- 🌍 **Multi-language** - Supports English and Japanese

## Installation

### From Chrome Web Store (Recommended)
*Coming soon*

### Install Development Version

1. Clone this repository
   ```bash
   git clone https://github.com/your-repo/notebooklm-customizer.git
   cd notebooklm-customizer
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Build
   ```bash
   npm run build
   ```

4. Open `chrome://extensions/` in Chrome

5. Enable "Developer mode"

6. Click "Load unpacked"

7. Select the `dist` folder

## Usage

### Register Notebooks

1. Open NotebookLM (https://notebooklm.google.com/)
2. Click the NotebookLM Avatar icon in the toolbar
3. Click "Auto-fetch Notebooks"
4. Your notebooks will be registered

### Set Icons

1. Click the "⋮" menu on a registered notebook
2. Select "Set Icon"
3. Choose an image file
4. The icon will be applied

### Settings

- **Language**: English / 日本語
- **Theme**: Use device settings / Light / Dark

## Development

```bash
# Development mode (watch for file changes)
npm run dev

# Build
npm run build

# Clean
npm run clean
```

## License

MIT License

## Developer

- [KEIGOLY](https://keigoly.jp/)

## Support

- [Report a Bug](https://docs.google.com/forms/d/e/1FAIpQLSeapAePqkgo6E8iA2uQGL04HhPGS-aqqlNoQfZj8319jIGqFg/viewform)
- [Support the Developer (Amazon Wish List)](https://www.amazon.co.jp/hz/wishlist/ls/EB28J89CZWVI)
