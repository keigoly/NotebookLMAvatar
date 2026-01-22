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

// チャット画面で処理済みの要素を追跡
const processedChatIcons = new WeakSet<HTMLElement>();

/**
 * チャット画面内のアイコンを適用
 * URLからノートブックを特定し、.emoji-editable要素にカスタムアイコンを適用
 */
async function applyChatPageIcon(): Promise<void> {
    // ノートブック内ページかどうかを確認（URLに /notebook/ が含まれる）
    const currentUrl = window.location.href;
    if (!currentUrl.includes('/notebook/')) {
        return;
    }

    // .emoji-editable 要素を探す
    const emojiElements = document.querySelectorAll<HTMLElement>('.emoji-editable');
    console.log(`[NotebookLM Avatar] Found ${emojiElements.length} .emoji-editable elements`);

    if (emojiElements.length === 0) {
        return;
    }

    // ノートブック名を取得（ページタイトルまたは特定の要素から）
    const notebookName = await getCurrentNotebookName();
    if (!notebookName) {
        console.log('[NotebookLM Avatar] Could not determine current notebook name');
        return;
    }

    // 設定を取得してノートブック名でマッチング
    const configs = await getAllConfigs();
    console.log('[NotebookLM Avatar] Stored configs:', Object.keys(configs).length, 'entries');
    const found = findConfigByNotebookName(configs, notebookName);

    if (!found?.icon) {
        console.log(`[NotebookLM Avatar] No custom icon configured for: "${notebookName}"`);
        return;
    }

    console.log(`[NotebookLM Avatar] Found matching config for: "${notebookName}"`);


    // 各 .emoji-editable 要素にカスタムアイコンを適用
    for (const emojiElement of emojiElements) {
        // 既に処理済みならスキップ
        if (processedChatIcons.has(emojiElement)) {
            continue;
        }

        // 既にカスタムアイコンがある場合はスキップ
        if (emojiElement.querySelector(`.${PREFIX}-icon`)) {
            processedChatIcons.add(emojiElement);
            continue;
        }

        applyIconToChatElement(emojiElement, found.icon);
        processedChatIcons.add(emojiElement);
    }
}

/**
 * 現在のノートブック名を取得
 */
async function getCurrentNotebookName(): Promise<string | null> {
    // 戦略1: h1要素からノートブック名を取得
    const h1Elements = document.querySelectorAll('h1');
    for (const h1 of h1Elements) {
        const text = h1.textContent?.trim();
        if (text && text.length > 0 && text !== 'NotebookLM') {
            console.log(`[NotebookLM Avatar] Found notebook name from h1: "${text}"`);
            return text;
        }
    }

    // 戦略2: ページタイトルから取得
    const pageTitle = document.title;
    if (pageTitle && pageTitle.includes(' - NotebookLM')) {
        const name = pageTitle.replace(' - NotebookLM', '').trim();
        if (name) {
            console.log(`[NotebookLM Avatar] Found notebook name from title: "${name}"`);
            return name;
        }
    }

    // 戦略3: mat-toolbar内のテキストを取得
    const toolbar = document.querySelector('mat-toolbar');
    if (toolbar) {
        const text = toolbar.textContent?.trim();
        if (text && text.length > 0) {
            // ツールバー内の最初の意味のあるテキストを抽出
            const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            if (lines.length > 0 && lines[0] !== 'NotebookLM') {
                console.log(`[NotebookLM Avatar] Found notebook name from toolbar: "${lines[0]}"`);
                return lines[0];
            }
        }
    }

    return null;
}

/**
 * チャット画面のemoji要素にカスタムアイコンを適用
 * element: .emoji-editable 要素
 */
