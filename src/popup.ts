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
import { t, setLanguage, loadLanguageFromStorage, applyTranslations, Language, getCurrentLanguage } from './i18n';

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
let autoFetchBtn: HTMLButtonElement;
let fetchStatus: HTMLSpanElement;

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
    autoFetchBtn = document.getElementById('autoFetchBtn') as HTMLButtonElement;
    fetchStatus = document.getElementById('fetchStatus') as HTMLSpanElement;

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

    // 言語設定を読み込み、翻訳を適用
    await loadLanguageFromStorage();
    applyTranslations();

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

    // 自動取得ボタン
    autoFetchBtn.addEventListener('click', handleAutoFetch);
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
                const lang = target.value as Language;
                setLanguage(lang);
                await chrome.storage.local.set({ language: lang });
                applyTranslations();
                // 動的に生成されるテキストも更新
                await renderNotebookList();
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
                applyTheme(target.value);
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
    const officialSiteLink = document.getElementById('officialSiteLink');

    bugReportLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://docs.google.com/forms/d/e/1FAIpQLSeapAePqkgo6E8iA2uQGL04HhPGS-aqqlNoQfZj8319jIGqFg/viewform?usp=publish-editor' });
    });

    privacyLink?.addEventListener('click', (e) => {
        e.preventDefault();
        // 言語に応じてプライバシーポリシーのURLを切り替え
        const privacyUrl = getCurrentLanguage() === 'en'
            ? 'https://github.com/keigoly/NotebookLMAvatar/blob/main/PRIVACY_POLICY_EN.md'
            : 'https://github.com/keigoly/NotebookLMAvatar/blob/main/PRIVACY_POLICY.md';
        chrome.tabs.create({ url: privacyUrl });
    });

    sourceLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://github.com/keigoly/NotebookLMAvatar' });
    });

    supportLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://www.amazon.co.jp/hz/wishlist/ls/EB28J89CZWVI?ref_=wl_share' });
    });

    officialSiteLink?.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'https://keigoly.jp/' });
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
        const result = await chrome.storage.local.get(['enabled', 'theme', 'language']);
        const enabled = result.enabled !== false; // デフォルトは有効
        enableToggle.checked = enabled;
        updateToggleDisplay(enabled);

        // テーマを適用
        const theme = result.theme || 'system';
        applyTheme(theme);

        // テーマラジオボタンの状態を復元
        const themeRadio = document.querySelector(`input[name="theme"][value="${theme}"]`) as HTMLInputElement;
        if (themeRadio) {
            themeRadio.checked = true;
        }

        // 言語ラジオボタンの状態を復元
        const language = result.language || 'ja';
        const languageRadio = document.querySelector(`input[name="language"][value="${language}"]`) as HTMLInputElement;
        if (languageRadio) {
            languageRadio.checked = true;
        }
    } catch (error) {
        console.error('Failed to load settings:', error);
        // デフォルト状態を表示
        updateToggleDisplay(true);
        applyTheme('system');
    }
}

/**
 * テーマを適用
 */
function applyTheme(theme: string): void {
    const body = document.body;

    // 既存のテーマクラスを削除
    body.classList.remove('theme-light', 'theme-dark');

    if (theme === 'light') {
        body.classList.add('theme-light');
    } else if (theme === 'dark') {
        body.classList.add('theme-dark');
    } else {
        // system: OSの設定に従う
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) {
            body.classList.add('theme-dark');
        } else {
            body.classList.add('theme-light');
        }
    }
}

/**
 * ノートブックを追加
 */
async function handleAddNotebook(): Promise<void> {
    const notebookName = notebookNameInput.value.trim();

    if (!notebookName) {
        alert(t('enterNotebookName'));
        return;
    }

    if (!selectedFile) {
        alert(t('selectImage'));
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
        fileName.textContent = t('noFileSelected');

        // 一覧を更新
        await renderNotebookList();
    } catch (error) {
        console.error('Failed to add notebook:', error);
        alert(t('errorOccurred'));
    }
}

/**
 * ノートブックを自動取得（すべてのNotebookLMタブから）
 */
