/**
 * selector_strategy.ts
 * 堅牢なDOM特定ロジック
 * 
 * 【重要】GoogleのUI更新に強いセレクタ戦略
 * - id="project-{UUID}-emoji" 形式のアイコン要素を検出
 * - class="project-button-box-icon" を使用
 * - ノートブックカードからタイトルを抽出
 */

/**
 * 検出されたノートブック要素の情報
 */
export interface NotebookElement {
    /** ノートブックの一意ID（UUIDライクな文字列） */
    notebookId: string;
    /** ノートブックの表示名 */
    notebookName: string;
    /** ノートブックカード/行の親要素 */
    cardElement: HTMLElement;
    /** アイコンが配置されているコンテナ */
    iconContainer: HTMLElement;
    /** ノートブックへのリンク要素（オプション） */
    linkElement: HTMLAnchorElement | null;
}

// project IDを抽出する正規表現
// id="project-{UUID}-emoji" から UUID を抽出
const PROJECT_ID_REGEX = /^project-([A-Za-z0-9-]+)-emoji$/;

// ノートブックIDをhrefから抽出する正規表現
const NOTEBOOK_ID_REGEX = /\/notebook\/([A-Za-z0-9_-]+)/;

/**
 * アイコン要素のIDからプロジェクトIDを抽出
 * @param elementId 要素のID
 * @returns プロジェクトID、見つからない場合はnull
 */
export function extractProjectIdFromElementId(elementId: string): string | null {
    const match = elementId.match(PROJECT_ID_REGEX);
    return match ? match[1] : null;
}

/**
 * href属性からノートブックIDを抽出
 * @param href リンクのhref属性値
 * @returns ノートブックID、見つからない場合はnull
 */
export function extractNotebookId(href: string): string | null {
    const match = href.match(NOTEBOOK_ID_REGEX);
    return match ? match[1] : null;
}

/**
 * ノートブックカード全体を特定する
 * アイコン要素から親を辿ってカード要素を見つける
 * 
 * @param iconElement アイコン要素
 * @returns カード要素
 */
function findCardElement(iconElement: HTMLElement): HTMLElement {
    let current: HTMLElement | null = iconElement;
    let bestCandidate: HTMLElement = iconElement;

    // 最大10階層まで親を辿る
    for (let i = 0; i < 10 && current; i++) {
        // role属性を持つ要素を優先
        const role = current.getAttribute('role');
        if (role === 'listitem' || role === 'article' || role === 'button') {
            return current;
        }

        // クリック可能なリンクを含むかチェック
        const link = current.querySelector('a[href*="/notebook/"]');
        if (link) {
            bestCandidate = current;
        }

        // 複数の子要素を持つ大きな要素はカードの可能性が高い
        if (current.children.length > 2) {
            const rect = current.getBoundingClientRect();
            if (rect.width > 100 && rect.height > 50) {
                bestCandidate = current;
            }
        }

        current = current.parentElement;
    }

    return bestCandidate;
}

/**
 * ノートブック名を抽出する
 * カード要素からタイトルテキストを探す
 * 
 * @param cardElement カード要素
 * @returns ノートブック名
 */
