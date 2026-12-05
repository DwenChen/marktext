// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EAGER_TOP_BLOCKS, shouldDeferHeavyRendering } from '../block/scrollPage/viewportRenderer';
import { Muya } from '../muya';
import { MarkdownToState } from '../state/markdownToState';

let muya: Muya | undefined;

function boot(markdown: string) {
    const host = document.createElement('div');
    document.body.appendChild(host);
    muya = new Muya(host, { markdown });
    muya.init({ focus: false });
    return muya;
}

afterEach(() => {
    muya?.destroy();
    muya = undefined;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('viewport heavy-element rendering', () => {
    it('keeps small documents eager and defers heavy documents beyond the eager window', () => {
        const small = new MarkdownToState().generate('Paragraph with $x^2$.\n\nAnother $y^2$.');
        expect(shouldDeferHeavyRendering(small)).toBe(false);

        const heavyMd = Array.from({ length: EAGER_TOP_BLOCKS + 15 }, (_, i) => `Row ${i}: $A_{${i}} = x^{${i}} + y^{${i}}$\n\n`).join('');
        const heavy = new MarkdownToState().generate(heavyMd);
        expect(shouldDeferHeavyRendering(heavy)).toBe(true);
    });

    it('renders the top viewport eagerly, defers offscreen math, and hydrates synchronously on cursor/click', () => {
        const lines = Array.from(
            { length: EAGER_TOP_BLOCKS + 10 },
            (_, i) => `Item ${i}: $\\alpha_{${i}} + \\beta_{${i}}$`,
        ).join('\n\n');
        const editor = boot(lines);

        const paragraphs = editor.domNode.querySelectorAll('.mu-paragraph');
        expect(paragraphs.length).toBe(EAGER_TOP_BLOCKS + 10);

        const firstMath = paragraphs[0].querySelector('.mu-math-render')!;
        expect(firstMath.classList.contains('mu-math-pending')).toBe(false);
        expect(firstMath.querySelector('.katex')).not.toBeNull();
        expect(firstMath.querySelector('.katex-mathml')).toBeNull();

        const lastParagraph = paragraphs[paragraphs.length - 1];
        const deferredMath = lastParagraph.querySelector('.mu-math-render')!;
        expect(deferredMath.classList.contains('mu-math-pending')).toBe(true);
        expect(deferredMath.querySelector('.katex')).toBeNull();

        const lastContent = editor.editor.scrollPage!.lastContentInDescendant()!;
        lastContent.setCursor(0, 0);

        const hydratedMath = lastParagraph.querySelector('.mu-math-render')!;
        expect(hydratedMath.classList.contains('mu-math-pending')).toBe(false);
        expect(hydratedMath.querySelector('.katex')).not.toBeNull();
    });

    it('hydrates deferred math blocks and code blocks when IntersectionObserver reports visibility', () => {
        const callbacks: IntersectionObserverCallback[] = [];
        const observed: Element[] = [];
        vi.stubGlobal('IntersectionObserver', class {
            constructor(cb: IntersectionObserverCallback) {
                callbacks.push(cb);
            }

            observe(el: Element) {
                observed.push(el);
            }

            disconnect() {}
        });
        vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
            cb(0);
            return 1;
        });

        const blocks = [
            ...Array.from({ length: EAGER_TOP_BLOCKS }, (_, i) => `Intro ${i}: $x_{${i}}$`),
            '$$\n\\det(A - \\lambda I) = 0\n$$',
            '```ts\nconst x: number = 1\n```',
        ].join('\n\n');
        const editor = boot(blocks);

        const mathPreview = editor.domNode.querySelector('.mu-math-preview')!;
        expect(mathPreview.classList.contains('mu-math-pending')).toBe(true);
        expect(observed.length).toBeGreaterThanOrEqual(2);

        const entries = observed.map(target => ({
            target,
            isIntersecting: true,
        })) as unknown as IntersectionObserverEntry[];
        callbacks[0](entries, {} as IntersectionObserver);

        expect(mathPreview.classList.contains('mu-math-pending')).toBe(false);
        expect(mathPreview.querySelector('.katex-display')).not.toBeNull();
    });

    it('caps loadMathMap size to prevent unbounded memory growth', () => {
        const editor = boot('$x$');
        const renderer = editor.editor.inlineRenderer.renderer;
        for (let i = 0; i < 2100; i++)
            renderer.renderMathHtml(`x_{${i}}`, false);
        expect(renderer.loadMathMap.size).toBeLessThanOrEqual(2000);
    });
});
