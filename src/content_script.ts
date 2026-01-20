/**
 * content_script.ts
 * NotebookLM Avatar メインエントリーポイント
 * 
 * 処理フロー:
 * 1. DOM監視を開始
 * 2. ノートブック要素を検出
 * 3. 保存済みカスタムアイコンを適用
 * 4. ホバーリスナーを設定
 * 5. カスタムアイコンにクリックリスナーを設定
 */

import { startObserver } from './dom_observer';
import { findAllNotebookElements, type NotebookElement } from './selector_strategy';
import { getAllConfigs } from './storage_helper';
import {
    attachHoverListeners,
    setIconUpdatedCallback,
    setIconRemovedCallback,
    attachClickListenerToIcon
} from './ui_overlay';

// CSS クラス名プレフィックス
const PREFIX = 'nlm-customizer';

// 処理済みノートブックIDを追跡
const processedNotebooks = new Set<string>();

/**
 * ノートブック名で設定を検索
 */
function findConfigByNotebookName(
    configs: Record<string, { icon: string; name: string }>,
    notebookName: string
): { id: string; icon: string } | null {
    for (const [id, config] of Object.entries(configs)) {
        if (config.name === notebookName) {
            return { id, icon: config.icon };
        }
    }
    return null;
}

/**
 * カスタムアイコンを適用
 */
async function applyCustomIcons(notebooks: NotebookElement[]): Promise<void> {
    const configs = await getAllConfigs();

    for (const notebook of notebooks) {
        const { notebookId, notebookName, iconContainer } = notebook;

        // まずノートブックIDで検索、見つからなければノートブック名で検索
        let config = configs[notebookId];
        let matchedId = notebookId;

        if (!config?.icon) {
            // ノートブック名でマッチング
            const found = findConfigByNotebookName(configs, notebookName);
            if (found) {
                config = { icon: found.icon, name: notebookName };
                matchedId = found.id;
            }
        }

        if (!config?.icon) continue;

        // 既に適用済みならスキップ
        if (processedNotebooks.has(matchedId)) {
            // ただし、アイコンが更新されている可能性があるのでチェック
            const existingIcon = iconContainer.querySelector(`.${PREFIX}-icon`);
            if (existingIcon) {
                // 既存のアイコンにクリックリスナーを設定
                attachClickListenerToIcon(existingIcon as HTMLElement, matchedId, iconContainer, notebookName);
                continue;
            }
        }

        applyIconToContainer(iconContainer, config.icon, matchedId, notebookName);
    }
}

/**
 * アイコンコンテナにカスタムアイコンを適用
 * NotebookLMの構造: <div class="project-button-box-icon">👍</div>
 */
function applyIconToContainer(
    container: HTMLElement,
    base64: string,
    notebookId: string,
    notebookName?: string
): void {
    // 既存のカスタムアイコンがあれば削除
    const existingIcon = container.querySelector(`.${PREFIX}-icon`);
    if (existingIcon) {
        existingIcon.remove();
    }

    // 元のテキスト（絵文字）を保存して非表示用のスパンで囲む
    // すでにoriginal-emojiがある場合はスキップ
    let originalEmoji = container.querySelector(`.${PREFIX}-original-emoji`);
    if (!originalEmoji && container.childNodes.length > 0) {
        // 元のテキストノードを探す
        const textContent = container.textContent?.trim();
        if (textContent) {
            // 元のコンテンツをスパンで囲んで非表示に
            originalEmoji = document.createElement('span');
            originalEmoji.className = `${PREFIX}-original-emoji`;
            originalEmoji.textContent = textContent;
            (originalEmoji as HTMLElement).style.display = 'none';

            // 元のテキストノードをクリア
            while (container.firstChild) {
                container.removeChild(container.firstChild);
            }
            container.appendChild(originalEmoji);
        }
    } else if (originalEmoji) {
        // 既存のoriginal-emojiを非表示
        (originalEmoji as HTMLElement).style.display = 'none';
    }

    // デフォルトアイコン（img/svg）を非表示にする
    const defaultIcons = container.querySelectorAll('img:not(.nlm-customizer-icon), svg');
    defaultIcons.forEach((icon) => {
        (icon as HTMLElement).style.visibility = 'hidden';
    });

    // カスタムアイコンを作成
    const customIcon = document.createElement('img');
    customIcon.className = `${PREFIX}-icon`;
    customIcon.src = base64;
    customIcon.alt = 'Custom notebook icon';
    customIcon.draggable = false;

    // スタイルを設定（元の絵文字と同じサイズ感になるように）
    customIcon.style.width = '100%';
    customIcon.style.height = '100%';
    customIcon.style.objectFit = 'contain';
    customIcon.style.display = 'block';

    // コンテナに追加
    container.appendChild(customIcon);
    processedNotebooks.add(notebookId);

    console.log(`[NotebookLM Avatar] Applied custom icon to notebook: ${notebookId}`);

    // クリックリスナーを設定
    attachClickListenerToIcon(customIcon, notebookId, container, notebookName);
}

