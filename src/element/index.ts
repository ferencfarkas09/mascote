import { errorText, isMovingOn, listErrors } from '../core/errors';
import { randomCharacter } from '../core/figures';
import { liveMessages, messagesIn, pickMessage } from '../core/messages';
import { createPeek, toInterval } from '../core/peek';
import type { Peek } from '../core/peek';
import { DEFAULTS, withDefaults } from '../core/props';
import type { CommonProps } from '../core/props';
import { renderMascote } from '../core/svg';
import { textsFor } from '../core/templates';
import type { FormErrors, Look, Message, Mood, TimedMessage } from '../core/types';
import { firstTarget, labelOf, layerParent, placeAt, revealField, watchField, whenLeft } from '../dom/fields';
import type { FieldTarget, Placement } from '../dom/fields';
import { followPointer, tilt } from '../dom/pointer';
import { CSS, prefersReducedMotion } from '../dom/styles';

export * from '../core';

/** Everything the element accepts, as properties or as attributes in kebab-case. */
export interface MascoteElementProps extends Omit<CommonProps, 'onDismiss'> {
  /** The eyes follow the pointer. */
  follow?: boolean;
  placement?: Placement;
}

type Name = keyof MascoteElementProps;
type Settings = MascoteElementProps & Required<Pick<CommonProps, keyof typeof DEFAULTS>>;

const text = (value: string) => value;
const flag = (value: string) => value !== 'false';
const json = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
};
const READ: Record<Name, (value: string) => unknown> = {
  character: text, color: text, accent: text, variant: text, mood: text, mode: text, message: text, locale: text, bubbleColor: text, bubbleTextColor: text,
  position: text, placement: text, size: Number, delay: Number, duration: Number, enabled: flag, animated: flag, follow: flag, messages: json, errors: json,
  frequency: (value) => (Number.isNaN(Number(value)) ? value : Number(value)),
};
const NAMES = Object.keys(READ) as Name[];
const toAttribute = (name: string) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
const BY_ATTRIBUTE = new Map(NAMES.map((name) => [toAttribute(name), name]));

const HOST = ':host{display:inline-block}:host([mode=peek]),:host([mode=form]){display:contents}:host([hidden]){display:none}';
const CLOSE = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 4L16 16M16 4L4 16"/></svg>';

// On the server there is no HTMLElement; the import still has to work there.
const Base = typeof HTMLElement === 'undefined' ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

/**
 * `<mascote-figure>`: the same figure without a framework. Fires `dismiss` when the user closes it.
 */
export class MascoteElement extends Base {
  static observedAttributes = [...BY_ATTRIBUTE.keys()];

  #props: MascoteElementProps = {};
  #root?: ShadowRoot;
  #cleanup: (() => void)[] = [];
  #queued = false;
  #random = '';

  attributeChangedCallback(attribute: string, _before: string | null, value: string | null) {
    const name = BY_ATTRIBUTE.get(attribute)!;
    this.#set(name, value === null ? undefined : READ[name](value));
  }

  connectedCallback() {
    // Properties set before the element was defined are plain fields that hide the accessors.
    for (const name of NAMES) {
      if (Object.prototype.hasOwnProperty.call(this, name)) {
        const value = (this as unknown as Record<Name, unknown>)[name];
        delete (this as unknown as Record<Name, unknown>)[name];
        this.#set(name, value);
      }
    }
    this.#root ??= this.attachShadow({ mode: 'open' });
    this.#update();
  }

  disconnectedCallback() {
    this.#stop();
  }

  /** @internal */
  read(name: Name): unknown {
    return this.#props[name];
  }

  /** @internal */
  write(name: Name, value: unknown) {
    this.#set(name, value);
  }

