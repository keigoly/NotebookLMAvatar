/**
 * storage_helper.ts
 * 画像圧縮・保存ロジック
 * 
 * 機能:
 * - Offscreen Canvasを使用した画像リサイズ
 * - WebP形式でBase64エンコード
 * - chrome.storage.localへの保存・読込
 */

// 最大サイズ（px）
const MAX_ICON_SIZE = 200;

// 保存キー
const STORAGE_KEY = 'notebook_config';

/**
 * 単一ノートブックの設定
 */
export interface NotebookIconConfig {
    icon: string; // Base64 encoded image
    name: string; // ノートブック名（マッチング用）
    order?: number; // 表示順序（小さい方が先）
}

/**
 * ノートブック設定の型定義
 */
export interface NotebookConfig {
    [notebookId: string]: NotebookIconConfig;
}

/**
 * 画像ファイルを圧縮してBase64文字列に変換
 * @param file アップロードされた画像ファイル
 * @returns Base64エンコードされた画像データ
 */
export async function compressImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();

        reader.onload = (e) => {
            img.src = e.target?.result as string;
        };

        reader.onerror = () => reject(new Error('Failed to read file'));

        img.onload = () => {
            // アスペクト比を維持してリサイズ
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_ICON_SIZE) {
                    height = Math.round((height * MAX_ICON_SIZE) / width);
                    width = MAX_ICON_SIZE;
                }
            } else {
                if (height > MAX_ICON_SIZE) {
                    width = Math.round((width * MAX_ICON_SIZE) / height);
                    height = MAX_ICON_SIZE;
                }
            }

            // Canvasでリサイズ
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                reject(new Error('Failed to get canvas context'));
                return;
            }

            ctx.drawImage(img, 0, 0, width, height);

            // WebP形式でエクスポート（フォールバックとしてPNG）
            let dataUrl: string;
            try {
                dataUrl = canvas.toDataURL('image/webp', 0.8);
                // WebPがサポートされていない場合はPNGにフォールバック
                if (!dataUrl.startsWith('data:image/webp')) {
                    dataUrl = canvas.toDataURL('image/png');
                }
            } catch {
                dataUrl = canvas.toDataURL('image/png');
            }

            resolve(dataUrl);
        };

        img.onerror = () => reject(new Error('Failed to load image'));

        reader.readAsDataURL(file);
    });
}

/**
 * 全てのノートブック設定を取得
 */
export async function getAllConfigs(): Promise<NotebookConfig> {
    return new Promise((resolve) => {
        chrome.storage.local.get(STORAGE_KEY, (result) => {
            resolve(result[STORAGE_KEY] || {});
        });
    });
}

/**
 * 特定のノートブックのアイコンを取得
 */
export async function getNotebookIcon(notebookId: string): Promise<string | null> {
    const configs = await getAllConfigs();
    return configs[notebookId]?.icon || null;
}

/**
 * ノートブック名でアイコン設定を検索
 * @param notebookName 検索するノートブック名
 * @returns 見つかった設定（IDとconfig）、なければnull
 */
export async function findConfigByName(notebookName: string): Promise<{ id: string; config: NotebookIconConfig } | null> {
    const configs = await getAllConfigs();

    for (const [id, config] of Object.entries(configs)) {
        if (config.name === notebookName) {
            return { id, config };
        }
    }

    return null;
}

/**
 * ノートブックのカスタムアイコンを保存
 * @param notebookId ノートブックID（ユニークキー）
 * @param base64 Base64エンコードされた画像
 * @param name ノートブック名（マッチング用）
 * @param order 表示順序（省略時は追加されない）
 */
export async function saveNotebookIcon(notebookId: string, base64: string, name: string, order?: number): Promise<void> {
    const configs = await getAllConfigs();
    const configData: NotebookIconConfig = { icon: base64, name };
    if (order !== undefined) {
        configData.order = order;
    }
    configs[notebookId] = configData;

    return new Promise((resolve, reject) => {
        chrome.storage.local.set({ [STORAGE_KEY]: configs }, () => {
            if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
            } else {
                resolve();
            }
        });
    });
}

/**
 * ノートブックのカスタムアイコンを削除
 */
export async function removeNotebookIcon(notebookId: string): Promise<void> {
    const configs = await getAllConfigs();
    delete configs[notebookId];

    return new Promise((resolve, reject) => {
        chrome.storage.local.set({ [STORAGE_KEY]: configs }, () => {
            if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
            } else {
                resolve();
            }
        });
    });
}
