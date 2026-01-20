/**
 * popup.ts
 * NotebookLM Avatar ポップアップUI
 * 
 * 機能:
 * - 登録済みノートブックの一覧表示
 * - 新規ノートブックアイコン登録
 * - アイコンの編集・削除
 */

import { getAllConfigs, saveNotebookIcon, removeNotebookIcon, compressImage, NotebookConfig } from './storage_helper';

// DOM要素
let enableToggle: HTMLInputElement;
let toggleStatus: HTMLSpanElement;
let notebookNameInput: HTMLInputElement;
let fileInput: HTMLInputElement;
let selectFileBtn: HTMLButtonElement;
let fileName: HTMLSpanElement;
let addBtn: HTMLButtonElement;
let refreshBtn: HTMLButtonElement;
let notebookList: HTMLDivElement;

// 設定画面関連のDOM要素
let mainScreen: HTMLDivElement;
let settingsScreen: HTMLDivElement;
let settingsBtn: HTMLButtonElement;
let backBtn: HTMLButtonElement;

// 選択されたファイル
let selectedFile: File | null = null;

/**
 * 初期化
 */
document.addEventListener('DOMContentLoaded', async () => {
    // DOM要素を取得
    enableToggle = document.getElementById('enableToggle') as HTMLInputElement;
    toggleStatus = document.getElementById('toggleStatus') as HTMLSpanElement;
    notebookNameInput = document.getElementById('notebookName') as HTMLInputElement;
    fileInput = document.getElementById('fileInput') as HTMLInputElement;
    selectFileBtn = document.getElementById('selectFileBtn') as HTMLButtonElement;
    fileName = document.getElementById('fileName') as HTMLSpanElement;
    addBtn = document.getElementById('addBtn') as HTMLButtonElement;
    refreshBtn = document.getElementById('refreshBtn') as HTMLButtonElement;
    notebookList = document.getElementById('notebookList') as HTMLDivElement;

    // 設定画面関連のDOM要素を取得
    mainScreen = document.getElementById('mainScreen') as HTMLDivElement;
    settingsScreen = document.getElementById('settingsScreen') as HTMLDivElement;
    settingsBtn = document.getElementById('settingsBtn') as HTMLButtonElement;
    backBtn = document.getElementById('backBtn') as HTMLButtonElement;

    // イベントリスナーを設定
    setupEventListeners();
    setupSettingsListeners();

    // 設定を読み込み
    await loadSettings();

    // ノートブック一覧を表示
    await renderNotebookList();
});

/**
 * イベントリスナーを設定
 */
function setupEventListeners(): void {
    // 有効/無効トグル
    enableToggle.addEventListener('change', async () => {
        const enabled = enableToggle.checked;
        // 即座に表示を更新
        updateToggleDisplay(enabled);
        try {
            await chrome.storage.local.set({ enabled });
        } catch (error) {
            console.error('Failed to save toggle state:', error);
        }
    });

    // ファイル選択ボタン
    selectFileBtn.addEventListener('click', () => {
        fileInput.click();
    });

    // ファイル選択時
    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (file) {
            selectedFile = file;
            fileName.textContent = file.name;
        } else {
            selectedFile = null;
            fileName.textContent = '選択されていません';
        }
    });

    // 追加ボタン
    addBtn.addEventListener('click', handleAddNotebook);

    // 更新ボタン - リストを更新し、NotebookLMタブにもメッセージを送信
    refreshBtn.addEventListener('click', async () => {
        await renderNotebookList();

        // NotebookLMタブにメッセージを送信してアイコンを再適用
        try {
            const tabs = await chrome.tabs.query({ url: '*://notebooklm.google.com/*' });
            for (const tab of tabs) {
                if (tab.id) {
                    chrome.tabs.sendMessage(tab.id, { action: 'refreshIcons' }).catch(() => {
                        // タブが応答しない場合は無視（ページがまだロード中など）
                    });
                }
            }
            console.log(`[NotebookLM Avatar] Sent refresh message to ${tabs.length} tabs`);
        } catch (error) {
            console.log('[NotebookLM Avatar] No NotebookLM tabs found or message failed');
        }
    });
}