/**
 * アイコン更新時のハンドラ（即座にUIを更新）
 */
function handleIconUpdated(notebookId: string, base64: string): void {
    const notebooks = findAllNotebookElements();
    const notebook = notebooks.find((n) => n.notebookId === notebookId);

    if (notebook) {
        applyIconToContainer(notebook.iconContainer, base64, notebookId);
    }
}

/**
 * アイコン削除時のハンドラ（デフォルトアイコンを復元）
 */
function handleIconRemoved(notebookId: string): void {
    const notebooks = findAllNotebookElements();
    const notebook = notebooks.find((n) => n.notebookId === notebookId);

    if (notebook) {
        const { iconContainer } = notebook;

        // カスタムアイコンを削除
        const customIcon = iconContainer.querySelector(`.${PREFIX}-icon`);
        if (customIcon) {
            customIcon.remove();
        }

        // 元の絵文字を復元
        const originalEmoji = iconContainer.querySelector(`.${PREFIX}-original-emoji`);
        if (originalEmoji) {
            (originalEmoji as HTMLElement).style.display = '';
        }

        // デフォルトアイコン（img/svg）を再表示
        const defaultIcons = iconContainer.querySelectorAll('img:not(.nlm-customizer-icon), svg');
        defaultIcons.forEach((icon) => {
            (icon as HTMLElement).style.visibility = 'visible';
        });

        // 処理済みリストから削除
        processedNotebooks.delete(notebookId);

        console.log(`[NotebookLM Avatar] Removed custom icon from notebook: ${notebookId}`);
    }
}

/**
 * メイン処理
 */
async function main(): Promise<void> {
    console.log('[NotebookLM Avatar] Initializing...');

    // アイコン更新コールバックを設定
    setIconUpdatedCallback(handleIconUpdated);

    // アイコン削除コールバックを設定
    setIconRemovedCallback(handleIconRemoved);

    // DOM監視を開始
    startObserver(async () => {
        const notebooks = findAllNotebookElements();

        if (notebooks.length === 0) return;

        console.log(`[NotebookLM Avatar] Found ${notebooks.length} notebooks`);

        // カスタムアイコンを適用
        await applyCustomIcons(notebooks);

        // ホバーリスナーを設定
        attachHoverListeners(notebooks);
    });
}

/**
 * ポップアップからのメッセージを受信
 */
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.action === 'refreshIcons') {
        console.log('[NotebookLM Avatar] Received refreshIcons message from popup');

        // 処理済みリストをクリアして再適用
        processedNotebooks.clear();

        const notebooks = findAllNotebookElements();
        if (notebooks.length > 0) {
            applyCustomIcons(notebooks).then(() => {
                attachHoverListeners(notebooks);
                sendResponse({ success: true, count: notebooks.length });
            });
        } else {
            sendResponse({ success: false, message: 'No notebooks found' });
        }

        return true; // 非同期レスポンスを示す
    }
});

// エントリーポイント
main().catch((error) => {
    console.error('[NotebookLM Avatar] Initialization failed:', error);
});

