/**
 * ui_overlay.ts
 * 編集ボタンUIオーバーレイ
 * 
 * 機能:
 * - ホバー時に編集ボタンを表示
 * - ファイル選択ダイアログの起動
 * - 画像選択後の処理ハンドラ
 * - クリック時の編集モーダル表示
 */

import type { NotebookElement } from './selector_strategy';
import { compressImage, saveNotebookIcon, getNotebookIcon, removeNotebookIcon, getAllConfigs } from './storage_helper';

// CSS クラス名プレフィックス（衝突回避）
const PREFIX = 'nlm-customizer';

// 編集ボタンのHTML
const EDIT_BUTTON_ICON = '📷';

// 現在表示中の編集ボタン
let currentEditButton: HTMLButtonElement | null = null;

// ファイル入力要素（再利用）
let fileInput: HTMLInputElement | null = null;

// 現在選択中のノートブック
let currentNotebookId: string | null = null;

// 現在選択中のノートブック名
let currentNotebookName: string | null = null;

// 編集モーダル関連
let editModal: HTMLDivElement | null = null;
let currentModalNotebookId: string | null = null;
let currentModalNotebookName: string | null = null;
let currentModalIconContainer: HTMLElement | null = null;

// アイコン更新コールバック
let onIconUpdated: ((notebookId: string, base64: string) => void) | null = null;

// アイコン削除コールバック
let onIconRemoved: ((notebookId: string) => void) | null = null;

/**
 * アイコン更新時のコールバックを設定
 */
export function setIconUpdatedCallback(
    callback: (notebookId: string, base64: string) => void
): void {
    onIconUpdated = callback;
}

/**
 * アイコン削除時のコールバックを設定
 */
export function setIconRemovedCallback(
    callback: (notebookId: string) => void
): void {
    onIconRemoved = callback;
}

/**
 * ファイル入力要素を作成・取得
 */
function getFileInput(): HTMLInputElement {
    if (!fileInput) {
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.style.display = 'none';
        document.body.appendChild(fileInput);

        fileInput.addEventListener('change', handleFileSelect);
    }
    return fileInput;
}

/**
 * ファイル選択時のハンドラ
 */
async function handleFileSelect(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    // モーダルからの選択を優先
    const notebookId = currentModalNotebookId || currentNotebookId;
    let notebookName = currentModalNotebookName || currentNotebookName;

    if (!file || !notebookId) return;

    try {
        // ノートブック名がない場合は既存の設定から取得
        if (!notebookName) {
            const configs = await getAllConfigs();
            notebookName = configs[notebookId]?.name || notebookId;
        }

        // 画像を圧縮
        const base64 = await compressImage(file);

        // 保存
        await saveNotebookIcon(notebookId, base64, notebookName);

        // コールバック呼び出し（即座にUIを更新）
        if (onIconUpdated) {
            onIconUpdated(notebookId, base64);
        }

        // モーダル内のアバター画像を更新
        if (editModal) {
            const avatarContainer = editModal.querySelector(`.${PREFIX}-modal-avatar`);
            if (avatarContainer) {
                avatarContainer.innerHTML = `<img src="${base64}" alt="Custom icon">`;
            }
        }
    } catch (error) {
        console.error('[NotebookLM Avatar] Failed to process image:', error);
    }

    // 入力をリセット（同じファイルを再選択可能に）
    input.value = '';
}

/**
 * 編集ボタンを作成
 */
function createEditButton(): HTMLButtonElement {
    const button = document.createElement('button');
    button.className = `${PREFIX}-edit-btn`;
    button.textContent = EDIT_BUTTON_ICON;
    button.title = 'Change icon';
    button.setAttribute('aria-label', 'Change notebook icon');

    button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        getFileInput().click();
    });

    return button;
}

/**
 * 編集ボタンを表示
 */
function showEditButton(iconContainer: HTMLElement, notebookId: string, notebookName: string): void {
    // 既存のボタンがあれば削除
    hideEditButton();

    currentNotebookId = notebookId;
    currentNotebookName = notebookName;

    // ボタンを作成
    currentEditButton = createEditButton();

    // アイコンコンテナを相対位置に設定（必要な場合）
    const containerStyle = window.getComputedStyle(iconContainer);
    if (containerStyle.position === 'static') {
        iconContainer.style.position = 'relative';
    }

    // ボタンを追加
    iconContainer.appendChild(currentEditButton);
}

/**
 * 編集ボタンを非表示
 */
function hideEditButton(): void {
    if (currentEditButton && currentEditButton.parentElement) {
        currentEditButton.parentElement.removeChild(currentEditButton);
    }
    currentEditButton = null;
    currentNotebookId = null;
    currentNotebookName = null;
}

/**
 * 編集モーダルを作成・表示
 */