async function handleAutoFetch(): Promise<void> {
    // ボタンを無効化
    autoFetchBtn.disabled = true;
    fetchStatus.textContent = t('fetching');
    fetchStatus.className = 'fetch-status';

    try {
        // すべてのNotebookLMタブを検索
        const tabs = await chrome.tabs.query({ url: '*://notebooklm.google.com/*' });

        if (tabs.length === 0) {
            fetchStatus.textContent = t('openNotebookLM');
            fetchStatus.className = 'fetch-status error';
            return;
        }

        console.log(`[NotebookLM Avatar] Found ${tabs.length} NotebookLM tab(s)`);

        // すべてのタブからノートブックを取得
        const allNotebooks: Array<{ id: string; name: string }> = [];

        for (const tab of tabs) {
            if (!tab.id) continue;

            console.log(`[NotebookLM Avatar] Executing script in tab: ${tab.id} (${tab.url})`);

            try {
                // chrome.scripting.executeScriptを使用して直接ページでスクリプトを実行
                const results = await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    func: () => {
                        // ページ内で実行されるスクリプト
                        const notebooks: Array<{ id: string; name: string }> = [];

                        // 「マイ ノートブック」セクションを特定
                        const myProjectsContainer = document.querySelector('.my-projects-container');

                        if (!myProjectsContainer) {
                            console.log('[NotebookLM Avatar] my-projects-container not found');
                            return notebooks;
                        }

                        // マイノートブックセクション内の .project-button-title 要素を検索
                        const titleElements = myProjectsContainer.querySelectorAll<HTMLElement>('.project-button-title');

                        console.log(`[NotebookLM Avatar] Found ${titleElements.length} notebooks in my-projects-container`);

                        for (const titleElement of titleElements) {
                            const titleId = titleElement.id;
                            // project-{UUID}-title からUUIDを抽出
                            const match = titleId.match(/^project-(.+)-title$/);
                            if (!match) continue;

                            // 「ノートブックを新規作成」ボタン内の要素をスキップ
                            const projectButton = titleElement.closest('project-button');
                            if (!projectButton) {
                                console.log(`[NotebookLM Avatar] Skipping: not inside project-button`);
                                continue;
                            }

                            const notebookId = match[1];
                            const notebookName = titleElement.textContent?.trim() || 'Unknown';

                            // 無効なエントリをスキップ
                            const excludeTexts = ['新規作成', 'ノートブックを新規作成', 'New notebook', 'Create new'];
                            if (excludeTexts.some(ex => notebookName.toLowerCase().includes(ex.toLowerCase()))) {
                                continue;
                            }

                            // 重複をスキップ
                            if (notebooks.some(nb => nb.id === notebookId)) continue;

                            notebooks.push({ id: notebookId, name: notebookName });
                        }

                        return notebooks;
                    }
                });

                if (results && results.length > 0 && results[0].result) {
                    const tabNotebooks = results[0].result as Array<{ id: string; name: string }>;
                    console.log(`[NotebookLM Avatar] Found ${tabNotebooks.length} notebooks in tab ${tab.id}`);

                    // 重複を除いて追加（名前ベースで重複判定）
                    for (const notebook of tabNotebooks) {
                        if (!allNotebooks.some(n => n.name === notebook.name)) {
                            allNotebooks.push(notebook);
                        }
                    }
                }
            } catch (tabError) {
                console.warn(`[NotebookLM Avatar] Failed to execute script in tab ${tab.id}:`, tabError);
                // 1つのタブで失敗しても他のタブの処理を続ける
            }
        }

        if (allNotebooks.length === 0) {
            fetchStatus.textContent = t('noNotebooks');
            fetchStatus.className = 'fetch-status error';
            return;
        }

        console.log('[NotebookLM Avatar] Total notebooks found:', allNotebooks);

        // 既存の設定を取得
        const existingConfigs = await getAllConfigs();
        let addedCount = 0;
        let skippedCount = 0;

        // 各ノートブックを保存（アイコンなしで）
        for (const notebook of allNotebooks) {
            // 既に同じ名前で登録されているかチェック
            const alreadyExists = Object.values(existingConfigs).some(
                config => config.name === notebook.name
            );

            if (alreadyExists) {
                skippedCount++;
                continue;
            }

            // ノートブック名をIDとして使用
            const notebookId = `auto_${notebook.name}_${Date.now()}_${addedCount}`;

            // アイコンなし（空文字）で保存（順番をorderとして保存）
            await saveNotebookIcon(notebookId, '', notebook.name, addedCount);
            addedCount++;
        }

        // ステータスを更新
        if (addedCount > 0) {
            const addedText = t('addedItems', { count: addedCount });
            const skippedText = skippedCount > 0 ? ` (${t('skippedItems', { count: skippedCount })})` : '';
            fetchStatus.textContent = addedText + skippedText;
            fetchStatus.className = 'fetch-status success';
        } else {
            fetchStatus.textContent = t('allRegistered', { count: skippedCount });
            fetchStatus.className = 'fetch-status';
        }

        // 一覧を更新
        await renderNotebookList();

    } catch (error) {
        console.error('[NotebookLM Avatar] Failed to auto-fetch notebooks:', error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        fetchStatus.textContent = `${t('errorOccurred')}: ${errorMessage}`;
        fetchStatus.className = 'fetch-status error';
    } finally {
        // ボタンを再有効化
        autoFetchBtn.disabled = false;
    }
}

