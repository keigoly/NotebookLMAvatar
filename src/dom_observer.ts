/**
 * dom_observer.ts
 * MutationObserver + Debounce実装
 * 
 * NotebookLMはSPAのため、URL遷移ではなくDOM変更を監視
 * パフォーマンス最適化のため500msのDebounce処理を適用
 */

// Debounce時間（ms）
const DEBOUNCE_DELAY = 500;

let observer: MutationObserver | null = null;
let debounceTimer: number | null = null;

/**
 * Debounce付きMutationObserverを開始
 * @param callback DOM変更時に呼び出されるコールバック
 */
export function startObserver(callback: () => void): void {
    // 既存のObserverがあれば停止
    stopObserver();

    // Debounce関数
    const debouncedCallback = () => {
        if (debounceTimer !== null) {
            window.clearTimeout(debounceTimer);
        }
        debounceTimer = window.setTimeout(() => {
            callback();
            debounceTimer = null;
        }, DEBOUNCE_DELAY);
    };

    // MutationObserverの設定
    observer = new MutationObserver((mutations) => {
        // ノートブックリストに関連する変更のみを処理
        const hasRelevantChange = mutations.some((mutation) => {
            // 追加・削除されたノードをチェック
            if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
                return true;
            }
            // 属性変更はhref属性のみ監視
            if (mutation.type === 'attributes' && mutation.attributeName === 'href') {
                return true;
            }
            return false;
        });

        if (hasRelevantChange) {
            debouncedCallback();
        }
    });

    // document.bodyを監視
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['href'],
    });

    // 初回実行
    callback();
}

/**
 * MutationObserverを停止
 */
export function stopObserver(): void {
    if (observer) {
        observer.disconnect();
        observer = null;
    }
    if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
        debounceTimer = null;
    }
}
