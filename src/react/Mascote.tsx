import { useEffect, useInsertionEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { errorText, isMovingOn } from '../core/errors';
import { messagesIn } from '../core/messages';
import { DEFAULTS, withDefaults } from '../core/props';
import { textsFor } from '../core/templates';
import { firstTarget, labelOf, layerParent, placeAt, revealField, watchField, whenLeft } from '../dom/fields';
import type { FieldTarget, Spot } from '../dom/fields';
import { injectStyles, prefersReducedMotion } from '../dom/styles';
import { fixedText, useCharacter, useErrorList, usePeek, useTalk } from '../shared/hooks';
import type { Resolved } from '../shared/hooks';
import { Bubble, FigureView } from './Figure';
import { useDefaults } from './provider';
import type { MascoteProps } from './types';

type ViewProps = Resolved<MascoteProps>;

const LEAVING = 300;
const FIXED_FOR = 2_600;

/** A friendly mascot that stands by, drops in, or points at the field that needs attention. */
export function Mascote(props: MascoteProps) {
  const settings = withDefaults(withDefaults(DEFAULTS, useDefaults()), props);
  const character = useCharacter(settings.character);

  useInsertionEffect(injectStyles, []);

  if (!settings.enabled) return null;
  const view = { ...settings, character } as ViewProps;
  if (settings.mode === 'peek') return <PeekMode {...view} />;
  if (settings.mode === 'form') return <FormMode {...view} />;
  return <InlineMode {...view} />;
}

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

const variables = ({ bubbleColor, bubbleTextColor, size, style }: ViewProps, extra?: object) =>
  ({ '--mascote-bubble': bubbleColor, '--mascote-bubble-text': bubbleTextColor, '--mascote-size': `${size}px`, ...extra, ...style }) as CSSProperties;

const figureProps = ({ character, color, accent, variant, mood, size, locale, follow }: ViewProps) =>
  ({ character, color, accent, variant, mood, size, locale, follow });

function InlineMode(props: ViewProps) {
  const { character, message, messages, animated, className, onDismiss, locale, size } = props;
  const texts = messagesIn(messages, locale);
  const talks = message === undefined && Boolean(texts?.length);
  const { said, next } = useTalk(texts, talks);
  const text = message ?? said?.text;
  const labels = textsFor(locale).labels;
  return (
    <div className={classes('mascote', animated && 'mascote-moving', className)} style={variables(props)}>
      {(talks || message !== undefined) && <div role="status">{text && <Bubble text={text} onClose={onDismiss} closeLabel={labels.close} />}</div>}
      {character ? (
        <FigureView
          {...figureProps(props)}
          mood={said && props.mood === 'idle' ? (said.mood ?? 'wave') : props.mood}
          onPress={talks ? next : undefined}
          pressLabel={labels.another}
        />
      ) : (
        <span className="mascote-figure" style={{ width: size, height: size }} />
      )}
    </div>
  );
}

function PeekMode(props: ViewProps) {
  const { animated, className, position, onDismiss, locale, zIndex = 1000 } = props;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { visit, leaving, peek } = usePeek(props, () => !document.hidden, () => (animated && !prefersReducedMotion() ? LEAVING : 0));

  if (!mounted) return null;
  const labels = textsFor(locale).labels;
  const hold = (held: boolean) => () => peek.current?.hold(held);
  return createPortal(
    <div
      className={classes('mascote-peek', `mascote-${position}`, animated && 'mascote-moving', className)}
      style={variables(props, { zIndex })}
      role="status"
      onPointerEnter={hold(true)}
      onPointerLeave={hold(false)}
      onFocus={hold(true)}
      onBlur={hold(false)}
    >
      {visit && (
        <div className={classes('mascote-visit', leaving && 'mascote-leaving')}>
          <Bubble
            text={visit.text}
            closeLabel={labels.close}
            onClose={() => {
              peek.current?.dismiss();
              onDismiss?.();
            }}
          />
          <FigureView
            {...figureProps(props)}
            mood={visit.mood ?? (props.mood === 'idle' ? 'wave' : props.mood)}
            onPress={() => peek.current?.next()}
            pressLabel={labels.another}
          />
        </div>
      )}
    </div>,
    document.body,
  );
}

interface Guide extends FieldTarget {
  text: string;
  fixed?: boolean;
}

function FormMode(props: ViewProps) {
  const { errors, scope, placement = 'auto', animated, className, onDismiss, locale, size, zIndex = 1000 } = props;
  const list = useErrorList(errors);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [search, searchAgain] = useState(0);
  const layer = useRef<HTMLDivElement>(null);
  const previous = useRef<Guide | null>(null);

  useEffect(() => {
    const before = previous.current;
    const target = firstTarget(list, scope?.current ?? document);
    if (before && isMovingOn(before.error, target?.error, list)) {
      // Someone may still be typing in the field that is right by now. Moving on would cover it.
      const stop = whenLeft(before.element, () => searchAgain((count) => count + 1));
      if (stop) {
        setGuide(null);
        return stop;
      }
    }
    previous.current = target ? { ...target, text: errorText(target.error, labelOf(target.element, target.error.name), locale) } : null;
    if (target) {
      setGuide(previous.current);
      // Only for a fresh batch of errors: never scroll away from the field someone is typing in.
      if (!before) revealField(target.element, size, animated && !prefersReducedMotion());
      return undefined;
    }
    setDismissed(false);
    if (!before || list.length) {
      setGuide(null);
      return undefined;
    }
    setGuide({ ...before, text: fixedText(before.error.name, locale), fixed: true });
    const timer = setTimeout(() => setGuide(null), FIXED_FOR);
    return () => clearTimeout(timer);
  }, [list, scope, locale, animated, size, search]);

  const element = guide?.element;
  const visible = Boolean(guide) && !dismissed;
  useEffect(() => {
    if (!element || !visible) return undefined;
    const place = () => {
      if (!layer.current) return;
      // The field was replaced, for example by the next step of a wizard.
      if (!element.isConnected) return searchAgain((count) => count + 1);
      const next = placeAt(element, layer.current, size, placement);
      setSpot((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    };
    place();
    return watchField(element, place);
  }, [element, visible, size, placement]);

  if (!guide || !visible) return null;
  return createPortal(
    <div
      ref={layer}
      className={classes('mascote-form', animated && 'mascote-moving', className)}
      style={variables(props, { zIndex, '--mascote-room': `${spot?.room ?? 280}px` })}
      role="status"
    >
      {spot && (
        <div key={guide.error.name} className={classes('mascote-spot', spot.side === 'right' && 'mascote-beside')} style={spot.style}>
          <Bubble
            text={guide.text}
            closeLabel={textsFor(locale).labels.close}
            onClose={() => {
              setDismissed(true);
              onDismiss?.();
            }}
          />
          <FigureView {...figureProps(props)} mood={guide.fixed ? 'happy' : 'worried'} />
        </div>
      )}
    </div>,
    layerParent(guide.element),
  );
}