/**
 * ノートブック一覧を表示
 */
async function renderNotebookList(): Promise<void> {
    const configs = await getAllConfigs();
    const entries = Object.entries(configs);

    if (entries.length === 0) {
        notebookList.innerHTML = `<div class="empty-message">${t('noRegisteredIcons')}</div>`;
        return;
    }

    // orderでソート（orderがないものは最後に、同じorderなら名前順）
    entries.sort((a, b) => {
        const orderA = a[1].order ?? Infinity;
        const orderB = b[1].order ?? Infinity;
        if (orderA !== orderB) return orderA - orderB;
        return (a[1].name || '').localeCompare(b[1].name || '');
    });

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

    // アイコンが設定されているかどうかで表示を変える
    // 未設定時はNotebookLMのデフォルトロゴを表示
    const iconHtml = iconBase64
        ? `<img src="${iconBase64}" alt="Icon" class="notebook-icon">`
        : `<img src="icons/default_notebook.png" alt="Icon" class="notebook-icon notebook-icon-default">`;

    item.innerHTML = `
        ${iconHtml}
        <span class="notebook-name">${escapeHtml(displayName)}</span>
        <div class="menu-container">
            <button class="menu-btn" title="${t('menu')}">⋮</button>
            <div class="dropdown-menu">
                <button class="dropdown-item edit-item">${iconBase64 ? t('changeIcon') : t('setIcon')}</button>
                <button class="dropdown-item delete-item">${t('delete')}</button>
            </div>
        </div>
    `;

    // メニューボタン
    const menuBtn = item.querySelector('.menu-btn') as HTMLButtonElement;
    const dropdownMenu = item.querySelector('.dropdown-menu') as HTMLDivElement;
    const editItem = item.querySelector('.edit-item') as HTMLButtonElement;
    const deleteItem = item.querySelector('.delete-item') as HTMLButtonElement;

    // メニューボタンクリックでドロップダウン表示
    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        // 他のメニューを閉じる
        closeAllDropdowns();
        dropdownMenu.classList.toggle('show');
    });

    // 編集アイテムクリック
    editItem.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownMenu.classList.remove('show');
        showEditModal(notebookId, iconBase64, notebookName);
    });

    // 削除アイテムクリック
    deleteItem.addEventListener('click', async (e) => {
        e.stopPropagation();
        dropdownMenu.classList.remove('show');
        if (confirm(t('confirmDelete'))) {
            await removeNotebookIcon(notebookId);
            await renderNotebookList();
        }
    });

    return item;
}

/**
 * 全てのドロップダウンメニューを閉じる
 */
function closeAllDropdowns(): void {
    const allDropdowns = document.querySelectorAll('.dropdown-menu.show');
    allDropdowns.forEach(dropdown => dropdown.classList.remove('show'));
}

// ドキュメントクリックでドロップダウンを閉じる
document.addEventListener('click', () => {
    closeAllDropdowns();
});

/**
 * 編集モーダルを表示
 */
async function showEditModal(notebookId: string, iconBase64: string, notebookName: string): Promise<void> {
    // 既存のモーダルを削除
    const existingModal = document.querySelector('.modal-overlay');
    if (existingModal) {
        existingModal.remove();
    }

    // 既存の設定からorderを取得
    const configs = await getAllConfigs();
    const currentOrder = configs[notebookId]?.order;

    // notebookNameを表示名として使用
    const displayName = notebookName || notebookId;

    // 表示するアイコン（未設定時はデフォルトロゴ）
    const displayIcon = iconBase64 || 'icons/default_notebook.png';
    const iconClass = iconBase64 ? '' : 'modal-avatar-default';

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
                <img src="${displayIcon}" alt="Icon" class="${iconClass}">
            </div>
            <div class="modal-buttons">
                <button class="modal-btn modal-btn-primary" id="modalChangeBtn">${t('changeImage')}</button>
                <button class="modal-btn modal-btn-danger" id="modalDeleteBtn">${iconBase64 ? t('deleteIcon') : t('cancel')}</button>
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
                // orderを維持して保存
                await saveNotebookIcon(notebookId, base64, notebookName, currentOrder);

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
