// scripts/resize-icons.mjs
// アイコン画像をリサイズするスクリプト

import sharp from 'sharp';
import { mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const sourceIcon = process.argv[2];
const outputDir = resolve(__dirname, '../public/icons');

// 出力ディレクトリを作成
if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
}

const sizes = [16, 48, 128];

async function resizeIcons() {
    for (const size of sizes) {
        await sharp(sourceIcon)
            .resize(size, size)
            .png()
            .toFile(resolve(outputDir, `icon${size}.png`));
        console.log(`Created icon${size}.png`);
    }
}

resizeIcons().then(() => {
    console.log('All icons created successfully!');
}).catch((err) => {
    console.error('Error:', err);
    process.exit(1);
});
