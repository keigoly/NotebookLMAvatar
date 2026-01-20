import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, existsSync } from 'fs';

export default defineConfig({
    build: {
        outDir: 'dist',
        emptyDirBeforeBuild: false,
        rollupOptions: {
            input: {
                content_script: resolve(__dirname, 'src/content_script.ts'),
            },
            output: {
                entryFileNames: '[name].js',
                assetFileNames: '[name].[ext]',
                // 全てのコードを1ファイルにインライン化（コード分割を完全に無効化）
                inlineDynamicImports: true,
                format: 'iife', // Immediately Invoked Function Expression（import不要）
            },
        },
        target: 'esnext',
        minify: false, // デバッグしやすくするため
        cssCodeSplit: true,
    },
    publicDir: 'public',
    plugins: [
        {
            name: 'copy-styles-and-popup',
            closeBundle() {
                // styles.cssをdistにコピー
                const stylesPath = resolve(__dirname, 'src/styles.css');
                const stylesDestPath = resolve(__dirname, 'dist/styles.css');
                if (existsSync(stylesPath)) {
                    copyFileSync(stylesPath, stylesDestPath);
                }

                // popup.htmlをdistにコピー
                const popupHtmlPath = resolve(__dirname, 'src/popup.html');
                const popupHtmlDestPath = resolve(__dirname, 'dist/popup.html');
                if (existsSync(popupHtmlPath)) {
                    copyFileSync(popupHtmlPath, popupHtmlDestPath);
                }

                // popup.cssをdistにコピー
                const popupCssPath = resolve(__dirname, 'src/popup.css');
                const popupCssDestPath = resolve(__dirname, 'dist/popup.css');
                if (existsSync(popupCssPath)) {
                    copyFileSync(popupCssPath, popupCssDestPath);
                }
            },
        },
    ],
});