function applyIconToChatElement(element: HTMLElement, base64: string): void {
    // 既存のカスタムアイコンがあれば何もしない
    if (element.querySelector(`.${PREFIX}-icon`)) {
        return;
    }

    // 元の絵文字のフォントサイズを取得（これがアイコンのサイズになる）
    const computedStyle = window.getComputedStyle(element);
    let fontSize = computedStyle.fontSize || '64px';
    // サイズが小さすぎる場合は大きくする
    const fontSizeNum = parseInt(fontSize, 10);
    if (fontSizeNum < 64) {
        fontSize = '64px';
    }
    console.log(`[NotebookLM Avatar] Emoji element font-size: ${fontSize} (adjusted)`);

    // 元の内容を保存
    const originalContent = element.innerHTML;

    // 元の内容を完全にクリア
    element.innerHTML = '';

    // 非表示の元コンテンツ保存用span
    const originalSpan = document.createElement('span');
    originalSpan.className = `${PREFIX}-original-emoji`;
    originalSpan.innerHTML = originalContent;
    originalSpan.style.display = 'none';
    element.appendChild(originalSpan);

    // カスタムアイコンを作成
    // チャット画面専用のスタイルを適用するため追加クラスを付与
    const customIcon = document.createElement('img');
    customIcon.className = `${PREFIX}-icon ${PREFIX}-chat-icon`;
    customIcon.src = base64;
    customIcon.alt = 'Custom notebook icon';
    customIcon.draggable = false;

    // スタイルを設定（大きく表示して確実に見えるように）
    // CSSの position: absolute を上書きするため !important 相当で設定
    customIcon.style.cssText = `
        width: ${fontSize} !important;
        height: ${fontSize} !important;
        min-width: ${fontSize} !important;
        min-height: ${fontSize} !important;
        object-fit: contain !important;
        display: block !important;
        position: relative !important;
        z-index: 100 !important;
        margin: 0 auto !important;
        top: auto !important;
        left: auto !important;
    `;

    // 親要素もスタイル調整
    element.style.display = 'flex';
    element.style.alignItems = 'center';
    element.style.justifyContent = 'center';

    // クリックイベントをブロック（絵文字ピッカーが開かないように）
    customIcon.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        console.log('[NotebookLM Avatar] Click blocked on custom icon');
    }, true);

    element.appendChild(customIcon);

    // 親要素のクリックもブロック && 表示を確保
    const notebookIcon = element.closest('.notebook-icon') as HTMLElement;
    if (notebookIcon && !notebookIcon.dataset.nlmClickBlocked) {
        notebookIcon.dataset.nlmClickBlocked = 'true';

        // 親要素も調整してカスタムアイコンが確実に見えるように
        notebookIcon.style.overflow = 'visible';
        notebookIcon.style.backgroundImage = 'none';

        notebookIcon.addEventListener('click', (e) => {
            if (element.querySelector(`.${PREFIX}-icon`)) {
                e.preventDefault();
                e.stopPropagation();
            }
        }, true);
    }

    // emoji-editable要素自体も調整
    element.style.overflow = 'visible';
    element.style.backgroundImage = 'none';

    // 元の絵文字（svgやimgの背景）を非表示にするため、追加の処理
    const parentContainer = element.closest('[class*="icon"]') as HTMLElement;
    if (parentContainer && parentContainer !== notebookIcon) {
        const svgs = parentContainer.querySelectorAll('svg:not(.nlm-customizer-icon)');
        svgs.forEach((svg: Element) => {
            (svg as HTMLElement).style.display = 'none';
        });
        const imgs = parentContainer.querySelectorAll('img:not(.nlm-customizer-icon)');
        imgs.forEach((img: Element) => {
            (img as HTMLElement).style.display = 'none';
        });
    }

    console.log(`[NotebookLM Avatar] Applied custom icon inside .emoji-editable (size: ${fontSize})`);
}

/**
 * すべてのカスタムアイコンをリセットしてデフォルトに戻す
 */
function resetAllCustomIcons(): void {
    console.log('[NotebookLM Avatar] Resetting all custom icons...');

    // ノートブック一覧のアイコンをリセット
    const notebooks = findAllNotebookElements();
    for (const notebook of notebooks) {
        const { iconContainer, notebookId } = notebook;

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

        processedNotebooks.delete(notebookId);
    }

    // チャット画面のアイコンもリセット
    const chatIcons = document.querySelectorAll('.emoji-editable');
    chatIcons.forEach((element) => {
        const customIcon = element.querySelector(`.${PREFIX}-icon`);
        if (customIcon) {
            customIcon.remove();
        }

        // 元のコンテンツを復元
        const original = element.querySelector(`.${PREFIX}-original`);
        if (original) {
            (original as HTMLElement).style.display = '';
        }

        // 元のimg要素を復元
        const imgs = element.querySelectorAll('img:not(.nlm-customizer-icon)');
        imgs.forEach((img) => {
            (img as HTMLElement).style.display = '';
        });
    });

    console.log('[NotebookLM Avatar] All custom icons have been reset');
}

/**
 * 拡張機能の有効/無効状態を確認
 */
async function checkEnabledState(): Promise<boolean> {
    return new Promise((resolve) => {
        chrome.storage.local.get('enabled', (result) => {
            const enabled = result.enabled !== false; // デフォルトは有効
            resolve(enabled);
        });
    });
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

    // 有効/無効状態の変更を監視
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local' && changes.enabled) {
            const newValue = changes.enabled.newValue;
            console.log(`[NotebookLM Avatar] Enabled state changed to: ${newValue}`);

            if (newValue === false) {
                // 無効になった場合、すべてのアイコンをリセット
                resetAllCustomIcons();
            } else {
                // 有効になった場合、アイコンを再適用
                processedNotebooks.clear();
                const notebooks = findAllNotebookElements();
                if (notebooks.length > 0) {
                    applyCustomIcons(notebooks);
                    attachHoverListeners(notebooks);
                }
                applyChatPageIcon();
            }
        }
    });

    // DOM監視を開始
    startObserver(async () => {
        // 有効/無効状態を確認
        const enabled = await checkEnabledState();
        if (!enabled) {
            console.log('[NotebookLM Avatar] Extension is disabled, skipping icon application');
            return;
        }

        const notebooks = findAllNotebookElements();

        if (notebooks.length > 0) {
            console.log(`[NotebookLM Avatar] Found ${notebooks.length} notebooks`);

            // カスタムアイコンを適用
            await applyCustomIcons(notebooks);

            // ホバーリスナーを設定
            attachHoverListeners(notebooks);
        }

        // チャット画面内のアイコンも適用
        await applyChatPageIcon();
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

    if (message.action === 'getNotebooks') {
        console.log('[NotebookLM Avatar] Received getNotebooks message from popup');

        const notebooks = findAllNotebookElements();

        if (notebooks.length > 0) {
            const notebookList = notebooks.map(nb => ({
                id: nb.notebookId,
                name: nb.notebookName
            }));
            console.log(`[NotebookLM Avatar] Returning ${notebookList.length} notebooks`);
            sendResponse({ success: true, notebooks: notebookList });
        } else {
            sendResponse({ success: false, message: 'ノートブックが見つかりません', notebooks: [] });
        }

        return true; // 非同期レスポンスを示す
    }
});

// エントリーポイント
main().catch((error) => {
    console.error('[NotebookLM Avatar] Initialization failed:', error);
});