/**
 * 設定画面のイベントリスナーを設定
 */
function setupSettingsListeners(): void {
    // 設定ボタン
    settingsBtn.addEventListener('click', () => {
        showSettingsScreen();
    });

    // 戻るボタン
    backBtn.addEventListener('click', () => {
        showMainScreen();
    });

    // アコーディオンヘッダー
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const section = header.parentElement as HTMLElement;
            section.classList.toggle('open');
        });
    });

    // 言語設定
    const languageRadios = document.querySelectorAll('input[name="language"]');
    languageRadios.forEach(radio => {
        radio.addEventListener('change', async (e) => {
            const target = e.target as HTMLInputElement;
            try {
                await chrome.storage.local.set({ language: target.value });
            } catch (error) {
                console.error('Failed to save language setting:', error);
            }
        });
    });

    // テーマ設定
    const themeRadios = document.querySelectorAll('input[name="theme"]');
    themeRadios.forEach(radio => {
        radio.addEventListener('change', async (e) => {
            const target = e.target as HTMLInputElement;
            try {
                await chrome.storage.local.set({ theme: target.value });
            } catch (error) {
                console.error('Failed to save theme setting:', error);
            }
        });
    });

    // リンク設定（外部リンクを開く）
    setupExternalLinks();
}

/**
 * 外部リンクを設定
 */
function setupExternalLinks(): void {
    const bugReportLink = document.getElementById('bugReportLink');
    const privacyLink = document.getElementById('privacyLink');
    const sourceLink = document.getElementById('sourceLink');
    const supportLink = document.getElementById('supportLink');

    // TODO: 実際のURLに置き換える
    bugReportLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://github.com/your-repo/issues' });
    });

    privacyLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://your-site.com/privacy' });
    });

    sourceLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://github.com/your-repo' });
    });

    supportLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://www.amazon.co.jp/hz/wishlist/ls/EB28J89CZWVI?ref_=wl_share' });
    });
}

/**
 * 設定画面を表示
 */
function showSettingsScreen(): void {
    mainScreen.classList.remove('active');
    settingsScreen.classList.add('active');
}

/**
 * メイン画面を表示
 */
function showMainScreen(): void {
    settingsScreen.classList.remove('active');
    mainScreen.classList.add('active');
}

/**
 * トグルの表示を更新
 */
function updateToggleDisplay(enabled: boolean): void {
    toggleStatus.textContent = enabled ? 'ON' : 'OFF';
    toggleStatus.classList.toggle('off', !enabled);
}

/**
 * 設定を読み込み
 */
async function loadSettings(): Promise<void> {
    try {
        const result = await chrome.storage.local.get('enabled');
        const enabled = result.enabled !== false; // デフォルトは有効
        enableToggle.checked = enabled;
        updateToggleDisplay(enabled);
    } catch (error) {
        console.error('Failed to load settings:', error);
        // デフォルト状態を表示
        updateToggleDisplay(true);
    }
}

/**
 * ノートブックを追加
 */
async function handleAddNotebook(): Promise<void> {
    const notebookName = notebookNameInput.value.trim();

    if (!notebookName) {
        alert('ノートブック名を入力してください');
        return;
    }

    if (!selectedFile) {
        alert('画像ファイルを選択してください');
        return;
    }

    try {
        // 画像を圧縮
        const base64 = await compressImage(selectedFile);

        // ノートブック名をIDとして使用（ノートブック名でマッチングするため）
        // タイムスタンプを付けてユニークなIDを作成
        const notebookId = `name_${notebookName}_${Date.now()}`;

        // 保存（nameフィールドにノートブック名を設定）
        await saveNotebookIcon(notebookId, base64, notebookName);

        // フォームをリセット
        notebookNameInput.value = '';
        fileInput.value = '';
        selectedFile = null;
        fileName.textContent = '選択されていません';

        // 一覧を更新
        await renderNotebookList();
    } catch (error) {
        console.error('Failed to add notebook:', error);
        alert('エラーが発生しました');
    }
}

/**
 * ノートブック一覧を表示
 */