function findNotebookName(cardElement: HTMLElement): string {
    // 除外するテキストのリスト
    const excludeTexts = ['add', 'delete', 'edit', 'more', 'menu', 'close', 'open', 'new', '新規作成'];

    // フィルター関数
    const isValidName = (text: string | undefined | null): text is string => {
        if (!text) return false;
        const trimmed = text.trim().toLowerCase();
        if (trimmed.length < 2) return false;
        if (excludeTexts.includes(trimmed)) return false;
        // 日付形式を除外
        if (/^\d{4}\/\d{2}\/\d{2}/.test(trimmed)) return false;
        // ソース数を除外
        if (/^\d+.*ソース$/.test(trimmed)) return false;
        // 絵文字のみを除外
        if (/^[\u{1F300}-\u{1F9FF}]+$/u.test(trimmed)) return false;
        return true;
    };

    // 戦略1: リンクのaria-labelまたはtitle属性を確認
    const link = cardElement.querySelector('a[href*="/notebook/"]');
    if (link) {
        const ariaLabel = link.getAttribute('aria-label');
        if (isValidName(ariaLabel)) {
            return ariaLabel.trim();
        }

        const title = link.getAttribute('title');
        if (isValidName(title)) {
            return title.trim();
        }
    }

    // 戦略2: h1, h2, h3... やタイトルらしき要素を探す
    const headings = cardElement.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]');
    for (const heading of headings) {
        const text = heading.textContent?.trim();
        if (isValidName(text)) {
            return text;
        }
    }

    // 戦略3: リンク要素内のテキストを取得（子要素のテキストを結合）
    if (link) {
        // リンク内のテキストノードを直接取得
        const linkTextContent = link.textContent?.trim();
        if (isValidName(linkTextContent)) {
            return linkTextContent;
        }
    }

    // 戦略4: カード内の特定のクラス名を持つ要素を探す（一般的なパターン）
    const titleCandidates = cardElement.querySelectorAll('[class*="title"], [class*="name"], [class*="heading"]');
    for (const candidate of titleCandidates) {
        const text = candidate.textContent?.trim();
        if (isValidName(text)) {
            return text;
        }
    }

    // 戦略5: カード内の最も長いテキストノードを取得
    let longestText = '';
    const walker = document.createTreeWalker(
        cardElement,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode: (node) => {
                const text = node.textContent?.trim();
                if (!isValidName(text)) {
                    return NodeFilter.FILTER_REJECT;
                }
                return NodeFilter.FILTER_ACCEPT;
            }
        }
    );

    let node;
    while ((node = walker.nextNode())) {
        const text = node.textContent?.trim() || '';
        if (text.length > longestText.length) {
            longestText = text;
        }
    }

    if (longestText.length > 0) {
        return longestText;
    }

    // フォールバック: 不明
    return 'Unknown Notebook';
}

/**
 * ページ内のすべてのノートブック要素を検出
 * 新しい戦略: project-button-box-icon クラスを持つ要素を探す
 * 
 * @returns 検出されたノートブック要素の配列
 */
