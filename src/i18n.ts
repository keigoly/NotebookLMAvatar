/**
 * i18n.ts
 * 多言語対応モジュール
 * 
 * 対応言語: 日本語(ja), 英語(en)
 */

export type Language = 'ja' | 'en';

interface Translations {
    [key: string]: string;
}

interface TranslationData {
    ja: Translations;
    en: Translations;
}

const translations: TranslationData = {
    ja: {
        // ヘッダー
        status: '状態:',
        settingsTooltip: '設定',

        // 自動取得
        autoFetch: 'ノートブックを自動取得',
        fetching: '取得中...',
        openNotebookLM: 'NotebookLMを開いてください',
        tabNotFound: 'タブが見つかりません',
        scriptFailed: 'スクリプト実行に失敗しました',
        noNotebooks: 'ノートブックが見つかりません',
        addedItems: '{count}件を追加しました',
        skippedItems: '{count}件はスキップ',
        allRegistered: 'すべて登録済みです ({count}件)',

        // 手動追加フォーム
        manualAdd: 'または手動で追加',
        notebookNameLabel: '対象のノートブック名:',
        notebookNamePlaceholder: 'ノートブック名を入力してください',
        selectIconLabel: 'アイコン画像を選択:',
        selectFile: 'ファイルを選択',
        noFileSelected: '選択されていません',
        addSettings: '設定を追加',

        // 登録済みリスト
        registered: '登録済み:',
        refresh: '更新',
        noRegisteredIcons: '登録されたアイコンはありません',

        // 設定画面
        settings: '設定',
        languageSettings: '言語設定',
        background: '背景',
        systemTheme: 'デバイスの設定に合わせる',
        lightTheme: 'ライト',
        darkTheme: 'ダーク',

        // その他・問い合わせ
        otherInquiry: 'その他・問い合わせ',
        bugReport: '不具合の報告',
        bugReportDesc: 'バグ報告や機能要望はこちら',
        privacyPolicy: 'プライバシーポリシー',
        privacyPolicyDesc: '個人情報の取り扱いについて',
        sourceCode: 'ソースコード',
        sourceCodeDesc: 'GitHubでコードを見る',
        supportDev: '開発者を支援する',
        supportDevDesc: 'Amazon 欲しいものリスト',
        officialSite: '開発者のオフィシャルサイト',

        // ドロップダウンメニュー
        setIcon: 'アイコンを設定',
        changeIcon: 'アイコンを変更',
        delete: '削除',
        menu: 'メニュー',

        // モーダル
        changeImage: '画像を変更',
        deleteIcon: 'アイコンを削除',
        cancel: 'キャンセル',
        editIcon: 'アイコンを編集',
        close: '閉じる',

        // エラー・確認
        confirmDelete: 'このアイコンを削除しますか？',
        errorOccurred: 'エラーが発生しました',
        enterNotebookName: 'ノートブック名を入力してください',
        selectImage: '画像ファイルを選択してください',
    },
    en: {
        // Header
        status: 'Status:',
        settingsTooltip: 'Settings',

        // Auto fetch
        autoFetch: 'Auto-fetch Notebooks',
        fetching: 'Fetching...',
        openNotebookLM: 'Please open NotebookLM',
        tabNotFound: 'Tab not found',
        scriptFailed: 'Script execution failed',
        noNotebooks: 'No notebooks found',
        addedItems: 'Added {count} items',
        skippedItems: '{count} skipped',
        allRegistered: 'All registered ({count} items)',

        // Manual add form
        manualAdd: 'or add manually',
        notebookNameLabel: 'Notebook name:',
        notebookNamePlaceholder: 'Enter notebook name',
        selectIconLabel: 'Select icon image:',
        selectFile: 'Choose File',
        noFileSelected: 'No file selected',
        addSettings: 'Add Setting',

        // Registered list
        registered: 'Registered:',
        refresh: 'Refresh',
        noRegisteredIcons: 'No registered icons',

        // Settings screen
        settings: 'Settings',
        languageSettings: 'Language',
        background: 'Theme',
        systemTheme: 'Use device settings',
        lightTheme: 'Light',
        darkTheme: 'Dark',

        // Other & Support
        otherInquiry: 'Other & Support',
        bugReport: 'Report a Bug',
        bugReportDesc: 'Report bugs or request features',
        privacyPolicy: 'Privacy Policy',
        privacyPolicyDesc: 'About handling personal data',
        sourceCode: 'Source Code',
        sourceCodeDesc: 'View code on GitHub',
        supportDev: 'Support the Developer',
        supportDevDesc: 'Amazon Wish List',
        officialSite: 'Developer Official Site',

        // Dropdown menu
        setIcon: 'Set Icon',
        changeIcon: 'Change Icon',
        delete: 'Delete',
        menu: 'Menu',

        // Modal
        changeImage: 'Change Image',
        deleteIcon: 'Delete Icon',
        cancel: 'Cancel',
        editIcon: 'Edit Icon',
        close: 'Close',

        // Error & Confirmation
        confirmDelete: 'Delete this icon?',
        errorOccurred: 'An error occurred',
        enterNotebookName: 'Please enter notebook name',
        selectImage: 'Please select an image file',
    }
};

let currentLanguage: Language = 'ja';

/**
 * 翻訳テキストを取得
 */
export function t(key: string, params?: Record<string, string | number>): string {
    const text = translations[currentLanguage][key] || translations['ja'][key] || key;

    if (params) {
        return text.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
    }

    return text;
}

/**
 * 現在の言語を取得
 */
export function getCurrentLanguage(): Language {
    return currentLanguage;
}

/**
 * 言語を設定
 */
export function setLanguage(lang: Language): void {
    currentLanguage = lang;
}

/**
 * ストレージから言語設定を読み込み
 */
export async function loadLanguageFromStorage(): Promise<Language> {
    return new Promise((resolve) => {
        chrome.storage.local.get('language', (result) => {
            const lang = (result.language === 'en' || result.language === 'ja')
                ? result.language
                : 'ja';
            currentLanguage = lang;
            resolve(lang);
        });
    });
}

/**
 * 言語設定をストレージに保存
 */
export async function saveLanguageToStorage(lang: Language): Promise<void> {
    currentLanguage = lang;
    return new Promise((resolve) => {
        chrome.storage.local.set({ language: lang }, () => {
            resolve();
        });
    });
}

/**
 * data-i18n属性を持つ要素のテキストを更新
 */
export function applyTranslations(): void {
    // data-i18n属性を持つ要素
    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (key) {
            el.textContent = t(key);
        }
    });

    // data-i18n-placeholder属性を持つ要素
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (key && el instanceof HTMLInputElement) {
            el.placeholder = t(key);
        }
    });

    // data-i18n-title属性を持つ要素
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
        const key = el.getAttribute('data-i18n-title');
        if (key) {
            el.setAttribute('title', t(key));
        }
    });
}
