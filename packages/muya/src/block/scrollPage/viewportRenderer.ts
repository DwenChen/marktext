import type { Muya } from '../../muya';
import type { TContainerState, TState } from '../../state/types';
import type { Nullable } from '../../types';
import type Parent from '../base/parent';
import type TreeNode from '../base/treeNode';
import { CLASS_NAMES } from '../../config';

export type HeavyRenderKind = 'math' | 'math-block' | 'diagram' | 'html-block' | 'code-block';

interface IHydratableBlock extends Parent {
    hydrateHeavyRender?: () => void;
}

interface IDehydrateItem {
    el: HTMLElement;
    width: number;
    height: number;
}

interface IDehydrateCandidate {
    block: Parent;
    items: IDehydrateItem[];
}

const EAGER_TOP_BLOCKS = 25;
const HEAVY_WEIGHT_THRESHOLD = 25;
const HYDRATE_ROOT_MARGIN = '1200px 0px';
const DEHYDRATE_MARGIN_PX = 2400;
const MAX_HYDRATED_MATH_BLOCKS = 60;
const HYDRATE_FRAME_BUDGET_MS = 8;
const DEHYDRATE_DELAY_MS = 300;
const INLINE_MATH_HINT_RE = /\$|\\\(|\\\[|\\\\\(|\\\\\[/g;

/**
 * Estimates whether a parsed state tree has enough heavy blocks or inline math
 * to benefit from viewport-windowed lazy rendering beyond the initial viewport.
 */
export function shouldDeferHeavyRendering(state: readonly TState[]): boolean {
    if (state.length <= EAGER_TOP_BLOCKS)
        return false;

    let weight = 0;
    const walk = (nodes: readonly TState[]) => {
        for (const node of nodes) {
            switch (node.name) {
                case 'diagram':
                    weight += 5;
                    break;
                case 'math-block':
                case 'code-block':
                case 'html-block':
                    weight += 2;
                    break;
                default: {
                    const text = (node as { text?: string }).text;
                    if (text && (text.includes('$') || text.includes('\\(') || text.includes('\\['))) {
                        const hits = text.match(INLINE_MATH_HINT_RE);
                        if (hits)
                            weight += Math.ceil(hits.length / 2);
                    }
                    break;
                }
            }
            if (weight >= HEAVY_WEIGHT_THRESHOLD)
                return;
            const children = (node as TContainerState).children;
            if (Array.isArray(children) && children.length > 0) {
                walk(children);
                if (weight >= HEAVY_WEIGHT_THRESHOLD)
                    return;
            }
        }
    };

    walk(state);
    return weight >= HEAVY_WEIGHT_THRESHOLD;
}

export { EAGER_TOP_BLOCKS };

/**
 * Coordinates IntersectionObserver-driven lazy hydration and far-offscreen
 * dehydration of heavy block subtrees (KaTeX math, Prism code blocks,
 * diagrams, and HTML previews) so large documents stay fast and memory-light.
 */
export class ViewportRenderer {
    private _observer: IntersectionObserver | null = null;
    private _domToTarget = new WeakMap<Element, Parent>();
    private _pendingTargets = new Map<Parent, Set<HeavyRenderKind>>();
    private _hydratedMathBlocks = new Set<Parent>();
    private _hydrateQueue = new Set<Parent>();
    private _rafId: number | null = null;
    private _dehydrateTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(private _muya: Muya) {}

    register(target: Parent, kind: HeavyRenderKind): void {
        if (target.disposed || !target.domNode)
            return;

        let kinds = this._pendingTargets.get(target);
        if (!kinds) {
            kinds = new Set();
            this._pendingTargets.set(target, kinds);
            this._observe(target);
        }
        kinds.add(kind);
    }

    markHydrated(target: Parent, kind: HeavyRenderKind): void {
        const kinds = this._pendingTargets.get(target);
        if (kinds) {
            kinds.delete(kind);
            if (kinds.size === 0)
                this._pendingTargets.delete(target);
        }
        if (kind === 'math')
            this._hydratedMathBlocks.add(target);
    }

    /**
     * Synchronously hydrates the block containing `node` (and its heavy
     * descendants/attachments) so click, cursor, and search operations always
     * interact with live rendered DOM.
     */
    hydrateNode(node: Nullable<TreeNode>): void {
        if (!node || node.disposed)
            return;

        let cur: Nullable<TreeNode> = node;
        while (cur && !cur.isScrollPage) {
            if (cur.isParent() && this._pendingTargets.has(cur))
                this._hydrateTarget(cur);
            cur = cur.parent;
        }
    }

    hydrateRange(startIndex: number, endIndex: number): void {
        const scrollPage = this._muya.editor.scrollPage;
        if (!scrollPage)
            return;
        let idx = 0;
        scrollPage.forEach((child) => {
            if (idx >= startIndex && idx <= endIndex && child.isParent())
                this._hydrateSubtree(child);
            idx++;
        });
    }

    private _hydrateSubtree(root: Parent): void {
        if (this._pendingTargets.has(root))
            this._hydrateTarget(root);
        root.children.forEach((child) => {
            if (child.isParent())
                this._hydrateSubtree(child);
        });
    }

    reset(): void {
        this._observer?.disconnect();
        this._observer = null;
        if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        if (this._dehydrateTimer !== null) {
            clearTimeout(this._dehydrateTimer);
            this._dehydrateTimer = null;
        }
        this._pendingTargets.clear();
        this._hydratedMathBlocks.clear();
        this._hydrateQueue.clear();
    }

    dispose(): void {
        this.reset();
    }

    private _ensureObserver(): IntersectionObserver | null {
        if (this._observer)
            return this._observer;
        if (typeof IntersectionObserver === 'undefined')
            return null;

        this._observer = new IntersectionObserver(
            (entries) => {
                let queued = false;
                for (const entry of entries) {
                    if (!entry.isIntersecting)
                        continue;
                    const target = this._domToTarget.get(entry.target);
                    if (!target || target.disposed || !this._pendingTargets.has(target))
                        continue;
                    this._hydrateQueue.add(target);
                    queued = true;
                }
                if (queued)
                    this._scheduleHydrate();
            },
            {
                root: this._muya.domNode,
                rootMargin: HYDRATE_ROOT_MARGIN,
            },
        );
        return this._observer;
    }

    private _observe(target: Parent): void {
        const observer = this._ensureObserver();
        const dom = target.domNode;
        if (!observer || !dom)
            return;
        this._domToTarget.set(dom, target);
        observer.observe(dom);
    }

    private _scheduleHydrate(): void {
        if (this._rafId !== null)
            return;
        const run = () => {
            this._rafId = null;
            this._flushHydrateQueue();
        };
        if (typeof requestAnimationFrame === 'function')
            this._rafId = requestAnimationFrame(run);
        else
            this._flushHydrateQueue();
    }

    private _flushHydrateQueue(): void {
        const start = performance.now();
        let processed = 0;

        for (const target of this._hydrateQueue) {
            this._hydrateQueue.delete(target);
            if (target.disposed || !this._pendingTargets.has(target))
                continue;

            this._hydrateTarget(target);
            processed++;

            if (processed >= 1 && performance.now() - start >= HYDRATE_FRAME_BUDGET_MS) {
                if (this._hydrateQueue.size > 0)
                    this._scheduleHydrate();
                break;
            }
        }

        if (this._hydrateQueue.size === 0 && this._hydratedMathBlocks.size > MAX_HYDRATED_MATH_BLOCKS)
            this._scheduleDehydrate();
    }

    private _hydrateTarget(target: Parent): void {
        const kinds = this._pendingTargets.get(target);
        if (!kinds)
            return;

        // Snapshot before mutating so each handler can safely update tracking.
        const pendingKinds = [...kinds];
        this._pendingTargets.delete(target);
        this._hydrateQueue.delete(target);

        for (const kind of pendingKinds) {
            if (kind === 'math') {
                this._hydrateInlineMath(target);
                this._hydratedMathBlocks.add(target);
            }
            else {
                (target as IHydratableBlock).hydrateHeavyRender?.();
            }
        }
    }

    private _hydrateInlineMath(target: Parent): void {
        const dom = target.domNode;
        if (!dom)
            return;

        const pendingNodes = dom.querySelectorAll<HTMLElement>(`.${CLASS_NAMES.MU_MATH_RENDER}.mu-math-pending`);
        if (pendingNodes.length === 0)
            return;

        const { renderer } = this._muya.editor.inlineRenderer;
        const { i18n } = this._muya;

        for (const previewEl of pendingNodes) {
            const wrapper = previewEl.parentElement;
            const textEl = wrapper?.querySelector<HTMLElement>(`.${CLASS_NAMES.MU_MATH_TEXT}`);
            const math = textEl?.textContent ?? '';
            const displayMode = wrapper?.classList.contains(CLASS_NAMES.MU_DISPLAY_MATH) ?? false;

            previewEl.style.width = '';
            previewEl.style.height = '';
            previewEl.classList.remove('mu-math-pending');

            const { html, isError, errorMessage } = renderer.renderMathHtml(math, displayMode);
            if (isError) {
                previewEl.classList.add(CLASS_NAMES.MU_MATH_ERROR);
                if (errorMessage)
                    previewEl.setAttribute('title', errorMessage);
                previewEl.textContent = `<${i18n.t('Invalid Mathematical Formula')}>`;
            }
            else {
                previewEl.classList.remove(CLASS_NAMES.MU_MATH_ERROR);
                previewEl.removeAttribute('title');
                previewEl.innerHTML = html;
            }
        }
    }

    private _scheduleDehydrate(): void {
        if (this._dehydrateTimer !== null)
            clearTimeout(this._dehydrateTimer);
        this._dehydrateTimer = setTimeout(() => {
            this._dehydrateTimer = null;
            this._dehydrateFarOffscreen();
        }, DEHYDRATE_DELAY_MS);
    }

    private _collectProtectedBlocks(): Set<Parent> {
        const { activeContentBlock, selection } = this._muya.editor;
        const protectedBlocks = new Set<Parent>();
        for (const content of [activeContentBlock, selection.anchorBlock, selection.focusBlock]) {
            let p: Nullable<Parent> = content?.parent;
            while (p && !p.isScrollPage) {
                protectedBlocks.add(p);
                p = p.parent;
            }
        }
        return protectedBlocks;
    }

    private _measureBlockMath(block: Parent): IDehydrateItem[] {
        const dom = block.domNode;
        if (!dom)
            return [];
        const renderEls = dom.querySelectorAll<HTMLElement>(
            `.${CLASS_NAMES.MU_MATH_RENDER}:not(.mu-math-pending):not(.${CLASS_NAMES.MU_MATH_ERROR})`,
        );
        const items: IDehydrateItem[] = [];
        for (const el of renderEls) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0)
                items.push({ el, width: rect.width, height: rect.height });
        }
        return items;
    }

    private _dehydrateFarOffscreen(): void {
        if (this._hydratedMathBlocks.size <= MAX_HYDRATED_MATH_BLOCKS)
            return;

        const root = this._muya.domNode;
        if (!root?.isConnected)
            return;

        const rootRect = root.getBoundingClientRect();
        const topLimit = rootRect.top - DEHYDRATE_MARGIN_PX;
        const bottomLimit = rootRect.bottom + DEHYDRATE_MARGIN_PX;
        const protectedBlocks = this._collectProtectedBlocks();

        // Phase 1: measure all candidate blocks and math elements before any DOM writes.
        const candidates: IDehydrateCandidate[] = [];
        for (const block of this._hydratedMathBlocks) {
            if (block.disposed || !block.domNode?.isConnected) {
                this._hydratedMathBlocks.delete(block);
                continue;
            }
            if (protectedBlocks.has(block))
                continue;

            const blockRect = block.domNode.getBoundingClientRect();
            if (blockRect.bottom >= topLimit && blockRect.top <= bottomLimit)
                continue;

            const items = this._measureBlockMath(block);
            if (items.length > 0)
                candidates.push({ block, items });
        }

        // Phase 2: replace far-offscreen KaTeX subtrees with size-preserving placeholders.
        for (const { block, items } of candidates) {
            for (const { el, width, height } of items) {
                el.style.width = `${width}px`;
                el.style.height = `${height}px`;
                el.classList.add('mu-math-pending');
                el.textContent = '';
            }
            this._hydratedMathBlocks.delete(block);
            this.register(block, 'math');
        }
    }
}