export function findAllNotebookElements(): NotebookElement[] {
    const results: NotebookElement[] = [];

    // 戦略1: id="project-*-emoji" 形式の要素を探す
    const iconElements = document.querySelectorAll<HTMLElement>('[id^="project-"][id$="-emoji"]');

    console.log(`[NotebookLM Avatar] Found ${iconElements.length} icon elements with project-*-emoji pattern`);

    for (const iconElement of iconElements) {
        const elementId = iconElement.id;
        const notebookId = extractProjectIdFromElementId(elementId);

        if (!notebookId) {
            console.log(`[NotebookLM Avatar] Could not extract ID from: ${elementId}`);
            continue;
        }

        // 同じIDが既に処理済みの場合はスキップ
        if (results.some((r) => r.notebookId === notebookId)) continue;

        // 新しいアプローチ: id="project-{UUID}-title" または span.project-button-title 要素から直接ノートブック名を取得
        const titleId = `project-${notebookId}-title`;

        // 方法1: document.querySelector でIDとクラスの両方を使用
        let titleElement = document.querySelector<HTMLElement>(`#${CSS.escape(titleId)}`);

        // 方法2: クラス名で検索してIDを確認
        if (!titleElement) {
            const allTitles = document.querySelectorAll<HTMLElement>('span.project-button-title');
            for (const title of allTitles) {
                if (title.id === titleId) {
                    titleElement = title;
                    break;
                }
            }
        }

        // 方法3: document.getElementById
        if (!titleElement) {
            titleElement = document.getElementById(titleId);
        }

        let notebookName = 'Unknown Notebook';

        if (titleElement) {
            const titleText = titleElement.textContent?.trim();
            if (titleText && titleText.length > 0) {
                notebookName = titleText;
                console.log(`[NotebookLM Avatar] Title found for ${notebookId}: "${notebookName}"`);
            }
        } else {
            console.log(`[NotebookLM Avatar] Title element NOT found for: ${titleId}`);
        }

        // カード要素を特定（アイコン要素の親のproject-button要素を探す）
        let cardElement: HTMLElement = iconElement;
        let current: HTMLElement | null = iconElement;

        // project-button または mat-card を探す
        for (let i = 0; i < 10 && current; i++) {
            if (current.tagName.toLowerCase() === 'project-button' ||
                current.classList.contains('project-button-card') ||
                current.tagName.toLowerCase() === 'mat-card') {
                cardElement = current;
                break;
            }
            current = current.parentElement;
        }

        console.log(`[NotebookLM Avatar] Found notebook: ID=${notebookId}, Name="${notebookName}"`);


        results.push({
            notebookId,
            notebookName,
            cardElement,
            iconContainer: iconElement,  // アイコン要素自体がコンテナ
            linkElement: null,  // NotebookLMではリンク要素ではなくボタン要素を使用
        });
    }

    // 戦略2: class="project-button-box-icon" を探す（フォールバック）
    if (results.length === 0) {
        const iconsByClass = document.querySelectorAll<HTMLElement>('.project-button-box-icon');

        console.log(`[NotebookLM Avatar] Fallback: Found ${iconsByClass.length} elements with .project-button-box-icon`);

        for (const iconElement of iconsByClass) {
            const elementId = iconElement.id;
            const notebookId = extractProjectIdFromElementId(elementId) || elementId || `icon-${results.length}`;

            // 同じIDが既に処理済みの場合はスキップ
            if (results.some((r) => r.notebookId === notebookId)) continue;

            // カード要素を特定
            const cardElement = findCardElement(iconElement);

            // ノートブック名を抽出
            const notebookName = findNotebookName(cardElement);

            // リンク要素を探す（オプション）
            const linkElement = cardElement.querySelector<HTMLAnchorElement>('a[href*="/notebook/"]');

            results.push({
                notebookId,
                notebookName,
                cardElement,
                iconContainer: iconElement,
                linkElement,
            });
        }
    }

    return results;
}

/**
 * リンク要素からノートブック名を抽出
 */
function extractNameFromLink(link: HTMLAnchorElement): string | null {
    // 除外するテキスト
    const excludeTexts = ['add', 'delete', 'edit', 'more', 'menu', 'close', 'open', 'new', '新規作成', 'ノートブックを新規作成'];

    const isValidName = (text: string | null | undefined): boolean => {
        if (!text) return false;
        const trimmed = text.trim();
        if (trimmed.length < 2) return false;
        if (excludeTexts.some(ex => trimmed.toLowerCase().includes(ex.toLowerCase()))) return false;
        return true;
    };

    // aria-label属性を確認
    const ariaLabel = link.getAttribute('aria-label');
    if (isValidName(ariaLabel)) {
        return ariaLabel!.trim();
    }

    // title属性を確認
    const title = link.getAttribute('title');
    if (isValidName(title)) {
        return title!.trim();
    }

    // リンク内のテキストを確認
    const textContent = link.textContent?.trim();
    if (isValidName(textContent)) {
        return textContent!;
    }

    // リンクの親要素内でテキストを探す
    const parent = link.parentElement;
    if (parent) {
        const headings = parent.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]');
        for (const heading of headings) {
            const text = heading.textContent?.trim();
            if (isValidName(text)) {
                return text!;
            }
        }
    }

    return null;
}

/**
 * 特定のノートブックIDの要素を検索
 * @param notebookId 検索するノートブックID
 * @returns 見つかった要素、なければnull
 */
export function findNotebookElementById(notebookId: string): NotebookElement | null {
    const all = findAllNotebookElements();
    return all.find((el) => el.notebookId === notebookId) || null;
}

/**
 * ノートブック名で要素を検索
 * @param notebookName 検索するノートブック名
 * @returns 見つかった要素、なければnull
 */
export function findNotebookElementByName(notebookName: string): NotebookElement | null {
    const all = findAllNotebookElements();
    return all.find((el) => el.notebookName === notebookName) || null;
}