  #set(name: Name, value: unknown) {
    if (Object.is(this.#props[name], value)) return;
    this.#props = { ...this.#props, [name]: value };
    if (this.#queued) return;
    this.#queued = true;
    queueMicrotask(() => {
      this.#queued = false;
      if (this.isConnected) this.#update();
    });
  }

  #stop() {
    for (const stop of this.#cleanup.splice(0)) stop();
  }

  #update() {
    this.#stop();
    const settings: Settings = withDefaults(DEFAULTS, this.#props);
    const box = document.createElement('div');
    box.style.setProperty('--mascote-bubble', settings.bubbleColor);
    box.style.setProperty('--mascote-bubble-text', settings.bubbleTextColor);
    box.style.setProperty('--mascote-size', `${settings.size}px`);
    const style = document.createElement('style');
    style.textContent = HOST + CSS;
    this.#root!.replaceChildren(style, box);
    if (!settings.enabled) return;
    box.setAttribute('role', settings.mode === 'inline' ? 'group' : 'status');
    if (settings.mode === 'peek') this.#peek(box, settings);
    else if (settings.mode === 'form') this.#form(box, settings);
    else this.#inline(box, settings);
  }

  #inline(box: HTMLElement, settings: Settings) {
    box.className = settings.animated ? 'mascote mascote-moving' : 'mascote';
    const texts = messagesIn(settings.messages, settings.locale) ?? [];
    const talks = settings.message === undefined && texts.length > 0;
    let said = talks ? pickMessage(texts) : undefined;
    const show = () => {
      const line = settings.message ?? said?.text;
      const mood = said && settings.mood === 'idle' ? (said.mood ?? 'wave') : settings.mood;
      const next = talks ? () => { said = pickMessage(texts, new Date(), said?.text); show(); } : undefined;
      box.replaceChildren(...(line ? [this.#bubble(line, settings)] : []), this.#figure(settings, mood, next));
    };
    show();
    if (!talks) return;
    const timer = setInterval(() => {
      const live = liveMessages(texts);
      if (live.some((item) => item.text === said?.text)) return;
      said = pickMessage(live);
      show();
    }, 60_000);
    this.#cleanup.push(() => clearInterval(timer));
  }

  #peek(box: HTMLElement, settings: Settings) {
    box.className = `mascote-peek mascote-${settings.position}${settings.animated ? ' mascote-moving' : ''}`;
    box.style.zIndex = '1000';
    const own = textsFor(settings.locale);
    const texts: readonly Message[] = settings.message !== undefined ? [settings.message] : (messagesIn(settings.messages, settings.locale) ?? [...own.greetings, ...own.cheers]);
    let last: string | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (message: TimedMessage | null) => {
      clearTimeout(timer);
      if (!message) {
        box.firstElementChild?.classList.add('mascote-leaving');
        timer = setTimeout(() => box.replaceChildren(), settings.animated && !prefersReducedMotion() ? 300 : 0);
        return;
      }
      last = message.text;
      const refocus = box.contains(this.#root!.activeElement);
      const mood = message.mood ?? (settings.mood === 'idle' ? 'wave' : settings.mood);
      const visit = box.firstElementChild ?? document.createElement('div');
      visit.className = 'mascote-visit';
      visit.replaceChildren(this.#bubble(message.text, settings, () => peek.dismiss()), this.#figure(settings, mood, () => peek.next()));
      if (!visit.isConnected) box.replaceChildren(visit);
      if (refocus) visit.querySelector<HTMLElement>('.mascote-button')?.focus();
    };
    const peek: Peek = createPeek({
      delay: settings.delay,
      duration: settings.duration,
      interval: toInterval(settings.frequency),
      isActive: () => !document.hidden,
      getMessage: () => pickMessage(texts, new Date(), last),
      onChange: show,
    });
    box.onpointerenter = () => peek.hold(true);
    box.onpointerleave = () => peek.hold(false);
    peek.start();
    this.#cleanup.push(() => {
      peek.stop();
      clearTimeout(timer);
    });
  }

  #previous: FieldTarget | undefined;
  /** Closed by the user: stays away until all errors are gone. */
  #dismissed = false;

  #form(box: HTMLElement, settings: Settings) {
    box.className = settings.animated ? 'mascote-form mascote-moving' : 'mascote-form';
    box.style.zIndex = '1000';
    const list = listErrors(settings.errors as FormErrors | undefined);
    const target = firstTarget(list, document);
    const before = this.#previous;
    if (before && isMovingOn(before.error, target?.error, list)) {
      // Someone may still be typing in the field that is right by now. Moving on would cover it.
      const stop = whenLeft(before.element, () => queueMicrotask(() => this.isConnected && this.#update()));
      if (stop) return void this.#cleanup.push(stop);
    }
    this.#previous = target;
    const fixed = !target && !list.length && before && !this.#dismissed;
    if (!list.length) this.#dismissed = false;
    const shown = target ?? (fixed ? before : undefined);
    if (!shown || this.#dismissed) return;
    const own = textsFor(settings.locale);
    const line = target ? errorText(target.error, labelOf(target.element, target.error.name), settings.locale) : own.form.fixed[0]!;
    if (target && !before) revealField(target.element, settings.size, settings.animated && !prefersReducedMotion());

    const spot = document.createElement('div');
    const close = () => {
      this.#dismissed = true;
      box.replaceChildren();
    };
    spot.append(this.#bubble(line, settings, close), this.#figure(settings, fixed ? 'happy' : 'worried'));
    box.replaceChildren(spot);
    const layer = layerParent(shown.element);
    if (layer !== document.body && !layer.contains(this)) {
      // An open dialog covers the rest of the page, so the figure moves in with the field.
      const host = document.createElement('div');
      const style = document.createElement('style');
      style.textContent = CSS;
      host.attachShadow({ mode: 'open' }).append(style, box);
      layer.append(host);
      this.#cleanup.push(() => host.remove());
    }
    const place = () => {
      const { side, style, room } = placeAt(shown.element, box, settings.size, settings.placement ?? 'auto');
      spot.className = side === 'right' ? 'mascote-spot mascote-beside' : 'mascote-spot';
      box.style.setProperty('--mascote-room', `${room}px`);
      for (const edge of ['left', 'right', 'top', 'bottom'] as const) spot.style[edge] = style[edge] === undefined ? '' : `${style[edge]}px`;
    };
    place();
    this.#cleanup.push(watchField(shown.element, place));
    if (fixed) {
      const timer = setTimeout(() => box.replaceChildren(), 2_600);
      this.#cleanup.push(() => clearTimeout(timer));
    }
  }

  #bubble(line: string, settings: Settings, onClose?: () => void): HTMLElement {
    const bubble = document.createElement('div');
    bubble.className = onClose ? 'mascote-bubble mascote-closable' : 'mascote-bubble';
    const span = document.createElement('span');
    span.className = 'mascote-text';
    span.textContent = line;
    bubble.append(span);
    if (onClose) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mascote-close';
      button.setAttribute('aria-label', textsFor(settings.locale).labels.close);
      button.innerHTML = CLOSE;
      button.onclick = () => {
        onClose();
        this.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, composed: true }));
      };
      bubble.append(button);
    }
    return bubble;
  }

  #figure(settings: Settings, mood: Mood, onPress?: () => void): HTMLElement {
    const { color, accent, variant, locale, size, follow } = settings;
    if (settings.character === 'random') this.#random ||= randomCharacter();
    const character = (settings.character === 'random' ? this.#random : settings.character) as MascoteElementProps['character'];
    const holder = document.createElement(onPress ? 'button' : 'span');
    holder.className = onPress ? 'mascote-figure mascote-button' : 'mascote-figure';
    holder.style.width = holder.style.height = `${size}px`;
    const paint = (look?: Look) => {
      holder.innerHTML = renderMascote({ character, color, accent, variant, mood, locale, look });
      const svg = holder.firstElementChild as SVGElement;
      if (look && variant === '3d') svg.style.transform = tilt(look) ?? '';
      if (!onPress) return;
      holder.setAttribute('aria-label', `${svg.getAttribute('aria-label')}. ${textsFor(locale).labels.another}`);
      svg.setAttribute('aria-hidden', 'true');
    };
    paint();
    if (onPress) {
      (holder as HTMLButtonElement).type = 'button';
      holder.onclick = onPress;
    }
    if (follow && !prefersReducedMotion()) this.#cleanup.push(followPointer(holder, paint));
    return holder;
  }
}

for (const name of NAMES) {
  Object.defineProperty(MascoteElement.prototype, name, {
    configurable: true,
    enumerable: true,
    get(this: MascoteElement) {
      return this.read(name);
    },
    set(this: MascoteElement, value: unknown) {
      this.write(name, value);
    },
  });
}

/** Registers the element. Called for `mascote-figure` on import. */
export function defineMascote(tag = 'mascote-figure'): void {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  customElements.define(tag, tag === 'mascote-figure' ? MascoteElement : class extends MascoteElement {});
}

defineMascote();

declare global {
  interface HTMLElementTagNameMap {
    'mascote-figure': MascoteElement & MascoteElementProps;
  }
}
