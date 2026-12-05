import type { Subscription } from 'rxjs';
import type { Muya } from '../../../muya';
import type { IMathBlockState, TState } from '../../../state/types';
import katex from 'katex';
import { fromEvent } from 'rxjs';
import { CLASS_NAMES } from '../../../config';
import { escapeHTML } from '../../../utils';
import logger from '../../../utils/logger';
import Parent from '../../base/parent';
import 'katex/dist/contrib/mhchem.mjs';

const debug = logger('mathPreview:');

class MathPreview extends Parent {
    private _math: string;
    private _clickSubscription: Subscription | undefined;
    private _deferred = false;

    static override blockName = 'math-preview';

    static create(muya: Muya, state: IMathBlockState) {
        const mathBlock = new MathPreview(muya, state);

        return mathBlock;
    }

    override get path() {
        debug.warn('You can never call `get path` in htmlPreview');
        return [];
    }

    constructor(muya: Muya, { text }: IMathBlockState) {
        super(muya);
        this.tagName = 'div';
        this._math = text;
        this.classList = ['mu-math-preview'];
        this.attributes = {
            spellcheck: 'false',
            contenteditable: 'false',
        };
        this.createDomNode();
        this._attachDOMEvents();
        if (muya.editor?.deferHeavyRender) {
            this._deferred = true;
            this.domNode!.classList.add('mu-math-pending');
        }
        else {
            this.update();
        }
    }

    override getState(): TState {
        debug.warn('You can never call `getState` in mathPreview');
        return {} as TState;
    }

    private _attachDOMEvents() {
        this._clickSubscription = fromEvent(this.domNode!, 'click').subscribe(this.clickHandler.bind(this));
    }

    override dispose() {
        super.dispose();
        this._clickSubscription?.unsubscribe();
    }

    clickHandler(event: Event) {
        event.preventDefault();
        event.stopPropagation();

        const cursorBlock = this.parent!.firstContentInDescendant();
        cursorBlock?.setCursor(0, 0);
    }

    hydrate() {
        if (!this._deferred || this.disposed)
            return;
        this._deferred = false;
        this.domNode?.classList.remove('mu-math-pending');
        this.update();
    }

    update(math = this._math) {
        if (this._math !== math)
            this._math = math;

        this._deferred = false;
        this.domNode?.classList.remove('mu-math-pending');
        const { i18n } = this.muya;

        if (math) {
            const renderer = this.muya.editor?.inlineRenderer?.renderer;
            if (renderer) {
                const { html, isError, errorMessage } = renderer.renderMathHtml(
                    math,
                    true,
                    'math_block',
                );
                if (isError) {
                    const message = errorMessage || i18n.t('Invalid Mathematical Formula');
                    this.domNode!.innerHTML = `<div class="${CLASS_NAMES.MU_MATH_ERROR}">${escapeHTML(message)}</div>`;
                }
                else {
                    this.domNode!.innerHTML = html;
                }
            }
            else {
                try {
                    this.domNode!.innerHTML = katex.renderToString(math, {
                        displayMode: true,
                        output: 'html',
                    });
                }
                catch (err) {
                    const message = err instanceof Error ? err.message : i18n.t('Invalid Mathematical Formula');
                    this.domNode!.innerHTML = `<div class="${CLASS_NAMES.MU_MATH_ERROR}">${escapeHTML(message)}</div>`;
                }
            }
        }
        else {
            this.domNode!.innerHTML = `<div class="${CLASS_NAMES.MU_EMPTY}">&lt; ${i18n.t(
                'Empty Mathematical Formula',
            )} &gt;</div>`;
        }
    }
}

export default MathPreview;