async function renderNotebookList(): Promise<void> {
    const configs = await getAllConfigs();
    const entries = Object.entries(configs);

    if (entries.length === 0) {
        notebookList.innerHTML = '<div class="empty-message">登録されたアイコンはありません</div>';
        return;
    }

    notebookList.innerHTML = '';

    for (const [notebookId, config] of entries) {
        const item = createNotebookItem(notebookId, config.icon, config.name);
        notebookList.appendChild(item);
    }
}

/**
 * ノートブックアイテムを作成
 */
function createNotebookItem(notebookId: string, iconBase64: string, notebookName: string): HTMLDivElement {
    const item = document.createElement('div');
    item.className = 'notebook-item';

    // notebookNameを表示名として使用
    const displayName = notebookName || notebookId;

    item.innerHTML = `
        <img src="${iconBase64}" alt="Icon" class="notebook-icon">
        <span class="notebook-name">${escapeHtml(displayName)}</span>
        <button class="delete-btn" title="削除">×</button>
    `;

    // アイテムクリックで編集モーダル表示
    item.addEventListener('click', (e) => {
        if (!(e.target as HTMLElement).classList.contains('delete-btn')) {
            showEditModal(notebookId, iconBase64, notebookName);
        }
    });

    // 削除ボタン
    const deleteBtn = item.querySelector('.delete-btn') as HTMLButtonElement;
    deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (confirm('このアイコンを削除しますか？')) {
            await removeNotebookIcon(notebookId);
            await renderNotebookList();
        }
    });

    return item;
}

/**
 * 編集モーダルを表示
 */
function showEditModal(notebookId: string, iconBase64: string, notebookName: string): void {
    // 既存のモーダルを削除
    const existingModal = document.querySelector('.modal-overlay');
    if (existingModal) {
        existingModal.remove();
    }

    // notebookNameを表示名として使用
    const displayName = notebookName || notebookId;

    // モーダルを作成
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal-container">
            <div class="modal-header">
                <h3 class="modal-title">${escapeHtml(displayName)}</h3>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-avatar">
                <img src="${iconBase64}" alt="Icon">
            </div>
            <div class="modal-buttons">
                <button class="modal-btn modal-btn-primary" id="modalChangeBtn">画像を変更</button>
                <button class="modal-btn modal-btn-danger" id="modalDeleteBtn">アイコンを削除</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // ファイル入力を作成
    const modalFileInput = document.createElement('input');
    modalFileInput.type = 'file';
    modalFileInput.accept = 'image/*';
    modalFileInput.style.display = 'none';
    document.body.appendChild(modalFileInput);

    // イベントリスナー
    const closeBtn = modal.querySelector('.modal-close') as HTMLButtonElement;
    const changeBtn = modal.querySelector('#modalChangeBtn') as HTMLButtonElement;
    const deleteBtn = modal.querySelector('#modalDeleteBtn') as HTMLButtonElement;

    closeBtn.addEventListener('click', () => {
        modal.remove();
        modalFileInput.remove();
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
            modalFileInput.remove();
        }
    });

    changeBtn.addEventListener('click', () => {
        modalFileInput.click();
    });

    modalFileInput.addEventListener('change', async () => {
        const file = modalFileInput.files?.[0];
        if (file) {
            try {
                const base64 = await compressImage(file);
                await saveNotebookIcon(notebookId, base64, notebookName);

                // モーダル内の画像を更新
                const modalImg = modal.querySelector('.modal-avatar img') as HTMLImageElement;
                if (modalImg) {
                    modalImg.src = base64;
                }

                // 一覧を更新
                await renderNotebookList();
            } catch (error) {
                console.error('Failed to update icon:', error);
                alert('エラーが発生しました');
            }
        }
    });

    deleteBtn.addEventListener('click', async () => {
        if (confirm('このアイコンを削除しますか？')) {
            await removeNotebookIcon(notebookId);
            modal.remove();
            modalFileInput.remove();
            await renderNotebookList();
        }
    });
}

/**
 * HTMLエスケープ
 */
function escapeHtml(str: string): string {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