async function showEditModal(notebookId: string, iconContainer: HTMLElement, notebookName?: string): Promise<void> {
    // 既存のモーダルがあれば閉じる
    hideEditModal();

    currentModalNotebookId = notebookId;
    currentModalIconContainer = iconContainer;

    // ノートブック名を設定（渡されない場合はストレージから取得）
    if (notebookName) {
        currentModalNotebookName = notebookName;
    } else {
        const configs = await getAllConfigs();
        currentModalNotebookName = configs[notebookId]?.name || notebookId;
    }

    // 現在のアイコンを取得
    const currentIcon = await getNotebookIcon(notebookId);

    // オーバーレイを作成
    editModal = document.createElement('div');
    editModal.className = `${PREFIX}-modal-overlay`;

    // モーダルコンテナ
    const container = document.createElement('div');
    container.className = `${PREFIX}-modal-container`;

    // ヘッダー
    const header = document.createElement('div');
    header.className = `${PREFIX}-modal-header`;
    header.innerHTML = `
        <h3 class="${PREFIX}-modal-title">アイコンを編集</h3>
        <button class="${PREFIX}-modal-close" aria-label="閉じる">&times;</button>
    `;

    // アバター表示
    const avatarContainer = document.createElement('div');
    avatarContainer.className = `${PREFIX}-modal-avatar`;
    if (currentIcon) {
        avatarContainer.innerHTML = `<img src="${currentIcon}" alt="Custom icon">`;
    } else {
        avatarContainer.innerHTML = `<div class="${PREFIX}-modal-avatar-placeholder">📓</div>`;
    }

    // ボタン
    const buttonsContainer = document.createElement('div');
    buttonsContainer.className = `${PREFIX}-modal-buttons`;

    const changeBtn = document.createElement('button');
    changeBtn.className = `${PREFIX}-modal-btn ${PREFIX}-modal-btn-primary`;
    changeBtn.textContent = '画像を変更';

    const removeBtn = document.createElement('button');
    removeBtn.className = `${PREFIX}-modal-btn ${PREFIX}-modal-btn-danger`;
    removeBtn.textContent = 'アイコンを削除';
    removeBtn.style.display = currentIcon ? 'block' : 'none';

    buttonsContainer.appendChild(changeBtn);
    buttonsContainer.appendChild(removeBtn);

    // 組み立て
    container.appendChild(header);
    container.appendChild(avatarContainer);
    container.appendChild(buttonsContainer);
    editModal.appendChild(container);
    document.body.appendChild(editModal);

    // イベントリスナー
    // 閉じるボタン
    const closeBtn = header.querySelector(`.${PREFIX}-modal-close`);
    closeBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hideEditModal();
    });

    // オーバーレイクリックで閉じる
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            hideEditModal();
        }
    });

    // 変更ボタン
    changeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        getFileInput().click();
    });

    // 削除ボタン
    removeBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await handleRemoveIcon();
    });

    // ESCキーで閉じる
    document.addEventListener('keydown', handleEscKey);
}

/**
 * ESCキーハンドラ
 */
function handleEscKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
        hideEditModal();
    }
}

/**
 * 編集モーダルを閉じる
 */
function hideEditModal(): void {
    if (editModal && editModal.parentElement) {
        editModal.parentElement.removeChild(editModal);
    }
    editModal = null;
    currentModalNotebookId = null;
    currentModalNotebookName = null;
    currentModalIconContainer = null;
    document.removeEventListener('keydown', handleEscKey);
}

/**
 * カスタムアイコンを削除
 */
async function handleRemoveIcon(): Promise<void> {
    if (!currentModalNotebookId || !currentModalIconContainer) return;

    try {
        // ストレージから削除
        await removeNotebookIcon(currentModalNotebookId);

        // コールバック呼び出し
        if (onIconRemoved) {
            onIconRemoved(currentModalNotebookId);
        }

        // モーダルを閉じる
        hideEditModal();
    } catch (error) {
        console.error('[NotebookLM Avatar] Failed to remove icon:', error);
    }
}

/**
 * ノートブック要素にホバーリスナーを設定
 */
export function attachHoverListeners(notebooks: NotebookElement[]): void {
    for (const notebook of notebooks) {
        const { cardElement, iconContainer, notebookId, notebookName } = notebook;

        // 既にリスナーが設定済みならスキップ
        if (cardElement.dataset.nlmCustomizerAttached === 'true') continue;
        cardElement.dataset.nlmCustomizerAttached = 'true';

        // カードクラスを追加（CSS用）
        iconContainer.classList.add(`${PREFIX}-icon-container`);

        // マウスイベントハンドラ
        cardElement.addEventListener('mouseenter', () => {
            showEditButton(iconContainer, notebookId, notebookName);
        });

        cardElement.addEventListener('mouseleave', (e) => {
            // 子要素への移動では非表示にしない
            const relatedTarget = e.relatedTarget as Node | null;
            if (relatedTarget && cardElement.contains(relatedTarget)) return;
            hideEditButton();
        });
    }
}

/**
 * カスタムアイコンにクリックリスナーを設定
 */
export function attachClickListenerToIcon(
    iconElement: HTMLElement,
    notebookId: string,
    iconContainer: HTMLElement,
    notebookName?: string
): void {
    // 既にリスナーが設定済みならスキップ
    if (iconElement.dataset.nlmCustomizerClickAttached === 'true') return;
    iconElement.dataset.nlmCustomizerClickAttached = 'true';

    // クリック可能なスタイルを追加
    iconElement.classList.add(`${PREFIX}-icon-clickable`);
    iconElement.style.pointerEvents = 'auto';

    iconElement.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await showEditModal(notebookId, iconContainer, notebookName);
    });
}

/**
 * すべてのリスナーをクリーンアップ
 */
export function cleanupListeners(): void {
    hideEditButton();
    hideEditModal();
    if (fileInput && fileInput.parentElement) {
        fileInput.parentElement.removeChild(fileInput);
        fileInput = null;
    }
}
